import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const script = new URL('./bugs-planned.mjs', import.meta.url).pathname;
const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(WINGFOIL_|DFD_)/.test(k)));

function run(bugs) {
  const root = mkdtempSync(join(tmpdir(), 'bugs-'));
  try {
    mkdirSync(join(root, 'docs/memory/release/rl-trunk'), { recursive: true });
    mkdirSync(join(root, 'docs/memory/bug'), { recursive: true });
    writeFileSync(join(root, 'docs/memory/release/rl-trunk/rel-0.2.0.md'),
      '---\ntype: release\nversion: "0.2.0"\nscope: "0.2.0"\nstatus: in-development\n---\n');
    for (const [id, status, rel] of bugs) {
      writeFileSync(join(root, `docs/memory/bug/${id}.md`), `---\ntype: bug\nstatus: ${status}\nrelease: "${rel}"\n---\n`);
    }
    return spawnSync('node', [script], { encoding: 'utf8', env: { ...clean, WINGFOIL_RUNNER_CHECKOUT: root, WINGFOIL_ELEMENT: 'rel-0.2.0' } });
  } finally { rmSync(root, { recursive: true, force: true }); }
}

test('bugs-planned passes with every bug of the release closed and bugs of other releases open', () => {
  const r = run([['bug-1-a', 'closed', '0.2.0'], ['bug-2-b', 'triaged', '0.3.0'], ['bug-3-c', 'open', '']]);
  assert.equal(r.status, 0, r.stderr);
});

test('bugs-planned rejects a triaged bug never planned and a planned one not closed', () => {
  const r = run([['bug-1-a', 'triaged', '0.2.0'], ['bug-2-b', 'resolved', '0.2.0']]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /bug-1-a is triaged for 0\.2\.0 and not planned/);
  assert.match(r.stderr, /bug-2-b is resolved for 0\.2\.0, not closed/);
});
