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
