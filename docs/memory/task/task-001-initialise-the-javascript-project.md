---
type: task
format: 1
id: task-001-initialise-the-javascript-project
title: "Initialise the JavaScript project"
release: "0.1.0"
needs: []
tags: []
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
status: in-review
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

- **`src/index.js`** is the only source file. It declares the six names of spec § 3.8 with their
  JSDoc, as spec § 2.3 asks (changed after the review; it first held an empty export). Their
  implementations come with the later tasks (`trunk:task-004-the-configuration-and-its-form-check`,
  `trunk:task-010-the-client-its-errors-and-the-exports`).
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

### green

Developer (Claude Sonnet). **Not complete:** one red test is faulty, raised as
`trunk:dl-002-red-amendment-of-test-project.test.js-run-the-fixture-s-npm-commands-without-the-outer-node-test-context`.
The implementation is commit `2140f8a` on the task branch; `test/` is not touched.
**`package.json` and `package-lock.json` changed** (directive `runner`).

- `npx --no-install wingfoil --version` → `0.3.2`. `npx --no-install wingfoil workflow next sw-life-cycle-1-plan`
  in `<trunk checkout>` selected `dev-loop.green@task:task-001-initialise-the-javascript-project`.
- `npm install --save-exact --ignore-scripts yaml@2.9.1 ajv@8.20.0` → added 1 package, audited 101,
  `found 0 vulnerabilities`.
- `npm install --save-exact --ignore-scripts --save-dev typescript@7.0.2` → added 2 packages,
  audited 103, `found 0 vulnerabilities`.
- **Audit:** the result above is the audit that `npm install` runs. A separate `npm audit` was
  refused by the headless permissions, so it was not run.
- Added the publication fields and the scripts `test`, `typecheck`, `build:types`, `prepack` to
  `package.json`; wrote `tsconfig.json` and `src/index.js` (JSDoc, empty export); added `types/` to
  `.gitignore`; added the Development commands to `README.md`. `LICENSE` is unchanged.
- `npm test` → exit 1: 167 tests, 166 pass, 1 fails (`test/project.test.js:143`). The runner's and
  the checks' tests are among the passing ones, and so is the pack test.
- The same with `env -u NODE_TEST_CONTEXT` temporarily before `node --test` in the `test` script →
  exit 0, 167 pass, the type-error assertions of that test included. Reverted.
- `npm run typecheck` → exit 0. `git status --porcelain` after the `npm test` runs listed nothing
  under `types/`.

### green (round 2)

Developer (Claude Sonnet). **Not complete:** the red amendment that
`trunk:dl-002-red-amendment-of-test-project.test.js-run-the-fixture-s-npm-commands-without-the-outer-node-test-context`
(`ready`) decides is not on the task branch yet. That decision gives it to the tester, so green asks
for it and changes no code, no test, `package.json` or `package-lock.json`.

- `npx --no-install wingfoil --version` → `0.3.2`. `npx --no-install wingfoil memory search dl-002` in
  `<trunk checkout>` → the decision-log, status `ready`.
- `git log --format=%h%x20%an%x20%s -3 -- test/project.test.js` in `<worktree>` → only `9cfe173`
  (Codex). Line 22 of the file still passes the whole `process.env` to the child.
- `npm test` in `<worktree>` at `2140f8a` → fails; 167 tests, 166 pass, 1 fails
  (`test/project.test.js:97`, `npm test must run test/**/*.test.js`).
- `git status --porcelain` in `<worktree>`, after the test runs → no output.

### green (round 3)

Developer (Claude Sonnet). **Complete:** with red's amendment `0fb2afc` (Codex, the one
`trunk:dl-002-red-amendment-of-test-project.test.js-run-the-fixture-s-npm-commands-without-the-outer-node-test-context`
asks for), the implementation of `2140f8a` passes unchanged. This round changes no code, no test,
`package.json` or `package-lock.json`; `package.json` and `package-lock.json` did change on the
branch, in `2140f8a` (directive `runner`).

- `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` in `<trunk checkout>` → next step
  `dev-loop.green@task:task-001-initialise-the-javascript-project`.
- `git log --format='%h %an %s' -8` in `<worktree>` → HEAD `0fb2afc` (Codex), then `2140f8a`.
- `npm test` in `<worktree>` → 167 tests, 167 pass, 0 fail, 0 skipped. This covers the runner's and
  the checks' tests, the pack case (entry declaration listed, nothing under `test/`), the
  type-error case for `npm run typecheck` and `npm test`, and the `scripts/**/*.test.mjs` case.
- `npm run typecheck` and `npm run build:types` in `<worktree>` → both completed without errors.
- `git status --porcelain --ignored` in `<worktree>` after them → only `!! node_modules/` and
  `!! types/`: nothing to commit, the declarations are ignored.
- `git diff c071ff8 HEAD -- package.json` → `yaml` `2.9.1`, `ajv` `8.20.0`, `typescript` `7.0.2`,
  each exact. `git diff c071ff8 HEAD --stat` does not list `LICENSE`.
- **For review:** the audit result is still the one `npm install` reported in `### green`
  (`found 0 vulnerabilities`, 103 packages). A separate `npm audit` has not been run: it was refused
  there, and this round did not try it again.

### refactor

Developer (Claude Sonnet). **No code change:** the diff of the branch against `c071ff8` showed
nothing to restructure in `package.json`, `tsconfig.json`, `src/index.js`, `.gitignore` or
`README.md`. This step changes no code, no test, `package.json` or `package-lock.json`, so the task
branch stays at `0fb2afc`; `package.json` and `package-lock.json` did change on the branch, in
`2140f8a` (directive `runner`).

- `npx --no-install wingfoil --version` → `0.3.2`.
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` in `<trunk checkout>` → next step
  `dev-loop.refactor@task:task-001-initialise-the-javascript-project`, status `in-progress`. The
  same command in `<worktree>`, whose Memory is older, listed `dev-loop.start`.
- `git diff c071ff8 HEAD --stat` in `<worktree>` → 7 files: the five above, `package-lock.json` and
  `test/project.test.js` (red's).
- `npm test` in `<worktree>` → 167 tests, 167 pass, 0 fail, 0 skipped.
- `npm run typecheck` in `<worktree>` → completed without errors.
- `git status --porcelain --ignored` in `<worktree>` after them → only `!! node_modules/` and
  `!! types/`.
- **For review:**
  - **Audit:** a separate `npm audit` has still not been run. `permissions` in `config/runner.yaml`
    lists no such command for any role. The only audit result is the one `npm install` reported in
    `### green`. To run it, from `<worktree>`: `npm audit`.
  - **`src/index.js`:** `trunk:spec-001-dfd-llm-library-specification` § 2.3 says it holds "at first
    the exported names with their JSDoc"; it holds an empty export, as the Design chose.

### review

Reviewer (Codex). Reviewed `trunk:task-001-initialise-the-javascript-project` at task-branch
commit `0fb2afc` against `trunk:spec-001-dfd-llm-library-specification` § 2.1–2.3 and § 3.8.
Rejected for the contract, packaging and audit evidence findings below.

- `npx --no-install wingfoil --version` → `0.3.2`. `npx --no-install wingfoil workflow next sw-life-cycle-1-plan`
  in `<trunk checkout>` selected `dev-loop.review@task:task-001-initialise-the-javascript-project`
  with record evidence pending. `npx --no-install wingfoil memory history task-001-initialise-the-javascript-project`
  showed no previous park.
- `git diff c071ff8 HEAD --` in `<worktree>` showed the pinned manifest and lockfile, the JSDoc
  entry module, the compiler settings, the test changes, the ignore rule and the README. The diff
  did not touch the licence or the governance. `git diff --check c071ff8 HEAD` → exit 0.
- `npm test` in `<worktree>` → exit 0, 167 passed, 0 failed, 0 skipped. The suite exercised the
  JavaScript type-error path, both test globs and the dry-run pack contents. Afterwards,
  `git status --porcelain --ignored` listed only `!! node_modules/` and `!! types/`.
- **Contract.** `src/index.js:7` is an empty export. In a temporary copy using the branch's
  manifest and source, `npm run test:review` asserted the six 0.1.0 names from specification § 3.8
  and received an empty list. Section 2.3 calls for those names with JSDoc in the first task.
  Put the release's documented names in the package entry module. The implementations and
  full API test have their own acceptance in `trunk:task-010-the-client-its-errors-and-the-exports`.
- **Packaging determinism.** In the same copy, `npm run build:types` → exit 0 with an additional
  `src/removed.js`. After removing that source, `npm run test:review` → exit 1 with both the
  export assertion and the stale-declaration assertion failing. The latter ran
  `npm pack --dry-run --json`, found `types/index.d.ts` and also found `types/removed.d.ts`.
  The manifest's `files` includes the whole `types/` directory, and its sole `prepack` hook calls
  `build:types`. Regenerate the declaration directory from scratch in `build:types` so every
  caller gets output from the current source, as § 2.2 requires.
- **Security evidence.** The Acceptance calls for the result of `npm audit`. The green and
  refactor entries record the install-time audit result and the refusal of the standalone
  command. `sed -n '68,108p' config/runner.yaml` showed no explicit audit permission, and
  `package.json` has no audit script. Run `npm audit` from `<worktree>` in an authorized session
  and record its result against the reviewed lockfile before resubmitting.

### refactor (round 2)

Developer (Claude Sonnet), on the park after `### review`. **Not complete, not submitted:** two of
the three findings are fixed; the standalone `npm audit` is still missing. **`package.json` changed**
(the `build:types` script, directive `runner`); `package-lock.json` did not.

- `npx --no-install wingfoil --version` → `0.3.2`.
- **Before the fixes**, at `0fb2afc`, with a temporary probe `test/zz-probe.test.js`: `npm test` →
  169 tests, 167 pass, 2 fail (the entry module exported no name; after a source was removed the
  dry-run pack of a temporary copy still listed `types/removed.d.ts`).
- **Contract**, commit `e24dfd4`: `src/index.js` exports the six names of
  `trunk:spec-001-dfd-llm-library-specification` § 3.8 with JSDoc. `createClient` and `checkConfig`
  reject as not implemented; `ConfigError` and `UnknownCallError` hold `issues` and `callId`;
  `configSchemaPath` and `callSchemaPath` are the absolute paths where § 4.4 puts the schemas, which
  are not written yet. The paths come from `import.meta.dirname`, so no `node:` import and no
  `@types/node` are needed. README's status line follows.
- **Packaging**, commit `6d505ae`: `build:types` removes `types/` before `tsc` writes it, so every
  caller of the script, `prepack` included, starts from an empty directory.
- **With the fixes**, the same probe: `npm test` → 169 tests, 169 pass, then `typecheck` ran with no
  error. The probe asserted the six names, the two paths, the rejections, the error properties, and
  that the pack of the copy lists `types/index.d.ts` and not `types/removed.d.ts`. It was then
  removed, not committed: the tests are the tester's.
- **At `6d505ae`:** `npm test` → 167 tests, 167 pass, 0 fail, 0 skipped; `npm run typecheck` → no
  error; `git status --porcelain --ignored` → only `!! node_modules/` and `!! types/`.
- **Security evidence, open:** `npm audit` in `<worktree>` → refused in this run (`This command
  requires approval`), so there is no result, and no other command was used in its place. It needs a
  session that may run it: from `<worktree>` at `6d505ae`, `npm audit`, its output recorded here.

### npm audit (approver's session)

Recorded for notice `N-010`, in the approver's interactive session (Claude Opus), because no headless
run may execute it. In `<worktree>`, `git rev-parse --short HEAD` → `6d505ae`, `git status
--porcelain` → empty (the reviewed lockfile, unchanged since `0fb2afc`, as `### refactor (round 2)`
says). Node.js `v22.23.5`, `npm --version` → `11.19.1`.

- `npm audit` → `found 0 vulnerabilities`, exit 0.

Nothing else was run or changed in the worktree.

### refactor (round 3)

Developer (Claude Sonnet), after the approver closed `N-010`. **Complete:** the three findings of
`### review` are addressed. This round changes no code, no test, `package.json` or
`package-lock.json`; since the reviewed `0fb2afc`, `package.json` did change on the branch, in
`6d505ae` (directive `runner`).

- `npx --no-install wingfoil --version` → `0.3.2`.
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` in `<trunk checkout>` → next step
  `dev-loop.refactor@task:task-001-initialise-the-javascript-project`, status `in-progress`.
- `git rev-parse --short HEAD` in `<worktree>` → `6d505ae`; `git status --porcelain` → empty.
- **Contract** (`e24dfd4`): `git diff c071ff8 HEAD -- src/index.js` shows exactly six named exports,
  each with JSDoc: `createClient`, `checkConfig`, `ConfigError`, `UnknownCallError`,
  `configSchemaPath`, `callSchemaPath`, the list of
  `trunk:spec-001-dfd-llm-library-specification` § 3.8 for 0.1.0 (`refreshModels` is from 0.4.0).
- **Packaging** (`6d505ae`): the same diff of `package.json` shows `build:types` removing `types/`
  before `tsc` writes it, and `prepack` running `build:types`. The stale-source case was run in
  `### refactor (round 2)`, not again here.
- **Security evidence:** `### npm audit (approver's session)` records `found 0 vulnerabilities` at
  `6d505ae`; `git diff --stat 0fb2afc HEAD -- package-lock.json` → empty, so the audited lockfile
  is the reviewed one.
- `npm test` in `<worktree>` → 167 tests, 167 pass, 0 fail, 0 skipped, then `typecheck`.
  `npm run typecheck` → no error. `git status --porcelain --ignored` → only `!! node_modules/` and
  `!! types/`.

### review (round 2)

Reviewer (Codex). Accepted `trunk:task-001-initialise-the-javascript-project` at `6d505ae` after
checking its Acceptance and the findings from the first review against
`trunk:spec-001-dfd-llm-library-specification` § 2.1–2.3 and § 3.8.

- `npx --no-install wingfoil --version` → `0.3.2`. `npx --no-install wingfoil workflow next sw-life-cycle-1-plan`
  in `<trunk checkout>` selected `dev-loop.review@task:task-001-initialise-the-javascript-project`
  with record evidence pending. `npx --no-install wingfoil memory history task-001-initialise-the-javascript-project`
  showed the prior park `e4caf3c` and the resubmission `e3eb9ee`.
- `git diff --name-status c071ff8 HEAD` in `<worktree>` showed seven task files, with no governance
  changes. `git diff --check c071ff8 HEAD` and `git diff --exit-code c071ff8 HEAD -- LICENSE`
  both exited 0. `npm test` exited 0 with 167 passed, zero failed and zero skipped, followed by
  typechecking. The suite covered dependency pins, both test globs, the type-error path, the ignore
  rules and the pack contents. `git status --porcelain --ignored` listed only `!! node_modules/`
  and `!! types/`.
- **Contract and packaging.** `npm test` in a temporary copy of the package exited 0 with two
  review probes passed. The probes imported `dfd-llm` by name and checked the six runtime exports,
  their emitted declarations, the two schema paths, the bootstrap rejections, and both error
  classes' fields. The pack probe verified that the initial build generated `types/removed.d.ts`,
  removed `src/removed.js`, then checked that the dry-run pack included `types/index.d.ts` and
  excluded the obsolete declaration and tests.
- **Security evidence.** `git show 7cd99ac -- docs/memory/task/task-001-initialise-the-javascript-project.md`
  showed the approver's standalone `npm audit` result at `6d505ae`: exit 0, zero vulnerabilities.
  `git diff --stat 6d505ae HEAD -- package-lock.json` in `<worktree>` returned no output. The audit
  evidence is from the approver's session.

### For the retrospective

<!-- Observations that are not yet a bug or a decision; the retrospective starts from them. -->

- `build:types` did not empty `types/` before writing; the review reproduced the stale declaration,
  fixed in `6d505ae` (`### refactor (round 2)`). No committed test covers it, nor the export set,
  which is `trunk:task-010-the-client-its-errors-and-the-exports`'s.
- Since `6d505ae` the pack test, through `prepack`, removes and rewrites the checkout's `types/`
  while other test files run. By inference (unverified), a later test that reads the root `types/`
  inside `node --test` could race with it.

- `@types/node` is not a dependency of the project. With a temporary `src/probe.js` importing
  `node:os`, `npm run typecheck` failed with `TS2591: Cannot find name 'node:os'` (the file was then
  removed). The first task whose source imports a Node.js module will meet this;
  `trunk:spec-001-dfd-llm-library-specification` § 2.1 names `typescript` as the development
  dependency and does not name `@types/node`.
- The headless permissions have no `npm audit`, which a task's Acceptance can ask for.
