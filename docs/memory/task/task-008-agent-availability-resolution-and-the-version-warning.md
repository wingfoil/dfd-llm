---
type: task
format: 1
id: task-008-agent-availability-resolution-and-the-version-warning
title: "Agent availability, resolution and the version warning"
release: "0.1.0"
needs: [task-001-initialise-the-javascript-project, task-004-the-configuration-and-its-form-check, task-006-the-default-transport, dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node]
tags: []
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
status: in-review
---

## Context

Which agents are available, their detected version, which agent and model a call resolves to, and
step 11 of the form check (`agent-version-differs`).

- **Implements:** `trunk:spec-001-dfd-llm-library-specification` § 7.2 (available, detected version,
  the call's agent, the call's model, the static override rule), § 5.1 step 11 and its warning
  (§ 5.3), § 3.5 (`options.transport` for the probe), § 4.2 (the configured `version` not a condition
  of availability; Codex unavailable before 0.3.0), § 14 S5 and S8; module design § 13
  (`src/agents/index.js`, guidance). Requirements R-06, R-07 (availability), R-14 (the check).
- **Stories:** US-1-07 (override), US-1-08 (agents' list) (`docs/bootstrap/stories.md`).
- **Comes from:** `trunk:rel-0.1.0`, written by `scope` › `write-tasks` of
  `trunk:sw-life-cycle-1-plan`.
- **Needs:** `trunk:task-001-initialise-the-javascript-project`,
  `trunk:task-004-the-configuration-and-its-form-check` (step 11 joins `checkConfig`),
  `trunk:task-006-the-default-transport` (the probe runs through it). It also needs the
  `governance-evolution` that follows task-001 (`docs/inception.md` § 5): its decision-log does not
  exist yet, so its id cannot be in `needs` when this task is written; it is added with
  `memory amend` once that decision-log exists, and the task is not started before that change is
  applied.

## Acceptance

- The probe runs `<executable> --version` through the transport with the profile rules of § 7.1
  (arguments only, empty standard input, a new empty temporary directory), timeout 10 seconds.
  Available when the executable is found and the probe exits 0; the version is not compared for
  availability.
- Detected version: the first `\d+\.\d+\.\d+` of the probe's standard output, `null` when none
  (`test/fixtures/claude-code/version.json`: `2.1.334`).
- Availability is probed once per agent per holder (the client, `trunk:task-010-the-client-its-errors-and-the-exports`),
  on first need; Codex is reported unavailable with no probe in 0.1.0.
- Resolution of the call's agent and model exactly as § 7.2 lists, and the static validity rule of
  `override.model`; no fallback from a named agent, or from the agent of a named model.
- `checkConfig` step 11: for Claude Code found and exiting 0, a detected version different from the
  configured one gives the warning `agent-version-differs` on `dfd-llm.yaml` at
  `/agents/<i>/version`, the message naming both versions (`null` for none detected); not found or
  failing gives no issue; step 11 runs only when steps 1–3 passed; it spends no token.
- Tests use an injected transport returning the recordings or derived faults (said in the test).
- `npm test` → exit 0, type checks included.
- **Documentation:** JSDoc on every export; no README change.

### Cases

- probe exits 0 printing `2.1.334 (Claude Code)`, configured `2.1.334` → available, detected
  `2.1.334`, no issue;
- the same with configured `2.1.300` → available, warning `agent-version-differs`;
- probe exits 0 printing no version → available, detected `null`, warning naming `null`;
- executable not found → unavailable, reason `not-found`, no issue;
- probe exits 1, or does not finish within 10 seconds → unavailable, reason `no-version`, no issue;
- two needs of the same agent → one probe;
- Codex configured → unavailable, `detectedVersion` `null`, no probe, no step-11 issue;
- no override, no `options` → first available agent, its `default-model`;
- `options.model: opus` with no agent named, first configured agent unavailable →
  resolves to that agent, so `agent-unavailable` (no fallback);
- no model and no agent named, first agent unavailable, second available → the second;
- no agent available and none named → the first configured agent and its reason (S5);
- `override.agent` given → it; model: `override.model`, else `options.model` if one of its models,
  else its `default-model`;
- `override.model` not among the models of the agent it refers to → invalid (`model-unknown`), found
  without any probe;
- `dfd-llm.yaml` failing step 2 → step 11 not run.

## Design

- New `src/agents/index.js` (module design § 13): `createAgentRegistry({ config, transport })`
  holds one memoised probe per agent (availability probed once per holder, on first need).
  - `probe(agent)`: Codex → `{ available: false, detectedVersion: null }` with no probe; Claude Code
    → `<executable> --version` through `transport` (arguments only, empty stdin, new empty
    temporary directory, timeout 10 s); not found → `not-found`; exit ≠ 0 or timeout →
    `no-version`; else available, `detectedVersion` = first `\d+\.\d+\.\d+` of stdout or `null`.
  - `resolve({ options, override })`: pure static rules of § 7.2 (named agent wins, model from
    `override.model`, else `options.model` if among the agent's models, else `default-model`; no
    fallback); `override.model` not among the agent's models → `model-unknown` with no probe.
- `src/config.js` › `checkConfig`: step 11 added after steps 1–3 pass; warning
  `agent-version-differs` at `/agents/<i>/version` naming both versions; `options.transport`
  injects the probe; no token spent.
- Tests (Codex writes them, red step) use an injected transport returning
  `test/fixtures/claude-code/version.json` or derived faults. JSDoc on every export.

## Execution Notes

<!-- Every dev-loop step adds its own entry, a heading that starts with the step's name
(`### red`, `### green (round 2)`): what it did, the commands it ran and their evidence. The bound
check execution-notes refuses red, green, refactor or review without a non-empty entry. -->

### red

Tester (Codex, `gpt-6.2-sol`), 2026-12-09. Commit `528ada1` on
`trunk/task-008-agent-availability-resolution-and-the-version-warning` adds tests for
`trunk:task-008-agent-availability-resolution-and-the-version-warning` from its Acceptance and
`trunk:spec-001-dfd-llm-library-specification` § 3.5, § 4.2, § 5.1 step 11, § 7.1, § 7.2 and
§ 14 S5 and S8.

- `test/agent-registry.test.js` covers the version probe invocation, detected version, success
  and failure caching, the Codex gate, agent and model precedence, no fallback after naming,
  and static override-model validation. For the internal seam the tests pass a configured
  agent entry to `probe(agent)`. They assert the selected agent id, model and availability
  from `resolve`, the reason on unavailability, and `code: model-unknown` on an invalid override.
- `test/config.test.js` covers matching, differing and null versions, missing and failing
  probes, the configured array index, and gating on steps 1–3. The Codex-only and invalid
  configuration cases characterize the existing absence of a probe. Every new probe test
  injects `test/fixtures/claude-code/version.json` or a derived response. The existing
  form-check tests and their silence fixture now also inject the recording.
- In <trunk checkout>, `npx --no-install wingfoil --version` reported `0.3.2`, and
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` selected this red step with
  record evidence pending. Both commands exited 0.
- In <worktree>, baseline `npm test` exited 0 with 418 passing tests and the final typecheck.
  With the red tests, `npm test` built declarations and exited 1 with 423 passing tests, 9
  failures and 0 skipped. Eight form-check cases failed on missing probes or warnings.
  The registry suite failed to load with `ERR_MODULE_NOT_FOUND` for `src/agents/index.js`.
  Its test bodies and the final typecheck await green.
- In <worktree>, `git diff --cached --check` exited 0 before the test commit.

### green

Developer (Claude Sonnet 5.5). In <worktree>, added `src/agents/index.js`
(`createAgentRegistry`: one memoised probe per agent, `<executable> --version` through the transport
in a new run directory with 10 s timeout, Codex unavailable with no probe, § 7.2 `resolve` with no
fallback and `model-unknown` before any probe) and step 11 in `src/config.js` › `checkConfigForm`
(warning `agent-version-differs` at `/agents/<i>/version`, only when steps 1–3 gave no issue;
`checkConfig` passes `options.transport` through). `npm test` exited 0: 455 passing, 0 failing,
type checks included. Commit `feat(agents): resolve agent availability and warn on version
difference` on the task branch.

### refactor

Developer (Claude Sonnet 5.5). Reviewed `src/agents/index.js` and the step 11 change in
`src/config.js` in <worktree>: structure, JSDoc and the no-fallback rules need no change. One
cleanup: the `checkConfigForm` JSDoc still said steps 1 to 10; it now says 1 to 11 (commit
`refactor(config): state steps 1 to 11 in the form check's JSDoc`). `npm test` exited 0, type
checks included.

### For the retrospective

<!-- Observations that are not yet a bug or a decision; the retrospective starts from them. -->
