---
type: task
format: 1
id: task-002-canonical-json-and-the-validator-factories
title: "Canonical JSON and the validator factories"
release: "0.1.0"
needs: [task-001-initialise-the-javascript-project, dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node]
tags: []
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
status: backlog
---

## Context

The shared helpers every later module of 0.1.0 uses: canonical JSON, deep copy, JSON Pointer
building, code-unit sorting, and the Ajv factories that turn validator errors into issues.

- **Implements:** `trunk:spec-001-dfd-llm-library-specification` § 5.4 (validator options), the
  canonical JSON of § 6.1, the issue order of § 5.2, the determinism and silence rules of § 2.1;
  module design § 13 (`src/json.js`, `src/schema.js`, guidance).
- **Stories:** groundwork for US-1-02, US-1-04, US-1-05, US-1-10 (`docs/bootstrap/stories.md`).
- **Comes from:** `trunk:rel-0.1.0`, written by `scope` › `write-tasks` of
  `trunk:sw-life-cycle-1-plan`.
- **Needs:** `trunk:task-001-initialise-the-javascript-project`. It also needs the
  `governance-evolution` that follows that task (`docs/inception.md` § 5): its decision-log does
  not exist yet, so its id cannot be in `needs` when this task is written; it is added with
  `memory amend` once that decision-log exists, and the task is not started before that change is
  applied.

## Acceptance

- Canonical JSON: `JSON.stringify` of the value with object keys sorted by code-unit order at every
  depth, indented by two spaces (spec § 6.1); a unit test pins its output byte for byte.
- Deep copy returns a structurally equal value sharing no object or array with its input.
- Sorting of issues by `file`, then `path`, then `code`, by code-unit order, never `localeCompare`
  (spec § 5.2, § 2.1).
- Two Ajv factories, each returning a new `Ajv2020` (imported from `ajv/dist/2020.js`) with
  `allErrors: true` and `logger: false` (spec § 5.4): one for a call file's schemas (`strictSchema:
  true`, `strictTypes: false`, `strictTuples: false`, `strictRequired: false`, `allowUnionTypes:
  true`), one for the meta-schemas and the envelope (`strict: true`, `strictTypes: true`).
- Compiling a call-file schema as a root of its own, in a validator of its own; no `$id`, `$anchor`,
  `$dynamicRef` or `$ref` rewritten or bundled.
- Validator errors to issues: `code` `form-invalid`, the instance path prefixed by a given pointer,
  a message in English naming the failing keyword and what it expected.
- `npm test` → exit 0, type checks included; no test reads the clock, the host or directory order.
- **Documentation:** JSDoc on every exported function (directive `documentation`); no README change.

### Cases

- canonical JSON of `{ "b": 1, "a": { "d": [2, { "z": 0, "y": 1 }], "c": null } }` → `a` before
  `b`, `c` before `d` inside `a`, `y` before `z` inside the array's object, arrays kept in order,
  two-space indent;
- keys differing only in case or by a non-ASCII character → code-unit order (`"B"` before `"a"`,
  `"z"` before `"é"`);
- a misspelt keyword (`requried`) compiled with the call-schema factory → fails to compile with
  Ajv's message;
- `properties` without `type`, and `type: [string, "null"]`, with the call-schema factory → compile;
- an `x-…` annotation keyword with the call-schema factory → fails to compile;
- two schemas declaring the same `$id`, each compiled as its own root → both compile;
- a value failing two keywords → two issues (`allErrors`), each `form-invalid` with its pointer;
- every compilation and validation above → standard output and standard error stay empty.

## Design

<!-- Filled at the start of the work. -->

## Execution Notes

<!-- Every dev-loop step adds its own entry, a heading that starts with the step's name
(`### red`, `### green (round 2)`): what it did, the commands it ran and their evidence. The bound
check execution-notes refuses red, green, refactor or review without a non-empty entry. -->

### start (blocked, not pulled)

- Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-05. The task stays in `backlog`:
  `memory submit` was not run. This task's Context says it is not started before the
  `governance-evolution` that follows `trunk:task-001-initialise-the-javascript-project` is in its
  `needs`; `trunk:spec-001-dfd-llm-library-specification` § 2.3 (last paragraph) and
  `docs/inception.md` § 5 say every other task of 0.1.0 needs that change. No evidence of it was
  found.
- Evidence:
  - `.wingfoil/dna.yaml` still has `paths.sources: []` and `paths.tests: []`;
  - `.wingfoil/workflows/bindings.yaml` binds no `types` check;
  - the files under `docs/memory/decision-log/` are `dl-001` (the `tests-red` check), `dl-002` (a
    red amendment) and `dl-003` (review distinctness and branch names), by their titles; a content
    search of that folder, the governance-evolution plans, `docs/notices.md` and
    `docs/pack-deviations.md` for `paths.sources`, `paths.tests`, "types check", "headless
    permissions" and "project sections" matched nothing;
  - `wingfoil://workflows/-/status` → one open instance, `sw-life-cycle-1-plan`, with no pending
    approval;
  - this file's `needs` is `[task-001-initialise-the-javascript-project]` only.
- To go on: the approver rules whether the change comes first (the question is in this run's answer).
  The same note in their Context holds for tasks 003 … 011; `workflow next` also lists
  `trunk:task-006-the-default-transport` and `trunk:task-007-the-claude-code-adapter` as ready to
  start.

### start (round 2, not pulled)

- Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-05. The task stays in `backlog`:
  `memory submit` was not run. The approver approved notice N-011 (`docs/notices.md`): tasks
  002 … 011 stay unstarted until the `governance-evolution` of
  `trunk:spec-001-dfd-llm-library-specification` § 2.3 is applied, and its apply adds the
  decision-log id to their `needs`. That apply was not found at `main` `ea941db`.
- Evidence:
  - `.wingfoil/dna.yaml` lines 48-49: `sources: []`, `tests: []`;
  - a search of `.wingfoil/workflows/bindings.yaml` for `types|tests-red|check` shows no `types`
    check;
  - `docs/memory/decision-log/` holds `dl-001`, `dl-002` and `dl-003` only; `docs/plans/` holds no
    `governance-evolution` plan after `governance-evolution-1-2-plan`;
  - `git log -3 -- .wingfoil docs/memory/decision-log` → newest `82fa4ef`,
    2026-12-05T12:44:42+01:00, the apply of `trunk:governance-evolution-1-2-plan`, which is older
    than the ruling (closed 2026-12-05T13:28:04Z);
  - this file's `needs` is still `[task-001-initialise-the-javascript-project]`, as is that of
    `trunk:task-006-the-default-transport` and `trunk:task-007-the-claude-code-adapter`.
- Mismatch to check: notices N-012 and N-013 were closed with "governance-evolution of
  bootstrap.md § 11 step 9 applied; its decision-log is in task-00N's needs". The evidence above
  does not show it in this checkout. If it was applied elsewhere, it has not reached `main` here.
- To go on: the `governance-evolution` is raised, approved and applied on `main`, with the
  `memory amend` of the `needs`; then this step is run again.

### For the retrospective

<!-- Observations that are not yet a bug or a decision; the retrospective starts from them. -->

- Notices N-012 and N-013 were closed as solved while the `needs` they name were unchanged (see
  `start (round 2, not pulled)`).
