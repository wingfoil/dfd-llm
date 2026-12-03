import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const script = new URL('./tag-annotated.mjs', import.meta.url).pathname;
const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(WINGFOIL_|DFD_|GIT_)/.test(k)));

test('tag-annotated passes the annotated tag on HEAD and rejects a lightweight, a wrong message or a missing tag', () => {
  const repo = mkdtempSync(join(tmpdir(), 'tag-'));
  const env = { ...clean, GIT_AUTHOR_NAME: 'a', GIT_AUTHOR_EMAIL: 'a@example.org', GIT_COMMITTER_NAME: 'a', GIT_COMMITTER_EMAIL: 'a@example.org' };
  const git = (...args) => execFileSync('git', ['-C', repo, ...args], { env, encoding: 'utf8' }).trim();
  const check = () => spawnSync('node', [script], { cwd: repo, encoding: 'utf8', env: { ...env, WINGFOIL_ELEMENT: 'rel-0.1.0' } });
  try {
    mkdirSync(join(repo, 'docs/memory/release/rl-trunk'), { recursive: true });
    writeFileSync(join(repo, 'docs/memory/release/rl-trunk/rel-0.1.0.md'), '---\ntype: release\nversion: "0.1.0"\nscope: "0.1.0"\n---\n');
    git('init', '-q', '-b', 'main');
    git('add', '.'); git('commit', '-q', '-m', 'release');
    let r = check();
    assert.equal(r.status, 1); assert.match(r.stderr, /no tag v0\.1\.0/);
    git('tag', 'v0.1.0');
    r = check();
    assert.equal(r.status, 1); assert.match(r.stderr, /lightweight/);
    git('tag', '-d', 'v0.1.0');
    git('tag', '-a', 'v0.1.0', '-m', 'release 0.1.0');
    r = check();
    assert.equal(r.status, 1); assert.match(r.stderr, /not "dfd-llm 0\.1\.0 \(trunk:rel-0\.1\.0\)"/);
    git('tag', '-d', 'v0.1.0');
    git('tag', '-a', 'v0.1.0', '-m', 'dfd-llm 0.1.0 (trunk:rel-0.1.0)');
    r = check();
    assert.equal(r.status, 0, r.stderr);
    git('commit', '-q', '--allow-empty', '-m', 'after');
    r = check();
    assert.equal(r.status, 1); assert.match(r.stderr, /not at HEAD/);
  } finally { rmSync(repo, { recursive: true, force: true }); }
});
