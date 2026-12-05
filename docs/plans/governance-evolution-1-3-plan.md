---
type: plan
format: 1
title: "governance-evolution — the values the governance lacked after task-001"
workflow: "governance-evolution"
phase: "1-3"
element: ""
parent: ""
id: governance-evolution-1-3-plan
status: active
---

## Context

<!-- Why this run starts now, its preconditions, and what it produces. -->

**The approver's request (2026-12-05).** This is the planned `governance-evolution` of
`docs/bootstrap/bootstrap.md` § 11 step 9 and `trunk:spec-001-dfd-llm-library-specification` § 2.3
(last paragraph): right after the first task is `done`, set the values the governance lacked.
`trunk:task-001-initialise-the-javascript-project` is `done`; the starts of
`trunk:task-002-canonical-json-and-the-validator-factories`, `trunk:task-006-the-default-transport`
and `trunk:task-007-the-claude-code-adapter` stopped on it (notices `N-011`, ruled "wait", `N-012`,
`N-013`).

- **What the brief asks this run to set** (§ 11 step 9, § 8):
  - `paths.sources` and `paths.tests` in `.wingfoil/dna.yaml`, today `[]`;
  - `stacks.technologies` with versions: already listed in `dna.yaml`; check them against
    `package.json` and `package-lock.json` on `main`;
  - the `types` check: `npm run typecheck` bound in green, refactor and review
    (`.wingfoil/workflows/bindings.yaml` binds no such check today);
  - the headless permissions for the scripts task-001 created (`test`, `typecheck`, `build:types`,
    and `test:live` when it exists), in `config/runner.yaml` (the approver's file, directive
    `runner`);
  - the project sections of the built-in `testing`, `code-quality`, `code-review` and
    `documentation`: the exact commands, the folders, the JSDoc style;
  - the commands in `AGENTS.md`, outside its generated region.
- **Also seen during task-001, for the assessment to weigh:**
  1. no headless run may execute `npm audit`, which task-001's Acceptance asked for: the review was
     rejected and the step blocked until the approver's session ran it (notice `N-010`; the task's
     `### npm audit (approver's session)`);
  2. `@types/node` is not a dependency, and a source importing a `node:` module fails `typecheck`
     (task-001, **For the retrospective**); whether it belongs here or to the first task that needs
     it.
- **The tasks' `needs`.** Tasks 002 … 011 say in their Context that this run's decision-log is
  added to their `needs` with `memory amend` once it exists, and that they do not start before the
  change is applied. Say who adds it and when, so that the notices `N-012` and `N-013` can be
  closed after `apply`.
- **Preconditions.** `trunk:task-001-initialise-the-javascript-project` `done`;
  `trunk:governance-evolution-1-2-plan` applied; release `0.1.0` `in-development`.

## Steps

<!-- The ordered steps, with the role of each and what it produces. -->

## Handoff

<!-- What needs the approver, what the agent does alone, and when the run is done. -->

## Execution Notes
