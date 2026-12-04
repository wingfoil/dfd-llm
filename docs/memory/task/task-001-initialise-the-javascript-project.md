---
type: task
format: 1
id: task-001-initialise-the-javascript-project
title: "Initialise the JavaScript project"
release: "0.1.0"
needs: []
tags: []
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
status: in-progress
---

## Context

The first task of `trunk:rel-0.1.0`: it creates the JavaScript project the other tasks build on
(`docs/inception.md` § 5; `docs/bootstrap/bootstrap.md` § 11 step 8). It is the only task of 0.1.0
with no `needs` (directive `release-conventions`).

- **Implements:** `trunk:spec-001-dfd-llm-library-specification` § 2.1 (form, dependencies,
  publication fields), § 2.2 (the type scripts, not yet the type test of the API) and § 2.3 (the
  layout and the scripts); requirement R-08 in part (§ 1.1).
- **Story:** US-1-09 (types), in part: the scripts and the declaration pipeline; the type test of the
  public API is `trunk:task-011-the-type-test-and-the-readme`.
- **Comes from:** `trunk:rel-0.1.0` (Scope, "Inside the release"), written by `scope` › `write-tasks`
  of `trunk:sw-life-cycle-1-plan`.
- **After it:** right after this task is `done`, a `governance-evolution` sets `paths.sources`,
  `paths.tests`, the `types` check, the headless permissions of the new scripts and the project
  sections of the built-in directives (spec § 2.3, last paragraph). This task does not touch
  `.wingfoil/`, `AGENTS.md`, `CLAUDE.md` or `config/` (directive `agent-branches`).
- `package.json` and `package-lock.json` change: the step that changes them says so in its answer
  (directive `runner`).

## Acceptance

- `package.json` keeps the skeleton's fields (`name: dfd-llm`, `private: true`, `type: module`,
  `license: Elastic-2.0`, `engines.node: >=22.12.0`, the `wingfoil` `0.3.2` devDependency,
  `test:runner`, `test:checks`) and adds: `exports` with `"."` holding the `types` and `default`
  conditions, `types`, `files` (`src/`, `schemas/`, `types/`, `LICENSE`, `README.md`), the
  dependencies `yaml` `2.9.1` and `ajv` `8.20.0` and the devDependency `typescript` `7.0.2`, each an
  exact version (no range), and the scripts `test`, `typecheck`, `build:types`, `prepack` of spec
  § 2.3 (`test:live` is not added: 0.1.0 has no live test).
- `package-lock.json` locks them; `npm audit` was run on the added dependencies and its result is in
  the Execution Notes (directive `security`).
- `tsconfig.json`: `allowJs`, `checkJs`, `strict`, `noEmit`, Node.js ESM module resolution, `src/`
  included.
- `src/index.js` exists with JSDoc; `.gitignore` holds `node_modules/` and `types/`; `LICENSE` is
  kept.
- `npm test` → exit 0: it runs `build:types`, then `node --test` over `test/**/*.test.js` and
  `scripts/**/*.test.mjs`, then `typecheck`; the runner's and the checks' own tests still pass.
- A test packs the package (`npm pack --dry-run --json`) and asserts the entry declaration named in
  `types` is in it.
- **Documentation:** a minimal `README.md`: what the library is, its licence (source-available,
  Elastic License 2.0, never "open source"), the commands `npm test`, `npm run typecheck`,
  `npm run build:types`.

### Cases

- a type error in a file of `src/` → `npm run typecheck` exits non-zero, and so does `npm test`;
- `npm run build:types` → declarations written under `types/`, `git status` shows none of them;
- `npm pack --dry-run --json` → the entry declaration of `types` listed, nothing under `test/` listed;
- a `scripts/**/*.test.mjs` test → run by `npm test`;
- a dependency declared with a range (`^`, `~`) → refused by the review (exact versions only).

## Design

<!-- Filled at the start of the work. -->

The contracts (dependencies, publication fields, layout, scripts) are fixed by
`trunk:spec-001-dfd-llm-library-specification` § 2.1–2.3, so no ADR is raised (directive
`adr-bounds`). The choices below have one sensible answer. What they say about TypeScript 7.0.2 and
npm is **unverified**: green checks it by running it.

- **`src/index.js`** is the only source file. The task adds no public function: the names of spec § 3
  come with the tasks that implement them (`trunk:task-010-the-client-its-errors-and-the-exports`).
  The module carries a JSDoc header and an empty export.
- **`tsconfig.json`:** `module` and `moduleResolution` `nodenext`, `rootDir` `src`, `include`
  `["src"]`, and `allowJs`, `checkJs`, `strict`, `noEmit`.
- **`build:types`** reads the same `tsconfig.json` and overrides `noEmit` on the command line, so that
  declarations are emitted under `types/`. The entry declaration is expected at `types/index.d.ts`,
  named by `types` and by `exports["."].types`; `exports["."].default` is `./src/index.js`.
- **The pack test** lives under `test/` as `*.test.js`, reads `types` from `package.json` instead of
  repeating the path, and gives `npm pack` a temporary cache, as the rehearsal does (directive
  `release-conventions`).
- **Dependencies** are added with `npm install --save-exact --ignore-scripts` (directive `runner`).
- **`files`** holds `schemas/` although the directory only appears with the task that implements spec
  § 4.

## Execution Notes

<!-- Every dev-loop step adds its own entry, a heading that starts with the step's name
(`### red`, `### green (round 2)`): what it did, the commands it ran and their evidence. The bound
check execution-notes refuses red, green, refactor or review without a non-empty entry. -->

### start

Developer (Claude Sonnet). Wrote the Design and pulled the task; no code and no change to
`package.json` or `package-lock.json`.

- `npx --no-install wingfoil --version` → `0.3.2`.
- `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` → next step
  `dev-loop.start@task:task-001-initialise-the-javascript-project`, status `backlog`; the task's
  `needs` is `[]` (its frontmatter).
- The move to `in-progress` is the `memory submit` commit that holds this entry.

### red

Tester (Codex). Added `test/project.test.js` in commit `9cfe173` on the task branch from the
Acceptance and Cases of `trunk:task-001-initialise-the-javascript-project` and
`trunk:spec-001-dfd-llm-library-specification` § 2.1–2.3. The skeleton test characterizes the existing
package fields, maintainer scripts and licence. The six red-first tests cover the dependency pins
and lockfile, publication fields, ignore rules, README commands, packaged declarations, and the
type and test scripts. The script test uses a temporary project with valid JavaScript and then a
type error. The pack test uses a temporary npm cache.

- `npx --no-install wingfoil --version` → `0.3.2`. `npx --no-install wingfoil workflow next sw-life-cycle-1-plan`
  selected `dev-loop.red@task:task-001-initialise-the-javascript-project`.
- `npm test` in `<worktree>` → exit 1, missing `test` script.
- `npm test` in a temporary npm package whose `test` script selected `<worktree>/test/project.test.js`
  → exit 1, 1 passed and 6 failed. The failures reported missing runtime dependency pins, the
  declaration entry, the `types/` ignore rule, README commands, the packed declaration metadata,
  and `tsconfig.json`. The assertions after those failures still need to run against green.
  The temporary package was removed after the run.
- `git diff --cached --check` in `<worktree>` → exit 0 before the test commit.

### red (bootstrap retry)

Tester (Codex). Re-ran the committed `test/project.test.js` from `9cfe173` after
`trunk:bug-001-the-tests-red-check-requires-an-npm-test-script-during-bootstrap` closed.
The worktree stayed at `9cfe173`.

- `npx --no-install wingfoil --version` → `0.3.2`. `npx --no-install wingfoil workflow next sw-life-cycle-1-plan`
  selected `dev-loop.red@task:task-001-initialise-the-javascript-project` with record evidence pending.
- `npm test` in a temporary npm package whose `test` script selected `<worktree>/test/project.test.js`
  → exit 1, 1 passed and 6 failed. All six failures reported `ERR_ASSERTION`, including the pack
  test, which reached the assertion for the missing `types` field. The temporary package was removed.
- `git log -5 --format=%h%x20%s` in `<worktree>` showed `9cfe173` at HEAD, and
  `git status --porcelain` returned no output. The runner runs `tests-red` as bound in
  `.wingfoil/workflows/bindings.yaml` lines 9–11 under
  `trunk:dl-001-judge-the-bootstrap-red-step-without-an-npm-test-script` (P1).

### red (runner home binding)

Tester (Codex). Re-ran the committed acceptance suite for
`trunk:task-001-initialise-the-javascript-project` at `9cfe173`.

- `npx --no-install wingfoil --version` → `0.3.2`. `npx --no-install wingfoil workflow next sw-life-cycle-1-plan`
  selected `dev-loop.red@task:task-001-initialise-the-javascript-project`, with `record` evidence pending.
- `npm test` in `<worktree>` → exit 1, missing `test` script.
- `npm run test -- <worktree>/test/project.test.js` in a temporary npm package → exit 1,
  1 passed and 6 failed with `ERR_ASSERTION`. The failures covered dependency pins, the
  declaration entry, the `types/` ignore rule, README commands, the packed declaration metadata,
  and `tsconfig.json`. The temporary package was removed after the run.
- `sed -n '1,16p' <runner home>/.wingfoil/workflows/bindings.yaml` showed version 1 bound
  to `scripts/checks/tests.mjs --expect red`. The same read in `<trunk checkout>` showed version 2
  bound to `scripts/checks/tests-red.mjs`, as `trunk:dl-001-judge-the-bootstrap-red-step-without-an-npm-test-script`
  requires. `docs/runs/task-001-initialise-the-javascript-project.jsonl`, run `red/3`, records the
  old check rejecting the bootstrap's missing `test` script. The runner home needs the binding
  from trunk before the step can complete.

### red (N-005 retry)

Tester (Codex). Re-ran the acceptance suite for `trunk:task-001-initialise-the-javascript-project`
from `9cfe173` after the approver closed N-005. `git log -1 --format=%h%n%B` in `<worktree>`
showed `9cfe173` with the test commit's trailers.

- `npx --no-install wingfoil --version` → `0.3.2`. `npx --no-install wingfoil workflow next sw-life-cycle-1-plan`
  selected `dev-loop.red@task:task-001-initialise-the-javascript-project` with `record` evidence pending.
- `sed -n '1,22p' <runner home>/.wingfoil/workflows/bindings.yaml` and the same read in
  `<trunk checkout>` showed version 2 binding `tests-red` to `scripts/checks/tests-red.mjs`, as
  approved in `trunk:dl-001-judge-the-bootstrap-red-step-without-an-npm-test-script` (P1).
- `npm test` in `<worktree>` → exit 1, missing `test` script.
- `npm run test -- <worktree>/test/project.test.js` in a temporary npm package → exit 1,
  1 passed and 6 failed, all with `ERR_ASSERTION`. The failures were the missing runtime dependency
  pins, declaration entry path, `types/` ignore rule, README test command, `types` field after
  packing, and `tsconfig.json`. Assertions after those failures remain unverified.
- `rmdir <temporary npm package>` → exit 0 after its temporary `package.json` was removed.

### For the retrospective

<!-- Observations that are not yet a bug or a decision; the retrospective starts from them. -->
