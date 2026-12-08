import assert from 'node:assert/strict';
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

function run(mode, { transport = defaultTransport, ...options } = {}) {
  return withRunDirectory((cwd) => transport(invocation(cwd, mode, options)));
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
  await assert.rejects(withRunDirectory((cwd) => defaultTransport(invocation(cwd, 'echo', {
    executable: join(cwd, 'missing-executable'),
  }))), { code: 'ENOENT' });
} catch {
  // Leave both streams available for observing library writes.
  process.exitCode = 1;
}
