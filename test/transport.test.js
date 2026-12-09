import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import fs, { readdir, readFile, realpath } from 'node:fs/promises';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { createTransport, defaultTransport, withRunDirectory } from '../src/transport.js';

const fixture = fileURLToPath(new URL('./fixtures/transport-agent.js', import.meta.url));
const silenceFixture = fileURLToPath(new URL('./fixtures/transport-silence.js', import.meta.url));
const timeoutMs = 2_000;

function invocation(cwd, mode, { args = [], ...overrides } = {}) {
  return {
    agent: 'claude-code',
    executable: process.execPath,
    args: [fixture, mode, ...args],
    stdin: '',
    cwd,
    timeoutMs: 10_000,
    ...overrides,
  };
}

function observeRunDirectory(use) {
  const teardowns = [];
  const outcome = withRunDirectory(use, {
    onTeardown(done) {
      teardowns.push(done);
    },
  });
  return { outcome, teardowns };
}

function teardownDone({ teardowns }) {
  assert.equal(teardowns.length, 1, 'onTeardown was called once before the outcome settled');
  const [done] = teardowns;
  assert.ok(done instanceof Promise, 'onTeardown received a promise');
  return done;
}

async function inRunDirectory(use) {
  let directory;
  const run = observeRunDirectory(async (cwd) => {
    directory = cwd;
    assert.equal(await realpath(dirname(cwd)), await realpath(tmpdir()));
    assert.deepEqual(await readdir(cwd), []);
    return use(cwd);
  });
  try {
    return await run.outcome;
  } finally {
    assert.ok(directory, 'the directory callback was called');
    assert.equal((await teardownDone(run)).removed, true);
    assert.equal(existsSync(directory), false, 'the run directory was removed');
  }
}

function run(mode, { transport = defaultTransport, ...options } = {}) {
  return inRunDirectory((cwd) => transport(invocation(cwd, mode, options)));
}

function fixturePid(stdout) {
  assert.match(stdout, /^[1-9]\d*\n$/);
  return Number(stdout.trim());
}

test('writes and closes stdin and gives each process a fresh working directory', async (t) => {
  const markerName = 'DFD_LLM_TRANSPORT_TEST_MARKER';
  const previous = process.env[markerName];
  const marker = 'transport fixture value';
  process.env[markerName] = marker;
  t.after(() => {
    if (previous === undefined) delete process.env[markerName];
    else process.env[markerName] = previous;
  });

  const directories = [];
  for (const stdin of ['An input with π and 🚀\nand a second line.\n', '']) {
    const result = await inRunDirectory(async (cwd) => {
      directories.push(cwd);
      const outcome = await defaultTransport(invocation(cwd, 'echo', { stdin }));
      const artifact = await readFile(join(cwd, 'agent-output.json'), 'utf8');
      assert.deepEqual(JSON.parse(artifact), { entries: [], marker });
      return outcome;
    });
    assert.deepEqual(result, { exitCode: 0, stdout: stdin, stderr: '', timedOut: false });
  }
  assert.notEqual(directories[0], directories[1]);
});

test('passes each argument literally, including spaces, quotes, and shell syntax', async () => {
  const args = ['before', `two words 'single' "double" $(printf expanded)`, 'after'];
  const result = await run('args', { args });

  assert.deepEqual(result, {
    exitCode: 0, stdout: JSON.stringify(args), stderr: '', timedOut: false,
  });
});

test('resolves a nonzero exit with stderr and removes the working directory', async () => {
  const result = await run('fail');

  assert.deepEqual(result, {
    exitCode: 3, stdout: '', stderr: 'fixture failed\n', timedOut: false,
  });
});

test('resolves when a process exits without reading stdin', async () => {
  const result = await run('exit-without-reading', { stdin: 'x'.repeat(1024 * 1024) });

  assert.deepEqual(result, { exitCode: 0, stdout: '', stderr: '', timedOut: false });
});

test('terminates the private process group on timeout and keeps output already read', async () => {
  const result = await run('wait', { timeoutMs });
  const pid = fixturePid(result.stdout);

  assert.deepEqual(result, {
    exitCode: null, stdout: `${pid}\n`, stderr: 'fixture waiting\n', timedOut: true,
  });
  assert.throws(() => process.kill(-pid, 0), { code: 'ESRCH' });
});

test('escalates to SIGKILL when the process ignores SIGTERM', async () => {
  // Use a short test-only grace period in place of the default five seconds.
  const transport = createTransport({ killGraceMs: 250 });
  const result = await run('ignore-term', { timeoutMs, transport });
  const pid = fixturePid(result.stdout);

  assert.deepEqual(result, {
    exitCode: null, stdout: `${pid}\n`, stderr: 'fixture waiting\nSIGTERM\n', timedOut: true,
  });
  assert.throws(() => process.kill(-pid, 0), { code: 'ESRCH' });
});

test('terminates a spawned descendant with the group on timeout', async () => {
  const result = await run('parent', { timeoutMs });
  const childPid = fixturePid(result.stdout);

  assert.deepEqual(result, {
    exitCode: 0, stdout: `${childPid}\n`, stderr: 'SIGTERM\n', timedOut: true,
  });
  assert.throws(() => process.kill(childPid, 0), { code: 'ESRCH' });
});

test('rejects a missing executable and removes the working directory', async () => {
  await assert.rejects(inRunDirectory((cwd) => defaultTransport(invocation(cwd, 'echo', {
    executable: join(cwd, 'missing-executable'),
  }))), { code: 'ENOENT' });
});

const linuxOnly = { skip: process.platform !== 'linux' };

test('kills a lingering group member before resolving a clean exit', linuxOnly, async (t) => {
  const directory = await fs.mkdtemp(join(tmpdir(), 'dfd-llm-exit-group-'));
  t.after(() => removeFixture(directory));
  const kill = t.mock.method(process, 'kill');

  const result = await defaultTransport(invocation(directory, 'parent-exits'));
  const groupPid = fixturePid(result.stdout);
  const groupKilled = kill.mock.calls.some(({ arguments: [pid, signal], result }) =>
    pid === -groupPid && signal === 'SIGKILL' && result === true);
  if (!groupKilled) {
    t.after(() => {
      try {
        process.kill(-groupPid, 'SIGKILL');
      } catch (error) {
        if (error.code !== 'ESRCH') throw error;
      }
    });
  }

  assert.deepEqual(result, { exitCode: 0, stdout: `${groupPid}\n`, stderr: '', timedOut: false });
  // The ADR allows settlement after delivery of SIGKILL, before the member is reaped.
  assert.ok(groupKilled, 'SIGKILL was sent to the lingering group before settlement');
});

function mockFilesystem(t, name, wrap) {
  const mocked = t.mock.method(fs, name, wrap(fs[name]));
  syncBuiltinESMExports();
  t.after(() => {
    mocked.mock.restore();
    syncBuiltinESMExports();
  });
  return mocked;
}

function denyDirectoryHandles(t) {
  const open = mockFilesystem(t, 'open', () => async () => {
    throw Object.assign(new Error('fixture cannot open directory handles'), { code: 'ENOSYS' });
  });
  t.after(() => assert.ok(open.mock.callCount() > 0, 'directory handle acquisition was exercised'));
}

async function removeFixture(directory, locked = []) {
  for (const path of locked) {
    if (existsSync(path)) await fs.chmod(path, 0o700);
  }
  await fs.rm(directory, { recursive: true, force: true });
}

async function writeSentinel(directory, content) {
  await fs.writeFile(join(directory, 'sentinel'), content);
  await fs.chmod(directory, 0o500);
}

async function assertSentinel(directory, content) {
  assert.equal((await fs.stat(directory)).mode & 0o777, 0o500, 'directory mode was preserved');
  assert.equal(await fs.readFile(join(directory, 'sentinel'), 'utf8'), content);
}

const cleanupOutcomes = [
  { outcome: 'success', mode: 'artifacts', exitCode: 0 },
  { outcome: 'nonzero exit', mode: 'fail', exitCode: 3 },
  { outcome: 'timeout', mode: 'wait', exitCode: null },
  { outcome: 'callback rejection', mode: 'artifacts', exitCode: 0, rejects: true },
];

async function checkArtifactCleanup(t, { mode, exitCode, rejects }, artifacts, mustRemove) {
  const error = new Error('original callback rejection');
  let directory;
  let result;
  const run = observeRunDirectory(async (cwd) => {
    directory = cwd;
    const output = join(cwd, 'artifacts/output.txt');
    const nested = join(cwd, 'artifacts/nested');
    t.after(() => removeFixture(cwd, [nested]));

    result = await defaultTransport(invocation(cwd, mode, { args: [artifacts], timeoutMs }));
    assert.equal(result.exitCode, exitCode);
    assert.equal(result.timedOut, mode === 'wait');
    assert.equal(await readFile(output, 'utf8'), 'run output');
    if (artifacts === 'read-only') {
      assert.equal((await fs.stat(output)).mode & 0o777, 0o400);
      assert.equal((await fs.stat(nested)).mode & 0o777, 0o400);
    } else {
      assert.equal(await readFile(join(nested, 'output.txt'), 'utf8'), 'nested output');
    }
    if (rejects) throw error;
    return result;
  });

  if (rejects) await assert.rejects(run.outcome, (cause) => cause === error);
  else assert.strictEqual(await run.outcome, result);
  const { removed } = await teardownDone(run);
  assert.equal(removed, mustRemove || !existsSync(directory));
  if (mustRemove) await assert.rejects(fs.lstat(directory), { code: 'ENOENT' });
}

for (const outcome of cleanupOutcomes) {
  for (const artifacts of ['ordinary', 'read-only']) {
    test(`removes ${artifacts} artifacts after ${outcome.outcome}`, linuxOnly, async (t) => {
      await checkArtifactCleanup(t, outcome, artifacts, true);
    });
  }
  test(`removes ordinary artifacts after ${outcome.outcome} without handles`, linuxOnly, async (t) => {
    denyDirectoryHandles(t);
    await checkArtifactCleanup(t, outcome, 'ordinary', true);
  });
}

test('preserves a rejection with read-only artifacts and no handles', linuxOnly, async (t) => {
  denyDirectoryHandles(t);
  const rejection = cleanupOutcomes.find(({ rejects }) => rejects);
  // C6 allows read-only residue. The test removes any residue after checking the outcome.
  await checkArtifactCleanup(t, rejection, 'read-only', false);
});

for (const handles of ['with handles', 'without handles']) {
  test(`removes symbolic links and preserves their outside targets ${handles}`, linuxOnly, async (t) => {
    if (handles === 'without handles') denyDirectoryHandles(t);
    const outside = await fs.mkdtemp(join(tmpdir(), 'dfd-llm-link-target-'));
    t.after(() => removeFixture(outside, [outside]));
    await writeSentinel(outside, 'outside output');
    const outsideFile = join(outside, 'sentinel');
    await fs.chmod(outsideFile, 0o400);

    let directory;
    const run = observeRunDirectory(async (cwd) => {
      directory = cwd;
      t.after(() => removeFixture(cwd));
      await fs.mkdir(join(cwd, 'nested'));
      await fs.writeFile(join(cwd, 'nested', 'output.txt'), 'inside output');
      await fs.symlink('nested', join(cwd, 'inside-link'));
      await fs.symlink('.', join(cwd, 'cycle'));
      await fs.symlink(outside, join(cwd, 'outside-directory'));
      await fs.symlink(outsideFile, join(cwd, 'outside-file'));
    });

    await run.outcome;
    assert.equal((await teardownDone(run)).removed, true);
    await assertSentinel(outside, 'outside output');
    assert.equal((await fs.stat(outsideFile)).mode & 0o777, 0o400);
    await assert.rejects(fs.lstat(directory), { code: 'ENOENT' });
  });

  test(`preserves the original run tree and its replacement ${handles}`, linuxOnly, async (t) => {
    if (handles === 'without handles') denyDirectoryHandles(t);
    const outside = await fs.mkdtemp(join(tmpdir(), 'dfd-llm-moved-root-'));
    const moved = join(outside, 'original');
    t.after(() => removeFixture(outside, [moved]));
    const expected = { output: 'original callback result' };
    let directory;
    let replacement;

    const run = observeRunDirectory(async (cwd) => {
      directory = cwd;
      t.after(() => removeFixture(cwd, [cwd]));
      await fs.writeFile(join(cwd, 'sentinel'), 'original run output');
      await fs.rename(cwd, moved);
      await fs.chmod(moved, 0o500);
      await fs.mkdir(cwd);
      replacement = await fs.stat(cwd);
      return expected;
    });

    assert.strictEqual(await run.outcome, expected);
    assert.equal((await teardownDone(run)).removed, false);
    await assertSentinel(moved, 'original run output');
    assert.ok(existsSync(directory), 'the replacement directory still exists');
    assert.equal((await fs.lstat(directory)).ino, replacement.ino, 'the replacement inode was preserved');
    assert.deepEqual(await fs.readdir(directory), []);
  });
}

test('preserves a subdirectory moved out of the run after teardown opens it', linuxOnly, async (t) => {
  const outside = await fs.mkdtemp(join(tmpdir(), 'dfd-llm-moved-child-'));
  const moved = join(outside, 'original');
  t.after(() => removeFixture(outside, [moved]));
  let original;
  let replacement;
  let moveError;

  // Schedule the rename after the real open and before teardown gets the handle.
  mockFilesystem(t, 'open', (open) => async (path, ...args) => {
    const handle = await open(path, ...args);
    if (basename(String(path)) === 'held-subdirectory' && replacement === undefined) {
      try {
        await fs.rename(original, moved);
        await fs.chmod(moved, 0o500);
        await fs.mkdir(original);
        replacement = await fs.stat(original);
      } catch (error) {
        moveError = error;
        await handle.close();
        throw error;
      }
    }
    return handle;
  });

  const run = observeRunDirectory(async (cwd) => {
    original = join(cwd, 'held-subdirectory');
    t.after(() => removeFixture(cwd, [original]));
    await fs.mkdir(original);
    await fs.writeFile(join(original, 'sentinel'), 'moved subdirectory output');
  });

  await run.outcome;
  assert.equal((await teardownDone(run)).removed, false);
  assert.ifError(moveError);
  assert.ok(replacement, 'the subdirectory was moved after it was opened');
  await assertSentinel(moved, 'moved subdirectory output');
  assert.ok(existsSync(original), 'the replacement subdirectory still exists');
  const current = await fs.lstat(original);
  assert.equal(current.ino, replacement.ino, 'the replacement directory was preserved');
  assert.deepEqual(await fs.readdir(original), []);
});

function trackRunDirectory(t) {
  let directory;
  // Make the run directory's path available to mocks during root acquisition.
  mockFilesystem(t, 'mkdtemp', (mkdtemp) => async (...args) => {
    directory = await mkdtemp(...args);
    t.after(() => removeFixture(directory));
    return directory;
  });
  return () => directory;
}

async function checkOrdinaryFallbackCleanup() {
  const expected = { output: 'original callback result' };
  const result = await inRunDirectory(async (cwd) => {
    const nested = join(cwd, 'nested');
    await fs.mkdir(nested);
    await fs.writeFile(join(cwd, 'output.txt'), 'root output');
    await fs.writeFile(join(nested, 'output.txt'), 'nested output');
    return expected;
  });
  assert.strictEqual(result, expected);
}

function denyHeldPath(t, matches, beforeFailure) {
  let heldPath;
  let denied = false;
  mockFilesystem(t, 'open', (open) => async (path, ...args) => {
    const handle = await open(path, ...args);
    if (matches(String(path))) heldPath = `/proc/self/fd/${handle.fd}`;
    return handle;
  });
  mockFilesystem(t, 'stat', (stat) => async (path, ...args) => {
    if (String(path) !== heldPath) return stat(path, ...args);
    if (!denied) await beforeFailure?.();
    denied = true;
    throw Object.assign(new Error('fixture held path is unavailable'), { code: 'ENOENT' });
  });
  t.after(() => assert.ok(denied, 'teardown tried to use the held path'));
}

for (const scope of ['root', 'nested']) {
  for (const failedRead of ['identity', 'permission metadata']) {
    test(`removes ordinary artifacts when the ${scope} handle cannot read ${failedRead}`,
      linuxOnly, async (t) => {
        const directory = trackRunDirectory(t);
        let reads = 0;
        mockFilesystem(t, 'open', (open) => async (path, ...args) => {
          const handle = await open(path, ...args);
          const name = String(path);
          const matches = scope === 'root' ? name === directory() : basename(name) === 'nested';
          if (matches) {
            const stat = handle.stat.bind(handle);
            handle.stat = async (...options) => {
              reads += 1;
              // Let teardown establish identity before simulating a later metadata failure.
              if (failedRead === 'permission metadata' && reads === 1) return stat(...options);
              throw Object.assign(new Error('fixture handle metadata is unavailable'), { code: 'EIO' });
            };
          }
          return handle;
        });

        await checkOrdinaryFallbackCleanup();
        assert.ok(reads > 0, 'teardown checked the opened handle');
      });
  }

  test(`preserves the ${scope} directory and its replacement when the name changes before open`,
    linuxOnly, async (t) => {
      const directory = trackRunDirectory(t);
      let original;
      let moved;
      let replaced = false;
      mockFilesystem(t, 'open', (open) => async (path, ...args) => {
        const name = String(path);
        const matches = scope === 'root' ? name === directory() : basename(name) === 'nested';
        if (matches && !replaced) {
          original = scope === 'root' ? directory() : join(directory(), 'nested');
          moved = `${directory()}-moved`;
          t.after(() => removeFixture(moved));
          // Swap the entry before passing its already-observed name to the real open.
          await fs.writeFile(join(original, 'sentinel'), 'original output');
          await fs.rename(original, moved);
          await fs.mkdir(original);
          await fs.writeFile(join(original, 'sentinel'), 'replacement output');
          replaced = true;
        }
        return open(path, ...args);
      });

      const expected = { output: 'original callback result' };
      const run = observeRunDirectory(async (cwd) => {
        if (scope === 'nested') await fs.mkdir(join(cwd, 'nested'));
        return expected;
      });

      assert.strictEqual(await run.outcome, expected);
      assert.equal((await teardownDone(run)).removed, false);
      assert.ok(replaced, 'the fixture replaced the directory before open');
      assert.equal(await fs.readFile(join(moved, 'sentinel'), 'utf8'), 'original output');
      assert.equal(await fs.readFile(join(original, 'sentinel'), 'utf8'), 'replacement output');
    });
}

test('attempts to hold a nested directory when the root open fails', linuxOnly, async (t) => {
  const directory = trackRunDirectory(t);
  const open = mockFilesystem(t, 'open', (realOpen) => async (path, ...args) => {
    if (String(path) === directory()) {
      throw Object.assign(new Error('fixture cannot open the root handle'), { code: 'EMFILE' });
    }
    return realOpen(path, ...args);
  });

  await checkOrdinaryFallbackCleanup();
  const paths = open.mock.calls.map(({ arguments: [path] }) => String(path));
  assert.ok(paths.includes(directory()), 'teardown tried to open the root');
  assert.ok(paths.some((path) => basename(path) === 'nested'), 'teardown tried to open the nested directory');
});

test('preserves a file that replaces a nested directory with an unusable held path', linuxOnly, async (t) => {
  let nested;
  let moved;
  denyHeldPath(t, (path) => basename(path) === 'nested', async () => {
    await fs.rename(nested, moved);
    await fs.writeFile(nested, 'replacement file');
  });

  const expected = { output: 'original callback result' };
  const run = observeRunDirectory(async (cwd) => {
    nested = join(cwd, 'nested');
    moved = `${cwd}-moved`;
    t.after(() => removeFixture(cwd));
    t.after(() => removeFixture(moved));
    await fs.mkdir(nested);
    await fs.writeFile(join(nested, 'sentinel'), 'original output');
    return expected;
  });

  assert.strictEqual(await run.outcome, expected);
  assert.equal((await teardownDone(run)).removed, false);
  assert.equal(await fs.readFile(nested, 'utf8'), 'replacement file');
  assert.equal(await fs.readFile(join(moved, 'sentinel'), 'utf8'), 'original output');
});

test('removes ordinary artifacts by name when the root held path is unavailable', linuxOnly, async (t) => {
  const directory = trackRunDirectory(t);
  denyHeldPath(t, (path) => path === directory());

  await checkOrdinaryFallbackCleanup();
});

test('reports an already removed root when its held path is unavailable', linuxOnly, async (t) => {
  const directory = trackRunDirectory(t);
  const expected = { output: 'original callback result' };
  denyHeldPath(t, (path) => path === directory());
  const run = observeRunDirectory(async (cwd) => {
    await fs.rmdir(cwd);
    return expected;
  });

  assert.strictEqual(await run.outcome, expected);
  assert.equal((await teardownDone(run)).removed, true);
  await assert.rejects(fs.lstat(directory()), { code: 'ENOENT' });
});

async function assertDeliveredWhilePending(run, expected, rejects, started, operation) {
  const delivered = rejects
    ? assert.rejects(run.outcome, (cause) => cause === expected)
    : run.outcome.then((value) => assert.strictEqual(value, expected));
  const waiting = Symbol('waiting for teardown I/O');

  // Once the call is held, let the outcome continuations run before reporting a delay.
  const outcome = await Promise.race([delivered, started.then(() => setImmediate(waiting))]);
  assert.notEqual(outcome, waiting, `the outcome waited for ${operation}`);

  // Teardown can reach this operation after the outcome has already settled.
  assert.equal(await Promise.race([
    started.then(() => true),
    teardownDone(run).then(() => false),
  ]), true, `teardown reached ${operation}`);
}

for (const teardown of ['stops', 'fails']) {
  for (const rejects of [false, true]) {
    test(`delivers the original ${rejects ? 'error' : 'result'} when teardown ${teardown}`,
      linuxOnly, async (t) => {
        const closeStarted = Promise.withResolvers();
        const releaseClose = Promise.withResolvers();
        const pendingCloses = [];
        let callbackDone = false;
        let terminal = false;

        mockFilesystem(t, 'open', (open) => async (...args) => {
          const handle = await open(...args);
          const close = handle.close.bind(handle);
          handle.close = () => {
            if (!terminal) return close();
            const pending = releaseClose.promise.then(close);
            pendingCloses.push(pending);
            closeStarted.resolve();
            return pending;
          };
          return handle;
        });
        if (teardown === 'fails') {
          for (const name of ['readdir', 'opendir', 'unlink', 'rmdir', 'rm']) {
            mockFilesystem(t, name, (method) => async (...args) => {
              if (!callbackDone) return method(...args);
              terminal = true;
              throw Object.assign(new Error('fixture cannot remove run artifacts'), { code: 'EIO' });
            });
          }
        }

        const expected = rejects ? new Error('original callback error') : { output: 'original result' };
        const run = observeRunDirectory(async (cwd) => {
          t.after(() => removeFixture(cwd));
          if (teardown === 'stops') {
            const moved = `${cwd}-moved`;
            await fs.rename(cwd, moved);
            t.after(() => removeFixture(moved));
            terminal = true;
          } else {
            await fs.writeFile(join(cwd, 'output.txt'), 'run output');
          }
          callbackDone = true;
          if (rejects) throw expected;
          return expected;
        });

        try {
          await assertDeliveredWhilePending(run, expected, rejects, closeStarted.promise, 'closing a handle');
        } finally {
          releaseClose.resolve();
          await run.outcome.catch(() => {});
          await run.teardowns[0];
          await Promise.all(pendingCloses);
        }
      });
  }
}

for (const rejects of [false, true]) {
  test(`delivers the original ${rejects ? 'error' : 'result'} while a directory read stalls before EIO`,
    linuxOnly, async (t) => {
      const readStarted = Promise.withResolvers();
      const releaseRead = Promise.withResolvers();
      let callbackDone = false;

      for (const name of ['readdir', 'opendir']) {
        mockFilesystem(t, name, (read) => async (...args) => {
          if (!callbackDone) return read(...args);
          readStarted.resolve();
          await releaseRead.promise;
          throw Object.assign(new Error('fixture cannot read run directory'), { code: 'EIO' });
        });
      }

      const expected = rejects ? new Error('original callback error') : { output: 'original result' };
      const run = observeRunDirectory(async (cwd) => {
        t.after(() => removeFixture(cwd));
        await fs.writeFile(join(cwd, 'output.txt'), 'run output');
        callbackDone = true;
        if (rejects) throw expected;
        return expected;
      });

      try {
        await assertDeliveredWhilePending(run, expected, rejects, readStarted.promise, 'reading a directory');
      } finally {
        releaseRead.resolve();
        await run.outcome.catch(() => {});
        await run.teardowns[0];
      }
      assert.equal((await teardownDone(run)).removed, false);
    });
}

test('keeps library stdout and stderr empty across transport paths', () => {
  // Capture raw bytes in a separate process so the test runner can report normally.
  const child = spawnSync(process.execPath, [silenceFixture], { timeout: 30_000 });

  assert.ifError(child.error);
  assert.equal(child.stdout.length, 0, 'transport wrote to library stdout');
  assert.equal(child.stderr.length, 0, 'transport wrote to library stderr');
  assert.equal(child.status, 0, 'the transport silence fixture exited successfully');
});
