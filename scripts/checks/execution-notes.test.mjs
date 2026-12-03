import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const script = new URL('./execution-notes.mjs', import.meta.url).pathname;
const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(WINGFOIL_|DFD_)/.test(k)));
const task = (notes) => `---\ntype: task\ntitle: x\n---\n\n## Acceptance\n\nx\n\n## Execution Notes\n\n<!-- guide -->\n${notes}\n`;

function run(body, step) {
  const root = mkdtempSync(join(tmpdir(), 'notes-'));
  try {
    mkdirSync(join(root, 'docs/memory/task'), { recursive: true });
    writeFileSync(join(root, 'docs/memory/task/task-1-x.md'), body);
    return spawnSync('node', [script, '--step', step], { encoding: 'utf8',
      env: { ...clean, WINGFOIL_RUNNER_CHECKOUT: root, WINGFOIL_ELEMENT: 'task-1-x' } });
  } finally { rmSync(root, { recursive: true, force: true }); }
}

test('execution-notes passes a step with its entry', () => {
  const r = run(task('### red\n\nWrote 3 failing tests; npm test → exit 1, 3 failed.\n'), 'red');
  assert.equal(r.status, 0, r.stderr);
});

test('execution-notes reads the last entry of the step, and a heading that only starts with it', () => {
  const body = task('### green\n\nfirst round\n\n### review\n\nrejected\n\n### green (round 2)\n\n<!-- nothing -->\n');
  const r = run(body, 'green');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /"### green \(round 2\)" entry of task-1-x is empty/);
});

test('execution-notes rejects a missing entry, and does not take the retrospective section for one', () => {
  const r = run(task('### For the retrospective\n\nsomething\n'), 'refactor');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no "### refactor" entry/);
});

test('execution-notes rejects a task without the section, and cannot run without --step', () => {
  assert.equal(run('---\ntype: task\n---\n\n## Acceptance\n', 'red').status, 1);
  assert.equal(run(task('### red\n\nx\n'), '').status, 2);
});
