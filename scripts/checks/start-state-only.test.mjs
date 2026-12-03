import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const script = new URL('./start-state-only.mjs', import.meta.url).pathname;
const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(WINGFOIL_|DFD_)/.test(k)));

test('start-state-only passes the task file and run record, rejects a start that touches src/', () => {
  const repo = mkdtempSync(join(tmpdir(), 'start-state-'));
  const env = { ...clean, GIT_AUTHOR_NAME: 'a', GIT_AUTHOR_EMAIL: 'a@x', GIT_COMMITTER_NAME: 'a', GIT_COMMITTER_EMAIL: 'a@x' };
  const git = (...args) => execFileSync('git', ['-C', repo, ...args], { env, encoding: 'utf8' }).trim();
  const write = (file, text) => { mkdirSync(join(repo, file, '..'), { recursive: true }); writeFileSync(join(repo, file), text); };
  const check = (base, id = 'task-1-x') => spawnSync('node', [script], { cwd: repo, encoding: 'utf8',
    env: { ...env, WINGFOIL_RUNNER_BASE: base, WINGFOIL_RUNNER_LINE_BRANCH: 'main', WINGFOIL_ELEMENT: id } });
  try {
    git('init', '-q', '-b', 'main');
    git('commit', '-q', '--allow-empty', '-m', 'base');
    git('checkout', '-q', '-b', 'task');
    const base = git('rev-parse', 'HEAD');
    assert.equal(check(base).status, 0, 'no commit passes');
    write('docs/memory/task/task-1-x.md', 'a');
    write('docs/runs/task-1-x.jsonl', '{}');
    git('add', '.'); git('commit', '-q', '-m', 'wf(task): submit');
    assert.equal(check(base).status, 0, check(base).stderr);
    write('src/index.js', 'x');
    git('add', '.'); git('commit', '-q', '-m', 'feat: code');
    const bad = check(base);
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /touches src\/index\.js/);
    // Another task's file is not this task's state.
    assert.equal(check(base, 'task-2-y').status, 1);
  } finally { rmSync(repo, { recursive: true, force: true }); }
});
