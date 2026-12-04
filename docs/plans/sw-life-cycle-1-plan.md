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

### delivery.plan-release

- Product-owner (Claude Opus, `claude-opus-5-5`), 2026-12-04, after the approver approved
  `specification.approve` (run `sw-life-cycle-1-plan/specify/1`). From the plan of releases of the
  approved inception (`docs/inception.md` § 5, kept unrefined) wrote the release-line
  `trunk:rl-trunk` (`version: trunk`), moved to `active`, and the five releases on it, each with
  `kind: trunk` and `scope` equal to its `version`, Scope citing its use cases, stories,
  specification sections and `docs/bootstrap/requirements.md` § 12 Acceptance:
  `trunk:rel-0.1.0` `in-development`; `trunk:rel-0.2.0`, `trunk:rel-0.3.0`, `trunk:rel-0.4.0`,
  `trunk:rel-1.0.0` `planning` (`docs/pack-deviations.md` D5).
- Evidence: `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` → next step
  `delivery.plan-release`, actions `memory.add(type: release-line)`, `memory.add(type: release)`,
  `memory.submit`; `git var GIT_AUTHOR_IDENT` → `Claude Opus <noreply@anthropic.com>`;
  `npx --no-install wingfoil memory add --type release-line --title trunk --set version=trunk
  --workflow sw-life-cycle-1-plan --step delivery.plan-release` → `rl-trunk` (commit `bdc5420`),
  two `memory submit rl-trunk` → `draft → planning → active` (`2988783`, `4d58693`);
  `memory add --type release … --set version=<v> --set release-line=rl-trunk --workflow
  sw-life-cycle-1-plan --step delivery.plan-release` for 0.1.0, 0.2.0, 0.3.0, 0.4.0, 1.0.0
  (`ef1cac1` … `0c1a3fc`); `memory submit` → `rel-0.1.0` `draft → planning → in-development`
  (`b458a96`, `f33d39b`), the other four `draft → planning` (`4f47086` … `e832b88`); afterwards
  `workflow next sw-life-cycle-1-plan` → next step `scope.write-tasks@release:rel-0.1.0`.
- Handoff: none for the approver (release-lines and releases move without the approver); next
  `release-flow` › `scope` of `trunk:rel-0.1.0`.

### scope.write-tasks@release:rel-0.1.0

- Product-owner (Claude Opus, `claude-opus-5-5`), 2026-12-04. Wrote the eleven tasks of
  `trunk:rel-0.1.0`, each `release: "0.1.0"`, from `trunk:spec-001-dfd-llm-library-specification`
  § 2–§ 7 and § 12 (0.1.0), following its module design (§ 13), each with Context (stories, spec
  sections, requirements), Acceptance (naming its documentation) and Cases; all submitted
  `draft → backlog`:
  `trunk:task-001-initialise-the-javascript-project` (`needs: []`, the only one),
  `trunk:task-002-canonical-json-and-the-validator-factories`,
  `trunk:task-003-the-two-stage-answer-check`, `trunk:task-004-the-configuration-and-its-form-check`,
  `trunk:task-005-the-prompt`, `trunk:task-006-the-default-transport`,
  `trunk:task-007-the-claude-code-adapter`,
  `trunk:task-008-agent-availability-resolution-and-the-version-warning`,
  `trunk:task-009-one-call-input-override-run-and-outcome`,
  `trunk:task-010-the-client-its-errors-and-the-exports`, `trunk:task-011-the-type-test-and-the-readme`;
  every task after task-001 needs task-001 and the tasks it builds on.
- Evidence: `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` → next step
  `scope.write-tasks@release:rel-0.1.0`; `git var GIT_AUTHOR_IDENT` → `Claude Opus
  <noreply@anthropic.com>`; eleven `memory add --type task … --workflow sw-life-cycle-1-plan --step
  scope.write-tasks@release:rel-0.1.0` (`118b853` … `50dcb41`); eleven `memory submit` → `draft →
  backlog` (`d9f5595` … `b5e4e1a`); afterwards `workflow next sw-life-cycle-1-plan` → next step
  `scope.plan-bugs@release:rel-0.1.0`.
- **For the retrospective:** the inception (§ 5) says tasks 002 … 011 also need the
  `governance-evolution` that follows task-001, but its decision-log does not exist yet, so its id
  cannot be in their `needs` now and `need-closed` cannot hold them on it. Each task's Context says
  so and that the id is added with `memory amend` once that decision-log exists; until then nothing
  but that note keeps a task from starting before the change is applied.
- Handoff: none for the approver (tasks move without the approver); next `scope` › `plan-bugs` of
  `trunk:rel-0.1.0` (tech-lead).

### scope.plan-bugs@release:rel-0.1.0

- Tech-lead (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-04. No bug to plan for `trunk:rel-0.1.0`:
  the checkout holds no bug element, so no fix task was written, no bug was submitted to `planned`
  and none was moved to another release.
- Evidence: `npx --no-install wingfoil --version` → `0.3.2`; `npx --no-install wingfoil workflow
  next sw-life-cycle-1-plan` → next step `scope.plan-bugs@release:rel-0.1.0`; `git var
  GIT_AUTHOR_IDENT` → `Claude Sonnet <noreply@anthropic.com>`; a file search for
  `docs/memory/bug/**/*` → no files; a content search for `^type: bug` under `docs/` → no match;
  `git log --all --oneline -- docs/memory/bug` → no commit; `git branch -a` → `main` and
  `origin/main` only (no fetch run).
- Not verified here: `node scripts/checks/bugs-planned.mjs --element rel-0.1.0` and `wingfoil memory
  list --type bug` were not permitted in this session.
- Handoff: none for the approver; the step closes with the runner's finalize (`scope` › `plan-bugs`).
