import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readdir, readFile, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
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

async function inRunDirectory(use) {
  let directory;
  try {
    return await withRunDirectory(async (cwd) => {
      directory = cwd;
      assert.equal(await realpath(dirname(cwd)), await realpath(tmpdir()));
      assert.deepEqual(await readdir(cwd), []);
      return use(cwd);
    });
  } finally {
    assert.ok(directory, 'the directory callback was called');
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

test('keeps library stdout and stderr empty across transport paths', () => {
  // Capture raw bytes in a separate process so the test runner can report normally.
  const child = spawnSync(process.execPath, [silenceFixture], { timeout: 30_000 });

  assert.ifError(child.error);
  assert.equal(child.stdout.length, 0, 'transport wrote to library stdout');
  assert.equal(child.stderr.length, 0, 'transport wrote to library stderr');
  assert.equal(child.status, 0, 'the transport silence fixture exited successfully');
});
