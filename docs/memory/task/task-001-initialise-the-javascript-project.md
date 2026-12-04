---
type: task
format: 1
id: task-001-initialise-the-javascript-project
title: "Initialise the JavaScript project"
release: "0.1.0"
needs: []
tags: []
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
status: backlog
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

## Execution Notes

<!-- Every dev-loop step adds its own entry, a heading that starts with the step's name
(`### red`, `### green (round 2)`): what it did, the commands it ran and their evidence. The bound
check execution-notes refuses red, green, refactor or review without a non-empty entry. -->

### For the retrospective

<!-- Observations that are not yet a bug or a decision; the retrospective starts from them. -->
