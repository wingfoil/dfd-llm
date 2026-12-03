#!/usr/bin/env node
// Bound check bugs-planned (severity reject; docs/bootstrap/bootstrap.md § 9 rule 11): before a
// release is checked, every bug whose `release` field holds the release's scope is closed. A bug
// still triaged was never planned; one planned, in progress, in review or resolved is not closed.
// The release is the step's element (WINGFOIL_ELEMENT); Memory is read from the checkout.
// Usage: node scripts/checks/bugs-planned.mjs [--element <release id>]
import { elementArg, elements, release, verdict, fail, versionLine } from '../lib/memory.mjs';

console.log(versionLine());

const id = elementArg();
if (!id) fail('needs WINGFOIL_ELEMENT (or --element) naming the release');
const rel = release(id);
if (!rel) fail(`no release ${id} under docs/memory/release/`);
const scope = String(rel.fm.scope ?? '');
if (!scope) fail(`release ${id} has no scope`);

const problems = elements('docs/memory/bug')
  .filter((bug) => String(bug.fm.release ?? '') === scope)
  .filter((bug) => bug.fm.status !== 'closed')
  .map((bug) => bug.fm.status === 'triaged' || bug.fm.status === 'open'
    ? `bug ${bug.id} is ${bug.fm.status} for ${scope} and not planned: plan its fix task or move it`
    : `bug ${bug.id} is ${bug.fm.status} for ${scope}, not closed`);
verdict(problems, `no bug of ${scope} is open`);
