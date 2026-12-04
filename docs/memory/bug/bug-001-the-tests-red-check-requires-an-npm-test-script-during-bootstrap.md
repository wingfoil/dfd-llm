---
type: bug
format: 1
title: "The tests-red check requires an npm test script during bootstrap"
origin: task-001-initialise-the-javascript-project
release: "0.1.0"
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: bug-001-the-tests-red-check-requires-an-npm-test-script-during-bootstrap
status: in-progress
---

## Context

<!-- Why this bug exists. origin: the id of the element whose step raised it ("" when none);
release: the scope of the release it goes in, written at triage ("" until then). -->

The red check for `trunk:task-001-initialise-the-javascript-project` requires the root `test`
script. Adding that script is part of the task's implementation under
`trunk:spec-001-dfd-llm-library-specification` § 2.3. The tester's red step is limited to tests
and documentation by the `runner` and `release-conventions` directives.

- `git show --format=full 9cfe173 --stat` in `<worktree>` lists the committed `test/project.test.js`.
- `npm test` in `<worktree>` exits 1 with `Missing script: "test"` before running assertions.
- `docs/runs/task-001-initialise-the-javascript-project.jsonl`, record
  `task-001-initialise-the-javascript-project/red/1`, reports `tests-red:fail` because
  `package.json` has no `test` script. The task's committed red notes in `c445d53` record
  1 passing and 6 failing tests in a temporary npm package.

The red gate should be able to run the committed bootstrap tests and confirm that their assertions
fail on the skeleton before the developer adds the normal root `test` script in green.

## Severity

`high`: it stops `trunk:task-001-initialise-the-javascript-project`, which every other `0.1.0` task
needs.

## Resolution

Fixed by the governance change of
`trunk:dl-001-judge-the-bootstrap-red-step-without-an-npm-test-script` (P1), commit `d4935c4`:
`tests-red` is bound to `scripts/checks/tests-red.mjs`, which runs `node --test` when
`package.json` has no `test` script (`docs/pack-deviations.md` D15).

- `npm run test:checks` → 13 tests, 13 pass, the five of `tests-red.test.mjs` among them.
- `npm run test:checks -- test/project.test.js`, with that file restored from `9cfe173` into the
  trunk checkout and removed afterwards → of its 7 tests 1 passes and 6 fail, each with
  `ERR_ASSERTION`.
- Not run: `tests-red.mjs` itself on `9cfe173` (this session's permissions refused it). The runner
  runs it when it relaunches red.

No fix task, and the facilitator moves this bug to `closed`: both are the exceptions that
decision-log approves for this bug only (P2).
