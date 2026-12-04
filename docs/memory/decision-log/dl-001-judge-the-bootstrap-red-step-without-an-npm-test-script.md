---
type: decision-log
format: 1
title: "Judge the bootstrap red step without an npm test script"
origin: ""
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: dl-001-judge-the-bootstrap-red-step-without-an-npm-test-script
status: in-discussion
---

## Context

How does the red step of the task that creates the project's `test` script pass its check, and how
does the trunk get moving again? The answer is needed now: the approver asked for it on 2026-12-04
because the trunk is stuck on `trunk:task-001-initialise-the-javascript-project`, step
`dev-loop.red`. This decision-log rules the points of the assessment in
`trunk:governance-evolution-1-plan` (Execution Notes, `assess`), which holds the full evidence.
`origin` is `""`, so that no `dev-loop` step of a task iterates over it.

- **The check cannot pass.** `scripts/checks/tests.mjs` lines 14–16 reject red when `package.json`
  has no `scripts.test`. `task-001` creates that script in green
  (`trunk:spec-001-dfd-llm-library-specification` § 2.3), and the tester writes only `test/`,
  `tests/` and `docs/` (`config/runner.yaml` `role_scope`).
- **The hold cannot end.** Run `…/red/2` answered `blocked` on
  `trunk:bug-001-the-tests-red-check-requires-an-npm-test-script-during-bootstrap` (`draft`). The
  runner holds red while that bug is open (`scripts/runner/lib.mjs` `heldFor`, `OPEN_STATES`), and
  the steps that move it (`raised-bug`) come after red in `dev-loop`.
- **Nothing tells the approver.** A run that holds on open ids opens no notice
  (`scripts/runner/run.mjs` lines 1736–1738 set the hold; the assessment cites the rest).

No captured retrospective exists (`docs/memory/` has no `retrospective/`), so there is no
retrospective point to rule.

## Options

### The check (P1)

- **A. A project script behind the `tests-red` token** (proposed). Costs one new script, its test and
  a deviation to keep; leaves the common runner's files unchanged.
- **B. Add the `test` script to `package.json` before red.** No governance change, but it puts part of
  the task's implementation on the trunk before its test.
- **C. Let the tester write `package.json`.** Widens `role_scope` for every task to solve one.
- **D. Edit `scripts/checks/tests.mjs`, or wait for a runner version.** The file is the common
  runner's (`scripts/runner/manifest.mjs` `COMMON`), so a local edit fails `runner-manifest`.
  Whether a later runner version handles this case is **unverified**; waiting leaves the trunk stuck.

### The bug (P2)

- **A. Settle it in `apply`, with no fix task** (proposed): the governance change is the fix.
- **B. Plan a fix task in `0.1.0`** (directive `release-conventions`, Bugs): the task could not
  change the governance, and its own red would come after `task-001`, which waits for the bug.

### The silent hold (P3)

- **A. Stop `start` and `red` from holding on raised elements** (proposed): they open a `blocked`
  notice instead. Costs: those two steps can no longer raise an element or write `needs` themselves.
- **B. Leave it.** The same deadlock can recur, with no notice, whenever `start` or `red` raises an
  adr, a decision-log or a bug.
- **C. Take `draft` out of the bugs' `needs.open_states`.** It would also release tasks that really
  need an unfixed bug.

## Decision

**Proposed** by the facilitator (Claude Sonnet); it holds only once the approver approves this
decision-log, and the approval covers P1 … P4 together. To change one point, reject with the reason.

### P1 — `tests-red` bound to a project script

- `.wingfoil/workflows/bindings.yaml` (`version: 2`) binds `tests-red` to a new
  `scripts/checks/tests-red.mjs`. The token keeps its name. `tests-green` is unchanged and still
  requires `scripts.test`.
- When `package.json` has `scripts.test`, the script runs the common `tests.mjs --expect red`, found
  next to itself, with the same verdict.
- When it has none, the script runs `node --test` over `test/**/*.test.js`: a non-zero exit passes
  red, exit 0 rejects, and no matching file rejects and says so. The tests get the `npm_execpath`
  that `npm test` would give them, because `test/project.test.js` (commit `9cfe173`) runs npm
  through it.
- As with the common check, a non-zero exit passes red whatever its cause.
- `scripts/checks/tests-red.test.mjs` tests these cases (directive `wingfoil-cli`, rule 5).
- `apply` runs the new check on the tests of `9cfe173` and records whether the failures are the
  assertions' (red noted 1 passed, 6 failed). Not run yet.

### P2 — `bug-001` closed in `apply`, no fix task

- After the new check is committed and verified, the facilitator writes in the bug: severity `high`
  (it stops `task-001`, which every other `0.1.0` task needs), `release: "0.1.0"`, and the change that
  fixed it.
- The facilitator then moves it by `memory submit` through `open`, `triaged`, `planned`,
  `in-progress`, `in-review`, `resolved` to `closed`. Triage is otherwise the tech-lead's
  (`docs/pack-deviations.md` D2): this approval covers it for this bug only.
- This bug gets no fix task, as an exception to directive `release-conventions` (Bugs) for it only.
- `apply` checks that `workflow next` does not ask for its opening and triage again (**unverified**).
- The runner then relaunches red once the bug is closed and its home is level. The commit `9cfe173`
  stays on the task branch.

### P3 — only `green`, `refactor` and `review` hold on what they raise

The approver, not an agent (directive `runner`), adds to `config/runner.yaml`:

```yaml
phases:
  raising: [dev-loop.green, dev-loop.refactor, dev-loop.review]
```

- A `blocked` answer of `start` or `red` then opens a `blocked` notice with its reason, and their
  prompts lose the instructions to raise elements. Whoever reads the notice raises what is needed.
- `done` also leaves the list (the default is every step of `dev-loop`), with the same effect.
- Read from `scripts/runner/run.mjs` lines 1736–1738 and `lib.mjs` line 173, not run.
- Whether `workflow next` returns to `raised-*` for an element raised by `green`, `refactor` or
  `review` is **unverified**; `apply` records what it finds.

### P4 — record the deviation and correct the description

- `docs/pack-deviations.md` (version 1.1): a new entry D15 for `tests-red`, D7 adjusted, and P3's
  setting.
- Under "For WingFoil and its templates", for the approver to carry, each with the command that
  reproduces it, or marked as read from the code:
  1. `tests-red` cannot pass the task that creates the project's `test` script (a report for the
     common runner);
  2. a hold on an element that no step on the frontier can move should open a notice (common runner);
- The third item of the assessment is this project's own text, so it is corrected, not reported:
  `.wingfoil/workflows/custom/raised-bug.yaml` (`version: 2`) says that `raised-bug` has each bug the
  task raised opened and triaged, and that the runner holds a step that answered `blocked` on a bug
  until the bug is `resolved` or `closed`.

### What does not change

`AGENTS.md`, `dna.yaml`, `roles.yaml`, `memory.yaml`, the directives and the common runner's files.

### Consequences and who does what

- **Approver:** rules this decision-log; if approved, makes P3's edit under their own identity; after
  the push, brings the runner home level with the command the runner's log names.
- **Facilitator (`apply`):** P1, P2 and P4, with `node scripts/checks/governance-valid.mjs` passing
  before the governance change is committed.

## Execution Notes

### propose

Facilitator (Claude Sonnet). `npx --no-install wingfoil --version` → `0.3.2`. Read for this
proposal: the plan's assessment, `scripts/checks/tests.mjs`, `.wingfoil/workflows/bindings.yaml`,
`custom/dev-loop.yaml`, `custom/raised-bug.yaml`, `config/runner.yaml`, `docs/pack-deviations.md`,
the bug, `git show 9cfe173:test/project.test.js`, and the cited lines of `scripts/runner/`. No check,
test or runner command was run; `node scripts/runner/manifest.mjs --check` was refused by this
session's permissions.
