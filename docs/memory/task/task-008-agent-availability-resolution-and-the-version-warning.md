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

Developer (Claude Sonnet 5.5), after the review park. In <worktree>, commit
`refactor(agents): classify probe errors, add static validate, keep the form check's registry`:

- **Probe error classification (whole class).** `run` in `src/agents/index.js` now catches only at
  the transport invocation inside `withRunDirectory`: `ENOENT` and `ENOTDIR` give `not-found`; every
  other rejection (`EACCES` and any other launch error) and every directory-setup error reaches the
  caller unchanged.
- **Override validation order (whole class).** The registry has `validate(request)`, which applies
  the agent and model selection rules with no probe and no I/O and returns `agent-unknown`,
  `model-unknown`, or the named agent and model; `resolve` calls it first, so both paths share one
  rule.
- **Probe cache lifetime.** `src/config.js` has `inspectConfig`, which creates one registry once
  steps 1 to 3 pass, runs step 11 through it and returns `{ issues, registry }`; `checkConfigForm`
  and the public `checkConfig` still return the issues only.
- In <worktree>, `npm test` exited 0: 455 passing, 0 failing, type checks included. No test file
  was changed.

Developer (Claude Sonnet 5.5), after the second review park (executable with a NUL byte). In
<worktree>:

- **Process strings (whole class).** `schemas/config.schema.json` has `$defs/process-string`
  (non-empty, no NUL byte), used by `executable`, each `models` item and `default-model`: every
  configured string that reaches a process invocation. A NUL byte is now `form-invalid` at its
  pointer (for example `/agents/0/executable`) in steps 2 and 3, step 11 does not run, and no
  process starts. Genuine I/O errors from the probe are unchanged.
- New test file `test/config-process-strings.test.js` (executable, a model, the default model; no
  invocation). `npm test` exited 0: 458 passing, 0 failing, type checks included. No red test file
  was changed.

### review

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-09. Reviewed
`trunk:task-008-agent-availability-resolution-and-the-version-warning` at `f206ffe` against
its Acceptance and `trunk:spec-001-dfd-llm-library-specification` § 3.4, § 3.5, § 5.1 step 11,
§ 6.2 and § 7.2.

- In <trunk checkout>, `npx --no-install wingfoil --version` reported `0.3.2`, and
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` selected review with
  `record` evidence pending. Both commands exited 0.
- In <worktree>, `npm test` exited 0 with 455 passed, 0 failed and 0 skipped. The suite
  exercised missing, nonzero and timed-out probes, concurrent memoisation, Codex gating,
  model selection, no fallback after naming, and both presence and suppression of the warning.
  `npm run typecheck` and `git diff --check main...HEAD` each exited 0.
  `git diff main...HEAD -- package.json package-lock.json README.md` returned no changes.
  `rg -n '"(ajv|yaml|typescript|wingfoil|@types/node)"' package.json package-lock.json`
  and the locked package entries show matching exact direct pins.
- **Probe error classification.** With a temporary `test/task-008-review-probe.test.js`,
  `npm test` with output captured in a temporary log exited 1 with 455 passed and two
  failed. A temporary directory parent that was a regular file prevented the injected transport
  from running. An injected transport also rejected with `EACCES`. Both probes returned
  `not-found`, which § 3.4 assigns to a missing executable. The broad catch in
  `src/agents/index.js:67–78` also encloses directory preparation in `src/transport.js:435–437`.
  Handle launch errors at the transport invocation, reserve `not-found` for executable
  lookup failures, and preserve the original directory preparation error for the caller.
  The temporary test file was removed.
- **Override validation order.** `src/agents/index.js:102–105,126–153` offers only
  `resolve` for checking agent and model membership. An invalid override can return a code
  before a probe. A first valid override selecting Claude Code probes before the caller
  receives the validation result. § 6.2 step 1 and § 7.2 require the check to be static,
  before input validation. Give the caller an I/O-free check that reuses the configured agent
  selection and model membership rules used by resolution.
- **Probe cache lifetime.** `src/config.js:55–88,99–115` accepts a transport, constructs a
  registry inside step 11, then returns only issues. The registry cannot be reused by the
  holder even though § 7.2 counts the check during client creation as the holder's first probe.
  Use the same registry internally during the form check and subsequent availability and
  resolution requests. Keep the public `checkConfig` result as issues.
- `rg -n 'agent\.models|models\.includes\(|\.probe\(|createAgentRegistry|checkConfigForm|defaultTransport|mkdtemp' src`
  located the static membership checks, the form check's registry, both probe call paths and the
  run directory setup. The changed code and fixture diff introduce no dependency or secret.

### review (round 2)

Reviewer (Codex, `gpt-6.2-sol`). Reviewed
`trunk:task-008-agent-availability-resolution-and-the-version-warning` at `fd7aff2` against
its Acceptance and `trunk:spec-001-dfd-llm-library-specification` §§ 3.5, 4.2, 5.1, 6.2, 7.1 and 7.2.

- In <trunk checkout>, `npx --no-install wingfoil --version` reported `0.3.2`, and
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` selected review with
  record evidence pending. Both commands exited 0.
- In <worktree>, `npm test` exited 0 with 455 passed, 0 failed and 0 skipped.
  `npm run typecheck` and `git diff --check main...HEAD` each exited 0.
  `git diff --exit-code 528ada1..HEAD -- test` exited 0. The dependency pins in
  `package.json` lines 33–41 match the root and resolved entries in `package-lock.json` lines
  11–19, 78–79, 442–443, 1653–1654, 1731–1732 and 1757–1758.
  `git diff main...HEAD -- package.json package-lock.json README.md` returned no changes.
- With a temporary review test, `npm run test -- test/task-008-review-probe.test.js`
  exited 1 with 459 passed, 1 failed and 0 skipped. The four passing review checks
  covered executable lookup and launch error classification, an `ENOTDIR` from directory
  preparation, static override validation, and reuse of the step-11 probe. The failing
  check used an executable name containing a null byte and the default transport.
  `checkConfig` rejected with `ERR_INVALID_ARG_VALUE` before child creation. The review
  test was removed.
- **Executable validation.** The meta-schema at `schemas/config.schema.json:24` accepts
  the string and step 11 passes it to the transport at `src/agents/index.js:92–94`.
  `src/transport.js:90` is the only spawn site and the executable is the only
  process argument supplied by the configuration in this probe. § 4.2 requires a
  name on PATH or an absolute path, and § 3.5 requires issues for configuration
  defects. Validate the executable as a process filename during the form check,
  report `form-invalid` at `/agents/<i>/executable`, and cover that case before step 11.
  Keep the verified behavior for genuine I/O errors.

### review (round 3)

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-09. Accepted
`trunk:task-008-agent-availability-resolution-and-the-version-warning` at `12550b2` against its
Acceptance and `trunk:spec-001-dfd-llm-library-specification` §§ 3.5, 4.2, 5.1, 6.2, 7.1 and 7.2.

- In <trunk checkout>, `npx --no-install wingfoil --version` printed `0.3.2`, and
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` selected review with record evidence
  pending. Both commands exited 0.
- In <worktree>, `npm test` exited 0 with 458 passing, zero failures and zero skips. The configuration
  tests cover NUL bytes in the executable, model list and default model, with no version probe.
  They also cover the matching, differing and null detected versions, missing and failing probes,
  Codex gating and the step 1–3 prerequisite. The registry tests cover the probe profile,
  memoisation, agent and model precedence and the no-fallback cases. `npm run typecheck` exited 0.
- With temporary `test/task-008-review-probe.test.js`, `npm test` exited 0 with 463 passing, zero
  failures and zero skips. The five added checks verified `form-invalid` at `/agents/0/executable`
  with the default transport, suppression of an executable lookup failure, propagation of a
  launch error and of directory preparation failure, I/O-free override validation, and reuse of
  the step-11 probe for resolution. The temporary file was removed. No live agent ran.
- `git diff --check main...HEAD` and
  `git diff --exit-code main...HEAD -- package.json package-lock.json README.md` exited 0. The exact
  dependency pins in `package.json` lines 33–41 match the root and resolved entries in
  `package-lock.json` lines 11–19, 78–79, 442–443, 1653–1654, 1731–1732 and 1757–1758.
  `git diff --exit-code 528ada1..HEAD -- test/agent-registry.test.js test/config.test.js test/config-schema-language.test.js test/fixtures/config-silence.js test/fixtures/version-transport.js`
  exited 0. The new exports carry JSDoc at `src/agents/index.js` lines 68–76 and `src/config.js`
  lines 59–69. The branch diff shows no secrets.

### For the retrospective

<!-- Observations that are not yet a bug or a decision; the retrospective starts from them. -->
