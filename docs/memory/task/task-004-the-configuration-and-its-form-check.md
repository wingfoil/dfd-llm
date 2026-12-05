---
type: task
format: 1
id: task-004-the-configuration-and-its-form-check
title: "The configuration and its form check"
release: "0.1.0"
needs: [task-001-initialise-the-javascript-project, task-002-canonical-json-and-the-validator-factories, task-003-the-two-stage-answer-check, task-006-the-default-transport, dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node]
tags: []
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
status: backlog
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

## Design

<!-- Filled at the start of the work. -->

## Execution Notes

<!-- Every dev-loop step adds its own entry, a heading that starts with the step's name
(`### red`, `### green (round 2)`): what it did, the commands it ran and their evidence. The bound
check execution-notes refuses red, green, refactor or review without a non-empty entry. -->

### For the retrospective

<!-- Observations that are not yet a bug or a decision; the retrospective starts from them. -->
