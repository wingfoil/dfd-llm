---
type: task
format: 1
id: task-007-the-claude-code-adapter
title: "The Claude Code adapter"
release: "0.1.0"
needs: [task-001-initialise-the-javascript-project, dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node]
tags: []
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
status: in-review
---

## Context

The only code that knows Claude Code's flags and output: it builds the arguments of a run and parses
its result. 0.1.0 runs ungrouped calls only, so this task builds the new run, not persisted; the
grouped run, the resume and the unknown-session recognition are 0.2.0 (spec § 9).

- **Implements:** `trunk:spec-001-dfd-llm-library-specification` § 7.3 (Claude Code 2.1.334: the new
  run not persisted, what each flag meets, the output), § 7.1 (the profile it meets), § 7.4 (the
  recordings as fixtures); module design § 13 (`src/agents/claude-code.js`, guidance). Requirement
  R-05.
- **Story:** US-1-06 (Claude Code, no tools) (`docs/bootstrap/stories.md`).
- **Comes from:** `trunk:rel-0.1.0`, written by `scope` › `write-tasks` of
  `trunk:sw-life-cycle-1-plan`.
- **Needs:** `trunk:task-001-initialise-the-javascript-project`. It also needs the
  `governance-evolution` that follows task-001 (`docs/inception.md` § 5): its decision-log does not
  exist yet, so its id cannot be in `needs` when this task is written; it is added with
  `memory amend` once that decision-log exists, and the task is not started before that change is
  applied.

## Acceptance

- The arguments of a new run, not persisted, for model `m`, asserted exactly (spec § 7.3, § 11):
  `-p`, `--output-format`, `json`, `--model`, `m`, `--tools`, `""`, `--setting-sources`, `""`,
  `--strict-mcp-config`, `--no-session-persistence`, `--settings`, `{"autoMemoryEnabled":false}`
  (each element one argument, the two empty strings included); they equal the invocation recorded in
  `test/fixtures/claude-code/success.json`.
- No flag that bypasses permissions, grants trust or carries a key; neither `--bare` nor
  `--safe-mode`.
- The parser returns: final text `result` (`null` when absent or empty), session id `session_id`
  (`null` when absent), error flag `is_error === true` or output that is not a JSON object, tokens
  input = `input_tokens` + `cache_creation_input_tokens` + `cache_read_input_tokens` (a missing
  member counts 0), output = `output_tokens`, `null` when `usage` is absent.
- Tests run on the recordings of `test/fixtures/claude-code/` (`success.json` unedited); a fault the
  recordings do not show is derived from a recording or stubbed, and the test says so (spec § 7.4).
- `npm test` → exit 0, type checks included.
- **Documentation:** JSDoc on the adapter's exports, each flag commented with the property of § 7.1
  it meets.

### Cases

- `success.json`'s standard output → its `result` as final text, its `session_id`, error flag false,
  tokens summed from `usage`;
- `usage` without `cache_read_input_tokens` → that member counted 0;
- no `usage` → tokens `null`;
- `is_error: true` → error flag true;
- standard output not JSON, or a JSON array → error flag true, final text `null`;
- `result` empty string → final text `null`;
- model `opus` → `--model opus` in the arguments, nothing else changes.

## Design

<!-- Filled at the start of the work. -->

One module, `src/agents/claude-code.js`, as `trunk:spec-001-dfd-llm-library-specification` § 13 cuts
it. It imports nothing (no `node:` module, so no need of
`trunk:task-006-the-default-transport`), and `src/index.js` does not export it. The names below are
internal, no contract, and are what red and green meet on, so no ADR is raised for them (directive
`adr-bounds`).

| Export | Does |
|---|---|
| `buildArgs(model)` → `string[]` | a new array with the arguments of a new run, not persisted (§ 7.3) |
| `parseOutput(stdout)` → `ParsedOutput` | parses the standard output; never throws for a string |

`ParsedOutput` is `{ finalText: string | null, sessionId: string | null, error: boolean,
tokens: { input: number, output: number } | null }`.

- Output that does not parse as JSON, or parses to anything but a non-null, non-array object, gives
  `{ finalText: null, sessionId: null, error: true, tokens: null }`.
- The unknown-session flag of § 7.3, the grouped run and the resume are 0.2.0 and are not built.
- **Ruled (N-029, approved):** the argument order of § 7.3 is the contract and `buildArgs` returns it
  exactly; the comparison with `success.json` is of the same flags, each paired with its value, the
  order between flags ignored, with the recording's model `sonnet`.

## Execution Notes

<!-- Every dev-loop step adds its own entry, a heading that starts with the step's name
(`### red`, `### green (round 2)`): what it did, the commands it ran and their evidence. The bound
check execution-notes refuses red, green, refactor or review without a non-empty entry. -->

### start (blocked, not pulled)

- Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-05. The task stays in `backlog`:
  `memory submit` was not run. This task's Context says it is not started before the
  `governance-evolution` that follows `trunk:task-001-initialise-the-javascript-project` is applied
  and in its `needs`; `trunk:spec-001-dfd-llm-library-specification` § 2.3 (last paragraph) says
  every other task of 0.1.0 needs that change. No evidence of it was found.
- Evidence, in <trunk checkout> on `main` at `c9fe4f4`:
  - `.wingfoil/dna.yaml` lines 48–49: `sources: []`, `tests: []`;
  - a content search of `.wingfoil/workflows/bindings.yaml` for `types` matched nothing;
  - a content search of `docs/memory/decision-log/` for `paths.sources`, `paths.tests`, "types
    check", "headless permissions" and "project sections" matched nothing;
  - `wingfoil://workflows/-/status` (`npx --no-install wingfoil --version` → `0.3.2`): one open
    instance, `sw-life-cycle-1-plan`, with no pending approval;
  - this file's `needs` is `[task-001-initialise-the-javascript-project]` only.
- The approver's ruling on this is already asked: notice N-011 (`docs/notices.md`, status open),
  raised on `trunk:task-002-canonical-json-and-the-validator-factories`, names tasks 003 … 011, this
  one included. No second question is raised.
- To go on: N-011 is ruled. If the change comes first, it is raised through `governance-evolution`,
  approved and applied, and its decision-log is added to this task's `needs` with `memory amend`.

### start (second run, not pulled)

- Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-05. The task stays in `backlog`:
  `memory submit` was not run.
- Notice N-013 was closed with "governance-evolution of bootstrap.md § 11 step 9 applied; its
  decision-log is in task-007's needs". The repository does not show either.
- Evidence, in <trunk checkout> on `main` at `ea2b734` (`git status --short --branch` → no change,
  level with `origin/main` as last fetched):
  - this file's `needs` is `[task-001-initialise-the-javascript-project]` only;
  - a file search of `docs/memory/decision-log/*` lists `dl-001`, `dl-002` and `dl-003` only;
  - `.wingfoil/dna.yaml` lines 48–49: `sources: []`, `tests: []`;
  - `git branch --all -v` lists, besides `main` and `origin/main`, only the branches of tasks 001,
    002, 006 and 007; none is a governance change's;
  - `wingfoil://workflows/-/status` (`npx --no-install wingfoil --version` → `0.3.2`): one open
    instance, `sw-life-cycle-1-plan`, with no pending approval.
- The approver's ruling in N-011 stands (tasks 002 … 011 stay unstarted until that change is
  applied), so no new question is raised. Open notices N-014 and N-015 report the same gap.
- To go on: the change of `docs/bootstrap/bootstrap.md` § 11 step 9 is raised through
  `governance-evolution`, approved and applied on `main`, and its decision-log is added to this
  task's `needs` with `memory amend`. Closing the notice before that only spends another run.

### start (third run, a ruling asked)

- Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-08. The task stays in `backlog`:
  `memory submit` was not run, so no `in-progress` slot is held while the question is open.
- The block of the two earlier runs is gone. In <trunk checkout> on `main`: this file's `needs`
  holds `dl-004`, whose status is `ready`; `.wingfoil/dna.yaml` lines 48–49 hold
  `sources: [src/, schemas/, bin/]` and `tests: [test/]`; `.wingfoil/workflows/bindings.yaml` lines
  18–20 bind `types`. `dl-004` asks nothing more of this task than its P6 condition (raise a `node:`
  import), which the Design does not meet.
- **The Acceptance cannot be met as written.** Its first bullet asks for the arguments exactly in the
  order of § 7.3, and for them to equal the invocation recorded in
  `test/fixtures/claude-code/success.json`. The two orders differ (read both: § 7.3, "New run, not
  persisted"; `success.json`, `invocation.args`):
  - § 7.3 and the Acceptance: `-p --output-format json --model <m> --tools "" --setting-sources ""
    --strict-mcp-config --no-session-persistence --settings {…}`;
  - the recording: `-p --output-format json --tools "" --setting-sources "" --strict-mcp-config
    --model sonnet --no-session-persistence --settings {…}`.
- The flags and values are the same; only the place of `--model <m>` differs. § 7.3 says
  `success.json` "holds the exact invocation below", which is not so for the order. `group-first.json`
  also has `--model` after `--strict-mcp-config`. No command was run against Claude Code, so that the
  CLI ignores the order is **unverified**; the order of § 7.3 is not the one of any new-run recording
  read here.
- **Asked of the approver:** approve = the order of § 7.3 is the contract, and the comparison with
  `success.json` is of the same flags, each with its value, the order between flags ignored, with the
  recording's model `sonnet`; reject = the recorded order is the contract, and § 7.3 and the
  Acceptance are amended to it.
- No test and no code was written; <worktree> has no change.

### start (fourth run, pulled)

- Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-09. The approver ruled the question of the
  third run: approved (N-029). The order of § 7.3 is the contract; the Acceptance stands as written,
  its "equal the invocation recorded" read as the same flags with their values, order between flags
  ignored, model `sonnet`. Nothing is amended. The Design's open point is closed.
- `memory submit task-007-the-claude-code-adapter` moves the task to `in-progress`; no code is
  written in this step.

### red

Tester (Codex, `gpt-6.2-sol`), 2026-12-09. Commit `cf76233` adds 21 red-first cases in
`test/claude-code.test.js` for `trunk:task-007-the-claude-code-adapter`. The tests use the task's
Acceptance, Cases and Design and `trunk:spec-001-dfd-llm-library-specification` § 7.1, § 7.3 and § 7.4.

- The `sonnet` and `opus` argument assertions pin the full ordered vector, including both empty
  arguments, and exclude extra flags. The `sonnet` comparison with `success.json` checks flag and
  value groups independent of order, as ruled in N-029.
- The parser assertions use recorded standard output for success and derive usage, error and
  missing-field variants from it. The suite labels the stubbed invalid JSON and non-object cases.
- `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` in <trunk checkout> exited 0 and
  listed this red step as ready with `record` evidence pending.
- `npm test` in <worktree> built declarations and exited 1 with 172 passes and one failure.
  `test/claude-code.test.js` reported `ERR_MODULE_NOT_FOUND` for `src/agents/claude-code.js`.
  The 21 case bodies and the final typecheck await green.
- `git diff --exit-code -- test/fixtures/claude-code/success.json` and `git diff --cached --check`
  in <worktree> exited 0. The staged change was `test/claude-code.test.js` alone.

### green

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-09. Commit `444a2ff` adds
`src/agents/claude-code.js` in <worktree> for `trunk:task-007-the-claude-code-adapter`: `buildArgs`
returns the arguments in the order of spec § 7.3, each flag commented with the § 7.1 property it
meets; `parseOutput` reads the output as the Design says and never throws for a string. It imports
nothing and `src/index.js` is unchanged. No test was edited.

- `npm test` in <worktree> exited 0: 193 tests, 193 pass, 0 fail (the 21 cases of
  `test/claude-code.test.js` included), then `npm run typecheck` (`tsc --noEmit`) ran without error.
- `git status --short` in <worktree> after the commit: no change.

### refactor

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-09. The green code of
`src/agents/claude-code.js` was read against the Design and the directives `code-quality` and
`project-documentation`: no duplication, no unused code, every export and helper typed. The one change
is a description on the JSDoc of the helper `count` (commit in <worktree>); behaviour and tests are
untouched.

- `npm test` in <worktree> exited 0: 193 tests, 193 pass, 0 fail, then `npm run typecheck` ran
  without error.
- `git status --short` in <worktree> after the commit: no change.

### review

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-09. Accepted `813358c` for
`trunk:task-007-the-claude-code-adapter` against its Acceptance, Cases and Design,
`trunk:spec-001-dfd-llm-library-specification` § 7.1, § 7.3 and § 7.4, and ruling N-029.

- In <trunk checkout>, `npx --no-install wingfoil --version` exited 0 and reported `0.3.2`.
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` exited 0 and listed this review
  as ready with `record` evidence pending.
- In <worktree>, `npm test` exited 0 with 193 passing tests, including all 21 adapter cases.
  Declaration generation and the separate `npm run typecheck` exited 0. The adapter cases check
  the exact ordered arguments for both models, including the two empty values, and compare the
  flags and values against the Claude Code 2.1.334 recording as N-029 specifies. The parser cases
  exercise malformed and non-object stdout, the error flag, missing usage and absent result fields.
  Live CLI behavior was not verified in this review.
- `src/agents/claude-code.js:1–44,56–90` documents the internal exports and launch flags. Only that
  module and its tests appear in `git diff --stat main...HEAD`.
  `git diff --exit-code 444a2ff^..HEAD -- test/claude-code.test.js` exited 0.
  `git diff --exit-code main...HEAD -- package.json package-lock.json src/index.js test/fixtures/claude-code`
  and `git diff --check main...HEAD` exited 0.
- The four direct dependencies have exact versions and agree with the lockfile's root and
  resolved entries (`package.json`, `package-lock.json:7–21,431–432,1642–1643,1713–1714,1739–1740`).

### For the retrospective

- A block notice (N-013) was closed as solved while the change it names was not on `main`; the
  closing is not checked against the repository.
- `workflow next` lists this task, like `trunk:task-002-canonical-json-and-the-validator-factories`
  and `trunk:task-006-the-default-transport`, as ready to start while its Context forbids it: the
  wait is written in prose only, not in `needs`, so a run is spent on each such task.

<!-- Observations that are not yet a bug or a decision; the retrospective starts from them. -->
