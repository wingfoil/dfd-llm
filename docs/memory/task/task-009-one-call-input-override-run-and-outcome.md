---
type: task
format: 1
id: task-009-one-call-input-override-run-and-outcome
title: "One call: input, override, run and outcome"
release: "0.1.0"
needs: [task-001-initialise-the-javascript-project, task-003-the-two-stage-answer-check, task-004-the-configuration-and-its-form-check, task-005-the-prompt, task-006-the-default-transport, task-007-the-claude-code-adapter, task-008-agent-availability-resolution-and-the-version-warning, dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node]
tags: []
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
status: in-review
---

## Context

One logical call, from its input to its outcome: the override and input checks, the agent and model,
one agent run, the answer check, the outcome and its `meta`. In 0.1.0 a call makes at most one agent
run: no record (0.2.0), no session (0.2.0), no retry (0.3.0); `response-invalid` and `timeout` are
terminal (spec § 1.1, § 6.4).

- **Implements:** `trunk:spec-001-dfd-llm-library-specification` § 3.2 (the override and its
  invalid forms), § 3.4 (the outcome, `meta` without `session` and `record`, the default error
  deep-copied), § 6.2 steps 1–4 (§ 14 S3 for the input issues), § 6.3 (through
  `trunk:task-003-the-two-stage-answer-check`), § 6.4 "Counting" (`meta.attempts`, a preparation
  failure is `agent-failed` with no run); module design § 13 (`src/run.js`, guidance). Requirements
  R-02, R-04, R-06.
- **Stories:** US-1-02 (outcome), US-1-03 (default error), US-1-07 (override)
  (`docs/bootstrap/stories.md`).
- **Comes from:** `trunk:rel-0.1.0`, written by `scope` › `write-tasks` of
  `trunk:sw-life-cycle-1-plan`.
- **Needs:** `trunk:task-001-initialise-the-javascript-project`,
  `trunk:task-003-the-two-stage-answer-check`, `trunk:task-004-the-configuration-and-its-form-check`,
  `trunk:task-005-the-prompt`, `trunk:task-006-the-default-transport`,
  `trunk:task-007-the-claude-code-adapter`,
  `trunk:task-008-agent-availability-resolution-and-the-version-warning`. It also needs the
  `governance-evolution` that follows task-001 (`docs/inception.md` § 5): its decision-log does not
  exist yet, so its id cannot be in `needs` when this task is written; it is added with
  `memory amend` once that decision-log exists, and the task is not started before that change is
  applied.

## Acceptance

- Order: the override checked first, then `state` against `input.state` and `parameters` against
  `input.parameters`; any defect is `input-invalid`, all issues of both sorted as § 5.2, no transport
  call, `meta.agent` and `meta.model` `null`, `meta.attempts` 0.
- Then the agent and model resolved (§ 7.2); not available is `agent-unavailable` with `meta.reason`
  `not-found` or `no-version`, the resolved agent and model in `meta`, no agent run.
- One run: the prompt of § 6.1 on standard input, the adapter's arguments, the call's timeout
  (`options.timeout-ms`, else `defaults.timeout-ms`, else 120000), a new empty temporary directory
  removed afterwards.
- Codes: `ok` and `call-error` from a valid answer; `agent-failed` for a non-zero exit, no final
  text, an adapter error flag or a failed preparation (`meta.reason` in English); `timeout`;
  `response-invalid` with `meta.issues`. Failures carry the call's `error.default`, deep-copied.
- `meta`: `callId`, `configVersion`, `agent`, `model`, `attempts` (0 or 1 in 0.1.0), `durationMs`
  from the injected clock, `tokens` (`null` when not reported); no `session`, no `record`.
- The override does not change the prompt; a valid override runs the named agent and model, the
  invocation asserted (spec § 11).
- Tests go through the transport seam with the Claude Code recordings or derived faults (said in
  the test); every outcome code of § 3.4 has a test.
- `npm test` → exit 0, type checks included; the library prints nothing.
- **Documentation:** JSDoc on every export and on the `Outcome` and `Meta` types; no README change.

### Cases

- a valid input, the recorded success → `ok`, `result` and `state` the answer's, `attempts` 1,
  tokens from `usage`;
- the agent answers `{"ok":false,"error":{…}}` valid → `call-error`, `error` the agent's;
- the agent answers prose → `response-invalid`, `json-invalid` at `""`, the default error, one run;
- `state` failing `input.state` → `input-invalid`, issue `form-invalid` at `/state/…`, `file` `""`;
- `state` and `parameters` both failing → both sets of issues, sorted;
- override `null`, `[]`, `"x"` → `input-invalid`, `form-invalid` at `""`;
- override `{ "agent": "codex", "extra": 1 }` → `form-invalid` at `/extra` (and `agent-unknown` if
  `codex` is not configured);
- override `{ "model": 3 }` → `form-invalid` at `/model`;
- override `{ "agent": "nope" }` → `agent-unknown` at `/agent`;
- override `{ "model": "nope" }` → `model-unknown` at `/model`;
- an invalid override and an invalid `state` → the issues of both, sorted;
- override `{ "model": "opus" }` valid → the invocation has `--model opus`, same prompt bytes;
- the call names a model, the first configured agent unavailable → `agent-unavailable`, no
  transport call;
- the same call naming no model → runs on the first available agent;
- probe `not-found` / `no-version` → `agent-unavailable` with that `meta.reason`;
- the agent exits 1 → `agent-failed`; exits 0 with `result` empty → `agent-failed`;
- the transport times out → `timeout`, `attempts` 1;
- the temporary directory cannot be created → `agent-failed`, `attempts` 0;
- the default error mutated by the caller after the outcome → the next outcome's default error is
  unchanged (deep copy);
- a call resolving to Codex in 0.1.0 → `agent-unavailable`, `meta.reason` `not-found`.

## Design

<!-- Filled at the start of the work. -->

## Execution Notes

<!-- Every dev-loop step adds its own entry, a heading that starts with the step's name
(`### red`, `### green (round 2)`): what it did, the commands it ran and their evidence. The bound
check execution-notes refuses red, green, refactor or review without a non-empty entry. -->

### red

Tester (Codex, `gpt-6.2-sol`), 2026-12-09. Commit `5c3e003` adds 38 red-first cases in
`test/run.test.js` for `trunk:task-009-one-call-input-override-run-and-outcome`. The cases use
its Acceptance and `trunk:spec-001-dfd-llm-library-specification` § 3.2, § 3.4, § 6.1–6.4,
§ 7.1–7.3 and § 11.

- The tests cover all seven outcome codes, sorted validation issues, no probe on invalid input,
  agent and model selection, exact invocation and prompt bytes, timeout precedence, attempt counts,
  duration and usage, deep copies of the default error, and silence. The test transport uses the
  Claude Code version recording and the success recording with its final text wrapped in the call's
  answer envelope. Failure cases use derived responses or injected faults.
- The task's Design section was empty. The tests use the internal entry point
  `runCall({ config, call, registry, transport, clock, state, parameters, override, onTeardown })`
  with validated configuration data and the existing registry. The optional `onTeardown` observes
  agent run directory cleanup after it finishes, as in
  `trunk:adr-005-choose-the-run-directory-teardown-strategy`. The preparation fault rejects directory
  creation after a successful probe. The public client is scoped to
  `trunk:task-010-the-client-its-errors-and-the-exports`.
- In <trunk checkout>, `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` exited 0
  and showed this red step ready with `record` evidence pending.
- In <worktree>, baseline `npm test` exited 0 with 458 passing tests and the final typecheck.
  With the red suite, `npm test` built declarations and exited 1 with 458 passing tests, one failure
  and zero skipped. `test/run.test.js` failed to load with `ERR_MODULE_NOT_FOUND` for `src/run.js`.
  The new test bodies and the final typecheck await green.
- In <worktree>, `git diff --cached --check` exited 0 and `git diff --name-only HEAD^ HEAD`
  listed only `test/run.test.js`.

### green

Developer (Claude Sonnet), 2026-12-09. <worktree> commit `dbcb1cf` adds `src/run.js` with
`runCall` (the entry point the red tests use): override and input checks with sorted issues, agent
and model through the registry, one run in `withRunDirectory` with the Claude Code adapter, the
answer check, the outcome and `meta`; JSDoc on every export and on `Outcome` and `Meta`.

- `npm test` in <worktree>: build:types passes, 495 tests, 494 pass, 1 fails. Every case of
  `test/run.test.js` passes except `keeps stdout and stderr empty for a recorded success and a derived
  agent failure`, which fails at `stdout.mock.callCount() === 0` with 4 calls.
- Cause, shown with a temporary test (deleted, not committed): under `node --test` the file's
  subprocess writes the test runner's own `test:enqueue` and `test:dequeue` events to
  `process.stdout.write` as soon as the test awaits, so any implementation sees a non-zero count.
  `src/run.js` itself prints nothing (it has no `console` or `process.std*` call).
- Blocked on a red amendment: that test must observe the library's writes without counting the
  runner's own (for example, count only the chunks that are not the runner's serialized events, or
  assert on the `console` methods and on writes made during the call by filtering). The typecheck
  step is unreached while `npm test` fails.

### refactor

Developer (Claude Sonnet), 2026-12-09. <worktree> commit `200a799` flattens the nested type
conditions of `overrideIssues` in `src/run.js` into one `every` check and an early return; the
behaviour is unchanged. The green blocker was already resolved by the tester's commit `641b5e7`
(silence checks isolated in a separate process).

- `npm test` in <worktree>: exit 0, 496 tests, 496 pass, 0 fail, `typecheck` clean.
- `test/` untouched by this step.

### review

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-09. Reviewed `200a799` for
`trunk:task-009-one-call-input-override-run-and-outcome` against its Acceptance and Cases,
`trunk:spec-001-dfd-llm-library-specification` § 3.2, § 3.4, § 6.2–6.4 and § 7.2–7.3,
and `trunk:adr-005-choose-the-run-directory-teardown-strategy`.

- In <trunk checkout>, `npx --no-install wingfoil --version` exited 0 and reported `0.3.2`.
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` exited 0 and listed this review
  with `record` evidence pending.
- In <worktree>, `npm test` exited 0 with 496 passing tests and zero failures or skips. The suite
  exercised the seven outcome codes, including the preparation and transport failure paths.
  The separate `npm run typecheck` exited 0. `git diff --stat main...HEAD` listed only
  `src/run.js` and `test/run.test.js`. `git diff --check main...HEAD` exited 0.
  Comparing `package.json` with the lockfile root and resolved entries using Python assertions
  exited 0 for all five exact direct dependencies.
- **Override validation.** `src/run.js:123–137` can omit independent defects. With an unconfigured
  `agent` and a numeric `model`, the shared type guard skips `agent-unknown` even though the agent
  name can be checked independently. The same loop directly interpolates extra-key names into
  issue pointers, so names containing `/` or `~` have incorrect paths. Resolution then reads the
  original override at `src/run.js:199–203`, although validation collected own entries. This lets
  inherited fields influence resolution without undergoing the same name checks
  (`src/agents/index.js:129–131,154–161`). Check the fields that can be validated independently,
  use `jsonPointer` for member paths, and pass the same validated choices to resolution.
- **Attempt accounting.** `src/run.js:219–237` sets `attempts` before building the arguments and
  prompt. An exception in preparation, such as a failure while serializing the prompt, therefore
  reports a started attempt even though transport was never called. Finish constructing the
  invocation before counting the transport handoff, and distinguish preparation from transport
  errors in the reason (§ 3.4 and § 6.4).
- **Usage accounting.** `src/run.js:240–254` returns with the default `tokens: null` for timeout,
  nonzero or signal exit, adapter error, and missing final text, even when stdout contains usage.
  The adapter already extracts usage independently of final text and its error flag
  (`src/agents/claude-code.js:62–88`). Extract usage from each returned transport result and
  include it on every outcome while preserving the existing outcome precedence (§ 3.4 and § 6.4).
  The derived failures at `test/run.test.js:335–362` retain the recording's usage and omit a
  token assertion.
- The findings come from source inspection. The automated suite used recorded responses and
  derived faults. Live CLI behavior was not verified.

### refactor (round 2)

Developer (Claude Sonnet), 2026-12-09. <worktree> commit `e569db3` answers the review's three
points in `src/run.js`, each for its whole class.

- **Override validation.** `checkOverride` checks each member on its own: unknown members and wrong
  types give `form-invalid` at `jsonPointer(key)` (so `/` and `~` are escaped); `agent-unknown` is
  reported whenever a string `agent` is not configured, even if `model` has the wrong type;
  `model-unknown` only when no member has the wrong type. Resolution now reads the validated own
  string choices, not the raw override, so inherited fields cannot influence it.
- **Attempt accounting.** The invocation (arguments, prompt, timeout) is built before the run
  directory; a failure there is `agent-failed` with `attempts` 0 and reason "the invocation could not
  be prepared". `attempts` becomes 1 only inside the handoff to the transport.
- **Usage accounting.** `parseOutput` runs on every returned transport result, and its tokens go on
  every outcome: `timeout`, nonzero or signal exit, adapter error, missing final text, and the
  answer outcomes; the failure codes and their precedence are unchanged.
- `npm test` in <worktree>: exit 0, 496 tests pass, 0 fail, `typecheck` clean. `test/` untouched.
  The new branches (non-string `model` with unknown `agent`, keys with `/`, preparation failure,
  usage on failures) have no test yet: `test/` is the tester's, so a case for each is left to review.

### review (round 2)

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-09. Reviewed `e569db3` for
`trunk:task-009-one-call-input-override-run-and-outcome` against its Acceptance and Cases,
`trunk:spec-001-dfd-llm-library-specification` §§ 3.2, 3.4, 6.1–6.4 and 7.2–7.3,
and `trunk:adr-005-choose-the-run-directory-teardown-strategy`.

- In <trunk checkout>, `npx --no-install wingfoil --version` exited 0 and reported `0.3.2`.
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` exited 0 and listed this review
  with `record` evidence pending.
- In <worktree>, `npm test` on the committed branch exited 0 with 496 passing tests and zero
  failures or skips. `npm run typecheck` exited 0. `git diff --stat main...HEAD` listed
  `src/run.js` and `test/run.test.js`. `git diff --check main...HEAD` exited 0. The five direct
  dependencies are pinned exactly. Python assertions comparing `package.json` with the root and
  resolved package entries in `package-lock.json` exited 0.
- With temporary `test/task-009-review-probe.test.js`, `npm test` exited 1 with 505 passing,
  two failing, and zero skipped. Nine probes passed for the prior review findings. They checked
  combined override issues, JSON Pointer escaping, inherited override fields, zero attempts when
  prompt preparation throws, and reported usage on timeout, nonzero exit, signal exit, adapter
  error, missing final text and an invalid answer. The probes used the Claude Code 2.1.334 recordings
  and derived replies.
- **Input validation and prompt consistency.** `src/run.js:195–211,225–231` validates the caller's
  objects, awaits agent resolution, then serializes those same mutable objects. In both failing
  probes, the caller changed a numeric state member and a numeric parameter member to strings
  after starting the call. The recorded-response transport received both strings in the prompt
  and the call returned `ok`. This occurred with fresh and cached availability. Sections 6.1
  and 6.2 require the prompt to use the input that passed validation. Capture both inputs before
  the asynchronous boundary, then validate and build the prompt from the same captured values.
- The temporary probe was removed. `git status --short --branch` showed a clean task worktree.
  Live CLI behavior was not verified.

### refactor (round 3)

Developer (Claude Sonnet), 2026-12-09. <worktree> commit `d259edc` answers the round 2 review's
point in `src/run.js`, for the whole class of caller objects changing while a call is pending.

- **Input capture.** `runCall` takes a `structuredClone` of `state`, `parameters` and `override`
  before its first asynchronous step. Override check, input validation and prompt construction
  all read those same captured values, so a later change by the caller (fresh or cached
  availability alike) cannot reach the transport. Data that cannot be cloned (functions, symbols)
  gives `input-invalid` with a `form-invalid` issue at the root, with the default error.
- `npm test` in <worktree>: exit 0, 496 tests pass, 0 fail, `typecheck` clean. `test/` untouched;
  a case for the mutation during the pending call is left to review, as the review's probe covers it.

### review (round 3)

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-09. Reviewed `d259edc` for
`trunk:task-009-one-call-input-override-run-and-outcome` against its Acceptance and Cases,
`trunk:spec-001-dfd-llm-library-specification` §§ 3.2, 3.4, 5.2, 6.1–6.4 and 7.2–7.3,
and `trunk:adr-005-choose-the-run-directory-teardown-strategy`.

- In <trunk checkout>, `npx --no-install wingfoil --version` exited 0 and reported `0.3.2`.
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` exited 0 and listed this review
  with `record` evidence pending.
- In <worktree>, `npm test` exited 0 with 496 passing tests and zero failures or skips.
  `npm run typecheck` exited 0. `git diff --stat main...HEAD` listed only `src/run.js` and
  `test/run.test.js`. `git diff --check main...HEAD` and
  `git diff --exit-code main...HEAD -- package.json package-lock.json src/index.js test/fixtures/claude-code`
  both exited 0. Python assertions comparing the manifest against the lockfile root and resolved
  entries exited 0 for all five exact direct dependency versions.
- With temporary `test/task-009-review-probe.test.js`, `npm test` exited 1 with 499 passing,
  three failing and zero skipped. Both mutation probes passed. With fresh and cached availability,
  the transport received the original numeric inputs and the original override model and returned
  `ok` in one attempt with recorded usage. The control with cloneable invalid override members
  also produced all five expected issues in order. The probes used Claude Code 2.1.334 recordings
  and derived inputs.
- **Validation diagnostics lost during input capture.** The shared clone and early return at
  `src/run.js:199–218` turn any clone failure into a single root issue. A function override lost
  `/parameters/value` and `/state/value`. A symbol at `model` also lost `/model` and the independent
  `agent-unknown` at `/agent`. A function at an extra member lost its escaped path `/x~1y~0z`.
  All three probes returned the default error with null agent and model, zero attempts and no
  transport invocation. Sections 3.2 and 6.2 require one issue per defect at its own path.
  Check the override synchronously into its validated string choices. Capture state and parameters
  independently, use each capture for validation and prompt construction, and collect every
  independently available diagnostic before returning the sorted issues.
- The temporary probe was removed. `git status --short --branch` listed only the task branch.
  Live CLI behavior was not verified.

### refactor (round 4)

Developer (Claude Sonnet), 2026-12-09. <worktree> commit `bde02e1` answers the round 3 review's
point in `src/run.js`, for the whole class of input parts that cannot be captured.

- **Independent diagnostics.** The override is checked synchronously, before the first `await`,
  into its validated string choices (immutable, so they cannot change while the call is pending);
  a function, symbol or non-object override, or a function at an extra member, costs only its own
  issue at its own escaped path. `state` and `parameters` are each captured by their own
  `structuredClone`: one that cannot be cloned gives a `form-invalid` issue at `/state` or
  `/parameters`, and the other is still validated against its schema. All issues are collected,
  then sorted and returned together. Validation and prompt construction read the same captures,
  so the mutation fix stays.
- `npm test` in <worktree>: exit 0, 496 tests pass, 0 fail, `typecheck` clean. `test/` untouched.

### review (round 4)

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-09. Reviewed `bde02e1` for
`trunk:task-009-one-call-input-override-run-and-outcome` against its Acceptance and Cases,
`trunk:spec-001-dfd-llm-library-specification` §§ 3.2, 3.4, 5.2, 6.1–6.4 and 7.2–7.3,
and `trunk:adr-005-choose-the-run-directory-teardown-strategy`.

- In <trunk checkout>, `npx --no-install wingfoil --version` exited 0 and reported `0.3.2`.
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` exited 0 and listed this review
  with `record` evidence pending.
- In <worktree>, `npm test` exited 0 with 496 passing tests and zero failures or skips.
  `npm run typecheck` exited 0. `git diff --stat main...HEAD` listed `src/run.js` and
  `test/run.test.js`. `git diff --check main...HEAD` and
  `git diff --exit-code main...HEAD -- package.json package-lock.json src/index.js test/fixtures/claude-code`
  exited 0. Python assertions comparing the manifest against the lockfile root and resolved
  entries passed for all five exact direct dependency versions.
- With temporary `test/task-009-review-probe.test.js`, `npm test` exited 1 with 505 passing,
  two failing and zero skipped. The two pending-call mutation probes and all six input diagnostics probes
  passed. The transport used the Claude Code 2.1.334 recordings or injected failures. A run
  rejecting with an ordinary `Error` returned `agent-failed` with one attempt.
- **Error handling.** A run and a version probe each rejected with a null-prototype object.
  Both calls rejected with `TypeError: Cannot convert object to primitive value` from
  `src/run.js:303–304`, via lines 271 and 230 respectively. The run rejection must return
  `agent-failed` with the default error and one attempt under §§ 3.2, 3.4 and 6.4. The probe
  branch must return its failure outcome with zero attempts. The same formatter also runs
  during input capture and invocation and directory preparation at lines 210, 254 and 270.
  Use a single reason formatter that always returns English text, with a fixed fallback
  when reading or converting a thrown value fails. Preserve each caller's status and attempt
  count.
- The temporary test was removed. Live CLI behavior was not verified.

### refactor (round 5)

Developer (Claude Sonnet), 2026-12-10. <worktree> commit `5fb90b3` answers the round 4 review's
point in `src/run.js`, for the whole class of thrown values.

- **Decision applied.** Under `trunk:dl-008-bound-the-review-rejects-of-0.1.0-to-the-declared-inputs-and-the-named-cases`
  point 3, an object of null prototype thrown where the contract specifies an `Error` is outside
  the declared inputs, so it is no longer a reason to reject. Point 3 replaces the round 4 reason
  as a reject ground. The fix is still made here because it is confined to this task's own
  formatter, so no bug is left to raise.
- **Reason formatter.** `messageOf` is now total. Inside a `try`, it reads an `Error`'s message
  or converts any other value. A value that cannot be read or converted gets the fixed English
  text "an error that cannot be read". This covers an object of null prototype, a throwing getter
  or `toString`, and a revoked proxy. An empty message gets the same text. It is the only
  formatter. Input capture, the probe, invocation and directory preparation and the transport
  handoff share it, so each keeps its code and attempt count: probe 0, preparation 0, a
  rejected run 1.
- `npm test` in <worktree>: 496 tests pass, 0 fail, and the `typecheck` step that ends the script
  printed no error. `npm run typecheck` printed no error. `test/` is untouched.

### review (round 5)

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-10. Accepted <worktree> commit `5fb90b3` for
`trunk:task-009-one-call-input-override-run-and-outcome` against its Acceptance and Cases,
`trunk:spec-001-dfd-llm-library-specification` §§ 3.2, 3.4, 5.2, 6.1–6.4 and 7.2–7.3,
and `trunk:adr-005-choose-the-run-directory-teardown-strategy`. Applied points 2–4 of
`trunk:dl-008-bound-the-review-rejects-of-0.1.0-to-the-declared-inputs-and-the-named-cases`.

- In <trunk checkout>, `npx --no-install wingfoil --version` exited 0 and reported `0.3.2`.
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` exited 0 and showed this review
  in `in-review` with `record` evidence pending.
- In <worktree>, `npm test` exited 0 with 496 passing tests and zero failures or skips. This
  includes the seven outcome codes, the missing executable and failed version probe, failure
  to prepare a run directory, output and attempt accounting, cleanup, and silence. The separate
  `npm run typecheck` exited 0. `git diff --name-only main...HEAD` listed `src/run.js` and
  `test/run.test.js`. `git diff --check main...HEAD` and `git diff --exit-code main...HEAD --
  package.json package-lock.json src/index.js test/fixtures/claude-code` exited 0. Python assertions
  comparing `package.json` with the root and resolved entries of `package-lock.json` exited 0 for
  all five exact direct versions.
- With temporary `test/task-009-review-probe.test.js`, `npm test` exited 0 with 506 passing tests,
  zero failures or skips, and typecheck clean. Six probes exercised ordinary errors, empty
  error messages and the round 4 null-prototype regression during the probe and the run.
  Each returned `agent-failed` with the default error and null tokens. Probe failures had zero
  attempts and run failures had one. Four derived replies checked that timeout takes precedence
  over exit and adapter errors and that recorded usage is retained for timeout, nonzero exit,
  adapter error and missing final text. The probes used the Claude Code 2.1.334 recordings and
  injected errors. Live CLI behavior was not verified.
- The first probe attempt, `npm run test -- <temporary probe file>`, ran the 496 committed cases
  and then exited 1 with `TS5042` because the script forwarded the path to `typecheck`. Adding the
  temporary probe under the suite's test glob and running `npm test` exercised all ten probes.
  The probe was removed from <worktree> after that run.

### For the retrospective

<!-- Observations that are not yet a bug or a decision; the retrospective starts from them. -->
