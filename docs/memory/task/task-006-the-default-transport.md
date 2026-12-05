---
type: task
format: 1
id: task-006-the-default-transport
title: "The default transport"
release: "0.1.0"
needs: [task-001-initialise-the-javascript-project, dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node]
tags: []
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
status: backlog
---

## Context

The default `transport`: the one place the library starts a process. Everything else reaches the
agents through the seam `(invocation) => Promise<TransportResult>`, so tests inject it.

- **Implements:** `trunk:spec-001-dfd-llm-library-specification` § 7.1 (arguments only, no shell,
  standard input, the inherited environment never written anywhere, timeout and process-group
  termination, `TransportResult`, the invocation's shape), the temporary run directories of § 6.2
  step 3 and § 2.1 (determinism); module design § 13 (`src/transport.js`, guidance). Requirement
  R-05 (the launch half).
- **Story:** US-1-06 (Claude Code, no tools) (`docs/bootstrap/stories.md`).
- **Comes from:** `trunk:rel-0.1.0`, written by `scope` › `write-tasks` of
  `trunk:sw-life-cycle-1-plan`.
- **Needs:** `trunk:task-001-initialise-the-javascript-project`. It also needs the
  `governance-evolution` that follows task-001 (`docs/inception.md` § 5): its decision-log does not
  exist yet, so its id cannot be in `needs` when this task is written; it is added with
  `memory amend` once that decision-log exists, and the task is not started before that change is
  applied.

## Acceptance

- An invocation `{ agent, executable, args, stdin, cwd, timeoutMs }` runs `executable` with `args` as
  separate arguments, never through a shell, with `stdin` written to standard input and closed,
  `cwd` as working directory, in its own process group.
- It resolves `{ exitCode, stdout, stderr, timedOut }` for every process that ran (non-zero exit
  included) and rejects only when the process cannot be started.
- On timeout: `SIGTERM` to the process group, `SIGKILL` 5 seconds later if still alive;
  `timedOut: true`, the output read so far kept.
- A helper creates a new empty directory under `os.tmpdir()` for each run and removes it afterwards,
  on every path (success, failure, timeout, rejection); its name never reaches an outcome or the
  prompt.
- Tests run small Node.js scripts as the "agent" (`process.execPath` with a script under
  `test/fixtures/`), never an agent CLI; no network, no login, no token (spec § 11).
- `npm test` → exit 0, type checks included; the library prints nothing.
- `@types/node` is added as a development dependency, major 22, pinned exact in `package.json` and `package-lock.json`, after `npm audit` (spec § 2.1; `trunk:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node` P6). The task checks the exact version to pin, whether TypeScript `7.0.2` also needs `types: ["node"]` in `tsconfig.json`, and whether the published declarations then refer to Node.js types; if they do, it raises an ADR.
- **Documentation:** JSDoc on the transport, the invocation and `TransportResult` types.

### Cases

- a script echoing standard input → `stdout` equals `stdin`, `exitCode` 0, `timedOut` false;
- an argument holding spaces, quotes and `$(…)` → received unchanged as one argument (no shell);
- a script exiting 3 and writing to standard error → resolves `exitCode` 3, `stderr` kept;
- a script sleeping past `timeoutMs` → `timedOut` true, the process group gone;
- a script ignoring `SIGTERM` → killed by `SIGKILL` after 5 seconds (timer injectable or a short
  test-only grace, said in the test);
- a script spawning a child → the child is terminated with the group on timeout;
- an executable that does not exist → rejects;
- the run directory → exists and is empty when the process starts, removed after each of the paths
  above.

## Design

<!-- Filled at the start of the work. -->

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
- Evidence, in <trunk checkout> on `main` at `b767100`:
  - `.wingfoil/dna.yaml` lines 48–49: `sources: []`, `tests: []`;
  - `.wingfoil/workflows/bindings.yaml` binds no `types` check;
  - `docs/memory/decision-log/` holds `dl-001`, `dl-002` and `dl-003` only; a content search of it
    for `paths.sources`, `paths.tests`, "types check", "headless permissions" and "project
    sections" matched nothing;
  - this file's `needs` is `[task-001-initialise-the-javascript-project]` only.
- The approver's ruling on this is already asked: notice N-011 (`docs/notices.md`, status open),
  raised on `trunk:task-002-canonical-json-and-the-validator-factories`, names tasks 003 … 011, this
  one included. No second question is raised.
- To go on: N-011 is ruled. If the change comes first, it is raised through `governance-evolution`,
  approved and applied, and its decision-log is added to this task's `needs` with `memory amend`.

### start (round 2, blocked, not pulled)

- Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-05. The task stays in `backlog`:
  `memory submit` was not run.
- Notice N-012 is closed with "governance-evolution of bootstrap.md § 11 step 9 applied; its
  decision-log is in task-006's needs". The repository does not show either.
- Evidence, in <trunk checkout> on `main` at `fbb54e6` (clean, and `git branch -a -vv` shows it
  level with the local `origin/main` ref; the remote itself was not queried, the run is refused it):
  - this file's `needs` is still `[task-001-initialise-the-javascript-project]`;
  - `.wingfoil/dna.yaml` lines 48–49: `sources: []`, `tests: []`;
  - a search of `.wingfoil/dna.yaml` and `.wingfoil/workflows/bindings.yaml` for `types` finds no
    `types` check;
  - `docs/memory/decision-log/` holds `dl-001`, `dl-002` and `dl-003` only;
  - `git log --all` shows, after the ruling's commit `ca3ec63`, only notice closures, run records
    and Execution Notes by their subjects, no governance change.
- The approver ruled N-011: tasks 002 … 011 stay unstarted until that change is applied. Notice
  N-014 (open, on `trunk:task-002-canonical-json-and-the-validator-factories`) already reports the
  same gap, so no new question is raised.
- To go on: raise `governance-evolution` for `docs/bootstrap/bootstrap.md` § 11 step 9, have it
  approved and applied on `main`, with its decision-log added to this task's `needs` by
  `memory amend`. If it was applied in another checkout, bring those commits to `main` here.

### For the retrospective

- N-012 was closed as solved while the change it names was not on `main`; this cost one more run of
  `start`.

<!-- Observations that are not yet a bug or a decision; the retrospective starts from them. -->
