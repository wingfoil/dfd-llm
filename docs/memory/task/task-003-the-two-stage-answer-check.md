---
type: task
format: 1
id: task-003-the-two-stage-answer-check
title: "The two-stage answer check"
release: "0.1.0"
needs: [task-001-initialise-the-javascript-project, task-002-canonical-json-and-the-validator-factories, dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node]
tags: []
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
status: backlog
---

## Context

The check of an agent's final text: first the fixed envelope, then each component against its own
schema. The form check uses it on the examples (`trunk:task-004-the-configuration-and-its-form-check`)
and a call uses it on the answer (`trunk:task-009-one-call-input-override-run-and-outcome`).

- **Implements:** `trunk:spec-001-dfd-llm-library-specification` § 6.3, the `json-invalid` code of
  § 5.3 (§ 14, S4), the validator options of § 5.4 for the envelope and the components; module
  design § 13 (`src/answer.js`, guidance). Requirement R-04 (the answer half).
- **Stories:** US-1-02 (outcome), US-1-03 (default error) (`docs/bootstrap/stories.md`).
- **Comes from:** `trunk:rel-0.1.0`, written by `scope` › `write-tasks` of
  `trunk:sw-life-cycle-1-plan`.
- **Needs:** `trunk:task-001-initialise-the-javascript-project`,
  `trunk:task-002-canonical-json-and-the-validator-factories`. It also needs the
  `governance-evolution` that follows task-001 (`docs/inception.md` § 5): its decision-log does not
  exist yet, so its id cannot be in `needs` when this task is written; it is added with
  `memory amend` once that decision-log exists, and the task is not started before that change is
  applied.

## Acceptance

- Stage 1: the final text trimmed; an opening fence line (` ``` ` with an optional language tag) and
  a closing fence removed when both are there; the rest parsed as JSON and validated against the
  envelope schema of spec § 6.3, compiled with `strict: true`, `strictTypes: true`.
- Stage 2: for the branch `ok` selects, `result` against `result.schema` and `state` against
  `result.state` (`input.state` when absent) when `ok` is `true`; `error` against `error.schema`
  when `ok` is `false`; each compiled as a root of its own in a validator of its own; every failing
  component gives all its issues.
- The result says: valid `ok` (with `result` and `state`), valid error answer (with `error`), or
  `response-invalid` with its issues, each `file` `""`, `severity` `error`, sorted as § 5.2.
- `npm test` → exit 0, type checks included.
- **Documentation:** JSDoc on every exported function; no README change.

### Cases

- `{"ok":true,"result":{"total":3},"state":{"total":3}}` matching both schemas → valid `ok`;
- the same wrapped in ` ```json ` … ` ``` ` with surrounding white space → valid `ok`;
- `{"ok":false,"error":{"message":"x"}}` matching `error.schema` → valid error answer (`call-error`);
- `not json` → `response-invalid`, one issue `json-invalid` at path `""`;
- `{"ok":true,"result":{}}` (no `state`) → `response-invalid`, envelope issues `form-invalid`, no
  component checked;
- `{"ok":true,"result":{},"state":{},"extra":1}` → `response-invalid`, envelope issues;
- `{"ok":"yes","error":{}}` → `response-invalid`, envelope issues;
- `ok: true` with `result.total` a string → issue `form-invalid` at `/result/total`;
- `ok: true` with both `result` and `state` failing → issues of both, sorted;
- `ok: false` with `error` failing `error.schema` → issues at `/error/…`;
- `result.state` absent in the call → `state` checked against `input.state`;
- a fence only at the start, not at the end → not stripped, so `json-invalid`.

## Design

<!-- Filled at the start of the work. -->

## Execution Notes

<!-- Every dev-loop step adds its own entry, a heading that starts with the step's name
(`### red`, `### green (round 2)`): what it did, the commands it ran and their evidence. The bound
check execution-notes refuses red, green, refactor or review without a non-empty entry. -->

### For the retrospective

<!-- Observations that are not yet a bug or a decision; the retrospective starts from them. -->
