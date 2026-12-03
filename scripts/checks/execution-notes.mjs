#!/usr/bin/env node
// Bound check execution-notes (severity reject; docs/bootstrap/bootstrap.md § 9 rule 7): the dev-loop
// step just run wrote its own entry in the task's Execution Notes. An entry is a level-3 heading
// that starts with the step's name (`### red`, `### green (round 2)`) under `## Execution Notes`,
// followed by text that is not an HTML comment; `### For the retrospective` is not an entry. The
// last entry of the step is the one read. The task file is read from the checkout
// (WINGFOIL_RUNNER_CHECKOUT), where the CLI writes Memory.
// Usage: node scripts/checks/execution-notes.mjs --step <red|green|refactor|review> [--element <id>]
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { elementArg, verdict, fail, versionLine, MEMORY_ROOT } from '../lib/memory.mjs';

console.log(versionLine());

const at = process.argv.indexOf('--step');
const step = at === -1 ? null : process.argv[at + 1];
const id = elementArg();
if (!step || !id) fail('needs --step <name> and WINGFOIL_ELEMENT (or --element)');
const file = join(MEMORY_ROOT, 'docs/memory/task', `${id}.md`);
if (!existsSync(file)) fail(`no task file ${file}`);

/** The entries of the Execution Notes section: [{ heading, text }], in order. */
function entries(markdown) {
  const section = /^## Execution Notes[ \t]*$([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(markdown);
  if (!section) return null;
  const parts = section[1].split(/^### /m).slice(1);
  return parts.map((part) => {
    const [heading, ...rest] = part.split('\n');
    const text = rest.join('\n').replace(/<!--[\s\S]*?-->/g, '').trim();
    return { heading: heading.trim(), text };
  });
}

const found = entries(readFileSync(file, 'utf8'));
if (found === null) verdict([`${id} has no "## Execution Notes" section`], '');
const mine = found.filter((e) => e.heading === step || e.heading.startsWith(`${step} `) || e.heading.startsWith(`${step}(`));
const last = mine.at(-1);
const problems = !last ? [`${id} has no "### ${step}" entry in its Execution Notes`]
  : !last.text ? [`the "### ${last.heading}" entry of ${id} is empty`] : [];
verdict(problems, `${id} has its "${step}" entry in the Execution Notes`);
