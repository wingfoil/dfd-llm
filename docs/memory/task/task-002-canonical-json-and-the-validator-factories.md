---
type: task
format: 1
id: task-002-canonical-json-and-the-validator-factories
title: "Canonical JSON and the validator factories"
release: "0.1.0"
needs: [task-001-initialise-the-javascript-project, dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node]
tags: []
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
status: in-review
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

Two modules, as `trunk:spec-001-dfd-llm-library-specification` § 13 cuts them; neither imports a
`node:` module, and `src/index.js` exports neither (the public surface does not change). The names
below are what red and green meet on; they are internal and no contract.

### `src/json.js` (imports nothing)

| Export | Does |
|---|---|
| `canonicalJson(value)` → `string` | the canonical JSON of a JSON value (§ 6.1) |
| `deepCopy(value)` → the same type | a copy of a JSON value sharing no object or array with it |
| `jsonPointer(...segments)` → `string` | the RFC 6901 pointer of the segments (strings or numbers), `~` written `~0` and `/` written `~1`; `''` for none |
| `compareCodeUnits(a, b)` → `number` | negative, zero or positive, comparing with `<` and `>`, never `localeCompare` |
| `sortIssues(issues)` → `Issue[]` | a new array sorted by `file`, then `path`, then `code`; the input is left as it is |
| `jsonEqual(a, b)` → `boolean` | whether two values are the same JSON value, by own members only, calling none (`trunk:adr-002-handle-the-json-object-member-names-that-ajv-8.20.0-validates-wrongly`) |

- `canonicalJson` writes the text itself, recursively, and uses `JSON.stringify` only for keys and
  primitive values. Rebuilding an object with its keys sorted and stringifying that would not do:
  by ECMAScript's property order, integer-like keys (`"2"`, `"10"`) come first, in numeric order,
  whatever order they were added in. Empty objects and arrays are `{}` and `[]`, as
  `JSON.stringify` writes them.
- `deepCopy` keeps a key named `__proto__` as an own property.

### `src/schema.js` (imports `ajv/dist/2020.js` and `src/json.js`)

| Export | Does |
|---|---|
| `createCallSchemaValidator()` → `Ajv2020` | a new instance with the options of § 5.4 for a call file's schemas |
| `createStrictValidator()` → `Ajv2020` | a new instance with the options of § 5.4 for the meta-schemas and the envelope |
| `compileCallSchema(schema)` → validate function | compiles the schema as a root, in a new call-schema validator; throws Ajv's error when it does not compile |
| `errorsToIssues(errors, { file, pointer })` → `Issue[]` | one issue per validator error: `file` as given, `path` the `pointer` followed by the error's `instancePath`, `code` `form-invalid`, `severity` `error`, and the message; sorted with `sortIssues` |

- After the review of `55856a9`: both factories also set `ownProperties: true`, and
  `compileCallSchema` first checks the keywords at every schema position, throwing an error that
  names the keyword. It admits the keywords of the draft 2020-12 vocabularies only, without
  `$dynamicRef` and `$dynamicAnchor`
  (`trunk:adr-001-resolve-draft-2020-12-dynamic-references-in-standalone-call-schemas`), and refuses
  a `$ref` whose JSON Pointer fragment leaves the schema positions.
- `trunk:adr-002-handle-the-json-object-member-names-that-ajv-8.20.0-validates-wrongly`: both
  factories replace `const`, `enum` and `uniqueItems` with keywords that use `jsonEqual`, with Ajv's
  error shape and messages. The check before compiling also refuses `unevaluatedProperties` and a
  `__proto__` member name in `properties`, `patternProperties`, `dependentSchemas`,
  `dependentRequired` or `$defs`, and every `$ref` that names no resource (of the schema, or a draft
  meta-schema) or whose pointer does not reach a schema through own members.
- `trunk:adr-003-resolve-static-references-to-embedded-call-schema-resources`, items 1 and 2: the same
  check refuses an `$id` below the root and a root `$id` naming an `Object.prototype` member.
- `trunk:adr-004-close-the-reference-language-of-call-schemas` (it supersedes adr-003 item 3 and the
  references by URI of the two bullets above): the check refuses `$anchor` everywhere; a `$ref` other
  than `#` or a JSON Pointer fragment of unescaped characters that reaches a schema of the same
  document; a member `$id` in `$defs` or `dependentSchemas`; and a cycle of `$ref`s and in-place
  subschemas.
- `Issue` is the typedef `src/index.js` already declares.
- A message names the failing keyword and what it expected: Ajv's own English message, plus the
  parameter it leaves out (the allowed values, the name of the additional property).
- Nothing is rewritten before compiling, and no instance is shared or cached.
- **Unverified:** that the import of `Ajv2020` and Ajv's declarations pass `npm run typecheck`
  without `@types/node`; green finds out.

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

### start (round 3, pulled)

- Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-05. The block of round 2 is gone
  (notice N-014, closed): the task is pulled to `in-progress` by `memory submit`, and Design is
  filled. No code or test was written, and no test or check was run in this step.
- Evidence, read on `main` at `b4b70c5` before the submit:
  - `trunk:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node`
    is `ready` and in this task's `needs`; `trunk:task-001-initialise-the-javascript-project` is
    `done`;
  - `.wingfoil/dna.yaml` lines 48-49: `sources: [src/, schemas/, bin/]`, `tests: [test/]`;
    `.wingfoil/workflows/bindings.yaml` lines 18-20 bind `types`;
  - the `status` lines under `docs/memory/task/` show tasks 002 … 011 in `backlog`, so the
    `in-progress` limit has room;
  - `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` → next step
    `dev-loop.start` on this task;
  - in the task's worktree, `git log --oneline -4` → head `b4b70c5`, and `git status --short
    --branch` → clean, on `trunk/task-002-canonical-json-and-the-validator-factories`;
    `npx --no-install wingfoil --version` → `0.3.2`.
- The last Context bullet says the decision-log did not exist when the task was written; it is now
  in `needs` (above).

### red

Tester (Codex, `gpt-6.2-sol`), 2026-12-05. Commit `5366d7e` adds 14 red-first cases for
`trunk:task-002-canonical-json-and-the-validator-factories`, drawn from its Acceptance, Cases and
Design and from `trunk:spec-001-dfd-llm-library-specification` § 2.1, § 5.2, § 5.4 and § 6.1.
`test/json.test.js` pins canonical JSON byte for byte and checks deep copy, pointer escaping and
code-unit order. `test/schema.test.js` checks fresh Ajv2020 instances and their options, strict and
relaxed compilation, independent roots with references, and the fields and message content of
validator issues. It captures both output streams during the schema operations.

- `npx --no-install wingfoil --version` returned `0.3.2`.
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` selected this red step with
  `record` evidence pending.
- `npm test` in `<worktree>` built declarations and exited 1 with 172 passing tests and two suite
  failures. `test/json.test.js` and `test/schema.test.js` failed to load with `ERR_MODULE_NOT_FOUND`
  for `src/json.js` and `src/schema.js`, respectively. The 14 case bodies and the final typecheck
  stage remain to run in green.
- `git diff --cached --check` in `<worktree>` exited 0 before the test commit.

### red (round 2)

Tester (Codex, `gpt-6.2-sol`), 2026-12-05. Reran the committed red tests for
`trunk:task-002-canonical-json-and-the-validator-factories`. The previous run (`red/1` in the
task's run journal) records passes for `tests-red`, `execution-notes-red` and `commit-trailers`,
followed by a tester read-scope failure. `git log -5 --format='%h %s'` in `<worktree>` showed
`5366d7e` at its head, containing the two suites described above.

- `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` selected this red step with
  `record` evidence pending.
- `npm test` in `<worktree>` built declarations and exited 1 with 172 passing tests and two suite
  failures. `test/json.test.js` and `test/schema.test.js` stopped at import with
  `ERR_MODULE_NOT_FOUND` for `src/json.js` and `src/schema.js`, respectively. The 14 case bodies
  and the final typecheck await green.
- `git status --short --branch` in `<worktree>` showed only the task branch header after the run.

### green

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-05. Commits `fdc7517` (`src/json.js`) and
`d6f6bb3` (`src/schema.js`) implement the two modules of Design for
`trunk:task-002-canonical-json-and-the-validator-factories`, with JSDoc on every export.
`src/index.js`, the tests, `package.json`, the lockfile and `README.md` are unchanged.

- **Added to Design:** `createCallSchemaValidator` declares `$anchor` (`addKeyword('$anchor')`).
  The first `npm test` of this step → 186 tests, 185 passed, 1 failed (`call roots can reuse an id
  and resolve their own anchor and reference`: `strict mode: unknown keyword: "$anchor"`, Ajv
  `8.20.0` as `package.json` pins it). `$anchor` is a draft 2020-12 keyword, and
  `trunk:spec-001-dfd-llm-library-specification` § 5.4 has a schema mean what it means standing
  alone. No schema is rewritten, and the options of § 5.4 are as specified.
- **Design's Unverified item:** `Ajv2020` is imported by name (`import { Ajv2020 } from
  'ajv/dist/2020.js'`); the type stages of `npm test` pass without `@types/node`.
- Evidence, in `<worktree>`:
  - `npm test` after the fix → 186 tests, 186 passed, 0 failed, 0 skipped; run again with its
    output discarded → exit 0 (`build:types`, the tests, `typecheck`);
  - `git diff --stat 5366d7e HEAD` → `src/json.js` and `src/schema.js` only, so red's test files
    are unchanged;
  - `npx --no-install wingfoil --version` → `0.3.2`.

### refactor

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-05. Commit `55856a9` names the two-space
indent of canonical JSON once (`indentUnit` in `src/json.js`) instead of writing it in two
functions, for `trunk:task-002-canonical-json-and-the-validator-factories`. Nothing else changed:
`src/schema.js`, the tests, the public surface and `README.md` are as green left them. The task is
then submitted to `in-review`.

- Evidence, in `<worktree>`:
  - `npm test` before the change, at `d6f6bb3` → exit 0, 186 tests, 186 passed, 0 failed, 0
    skipped;
  - `npm test` after the change, committed as `55856a9` → exit 0, 186 tests, 186 passed, 0 failed,
    0 skipped (`build:types`, the tests, `typecheck`);
  - `git diff --stat 5366d7e HEAD` → `src/json.js` and `src/schema.js` only, so red's test files
    are unchanged;
  - `npx --no-install wingfoil --version` → `0.3.2`.
- The `$async` item under **For the retrospective** is left as it is: handling it would change
  behaviour, which this step does not do. It stays unverified.

### review

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-05. Reviewed
`trunk:task-002-canonical-json-and-the-validator-factories` at `55856a9` against its Acceptance and
`trunk:spec-001-dfd-llm-library-specification` § 2.1, § 4.3, § 5.1–5.4 and § 6.1.

- `npx --no-install wingfoil --version` in `<trunk checkout>` returned `0.3.2`.
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` selected this review with record
  evidence pending. `npx --no-install wingfoil memory history task-002-canonical-json-and-the-validator-factories`
  showed no previous park.
- `npm test` in `<worktree>` exited 0 with 186 passed, zero failed and zero skipped, followed by
  typechecking. The cases exercised canonical JSON, deep copy, pointer and issue order, invalid
  schema compilation, validation errors and silence. `npm run typecheck` separately exited 0.
- `git diff --check 5366d7e^ HEAD` exited 0. `git diff --name-status 5366d7e HEAD` listed only
  `src/json.js` and `src/schema.js`. `git diff 5366d7e^ HEAD -- src/index.js package.json
  package-lock.json README.md` was empty. `package.json` and `package-lock.json` agree on all
  four direct exact pins and the tests checked those pins. Both new modules carry module-level
  JSDoc and each export has a doc comment.
- Additional `npm test` in a temporary copy under `<worktree>` ran 11 review probes against the
  same sources and installed dependencies, exiting 1 with nine failed and two passed. The copy
  was removed after the run. The nine failures demonstrate three classes:
  - **Schema dialect.** `compileCallSchema` accepted `$async: true` and returned a validator
    whose call returned a Promise despite the boolean validation type at `src/schema.js` lines
    51–55. It also accepted the Ajv `nullable: true` extension and a misspelled `requried` in an
    unreferenced `$defs` schema. Enforce the draft vocabulary at every schema position before
    compilation, including unused definitions, while leaving data keys and references intact.
  - **JSON object members.** Both factories accepted an empty object when `required` named
    `toString`, and rejected an empty object when an optional `toString` property had a string
    schema. Both factories should enable Ajv's `ownProperties` option. The two passing probes
    enabled that option and verified the expected results for absent and present members.
  - **Reference resolution.** A `$dynamicRef` with an absolute URI to its own root’s
    `$dynamicAnchor` failed to compile. A `$dynamicRef` to a static `$anchor` compiled and
    rejected a conforming value. Resolve the reference behavior under the accepted contract
    through `trunk:adr-001-resolve-draft-2020-12-dynamic-references-in-standalone-call-schemas`.
    [JSON Schema Core § 8.2.3.2](https://json-schema.org/draft/2020-12/json-schema-core#section-8.2.3.2)
- `npx --no-install wingfoil memory search dynamicRef` and
  `npx --no-install wingfoil memory search Ajv` found no open ADR that settles these reference
  behaviors. The new ADR records the feasibility checks and scope options. The review rejects
  the task on the three classes above.

### refactor (round 2)

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-08. Commit `327621f` (`src/schema.js` only)
answers the review of `trunk:task-002-canonical-json-and-the-validator-factories`. The task is
**not** submitted: it stays `in-progress` until red amends one test.

- **Schema dialect:** `compileCallSchema` checks every schema position, unused `$defs` included,
  against the draft 2020-12 vocabularies, so `$async`, `nullable` and `requried` are refused. Data
  values (`const`, `enum`, `default`, `examples`) and property names are not read as keywords. Two
  refusals go beyond the review's probes, as the same class: the earlier drafts' `definitions`,
  `dependencies`, `$recursiveRef` and `$recursiveAnchor` (in no 2020-12 vocabulary), and a `$ref`
  whose pointer enters a value, which would have Ajv compile it unchecked.
- **JSON object members:** `ownProperties: true` on both factories.
- **Reference resolution:** the review's reason is replaced by
  `trunk:adr-001-resolve-draft-2020-12-dynamic-references-in-standalone-call-schemas`: `$dynamicRef`
  and `$dynamicAnchor` are refused at every schema position.
- **Red amendment needed** (`trunk:adr-001-resolve-draft-2020-12-dynamic-references-in-standalone-call-schemas`):
  `test/schema.test.js`, the case `a call root keeps its dynamic reference and validates recursive
  children`, compiles a schema with `$dynamicAnchor` and `$dynamicRef` and expects it to validate.
  The ADR makes that schema invalid. The ADR's test (each keyword at the root, in a subschema and
  in an unreferenced `$defs` entry) is not in the committed tests, and neither are cases for the
  other two review points.
- Evidence, in `<worktree>`:
  - `npm test` with a temporary probe file (`test/zz-tmp-probe.test.js`, removed, never committed)
    → 192 tests, 189 passed, 3 failed: the red case above and the two probes under **For the
    retrospective**. The probes for the dialect refusals, both dynamic keywords at five positions,
    data keys and references left intact, and own members on both factories passed;
  - `npm test` without the probe file → 186 tests, 185 passed, 1 failed (the red case above);
  - `npm run typecheck` → no error;
  - `git status --short` after the commit → clean; no test file, `package.json`, lockfile or
    `README.md` is in the commit.

### refactor (round 3)

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-08. No code changed. The task is **not**
submitted: it stays `in-progress` until
`trunk:adr-002-handle-the-json-object-member-names-that-ajv-8.20.0-validates-wrongly`, raised by this
step, is settled.

- The three points of the review are implemented at `327621f`, and red's amendment `8bdceb8` passes:
  `npm test` in `<worktree>` → 192 tests, 192 passed, 0 failed, then `typecheck` with no error.
- Probes of the review's "JSON object members" class, in a temporary
  `test/zz-tmp-probe.test.js` (`npm run test -- test/zz-tmp-probe.test.js`, removed, never
  committed), found that `ownProperties` does not cover the whole class. The seven observed rows are
  in the ADR's Context. Correcting them means replacing Ajv keyword code or narrowing the call-schema
  contract, so the choice is not made here. This replaces the open "bug or ADR" question under
  **For the retrospective**.
- `npx --no-install wingfoil memory search Ajv` and `… memory search toString` in
  `<trunk checkout>` showed no open element on it. `npx --no-install wingfoil --version` → `0.3.2`.

### refactor (round 4)

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-08. Commits `93ca69f` (`src/json.js`) and
`45c3e4e` (`src/schema.js`) implement
`trunk:adr-002-handle-the-json-object-member-names-that-ajv-8.20.0-validates-wrongly` for
`trunk:task-002-canonical-json-and-the-validator-factories`, and the task is submitted to
`in-review`.

- **The review's three points** (park of `55856a9`): the schema dialect is `327621f`; reference
  resolution is replaced by
  `trunk:adr-001-resolve-draft-2020-12-dynamic-references-in-standalone-call-schemas` (`327621f`);
  JSON object members is `ownProperties` (`327621f`), whose reason adr-002 replaces for what the
  option does not cover.
- **adr-002, items 1–4:** as Design says. Item 5: no throw is turned into an issue.
- **One addition in item 4's class:** `{"$ref":"toString"}`, naming no resource, compiled at
  `8bdceb8` code into a validator that accepted `1` (so did `constructor`, `__proto__`, `valueOf`,
  `hasOwnProperty`). Every `$ref` must now name a resource, whatever its fragment, in unused `$defs`
  too.
- **No committed test covers adr-002.** Red's tests predate it and contradict nothing in it, so no
  red amendment was asked and none was written here. The checks below were a temporary
  `test/zz-tmp-probe.test.js`, removed and never committed; review has to re-run what it relies on.
- Evidence, in `<worktree>`:
  - the probe (`npm run test -- test/zz-tmp-probe.test.js`, which runs the whole suite too) passed
    for: both factories' meta-schema validation equal to a plain `Ajv2020` on 13 schemas (adr-002's
    feasibility question); rows 3–5 of adr-002 and equal objects holding `constructor`; the error
    shape of the three keywords; `unevaluatedProperties` at three positions; `__proto__` in the five
    maps; rows 6–7 and other references that do not resolve; references that resolve (pointers,
    embedded and relative `$id`, a draft meta-schema), save the two cases under **For the
    retrospective**;
  - `npm test` at `45c3e4e` → 192 tests, 192 passed, 0 failed, 0 skipped, then `typecheck` with no
    error;
  - `git diff --stat 8bdceb8 HEAD` → `src/json.js` and `src/schema.js` only, so red's test files are
    unchanged; `package.json`, the lockfile, `README.md` and `src/index.js` are not in it;
  - `npx --no-install wingfoil --version` → `0.3.2`.

### review (round 2)

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-08. Reviewed
`trunk:task-002-canonical-json-and-the-validator-factories` at `45c3e4e` against its Acceptance,
`trunk:spec-001-dfd-llm-library-specification` § 2.1, § 4.3, § 5.1–5.4 and § 6.1, and its two
accepted ADRs.

- In <trunk checkout>, `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` selected
  this review with record evidence pending. `npx --no-install wingfoil --version` returned
  `0.3.2`. `npx --no-install wingfoil memory history task-002-canonical-json-and-the-validator-factories`
  showed the earlier park at `8496580`.
- In <worktree>, `npm test` exited 0 with 192 passed, 0 failed and 0 skipped.
  `npm run typecheck` exited 0. `git diff --check 5366d7e^ HEAD` exited 0.
  `git diff 5366d7e^ HEAD -- src/index.js package.json package-lock.json README.md` was empty.
  The four direct dependencies have exact versions in `package.json` and matching root and
  resolved entries in `package-lock.json`. Both modules have module-level and exported JSDoc.
- In <worktree>, `npm run test -- test/zz-review-task-002.test.js` with a temporary review
  suite exited 1 with 201 passed and 7 failed. Nine review probes passed, covering the earlier
  dialect and own-member findings, both factories' JSON equality and error shapes, unchanged
  verdicts on 13 draft meta-schema inputs, the ADR-002 refusals and working references.
- **Embedded resource resolution.** Four relative IDs matching inherited JavaScript member
  names allowed a number through an embedded string schema. A resource-local pointer triggered
  a stack overflow, and an embedded ID under `prefixItems` was unresolved. A position-aware
  resource and anchor index shared by preflight and compilation would address the class if
  supported by the pinned validator. The alternative changes the supported contract.
  `trunk:adr-003-resolve-static-references-to-embedded-call-schema-resources` records the
  cases and options. `npx --no-install wingfoil memory search Ajv`,
  `npx --no-install wingfoil memory search 'static reference'` and
  `npx --no-install wingfoil memory search 'embedded resource'` found no open element that
  settles it.
- **Named-anchor checks.** An unresolved named anchor in unused `$defs` compiled.
  `src/schema.js:241–248` validates the base resource and `src/schema.js:272–275` lets named
  fragments pass. Check anchor existence at each visited schema position, using the same index
  as for other references.
- **Regression coverage.** The committed suite covers the dynamic-keyword refusals from
  `trunk:adr-001-resolve-draft-2020-12-dynamic-references-in-standalone-call-schemas`.
  It lacks the persistent cases required by
  `trunk:adr-002-handle-the-json-object-member-names-that-ajv-8.20.0-validates-wrongly` for JSON
  equality and error shapes, the schema-map and pointer refusals, and meta-schema verdicts.
  Commit those regressions and cover the reference cases resolved by the new ADR.

### refactor (round 5)

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-08. Commits `18347a1` (`src/schema.js`) and
`af61372` (`test/schema-regressions.test.js`) answer the second review of
`trunk:task-002-canonical-json-and-the-validator-factories`. The task is **not** submitted: it stays
`in-progress`, because a stop condition of
`trunk:adr-003-resolve-static-references-to-embedded-call-schema-resources` is met.

- **Embedded resource resolution:** the review's reason (one index shared by preflight and
  compilation) is replaced by adr-003, whose three refusals are implemented.
- **Named-anchor resolution:** a `$ref`'s name must be an anchor of the resource it addresses, in
  unused `$defs` too.
- **Regression coverage:** the cases of
  `trunk:adr-002-handle-the-json-object-member-names-that-ajv-8.20.0-validates-wrongly` and of adr-003
  are committed, written here by the developer in a file of their own; the tester's files are
  unchanged.
- **Stop (adr-003, Checks, Feasibility):** "a form outside the refusals still resolves wrongly".
  Observed through `compileCallSchema` at `af61372`, `S` being `{"type":"string"}`:

  | Schema | Observed |
  |---|---|
  | `{"$anchor":"top","anyOf":[S,{"type":"array","items":{"$ref":"#top"}}]}` | does not compile: `can't resolve reference #top` |
  | `{"$ref":"https://json-schema.org/draft/2020-12/schema#meta"}` | does not compile: `can't resolve reference …#meta` |
  | `{"$defs":{"$id":{"type":"number"},"b":S},"$ref":"#/$defs/b"}` | does not compile: `id.replace is not a function` |
  | `{"dependentSchemas":{"$id":S,"b":S},"$ref":"#/dependentSchemas/b"}` | does not compile: `id.replace is not a function` |
  | `{"$defs":{"x/not":{"type":"number"},"x":{"not":S}},"$ref":"#/$defs/x%2Fnot"}` | accepts `1`, rejects `"s"` |

  The last row's expected verdict (the opposite) rests on RFC 6901 § 6, which percent-decodes the
  fragment before reading the pointer; not re-read in this step. No fallback was chosen. The subject
  already has three ADRs
  (`trunk:adr-001-resolve-draft-2020-12-dynamic-references-in-standalone-call-schemas`, adr-002,
  adr-003), so under directive `adr-bounds` it needs the approver, and no fourth was raised.
- The controls adr-003 lists passed: relative root `$id`s, escaped pointers, static anchors at
  registered positions and recursion through `#` in `test/schema-regressions.test.js`, independent
  roots with one `$id` in `test/schema.test.js`.
- Evidence, in `<worktree>`:
  - `npm run test -- test/schema-regressions.test.js` before the change to `src/schema.js` → 211
    tests, 7 failed: five adr-003 or named-anchor cases and two cases of the new file that were
    wrong and were then corrected or removed (an undeclared `required` name under the strict
    validator; a malformed `#/%` reference, which no finding asks for);
  - `npm test` at `af61372` → 210 tests, 210 passed, 0 failed, 0 skipped; `npm run typecheck` on the
    same sources → no error;
  - the table: `npm run test -- test/zz-tmp-probe.test.js`, a temporary file, removed and never
    committed;
  - `git diff --stat 45c3e4e HEAD` → `src/schema.js` and `test/schema-regressions.test.js` only.

### refactor (round 6)

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-08. No code or test changed. The task is
**not** submitted: it stays `in-progress` until
`trunk:adr-004-close-the-reference-language-of-call-schemas`, raised by this step, is settled.

- The approver allowed one fourth ADR on the subject (notice N-025): a closed reference language for
  call schemas, resting on the developer's probes. The ruling and the probe results are in the ADR's
  Context.
- **For the ADR to settle:** inside the ruled language, `compileCallSchema` gives wrong verdicts for
  `{"$defs":{"a#":{"type":"string"},"a":{"type":"number"}},"$ref":"#/$defs/a#"}`; some other forms
  inside it do not compile or recurse without end.
- **The park's points** (review of `45c3e4e`): embedded resources, named anchors and regression
  coverage were answered in round 5 (`18347a1`, `af61372`); the ADR replaces the anchor rules.
- Evidence:
  - in `<worktree>`, `npm run test -- test/zz-tmp-probe.test.js` with temporary probe files; its
    exit code was 1, and the probe's results were read from the file it wrote. The script appends
    the file argument to `npm run typecheck`, the last command of `npm test`, so this exit is not a
    verdict on the suite;
  - `npm test` at `af61372`, after removing the probe files → exit 0, 210 tests, 210 passed, 0
    failed, 0 skipped, `typecheck` included;
  - `git status --short` after removing the probe files → empty; the branch head is `af61372`;
  - `npx --no-install wingfoil memory search reference` showed no open ADR on this before the add.

### refactor (round 7)

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-08. Commits `6742c06` (`src/schema.js`) and
`d067bab` (`test/schema-regressions.test.js`) implement
`trunk:adr-004-close-the-reference-language-of-call-schemas` for
`trunk:task-002-canonical-json-and-the-validator-factories`. The task is **not** submitted: it stays
`in-progress` until red amends `test/schema.test.js`.

- **adr-004, rules 1–5:** in `checkCallSchema`, as Design says. The branch for meta-schema URIs, the
  anchor rules and `addKeyword('$anchor')` are gone. The approver's ruling (N-025) is rules 1–4; rule
  5 and the character class of rule 3 are accepted with the ADR.
- **The park's points** (review of `45c3e4e`):
  - embedded resource resolution: the reason (one index shared by preflight and compilation) is
    replaced by adr-003 and adr-004, which refuse embedded resources;
  - named-anchor resolution: replaced by adr-004, which refuses `$anchor` and references by name at
    every visited position, unused `$defs` included;
  - regression coverage: the adr-002 cases of `af61372` are kept (references by name are now refused
    by their form), and the cases adr-004 lists replace those of adr-003 item 3.
- **Red amendment needed** (adr-004): four cases of `test/schema.test.js` declare `$anchor`, which the
  ADR refuses, and fail with `keyword "$anchor": … is not supported`:
  - `call roots can reuse an id and resolve their own anchor and reference`;
  - `a call root keeps its static reference and validates recursive children`;
  - `a call schema rejects $dynamicRef in an unreferenced $defs entry`;
  - `a call schema rejects $dynamicAnchor in an unreferenced $defs entry`.
- Evidence, in `<worktree>`:
  - `npm test` before the change, at `af61372` → 210 tests, 210 passed;
  - `npm test` on the content committed as `d067bab` → exit 1, 216 tests, 212 passed, 4 failed (the
    four above), 0 skipped. `npm test` stops there, so `npm run typecheck` was run by itself → no
    error;
  - the controls of adr-004 (every character of the class in a pointer segment, `~0` and `~1`, a
    pointer into each keyword holding a subschema, recursion beneath the keywords that move into the
    instance, the root `$id`s of its list) are among the passing tests: no form inside the language
    was seen to resolve wrongly;
  - `git diff --stat af61372 HEAD` → `src/schema.js` and `test/schema-regressions.test.js` only.

### refactor (round 8)

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-08. No code or test changed: red's amendment
`72b4967` (`test/schema.test.js`) passes against `src/schema.js` as `6742c06` left it, and
`trunk:task-002-canonical-json-and-the-validator-factories` is submitted to `in-review`.

- **The park's points** (review of `45c3e4e`):
  - embedded resource resolution: the reason (one index shared by preflight and compilation) is
    replaced by `trunk:adr-003-resolve-static-references-to-embedded-call-schema-resources` and
    `trunk:adr-004-close-the-reference-language-of-call-schemas`, which refuse embedded resources;
  - named-anchor resolution: the reason (resolve named fragments through that index) is replaced by
    adr-004, which refuses `$anchor` and references by name at every visited position, unused `$defs`
    included;
  - regression coverage: `test/schema-regressions.test.js` holds the adr-002 cases for both
    factories (JSON equality, error shapes, draft meta-schema verdicts, own members), the schema-map
    and pointer refusals, and the reference cases of adr-003 and adr-004.
- Evidence, in `<worktree>` at `72b4967`:
  - `npm test` → exit 0, 216 tests, 216 passed, 0 failed, 0 skipped, `build:types` and `typecheck`
    included; `npm run typecheck` by itself → no error;
  - `git diff --stat d067bab HEAD` → `test/schema.test.js` only (red's amendment);
  - `git diff --stat 5366d7e^ HEAD -- src/index.js package.json package-lock.json README.md` → empty;
  - `git status --short --branch` → clean.
- For review: the specification amendment that adr-004 announces for adr-001 … adr-004 is still not
  made (see **For the retrospective**).

### review (round 3)

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-08. Accepted the changes for
`trunk:task-002-canonical-json-and-the-validator-factories` at `72b4967` against its Acceptance
and Cases, `trunk:spec-001-dfd-llm-library-specification` §§ 2.1, 5.2, 5.4 and 6.1, and its
accepted ADRs. The task stays `in-review` for the runner.

- In <trunk checkout>, `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` selected
  this review with record evidence pending. `npx --no-install wingfoil --version` returned
  `0.3.2`. `npx --no-install wingfoil memory history task-002-canonical-json-and-the-validator-factories`
  showed the prior parks.
- In <worktree>, `npm test` exited 0 with 216 passed, 0 failed and 0 skipped.
  `npm run typecheck` exited 0. The suite covers exact canonical JSON, deep copy, issue order,
  independent schema roots, both factories' options, silent compilation and validation,
  own-member equality, and the closed reference language.
- A second `npm test` included five temporary review probes and exited 0 with 221 passed,
  0 failed and 0 skipped. The probes checked an empty pointer segment, escaped and boolean
  targets, a member named `$id` in the maps that permit it, malformed fragments, in-place cycles,
  and escaped issue paths. The temporary test file was removed.
- `git diff --check 5366d7e^ HEAD` exited 0. `git diff 5366d7e^ HEAD -- src/index.js package.json package-lock.json README.md`
  was empty. Comparing the manifest with the lockfile's root and resolved entries confirmed four
  matching exact pins: Ajv 8.20.0, YAML 2.9.1, TypeScript 7.0.2 and WingFoil 0.3.2.
  Both source modules have module-level JSDoc and a comment for every export.
- `src/schema.js` lines 141–298 enforce the accepted reference language before Ajv compilation.
  `test/schema-regressions.test.js` lines 17–357 retain the cases for both factories and the
  accepted reference rules. `git show --stat 72b4967` shows the tester's amendment only touched
  `test/schema.test.js`.
- `trunk:adr-004-close-the-reference-language-of-call-schemas` records the remaining specification
  amendment for all four ADRs. The current specification §§ 4.3, 5.1 step 5, 5.4 and 14 still
  predate these rules. `npx --no-install wingfoil memory amend --help` identifies that amendment
  as an approver action.

### For the retrospective

<!-- Observations that are not yet a bug or a decision; the retrospective starts from them. -->

- Unverified, from green: a call schema with Ajv's `$async: true` may compile into a validate
  function that returns a promise, which a caller testing the result for truth would read as valid.
  `trunk:spec-001-dfd-llm-library-specification` § 5.4 does not mention it; no test was run on it.
  For review, and for the tasks that call `compileCallSchema`.
- The `$async` item above was confirmed by the review and is handled in `refactor (round 2)`.
- Found in `refactor (round 2)`, outside the review's points, with Ajv 8.20.0 and not fixed (no
  option of Ajv is known to fix them; whether to raise a bug or an ADR is open):
  - with `anyOf` branches and `unevaluatedProperties: false`, an extra member named `toString` is
    accepted, even with `ownProperties`;
  - a `properties` entry named `__proto__` is not applied: a number passes where the entry asks for
    a string.
- `trunk:spec-001-dfd-llm-library-specification` § 5.4 still lists `$dynamicRef`, and § 4.3 and
  § 5.1 step 5 do not yet carry the amendment that adr-001 announces.
- Nor the one adr-002 announces (§ 4.3, § 5.1 step 5, § 5.4, § 14); this step did not amend the
  specification.
- **Open defect, not fixed** (found in `refactor (round 4)`, Ajv 8.20.0): a resource declared with a
  relative `$id` named like an `Object.prototype` member, under a root with no `$id`, is not applied:
  `{"$defs":{"a":{"$id":"toString","type":"string"}},"$ref":"toString"}` accepts `1`. It was so
  before this round. Refusing it narrows the contract beyond adr-002 and correcting it reaches into
  Ajv's internals, so neither was chosen; a candidate for `bug-ingest`.
- Found in the same probe: `{"$defs":{"r":{"$id":"urn:example:b","$ref":"#/$defs/s","$defs":{"s":{"type":"string"}}}},"$ref":"urn:example:b"}`
  fails to compile with `Maximum call stack size exceeded`, also without the library's check. It
  rejects a valid schema with an unhelpful message; it accepts nothing.
- The two items above on embedded resources are now refused by adr-003 (`refactor (round 5)`).
- The specification does not yet carry the amendment adr-003 announces either (§ 4.3, § 5.1 step 5,
  § 5.4, § 14).
- The one specification amendment adr-004 announces for adr-001 … adr-004 is not made yet; it is no
  action of `refactor` (`refactor (round 7)`).
- adr-003's third cause says `json-schema-traverse` does not descend into `dependentSchemas`,
  `contentSchema` or `unevaluatedItems`. Its `index.js`, called with `allKeys: true`, appears to
  descend into object values and to skip only arrays such as `prefixItems` (read, not run). The
  refusal is implemented as decided.
- Notices N-012 and N-013 were closed as solved while the `needs` they name were unchanged (see
  `start (round 2, not pulled)`).
