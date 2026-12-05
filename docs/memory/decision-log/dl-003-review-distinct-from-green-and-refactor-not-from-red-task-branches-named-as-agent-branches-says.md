---
type: decision-log
format: 1
title: "Review distinct from green and refactor, not from red; task branches named as agent-branches says"
origin: ""
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: dl-003-review-distinct-from-green-and-refactor-not-from-red-task-branches-named-as-agent-branches-says
status: in-discussion
---

## Context

<!-- The question and why it needs an answer now. origin: the id of the element whose step raised it ("" when none). -->

Which phases must `dev-loop`'s `review` be distinct from, and how does the trunk get moving again?
The answer is needed now: the approver asked for it on 2026-12-05 because the trunk is stuck before
the review of `trunk:task-001-initialise-the-javascript-project` (notice `N-008`). This decision-log
rules points P1 … P5 of the assessment in `trunk:governance-evolution-1-2-plan` (Execution Notes,
`assess`), which holds the full evidence. `origin` is `""`, so that no `dev-loop` step of a task
iterates over it.

- **The review is refused.** `review` declares `distinct_from: [red, green, refactor]`
  (`.wingfoil/workflows/custom/dev-loop.yaml` line 72). On a line with a `reviewer_agent`, the runner
  refuses a reviewer step run by an agent that completed one of those phases
  (`scripts/runner/lib.mjs` `distinctViolation`). Red and review are both Codex's
  (`.wingfoil/dna.yaml` `team.agents`), so every task meets the refusal.
- **The brief puts red on the verifying side** (`docs/bootstrap/bootstrap.md` § 4: red, the release
  checks and review are Codex; specification, green and refactor are Claude).
- **Seen in the assessment, not asked for:** the task branch is named `claude-sonnet/<id>`, while
  directive `agent-branches` says `trunk/<id>`.

No captured retrospective exists (`docs/memory/` has no `retrospective/`), so there is no
retrospective point to rule.

## Options

<!-- The options weighed, each with what it costs and what it gives. -->

### The review (P1)

- **A. `distinct_from: [green, refactor]`** (proposed). The reviewer is still never the agent, or the
  session, that wrote the code. Costs the separation between the reviewer and the tests' author.
- **B. A Claude entry reviews.** The provider that wrote the code reviews it, against § 4.
- **C. A Claude entry is the tester.** The code's provider writes its tests, against § 4.
- **D. A second Codex entry under another name.** Passes the name check with the same provider and
  model: no real independence.
- **E. A third provider.** Real separation from both, at the cost of a new adapter and entry; the
  project names two agent CLIs.
- **F. Remove `reviewer_agent` from `config/runner.yaml`.** Keeps the list as written but checks
  sessions only, so the code's author is no longer refused by name. Weaker than A.
- **G. Review by hand for each task.** Each of the eleven tasks of `0.1.0` would stop for a person,
  with no run record or bound check from the runner (§ 6: tasks move without the approver).

### The task branch name (P5)

- **A. Set `integration.task_branch: 'trunk/{id}'`** (proposed) and rename the one existing task
  branch. The directive stays as written. Costs an edit and a rename by the approver, together.
- **B. Amend `agent-branches` to `claude-sonnet/<id>`.** No rename, but the directive and its source
  (`docs/bootstrap/bootstrap.md`) would differ, and the name would follow an agent entry.
- **C. Leave it.** Nothing to do now; each new task adds a branch against the directive.

## Decision

<!-- What was decided, by whom, and the consequences. -->

**Proposed** by the facilitator (Claude Sonnet); it holds only once the approver approves this
decision-log, and the approval covers P1 … P5 together. To change one point, reject with the reason.

### P1 — `review` is distinct from `green` and `refactor`

- `.wingfoil/workflows/custom/dev-loop.yaml` (`version: 2`): `review` declares
  `distinct_from: [green, refactor]`. `mode: fresh` stays.
- "The agent that verifies is never the agent that writes" (`dna.yaml`, directive `agent-branches`)
  is read as: the reviewer never wrote the **code** under review. Writing the failing tests is part of
  verifying. Neither text changes.
- With respect to red, the new session rests on `mode: fresh` and on `codex-sol` declaring
  `resume: supported: false`, no longer on `distinct_from`.
- **Residual risk the approval accepts:** no second provider checks the tests' coverage. A Case that
  red left untested, or an Acceptance that red misread, is more likely to be misread the same way by
  the review, and a weak red test, amendments included, is judged by its author's model. The limits
  that remain: the review works from the Acceptance, the Cases and the directives and exercises the
  error paths; green is another provider and raises a faulty test; the approver approves each release.
- No other step has the conflict: only `green` (`[red]`) and `review` declare `distinct_from`, and a
  review reject returns to green, whose rule is unchanged.

### P2 — record the deviation

`docs/pack-deviations.md` (version 1.2), D4: say that `green` is distinct from `red` and `review` from
`green` and `refactor`, and why `red` is not in `review`'s list. Correct in the same edit D4's claim
that `red` declares `distinct_from` (it declares none).

### P3 — restarting `task-001`'s review

- No state of the task changes: it stays `in-review`.
- After `apply` is pushed, the approver brings the runner home level with the command the runner's log
  names. The next run is expected to launch the review.
- The approver then closes the notice:
  `cd <runner home> && node scripts/runner/run.mjs --line trunk --close N-008 --how "<what solved it>"`.
  Read from the code, not run: a `distinct` notice has no automatic close and does not itself hold the
  step.

### P4 — two reports for the common runner

Added to `docs/pack-deviations.md`, "For WingFoil and its templates", for the approver to carry, each
marked with how it was established:

1. the `distinct` notice's unblock says to map the role to another adapter in `config/runner.yaml`.
   With `agents: team`, `pickAdapter` takes agent and adapter from `dna.yaml` and ignores that mapping,
   and another adapter of the same agent is still refused;
2. a conflict that follows from `dna.yaml`, `dev-loop.yaml` and `reviewer_agent` alone shows only when
   the review is about to launch, after red, green and refactor are paid for; `--doctor` could report
   it (read from the code, not run).

The refusal itself follows what the project declared, so it is not reported as a defect.

### P5 — task branches become `trunk/<id>`

The approver, not an agent (directive `runner`), does both together right after approving, with no run
in progress:

1. adds `task_branch: 'trunk/{id}'` under a new `integration:` key of `config/runner.yaml`, and commits
   it under their own identity;
2. renames the existing branch, in `<trunk checkout>`:
   `git branch -m claude-sonnet/task-001-initialise-the-javascript-project trunk/task-001-initialise-the-javascript-project`.

Both are needed: for an existing worktree the runner computes the branch name from the setting and does
not compare it with the branch checked out there (`scripts/runner/run.mjs` `worktreeFor`), so the
setting without the rename would leave `done` integrating a branch name that does not exist. The effect
of the rename on the linked worktree and on the runner's tests of the configuration is **unverified**
(nothing was run).

### What does not change

`AGENTS.md`, `dna.yaml`, `roles.yaml`, `memory.yaml`, the directives and the common runner's files.
`config/runner.yaml` changes only as P5 says.

### Consequences and who does what

- **Approver:** rules this decision-log; if approved, does P5, brings the runner home level after each
  push that asks for it, and closes `N-008` (P3).
- **Facilitator (`apply`):** P1, P2 and P4, with `node scripts/checks/governance-valid.mjs` passing
  before the governance change is committed; checks with `npx --no-install wingfoil workflow next
  sw-life-cycle-1-plan` that the running instance still asks for the review of `task-001`
  (**unverified** until then).

## Execution Notes

### propose

Facilitator (Claude Sonnet). `npx --no-install wingfoil --version` → `0.3.2`. Read for this
proposal: the plan's assessment; `.wingfoil/workflows/custom/dev-loop.yaml`,
`custom/governance-evolution.yaml`; `.wingfoil/dna.yaml`; `.wingfoil/agents/custom/codex-sol.yaml`;
`config/runner.yaml`; directives `agent-branches`, `runner`, `wingfoil-cli`;
`docs/pack-deviations.md`; `docs/notices.md` `N-008`; the run records of `task-001`;
`scripts/runner/lib.mjs` (`pickAdapter`, `settings`, `taskBranch`, `amendmentStep`,
`distinctViolation`) and `run.mjs` (`worktreeFor`, the launch's `distinct_from` check).
`git worktree list` and `git branch -a` show the task branch `claude-sonnet/task-001-…` and no remote
copy of it. The assessment's table of `distinctViolation` cases was not run again. No check or test
was run in this step.
