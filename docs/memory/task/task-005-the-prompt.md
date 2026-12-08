---
type: task
format: 1
id: task-005-the-prompt
title: "The prompt"
release: "0.1.0"
needs: [task-001-initialise-the-javascript-project, task-002-canonical-json-and-the-validator-factories, dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node]
tags: []
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
status: in-review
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

One module, `src/prompt.js`, as `trunk:spec-001-dfd-llm-library-specification` § 13 cuts it, with no
retry `R` (0.3.0). `src/index.js` does not export it, and `README.md` does not change. The names below
are internal, no contract, and are what red and green meet on, so no ADR is raised for them
(directive `adr-bounds`).

### Names

| Export | Is |
|---|---|
| `buildPrompt(call, input)` | returns the prompt `P` of § 6.1 as a string |

- `call` is the call as its file is parsed, under the file's own key names (§ 4.3). Only `prompt`,
  `examples`, `input.state`, `result.schema`, `result.state` and `error.schema` are read.
- `input` is `{ state, parameters }`, both JSON values already checked (§ 6.2 step 1). Only those two
  members are printed.
- The function is synchronous, reads nothing else (no file, clock, environment or override) and
  changes neither argument.

### The text

- Every JSON text is written by `canonicalJson` (`src/json.js`).
- `\r\n` and a lone `\r` in `call.prompt` become `\n`, then trailing white space is removed
  (`trimEnd`). Reading the files with `\n` line ends stays the loader's
  (`trunk:task-004-the-configuration-and-its-form-check`); doing it here too lets this task show its
  `\r\n` case without the loader, and covers a `\r` a YAML escape puts in the scalar. A carriage
  return inside an example, a schema or the input is written escaped by canonical JSON, so it puts no
  `\r` byte in the prompt.
- Inside `## Examples` and `## Input` every line follows the previous one after one `\n`, with no
  empty line, between two examples included.
- A call whose `examples` is absent or `[]` has no `## Examples` section.
- `result.state` falls back to `input.state` only when it is `undefined`: `false` is a schema.

### The envelope schema

§ 6.3's envelope schema is already the constant `envelopeSchema` of `src/answer.js`. Green exports it
and `src/prompt.js` imports it, so the schema printed and the schema checked cannot differ. This
departs from § 13, where a module depends only on those above it and `src/answer.js` is listed below
`src/prompt.js`; `src/answer.js` does not import `src/prompt.js`, so no cycle follows.

### Tests

`test/prompt.test.js` pins the whole prompt of a fixture call, with and without examples, as expected
text written out in the test or under `test/fixtures/`, taken from § 6.1 and § 6.3 and not produced
by the code.

## Execution Notes

<!-- Every dev-loop step adds its own entry, a heading that starts with the step's name
(`### red`, `### green (round 2)`): what it did, the commands it ran and their evidence. The bound
check execution-notes refuses red, green, refactor or review without a non-empty entry. -->

### start

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-08. Design is filled and the task is pulled to
`in-progress` by `memory submit`. No code, test or package file was changed, and no test or check was
run.

- Read before the submit, in <trunk checkout> on `main` at `e4654c9`:
  - `trunk:task-001-initialise-the-javascript-project` and
    `trunk:task-002-canonical-json-and-the-validator-factories` are `done`, and
    `trunk:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node`
    is `ready` (their files' frontmatter); its apply is finalized (commit `ae098aa`);
  - `trunk:task-006-the-default-transport` is the only task `in-progress`, within the limit of 2;
  - `npx --no-install wingfoil --version` → `0.3.2`;
  - `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` lists
    `dev-loop.start@task:task-005-the-prompt`;
  - `git rev-parse HEAD main trunk/task-005-the-prompt` gave `e4654c9…` three times: the task branch
    is cut from the current `main`.
- The Context's sentence that the decision-log "does not exist yet" is out of date; `needs` carries
  it.

### red

Tester (Codex, `gpt-6.2-sol`), 2026-12-08. Commit `2537f35` adds nine red-first cases in
`test/prompt.test.js` for `trunk:task-005-the-prompt`. The expected text comes from the task's
Acceptance and Design and `trunk:spec-001-dfd-llm-library-specification` § 6.1 and § 6.3.
The tests pin the complete prompt with and without examples, including example order and the fixed
output texts and schemas. They also cover an empty example list, trailing whitespace, CRLF,
nested key order, UTF-8, state-schema fallback, an explicit `false` state schema and repeatability
without input mutation. The Acceptance assigns the override assertion to
`trunk:task-009-one-call-input-override-run-and-outcome`.

- In <trunk checkout>, `npx --no-install wingfoil --version` reported `0.3.2` and
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` listed this red step as ready
  with `record` evidence pending. Both commands exited 0.
- Before adding `test/prompt.test.js`, `npm test` in <worktree> exited 0 with 264 passing tests
  and a successful final typecheck.
- With `test/prompt.test.js`, `npm test` in <worktree> built declarations and exited 1 with 264
  passing tests and one suite failure. The prompt suite stopped at import with
  `ERR_MODULE_NOT_FOUND` for `src/prompt.js`. The nine case bodies and the final typecheck await green.
- `git diff --cached --check` exited 0 before the test commit. `git log -1 --format=%h%n%B` showed
  `2537f35` with both trailers. `git status --short --branch` showed only the task branch header
  after the test commit.

### green

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-08. Commit `aef37ee` on
`trunk/task-005-the-prompt` adds `src/prompt.js` with `buildPrompt`, and exports `envelopeSchema`
from `src/answer.js`, as the Design says. No test, package file or `README.md` was changed.

- JSDoc is on `buildPrompt` and on the exported `envelopeSchema`; the four constant texts carry a
  comment naming spec § 6.1.
- `npm test` in <worktree>, on the content then committed as `aef37ee`, exited 0: declarations
  built, 273 tests, 273 passing, 0 failing, the nine `buildPrompt` cases among them, and the final
  typecheck passed.
- `git log -1 --format=%h%n%an%n%B` showed `aef37ee`, author `Claude Sonnet`, with both trailers.
- The override case of the Acceptance stays with
  `trunk:task-009-one-call-input-override-run-and-outcome`.

### refactor

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-08. Commit `0cafa90` on
`trunk/task-005-the-prompt`: the fallback from `result.state` to `input.state`, written once in
`src/answer.js` and again in `src/prompt.js`, is now the internal function `stateSchemaOf` of
`src/answer.js`, with JSDoc, which both use. The main export, the tests, the package files and
`README.md` were not changed.

- `npm test` in <worktree>, on the content then committed as `0cafa90`, exited 0: declarations
  built, 273 tests, 273 passing, 0 failing, and the final typecheck passed.
- `git log -1 --format=%h%n%an%n%B` showed `0cafa90`, author `Claude Sonnet`, with both trailers.
- `git status --short --branch` after the commit showed only the task branch header.

### review

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-08. Reviewed `0cafa90` for
`trunk:task-005-the-prompt` against its Acceptance, Cases and Design and
`trunk:spec-001-dfd-llm-library-specification` § 4.3, § 6.1 and § 6.3.

- In <trunk checkout>, `npx --no-install wingfoil --version` reported `0.3.2`. The command
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` listed this review as ready with
  `record` evidence pending. Both commands exited 0.
- In <worktree>, `npm test` exited 0 with 273 passing tests and successful declaration generation
  and typechecking. A separate `npm run typecheck` exited 0. `git diff --stat main...HEAD` listed
  `src/answer.js`, `src/prompt.js` and `test/prompt.test.js`. `git diff --name-only 2537f35 HEAD`
  listed only the two source files. `git diff --check main...HEAD` exited 0.
- `cat package.json`, `sed -n '1,50p' package-lock.json` and the lockfile resolution entries for Ajv,
  TypeScript, WingFoil and YAML showed the same four exact direct dependency pins. The reviewed
  diff adds JSDoc for each export and identifies § 6.1 as the source of the fixed prompt text.
- **Correctness defect in prompt line endings.** `src/prompt.js:58` normalizes CRLF only. In
  <worktree>, `NODE_OPTIONS=--import=<temporary probe> npm test` exited 1 with 275 passing and two
  failing tests. The probe parsed a valid double-quoted YAML `prompt: "first\rsecond"` with CRLF
  file line ends, then called `buildPrompt`. The first section contained `first\rsecond` where
  § 6.1 requires `first\nsecond`. A scalar mixing escaped CRLF, CR and LF also retained the lone
  CR. A CRLF block scalar and an escaped CRLF scalar passed, and the CR in JSON data was escaped
  in both controls. `rg -n 'lineEnding|replaceAll' src` found the other line-ending handler in
  `src/answer.js`, which already handles LF, CRLF and CR. Normalize CRLF and lone CR together
  in the prose section of `buildPrompt` before trimming, and keep escaping JSON through the
  canonical serializer.

### refactor (round 2)

Developer (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-08. Resumed after the review's park. Commit
`c24f679` on `trunk/task-005-the-prompt` answers its one finding: `buildPrompt` writes both `\r\n`
and a lone `\r` of `call.prompt` as `\n` before `trimEnd`. The call's `prompt` is the only text
printed raw; the examples, the input and the schemas still go through `canonicalJson`, which escapes
a `\r`. Design says the same. This changes behaviour, so it is a `fix` commit, not a pure refactor.

- The same commit adds `test/prompt-line-ends.test.js`: seven line-end cases of `call.prompt`, and
  one that puts a `\r` in every text the call and the input hold, keys included, and finds no `\r`
  byte in the prompt. The cases pass the strings to `buildPrompt` directly; they parse no YAML file.
- Before the change, `npm run test -- test/prompt-line-ends.test.js` in <worktree> (the script runs
  the whole suite too) gave 281 tests, 274 passing, 7 failing, all among the new ones; the
  trailing-`\r` case already passed.
- `npm test` in <worktree> after the change exited 0 with its final typecheck; run again on `c24f679`,
  its output gave 281 tests, 281 passing, 0 failing.
- `git diff --stat 2537f35 HEAD -- test` listed only the new file: red's test file is unchanged.
- `git log -1 --format=%h%n%an%n%B` showed `c24f679`, author `Claude Sonnet`, with both trailers.
  `git status --short --branch` showed only the task branch header.

### review (round 2)

Reviewer (Codex, `gpt-6.2-sol`), 2026-12-08. Accepted `c24f679` for
`trunk:task-005-the-prompt` against its Acceptance, Cases and Design and
`trunk:spec-001-dfd-llm-library-specification` § 4.3, § 6.1 and § 6.3.

- In <trunk checkout>, `npx --no-install wingfoil --version` exited 0 and reported `0.3.2`.
  `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` exited 0 and listed this review
  as ready with `record` evidence pending.
- In <worktree>, `npm test` exited 0 with 281 passing tests, declaration generation and
  typechecking. A separate `npm run typecheck` exited 0. The suite pins the complete prompt with
  and without examples, and exercises answer validation with both an absent and a false state schema.
- `git diff 0cafa90..HEAD` shows LF normalization of CRLF and lone CR before trimming the prose
  section, plus eight regression tests. `NODE_OPTIONS=--import=<temporary probe> npm test` exited 0
  with 284 passing tests. The three probe cases parsed CRLF YAML containing an escaped lone CR,
  mixed escaped line endings, or a block scalar. Each produced the expected prose with LF line ends
  and kept the literal CR in the JSON input escaped. An earlier `npm run test -- <temporary probe>`
  exited 1 with TS5042 because the script forwarded the path to the typecheck command.
- `git diff --name-status 2537f35 HEAD -- test` listed only the added line-ending tests.
  `git diff --check main...HEAD` exited 0. The source diff shows JSDoc on the internal exports,
  the § 6.1 comment on the fixed instructions, and shared envelope and state schemas for the
  prompt and the answer check. The package and lockfile agree on all four exact direct dependency
  pins (`cat package.json`, `sed -n '1,55p' package-lock.json` and the lockfile resolution entries
  for Ajv, TypeScript, WingFoil and YAML).
- The override assertion is in the Acceptance and Cases of
  `trunk:task-009-one-call-input-override-run-and-outcome`.

### For the retrospective

<!-- Observations that are not yet a bug or a decision; the retrospective starts from them. -->

- From reading `src/json.js`, not run: `canonicalJson` writes an object member whose value is
  `undefined` as the text `undefined`, where `JSON.stringify` (§ 6.1) omits it. It is outside this
  task if the input holds JSON values only; `trunk:task-009-one-call-input-override-run-and-outcome`,
  which takes the caller's input, is where to confirm that.
