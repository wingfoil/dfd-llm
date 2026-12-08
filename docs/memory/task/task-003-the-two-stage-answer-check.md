---
type: task
format: 1
id: task-003-the-two-stage-answer-check
title: "The two-stage answer check"
release: "0.1.0"
needs: [task-001-initialise-the-javascript-project, task-002-canonical-json-and-the-validator-factories, dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node]
tags: []
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
status: in-review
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

One module, `src/answer.js`, as `trunk:spec-001-dfd-llm-library-specification` § 13 cuts it. It
imports `src/schema.js` and `src/json.js` only, no `node:` module, and `src/index.js` does not export
it (the public surface does not change). The names below are what red and green meet on; they are
internal and no contract.

| Export | Does |
|---|---|
| `checkAnswer(text, call)` → `Answer` | the check of an agent's final text (§ 6.3): trim, strip the fence, parse, then `checkAnswerValue` |
| `checkAnswerValue(value, call)` → `Answer` | the envelope and the components of an already parsed value |

- `call` is the call as its file is read: only `input.state`, `result.schema`, `result.state`
  (optional) and `error.schema` are read. The state schema is `result.state`, or `input.state` when
  `result.state` is `undefined`; a schema that is `false` is a schema.
- `Answer` is one of `{ code: 'ok', result, state }`, `{ code: 'call-error', error }` and
  `{ code: 'response-invalid', issues }`, with the codes of § 3.4 and only those members. `result`,
  `state` and `error` are the parsed value's own members, not copies.
- `checkAnswerValue` exists for the examples' `output` of
  `trunk:task-004-the-configuration-and-its-form-check` (§ 5.1 step 7), which is a value, not a text;
  it prefixes the returned paths with `/examples/<i>/output` and sets `file` itself.
- **The fence** is removed only when the trimmed text has at least two lines, the first is three
  backticks with an optional language tag (no white space or backtick inside the tag), and the last
  is three backticks; trailing white space of those two lines is ignored. A line ends with LF, CRLF
  or CR, mixed or not.
- **A text that does not parse** gives one issue: `file` `""`, `path` `""`, `code` `json-invalid`,
  `severity` `error`. Its message is the library's own and does not repeat the parser's, which
  depends on the Node.js version.
- **The envelope** is the schema of § 6.3, a constant of the module, compiled with
  `createStrictValidator()`. Its issues are `errorsToIssues(errors, { file: '', pointer: '' })`: one
  per validator error, those of both `oneOf` branches included, none filtered out.
- **The components** are compiled with `compileCallSchema`, one validator each, with pointers
  `/result`, `/state` and `/error`; the issues of all of them are joined and sorted with
  `sortIssues`.
- A schema that does not compile throws out of both functions: § 5.1 step 5 refuses it before any
  answer is checked.
- Nothing is cached between checks.
- **Unverified:** that the envelope schema compiles in strict mode with the `const` keyword
  `createStrictValidator` replaces; green finds out.

## Execution Notes

<!-- Every dev-loop step adds its own entry, a heading that starts with the step's name
(`### red`, `### green (round 2)`): what it did, the commands it ran and their evidence. The bound
check execution-notes refuses red, green, refactor or review without a non-empty entry. -->

### start

- Developer (Claude Sonnet, `claude-sonnet-5-5`). Pulled the task and wrote its Design; no code and
  no test.
- Needs, by the `status:` line of each file under `docs/memory/`:
  `trunk:task-001-initialise-the-javascript-project` `done`,
  `trunk:task-002-canonical-json-and-the-validator-factories` `done`,
  `trunk:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node`
  `ready`.
- Limit of `in-progress` (2): the same search showed one task there,
  `trunk:task-006-the-default-transport`, before this one.
- Move: `npx --no-install wingfoil memory submit task-003-the-two-stage-answer-check`.

### red

Tester (Codex, `gpt-6.2-sol`), 2026-12-08. Commit `44d71f5` adds 24 red-first cases in
`test/answer.test.js` for `trunk:task-003-the-two-stage-answer-check`. They follow the Acceptance,
Cases, and Design and `trunk:spec-001-dfd-llm-library-specification` § 5.2, § 5.4 and § 6.3.
They cover plain and fenced text, parse and envelope failures, both answer branches, sorted issues
from every failing component, state fallback and explicit schemas, independent schema roots,
and the parsed-value entry point. The existing suite provided the baseline.

- In `<trunk checkout>`, `npx --no-install wingfoil --version` reported `0.3.2` and
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` selected this red step with
  `record` evidence pending. Both commands exited 0.
- Before adding `test/answer.test.js`, `npm test` in `<worktree>` exited 0 with 216 passing tests
  and a successful final typecheck.
- With `test/answer.test.js`, `npm test` in `<worktree>` built declarations and exited 1 with 216
  passing tests and one suite failure. The new suite stopped at import with `ERR_MODULE_NOT_FOUND`
  for `src/answer.js`. The 24 case bodies and the final typecheck await green.
- `git diff --cached --check` exited 0 before the test commit. `git log -1 --format=%h%n%B` showed
  `44d71f5` with both required trailers. `git status --short --branch` showed only the task branch
  header after committing the tests.

### green

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-08. Commit `5b09db7` on
`trunk/task-003-the-two-stage-answer-check` adds `src/answer.js` as the Design cuts it
(`checkAnswer`, `checkAnswerValue`, JSDoc on both), for `trunk:task-003-the-two-stage-answer-check`.

- `npm test` in `<worktree>` exited 0: 240 tests, 240 passed, 0 failed (the 216 of the red baseline
  and the 24 new cases), then the typecheck.
- `git diff --stat 44d71f5 HEAD` lists `src/answer.js` alone: no test, `src/index.js` or README
  change.
- The Design's unverified point holds: the envelope schema compiles with `createStrictValidator()`,
  its replaced `const` included (the envelope cases of `test/answer.test.js` pass in that `npm test`).

### refactor

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-08. Commit `3bc1fdd` on
`trunk/task-003-the-two-stage-answer-check` splits the `Answer` typedef of `src/answer.js` into
`SuccessAnswer`, `ErrorAnswer` and `InvalidAnswer`, each with one `@property` per field (directive
`project-documentation`), for `trunk:task-003-the-two-stage-answer-check`. Comments only: no
behaviour, test or README change.

- `npm test` in `<worktree>` before the change: 240 tests, 240 passed, 0 failed.
- `npm test` in `<worktree>` after it, before the commit: exit 0, 240 passed, 0 failed, then the
  typecheck.
- `git diff --stat 44d71f5 HEAD` lists `src/answer.js` alone: the tests of red are untouched.

### review

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-08. Reviewed `3bc1fdd` for
`trunk:task-003-the-two-stage-answer-check` against its Acceptance, Cases and Design and
`trunk:spec-001-dfd-llm-library-specification` § 5.2, § 5.4 and § 6.3.

- `npx --no-install wingfoil --version` reported `0.3.2`. `npx --no-install wingfoil workflow next
  sw-life-cycle-1-plan` selected this review with `record` evidence pending. Both exited 0.
- `npm test` exited 0 in `<worktree>` with 240 passing tests, including the 24 answer cases, and
  successful declaration generation and typechecking. A separate `npm run typecheck` exited 0.
- `git diff --stat main...HEAD` listed only `src/answer.js` and `test/answer.test.js`.
  `git diff --name-only 44d71f5 HEAD` listed only `src/answer.js`, which has a module comment and
  JSDoc on both exports. `git diff --check main...HEAD` exited 0. `cat package.json` and
  `sed -n '1,36p' package-lock.json` showed the same four exact direct dependency pins. The pin test
  and `rg -n -A 2 '"node_modules/wingfoil":' package-lock.json` confirmed their resolved versions.
- Correctness defect in fence line handling. `src/answer.js:145` splits only on LF. A temporary
  reviewer probe loaded by `NODE_OPTIONS=--import=<temporary probe> npm test` in `<worktree>`
  exited 1 with 243 passing and 4 failing tests. A tagged success using CR on both boundaries,
  an untagged error using CR on both boundaries, and a success using CR on either boundary with
  LF on the other all returned `response-invalid` with `json-invalid`. The LF and CRLF controls
  passed, as did an unpaired opening fence. To reproduce, join the three strings
  `` ['```json', '{"ok":true,"result":3,"state":3}', '```'] `` with `\r` and call `checkAnswer`
  with `true` schemas for both components. The expected code is `ok`. Recognize LF, CRLF and CR
  in the same fence line parser before checking for paired fences. Standalone CR is a line ending
  in [CommonMark § 2.1](https://spec.commonmark.org/0.31.2/#characters-and-lines).

### refactor (round 2)

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-08. Resumed after the review's park. Commit
`eda45ee` on `trunk/task-003-the-two-stage-answer-check` fixes the fence line handling of
`src/answer.js` for `trunk:task-003-the-two-stage-answer-check`: one pattern splits on LF, CRLF and
CR, so every mix of the three is covered. It changes behaviour, as the review asked.

- `test/answer-fence-lines.test.js` is new: the nine pairs of line endings at the two fence
  boundaries (tagged success, untagged error), and for each ending a JSON value on several lines and
  an unpaired opening fence. The Design's fence point now names the three endings.
- Before the fix, `npm test` in `<worktree>` with that file reported 264 tests, 253 passed, 11
  failed: the ten boundary cases with a CR and the several-lines CR case.
- After it, `npm test` in `<worktree>` exited 0, and its output showed 264 tests, 264 passed, 0
  failed, then the typecheck.
- `git diff --stat 44d71f5 HEAD` lists `src/answer.js` and the new test file only:
  `test/answer.test.js`, written by red, is untouched. No `package.json` or README change.

### review (round 2)

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-08. Reviewed `eda45ee` for
`trunk:task-003-the-two-stage-answer-check` against its Acceptance, Cases and Design and
`trunk:spec-001-dfd-llm-library-specification` § 5.2, § 5.4 and § 6.3. Accepted the change.

- In `<trunk checkout>`, `npx --no-install wingfoil --version` exited 0 and reported `0.3.2`.
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` exited 0 and selected this review
  with `record` evidence pending.
- In `<worktree>`, `npm test` exited 0 with 264 passing and 0 failing or skipped tests, including
  declaration generation and typechecking. A separate `npm run typecheck` exited 0.
  `test/answer-fence-lines.test.js` covers all nine pairings of LF, CRLF and CR for each of the
  tagged success and untagged error answers, and multiline JSON and an unpaired opening fence
  for each line ending. `test/answer.test.js` exercises parse, envelope and component failures,
  issue order, schema isolation and the state fallback.
- `git diff 3bc1fdd..HEAD -- src/answer.js test/answer-fence-lines.test.js` shows that the fence
  parser recognizes all three line endings with one pattern before checking the two fence lines.
  `git diff --name-only 44d71f5 HEAD` listed only `src/answer.js` and the added fence tests.
  `git diff --check main...HEAD` exited 0. `git diff --name-only main...HEAD -- package.json
  package-lock.json src/index.js README.md` returned no paths.
- `nl -ba src/answer.js` showed the module comment and JSDoc on both internal exports. The files
  listed by `git diff --stat main...HEAD` contain library logic and synthetic test values.
  `cat package.json`, `sed -n '1,42p' package-lock.json` and
  `rg -n -A 2 '"node_modules/(ajv|yaml|typescript|wingfoil)":' package-lock.json` showed the
  same four exact direct dependency versions in the manifest, lockfile root and resolution entries.

### For the retrospective

<!-- Observations that are not yet a bug or a decision; the retrospective starts from them. -->

- `npm run test -- <files>` does not target files: npm appends them to the script's last command, so
  the echoed script ran the whole suite and ends in `npm run typecheck <files>`.
