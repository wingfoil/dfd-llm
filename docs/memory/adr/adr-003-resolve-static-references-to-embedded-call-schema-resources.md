---
type: adr
format: 1
title: "Resolve static references to embedded call schema resources"
origin: task-002-canonical-json-and-the-validator-factories
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: adr-003-resolve-static-references-to-embedded-call-schema-resources
status: draft
---

## Context

<!-- Why this adr exists. origin: the id of the element whose step raised it ("" when none). -->

Raised by the second review of `trunk:task-002-canonical-json-and-the-validator-factories` at
`45c3e4e`. `trunk:spec-001-dfd-llm-library-specification` § 4.3, § 5.1 step 5 and § 5.4 retain
static references and require each schema to mean what it means standing alone.
`trunk:adr-001-resolve-draft-2020-12-dynamic-references-in-standalone-call-schemas` excludes the
dynamic keywords. `trunk:adr-002-handle-the-json-object-member-names-that-ajv-8.20.0-validates-wrongly`
checks pointer references through own members and retains valid references. Neither settles the
following static-reference cases.

`npm run test -- test/zz-review-task-002.test.js` in <worktree> exited 1 with 201 passing and
seven failing tests. The probe file was temporary. It exercised the pinned Ajv 8.20.0 through
`compileCallSchema`. Three forms address an embedded string schema and should accept a string
and reject a number.

| Standalone schema | Observed |
|---|---|
| `{"$defs":{"entry":{"$id":"toString","type":"string"}},"$ref":"toString"}` | Accepts a number. The same holds for `constructor`, `valueOf` and `hasOwnProperty`. The control with the ID `entry` validates as expected. |
| `{"$defs":{"resource":{"$id":"https://schemas.example.test/resource","$ref":"#/$defs/value","$defs":{"value":{"type":"string"}}}},"$ref":"https://schemas.example.test/resource"}` | Compilation throws `Maximum call stack size exceeded`. |
| `{"$id":"https://schemas.example.test/root","prefixItems":[{"$id":"entry","type":"string"}],"$ref":"entry"}` | Compilation cannot resolve the reference to `entry`. |

The library's resource walk `src/schema.js:193–250` recognizes these resources, then
`compileCallSchema` delegates to Ajv. Ajv's installed `dist/compile/index.js` creates
`SchemaEnv.refs` as a regular object and `resolveRef` reads it without an own-member check.
The overflow stack alternates Ajv's `resolveSchema` and `getJsonPointer`. Its
`dist/compile/resolve.js` delegates registration to `json-schema-traverse`, whose installed
`index.js` omits `prefixItems` from its array keywords. The separate probe for an unresolved
named anchor in unused `$defs` concerns the task's own preflight and needs no contract ruling.

## Options to assess

- Preserve the contract by making one position-aware index of schema resources and anchors govern
  what both preflight and compilation resolve, with explicit own-entry lookups and resource-local
  pointer evaluation. Preserve identifiers, schema objects, separate validator instances and the
  dependency pin. Check whether Ajv's public API can use that index correctly before relying on
  Ajv internals.
- If the pinned compiler cannot implement the required behavior at acceptable cost, define
  explicitly which static reference forms the release supports. Any excluded forms narrow § 4.3
  and § 5.4 and need this ADR's approval. Their failures would use the existing
  `schema-invalid` code and name the reference.

Both options need local regression tests for the three forms, plus working controls for ordinary
relative IDs, escaped pointers, static anchors, recursion and independent roots. Feasibility of
a conforming integration is unverified. The expected work covers the shared compiler and its
tests, and the form and answer checks can exercise the result through their existing compiler.
A narrowing also requires the specification amendment. No live agent calls are needed.

This is the third ADR on the pinned Ajv's draft 2020-12 differences. The two accepted ADRs
above address the earlier dynamic-reference and JSON-member cases.
