#!/usr/bin/env node
// Bound check tag-annotated (severity reject; docs/bootstrap/bootstrap.md § 5, § 9 rule 11): the
// release's tag v<version> exists, is annotated (never a lightweight tag), points at HEAD, and its
// message is `dfd-llm <version> (trunk:<release id>)`. Read locally: no query of the remote.
// Usage: node scripts/checks/tag-annotated.mjs [--element <release id>]
import { spawnSync } from 'node:child_process';
import { elementArg, release, verdict, fail, versionLine } from '../lib/memory.mjs';

console.log(versionLine());

const id = elementArg();
if (!id) fail('needs WINGFOIL_ELEMENT (or --element) naming the release');
const rel = release(id);
if (!rel) fail(`no release ${id} under docs/memory/release/`);
const version = String(rel.fm.version ?? '');
if (!version) fail(`release ${id} has no version`);

const git = (...args) => spawnSync('git', args, { encoding: 'utf8' });
const tag = `v${version}`;
const expected = `dfd-llm ${version} (trunk:${id})`;
const type = git('cat-file', '-t', `refs/tags/${tag}`);
const problems = [];
if (type.status !== 0) problems.push(`no tag ${tag}`);
else if (type.stdout.trim() !== 'tag') problems.push(`tag ${tag} is lightweight: it must be annotated`);
else {
  const message = git('for-each-ref', '--format=%(contents:subject)', `refs/tags/${tag}`).stdout.trim();
  if (message !== expected) problems.push(`tag ${tag} says "${message}", not "${expected}"`);
  const target = git('rev-parse', `${tag}^{commit}`).stdout.trim();
  const head = git('rev-parse', 'HEAD').stdout.trim();
  if (target !== head) problems.push(`tag ${tag} points at ${target.slice(0, 8)}, not at HEAD ${head.slice(0, 8)}`);
}
verdict(problems, `${tag} is annotated, on HEAD, with "${expected}"`);
