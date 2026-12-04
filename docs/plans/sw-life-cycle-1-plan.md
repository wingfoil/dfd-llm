---
type: plan
format: 1
title: "sw-life-cycle — 1"
workflow: "sw-life-cycle"
phase: "1"
element: ""
parent: ""
id: sw-life-cycle-1-plan
status: active
---

## Context

<!-- Why this run starts now, its preconditions, and what it produces. -->

## Steps

<!-- The ordered steps, with the role of each and what it produces. -->

## Handoff

<!-- What needs the approver, what the agent does alone, and when the run is done. -->

## Execution Notes

### inception.frame

- Product-owner (Claude Opus, `claude-opus-5-5`), 2026-12-04. Wrote `docs/inception.md` (version
  1.0): purpose, users, scope in and out, success at `1.0.0`, the plan of releases of
  `docs/bootstrap/bootstrap.md` § 5 kept unrefined, constraints, risks, open points (none), next
  steps; every statement cites its bootstrap document.
- Evidence: `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` → next step
  `inception.frame`, evidence missing `produces`; `git var GIT_AUTHOR_IDENT` → `Claude Opus
  <noreply@anthropic.com>`; no decision-log overrides the bootstrap documents (no file under
  `docs/memory/` at the start of the step).
- Handoff: the approver rules `docs/inception.md` in `inception.approve`.

### specification.specify

- Architect (Claude Opus, `claude-opus-5-5`), 2026-12-04, after the approver approved
  `inception.approve` (run `sw-life-cycle-1-plan/frame/1`). Added and wrote
  `trunk:spec-001-dfd-llm-library-specification` (version 1.0): the public contracts of
  `docs/bootstrap/requirements.md` carried over unchanged with its section numbers (§ 1 … § 12),
  plus the trace requirement → story → use case (§ 1.2), the project layout of the first task with
  the pinned dependencies `yaml` 2.9.1, `ajv` 8.20.0, `typescript` 7.0.2 (§ 2.3), the issue-code
  catalogue (§ 5.3), the validator options (§ 5.4), a non-normative module design (§ 13), and nine
  choices the sources leave open, S1 … S9 (§ 14), for the approver's ruling. Open points: none.
- Evidence: `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` → next step
  `specification.specify`, actions `memory.add(type: tech-spec)`, `memory.submit`;
  `git var GIT_AUTHOR_IDENT` → `Claude Opus <noreply@anthropic.com>`; `npx --no-install wingfoil
  memory add --type tech-spec … --workflow sw-life-cycle-1-plan --step specification.specify` → id
  `spec-001-dfd-llm-library-specification`, commit `a04777f`; recordings checked by Grep on
  `test/fixtures/` (`claudeVersion` `2.1.334`, `codexVersion` `0.171.0`; the unknown-session texts
  in both `resume-unknown.json`); no file under `docs/memory/` before the step.
- Handoff: the approver rules the tech-spec in `specification.approve`; a reject returns to
  `specification.specify`.
