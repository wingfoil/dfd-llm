#!/usr/bin/env node
// Bound check start-state-only (severity reject): a `start` writes no code. Every commit the step
// added touches only the task's own Memory file and its run record (docs/runs/<id>.jsonl). The
// step's commits are those reachable from HEAD and from neither WINGFOIL_RUNNER_BASE nor the line's
// branch (WINGFOIL_RUNNER_LINE_BRANCH), as commit-trailers reads them; merges are not read. A step
// that added no commit passes.
// Usage: node scripts/checks/start-state-only.mjs [--base <rev>] [--line-branch <ref>] [--element <id>]
import { execFileSync } from 'node:child_process';
import { elementArg, verdict, fail, versionLine } from '../lib/memory.mjs';

console.log(versionLine());

const arg = (name) => {
  const at = process.argv.indexOf(name);
  return at === -1 ? null : process.argv[at + 1];
};
const env = (key) => process.env[`WINGFOIL_RUNNER_${key}`] ?? process.env[`DFD_${key}`];
const base = arg('--base') ?? env('BASE');
const lineBranch = arg('--line-branch') ?? env('LINE_BRANCH');
const id = elementArg();
if (!base || !lineBranch || !id) fail('needs WINGFOIL_RUNNER_BASE, WINGFOIL_RUNNER_LINE_BRANCH and WINGFOIL_ELEMENT (or --base, --line-branch, --element)');

const allowed = (file) => file === `docs/runs/${id}.jsonl` || (/^docs\/memory\/task\/[^/]+\.md$/.test(file) && file.endsWith(`/${id}.md`));
const log = execFileSync('git', ['log', '--no-merges', '--format=%x1e%H', '--name-only', 'HEAD', '--not', base, lineBranch, '--'], { encoding: 'utf8' });
const commits = log.split('\x1e').map((entry) => entry.trim()).filter(Boolean).map((entry) => {
  const [sha, ...files] = entry.split('\n').filter(Boolean);
  return { sha, files };
});
const problems = commits.flatMap(({ sha, files }) => files.filter((f) => !allowed(f))
  .map((f) => `commit ${sha.slice(0, 8)} touches ${f}: a start changes only docs/memory/task/${id}.md and docs/runs/${id}.jsonl`));
verdict(problems, `${commits.length} commit(s) of the start touch only the state of ${id}`);
