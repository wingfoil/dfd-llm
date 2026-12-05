---
type: task
format: 1
id: task-005-the-prompt
title: "The prompt"
release: "0.1.0"
needs: [task-001-initialise-the-javascript-project, task-002-canonical-json-and-the-validator-factories, dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node]
tags: []
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
status: backlog
---

## Context

The prompt `P`: a pure function of the call file and the input, the same byte for byte. The retry
`R` and `P + R` are 0.3.0 (spec § 6.4) and not in this task.

- **Implements:** `trunk:spec-001-dfd-llm-library-specification` § 6.1; module design § 13
  (`src/prompt.js`, guidance). Requirement R-04 (the prompt half).
- **Story:** US-1-05 (prompt bytes) (`docs/bootstrap/stories.md`).
- **Comes from:** `trunk:rel-0.1.0`, written by `scope` › `write-tasks` of
  `trunk:sw-life-cycle-1-plan`.
- **Needs:** `trunk:task-001-initialise-the-javascript-project`,
  `trunk:task-002-canonical-json-and-the-validator-factories` (canonical JSON). It also needs the
  `governance-evolution` that follows task-001 (`docs/inception.md` § 5): its decision-log does not
  exist yet, so its id cannot be in `needs` when this task is written; it is added with
  `memory amend` once that decision-log exists, and the task is not started before that change is
  applied.

## Acceptance

- The sections of spec § 6.1 joined by one empty line, no trailing newline: the call's `prompt`
  with trailing white space removed; `## Examples` with `### Example <n>`, `Input:`, `Output:` when
  the call has examples; `## Input` with the canonical JSON of `{ "parameters": …, "state": … }`;
  the Output section in its four parts, with the constant texts of § 6.1 exactly.
- The envelope schema printed is the one of § 6.3; `result.state` falls back to `input.state`.
- A unit test pins the prompt of a fixture call byte for byte, with and without examples (spec § 11).
- The override does not change the prompt (asserted where the call is assembled,
  `trunk:task-009-one-call-input-override-run-and-outcome`).
- `npm test` → exit 0, type checks included.
- **Documentation:** JSDoc on every exported function; the constant texts carry a comment naming
  spec § 6.1 as their source.

### Cases

- a call without examples → three sections (prompt, `## Input`, Output), no `## Examples`;
- a call with two examples → `### Example 1` and `### Example 2` in file order;
- a `prompt` ending in spaces and newlines → trailing white space removed;
- a call file read with `\r\n` → no `\r` in the prompt;
- input keys given in any order → the same bytes (canonical JSON, keys sorted at every depth);
- `result.state` absent → the third schema printed is `input.state`;
- non-ASCII text in the prompt and the input → kept as UTF-8, same bytes on every run.

## Design

<!-- Filled at the start of the work. -->

## Execution Notes

<!-- Every dev-loop step adds its own entry, a heading that starts with the step's name
(`### red`, `### green (round 2)`): what it did, the commands it ran and their evidence. The bound
check execution-notes refuses red, green, refactor or review without a non-empty entry. -->

### For the retrospective

<!-- Observations that are not yet a bug or a decision; the retrospective starts from them. -->
