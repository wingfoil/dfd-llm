---
type: adr
format: 1
title: "Establish the public configuration schema acceptance coverage"
origin: task-004-the-configuration-and-its-form-check
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: adr-007-establish-the-public-configuration-schema-acceptance-coverage
status: accepted
---

## Context

Which checks at the public `checkConfig` boundary establish that the call-schema rules are
reported as `schema-invalid` on the affected call file and schema pointer?

The first review of `trunk:task-004-the-configuration-and-its-form-check` rejected the missing
public coverage at `73818e4`. Commit `6b68142` added cases to `test/config.test.js`. The bound
check `red-tests-untouched` refused that edit in `a9d7504`, because red owns the file.
Commit `63f3f27` restored it to its state at `45620bc` and removed the cases. At `63f3f27`,
`git diff 45620bc..HEAD -- test/config.test.js test/schemas.test.js test/fixtures/config-silence.js`
exited 0 with no output. The public tests cover misspelled keywords in all five schema roots,
a named anchor and valid independent pointer roots (`test/config.test.js` lines 178–207).
Compiler-level coverage in `test/schema.test.js` and `test/schema-regressions.test.js` exercises
further rules without going through the public issue mapping. `npm test` at that head in
<worktree> exited 0 with 403 passes and `npm run typecheck` exited 0.

The same public coverage gap is grounds for a second review reject. The directive `adr-bounds`
calls for an ADR on the repeated cause.

## Options to assess

- Keep the detailed rule matrix in the compiler suite. Add a dedicated acceptance test file that
  drives `checkConfig` with a case for each refusal rule and asserts the file, schema pointer,
  code and severity. Exercise all five schema roots across the cases and keep a valid local
  reference as a control. The supplemental file can cover the public issue contract while the
  bound check preserves the original red files.
- Drive the compiler rule matrix through `checkConfig` as part of the task's acceptance suite
  alongside the compiler tests. This exercises the rule permutations at the package boundary and
  adds fixture preparation and validation work for every matrix row.

### The cause the two rejects share

Each accepted call-schema ADR assigns the refusals to the form check's Cases:
`trunk:adr-002-handle-the-json-object-member-names-that-ajv-8.20.0-validates-wrongly` (Checks,
Cost: "assert … the refusals (form check) in their own Cases"),
`trunk:adr-003-resolve-static-references-to-embedded-call-schema-resources` (Checks, Cost: "The
form check asserts them in its Cases") and `trunk:adr-004-close-the-reference-language-of-call-schemas`
(Checks, Cost: "the form check asserts it in its Cases"). The Cases of
`trunk:task-004-the-configuration-and-its-form-check` were never amended to carry them. Their only
`schema-invalid` line is the misspelt `requried` (task Acceptance, Cases). The specification does
not carry them either. § 5.1 step 5 of `trunk:spec-001-dfd-llm-library-specification` still names
only the misspelt keyword, the valid forms and `x-…` keywords, and has not yet received the
amendment adr-004 announces for adr-001 … adr-004. Red writes from the Acceptance and its Cases,
never from the code (directive `release-conventions`, dev-loop), so red had no line to write. Green
and refactor may not touch red's files (bound check `red-tests-untouched`), and the dev-loop gives
writing the tests of the Cases to red (`.wingfoil/workflows/custom/dev-loop.yaml`, phase `red`). So
the coverage went first into
a red file that the bound check refused (`6b68142`, `a9d7504`), and then out again (`63f3f27`). The
cause is not missing code. It is a list of Cases with no owner to write it.

## Decision

**The first option: a focused public suite, one case per refusal rule, written by the tester as a
red amendment from Cases added to the task. The compiler suites keep the detailed matrix.** The
framing left open who writes the supplemental file. This ADR settles it: the tester writes it,
not the developer.

1. **The task's Cases gain the call-schema language.** Before the red amendment, the Cases of
   `trunk:task-004-the-configuration-and-its-form-check` gain one line through `memory amend` (a
   task moves without the approver). Each refusal rule of adr-001 … adr-004 is a call file whose
   schema breaks only that rule, and gives `schema-invalid` on `calls/<id>.yaml`. The issue's
   `path` is the pointer of the schema root that holds the defect (`/input/state`,
   `/input/parameters`, `/result/schema`, `/result/state` or `/error/schema`), as for the misspelt
   keyword. Its severity is `error` (§ 5.3). The rules, one case each:
   - adr-001: `$dynamicRef`; `$dynamicAnchor`;
   - adr-002: `unevaluatedProperties` in an unreferenced `$defs` entry; a member `__proto__` in
     `properties`; a pointer `$ref` that does not resolve through own members (`#/$defs/missing`);
   - adr-003: an `$id` below the root (in `$defs`); a root `$id` naming an `Object.prototype`
     member (`toString`);
   - adr-004: a `$ref` with a URI before `#`; a `$ref` with `%2F`; a member named `$id` in `$defs`
     with no reference through it; the in-place cycle `{"$ref":"#"}` and the cycle
     `{"anyOf":[S,{"$ref":"#"}]}`. The `$anchor` rule already has its public case
     (`test/config.test.js` lines 205–207).
   - The cases rotate through the five schema roots, so each root carries at least one refusal
     other than the misspelt keyword.
   - Controls, each `[]`: recursion through `{"$ref":"#"}` beneath `items`; a chain through `$defs`.
     The existing case at `test/config.test.js` lines 197–203 already covers independent roots with
     the same `$id` and local pointer references.
   - One configuration with refusals in two roots of one call file gives both issues, sorted as
     § 5.2, and no `default-error-invalid` or `example-invalid` for that file (the step skipping of
     the task's Design).
2. **The tester writes them in a red amendment, in a new file** (`test/config-schema-language.test.js`).
   It drives `checkConfig` only and asserts `file`, `path`, `code` and `severity`, not messages
   (Acceptance; § 14, S6). It does not change `test/config.test.js`. The amendment's head becomes
   red's head, so the bound check `red-tests-untouched` then protects the new file too.
   `trunk:task-006-the-default-transport` already took red amendments after its ADRs
   (`docs/runs/task-006-the-default-transport.jsonl`, red runs after review).
3. **Green, then review.** If a case fails, the developer fixes `src/config.js` or the shared
   compiler, and leaves the tests alone. A case that passes at once is coverage of the public
   mapping, which is what both reviews asked for. A refusal that the compiler suites pass but
   `checkConfig` does not report as specified is a defect of this task, not a new ADR.
4. **The full matrix stays in the compiler suites** (`test/schema.test.js`,
   `test/schema-regressions.test.js`). That includes every row adr-004 lists, the character-class
   controls and the `Object.prototype` variants. `checkConfig` adds no logic per rule: it hands each
   root to `compileCallSchema` and maps any throw to one `schema-invalid` at the root's pointer
   (`src/config.js` lines 247–258). So one case per rule establishes the mapping, and the extra rows
   would retest the compiler.

### Why not the second option

- **It tests the compiler again, not the boundary.** The boundary's contract is the file, the
  root's pointer, the code and the severity, and these are the same for every row of one rule. The
  extra rows (around twenty for adr-004 alone, plus its controls) add fixtures and `checkConfig`
  runs with no new assertion about the mapping.
- **It does not settle the cause.** Without Cases and a red amendment, nobody in the dev-loop can
  write it either. The authorship question is the one this ADR settles, whichever matrix is chosen.

## Checks (directive `adr-bounds`)

- **Against the specification.** Nothing is added to or taken from
  `trunk:spec-001-dfd-llm-library-specification`. The cases assert the language adr-001 … adr-004
  set, at the issue contract of §§ 5.1 step 5, 5.2 and 5.3. Spec § 11 requires each code to be
  tested, and Acceptance requires the tests to assert issue fields rather than message text. No
  issue code, option, export or dependency changes. Nothing is widened or narrowed, so the
  approver's ruling is on the coverage and on who writes it. The amendment of § 5.1 step 5 that
  adr-004 announces is still pending. It belongs to adr-004 and is not done here. Its absence is
  part of the cause above.
- **Feasibility.** The existing `checkCase` helper builds one configuration per case in a temporary
  directory and asserts the four fields (`test/config.test.js` lines 86 and 173–207). A new file can
  reuse the same pattern. `package.json` includes new `test/**/*.test.js` files in `npm test`
  (Context). `scripts/checks/red-tests-untouched.mjs` takes red's range from the first red run's
  `state_ref` to the last completed red run's `head=`. So a red amendment that adds a file widens
  what the check protects and does not trip it. Every rule is already refused by the shared
  compiler, which the compiler suites test. Whether each case passes through `checkConfig` at once
  is unverified (see "Not verified").
- **Cost.** No new task. A `memory amend` of the task's Cases, one red amendment (one new test file,
  about fifteen cases), a green that may change nothing, and a review. Local fixtures only, no live
  call, no tokens beyond those agent runs. The runtime of about fifteen more `checkConfig` runs is
  not measured.
- **The subject's count.** This is the first ADR on the form check's public coverage. adr-001 …
  adr-004 are on the pinned Ajv's differences from draft 2020-12, a subject adr-004 closed. This ADR
  changes no rule of that language. It only asks that the form check assert it.

## Consequences

- Every refusal rule of the call-schema language has a public case: `checkConfig` reports it as
  `schema-invalid` on the right file and schema root. The coverage asked for at `73818e4` and
  `63f3f27` is then in a file that red owns.
- The task's Cases carry the refusals that adr-002, adr-003 and adr-004 assigned to the form check,
  so a later review checks them against the Cases and not against the ADRs alone.
- `test/config.test.js` and the compiler suites do not change.
- Requirements R-03 and R-14 and story US-1-04 do not change.
- **For the retrospective:** an ADR that assigns Cases to another task should name the
  `memory amend` that carries them there. Here, three ADRs did not, and the gap surfaced as two
  review rejects.

## Not verified in this step

The architect's session runs no test. In <trunk checkout> on `main` at `1898ad3`, these were read:
`npx --no-install wingfoil workflow next sw-life-cycle-1-plan` (this step);
`docs/memory/task/task-004-the-configuration-and-its-form-check.md` (Acceptance, Cases, Design,
both reviews); adr-001 … adr-004 (Decision, Checks); spec-001 § 5.1 step 5 and § 5.3;
`.wingfoil/directives/custom/release-conventions.md` (dev-loop); `.wingfoil/workflows/custom/dev-loop.yaml`;
`scripts/checks/red-tests-untouched.mjs`; and, in <worktree> at `63f3f27`, `test/config.test.js`
lines 170–211 and `src/config.js` lines 238–265. **Unverified:**

- that each listed case gives exactly one `schema-invalid` at the root's pointer through
  `checkConfig` today. This is read from the code, not run;
- that `test/config.test.js`'s helpers can be imported by a new file, or have to be copied into it;
- the runtime cost of the added cases.
