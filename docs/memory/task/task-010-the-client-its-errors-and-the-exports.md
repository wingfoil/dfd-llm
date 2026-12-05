---
type: task
format: 1
id: task-010-the-client-its-errors-and-the-exports
title: "The client, its errors and the exports"
release: "0.1.0"
needs: [task-001-initialise-the-javascript-project, task-004-the-configuration-and-its-form-check, task-008-agent-availability-resolution-and-the-version-warning, task-009-one-call-input-override-run-and-outcome, dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node]
tags: []
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
status: backlog
---

## Context

The public surface of 0.1.0: `createClient`, `client.call`, `client.agents()`, `client.warnings`, the
two error classes and the exact set of named exports, with the silence test.

- **Implements:** `trunk:spec-001-dfd-llm-library-specification` § 3.1 (without `recordFile`, which
  is 0.2.0), § 3.2 (`UnknownCallError`), § 3.3, § 3.7, § 3.8 (the 0.1.0 set, without
  `refreshModels`), § 2.1 (silence); module design § 13 (`src/client.js`, `src/errors.js`,
  `src/index.js`, guidance). Requirements R-02, R-07, R-09.
- **Stories:** US-1-02 (outcome), US-1-08 (agents' list), US-1-10 (silence)
  (`docs/bootstrap/stories.md`).
- **Comes from:** `trunk:rel-0.1.0`, written by `scope` › `write-tasks` of
  `trunk:sw-life-cycle-1-plan`.
- **Needs:** `trunk:task-001-initialise-the-javascript-project`,
  `trunk:task-004-the-configuration-and-its-form-check`,
  `trunk:task-008-agent-availability-resolution-and-the-version-warning`,
  `trunk:task-009-one-call-input-override-run-and-outcome`. It also needs the
  `governance-evolution` that follows task-001 (`docs/inception.md` § 5): its decision-log does not
  exist yet, so its id cannot be in `needs` when this task is written; it is added with
  `memory amend` once that decision-log exists, and the task is not started before that change is
  applied.

## Acceptance

- `createClient(configDir, options?)` checks with `checkConfig` (step 11 included, through
  `options.transport`); any `error` issue rejects with `ConfigError` whose `issues` holds every issue,
  warnings included; warnings alone are kept as `client.warnings`, sorted as § 5.2. Options:
  `clock`, `transport` (`recordFile` is 0.2.0).
- `client.call(callId, state, parameters, override?)` rejects with `UnknownCallError` (`callId` set)
  for an id that is not configured, and otherwise returns the outcome of
  `trunk:task-009-one-call-input-override-run-and-outcome`.
- `client.agents()` returns one `AgentInfo` per configured agent in `dfd-llm.yaml` order
  (`id`, `available`, `detectedVersion`, `models` in file order, `defaultModel`); probes only agents
  whose availability the client does not know yet (the probe of `createClient` counts); runs no
  listing process; Codex `available: false`, `detectedVersion: null`, no probe; never rejects for a
  missing or failing agent.
- `ConfigError` and `UnknownCallError` subclass `Error`; no other error class exported.
- A test asserts the named exports equal exactly `createClient`, `checkConfig`, `ConfigError`,
  `UnknownCallError`, `configSchemaPath`, `callSchemaPath` (spec § 3.8, § 11).
- **Silence:** a test runs `createClient` and `checkConfig` on a valid configuration and on one with
  every issue code of 0.1.0, standard output and standard error captured, and asserts both empty
  (spec § 2.1).
- `npm test` → exit 0, type checks included.
- **Documentation:** JSDoc on every export, the `Client` and `AgentInfo` types included; the README is
  `trunk:task-011-the-type-test-and-the-readme`.

### Cases

- a valid configuration with the configured version detected → client, `warnings` `[]`;
- the detected version different → client, `warnings` holds `agent-version-differs`, no throw;
- a configuration with an `error` issue and a warning → rejects `ConfigError`, `issues` holds both;
- `client.call('missing', …)` → rejects `UnknownCallError`, `callId` `missing`;
- `client.agents()` twice after `createClient` → no further probe;
- Claude Code not found → `available: false`, `detectedVersion: null`, no rejection;
- `agents: [codex, claude-code]` → Codex first in the list, unavailable, not probed;
- `createClient` on a configuration whose every issue code fires → silent, rejects `ConfigError`;
- `Object.keys(await import('dfd-llm'))` (the package's main export) → exactly the six names.

## Design

<!-- Filled at the start of the work. -->

## Execution Notes

<!-- Every dev-loop step adds its own entry, a heading that starts with the step's name
(`### red`, `### green (round 2)`): what it did, the commands it ran and their evidence. The bound
check execution-notes refuses red, green, refactor or review without a non-empty entry. -->

### For the retrospective

<!-- Observations that are not yet a bug or a decision; the retrospective starts from them. -->
