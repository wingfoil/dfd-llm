---
type: adr
format: 1
title: "Handle the JSON object member names that Ajv 8.20.0 validates wrongly"
origin: task-002-canonical-json-and-the-validator-factories
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: adr-002-handle-the-json-object-member-names-that-ajv-8.20.0-validates-wrongly
status: accepted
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

## Causes, from the installed code

Read in `<trunk checkout>/node_modules` (`ajv` 8.20.0 as `package.json` pins it). The rows have
four causes:

- **Deep equality reads inherited members.** `const` (`dist/vocabularies/validation/const.js`
  line 17), `enum` (`enum.js` line 21) and `uniqueItems` (`uniqueItems.js` line 54) call
  `runtime/equal`, which is `fast-deep-equal`. Its `index.js` line 11 compares `a.constructor`,
  and lines 25–26 call `a.valueOf()` or `a.toString()` when those differ from `Object.prototype`'s.
  An own member named `valueOf` or `toString` that is not a function throws (rows 3–5); an own
  member named `constructor` makes two equal objects unequal. `ownProperties` does not reach this
  code.
- **The evaluated-properties map is a plain object.** When the properties another keyword
  evaluated are known only at run time, `unevaluatedProperties.js` line 52 tests
  `!props || !props[key]`. For `key` `toString` (or any `Object.prototype` member, `__proto__`
  included) `props[key]` is inherited and truthy, so the member counts as evaluated (row 1). The
  static path (lines 54–60) compares names with `!==` and is correct.
- **`__proto__` is dropped from schema maps.** `dist/vocabularies/code.js` line 48
  (`allSchemaProperties`) filters `__proto__` out of `properties`, and
  `applicator/dependencies.js` line 32 skips it, so its subschema is never applied (row 2).
- **JSON Pointer references are followed through inherited members**, so a pointer to a member that
  does not exist reaches an `Object.prototype` function and compiles (rows 6–7).

## Decision

**Correct where Ajv's public API suffices, refuse where the member name is in the schema and a
correction would need Ajv's code generation.** In detail:

1. **The library implements `const`, `enum` and `uniqueItems` itself, in every validator** (both
   factories of § 5.4). Each factory calls `removeKeyword` then `addKeyword` for the three keywords
   (`core.js` lines 332–384: `removeKeyword` deletes any rule, core keywords included). The new
   keywords use one function, **JSON equality**, beside canonical JSON in `src/json.js`: same JSON
   type; numbers equal as numbers; strings and booleans by `===`; arrays item by item; objects with
   the same own member names (`Object.keys`) and equal values for each, read only as own members.
   It never calls a member of a value. Their errors keep Ajv's shape: `keyword` `const`, `enum`,
   `uniqueItems`; `params` `allowedValue`, `allowedValues`, `{ i, j }`; Ajv's message texts. So
   `errorsToIssues` and the issue contract of § 5.4 and § 6.3 do not change, and rows 3–5 give
   `form-invalid` issues.
2. **A call schema may not use `unevaluatedProperties`** (narrow, as adr-001 did for dynamic
   references). It makes the schema `schema-invalid` at any schema position, referenced or not,
   with a message naming the keyword, in the keyword walk `checkKeywords` already does for adr-001.
   `unevaluatedItems` stays: it tracks indexes, not member names.
3. **A call schema may not use `__proto__` as a member name of `properties`, `patternProperties`,
   `dependentSchemas`, `dependentRequired` or `$defs`** (`schema-invalid`, same walk). Ajv ignores
   that member, so the schema would compile to something other than it says (row 2).
4. **A `$ref` whose fragment is a JSON Pointer must resolve through own members** in the schema
   resource it addresses, or the schema is `schema-invalid` naming the reference. It extends the
   `leadsToSchema` check of the same walk. This is no narrowing: a reference that does not resolve
   already fails compilation in Ajv when no inherited member is met (rows 6–7).
5. **A throw during validation is not turned into an issue** (the third option is set aside). With
   1–4, no known row throws. A throw that remains is a library defect, raised through `bug-ingest`
   with its row. Hiding it as `form-invalid` would give a verdict no one checked.

Why not correct `unevaluatedProperties` too: its evaluated-properties map is built by Ajv's code
generation (`it.props`, a codegen `Name`). A correction would replace the keyword and every
applicator that feeds the map, which is the tie to Ajv's internals the first option warned about.
Refusing is testable in one walk. As adr-001 argued, widening later stays compatible: a later ADR
can admit the keyword once a test shows the pinned validator gets it right. `additionalProperties`
in each branch still closes an object.

**The specification is amended accordingly** once this ADR is accepted
(`trunk:spec-001-dfd-llm-library-specification`, through `memory amend`):

- § 4.3: after adr-001's wording, add "nor `unevaluatedProperties`, nor `__proto__` as a member name
  of a schema map", with a reference to § 5.1 step 5.
- § 5.1 step 5: add the two refusals and the resolution of pointer references through own members,
  with their tests: `unevaluatedProperties` at the root, in a subschema and in an unreferenced
  `$defs` entry; `__proto__` in each of the five maps; rows 6–7 of the Context. Each gives
  `schema-invalid`.
- § 5.4: add that `const`, `enum` and `uniqueItems` are the library's, by JSON equality over own
  members, in every validator, with Ajv's error shape. Add a test for each of rows 3–5 and for two
  equal objects holding a member named `constructor`.
- § 14: a new row noting that these refusals and the replaced keywords are this ADR's.

## Checks (directive `adr-bounds`)

- **Against the specification.** Items 2 and 3 narrow § 4.3. Item 4 tightens § 5.1 step 5 within
  what draft 2020-12 already leaves as an error. Item 1 changes no verdict that was right and
  replaces wrong ones; it keeps the issue shape of § 5.4. Nothing is widened. No issue code is
  added (`schema-invalid` and `form-invalid` exist, § 5.3), and no option or dependency is added,
  so § 2.1 is unchanged. Rewriting is not affected: no schema or identifier is rewritten (§ 5.4).
  The library's own meta-schemas and envelope (§ 4.4, § 6.3) are not call schemas, so items 2–4 do
  not apply to them. Item 1 does. `trunk:spec-001-dfd-llm-library-specification` § 4.4 says they
  use `additionalProperties: false`, not `unevaluatedProperties`. The approver rules on the
  narrowing by accepting this ADR.
- **Feasibility.** Items 2–4 live in the walk `compileCallSchema` already runs before compiling
  (`src/schema.js` lines 93–150 at `8bdceb8`). Item 1 uses Ajv's public `removeKeyword` and
  `addKeyword`. That the draft 2020-12 meta-schemas, which use `enum` (for `type`) and
  `uniqueItems`, still validate schemas the same way under the replaced keywords is **unverified**.
  It is the first test the task writes. If the replacement proves infeasible, the task returns to
  the architect and does not choose a fallback alone. All of it is checked with local unit tests,
  with no agent run.
- **Cost.** No new task. The work lands in the rework of
  `trunk:task-002-canonical-json-and-the-validator-factories`, which owns both factories, the walk
  and canonical JSON. `trunk:task-003-the-two-stage-answer-check` and
  `trunk:task-004-the-configuration-and-its-form-check` get it through the shared factories and
  assert rows 1–5 (answer check) and the refusals (form check) in their own Cases. The
  specification amendment above is added. Tokens: no live call; one more red, green and review
  round of task-002, not estimated separately.
- **The subject's count.** This is the second ADR on the pinned Ajv's differences from draft
  2020-12, after `trunk:adr-001-resolve-draft-2020-12-dynamic-references-in-standalone-call-schemas`.
  A third on the subject is raised normally. Before a fourth, the approver reviews the subject
  (directive `adr-bounds`).

## Consequences

- An answer whose objects hold members named like `Object.prototype` members (`toString`,
  `valueOf`, `constructor`, …) is checked by `const`, `enum` and `uniqueItems` without throwing and
  with the draft's verdict.
- A configuration whose call schemas use `unevaluatedProperties`, or `__proto__` as a member name of
  a schema map, or a pointer `$ref` that does not resolve through own members, fails `checkConfig`
  and `createClient` with `schema-invalid`, and the message names the cause. Before this it compiled
  with wrong verdicts.
- Rows 1–2 are settled by refusal, rows 3–5 by correction, rows 6–7 by refusal of a reference that
  does not resolve.
- Admitting `unevaluatedProperties` later takes a new ADR, with evidence that the pinned validator
  (or a correction of it) gives the draft's verdict for members named like `Object.prototype`
  members.
- Requirements: R-01 (the call file, § 4), R-03 (the form check, § 5) and R-04 (the answer check,
  § 6.3), as `trunk:spec-001-dfd-llm-library-specification` § 1.1 maps them. Each keeps its
  wording. R-01's call file admits a narrower schema language. The stories task-002 serves
  (US-1-04, US-1-05, US-1-10) are not changed.

## Not verified in this step

The architect's session could not run Node (`node` needed an approval this headless run cannot
give), so the rows were **not re-run** here. They are taken from this ADR's Context, which records
the run at `8bdceb8`. The causes are from reading the installed files cited above. Whether the
replaced keywords keep Ajv's meta-schema validation unchanged is unverified (see Feasibility).
WingFoil `0.3.2` (`npx --no-install wingfoil --version`).
