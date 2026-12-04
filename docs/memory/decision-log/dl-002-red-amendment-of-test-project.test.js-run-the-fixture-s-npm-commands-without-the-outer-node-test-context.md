---
type: decision-log
format: 1
title: "Red amendment of test/project.test.js: run the fixture's npm commands without the outer NODE_TEST_CONTEXT"
origin: "task-001-initialise-the-javascript-project"
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: dl-002-red-amendment-of-test-project.test.js-run-the-fixture-s-npm-commands-without-the-outer-node-test-context
status: in-discussion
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

- **A. Amend the `npm()` helper** (proposed). The helper stops passing `NODE_TEST_CONTEXT` to the
  child, so the fixture's `npm test` runs as it would from a shell. Costs one red amendment run on
  `test/project.test.js`. No assertion changes and `package.json` stays as specified. The amended
  test has **not been run yet**: the evidence above removed the variable in the script.
- **B. Unset the variable in `package.json`'s `test` script.** Bends the specified script
  (`trunk:spec-001-dfd-llm-library-specification` § 2.3) to the test harness, and `env -u` is not
  portable. Not proposed.
- **C. Drop or weaken the assertions at lines 143–144.** Loses the only check that `npm test` runs
  both suites (§ 2.3). Not proposed.
- **D. Leave the test as it is.** `tests-green` cannot pass, so `trunk:task-001-initialise-the-javascript-project`
  stays in green, and with it every task of `0.1.0` that needs it (`task-002` … `task-011`, per
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan`).

## Decision

<!-- What was decided, by whom, and the consequences. -->

**Proposed** by the product-owner (Claude Opus). It holds only once the approver approves this
decision-log. To change it, reject it with the reason.

- **What changes:** only `test/project.test.js`, in `npm()` (lines 18–26). The child's environment
  is `process.env` without `NODE_TEST_CONTEXT`, plus `npm_config_cache` as now. No assertion, test
  name or fixture changes.
- **Who does it:** the tester (Codex), in a red amendment run on the task branch. The amendment it
  is asked for is `Red amendment (trunk:dl-002-red-amendment-of-test-project.test.js-run-the-fixture-s-npm-commands-without-the-outer-node-test-context): test/project.test.js`.
  The bound check `red-tests-untouched` stays (directive `release-conventions`, "A faulty red
  test"): this decision-log is what lets the file change.
- **What the tester records in Execution Notes:** the `npm test` output of the amended test on the
  task branch. The aim is that only assertions that wait for green's code fail. If the amended test
  still fails the way described in Context, the tester records that and stops.
- **Then:** green resumes. `tests-green` must pass with `npm test` exit 0 and none of red's
  assertions weakened.
- **What does not change:** `package.json`'s `test` script, the specification, the governance and
  the other test files.

## Execution Notes

### capture

Product-owner (Claude Opus). Read for this capture: `npx --no-install wingfoil workflow next
sw-life-cycle-1-plan` (the step and the tasks waiting on `task-001`), `test/project.test.js` lines
1–150 on the task branch (`<worktree>`), and directive `release-conventions` lines 67–69. No test or
check was run. The Context's evidence is the developer's, from green.
