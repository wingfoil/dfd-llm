import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const script = new URL('./tests-red.mjs', import.meta.url).pathname;
// No npm_* from an outer `npm test`: the check has to provide them itself, as under the runner.
const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(WINGFOIL_|DFD_|npm_)/.test(k)));

const passing = "import { test } from 'node:test';\ntest('passes', () => {});\n";
const failing = "import { test } from 'node:test';\ntest('fails', () => { throw new Error('red'); });\n";

/** Run the check in a throwaway project with these files and package.json scripts. */
function check(files, scripts = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'tests-red-'));
  try {
    const all = { 'package.json': JSON.stringify({ type: 'module', scripts }), ...files };
    for (const [file, text] of Object.entries(all)) {
      mkdirSync(dirname(join(dir, file)), { recursive: true });
      writeFileSync(join(dir, file), text);
    }
    return spawnSync('node', [script], { cwd: dir, encoding: 'utf8', env: clean });
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

test('without a test script, tests-red passes on a failing test, nested ones included', () => {
  const r = check({ 'test/ok.test.js': passing, 'test/nested/bad.test.js': failing });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /fails, as red expects/);
});

test('without a test script, tests-red rejects tests that pass', () => {
  const r = check({ 'test/ok.test.js': passing });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /passes: red expects the new tests to fail/);
});

test('without a test script, tests-red rejects when no file matches', () => {
  for (const files of [{}, { 'test/fixtures/data.json': '{}' }]) {
    const r = check(files);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stderr, /no file matches test\/\*\*\/\*\.test\.js/);
  }
});

test('without a test script, the tests get npm_execpath', () => {
  const needsNpm = [
    "import assert from 'node:assert/strict';",
    "import { existsSync } from 'node:fs';",
    "import { test } from 'node:test';",
    "test('npm', () => assert.ok(existsSync(process.env.npm_execpath ?? '')));",
  ].join('\n');
  const r = check({ 'test/npm.test.js': needsNpm });
  // The test passes only with npm_execpath set, so the check rejects it as not red.
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /passes: red expects/);
});

test('with a test script, the common check decides', () => {
  // The script's verdict counts, not the files under test/.
  const red = check({ 'test/ok.test.js': passing }, { test: 'node -e "process.exit(1)"' });
  assert.equal(red.status, 0, red.stderr);
  assert.match(red.stdout, /npm test fails, as red expects/);
  const green = check({ 'test/bad.test.js': failing }, { test: 'node -e "process.exit(0)"' });
  assert.equal(green.status, 1, green.stdout + green.stderr);
  assert.match(green.stderr, /npm test passes/);
});
