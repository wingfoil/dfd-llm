import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { syncBuiltinESMExports } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createTransport, defaultTransport, withRunDirectory } from '../../src/transport.js';

const fixture = fileURLToPath(new URL('./transport-agent.js', import.meta.url));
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

async function runAndWaitForTeardown(use) {
  let teardown;
  try {
    return await withRunDirectory(use, {
      onTeardown(done) {
        teardown = done;
      },
    });
  } finally {
    // Keep teardown within its fixture case, including any filesystem mocks.
    await teardown;
  }
}

function run(mode, { transport = defaultTransport, ...options } = {}) {
  return runAndWaitForTeardown((cwd) => transport(invocation(cwd, mode, options)));
}

async function checkStoppedTeardown() {
  const expected = { output: 'original result' };
  let moved;
  try {
    const result = await runAndWaitForTeardown(async (cwd) => {
      moved = `${cwd}-moved`;
      await fs.rename(cwd, moved);
      return expected;
    });
    assert.strictEqual(result, expected);
  } finally {
    if (moved) await fs.rm(moved, { recursive: true, force: true });
  }
}

async function checkFailedTeardown(withoutHandles) {
  const methods = ['readdir', 'opendir', 'unlink', 'rmdir', 'rm'];
  const original = Object.fromEntries(methods.map((name) => [name, fs[name]]));
  const open = fs.open;
  const expected = new Error('original callback rejection');
  let directory;
  let failed = false;
  try {
    if (withoutHandles) {
      fs.open = async () => {
        throw Object.assign(new Error('fixture cannot open directory handles'), { code: 'ENOSYS' });
      };
      syncBuiltinESMExports();
    }
    await assert.rejects(runAndWaitForTeardown(async (cwd) => {
      directory = cwd;
      await fs.writeFile(join(cwd, 'output.txt'), 'run output');
      for (const name of methods) {
        fs[name] = async () => {
          failed = true;
          throw Object.assign(new Error('fixture cannot remove run artifacts'), { code: 'EIO' });
        };
      }
      syncBuiltinESMExports();
      throw expected;
    }), (error) => error === expected);
    assert.ok(failed);
  } finally {
    Object.assign(fs, original, { open });
    syncBuiltinESMExports();
    if (directory) await fs.rm(directory, { recursive: true, force: true });
  }
}

try {
  await run('echo', { stdin: 'An input with π and 🚀\nand a second line.\n' });
  await run('echo');
  await run('args', { args: ['before', `two words 'single' "double" $(printf expanded)`, 'after'] });
  await run('fail');
  await run('exit-without-reading', { stdin: 'x'.repeat(1024 * 1024) });
  await run('wait', { timeoutMs });
  const transport = createTransport({ killGraceMs: 250 });
  await run('ignore-term', { timeoutMs, transport });
  await run('parent', { timeoutMs });
  await assert.rejects(runAndWaitForTeardown((cwd) => defaultTransport(invocation(cwd, 'echo', {
    executable: join(cwd, 'missing-executable'),
  }))), { code: 'ENOENT' });
  if (process.platform === 'linux') {
    await checkStoppedTeardown();
    await checkFailedTeardown(false);
    await checkFailedTeardown(true);
  }
} catch {
  // Leave both streams available for observing library writes.
  process.exitCode = 1;
}
