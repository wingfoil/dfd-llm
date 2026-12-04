---
type: bug
format: 1
title: "The tests-red check requires an npm test script during bootstrap"
origin: task-001-initialise-the-javascript-project
release: ""
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: bug-001-the-tests-red-check-requires-an-npm-test-script-during-bootstrap
status: draft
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
