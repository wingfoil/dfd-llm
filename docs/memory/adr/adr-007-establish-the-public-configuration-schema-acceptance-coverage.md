---
type: adr
format: 1
title: "Establish the public configuration schema acceptance coverage"
origin: task-004-the-configuration-and-its-form-check
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: adr-007-establish-the-public-configuration-schema-acceptance-coverage
status: draft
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

## Checks (directive `adr-bounds`)

- **Specification.** `trunk:spec-001-dfd-llm-library-specification` §§ 5.1–5.4 and 11 establish
  the issue contract and testing obligation. The form-check Cases follow
  `trunk:adr-001-resolve-draft-2020-12-dynamic-references-in-standalone-call-schemas`,
  `trunk:adr-002-handle-the-json-object-member-names-that-ajv-8.20.0-validates-wrongly` and
  `trunk:adr-004-close-the-reference-language-of-call-schemas`. Both options preserve that
  contract and the accepted call-schema language.
- **Feasibility.** The current public tests already assert the required issue fields.
  `src/config.js` lines 247–258 route each schema root through the same compiler and issue
  mapping. `scripts/checks/red-tests-untouched.mjs` checks that files written by red stay unchanged.
  `package.json` includes new `test/**/*.test.js` files in `npm test`. A separate file is
  feasible from those sources. The proposed cases await implementation and verification.
- **Cost.** Both options fit this task and use local fixtures. The focused public suite requires
  a single supplemental file and fewer form-check executions than duplicating the compiler
  matrix. Exact runtime and token costs are unverified.
