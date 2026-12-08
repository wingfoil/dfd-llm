---
type: adr
format: 1
title: "Resolve draft 2020-12 dynamic references in standalone call schemas"
origin: task-002-canonical-json-and-the-validator-factories
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: adr-001-resolve-draft-2020-12-dynamic-references-in-standalone-call-schemas
status: accepted
---

## Context

Review of `trunk:task-002-canonical-json-and-the-validator-factories` at `55856a9` found that
the pinned Ajv 8.20.0 compiler differs from draft 2020-12 for `$dynamicRef`. In an isolated copy
of the package from `<worktree>`, `npm test` exited 1. A `$dynamicRef` with an absolute URI to its
own root’s `$dynamicAnchor` failed compilation with `"$dynamicRef" only supports hash fragment
reference`. A fragment pointing to a static `$anchor` compiled but rejected a conforming value.
Ajv's installed `dist/vocabularies/dynamic/dynamicRef.js` lines 12–38 show the fragment restriction
and the fallback to the current validator. The draft specifies URI references and `$ref` behavior
when the initial target is a static anchor.
[JSON Schema Core § 8.2.3.2](https://json-schema.org/draft/2020-12/json-schema-core#section-8.2.3.2)

`trunk:spec-001-dfd-llm-library-specification` § 4.3 permits draft 2020-12 schemas, and § 5.4
preserves reference identifiers and isolated compilation. Section 2.1 pins Ajv 8.20.0. The
decision is how to reconcile those requirements for the two reference behaviors above.

## Options to assess

- Preserve the contract through conforming reference resolution, with an Ajv change or an
  integration that retains independent roots and preserves the original identifiers. Feasibility
  beyond the confirmed failures is unverified. It requires the two review cases to compile and
  validate correctly alongside the existing isolated-root tests. A dependency change would also
  need the manifest, lockfile and dependency checks of specification § 2.1. The implementation and
  regression tests can be scoped to the shared compiler task, with form and answer checks covering
  the same compiler in their own tasks.
- Amend the specification to define the supported `$dynamicRef` subset. This narrows § 4.3 and
  changes § 5.4. Keep rejection deterministic across the form and answer checks, including explicit
  rejection of syntax that currently compiles with incorrect behavior. The diagnostic and
  regression tests can be scoped to the shared compiler task. The cost to users is loss of the
  excluded draft forms.

Both options can be checked with local unit tests. No live agent calls are needed for these
checks. The review did not estimate implementation time or token cost.

A third option, replacing Ajv with another draft 2020-12 validator, was also weighed by the
architect. It would need its own ADR under § 2.1 ("no other runtime dependency without an ADR").
The form check, its messages and the strict-schema refusals of § 5.1 step 5 are written against
Ajv's behaviour, so all of them would have to be reworked. No candidate was checked against the
draft's test suite. It is set aside.

## Decision

**Narrow the contract: a call file's schemas may not use `$dynamicRef` or `$dynamicAnchor`.** This
is the second option above, in its narrowest form. Either keyword, at any schema position of
`input.state`, `input.parameters`, `result.schema`, `result.state` or `error.schema` (including
`$defs` and other subschemas no reference reaches), makes the schema `schema-invalid` (§ 5.1
step 5). The issue's message names the keyword. The refusal sits beside the refusal of custom
`x-…` keywords in the same step. It applies identically in the form check (§ 5.1) and in the
answer check (§ 6.3), because both use the one call-schema compiler of § 5.4.

Why the whole keyword pair, rather than the one form Ajv appears to handle (a fragment `#name` to a
`$dynamicAnchor` of the root):

- **Conformance of that form is unverified.** `node_modules/ajv/dist/vocabularies/dynamic/dynamicRef.js`
  (Ajv 8.20.0) lines 14–15 throw on any reference that does not start with `#`. Lines 32–38 fall
  back to the current validator when the root declares no matching dynamic anchor. That fallback is
  the behaviour that rejected the conforming value of the review's static-anchor case. Lines 26–31
  carry Ajv's own TODO: `#` is assumed to be the root even under an embedded `$id`, and "2 tests in
  recursiveRef.json fail". No evidence covers the subset with embedded resources.
- **Widening later is compatible; narrowing later is not.** A later ADR can admit a subset once a
  test shows it conforms. Configurations written under this rule stay valid then. Admitting a
  subset now and withdrawing it later would break configurations already accepted.
- **Little use is lost.** Call schemas describe the state, parameters, result and error of one
  call, each compiled standalone (§ 5.4). `$dynamicRef` exists to extend a schema across resources.
  Without a shared validator, that extension can only happen within one call schema. `$ref` and
  `$anchor` still cover recursion within a schema.

**The specification is amended accordingly** once this ADR is accepted
(`trunk:spec-001-dfd-llm-library-specification`, through `memory amend`):

- § 4.3: "any JSON Schema draft 2020-12" becomes "any JSON Schema draft 2020-12 that uses neither
  `$dynamicRef` nor `$dynamicAnchor`", with a reference to § 5.1 step 5.
- § 5.1 step 5: add the refusal, with its test (each keyword, at the root, in a subschema and in an
  unreferenced `$defs` entry, gives `schema-invalid`).
- § 5.4: drop `$dynamicRef` from the list of identifiers that are never rewritten (it can no longer
  occur). The rule that nothing is rewritten or bundled stays.
- § 14: a new row noting that this narrowing is this ADR's, not a choice the specification settles.

## Checks (directive `adr-bounds`)

- **Against the specification.** It narrows § 4.3 and touches § 5.1 step 5 and § 5.4 as listed.
  It widens nothing. It adds no issue code (`schema-invalid` exists, § 5.3), no option and no
  dependency, so § 2.1 is unchanged. The library's own meta-schemas and envelope (§ 4.4, § 6.3)
  are not call schemas, so the rule does not apply to them. `docs/bootstrap/requirements.md`
  line 438 lists `$dynamicRef` among the identifiers never rewritten. That list stays true and
  becomes partly vacuous. The approver rules on the narrowing by accepting this ADR.
- **Feasibility.** The refusal is checked before compilation by walking every schema position. The
  same task-002 review already asks for that walk to enforce the draft vocabulary in unreferenced
  `$defs` (the "schema dialect" finding in the task's `### review` note). Ajv's
  `removeKeyword('$dynamicRef')` is **not** proposed as the means: Ajv's draft 2020-12 meta-schemas
  themselves use `$dynamicRef`, and Ajv does not compile unreferenced `$defs` (the review's
  `requried` probe compiled). Whether removing the keyword breaks Ajv's meta-schema validation is
  **unverified**. It is checked with local unit tests only, with no agent run.
- **Cost.** No new task. The refusal and its tests land in the rework of
  `trunk:task-002-canonical-json-and-the-validator-factories`, which its review already returned
  to `in-progress`. `trunk:task-003-the-two-stage-answer-check` and
  `trunk:task-004-the-configuration-and-its-form-check` get the refusal through the shared compiler
  and assert it in their own Cases. Add the specification amendment above. Tokens: no live call;
  the work is part of the green and review round task-002 already needs. It is not estimated
  separately.

## Consequences

- A configuration whose call schemas use `$dynamicRef` or `$dynamicAnchor` fails `checkConfig` and
  `createClient` with `schema-invalid`, and the message names the keyword. Before this, it either
  failed with Ajv's message or compiled with wrong behaviour.
- Both review cases are settled by rejection, not by resolution: the absolute-URI case and the
  static-anchor case both give `schema-invalid`.
- Admitting dynamic references later takes a new ADR. It needs evidence that the admitted form
  conforms to JSON Schema Core § 8.2.3.2 under the pinned validator.
- Requirements: R-01 (the call file, § 4), R-03 (the form check, § 5) and R-04 (the answer check,
  § 6.3), as `trunk:spec-001-dfd-llm-library-specification` § 1.1 maps them. Each keeps its
  wording; R-01's call file admits a narrower schema language. The stories task-002 serves
  (US-1-04, US-1-05, US-1-10) are not changed.

## Not verified in this step

The architect's session could not run Node (the permission was refused), so the two review cases
and the `removeKeyword` question were **not re-run** here. The failures are taken from the
task-002 `### review` note, which records the reviewer's runs. The code paths are from reading
`dynamicRef.js` as installed in `<trunk checkout>` (`ajv` 8.20.0, as `package.json` pins it).
WingFoil `0.3.2` (`npx --no-install wingfoil --version`).
