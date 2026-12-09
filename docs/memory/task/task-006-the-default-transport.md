---
type: task
format: 1
id: task-006-the-default-transport
title: "The default transport"
release: "0.1.0"
needs: [task-001-initialise-the-javascript-project, dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node]
tags: []
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
status: in-review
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

One module, `src/transport.js`, as `trunk:spec-001-dfd-llm-library-specification` § 13 cuts it. It
imports `node:` modules only, and `src/index.js` does not export it (wiring it to `options.transport`
belongs to the client's task). The invocation and `TransportResult` are fixed by § 7.1; the names
below are internal, no contract, and are what red and green meet on, so no ADR is raised for them
(directive `adr-bounds`). What this says about Node.js behaviour is **unverified**: green checks it by
running it.

### Names

| Export | Is |
|---|---|
| `defaultTransport(invocation)` | `createTransport()` with its defaults: the transport of § 7.1 |
| `createTransport({ killGraceMs = 5000 } = {})` | returns a transport `(invocation) => Promise<TransportResult>`; `killGraceMs` is the time between `SIGTERM` and `SIGKILL`, set short only by tests |
| `withRunDirectory(use)` | creates a directory with `mkdtemp` under `os.tmpdir()` (prefix `dfd-llm-`), returns what `await use(directory)` returns or rejects with what it rejects with, and removes the directory and its content in both cases |

JSDoc typedefs `Invocation`, `TransportResult` and `Transport`, without any Node.js type.

### The process

- `spawn(executable, args, { cwd, shell: false, detached: true })` with the three streams piped;
  `detached` gives the child its own process group. No `env` option: the child inherits the
  environment, and the module never reads or writes it. `agent` is not used by this transport.
- `stdin` is written as UTF-8 and the stream closed. A child that exits without reading it (`EPIPE`)
  does not reject.
- `stdout` and `stderr` are collected as bytes and decoded as UTF-8 once, at the end, so a character
  split between two chunks stays whole.
- A spawn that fails (executable or `cwd` not there, no permission) rejects with Node.js's error.
  Every process that started resolves; `exitCode` is `null` when a signal ended it.
- Nothing is printed on any path (§ 2.1).

### Timeout

- After `timeoutMs`: `timedOut` becomes `true` and `SIGTERM` goes to the group
  (`process.kill(-pid, …)`; a group already gone is not an error). `killGraceMs` later `SIGKILL` goes
  to the group if any of it is still alive.
- The end of the direct child does not cancel the `SIGKILL`: a descendant that ignores `SIGTERM` is
  still killed. After a timeout the promise resolves only once the group is gone or has been sent
  `SIGKILL`.
- After `SIGKILL` the transport closes its ends of the pipes, so a descendant that left the group and
  holds them cannot keep the promise pending.
- A child that exits by itself while a descendant still holds a pipe is not finished: it ends at the
  timeout, with `timedOut: true`.
- Both timers are cleared once the promise settles.

### The run directory

The transport takes `cwd` from the invocation and creates no directory: the caller wraps each run in
`withRunDirectory` (§ 6.2 step 3). A directory that cannot be created rejects before `use` is called
(§ 6.4, preparation failure). A removal that fails is ignored, so it never replaces the run's result
or error; the specification does not say what happens then.

### `@types/node`

Green adds it (Acceptance, `trunk:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node`
P6): `npm audit`, then `npm install --save-exact --ignore-scripts` of a version of major 22, and
the three checks the Acceptance names. The comment and cast on `import.meta.dirname` in
`src/index.js` say the package is not a dependency, so green updates them. An ADR is raised only if
the published declarations refer to Node.js types.

### Tests

`test/transport.test.js`, with the "agent" scripts under `test/fixtures/`, run with
`process.execPath`. The case that ignores `SIGTERM` uses `createTransport` with a short `killGraceMs`
and says so. The cases of a group or a child that is gone check the process ids the scripts print.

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

### start (round 3, pulled)

- Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-05. The block of round 2 is gone (notice
  N-015, closed): Design is filled and the task is pulled to `in-progress` by `memory submit`. No
  code, test, `package.json` or `package-lock.json` was changed, and no test or check was run.
- Evidence, read before the submit in <trunk checkout> on `main` at `286ef05`:
  - `trunk:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node`
    is `ready` and in this task's `needs`; `trunk:task-001-initialise-the-javascript-project` is
    `done` (their files' frontmatter);
  - its P1 and P2 are there: `.wingfoil/dna.yaml` holds `sources: [src/, schemas/, bin/]` and
    `tests: [test/]`; `.wingfoil/workflows/bindings.yaml` binds `types`;
  - its P3 is there: the four `project-*.md` files are in `.wingfoil/directives/custom/`;
  - its P4 entries are in `config/runner.yaml` (a search for `npm audit` matches lines 82–83);
  - its P6 is in the Acceptance above and in the specification's § 2.1;
  - `npx --no-install wingfoil --version` → `0.3.2`;
  - `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` lists
    `dev-loop.start@task:task-006-the-default-transport`;
  - `git rev-parse HEAD main` in <worktree> gave `286ef05…` twice: the task branch is cut from the
    current `main`.
- The Context's sentence that the decision-log "does not exist yet" is out of date; the `needs` and
  Acceptance carry the change.

### red

Tester (Codex, `gpt-6.2-sol`), 2026-12-05. Commit `25b36ac` on
`trunk/task-006-the-default-transport` adds the red tests for
`trunk:task-006-the-default-transport`. The tests use `process.execPath` and the local fixture
`test/fixtures/transport-agent.js`.

- `test/transport.test.js` covers standard input and EOF, literal arguments, environment
  inheritance, exit codes and captured output, early stdin closure, process-group timeouts,
  descendant termination, spawn errors, run directory cleanup, and library silence. The test for
  `SIGKILL` sets a test-only grace period of 250 ms.
- `test/project.test.js` checks that `@types/node` is pinned to an exact major 22 version in the
  development dependencies and lockfile.
- `npx --no-install wingfoil --version` reported `0.3.2`. In <trunk checkout>,
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` listed this red step as ready
  with `record` evidence pending.
- `npm test` in <worktree> built declarations and exited 1 with 172 passing tests and two failures.
  The `@types/node` pin assertion failed because the dependency is absent. The transport suite
  failed to load with `ERR_MODULE_NOT_FOUND` for `src/transport.js`. The eight transport test
  bodies and the final typecheck remain to run in green.
- `git diff --cached --check` in <worktree> exited 0 before the test commit.

### green (blocked on a faulty red test)

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-05. The code is written and committed; the
step is not complete, because `npm test` fails on a fault of the red test, raised as
`trunk:dl-005-red-amendment-of-the-transport-tests-their-process.stdout-mock-swallows-the-test-runner-s-own-reports`.
No test file was changed in any commit.

- Commits on `trunk/task-006-the-default-transport`: `0f3e014` (`@types/node`, `tsconfig.json`,
  `src/index.js`) and `c5ca93c` (`src/transport.js`). `package.json` and `package-lock.json` changed
  in `0f3e014`.
- `src/transport.js` follows Design. `README.md` is unchanged: the module is not exported.
- `@types/node`: `npm audit` → "found 0 vulnerabilities" before and after;
  `npm install --save-exact --ignore-scripts --save-dev @types/node@22` pinned `22.20.7` (it brings
  `undici-types` `6.21.0`). That it is the newest 22.x is **unverified** (`npm view` of this package
  was refused).
- TypeScript `7.0.2` needs `types: ["node"]`: with the package installed and no `types`,
  `npm run typecheck` failed with TS2591 on `node:child_process` and others; with it, exit 0.
- The published declarations do not refer to Node.js types: after `npm run build:types`, a search of
  `types/` for `reference|NodeJS|Buffer|node:|ImportMeta` matched nothing. No ADR is raised.
- The cast on `import.meta.dirname` in `src/index.js` and its comment are gone.
- `npm test` at `c5ca93c` → `tests 174`, `pass 173`, `fail 1` (the faulty test; `typecheck` is not
  reached). `npm run typecheck` → exit 0.
- With the temporary mock of the decision-log's option B → `tests 181`, `pass 181`, `fail 0`.
- Temporary cases, appended to the test file, run with `npm test` and removed, for paths with no red
  test (grace 500 ms, timeout 1000 ms unless said):
  - a group member ignoring `SIGTERM` and holding no pipe → `timedOut` true, gone after, 1503 ms;
  - a descendant outside the group holding the pipes → resolved at 1503 ms, `timedOut` true; it is
    still alive, as expected;
  - a child exiting while a group member holds the pipes → `exitCode` 0, `timedOut` true, member gone;
  - a `cwd` that does not exist → rejects `ENOENT`;
  - `defaultTransport` on a process ignoring `SIGTERM` → resolved at 6013 ms (1 s + 5 s grace).
  - That run reported `tests 178`, `pass 177`, `fail 1`, the same swallowing mock being there.

### green (round 2, blocked, red amendment asked)

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-08.
`trunk:dl-005-red-amendment-of-the-transport-tests-their-process.stdout-mock-swallows-the-test-runner-s-own-reports`
is `ready` (option A) and gives the test change to the tester, so this run asks the runner for that
red amendment. No source, test or package file was changed.

- The amendment is not there yet: `git log --all -- test/transport.test.js test/fixtures` shows
  `25b36ac` as the only commit on `test/transport.test.js`.
- In <worktree> at `c5ca93c`: `npm test` → `tests 174`, `pass 173`, `fail 1`
  (`rejects a missing executable and removes the working directory`, "transport wrote to library
  stdout"); `npm run typecheck` → exit 0.
- The request names two files, one more than the line quoted in the decision-log:
  `test/transport.test.js` and the new fixture `test/fixtures/transport-silence.js`. The decision-log
  asks for one new fixture, and the runner's `amendment-scope` check fails an amendment that changes
  a file its request does not name (`scripts/runner/run.mjs` lines 1653–1657). The fixture's file
  name is chosen here; the decision-log gives none.

### green (round 3)

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-08. The red amendment is in (`ac8173e`,
Codex), and the code of round 1 passes it unchanged. This run changed no source, test or package
file and made no commit on the task branch.

- In <worktree> at `ac8173e` (`git rev-parse HEAD`; `git status --short` printed nothing):
  `npm test` → exit 0, `tests 182`, `pass 182`, `fail 0`, `skipped 0`, with its closing `typecheck`.
- The code is that of round 1: `git diff c5ca93c ac8173e -- src package.json package-lock.json
  tsconfig.json` printed nothing. Its commits are `0f3e014` (`@types/node` `22.20.7` in
  `package.json` and `package-lock.json`) and `c5ca93c` (`src/transport.js`); round 1 above holds
  the evidence of the `@types/node` checks and of the paths with no red test, not re-run here.

### refactor

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-08. One cleanup in `src/transport.js`,
commit `2348f7e` on `trunk/task-006-the-default-transport`: the two copies of the lines that gather
and decode `stdout` and `stderr` are one internal helper, `collect(stream)`. No behaviour, export or
public type is meant to change; no test, package file or `README.md` was changed (the module is not
exported).

- Before the change, in <worktree> at `ac8173e`: `npm test` → exit 0, `tests 182`, `pass 182`,
  `fail 0`, `skipped 0`.
- After it: `npm test` → exit 0, the same counts, with its closing `typecheck`.
- After that run, a search of `types/` for `reference|NodeJS|Buffer|node:|ImportMeta` matched
  nothing: the declarations still refer to no Node.js type.

### review

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-08. Reviewed `trunk:task-006-the-default-transport`
at `2348f7e` against its Acceptance and `trunk:spec-001-dfd-llm-library-specification` § 6.2 and
§ 7.1. Reject for a resource cleanup defect.

- `npx --no-install wingfoil --version` reported `0.3.2`. In <trunk checkout>,
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` listed this review as ready with
  `record` evidence pending.
- In <worktree>, `npm test` exited 0 with 182 passed, 0 failed and 0 skipped. The suite exercised
  early stdin closure, nonzero exit, timeout and group termination, and a missing executable.
  `npm run typecheck` and `git diff --check main...HEAD` each exited 0.
- `git diff main...HEAD -- package.json package-lock.json tsconfig.json src/index.js test/project.test.js`
  shows the exact `@types/node` `22.20.7` pin in the manifest and lockfile, a locked development-only
  `undici-types` `6.21.0`, and `types: ["node"]`. The manifest's other direct pins agree with the
  lockfile, as checked by the dependency test in `npm test`. After the declaration build,
  `rg -n 'reference|NodeJS|Buffer|node:|ImportMeta' types` found no Node.js type references.
- `src/transport.js:155–162` suppresses errors from the single recursive removal in `finally`.
  A temporary probe in `test/transport-review-probe.test.js` wrote one artifact and set its owning
  directory to mode `0500`. It exercised a successful callback with the run directory read-only
  and a rejected callback with a nested directory read-only. In both paths the original result
  or error was preserved and the artifact remained. `npm test` with the probe exited 1 with 182
  passed and the probe failing on both observations. The probe restored permissions and removed
  both directories in its own cleanup. It was removed after the run.
- `rg -n 'process\.kill|setTimeout\(|mkdtemp\(|rm\(.*recursive' src test/transport.test.js test/fixtures/transport-agent.js test/fixtures/transport-silence.js`
  found one source cleanup path for run directories. Fix the shared teardown so it can restore
  write access to directories it owns within the run tree and retry removal without following
  symlinks, while preserving the original callback result or error.

### refactor (round 2)

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-08. Fixes the review's cleanup defect in the
one teardown of run directories, commit `37c384b` on `trunk/task-006-the-default-transport`. Only
`src/transport.js` changed.

- When the recursive removal fails, every real directory of the run tree is given its owner's read,
  write and search access (`u+rwx`), top down, and the removal is tried once more. This covers any
  permission taken from a directory, not only the missing write access the review reproduced. Names
  are read as bytes, so one that is not valid UTF-8 is covered. `lstat` decides what is a directory,
  so a symbolic link is neither changed nor entered. A failure still never replaces the callback's
  result or error.
- Before the fix, in <worktree> at `2348f7e`, with a temporary `test/transport-probe.test.js`:
  `npm test` → `tests 190`, `pass 182`, `fail 8` (the eight probe cases).
- After it, with the same probe: `tests 190`, `pass 190`, `fail 0`, and `typecheck` printed no error.
  The probe covered, each after a callback that returned and one that threw: a read-only root, a
  read-only nested directory, mode `000` at three levels, a directory not searchable, one not
  readable, two locked siblings, a name that is not UTF-8. Its last case held links to a read-only
  directory and a file outside the tree, and then the run directory replaced by a link: the target
  kept its mode `0500` and its file.
- The probe was removed. Then `npm test > /dev/null 2>&1` → exit 0; piped through `grep`,
  `tests 182`, `pass 182`, `fail 0`, `skipped 0`.
- A search of `types/` for `reference|NodeJS|Buffer|node:|ImportMeta` matched nothing.
- No permanent test of this path is committed: `.wingfoil/dna.yaml` gives the tests to the tester.

### review (round 2)

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-08. Reviewed `trunk:task-006-the-default-transport`
at `37c384b` against its Acceptance and `trunk:spec-001-dfd-llm-library-specification` § 6.2
and § 7.1. Reject for a filesystem safety defect introduced by the permission repair.

- In <trunk checkout>, `npx --no-install wingfoil --version` reported `0.3.2`, and
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` listed this review as ready
  with `record` evidence pending.
- In <worktree>, `npm test` exited 0 with 182 passed, 0 failed and 0 skipped.
  `npm run typecheck` and `git diff --check main...HEAD` each exited 0.
- With a temporary `test/transport-review-round2.test.js`, `npm test` exited 0 with 188 passed,
  0 failed and 0 skipped. The six probes verified removal of read-only and inaccessible root
  or nested directories after callback success or rejection, preservation of a static symlink's
  external target, and default SIGKILL escalation after the five-second grace. The probe was
  removed. `git status --short --branch` showed only the worktree branch.
- `git diff main...HEAD -- package.json package-lock.json tsconfig.json src/index.js test/project.test.js`
  and the dependency entries in `package.json` and `package-lock.json` verify exact, matching direct
  pins, including development dependency `@types/node` at `22.20.7` with `types: ["node"]`.
  After the build, `rg -n 'reference|NodeJS|Buffer|node:|ImportMeta' types` found no Node.js type
  references.
- **Filesystem safety, path check and use race.** The fallback checks a directory with `lstat`
  and then changes permissions by path in `src/transport.js:154–162`. Its target or an ancestor
  can change in between, and the same path-based traversal can then enter a different tree.
  Teardown can overlap with a process still holding the run directory (`src/transport.js:115–135`).
  The conclusion comes from source inspection. The static-symlink probe covers the unchanged
  tree. The previously rejected permission-denied cases pass.
- `rg -n 'process\.kill|setTimeout\(|mkdtemp\(|chmod\(|lstat\(|rm\(.*recursive' src test/transport.test.js test/fixtures/transport-agent.js test/fixtures/transport-silence.js`
  found one permission repair in the source. Confine the shared repair to the verified run
  tree throughout traversal and mode changes. Anchor both to verified directory handles or
  ensure writers are quiescent before doing path-based repair.

### refactor (round 3)

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-08. Fixes the filesystem safety finding of
review round 2, commit `807bbe3` on `trunk/task-006-the-default-transport`. Only `src/transport.js`
changed; no export or public type did.

- The class is any step of the teardown that acts by path on what it checked before: the permission
  repair, and also the walk of `rm`, which ran first. On Linux both are replaced by one walk from
  directory handles. The run directory is held (`O_PATH | O_DIRECTORY | O_NOFOLLOW`) as soon as it
  is created, before `use` is called. Modes are changed, names listed and entries removed only
  through `/proc/self/fd/<fd>`, each subdirectory being held the same way first. A link is removed,
  never followed. The last step, on the run directory's own name, is `rmdir`, or `unlink` when
  something that is not a directory took the name.
- Before the fix, at `37c384b`, with a temporary `test/transport-probe.test.js` (200 teardowns, a
  worker thread swapping subdirectories for links to an outside tree): `npm test` → `tests 183`,
  `fail 1`, "4 of 200 rounds changed the outside tree"; a second run, 5 of 200. The review's finding
  came from reading the code; this reproduces it.
- After it, the same probe: `tests 183`, `pass 183`, `fail 0`.
- With a second temporary file of cases: `tests 196`, `pass 196`, `fail 0`. Its cases: read-only
  root and nested directory, mode `000` at three levels, a directory not searchable, one not
  readable, a name that is not UTF-8, a tree of paths over 6000 characters, links out of the tree,
  the run directory replaced by a link, renamed with another in its place, or removed by the run, no
  handle left open after 50 runs, and removal with `process.platform` overridden to `darwin`.
- Both temporary files were removed. Then `npm test` → exit 0 (`npm test > /dev/null 2>&1`), and
  again `tests 182`, `pass 182`, `fail 0`, `skipped 0`; a search of `types/` for
  `reference|NodeJS|Buffer|node:|ImportMeta` matched nothing.
- What the fix does not cover:
  - **Outside Linux, or without `/proc`**, Node.js offers no way found here to work from a handle:
    there is no permission repair, and the removal is `rm` by path, as before round 2. So locked
    directories stay there, and whether that `rm` can be redirected is **unverified**.
  - A subdirectory moved out of the tree after it was held is still emptied (read from the code).
  - `0o10000000` for `O_PATH` was exercised on this machine's architecture only; on others it is
    **unverified**.
- No permanent test of this path is committed: `.wingfoil/dna.yaml` gives the tests to the tester.

### review (round 3, blocked on cleanup cases)

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-08. Reviewed `trunk:task-006-the-default-transport`
at `807bbe3` against its Acceptance and `trunk:spec-001-dfd-llm-library-specification` § 6.2
and § 7.1. Raised `trunk:dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0` to
establish the cases after two rejects on run directory cleanup, as required by `dev-loop.review`
and `release-conventions`. The task stays `in-review`.

- In <trunk checkout>, `npx --no-install wingfoil --version` reported `0.3.2`, and
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` listed the review as ready with
  `record` evidence pending. `npx --no-install wingfoil memory history task-006-the-default-transport`
  showed the two cleanup rejects at `122fdc9` and `59a9505`. Notice N-026 records the approver's
  resumption. The `memory search cleanup`, `memory search transport` and `memory search platform`
  queries through `npx --no-install wingfoil` found no ruling that sets these cases.
- In <worktree>, `npm test` exited 0 with 182 passed, 0 failed and 0 skipped.
  `npm run typecheck` and `git diff --check main...HEAD` each exited 0.
  `git diff main...HEAD -- package.json package-lock.json tsconfig.json src/index.js test/project.test.js`
  confirmed the exact development pin of `@types/node` `22.20.7`, matching the lockfile and
  loaded through `types: ["node"]`. The other direct pins were checked by `npm test`.
  `rg -n 'reference|NodeJS|Buffer|node:|ImportMeta' types` matched nothing.
- **Resource cleanup.** `npm run test -- test/transport-review-round3.test.js` with a temporary
  probe exited 1 with 184 passes and two failed assertions. The native Linux path removed the
  read-only subdirectory and its artifact after both success and rejection. Selecting the
  non-Linux branch on the same host left the artifact in both cases while preserving the original
  result or error. `src/transport.js:177–188,242–245` shows the same fallback is used when the
  handle or `/proc/self/fd` check fails. Other platforms were not exercised. The probe cleaned up
  its fixtures and `git status --short --branch` showed a clean worktree after its removal.
- **Filesystem safety.** From `src/transport.js:198–229,247–251`, a handle preserves the identity
  of an opened directory even if it is moved out of the run tree. The final removal still uses
  the name, which may then refer to a replacement. `rg -n 'process\.kill|setTimeout\(|mkdtemp\(|chmod\(|rmdir\(|rm\(.*recursive' src test/transport.test.js test/fixtures/transport-agent.js test/fixtures/transport-silence.js`
  found one source cleanup with the handle-based traversal and the path-based fallback. Both
  strategies need to confine cleanup to the verified run tree throughout teardown or establish
  that writers are quiescent. Concurrent moves and fallback safety were reviewed from the code
  only.

### review (round 4, approved cleanup cases)

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-08. Reviewed `trunk:task-006-the-default-transport`
at `807bbe3` against its Acceptance, `trunk:spec-001-dfd-llm-library-specification` § 6.2 and
§ 7.1, and the cleanup cases in `trunk:dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0`.
Reject and return for the tester's red round required by the decision, followed by green.

- In <trunk checkout>, `npx --no-install wingfoil --version` reported `0.3.2`, and
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` listed this review as ready with
  `record` evidence pending. `git log -8 --format='%h %s%n%b' -- docs/memory/decision-log/dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0.md`
  showed approval `526a4f0`, citing capture run `e541d8f5`.
- In <worktree>, `npm test` exited 0 with 182 passed, 0 failed and 0 skipped. The suite exercised
  non-zero exit, early stdin closure, timeout and process-group termination, a spawn error and
  library silence. `npm run typecheck` and `git diff --check main...HEAD` each exited 0.
- `git diff main...HEAD -- package.json package-lock.json tsconfig.json src/index.js test/project.test.js`
  showed the exact `@types/node` `22.20.7` pin in the manifest and lockfile, the development
  dependency `undici-types` locked at `6.21.0`, and `types: ["node"]`. The suite checked the direct
  dependency pins for Ajv, YAML, TypeScript and Node.js types. After the build,
  `rg -n 'reference|NodeJS|Buffer|node:|ImportMeta' types` matched nothing.
- **Acceptance coverage (C1–C6).** `test/transport.test.js:27–39,51–73,84–144` checks ordinary
  run directory removal and silence on existing transport paths. It lacks the full outcome and
  artifact matrix, the link and changed-name cases, failure or stop while preserving the original
  outcome, and the simulated absence of handles. `git log -8 --oneline -- test/transport.test.js test/fixtures/transport-agent.js test/fixtures/transport-silence.js`
  shows only the original red and the silence amendment. Use the existing transport suite and
  its fixtures for the tester's red round, exercising C6 by simulating unavailable handles.
- **Filesystem containment (C4, C6).** `src/transport.js:198–251` applies mode changes and empties
  an opened directory even if it has moved. The final removals still act on the current names.
  The fallback recursively removes the current run path without verifying it still names the
  created directory. `rg -n 'chmod\(|rmdir\(|rm\(.*recursive|O_NOFOLLOW|holdRunDirectory|removeRunDirectory|withRunDirectory' src test/transport.test.js test/fixtures/transport-agent.js test/fixtures/transport-silence.js`
  located both teardown paths and the shared caller. Apply one containment rule throughout
  traversal, permission changes and final removal, stopping where identity and containment
  cannot be maintained. Keep ordinary cleanup in the fallback and allow the read-only residue
  C6 permits. Update the helper's containment description with the fix.
- **Outcome delivery (C5).** `src/transport.js:264–271` waits for teardown in `finally`, including
  on a stop or failure. Keep the original result or error available without waiting for stopped
  or failed cleanup, and keep teardown silent. The C4–C6 findings are from source inspection.

Red amendment (trunk:dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0): test/transport.test.js, test/fixtures/transport-agent.js, test/fixtures/transport-silence.js

### refactor (round 4)

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-08. Addresses review round 4 against
`trunk:dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0`, commit `1066ba8` on
`trunk/task-006-the-default-transport`. Only `src/transport.js` changed; no export or public type
did. Red's tests (`8e5a2d7`) are untouched.

- **Acceptance coverage (C1–C6).** The tester's red round is `8e5a2d7`. Before the fix, at that
  commit: `npm test` → exit 1, `tests 204`, `pass 197`, `fail 7` (the changed run directory with and
  without handles, the moved subdirectory, the four outcome deliveries).
- **Containment (C4, C6).** The two teardown paths are one walk, with or without handles. Every
  `chmod`, `unlink` and `rmdir`, the final one included, is made after checking that its directory
  and each one above it, up to the run directory, still has under its name the identity (device and
  inode) found there. The run directory's identity is read before `use` is called. A mismatch leaves
  that part as it is. Without handles ordinary artifacts are still removed and no mode is changed;
  the recursive `rm` by path is gone.
- **Outcome delivery (C5).** The caller waits for a removal that succeeds, and no longer once
  something is left behind: the rest of the walk goes on unwaited. Handles are closed unwaited.
- The helper's containment description is updated with it.
- After the fix: `npm test` → exit 0 with its closing `typecheck`, `tests 204`, `pass 204`,
  `fail 0`, `skipped 0`. A search of `types/` for
  `reference|NodeJS|Buffer|node:|ImportMeta|TreeDirectory` matched nothing.
- With a temporary `test/transport-probe.test.js`, removed afterwards: `npm test` → `tests 208`,
  `pass 208`, `fail 0`. Its four cases: modes `000`, `600`, `300`, `500` at four levels with a name
  that is not UTF-8, and a run that removed its own directory; a tree 40 directories deep with
  200-character names, and no handle left open after 50 runs; 200 teardowns with a worker thread
  swapping subdirectories for links to an outside directory, with handles and without, no round
  changing the outside file count.
- Limits, read from the code and not run:
  - the check and the change are separate system calls, so another process moving a directory
    between them is not stopped; no call of `node:fs` that does both at once was found
    (**unverified** that none exists);
  - without handles, a replacement that reuses the original's inode number would pass the check;
  - the outcome still waits for the removal done before the first thing left behind, and for a call
    that never returns.

### review (round 5)

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-08. Reviewed
`trunk:task-006-the-default-transport` at `1066ba8` against its Acceptance,
`trunk:spec-001-dfd-llm-library-specification` § 6.2 and § 7.1, and
`trunk:dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0`. Reject for containment
and outcome delivery. Raised `trunk:adr-005-choose-the-run-directory-teardown-strategy`
under `adr-bounds` because both causes recur after rejection.

- In <trunk checkout>, `npx --no-install wingfoil --version` reported `0.3.2`, and
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` listed this review as
  ready with `record` evidence pending. `npx --no-install wingfoil memory search containment`
  and `npx --no-install wingfoil memory search cleanup` found this task and the ready
  decision-log. The previous containment rejects are in `59a9505` and `33f9a6f`; the
  previous outcome-delivery reject is in `33f9a6f`.
- In <worktree>, `npm test` exited 0 with 204 passed, 0 failed and 0 skipped. The suite
  exercised spawn rejection, nonzero exit, timeout, group termination, and the red cleanup
  cases. `npm run typecheck` and `git diff --check main...HEAD` each exited 0.
- `git diff main...HEAD -- package.json package-lock.json tsconfig.json src/index.js test/project.test.js`
  confirms `@types/node` is pinned to `22.20.7` as a development dependency, with matching
  lockfile entries and `types: ["node"]`. The transitive development package `undici-types`
  is locked at `6.21.0`. The manifest and lockfile direct pins agree, including WingFoil.
  `rg -n 'reference|NodeJS|Buffer|node:|ImportMeta|TreeDirectory' types` found no matches
  after the declaration build.
- **Filesystem containment (C4, C6).** `src/transport.js:232–248,279–336` checks identity
  before each mutation. A concurrent writer can move a directory before the mutation
  executes. A held handle still identifies the moved directory; removal by name uses the
  name's current entry. The no-handle walk uses the same split. Source inspection only.
  `rg -n 'withRunDirectory|O_NOFOLLOW|chmodSync\(|unlinkSync\(|rmdirSync\(|rm\(.*recursive|setTimeout\(|process\.kill\(' src test/transport.test.js test/fixtures/transport-agent.js test/fixtures/transport-silence.js`
  located the shared guard and its three mutation sites. The strategy must enforce
  containment across the operation or establish exclusive control of the tree.
- **Outcome delivery (C5).** `src/transport.js:279–292,333–375` holds the outcome until
  cleanup completes or reports its first failure. A stalled I/O operation can delay it.
  `npm run test -- test/transport-review-delivery-probe.test.js` exited 1 with 204 passed,
  2 failed and 0 skipped. The temporary probe held a directory read before returning
  `EIO`; both callback outcomes were pending until that read was released. The committed
  cases in `test/transport.test.js:325–390` delay closing handles after the terminal condition.
  Give the original result or error a completion path independent of failing cleanup I/O.
  The probe was removed and `git status --short --branch` showed only the worktree branch.
- The ADR draft and its origin are committed at `253efad`. Its Context records the
  architectural options and the feasibility and cost questions. No package or source
  changes were made in this review.

### refactor (round 5, blocked, red amendment asked)

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-09. Implements
`trunk:adr-005-choose-the-run-directory-teardown-strategy`, commit on
`trunk/task-006-the-default-transport`; only `src/transport.js` changed. It replaces the reasons of
review round 5 (containment by check-then-change, and the outcome waiting for teardown).

- Group (point 1): when the child ends by itself and a member of its group is left, `SIGKILL` goes to
  the group before the transport resolves.
- Delivery and observer (points 2, 3): `withRunDirectory(use, { onTeardown })` settles as soon as
  `use` has ended and starts teardown after, unwaited; `onTeardown(done)` is called once, before it
  settles, with a promise of `{ removed }`. Teardown never rejects.
- Asynchronous calls (point 4): `chmod`, `unlink`, `rmdir` and `lstat` come from `node:fs/promises`;
  no synchronous call is left in teardown.
- Containment (point 5): the identity check is kept, now asynchronous; the helper's description says
  so.
- In <worktree>: `npm test` → `tests 207`, `pass 206`, `fail 1`. The failure is
  `keeps library stdout and stderr empty across transport paths`: `test/fixtures/transport-silence.js`
  (`checkFailedTeardown`, line 68) asserts `failed` is set as soon as `withRunDirectory` rejects, which
  needs the outcome to wait for teardown I/O: it contradicts ADR point 3 and C5. With a temporary
  50 ms wait before the outcome (removed), that test passed and six C5 tests failed.
- Blocked: a red amendment of `test/fixtures/transport-silence.js` is asked (its check must await
  `onTeardown`'s `done` before reading `failed`). The task is not submitted.

### refactor (round 6)

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-09. Resumes after the red amendment `a3d124f`
(Codex) of `test/fixtures/transport-silence.js`, which round 5 asked for. The implementation of
`trunk:adr-005-choose-the-run-directory-teardown-strategy` is the commit `2674083`
(`src/transport.js`); this run changed no source, test or package file and made no commit on the task
branch. It addresses the reasons of review round 5 (containment by check-then-change, and the outcome
waiting for teardown), which the ADR replaces: the group ended on every path, the outcome never
waiting for teardown, asynchronous `node:fs` only, the identity check kept.

- In <worktree> at `a3d124f` (`git status --short` printed nothing): `npm test` → exit 0,
  `tests 207`, `pass 207`, `fail 0`, `skipped 0`, with its closing `typecheck`. Round 5's one failure
  (`keeps library stdout and stderr empty across transport paths`) passes with the amended fixture.
- A search of `src/transport.js` for `Sync(` matched nothing; a search of `types/` for
  `reference|NodeJS|Buffer|node:|ImportMeta|TreeDirectory` matched nothing.
- Limits as in round 4: the check and the change stay separate calls, which the ADR accepts.

### review (round 6)

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-09. Reviewed
`trunk:task-006-the-default-transport` at `a3d124f` against its Acceptance,
`trunk:spec-001-dfd-llm-library-specification` § 6.2 and § 7.1,
`trunk:dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0`, and the accepted
`trunk:adr-005-choose-the-run-directory-teardown-strategy`. Reject for two teardown defects.

- In <trunk checkout>, `npx --no-install wingfoil --version` reported `0.3.2`, and
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` listed review as ready with
  `record` evidence pending. The `memory search "directory handles"` and
  `memory search teardown` commands through `npx --no-install wingfoil` found the ready
  decision-log and accepted ADR governing both findings.
- In <worktree>, `npm test` exited 0 with 207 passed, 0 failed and 0 skipped. The suite exercised
  spawn rejection, nonzero exit, timeout, group termination after a clean exit, teardown failure,
  teardown stops, and silence. `npm run typecheck` and `git diff --check main...HEAD` exited 0.
  `git diff main...HEAD -- package.json package-lock.json tsconfig.json src/index.js test/project.test.js`
  shows the exact `@types/node` development pin `22.20.7` in the manifest and lockfile, the
  transitive development package `undici-types` locked at `6.21.0`, and `types: ["node"]`.
  The dependency assertions in `npm test` passed. The manifest and lockfile root also agree
  on the WingFoil pin. After the build,
  `rg -n 'reference|NodeJS|Buffer|node:|ImportMeta|TreeDirectory' types` found no matches.
- **Resource cleanup (C6).** `src/transport.js:265–276,312–330` falls back when acquiring the
  root handle fails. Once the parent has a handle, it skips an ordinary nested directory whose
  handle cannot be acquired. A probe made only its open fail with `EMFILE`. The original callback
  result was preserved and the teardown reported `{ removed: false }`. Make handle availability
  a per-directory decision. Use the existing identity-checked, permission-preserving walk for
  a subtree whose handle is unavailable, stopping on identity or containment failure.
- **Teardown completion (ADR point 3).** `src/transport.js:196–215,340–357` starts handle closes
  without keeping them in the operation observed by `onTeardown`. A probe held the root close.
  The original callback result was delivered and the observer also resolved before the close
  was released. Keep teardown handle releases in the observed promise, including releases after
  failed acquisition. The callback outcome should remain independent of teardown.
- `rg -n 'handle\.close\(|await hold\(|findRunDirectory\(|removeDirectory\(|removeRunDirectory\(|withRunDirectory\(' src`
  identified the shared traversal and both handle release paths.
  `npm run test -- test/transport-review-round6.test.js` exited 1 with 207 passed, the two probe
  assertions failed, and 0 skipped. The probe was removed and `git status --short --branch`
  showed a clean worktree on the task branch.
- The approved ADR's stated amendments to the specification and this task remain pending.
  `git log -8 --format=%h%x20%s -- docs/memory/adr/adr-005-choose-the-run-directory-teardown-strategy.md docs/memory/tech-spec/spec-001-dfd-llm-library-specification.md`
  shows ADR acceptance at `52686e0` and the last specification amendment at `3b9635b`. The
  specification's § 6.2 and § 7.1 and this task's Acceptance and Design still show the wording
  that preceded the ADR. `docs/pack-deviations.md:76–80` records why the approver runs
  `memory amend`.

### refactor (round 7)

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-09. Addresses review round 6; commit `56a080f`
on `trunk/task-006-the-default-transport`, `src/transport.js` only.

- Resource cleanup (C6): handle availability is decided per directory. In `removeEntry`, a nested
  directory whose `hold` fails with anything but `ENOTDIR` (`EMFILE` included) is read with `lstat`
  and, if a directory, removed by the existing identity-checked walk with no handle and no permission
  change; every step still calls `verify()` up to the run directory, so a loss of identity or
  containment stops that subtree. This holds for every directory of the tree, not only the one probed.
- Teardown completion (ADR point 3): every close is recorded in the run tree's `releases` (the failed
  `hold`, `removeDirectory`'s release, the root's), and `removeRunDirectory` waits for all of them
  before it resolves, whatever they end with. `withRunDirectory` still settles the callback's outcome
  before teardown, independent of it.
- In <worktree> at `56a080f`: `npm test` → `tests 207`, `pass 207`, `fail 0`, `skipped 0`, with its
  closing `typecheck`. The round 6 probes were removed by the reviewer; I did not re-run them (no
  direct node run is permitted), so both fixes are read from the code and covered by the existing
  suite only.

### review (round 7)

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-09. Reviewed
`trunk:task-006-the-default-transport` at `56a080f` against its Acceptance,
`trunk:spec-001-dfd-llm-library-specification` § 6.2 and § 7.1,
`trunk:dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0`, and the accepted
`trunk:adr-005-choose-the-run-directory-teardown-strategy`. Reject for containment
and removal reporting.

- In <trunk checkout>, `npx --no-install wingfoil --version` reported `0.3.2`, and
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` listed this review
  as ready with record evidence pending. `npx --no-install wingfoil memory search teardown`
  found the accepted ADR and the ready decision-log that establish the cleanup cases.
- In <worktree>, `npm test` exited 0 with 207 passed, 0 failed and 0 skipped. The suite
  exercised spawn rejection, nonzero exit, timeout, group termination, and teardown stops
  and failures. `npm run typecheck` and `git diff --check main...HEAD` also exited 0.
  `git diff main...HEAD -- package.json package-lock.json tsconfig.json src/index.js test/project.test.js`
  shows the exact `@types/node` development pin `22.20.7` in the manifest and lockfile,
  `types: ["node"]`, and `undici-types` locked at `6.21.0` for development.
  `rg -n '"(ajv|yaml|typescript|wingfoil|@types/node)"' package.json package-lock.json`
  shows the remaining direct pins agree with the lockfile root. After the declaration build,
  `rg -n 'reference|NodeJS|Buffer|node:|ImportMeta|TreeDirectory' types` found no matches.
- `npm run test -- test/transport-review-round7.test.js` exited 1 with 210 passed, one failed
  and 0 skipped. Three temporary probes passed. Ordinary artifacts were removed when only a
  nested open reported `EMFILE`. The observer stayed pending while a close was held after a
  successful acquisition and after an opened handle proved unusable. The callback result
  was delivered on all three paths. The failing probe is described below.
- **Filesystem containment (C4 and C6, ADR point 5).** `src/transport.js:210–218,319–347`
  discards the opened identity when handle setup fails. The nested fallback reads the current
  entry and adopts its identity. If the opened directory was moved before verification, this
  can make teardown operate on its replacement. This is a source finding about the fallback.
  Preserve the same verified identity through acquisition and fallback, and leave the entry
  alone when that identity cannot be verified. Keep ordinary cleanup when a handle is
  unavailable and the identity still matches.
- **Teardown status (ADR point 3).** `src/transport.js:244–249,356–376` reports removal
  only when its own final `rmdir` succeeds. In the failing probe, the callback deleted
  the run directory and returned its original result, `lstat` confirmed `ENOENT`,
  and the observer returned `{ removed: false }`. Report whether the original directory
  was removed, including when removal is already established. A missing original name
  alone cannot establish removal because the directory may have moved.
- `rg -n 'hold\(|verify\(|identityOf\(|release\(|removeRunDirectory\(|removed:|\.close\(|withRunDirectory\(' src test/transport.test.js test/fixtures/transport-silence.js`
  located the shared acquisition helper, its root and nested callers, the identity checks
  and the single status computation. The probe was removed. `git status --short --branch`
  in <worktree> showed only the task branch.

### refactor (round 8)

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-09. Addresses review round 7; commit `8c79282`
on `trunk/task-006-the-default-transport`, `src/transport.js` only.

- Containment (C4, C6), for the whole class of acquisition-then-fallback: `hold` now reads the
  identity from the opened handle and returns it even when the held path is unusable (the handle is
  closed and recorded, the identity kept). Every fallback (the run directory's and each nested
  entry's) checks the name against that identity through `nameIdentity`; on a mismatch the run
  directory gets no identity (nothing in it is changed) and a nested entry is left. Where nothing
  could be opened, the name's own identity is used, so ordinary cleanup continues.
- Status (ADR point 3): `removed` is `true` when the removal succeeds, or, when it does not, when
  the held run directory has no link left (`nlink` 0: deleted, by anyone). A moved directory keeps
  its link, so it reports `false`; without a handle a missing name is not taken as removal. The
  run directory's handle is now closed by `removeRunDirectory`, after the status is read.
- In <worktree>: `npm test` → `tests 207`, `pass 207`, `fail 0`, with its closing `typecheck`. A
  temporary test (not committed) in which the callback deleted the run directory (→ `removed` true)
  and in which it moved it (→ `removed` false) passed (`npm run test -- <file>`, `fail 0`). The
  mismatch path of the fallback is read from the code only, no test forces a handle that opens but
  cannot be used.

### review (round 8)

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-09. Reviewed
`trunk:task-006-the-default-transport` at `8c79282` against its Acceptance,
`trunk:spec-001-dfd-llm-library-specification` § 6.2 and § 7.1,
`trunk:dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0`, and the
accepted `trunk:adr-005-choose-the-run-directory-teardown-strategy`. Reject
for filesystem containment and teardown status. Raised
`trunk:adr-006-choose-the-identity-policy-for-run-directory-teardown-fallback`
under `adr-bounds` because both findings recur after round 7.

- In <trunk checkout>, `npx --no-install wingfoil --version` reported `0.3.2`
  and `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` listed
  this review as ready with record evidence pending. The `memory search teardown`
  and `memory search containment` commands through `npx --no-install wingfoil`
  found the accepted ADR, ready decision-log and this task. `git show --format=fuller -s 1465eab`
  shows both reasons from round 7.
- In <worktree>, `npm test` exited 0 with 207 passed, 0 failed and 0 skipped,
  exercising spawn errors, nonzero exits, timeouts, process-group termination,
  ordinary cleanup without handles, and teardown stops and failures.
  `npm run typecheck` and `git diff --check main...HEAD` also exited 0.
  `git diff main...HEAD -- package.json package-lock.json tsconfig.json src/index.js test/project.test.js`
  shows `@types/node` pinned at `22.20.7` for development in the manifest and
  lockfile, `types: ["node"]`, and the transitive `undici-types` version locked
  at `6.21.0`. `rg -n '"(ajv|yaml|typescript|wingfoil|@types/node)"' package.json package-lock.json`
  shows that the direct pins match the lockfile root. After the build,
  `rg -n 'reference|NodeJS|Buffer|node:|ImportMeta|TreeDirectory' types` found no matches.
- **Filesystem containment (C4 and C6, ADR point 5).**
  `src/transport.js:212–227,294–308,344–371` treats an opened handle whose
  identity read fails as an unavailable handle. Both callers can then adopt the
  current name without verifying the previously opened identity. When the known
  identity is available but the name now refers to a non-directory, the nested
  fallback also skips the comparison before unlinking. Carry acquisition state
  and any verified identity through fallback. Check every replacement before
  mutation, preserve ordinary cleanup when identity can be established without
  a handle, and leave an entry when its identity cannot be verified.
- **Teardown status (ADR point 3).** `src/transport.js:212–227,294–308,400–418`
  can acquire a root handle with working metadata, then release it when the
  descriptor path is unavailable. The observer has no handle from which to
  confirm removal if the callback already removed the directory. Separate the
  handle's usefulness for status from its usefulness for traversal.
- Both findings are from source inspection. `git show --format=fuller 8c79282 -- src/transport.js`
  and `rg -n 'hold\(|nameIdentity\(|\.stat\(|\.verify\(|\.change\(|unlink\(|rmdir\(|isDeleted\(' src/transport.js`
  locate the shared acquisition helper, its two callers and the status check.
  The ADR draft and origin are committed at `6d7556b`.

### refactor (round 9)

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-09. Implements
`trunk:adr-006-choose-the-identity-policy-for-run-directory-teardown-fallback`, commit `791b183` on
`trunk/task-006-the-default-transport`, `src/transport.js` only. It replaces the reasons of review
round 8 (identity lost through fallback, a replacement unlinked without comparison, the root handle
released with its link count).

- One identity per entry (ADR 1): `findRunDirectory` and `removeEntry` read `lstat` (bigint) under the
  name before holding; a failing read leaves the entry. `nameIdentity` is gone.
- A handle only when it matches (ADR 2): `hold(path, expected, …)` compares `handle.stat` with that
  identity; a mismatch releases the handle and leaves the entry (the run directory gets no identity);
  an open or stat failure goes on by name against the same identity (C6).
- Every kind of change compares the entry (ADR 3): a non-directory is `unlink`ed only after its name is
  read again and still has the identity found.
- Status apart from traversal (ADR 4): the root handle is kept in `TreeDirectory.status` even where
  `/proc/self/fd` cannot drive the walk; `isDeleted` reads its `nlink`, and `removeRunDirectory`
  closes it last. A nested handle that cannot drive the walk is released at once.
- In <worktree>: `npm test` → `tests 207`, `pass 207`, `fail 0`, `skipped 0`, with its closing
  `typecheck`. The fallback paths (a handle whose `stat` fails, a replacement between `lstat` and
  `open`, an unusable held path) are read from the code only: no committed test forces them, and
  the tester's red amendment named in the ADR's cost is still to come.

### review (round 9)

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-09. Reviewed
`trunk:task-006-the-default-transport` at `791b183` against its Acceptance,
`trunk:spec-001-dfd-llm-library-specification` § 6.2 and § 7.1,
`trunk:dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0`, and the accepted
`trunk:adr-005-choose-the-run-directory-teardown-strategy` and
`trunk:adr-006-choose-the-identity-policy-for-run-directory-teardown-fallback`.
Reject for directory-handle fallback and missing acceptance coverage.

- In <trunk checkout>, `npx --no-install wingfoil --version` reported `0.3.2`.
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` listed this review
  as ready with record evidence pending. The `memory search teardown` and
  `memory search "red amendment"` commands through `npx --no-install wingfoil`
  found the accepted ADRs governing the remaining work.
- In <worktree>, `npm test` exited 0 with 207 passed, 0 failed and 0 skipped.
  It exercised spawn rejection, nonzero exit, timeout, group termination, and
  cleanup stops and failures. `npm run typecheck` and `git diff --check main...HEAD`
  each exited 0. `git diff main...HEAD -- package.json package-lock.json tsconfig.json src/index.js test/project.test.js`
  shows the exact `@types/node` development pin `22.20.7`, `types: ["node"]`, and
  the locked `undici-types` development version `6.21.0`.
  `rg -n '"(ajv|yaml|typescript|wingfoil|@types/node)"' package.json package-lock.json`
  shows that the direct pins match the lockfile root. After the declaration build,
  `rg -n 'reference|NodeJS|Buffer|node:|ImportMeta|TreeDirectory' types` found no matches.
- **Resource cleanup (C2, C6, fallback ADR points 2 and 5).**
  `npm run test -- test/transport-review-round9.test.js` exited 1. In the first
  failing probe, only the root `open` was made to fail with `EMFILE`.
  `src/transport.js:359–367` skipped the nested open that the mock would have
  allowed. In the other two failures, a simulated `EIO` on the
  handle's permission-metadata read after identity verification returned
  `{ removed: false }` for ordinary artifacts, once at the root and once in a
  nested directory. Both preserved the callback result. `src/transport.js:319–332,376–384`
  skips enumeration when the mode read fails. Decide handle availability per
  directory and keep the identity-checked walk available when handle metadata
  needed for permission repair cannot be read. Change permissions only through
  a verified handle. `rg -n 'hold\(|handle\.stat\(|status\.stat\(|\.verify\(|\.change\(|unlink\(|rmdir\(' src/transport.js`
  locates both acquisitions, the shared mode read and the mutation guards.
- The probe passed when either initial handle identity read failed, and when the
  root's held path was unavailable but its status handle could confirm that the
  callback removed it. The probe was removed. `git status --short --branch`
  showed a clean task worktree.
- **Acceptance coverage.** The fallback ADR's Checks › Cost calls for a tester
  amendment covering failed handle identity reads, replacement before `open`,
  replacement by a file when a handle cannot drive traversal, and root status
  when the held path is unavailable. `git log -8 --oneline -- test/transport.test.js test/fixtures/transport-agent.js`
  shows `8138688`, for the previous ADR, as the latest test change. The existing
  `open` mocks in `test/transport.test.js:193–197,340–355,402–413` exercise
  unavailable handles, moves after opening, and delayed close. Add the accepted
  cases in the tester's red amendment and cover the two additional handle-fallback
  paths above in that suite.
- The task's Design and the specification's § 6.2 and § 7.1 still need the text
  updates prescribed by the accepted ADRs. `docs/pack-deviations.md:76–80` records
  the approval authority required for those amendments.

Red amendment (trunk:adr-006-choose-the-identity-policy-for-run-directory-teardown-fallback): test/transport.test.js

### refactor (round 10)

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-09. Addresses review round 9; commit `b77ae6d`
on `trunk/task-006-the-default-transport`, `src/transport.js` only. Red's amendment `cf2bd60` is
untouched.

- Per-directory handle availability (C2, C6, ADR 2 and 5): `removeEntry` tries to hold every nested
  directory on Linux whatever the parent's state, so a root whose open failed no longer disables its
  descendants; a failed hold still goes on by name against the identity read first.
- Permission metadata: `emptyDirectory` reads the held directory's mode and, where that read fails,
  makes no permission change and goes on to list and remove the entries, so ordinary artifacts are
  removed. A permission change still happens only through a handle verified in `hold`.
- In <worktree> at `cf2bd60`, before: `npm test` → `tests 217`, `pass 214`, `fail 3` (the root and
  nested "cannot read permission metadata" cases, and "attempts to hold a nested directory when the
  root open fails"). After: `npm test` → `tests 217`, `pass 217`, `fail 0`, with its closing
  `typecheck`. A search of `types/` for `reference|NodeJS|Buffer|node:|ImportMeta|TreeDirectory`
  matched nothing.
- The task's Design and the specification's amendment by the ADRs are the approver's `memory amend`
  (`docs/pack-deviations.md`); not done here.

### review (round 10)

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-09. Accepted the changes at `b77ae6d`
for `trunk:task-006-the-default-transport` against its Acceptance,
`trunk:spec-001-dfd-llm-library-specification` § 6.2 and § 7.1,
`trunk:dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0`, and the accepted
`trunk:adr-005-choose-the-run-directory-teardown-strategy` and
`trunk:adr-006-choose-the-identity-policy-for-run-directory-teardown-fallback`.

- In <trunk checkout>, `npx --no-install wingfoil --version` reported `0.3.2`, and
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` listed this review
  as ready with record evidence pending.
- In <worktree>, `npm test` exited 0 with 217 passed, 0 failed and 0 skipped.
  The suite exercised spawn rejection, nonzero exit, timeout, group termination after
  timeout and clean exit, teardown failure, and library silence. It also covered both
  permission-metadata failures and nested handle acquisition after a failed root open.
  `npm run typecheck` and `git diff --check main...HEAD` each exited 0.
- `git show --format=medium b77ae6d -- src/transport.js` locates both fallback fixes.
  The walk continues if the mode read fails, and each directory makes its own acquisition
  attempt. `nl -ba src/transport.js` shows the shared identity checks at lines 216–235
  and 264–281, and the termination and asynchronous teardown paths at lines 112–142
  and 397–453. `git show --format=medium -s cf2bd60` identifies the tester's committed
  amendment for the fallback cases.
- With temporary `test/transport-review-round10.test.js`, `npm test` exited 0 with
  219 passed, 0 failed and 0 skipped. The probes confirmed permission repair on a
  read-only nested directory when the root open reported `EMFILE`, and that teardown
  waits for a nested handle to close after its identity read fails while the callback
  result is already available. `npm run test -- test/transport-review-round10.test.js`
  ran the same 219 tests successfully but exited 1 because it passed the filename to
  TypeScript alongside `-p` (`TS5042`). The probe was removed.
  `git status --short --branch` showed only the task branch.
- `git diff main...HEAD -- package.json package-lock.json tsconfig.json src/index.js test/project.test.js`
  and `rg -n '"(ajv|yaml|typescript|wingfoil|@types/node)"' package.json package-lock.json`
  show matching exact direct pins. The new development pin is `@types/node` `22.20.7`,
  with `undici-types` locked at `6.21.0` and `types: ["node"]` enabled.
  `rg -n 'reference|NodeJS|Buffer|node:|ImportMeta|TreeDirectory' types` found no
  matches after the declaration build. The green entry above records the dependency
  audit. This review used local fixtures.
- The task's Acceptance and Design above and the specification's § 6.2 and § 7.1
  still use wording that predates the accepted ADRs. `git log -8 --oneline -- docs/memory/tech-spec/spec-001-dfd-llm-library-specification.md`
  shows `3b9635b` as the latest specification amendment. The ADR-directed
  `memory amend` updates remain with the approver (`docs/pack-deviations.md:76–80`).

### For the retrospective

- The removal of a locked run directory has no committed test (see refactor, round 2): a reject
  sends the task back to `green`, with no `red` to write one.
- The probe runs before the fix could not remove their own `dfd-llm-*` directories under the system's
  temporary directory; some hold read-only directories and are still to be removed by hand (listing
  that directory was refused to the run).
- The unlock's check of a path before its use, noted here in refactor round 2, was rejected in review
  and is fixed in refactor round 3.
- The run directory's safe removal depends on Linux (refactor, round 3): it adds to the open point
  below that no supported platform is named.
- A group member that holds no pipe, left behind by a child that exits before the timeout, is not
  terminated: the transport resolves without signalling the group (read from `src/transport.js`, not
  run).
- N-012 was closed as solved while the change it names was not on `main`; this cost one more run of
  `start`.
- A search of `docs/bootstrap/` and the specification for `Windows`, `POSIX`, `Linux` and `macOS`
  matched nothing: no supported platform is named, while § 7.1's process-group termination is
  POSIX behaviour (that it does not work on Windows is **unverified**).
- A child in its own process group would not get a terminal's interrupt sent to the application, so
  an agent could outlive an interrupted application (**unverified**, not run).

<!-- Observations that are not yet a bug or a decision; the retrospective starts from them. -->
