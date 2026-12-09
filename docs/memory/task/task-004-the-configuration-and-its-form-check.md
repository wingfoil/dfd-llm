---
type: task
format: 1
id: task-004-the-configuration-and-its-form-check
title: "The configuration and its form check"
release: "0.1.0"
needs: [task-001-initialise-the-javascript-project, task-002-canonical-json-and-the-validator-factories, task-003-the-two-stage-answer-check, task-006-the-default-transport, dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node]
tags: []
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
status: in-review
---

## Context

Reading the configuration directory, the two meta-schemas and `checkConfig` steps 1–10. Step 11
(the version warning) is `trunk:task-008-agent-availability-resolution-and-the-version-warning`.

- **Implements:** `trunk:spec-001-dfd-llm-library-specification` § 4 (layout, `dfd-llm.yaml`, call
  files, meta-schemas), § 5.1 steps 1–10, § 5.2, § 5.3 (every code but `agent-version-differs`,
  `json-invalid` and `session-agent-mixed`, which is from 0.2.0), § 3.5 (`checkConfig` without
  step 11), § 3.8 (`configSchemaPath`, `callSchemaPath`); module design § 13 (`src/config.js`,
  guidance). Requirements R-01, R-03, R-14 (the check).
- **Stories:** US-1-01 (call file), US-1-04 (check) (`docs/bootstrap/stories.md`).
- **Comes from:** `trunk:rel-0.1.0`, written by `scope` › `write-tasks` of
  `trunk:sw-life-cycle-1-plan`.
- **Needs:** `trunk:task-001-initialise-the-javascript-project`,
  `trunk:task-002-canonical-json-and-the-validator-factories`,
  `trunk:task-003-the-two-stage-answer-check` (step 7 checks the examples' outputs with it). It also
  needs the `governance-evolution` that follows task-001 (`docs/inception.md` § 5): its decision-log
  does not exist yet, so its id cannot be in `needs` when this task is written; it is added with
  `memory amend` once that decision-log exists, and the task is not started before that change is
  applied.

## Acceptance

- `schemas/config.schema.json` and `schemas/call.schema.json`, draft 2020-12,
  `additionalProperties: false` at every level the library defines, single `type` per schema (unions
  as `oneOf`/`anyOf`); a test compiles both with `strict: true`, `strictTypes: true` and a logger that
  records warnings, and asserts none.
- `configSchemaPath` and `callSchemaPath`: absolute paths to those files.
- `checkConfig(configDir, options?)` runs steps 1–10 in order, skips a step for a file an earlier step
  failed, returns one issue per defect `{ file, path, code, severity, message }` sorted as § 5.2,
  `file` relative with `/` separators; rejects only for an I/O error other than a missing file or
  directory.
- Files read as UTF-8, `\r\n` read as `\n`; files in `calls/` not ending in `.yaml` ignored;
  subdirectories not read; the listing sorted by code unit.
- Tests assert `file`, `path`, `code` and `severity`, not message text (§ 14, S6).
- Every issue code of this task has at least one test (spec § 11).
- `npm test` → exit 0, type checks included; standard output and standard error stay empty.
- **Documentation:** JSDoc on `checkConfig` and the exported paths; no README change (the README is
  `trunk:task-011-the-type-test-and-the-readme`).

### Cases

- the configuration of spec § 4.2 with the call of § 4.3 → `[]`;
- `configDir` missing → `config-missing` on `dfd-llm.yaml`, path `""`;
- `dfd-llm.yaml` missing → `config-missing`;
- `dfd-llm.yaml` not YAML → `yaml-invalid`;
- `format: 2`, an unknown key, `agents: []`, `agents[].id: other`, `timeout-ms: 999` and `3600001`
  → `form-invalid` each, at its pointer;
- `default-model` not in `models` → `model-unknown` at `/agents/<i>/default-model`;
- a call file not YAML → `yaml-invalid` on `calls/<id>.yaml`;
- a call file missing `error.default` → `form-invalid`;
- `calls/add.yaml` with `id: sub` → `id-mismatch`;
- a call schema with `requried` → `schema-invalid`; `properties` without `type` and
  `type: [string, "null"]` → no issue;
- `error.default` not matching `error.schema` → `default-error-invalid`;
- an example whose input fails `input` → `example-invalid` at `/examples/<i>/input/…`; whose output
  fails the answer check → `example-invalid` at `/examples/<i>/output/…`;
- `options.agent: codex` not configured → `agent-unknown`;
- `options.model` not one of its agent's models (with and without `options.agent`, the default
  agent being the first configured) → `model-unknown`;
- `sessions` naming a call that does not exist → `session-call-unknown`; a call in two groups →
  `session-call-duplicate`;
- `calls/` empty or missing → `no-calls`;
- `calls/notes.txt` and `calls/sub/x.yaml` → ignored;
- a call file with `\r\n` line ends → read as `\n`, no issue;
- several defects in several files → all reported, sorted by file, path, code.
- each call-schema refusal of item 1 of
  `trunk:adr-007-establish-the-public-configuration-schema-acceptance-coverage` → one
  `schema-invalid`, severity `error`, on `calls/<id>.yaml` at the schema root that holds it, the
  cases rotating through `/input/state`, `/input/parameters`, `/result/schema`, `/result/state` and
  `/error/schema`: `$dynamicRef`; `$dynamicAnchor`; `unevaluatedProperties` in an unreferenced
  `$defs` entry; a member `__proto__` in `properties`; a pointer `$ref` to a missing definition; an
  `$id` below the root; a root `$id` of `toString`; a URI before the reference's `#`; a `$ref` with
  `%2F`; an unreferenced member `$id` in `$defs`; the in-place cycles `{"$ref":"#"}` and
  `{"anyOf":[S,{"$ref":"#"}]}`; a named `$anchor`;
- recursion through `{"$ref":"#"}` beneath `items`, a chain through `$defs`, and independent roots
  with the same `$id` and local pointer references → `[]` each;
- two refusals in different roots of one call file → both issues, sorted as § 5.2, and no
  `default-error-invalid` or `example-invalid` for that file.

## Design

<!-- Filled at the start of the work. -->

Two new files in the package, one new module, and `checkConfig` in `src/index.js` made real. The
names are internal and no contract, except `configSchemaPath`, `callSchemaPath` and `checkConfig`,
which `src/index.js` already exports (`trunk:spec-001-dfd-llm-library-specification` § 3.5, § 3.8).

| Piece | Does |
|---|---|
| `schemas/config.schema.json` | the meta-schema of § 4.2: draft 2020-12, `additionalProperties: false` at every level the library defines, `format` const 1, `agents[].id` enum `claude-code`/`codex`, `timeout-ms` 1000..3600000, `models` non-empty, unique, non-empty strings; no union `type` |
| `schemas/call.schema.json` | the meta-schema of § 4.3: required `format`, `id` (the call-id pattern), `prompt`, `input.state`, `input.parameters`, `result.schema`, `error.schema`, `error.default`; a schema is `type: [object, boolean]` written as `anyOf` of two single-type branches, unconstrained in content |
| `src/config.js` | `checkConfig`'s body, split in the steps of § 5.1: reading (UTF-8, `\r\n` to `\n`, `calls/` listing of `.yaml` files only, files only, sorted with `compareCodeUnits`), then steps 1–10 |
| `src/index.js` | `checkConfig` delegates to `src/config.js`; the exported paths do not change |

- **Reading.** `node:fs/promises`; a missing `configDir`, `dfd-llm.yaml` or `calls/` (`ENOENT`,
  `ENOTDIR`) is not an I/O error, any other error rejects. YAML is parsed with `yaml` (already a
  dependency) in a mode that makes a duplicate key a parse error, so it is `yaml-invalid`.
- **Meta-schemas** are compiled once per call of `checkConfig` with `createStrictValidator()`
  (`strict: true`, `strictTypes: true`, § 5.4); their errors go through `errorsToIssues` with the
  file and an empty pointer prefix, giving `form-invalid`.
- **Order and skipping.** Per file: parse, form, then the file's own steps; a file that failed an
  earlier step is skipped for the later ones (steps 3, 8, 9 need a valid config; steps 5–8 need a
  call that matched its meta-schema and whose schemas compiled; step 7 needs step 6 and the input
  schemas to be sound). Step 9 considers only the ids of the call files found, whatever their own
  state; step 10 is `no-calls` when no `.yaml` file is listed. `config-missing` ends the check with
  one issue (step 1), as the case lists it.
- **Step 5** compiles each of `input.state`, `input.parameters`, `result.schema`, `result.state`,
  `error.schema` with `compileCallSchema`, each as its own root; a thrown compile error becomes one
  `schema-invalid` at the schema's pointer.
- **Step 7** checks an example's `input` against `input.state` and `input.parameters`
  (`/examples/<i>/input/…`) and its `output` with `checkAnswerValue` of `src/answer.js`, whose paths
  it prefixes with `/examples/<i>/output`; an `example-invalid` replaces the `form-invalid` and
  `json-invalid` code of those issues.
- **Step 8** resolves the agent as `options.agent`, else the first configured; `model-unknown` is at
  `/options/model`, `agent-unknown` at `/options/agent`. **Step 9** uses `/sessions/<i>/calls/<j>`.
- **Result.** The issues are joined and sorted with `sortIssues`; `file` is `dfd-llm.yaml` or
  `calls/<name>.yaml`, `/`-separated. Step 11 is not here (`trunk:task-008-agent-availability-resolution-and-the-version-warning`).
- **Tests.** `test/config.test.js` builds each case in a temporary directory (the Cases list, one
  directory per case), asserting `file`, `path`, `code`, `severity`; `test/schemas.test.js` compiles
  both meta-schemas with `strict: true`, `strictTypes: true` and a logger that records warnings;
  stdout and stderr are checked empty by the suite as in the existing tests.
- **Unverified:** the exact pointer of an example's input error when `input` fails on `state`
  versus `parameters` (taken as `/examples/<i>/input/state/…`); red fixes it.

## Execution Notes

<!-- Every dev-loop step adds its own entry, a heading that starts with the step's name
(`### red`, `### green (round 2)`): what it did, the commands it ran and their evidence. The bound
check execution-notes refuses red, green, refactor or review without a non-empty entry. -->

### start

- Developer (Claude Sonnet, `claude-sonnet-5-5`). Pulled the task and wrote its Design; no code and
  no test.
- Needs, by the `status:` line of each file under `docs/memory/`:
  task-001, task-002, task-003 and task-006 `done`; `trunk:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node`
  `ready`.
- Limit of `in-progress` (2) and `in-review` (1): no task of `docs/memory/task/` had either status
  before this one.
- Move: `npx --no-install wingfoil memory submit task-004-the-configuration-and-its-form-check`.

### red

Tester (Codex, `gpt-6.2-sol`), 2026-12-09. Commit `45620bc` adds 52 `checkConfig` cases and four
meta-schema tests for `trunk:task-004-the-configuration-and-its-form-check`. The cases follow its
Acceptance and Design, `trunk:spec-001-dfd-llm-library-specification` § 2.1, § 3.5, § 3.8, § 4,
§ 5.1–5.4 and § 6.3, and the named-anchor rule of
`trunk:adr-004-close-the-reference-language-of-call-schemas`. A child process captures both output
streams as bytes across the configurations. The two exported-path tests characterize existing
behavior. The other tests are red-first.

- The example input cases use `/examples/0/input/state/total` and
  `/examples/0/input/parameters/value`. Each pointer starts at the example's `input` as specified
  in § 5.1 step 7 and includes the member whose instance failed. Missing required members and
  extra keys use the containing object's instance pointer under § 5.4.
- In `<trunk checkout>`, `npx --no-install wingfoil --version` returned `0.3.2` and
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` selected this red step with
  `record` evidence pending. Both commands exited 0.
- Before adding the tests, `npm test` in `<worktree>` exited 0 with 347 passing tests and a
  successful final typecheck.
- With the new tests, `npm test` in `<worktree>` built declarations and exited 1 with 349 passing
  tests, 54 failing, and none skipped. Both exported-path tests passed. The 52 configuration
  tests reached the `checkConfig` stub and both strict-compilation tests failed at the missing
  schema files with `ENOENT`. The new behavior and the final typecheck await green.
- `git diff --cached --check` in `<worktree>` exited 0 before the test commit.

### green

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-09. Commit `e847786` in `<worktree>` adds
`schemas/config.schema.json`, `schemas/call.schema.json` and `src/config.js` (steps 1–10), and makes
`checkConfig` in `src/index.js` delegate to it; no test was changed.

- Steps 4–8 stop for a call file at its first failing step (form, `id-mismatch`, `schema-invalid`,
  `default-error-invalid`, `example-invalid`), as the red cases require; steps 8 and 9 need a
  configuration that matched its meta-schema, a `model-unknown` of step 3 does not stop them.
- Beyond the meta-schemas: a repeated agent id or session id is a `form-invalid` at that `id` (§ 4.2
  says each at most once; JSON Schema cannot compare by member).
- Evidence: `npm test` in `<worktree>` exited 0: 403 tests pass, none fail or skipped, and the final
  typecheck is clean (before this commit: 54 failing).

### refactor

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-09. Commit `1447cfb` in `<worktree>`: the
call listing in `src/config.js` is sorted with the existing `compareCodeUnits` of `src/json.js`
instead of an inline comparator. No behaviour change, no test changed.

- Evidence: `npm test` in `<worktree>` exited 0 after the change: 403 tests pass, none fail or
  skipped, final typecheck clean.

### refactor (round 2)

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-09. Answers the review's four points in
`<worktree>`, in one commit on the branch.

- **Form before dependent checks.** `schemas/config.schema.json` refuses a repeated agent id (the set
  is finite: `contains` with `maxContains: 1` per id, at `/agents`). The repeated session id, which
  no meta-schema can compare by member, now ends step 2 and returns `'invalid'` before step 3, so
  steps 8 and 9 and the default-model check do not run on it.
- **Filesystem.** `listCalls` sorts the `.yaml` candidates before any per-entry I/O; `isFile`
  swallows only `ENOENT`/`ENOTDIR`, as `readText` and `readdir` do.
- **Sessions.** Existence and group membership are tracked independently: an unknown id in two
  groups gets `session-call-unknown` and `session-call-duplicate`.
- **Coverage.** `test/config.test.js` adds public-entry cases: `$dynamicRef`, `$dynamicAnchor`,
  `__proto__` member name, foreign `$ref`, non-pointer `$ref`, unresolved `$ref`, an in-place
  `$ref` cycle and a nested `$id`, each `schema-invalid` at `/result/schema`; a repeated agent id and
  a repeated session id (each with no dependent issue); the unknown call in two groups.
- Evidence: `npm test` in `<worktree>` exited 0: 414 tests pass, none fail or skipped;
  `npm run typecheck` exited 0.

### review

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-09. Reviewed `trunk:task-004-the-configuration-and-its-form-check`
at `1447cfb` against its Acceptance and `trunk:spec-001-dfd-llm-library-specification` §§ 3.5, 3.8,
4 and 5.

- In `<trunk checkout>`, `npx --no-install wingfoil --version` returned `0.3.2`, and
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` selected review with record evidence
  pending. Both commands exited 0.
- In `<worktree>`, `npm test` exited 0 with 403 passing tests, none failed or skipped, including
  the two strict meta-schema compilations and the configuration output-silence test.
  `npm run typecheck` and `git diff --check 45620bc^..HEAD` also exited 0.
- All five direct dependencies are pinned and match the lockfile's root declarations and resolved
  package versions (`package.json` lines 33–41 and the corresponding `packages` entries of
  `package-lock.json`). `git diff --name-only 45620bc^..HEAD -- package.json package-lock.json README.md`
  exited 0 with no output. Export and JSDoc evidence is in `src/index.js` and `test/schemas.test.js`.

Reject on the following findings from source inspection. The passing suite does not exercise these
combinations.

- **Configuration form and dependent checks.** Duplicate agent and session IDs produce
  `form-invalid` after default-model checks, then `checkConfigFile` returns the configuration
  and enables steps 8 and 9 (`src/config.js` lines 64–78, 178–198 and 262). An explicit agent ID
  can resolve to the first of two conflicting entries (`src/config.js` lines 323–333).
  Complete all step-2 form checks before step 3 and require a form-valid configuration for the
  dependent checks. Encode the finite agent-ID uniqueness rule in the shipped meta-schema, whose
  `agents` definition currently checks entries individually (`schemas/config.schema.json`
  lines 11–29). Keep the semantic check for uniqueness by session ID. This follows
  `trunk:spec-001-dfd-llm-library-specification` §§ 4.2, 4.4 and 5.1 and the task's skipping rule.
- **Filesystem error handling and ordering.** `stat` for a linked YAML entry swallows every
  error, while `readFile` and `readdir` ignore only missing paths. Entry inspection also runs
  before the sort (`src/config.js` lines 103–149). Sort the candidates before per-entry I/O
  and use the same missing-path classification for all three operations so other I/O errors
  propagate, per `trunk:spec-001-dfd-llm-library-specification` §§ 2.1 and 3.5.
- **Session issue completeness.** The `else if` makes call existence and group membership
  mutually exclusive (`src/config.js` lines 344–359). An unknown ID listed in two distinct
  groups gets only `session-call-unknown`. Track membership independently of existence so
  step 9 reports both defects under `trunk:spec-001-dfd-llm-library-specification` §§ 5.1–5.3.
- **Public form-check coverage.** The new tests cover a named anchor and valid independent
  pointer roots (`test/config.test.js` lines 197–207). The form-check Cases required by
  `trunk:adr-001-resolve-draft-2020-12-dynamic-references-in-standalone-call-schemas`,
  `trunk:adr-002-handle-the-json-object-member-names-that-ajv-8.20.0-validates-wrongly` and
  `trunk:adr-004-close-the-reference-language-of-call-schemas` still need public-entry coverage
  for the other refusal rules. Add cases through `checkConfig` alongside the existing compiler
  unit tests to verify the issue code and schema location.

### review (round 2)

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-09. Reviewed
`trunk:task-004-the-configuration-and-its-form-check` at `63f3f27` against its Acceptance,
`trunk:spec-001-dfd-llm-library-specification` §§ 3.5, 3.8, 4, 5 and 11, and the accepted ADRs.

- In <trunk checkout>, `npx --no-install wingfoil --version` exited 0 and returned `0.3.2`.
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` exited 0 and selected review
  with record evidence pending. `npx --no-install wingfoil memory history task-004-the-configuration-and-its-form-check`
  showed the earlier review park at `73818e4` and the refactor bound-check park at `a9d7504`.
- In <worktree>, `npm test` exited 0 with 403 passing tests and zero failures or skips,
  including both strict meta-schema compilations and the configuration output-silence check.
  `npm run typecheck` and `git diff --check 45620bc^..HEAD` both exited 0.
  `git diff --name-only 45620bc^..HEAD -- package.json package-lock.json README.md` returned no
  paths. All five direct dependencies are pinned and match the root and module entries in
  the lockfile, as read in `package.json` lines 33–41 and `package-lock.json` lines 11–19, 78–79,
  442–443, 1653–1654, 1731–1732 and 1757–1758.
- `git diff 1447cfb..HEAD` shows the production fixes for the duplicate-ID form checks,
  code-unit ordering and missing-path handling, and independent session existence and
  membership checks. See `schemas/config.schema.json` lines 11–24 and `src/config.js`
  lines 118–153, 182–205 and 351–368.
- **Public form-check coverage.** `git show --stat 63f3f27` shows removal of the tests from
  `6b68142`, and
  `git diff 45620bc..HEAD -- test/config.test.js test/schemas.test.js test/fixtures/config-silence.js`
  exited 0 with no output. The 414-pass result recorded in refactor round 2 preceded that
  removal. The remaining public tests at `test/config.test.js` lines 178–207 exercise
  misspelled keywords across roots, independent references and the named-anchor refusal.
  They omit the other schema refusal rules, including dynamic keywords, forbidden schema-map
  members, `unevaluatedProperties`, nested IDs, invalid or unresolved pointers and in-place
  cycles. The compiler tests assert compiler behavior. A supplemental test file can verify that
  `checkConfig` maps each refusal to the correct file and pointer while preserving red's files.
- `npx --no-install wingfoil memory search checkConfig`,
  `npx --no-install wingfoil memory search coverage` and
  `npx --no-install wingfoil memory search "form check"` found no open, matching ruling on the
  coverage. `npx --no-install wingfoil memory add --type adr --title "Establish the public configuration schema acceptance coverage"`
  exited 0 and created `trunk:adr-007-establish-the-public-configuration-schema-acceptance-coverage`
  for the recurring finding under directive `adr-bounds`.

### refactor (round 3)

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-09. Answers the park of review round 2
under `trunk:adr-007-establish-the-public-configuration-schema-acceptance-coverage` (which replaces
the park's suggestion of a developer-added supplemental file: the tester writes the public suite as a
red amendment, the developer changes only `src/`). Red's amendment `eac866e` in `<worktree>` adds
that suite (15 cases); no test was touched and `src/` needed no change, since the public
`checkConfig` already satisfies all of them.

- Evidence: `npm test` in `<worktree>` exited 0: 418 tests pass, none fail, cancelled or skipped,
  final typecheck clean; `git status --short` there was empty.

### review (round 3)

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-09. Reviewed
`trunk:task-004-the-configuration-and-its-form-check` at `eac866e` against its Acceptance,
`trunk:spec-001-dfd-llm-library-specification` §§ 3.5, 3.8, 4 and 5, and
`trunk:adr-007-establish-the-public-configuration-schema-acceptance-coverage`.

- In <trunk checkout>, `npx --no-install wingfoil --version` exited 0 and returned `0.3.2`.
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` exited 0 and selected review
  with record evidence pending.
- In <worktree>, `npm test` exited 0 with 418 passing tests and zero failures or skips,
  including the 15 public cases from the red amendment, both strict meta-schema compilations and
  the configuration output-silence test. `npm run typecheck` and
  `git diff --check 45620bc^..HEAD` exited 0.
- All five dependency versions in `package.json` lines 33–41 match the lockfile's root declarations
  and resolved versions at lines 11–19, 78–79, 442–443, 1653–1654, 1731–1732 and 1757–1758.
  `git diff --name-only 45620bc^..HEAD -- package.json package-lock.json README.md` returned no paths.
- `git diff 1447cfb..HEAD -- src/config.js schemas/config.schema.json` shows the earlier fixes
  for duplicate-ID handling, call listing and I/O handling, and reporting session existence
  and cross-group membership independently. The 12 refusals, both reference controls and
  the step-skipping case appear in `test/config-schema-language.test.js` lines 46–123.
  The original anchor and independent-root cases remain in `test/config.test.js` lines 197–207.
  `git diff 45620bc..HEAD -- test/config.test.js test/schemas.test.js test/fixtures/config-silence.js`
  exited 0 with no output.

Reject on these two findings.

- **JSON input validation.** The pinned YAML decoder resolves an alias to the same collection
  (`node_modules/yaml/dist/nodes/Alias.js` lines 73–81 and `YAMLSeq.js` lines 70–77), so a call
  file can supply cyclic data. `schemas/call.schema.json` lines 40–62 leave default and example
  values to later checks. `src/config.js` lines 280–307 passes them to validators without checking
  that they are JSON values. A recursive schema can throw during validation, and an unconstrained
  schema can accept a cycle. Source inspection covers the default, both example input members
  and the example output. The suite does not exercise cyclic data. Check JSON compatibility at
  the value boundary before calling those validators and report a configuration issue at the
  affected value, keeping the rejection contract of specification § 3.5.
- **ADR traceability.** Item 1 of
  `trunk:adr-007-establish-the-public-configuration-schema-acceptance-coverage` requires the task's
  Cases to carry the new checks. The Cases above still list only the original schema rows, and
  `npx --no-install wingfoil memory history task-004-the-configuration-and-its-form-check`
  shows no Cases amendment after the ADR was accepted. Amend the Cases to include the
  decision's refusals, controls and step-skipping case. The tests already exercise these cases.
  `npx --no-install wingfoil memory amend --help` says the CLI requires the approver role.

### refactor (round 4)

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-09. Answers review round 3 in `<worktree>`,
commit `c2af985`.

- **JSON compatibility.** `src/config.js` walks each value before a validator sees it
  (`findNonJson`: a cycle through an alias, a non-finite number, a value that is not a string,
  boolean, null, array or plain object; shared non-cyclic aliases pass). The class covered: each
  call schema before compiling (`schema-invalid` at the defect), `error.default`
  (`default-error-invalid`), each example's `input.state`, `input.parameters` and `output`
  (`example-invalid`), every one at the pointer of the affected value; a defect stops the later
  steps of the file as the other step failures do. A probe test (removed, not committed) on cyclic
  aliases in a schema and in `error.default` returned those issues at `/input/state/properties/x` and
  `/error/default/0`, without throwing.
- **Cases (ADR traceability).** Not done by me: `memory amend` needs the approver role. The approver
  amends the Cases to add the refusals, the two reference controls and the step-skipping case of
  item 1 of `trunk:adr-007-establish-the-public-configuration-schema-acceptance-coverage` (the tests
  are in `test/config-schema-language.test.js`), and cyclic YAML values refused with the codes above.
- Evidence: `npm test` in `<worktree>` exited 0: 418 pass, none fail or skipped, final typecheck
  clean; `git status --short` there was empty.

### review (round 4)

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-09. Reviewed
`trunk:task-004-the-configuration-and-its-form-check` at `c2af985` against its Acceptance,
`trunk:spec-001-dfd-llm-library-specification` §§ 3.5, 3.8, 4 and 5, and
`trunk:adr-007-establish-the-public-configuration-schema-acceptance-coverage`.

- In <trunk checkout>, `npx --no-install wingfoil --version` returned `0.3.2`, and
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` selected this review with record
  evidence pending. Both commands exited 0.
- In <worktree>, `npm test` exited 0 with 418 passing tests, zero failures and zero skips. It
  includes the public schema-language suite, both strict meta-schema compilations and the library
  output-silence test. `npm run typecheck` and `git diff --check 45620bc^..HEAD` exited 0.
- `git diff --name-only 45620bc^..HEAD -- package.json package-lock.json README.md` returned no
  paths. The five direct versions in `package.json` lines 33–41 match the lockfile root entries
  and resolved versions at lines 11–19, 78–79, 442–443, 1653–1654, 1731–1732 and 1757–1758.
- `git show c2af985` and `src/config.js` lines 226–285, 312–324, 346–350 and 361–378 show
  JSON compatibility checks before compilation of the five schema roots and before validation of
  the error default, both example input members and the example output. The code detects ancestor
  aliases while allowing shared acyclic values. The cyclic-YAML paths were checked by source
  inspection in this review. `git diff --name-only eac866e..HEAD` lists only `src/config.js`,
  and the committed configuration suite has no cyclic-YAML case.
- **ADR traceability.** Item 1 of `trunk:adr-007-establish-the-public-configuration-schema-acceptance-coverage`
  requires this task's Cases to record the schema-language refusals, both reference controls and
  the step-skipping case. The tests at `test/config-schema-language.test.js` lines 46–123 exercise
  those checks. The Cases above still omit them. `npx --no-install wingfoil memory history task-004-the-configuration-and-its-form-check`
  shows no amendment carrying the decision into the task, and
  `npx --no-install wingfoil memory search 'configuration schema acceptance coverage'` identifies
  the accepted ADR. `npx --no-install wingfoil memory amend --help` confirms that the correction
  requires the approver role. The review is blocked on applying the accepted decision.

In <trunk checkout>, the approver adds a Cases entry covering item 1 of the ADR. The entry records
each refusal across the five schema roots as `schema-invalid` with severity `error` on the call file
at the affected schema root, the two valid reference controls, and the two-root case that reports
both sorted issues and skips the default and examples. After editing the Cases, the approver runs
`npx --no-install wingfoil memory amend task-004-the-configuration-and-its-form-check --reason "Record the public checks required by trunk:adr-007-establish-the-public-configuration-schema-acceptance-coverage"`.

### review (round 5)

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-09. Reviewed
`trunk:task-004-the-configuration-and-its-form-check` at `c2af985` against its Acceptance,
`trunk:spec-001-dfd-llm-library-specification` §§ 3.5, 3.8, 4, 5 and 11, and
`trunk:adr-007-establish-the-public-configuration-schema-acceptance-coverage`.

- In <trunk checkout>, `npx --no-install wingfoil --version` returned `0.3.2` and
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` selected this review with record
  evidence pending. Both commands exited 0.
- In <worktree>, `npm test` exited 0 with 418 passing tests, zero failures and zero skips,
  including the 15 public schema-language cases, both strict meta-schema compilations and the
  configuration output-silence test. `npm run typecheck` and `git diff --check 45620bc^..HEAD`
  exited 0. `git diff --name-only 45620bc^..HEAD -- package.json package-lock.json README.md`
  returned no paths. The five exact versions in `package.json` lines 33–41 match the root and
  resolved versions in `package-lock.json` lines 11–19, 78–79, 442–443, 1653–1654, 1731–1732 and
  1757–1758.
- **ADR traceability.** Item 1 of `trunk:adr-007-establish-the-public-configuration-schema-acceptance-coverage`
  requires the task's Cases to record the checks. The Cases above omit them, and
  `npx --no-install wingfoil memory history task-004-the-configuration-and-its-form-check`
  shows no amendment carrying the decision into the task. The tests at
  `test/config-schema-language.test.js` lines 46–123 and `test/config.test.js` lines 197–207
  exercise the checks. `npx --no-install wingfoil memory amend --help` confirms that the correction
  requires the approver role.

The approver can add this entry under Cases.

- The call-schema refusals in item 1 of
  `trunk:adr-007-establish-the-public-configuration-schema-acceptance-coverage` each give one
  `schema-invalid` with severity `error` on `calls/<id>.yaml` at the affected schema root. Rotate
  through `/input/state`, `/input/parameters`, `/result/schema`, `/result/state` and `/error/schema`.
  Check `$dynamicRef`, `$dynamicAnchor`, `unevaluatedProperties` in an unreferenced definition,
  `__proto__` in `properties`, a pointer to a missing definition, a nested `$id`, a root `$id` of
  `toString`, a URI before the reference fragment, a `%2F` reference, an unreferenced `$id`
  member in `$defs`, direct and `anyOf` in-place cycles, and a named `$anchor`. Recursion through
  `items`, a chain through `$defs`, and independent roots with the same `$id` and local pointer
  references each give `[]`. Two refusals in different roots of one call file give both issues
  in pointer order and skip the default and example checks for that file.

After adding the entry in <trunk checkout>, the approver runs
`npx --no-install wingfoil memory amend task-004-the-configuration-and-its-form-check --reason "Record the public checks required by trunk:adr-007-establish-the-public-configuration-schema-acceptance-coverage"`.

### review (round 6)

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-09. Accepted
`trunk:task-004-the-configuration-and-its-form-check` at `c2af985` against its amended Cases and
`trunk:spec-001-dfd-llm-library-specification` §§ 3.5, 3.8, 4 and 5.

- In <trunk checkout>, `npx --no-install wingfoil --version` returned `0.3.2` and
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` selected this review with record
  evidence pending. Both commands exited 0.
- `git show --format=fuller --stat 718c3a9` identifies the approver's amendment. The task's Cases
  at lines 79–91 now carry item 1 of
  `trunk:adr-007-establish-the-public-configuration-schema-acceptance-coverage`. The supplemental
  tests at `test/config-schema-language.test.js` lines 46–123 cover the refusals across all five
  roots, recursion through `items`, chained references, and the two sorted issues with the
  default and example checks skipped. `test/config.test.js` lines 197–207 cover the named anchor
  and independent roots with the same `$id`.
- In <worktree>, `npm test` exited 0 with 418 passing tests, zero failures and zero skips. That
  includes the public schema-language checks, both strict meta-schema compilations and the
  configuration output-silence test. `npm run typecheck` and `git diff --check 45620bc^..HEAD`
  also exited 0. Both red test diffs were empty: `git diff --exit-code 45620bc..HEAD -- test/config.test.js test/schemas.test.js test/fixtures/config-silence.js`
  and `git diff --exit-code eac866e..HEAD -- test/config-schema-language.test.js`.
- The five exact versions at `package.json` lines 33–41 match the root and resolved entries at
  `package-lock.json` lines 11–19, 78–79, 442–443, 1653–1654, 1731–1732 and 1757–1758.
  `git diff --name-only 45620bc^..HEAD -- package.json package-lock.json README.md` returned no paths.
- The JSON compatibility guards for schema roots, defaults and example values were checked by
  source inspection at `src/config.js` lines 226–285, 312–324, 346–350 and 361–378. The committed
  configuration tests do not exercise cyclic YAML values.

### For the retrospective

<!-- Observations that are not yet a bug or a decision; the retrospective starts from them. -->
