---
type: adr
format: 1
title: "Handle the JSON object member names that Ajv 8.20.0 validates wrongly"
origin: task-002-canonical-json-and-the-validator-factories
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: adr-002-handle-the-json-object-member-names-that-ajv-8.20.0-validates-wrongly
status: draft
---

## Context

Raised by `dev-loop.refactor` of `trunk:task-002-canonical-json-and-the-validator-factories`. Its
review of `55856a9` found that both validator factories counted inherited object properties in
`required` and `properties` checks, and asked for `ownProperties`. That option is set (`327621f`).
It does not cover other places where the pinned Ajv 8.20.0 treats a JSON object member named like a
JavaScript built-in wrongly. Observed at `8bdceb8` with `compileCallSchema`:

| Schema | Value | Observed | Draft 2020-12 |
|---|---|---|---|
| two `anyOf` branches with `properties` `a` and `b`, `unevaluatedProperties: false` | `{"toString":1}` | valid | invalid |
| `{"properties":{"__proto__":{"type":"string"}}}` | `{"__proto__":1}` | valid | invalid |
| `{"const":{"a":1}}` | `{"toString":"x"}` | validation throws `a.toString is not a function` | invalid |
| `{"enum":[{"a":1}]}` | `{"valueOf":"x"}` | validation throws `a.valueOf is not a function` | invalid |
| `{"uniqueItems":true}` | `[{"toString":"x"},{"toString":"x"}]` | validation throws `a.toString is not a function` | invalid |
| `{"$ref":"#/$defs/constructor","$defs":{}}` | `1` | compiles, valid | the reference does not resolve |
| `{"$ref":"#/properties/toString","properties":{}}` | `1` | compiles, valid | the reference does not resolve |

The values come from an agent's answer in the answer check
(`trunk:spec-001-dfd-llm-library-specification` § 6.3), so the three throwing rows can be reached by
an answer, where the specification expects issues.

`trunk:spec-001-dfd-llm-library-specification` § 4.3 permits draft 2020-12 schemas (narrowed by
`trunk:adr-001-resolve-draft-2020-12-dynamic-references-in-standalone-call-schemas`), § 5.4 fixes
the validator options and § 2.1 pins Ajv 8.20.0. No Ajv option that settles the rows above is known
to this step; that none exists is unverified.

The decision is how the library meets those requirements for these rows. Options seen, none tried:

- **Correct Ajv inside the library's validators**, with no schema rewritten: per instance, replace
  the code of the keywords concerned (`unevaluatedProperties`, `const`, `enum`, `uniqueItems`, the
  property keywords for `__proto__`) and check that a `$ref` pointer names own members. It keeps the
  contract and ties the library to Ajv internals.
- **Narrow the contract:** refuse the schemas concerned as `schema-invalid`. It cannot cover the
  rows where the member name is in the value and not in the schema.
- **Turn a throw during validation into an issue**, and document the other rows as limits. It stops
  the throws and leaves wrong verdicts.

The options may be combined. The checks of directive `adr-bounds` (specification, feasibility, cost)
are the Decision's and are not done here.
