---
type: plan
format: 1
title: "governance-evolution — review distinct from red when Codex tests and reviews"
workflow: "governance-evolution"
phase: "1-2"
element: ""
parent: ""
id: governance-evolution-1-2-plan
status: active
---

## Context

<!-- Why this run starts now, its preconditions, and what it produces. -->

**The approver's request (2026-12-05).** The trunk stops at
`dev-loop.review@task:task-001-initialise-the-javascript-project` with notice `N-008` (kind
`distinct`): `distinct_from: agent Codex already ran red of task:task-001-initialise-the-javascript-project,
and line trunk is reviewed by Codex`. Settle it through this run, not by hand.

- **What fails.** `dev-loop`'s `review` declares `distinct_from: [red, green, refactor]`
  (`.wingfoil/workflows/custom/dev-loop.yaml`). On a line with a `reviewer_agent`, the runner
  refuses a reviewer step whose agent completed one of those phases on the element
  (`scripts/runner/lib.mjs` `distinctViolation`). Line `trunk` has `reviewer_agent: Codex`
  (`config/runner.yaml`), and red is the tester's, which is Codex too (`.wingfoil/dna.yaml`
  `team.agents`). Evidence: `docs/runs/task-001-initialise-the-javascript-project.jsonl` records red
  by Codex, start, green and refactor by Claude Sonnet; `docs/notices.md` `N-008`.
- **Why it is not one task's problem.** Every task's red is Codex's and every review is Codex's, so
  each task of `0.1.0` reaches the same refusal after refactor. The governance contradicts itself:
  `.wingfoil/dna.yaml` says the agent that verifies is never the agent that writes, with tester, qa
  and reviewer all Codex (`docs/bootstrap/bootstrap.md` § 4), while `review`'s `distinct_from`
  counts red as writing.
- **What the approver asks the assessment to cover.**
  1. The rule: whether `review` keeps its independence with `distinct_from: [green, refactor]`
     (the reviewer is never the agent that wrote the code; `mode: fresh` keeps a new session), and
     what is lost by not separating the reviewer from the tests' author.
  2. The alternatives: another reviewer agent for the line, another tester agent, a review by hand
     per task; each against `bootstrap.md` § 4 and `dna.yaml`.
  3. The current task: how `task-001`'s review restarts once the rule changes (notice `N-008`, the
     runner home levelled after the push), and that nothing else in `dev-loop` (`done`, the
     fallback to green) has the same conflict.
  4. The record: the deviation in `docs/pack-deviations.md` (D4), and whether the case is reported
     to the common runner.
- **Preconditions.** `trunk:governance-evolution-1-plan` `done`; release `0.1.0` `in-development`;
  `task-001` `in-review`, its green and refactor completed.

## Steps

<!-- The ordered steps, with the role of each and what it produces. -->

## Handoff

<!-- What needs the approver, what the agent does alone, and when the run is done. -->

## Execution Notes
