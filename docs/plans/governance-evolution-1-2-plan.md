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

1. `assess` (facilitator): the assessment, in the Execution Notes below.
2. `propose` (facilitator): the decision-log that rules points P1 … P5 of the assessment.
3. `approve` (approver): rules the decision-log.
4. `apply` (facilitator): the approved changes.
5. `close-retrospectives`: no retrospective is `captured`, so the runner's finalize closes it.

## Handoff

- **The approver:** approves or rejects the decision-log; after the push, brings the runner home
  level with the command the runner's log names, and closes `N-008`.
- **The agents:** everything else.
- **Done when** the new `distinct_from` of `review` is on `origin/main` and in the runner home, and
  the runner has relaunched `dev-loop.review` of `task-001`.

## Execution Notes

### assess

Facilitator (Claude Sonnet). WingFoil `0.3.2` (the pin; the session context's state is `90fe7c9`),
runner `1.2.14` (`scripts/runner/VERSION`). Sources: the approver's request above and the files and
commands cited. There is no captured retrospective (`docs/memory/` has no `retrospective/`). The
three points under **For the retrospective** of `trunk:task-001-initialise-the-javascript-project`
are not about this rule and are left to the retrospective.

#### The failure

- **Confirmed.** `dev-loop`'s `review` declares `distinct_from: [red, green, refactor]`
  (`.wingfoil/workflows/custom/dev-loop.yaml` line 72). `distinctViolation`
  (`scripts/runner/lib.mjs` lines 3109–3122) refuses a `reviewer` step, on a line with
  `reviewer_agent`, when the same agent name completed one of the listed phases on the element.
- **Run on the real records.** A temporary `node --test` file calling `distinctViolation` on
  `docs/runs/task-001-initialise-the-javascript-project.jsonl` (outside the repository, not
  committed; `node --test` → 1 test, 1 pass, the results below printed):

  | Case | Result |
  |---|---|
  | current rule, `codex-sol` | refused: Codex already ran `red` |
  | current rule, adapter `codex-terra` | refused, same reason |
  | `[green, refactor]`, before the launch | allowed |
  | `[green, refactor]`, after a run with a new session | allowed |
  | current rule, `reviewer_agent` removed | allowed |
  | current rule, reviewer `Claude Opus` | allowed |

- **Every task meets it:** red and review are both Codex's (`.wingfoil/dna.yaml` `team.agents`), and
  `0.1.0` has eleven tasks (`docs/memory/task/`).
- **The contradiction is with the brief too.** `docs/bootstrap/bootstrap.md` § 4: "red (tester), the
  release checks and rehearsal (qa) and review (reviewer) are Codex; specification, green and
  refactor are Claude." It puts red on the verifying side, and `review`'s list counts it as the work
  under review.

#### The rule

- **Proposed:** `review` declares `distinct_from: [green, refactor]`; `mode: fresh` stays.
- **What stays enforced:** the reviewer is never the agent that completed green or refactor, nor a
  session that did (`distinctViolation`).
- **The new session** no longer rests on `distinct_from` with respect to red. It rests on
  `mode: fresh` and on `codex-sol` declaring `resume: supported: false`
  (`.wingfoil/agents/custom/codex-sol.yaml`). The records show different Codex sessions for runs
  `red/1` … `red/6`.
- **The runner already uses this list for a red amendment:** a `qa` (Codex) step distinct from
  `green` and `refactor` (`scripts/runner/lib.mjs` line 2527). Run `red/6` is one. Under the current
  rule it, too, would count against the review.
- **What is lost.** The review no longer has a different agent from the tests' author:
  - a Case that red left untested, or an Acceptance that red misread, is more likely to be misread
    the same way by the review, which uses the same model;
  - a faulty or weak red test is judged by its author's model, red amendments included.
- **What still limits that loss:** the review works from the Acceptance, the Cases and the
  directives and exercises the error paths, not only the tests (`dev-loop.yaml` `review`); green is
  another provider and raises a faulty test
  (`trunk:dl-002-red-amendment-of-test-project.test.js-run-the-fixture-s-npm-commands-without-the-outer-node-test-context`
  is one case); the approver approves each release. None of these is a second provider checking the
  tests' coverage: that residual risk is accepted by the proposed rule.

#### The alternatives

| Alternative | Against `bootstrap.md` § 4 and `dna.yaml` |
|---|---|
| A Claude entry reviews | The provider that wrote the code reviews it: against "review (reviewer) [is] Codex" and "the agent that verifies is never the agent that writes". The runner compares entry names, so `Claude Opus` reviewing Sonnet's code passes it (table above) and loses what matters. |
| A Claude entry is the tester | The code's provider writes its tests: against "red (tester) [is] Codex". |
| A second Codex entry with another name | Passes the name check with the same provider and model: no real independence, and § 4 names three entries. |
| A third provider | None in the project: § 2 names the two agent CLIs. A new adapter and entry. |
| Remove `reviewer_agent` from `config/runner.yaml` | Keeps the list as written but checks sessions only, so it no longer refuses green's agent as reviewer by name. Weaker than the proposal, and not visible in the workflow. |
| Review by hand for each task | Eleven tasks in `0.1.0` stop for a person; tasks move without the approver (§ 6) and `reviewer` is an agent role. No run record or bound check from the runner for that step. |

#### The current task

- `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` →
  `dev-loop.review@task:task-001-initialise-the-javascript-project`, task `in-review`. No state of
  the task has to change.
- **Order:** `apply` commits the workflow, the runner pushes, the approver brings the runner home
  level (`.wingfoil` is in `HOME_PATHS`, `lib.mjs` line 509), and the next run launches the review.
- **`N-008`.** The runner has no automatic close for a `distinct-` notice (the `closeNotices` calls of
  `run.mjs`), and only `blocked-` and `decision-` notices hold a step (`run.mjs`, `openBlocked`). So
  the review relaunches with `N-008` still open; the approver closes it:
  `cd <runner home> && node scripts/runner/run.mjs --line trunk --close N-008 --how "<what solved it>"`.
  Read from the code, not run.
- **No other step has the same conflict.** The workflows declare `distinct_from` only on `green`
  (`[red]`: developer is Claude, red is Codex) and `review` (search of `.wingfoil/workflows`).
  `done` and `refactor` declare none. A review reject returns to green, whose rule is unchanged, and
  the next review sees only Claude's green and refactor. `release-submit` and
  `release-publishing` use `mode: fresh` without `distinct_from`.
- **Unverified:** that WingFoil accepts the changed workflow version in the running instance
  `sw-life-cycle-1-plan`; `apply` checks it with `workflow next`.

#### The record

- `docs/pack-deviations.md` D4 changes: say which phases `review` is distinct from, and why. D4 also
  says `distinct_from` is on "red, green and review", while `red` declares none
  (`dev-loop.yaml` lines 22–33): correct it in the same edit.
- **To report to the common runner** (through `docs/pack-deviations.md`, for the approver to carry).
  The refusal itself follows what the project declared, so it is not a runner defect. Two things are:
  1. The notice's unblock says to map the role "to another adapter in config/runner.yaml". With
     `agents: team`, `pickAdapter` takes the agent and adapter from `dna.yaml` and ignores the line's
     mapping (`lib.mjs` lines 128–137), and another adapter of the same agent is still refused (table
     above, `codex-terra`).
  2. The conflict shows only when the review is about to launch, after red, green and refactor have
     been paid for. It follows from `dna.yaml`, `dev-loop.yaml` and `reviewer_agent` alone, so
     `--doctor` could report it. That `--doctor` does not is read from `run.mjs`, where
     `distinctViolation` is called only on the launch path (lines 1501 and 1638); not run.

#### Also seen, outside this request

The task branch is `claude-sonnet/task-001-initialise-the-javascript-project` (`git worktree list`),
while directive `agent-branches` says `trunk/<id>`. `config/runner.yaml` sets no
`integration.task_branch`, and the runner's default is `{owner}/{id}` (`lib.mjs` line 180). It does
not block the review. `config/runner.yaml` is the approver's to change, or the directive is amended.

#### Points for the decision-log

- **P1.** `review` declares `distinct_from: [green, refactor]`; the residual risk above is accepted.
  `dev-loop.yaml` `version: 2`. No change to `dna.yaml`, `config/runner.yaml` or `AGENTS.md`.
- **P2.** Update D4 and the version of `docs/pack-deviations.md`.
- **P3.** The approver levels the runner home after the push and closes `N-008`.
- **P4.** Add the two runner reports.
- **P5.** Rule on the task branch name: align the configuration or the directive, or leave it for
  later with the reason. The approver did not ask for this one.

### apply

Facilitator (Claude Sonnet), applying
`trunk:dl-003-review-distinct-from-green-and-refactor-not-from-red-task-branches-named-as-agent-branches-says`.
The approver's ruling at the gate approves it as written. `npx --no-install wingfoil --version` →
`0.3.2`.

- **P1, done** (commit `82fa4ef`): `.wingfoil/workflows/custom/dev-loop.yaml` `version: 2`, `review`
  `distinct_from: [green, refactor]`; `mode: fresh` unchanged.
- **P2, done** (same commit): `docs/pack-deviations.md` 1.2, D4, including the claim about `red`.
- **P4, done** (same commit): the two reports under "For WingFoil and its templates".
- **P5, found done by the approver:** `git log -4 -- config/runner.yaml` shows `9fbe91d` (Roberto
  Pompermaier, `task_branch: "trunk/{id}"`); `git worktree list` shows the task's worktree on
  `trunk/task-001-initialise-the-javascript-project` at `0fb2afc`; `git branch -a` shows no
  `claude-sonnet/` branch.
- **The running instance:** at `82fa4ef`, `npx wingfoil workflow next sw-life-cycle-1-plan` still
  asks for `dev-loop.review` of `trunk:task-001-initialise-the-javascript-project` (`in-review`).
- **`governance-valid`, the script not run:** `node scripts/checks/governance-valid.mjs` was refused
  by this session's permissions. Its seven loaders were run one by one with `--format json`, as
  `npx wingfoil …` (`workflow list --all`, `workflow status`, `workflow next`, `dna show team`,
  `directives list`, `memory search`, `agent list`): each answered, with no non-empty `diagnostics`
  or `warnings` seen. They ran after commit `82fa4ef`, since WingFoil reads the configuration at
  `HEAD`; the decision-log asked for the check to pass before the commit, which was not met in
  that form.
- **Not run:** the runner, `npm test`, `runner-manifest` (neither commit of this step changes a
  runner file). That the runner now launches the review is **unverified**.
- **Left for the approver (P3):** after the runner's push, bring the runner home level with the
  command the runner's log names; then close `N-008`:
  `cd <runner home> && node scripts/runner/run.mjs --line trunk --close N-008 --how "<what solved it>"`.
