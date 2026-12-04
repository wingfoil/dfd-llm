---
type: plan
format: 1
title: "governance-evolution — tests-red in the bootstrap task"
workflow: "governance-evolution"
phase: "1"
element: ""
parent: ""
id: governance-evolution-1-plan
status: active
---

## Context

<!-- Why this run starts now, its preconditions, and what it produces. -->

**The approver's request (2026-12-04).** The trunk is stuck on
`trunk:task-001-initialise-the-javascript-project`, step `dev-loop.red`, with no notice open.
Settle it through this run, not by hand.

- **What fails.** The bound check `tests-red` (`scripts/checks/tests.mjs --expect red`, D7) rejects
  when `package.json` has no `scripts.test`. `task-001` is the task that creates the project's
  `package.json` and its `test` script (`trunk:spec-001-dfd-llm-library-specification` § 2.3), in
  green; the tester writes only `test/`, `tests/`, `docs/` (`config/runner.yaml` `role_scope`).
  So the red step of the bootstrap task cannot pass. Evidence: run
  `task-001-initialise-the-javascript-project/red/1` → `check-failed`, reason
  `tests-red: package.json has no test script, so the tests cannot be red`
  (`docs/runs/task-001-initialise-the-javascript-project.jsonl`).
- **Why the line waits silently.** Run `…/red/2` answered `blocked` and raised
  `trunk:bug-001-the-tests-red-check-requires-an-npm-test-script-during-bootstrap` (`draft`). The
  runner holds red until that bug leaves the open states, but the bug moves only through
  `raised-bug` / `origin-bug`, which `dev-loop` reaches after red: no step can move it. Evidence:
  `node scripts/runner/run.mjs --line trunk --dry-run` → `dev-loop.red@task:task-001-… waits for
  bug-001-…`, `waiting: 26 for what a task needs, 1 blocked`; `docs/notices.md` has no open entry.
- **What the approver asks the assessment to cover.**
  1. The check: how `tests-red` judges a red step when the project has no `test` script yet (for
     instance `node --test` over the test directories), while `tests-green` keeps requiring it.
  2. The bug: how `bug-001` is settled once the check is changed, so the runner relaunches red.
  3. The hold: that a step blocked on a bug only a later step can move waits with no notice; what
     the project's configuration can do, and what is reported to the common runner instead.
- **Preconditions.** `trunk:spec-001-dfd-llm-library-specification` approved; release `0.1.0`
  `in-development`; `task-001` `in-progress`.

## Steps

<!-- The ordered steps, with the role of each and what it produces. -->

## Handoff

<!-- What needs the approver, what the agent does alone, and when the run is done. -->

## Execution Notes
