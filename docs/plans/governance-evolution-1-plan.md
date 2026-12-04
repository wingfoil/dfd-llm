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

1. `assess` (facilitator): the assessment, in the Execution Notes below.
2. `propose` (facilitator): the decision-log that rules points P1 … P4 of the assessment.
3. `approve` (approver): rules the decision-log.
4. `apply` (facilitator): the approved changes; the approver makes the one in `config/runner.yaml`.
5. `close-retrospectives`: no retrospective is `captured`, so the runner's finalize closes it.

## Handoff

- **The approver:** approves or rejects the decision-log; edits `config/runner.yaml` if P3 is
  approved; after the push, brings the runner home level with the command the runner's log names.
- **The agents:** everything else.
- **Done when** the new `tests-red` binding is on `origin/main` and in the runner home, `bug-001` is
  `closed`, and the runner has relaunched `dev-loop.red` of `task-001`.

## Execution Notes

### assess

Facilitator (Claude Sonnet). WingFoil `0.3.2` (`npx --no-install wingfoil --version`), runner
`1.2.14` (`scripts/runner/VERSION`), Node.js `v22.23.5` (`node --version`). Sources: the approver's
request above, the files and commands cited. There is no captured retrospective (`docs/memory/` has
no `retrospective/`), and `task-001`'s **For the retrospective** is empty.

#### The check

- **Confirmed.** `scripts/checks/tests.mjs` rejects both `red` and `green` when `package.json` has no
  `scripts.test`; `package.json` has only `test:runner` and `test:checks`. Run
  `task-001-initialise-the-javascript-project/red/1` records that reason
  (`docs/runs/task-001-initialise-the-javascript-project.jsonl`).
- **`tests.mjs` cannot be edited here.** It is a common runner file (`scripts/runner/manifest.mjs`
  `COMMON`, `scripts/runner/MANIFEST.sha256` line 11). A local edit fails `runner-manifest`, which
  D7 binds to the release checks, and directive `runner` keeps those files unchanged.
- **What the project owns** is `.wingfoil/workflows/bindings.yaml`. `tests-red` can be bound to a new
  project script, for instance `scripts/checks/tests-red.mjs`; the token stays `tests-red`, which the
  runner names when it builds a red amendment (`scripts/runner/lib.mjs` line 2528).
- **What the script should do:**
  - `package.json` has `scripts.test`: run the common `tests.mjs --expect red`, unchanged behaviour;
  - no `scripts.test`: run `node --test` over `test/**/*.test.js`, the tester's part of the glob of
    spec § 2.3; non-zero exit passes red, exit 0 rejects;
  - no file matches: reject, and say so. `node --test "test/**/*.test.js"` in the trunk checkout,
    which has no such file, printed `tests 0` and no failure.
- **A trap the script must avoid.** `test/project.test.js` (commit `9cfe173`) runs npm through
  `process.env.npm_execpath` (its `npm()` helper). A bare `node --test` does not get that variable
  from npm, so the pack test would fail for the wrong reason. The fallback has to give the tests the
  environment `npm test` gives them. `apply` verifies on `9cfe173` that the failures are the
  assertion failures red recorded (1 passed, 6 failed, in the task's `### red` note). Not run here.
- **`tests-green` is unchanged** and keeps requiring `scripts.test`.
- **Also needed:** a test of the new script under `scripts/checks/` (directive `wingfoil-cli` rule 5);
  a new entry in `docs/pack-deviations.md`, with D7 adjusted; the `version` of `bindings.yaml`.
- **Rejected alternatives.** Adding the `test` script before red puts the developer's work on the
  trunk ahead of the test. Letting the tester write `package.json` widens `role_scope` for one task.
  A later runner version that handles this case is the better lasting fix; whether one exists is
  **unverified**.

#### The bug

- `trunk:bug-001-the-tests-red-check-requires-an-npm-test-script-during-bootstrap` is `draft`
  (`npx --no-install wingfoil memory history bug-001-…`), with `release: ""` and no severity.
- **Triage does not release the hold.** The `held` id of run `…/red/2` holds the task while the bug
  is in any of `OPEN_STATES` (`scripts/runner/lib.mjs` lines 2842–2889), which include `open`,
  `triaged`, `planned`, `in-progress` and `in-review`. The bug has to reach `resolved` or `closed`.
- **Proposed:** `apply`, after the new check is committed and verified, writes the severity,
  `release: "0.1.0"` and what fixed it in the draft, then moves the bug by `memory submit` through
  `open`, `triaged`, `planned`, `in-progress`, `in-review`, `resolved` to `closed`. Bugs move without
  the approver (D2), and `bugs-planned` accepts only `closed` for a bug of the release.
- **The decision-log should rule** that this bug has no fix task, since the governance change fixes it.
  Directive `release-conventions` otherwise expects a fix task for a planned bug.
- **Relaunch order.** The runner takes bindings and check scripts from its home
  (`scripts/runner/run.mjs` lines 646–705). `.wingfoil` and `scripts/checks` are `HOME_PATHS`
  (`lib.mjs` line 509), so after the push it stops until the home is level (`run.mjs` lines
  1065–1080). The approver runs the command its log names; red then relaunches with the new check.
- **Red's earlier commit stays usable.** `red-tests-untouched` reads from the first red run's base to
  the last completed run's head, so a red that commits no new test does not narrow the range (its
  header comment). `execution-notes-red` already has a `### red` entry to read.
- **To verify in `apply`:** that `workflow next` does not ask for `origin-bug`'s open and triage again
  once the bug is `closed` (**unverified**).

#### The hold

- **Cause.** In `dev-loop`, `raised-adr`, `raised-decision-log` and `raised-bug` come after `red`. A
  `start` or `red` that answers `blocked raised <id>` is held until the element is closed, but the
  steps that move it are later in the same loop. This follows for any of the three types, not only
  bugs; observed only for `bug-001`.
- **Why it is silent.** A run that holds on open ids opens no notice, only a log line
  (`run.mjs` lines 1733–1788). Later runs record a `work` hold, also with no notice (lines
  1392–1394). The approver's request reports the dry run that shows it and the empty open notices.
- **What the configuration can do.** `config/runner.yaml` can set
  `phases.raising: [dev-loop.green, dev-loop.refactor, dev-loop.review]` (the default is
  `[dev-loop]`, `lib.mjs` line 173). A blocked `start` or `red` then holds on no id and opens a
  `blocked` notice with its reason (`run.mjs` lines 1736–1788). Their prompt also loses the raising
  instructions (`lib.mjs` lines 2750–2751; `run.mjs` line 1530). Read from the code, not run.
- **Who edits it.** Directive `runner` forbids an agent to change `config/runner.yaml`, so the
  decision-log hands the approver the exact lines.
- **Not proposed:** removing `draft` from `needs.open_states` for bugs. It would also release tasks
  that really need an unfixed bug.
- **To report to the common runner** (to be written in `docs/pack-deviations.md` with the command that
  reproduces each, for the approver to carry, directive `wingfoil-cli`):
  1. `tests-red` cannot pass the task that creates the project's `test` script;
  2. a hold on an element that no step on the frontier can move should open a notice;
  3. `dev-loop`'s `raised-bug` says "until every bug it raised is triaged", but the runner holds until
     the bug is `resolved` or `closed`. That description is this project's own workflow text, so
     the decision-log can correct it.

#### Points for the decision-log

- **P1.** Bind `tests-red` to a project script with the bootstrap fallback; `tests-green` unchanged.
- **P2.** Settle `bug-001` to `closed` in `apply`, with no fix task.
- **P3.** The approver restricts `phases.raising` to `green`, `refactor` and `review`.
- **P4.** Record the deviation and the three reports in `docs/pack-deviations.md`; correct the
  description of `raised-bug` to what the runner does.

#### Not checked here

`node scripts/checks/governance-valid.mjs` and `node scripts/runner/manifest.mjs --check` were refused
by this session's permissions, so neither was run. The runner was not run (directive `runner`). The
task branch's tests were not run.

### apply

Facilitator (Claude Sonnet), applying
`trunk:dl-001-judge-the-bootstrap-red-step-without-an-npm-test-script`. The approver's ruling at the
gate approves it as written (P1 … P4).

- **P1, done** (commit `d4935c4`): `scripts/checks/tests-red.mjs` and `tests-red.test.mjs`;
  `bindings.yaml` `version: 2`. `npm run test:checks` → 13 tests, 13 pass.
- **The red tests of `9cfe173`:** `npm run test:checks -- test/project.test.js`, with the file put in
  the trunk checkout by `git restore --source=9cfe173 --worktree -- test/project.test.js` and removed
  afterwards → 20 tests, 14 pass, 6 fail: the 13 checks' tests pass, and of the 7 of
  `project.test.js` 1 passes and 6 fail, each with `code: 'ERR_ASSERTION'`. The count is the one the
  task's `### red` note records. `git diff 9cfe173 HEAD -- package.json README.md .gitignore` was
  empty before the run.
- **P2, done:** `bug-001` completed (severity `high`, `release: "0.1.0"`, resolution) and moved by
  seven `memory submit` from `draft` to `closed`. `closed` is not in the runner's `OPEN_STATES`
  (`scripts/runner/lib.mjs` lines 2842–2843).
- **P2, the opening and triage:** `npx --no-install wingfoil workflow status` shows
  `dev-loop.red` for `task-001` and no `origin-bug` step. `raised-bug` comes after red, so that it
  does not ask for them once red completes is read from
  `node_modules/wingfoil/dist/workflow/deduce.js` (state evidence is at or after the phase's exit
  state), **not run**.
- **P3:** made by the approver, commit `440c6ae` (`config/runner.yaml` `phases.raising`).
- **P3, what `workflow next` does with an element raised later** (left unverified by the
  decision-log; read from `deduce.js` lines 517–550, **not run**): a `raised-*` phase is a live
  query, counted complete once a later phase is complete. For an element raised by `green` before
  `green` ever completed, `workflow next` returns to `raised-*`. For one raised by `refactor` or
  `review` (or by `green` after a review reject, if `refactor`'s earlier record still counts:
  **unverified**), it does not: the runner holds the step and no step on the frontier moves the
  element. A bug raised by `green` also stays held after `raised-bug` triages it, until it is
  `resolved` or `closed`. So the silent hold of P3 can recur there. Recorded in
  `docs/pack-deviations.md`; changing it needs a new decision of the approver's.
- **P4, done:** `docs/pack-deviations.md` 1.1 (D7, D15, D16, the reports);
  `raised-bug.yaml` `version: 2`.
- **`governance-valid`:** the script was refused by this session's permissions. Its seven loaders
  were run one by one with `--format json` at `d4935c4` (`workflow list --all`, `workflow status`,
  `workflow next`, `dna show team`, `directives list`, `memory search`, `agent list`): each answered,
  with no non-empty `diagnostics` or `warnings`. `dna show team` ran as `npx wingfoil`. They ran
  after the commit, since WingFoil reads the configuration at `HEAD`.
- **Not run:** `tests-red.mjs` on the task's worktree, `runner-manifest` (no file of the runner's
  changed: `git diff --stat baa796b HEAD`), the runner.
- **Left for the approver:** after the runner's push, bring the runner home level with the command
  the runner's log names; the runner then relaunches red.
