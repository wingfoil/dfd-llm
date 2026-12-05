---
type: task
format: 1
id: task-011-the-type-test-and-the-readme
title: "The type test and the README"
release: "0.1.0"
needs: [task-001-initialise-the-javascript-project, task-010-the-client-its-errors-and-the-exports, dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node]
tags: []
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
status: backlog
---

## Context

The last task of 0.1.0: the type test that uses the public API through the generated declarations,
and the README the release's Acceptance asks for.

- **Implements:** `trunk:spec-001-dfd-llm-library-specification` § 2.2 (the type test), § 12 (0.1.0:
  the README); requirement R-08.
- **Stories:** US-1-09 (types) (`docs/bootstrap/stories.md`); the README covers US-1-01, US-1-07,
  US-1-08.
- **Comes from:** `trunk:rel-0.1.0` (Acceptance: "a README shows a configuration directory, one call,
  the override and `client.agents()`, and says that the configured version is the verified one, not a
  condition of availability"), written by `scope` › `write-tasks` of `trunk:sw-life-cycle-1-plan`.
- **Needs:** `trunk:task-001-initialise-the-javascript-project`,
  `trunk:task-010-the-client-its-errors-and-the-exports`. It also needs the `governance-evolution`
  that follows task-001 (`docs/inception.md` § 5): its decision-log does not exist yet, so its id
  cannot be in `needs` when this task is written; it is added with `memory amend` once that
  decision-log exists, and the task is not started before that change is applied.

## Acceptance

- A TypeScript file under `test/` imports `dfd-llm` through the declarations generated in the same
  `npm test` run and uses: `createClient`, `client.call` with and without the override,
  `client.agents()`, `client.warnings`, narrowing an outcome on `ok`, `ConfigError` and
  `UnknownCallError`; `result`, `state` and `error` typed as JSON values the application narrows.
- `npm test` compiles it with `tsc --noEmit` and fails on a type error; → exit 0.
- **Documentation:** `README.md` shows a configuration directory (`dfd-llm.yaml` and one
  `calls/<id>.yaml`), one call with its outcome, the override, `client.agents()`, and says that the
  configured `version` is the version the flags and recordings are verified on, not a condition of
  availability (a different detected version is a warning and the call runs). It says the library
  is source-available under the Elastic License 2.0, never "open source", and states what 0.1.0
  does not do yet (no record, no sessions, no retry, no Codex, no CLI).
- The README's examples match the specification: the configuration validates with `checkConfig`
  (a test or the Execution Notes show the command and its result).

### Cases

- `outcome.result` used without narrowing on `outcome.ok` → a type error (asserted with
  `// @ts-expect-error`);
- an override `{ agent: 1 }` → a type error (`// @ts-expect-error`);
- `client.agents()` → `Promise<AgentInfo[]>` with `detectedVersion: string | null`;
- `ConfigError#issues` → `Issue[]`; `UnknownCallError#callId` → `string`;
- the README's configuration copied into a temporary directory → `checkConfig` returns no `error`
  issue.

## Design

<!-- Filled at the start of the work. -->

## Execution Notes

<!-- Every dev-loop step adds its own entry, a heading that starts with the step's name
(`### red`, `### green (round 2)`): what it did, the commands it ran and their evidence. The bound
check execution-notes refuses red, green, refactor or review without a non-empty entry. -->

### For the retrospective

<!-- Observations that are not yet a bug or a decision; the retrospective starts from them. -->
