import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readdir, readFile, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createTransport, defaultTransport, withRunDirectory } from '../src/transport.js';

const fixture = fileURLToPath(new URL('./fixtures/transport-agent.js', import.meta.url));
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

async function inRunDirectory(t, use) {
  const stdout = t.mock.method(process.stdout, 'write', () => true);
  const stderr = t.mock.method(process.stderr, 'write', () => true);
  let directory;
  try {
    return await withRunDirectory(async (cwd) => {
      directory = cwd;
      assert.equal(await realpath(dirname(cwd)), await realpath(tmpdir()));
      assert.deepEqual(await readdir(cwd), []);
      return use(cwd);
    });
  } finally {
    stdout.mock.restore();
    stderr.mock.restore();
    assert.equal(stdout.mock.callCount(), 0, 'transport wrote to library stdout');
    assert.equal(stderr.mock.callCount(), 0, 'transport wrote to library stderr');
    assert.ok(directory, 'the directory callback was called');
    assert.equal(existsSync(directory), false, 'the run directory was removed');
  }
}

function run(t, mode, { transport = defaultTransport, ...options } = {}) {
  return inRunDirectory(t, (cwd) => transport(invocation(cwd, mode, options)));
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
    const result = await inRunDirectory(t, async (cwd) => {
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

test('passes each argument literally, including spaces, quotes, and shell syntax', async (t) => {
  const args = ['before', `two words 'single' "double" $(printf expanded)`, 'after'];
  const result = await run(t, 'args', { args });

  assert.deepEqual(result, {
    exitCode: 0, stdout: JSON.stringify(args), stderr: '', timedOut: false,
  });
});

test('resolves a nonzero exit with stderr and removes the working directory', async (t) => {
  const result = await run(t, 'fail');

  assert.deepEqual(result, {
    exitCode: 3, stdout: '', stderr: 'fixture failed\n', timedOut: false,
  });
});

test('resolves when a process exits without reading stdin', async (t) => {
  const result = await run(t, 'exit-without-reading', { stdin: 'x'.repeat(1024 * 1024) });

  assert.deepEqual(result, { exitCode: 0, stdout: '', stderr: '', timedOut: false });
});

test('terminates the private process group on timeout and keeps output already read', async (t) => {
  const result = await run(t, 'wait', { timeoutMs });
  const pid = fixturePid(result.stdout);

  assert.deepEqual(result, {
    exitCode: null, stdout: `${pid}\n`, stderr: 'fixture waiting\n', timedOut: true,
  });
  assert.throws(() => process.kill(-pid, 0), { code: 'ESRCH' });
});

test('escalates to SIGKILL when the process ignores SIGTERM', async (t) => {
  // Use a short test-only grace period in place of the default five seconds.
  const transport = createTransport({ killGraceMs: 250 });
  const result = await run(t, 'ignore-term', { timeoutMs, transport });
  const pid = fixturePid(result.stdout);

  assert.deepEqual(result, {
    exitCode: null, stdout: `${pid}\n`, stderr: 'fixture waiting\nSIGTERM\n', timedOut: true,
  });
  assert.throws(() => process.kill(-pid, 0), { code: 'ESRCH' });
});

test('terminates a spawned descendant with the group on timeout', async (t) => {
  const result = await run(t, 'parent', { timeoutMs });
  const childPid = fixturePid(result.stdout);

  assert.deepEqual(result, {
    exitCode: 0, stdout: `${childPid}\n`, stderr: 'SIGTERM\n', timedOut: true,
  });
  assert.throws(() => process.kill(childPid, 0), { code: 'ESRCH' });
});

test('rejects a missing executable and removes the working directory', async (t) => {
  await assert.rejects(inRunDirectory(t, (cwd) => defaultTransport(invocation(cwd, 'echo', {
    executable: join(cwd, 'missing-executable'),
  }))), { code: 'ENOENT' });
});
