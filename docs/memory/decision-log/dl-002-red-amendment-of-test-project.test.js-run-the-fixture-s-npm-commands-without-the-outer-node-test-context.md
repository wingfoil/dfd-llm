---
type: decision-log
format: 1
title: "Red amendment of test/project.test.js: run the fixture's npm commands without the outer NODE_TEST_CONTEXT"
origin: "task-001-initialise-the-javascript-project"
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: dl-002-red-amendment-of-test-project.test.js-run-the-fixture-s-npm-commands-without-the-outer-node-test-context
status: draft
---

## Context

<!-- The question and why it needs an answer now. origin: the id of the element whose step raised it ("" when none). -->

Raised by `dev-loop` › `green` of `trunk:task-001-initialise-the-javascript-project`, which asks for
a **red amendment** of `test/project.test.js` (directive `release-conventions`, "A faulty red
test"). Green cannot complete until it is ruled: its bound check `tests-green` needs `npm test` to
exit 0.

**The fault.** The test "builds declarations before both test suites and rejects a JavaScript type
error" runs `npm test` on a temporary fixture and expects the fixture's own tests to run. Its
`npm()` helper (lines 18–26) passes the whole `process.env` to that child. Under an outer
`node --test`, this includes `NODE_TEST_CONTEXT`, so the fixture's `node --test` exits 0 without
running its files, and line 143 fails (`npm test must run test/**/*.test.js`).

**Evidence** (Node.js `v22.23.5`, commit `2140f8a` on the task branch, in `<worktree>`):

- `npm test` → exit 1: 167 tests, 166 pass, 1 fails, the one above.
- The same, with the `test` script temporarily changed to
  `… && env -u NODE_TEST_CONTEXT node --test …` (the fixture copies that script) → exit 0, 167 pass.
  The change was reverted and is not committed.

**Proposed amendment**, by the tester: in `npm()`, remove `NODE_TEST_CONTEXT` from the environment
given to the child. No assertion changes, so the coverage stays. The experiment above removed the
variable in the script, not in the helper: the amended test itself has not been run.

**Not proposed:** unsetting the variable in `package.json`'s `test` script. It would bend the
project's script (`trunk:spec-001-dfd-llm-library-specification` § 2.3) to the test's own harness,
and `env -u` is not portable.

## Options

<!-- The options weighed, each with what it costs and what it gives. -->

## Decision

<!-- What was decided, by whom, and the consequences. -->

## Execution Notes
