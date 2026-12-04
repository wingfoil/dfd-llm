#!/usr/bin/env node
// Bound check tests-red (severity reject): the tests fail, also before the project has an `npm test`
// script (trunk:dl-001-judge-the-bootstrap-red-step-without-an-npm-test-script, P1;
// docs/pack-deviations.md D15). Usage, from the repository root: node scripts/checks/tests-red.mjs
//
// With `scripts.test`, the common tests.mjs --expect red decides. Without it, `node --test` runs over
// test/**/*.test.js: a non-zero exit passes, whatever its cause, as with the common check.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verdict, fail, versionLine } from '../lib/memory.mjs';

const GLOB = 'test/**/*.test.js';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
if (pkg.scripts?.test) {
  const common = fileURLToPath(new URL('./tests.mjs', import.meta.url));
  const run = spawnSync(process.execPath, [common, '--expect', 'red'], { stdio: 'inherit' });
  if (run.status === null) fail(`tests.mjs did not exit: ${run.error?.message ?? run.signal}`);
  process.exit(run.status);
}

console.log(versionLine());
const files = existsSync('test')
  ? readdirSync('test', { recursive: true }).filter((file) => file.endsWith('.test.js') && !file.split(sep).includes('node_modules'))
  : [];
if (files.length === 0) verdict([`package.json has no test script and no file matches ${GLOB}`], '');

// `npm exec` gives the tests the environment `npm test` would (npm_execpath among it).
// NODE_TEST_CONTEXT is dropped: inherited from an outer `node --test`, it hides the inner failures.
const { NODE_TEST_CONTEXT, ...env } = process.env;
const run = spawnSync('npm', ['exec', '--offline', '--call', `node --test "${GLOB}"`], { stdio: 'inherit', env });
if (run.status === null) fail(`the tests did not exit: ${run.error?.message ?? run.signal}`);
verdict(
  run.status === 0 ? [`node --test "${GLOB}" passes: red expects the new tests to fail`] : [],
  `node --test "${GLOB}" fails, as red expects (package.json has no test script yet)`,
);
