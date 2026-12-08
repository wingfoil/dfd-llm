---
type: adr
format: 1
title: "Resolve static references to embedded call schema resources"
origin: task-002-canonical-json-and-the-validator-factories
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: adr-003-resolve-static-references-to-embedded-call-schema-resources
status: accepted
---

## Context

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

## Causes, from the installed code

Read in `<trunk checkout>/node_modules` (`ajv` 8.20.0 as `package.json` pins it, with its
`json-schema-traverse` 1.0.0). Ajv registers a schema's identifiers in `getSchemaRefs`
(`dist/compile/resolve.js` lines 94–153) and resolves references in `resolveRef`, `resolve`,
`resolveSchema` and `getJsonPointer` (`dist/compile/index.js` lines 127–243). The three rows have
three causes:

- **Row 1, inherited lookups.** `resolveRef` (line 130) reads `root.refs[ref]` and returns any
  truthy value. `root.refs` is a plain object (lines 13 and 26), and `resolve` (line 167) and
  `resolveSchema` (line 183) read the instance's `this.refs` and `this.schemas` the same way. A
  reference whose resolved URI, without fragment, is the name of an `Object.prototype` member
  (`toString`, `constructor`, …) gets that inherited function instead of the schema. This happens
  only when the URI has no absolute base, since an absolute URI is never such a name. It also
  covers a root whose own `$id` is such a name and a `$ref` to it (`"$ref": "#"` included). That
  case is read in the code, not run.
- **Row 2, the alias of an embedded resource.** `getSchemaRefs` records an embedded `$id` as a
  string alias to its pointer in the root (line 132, `this.refs[ref] = fullPath`). When
  `getJsonPointer` reaches a target that holds `$ref` and no other rule (lines 230–233), it resolves
  that `$ref` at once. If the `$ref` addresses the same embedded resource by its URI, resolution
  goes back through the alias to the same target, and the loop does not end. Reading the code, the
  loop needs a `$ref`-only resource that is not the root. Whether other forms also loop is
  unverified.
- **Row 3, unregistered positions.** `getSchemaRefs` finds identifiers through
  `json-schema-traverse`. Its `index.js` (lines 18–43) does not descend into `prefixItems`,
  `dependentSchemas`, `contentSchema` or `unevaluatedItems`, which are draft 2020-12 subschema
  keywords that the library's `keywordKinds` admits. An `$id` or `$anchor` beneath them is never
  registered. A reference to it does not resolve, and a reference written inside it resolves
  against a base Ajv does not know.

None of the three can be corrected through Ajv's public API. `root.refs`, the alias and the
traversal are internal to `SchemaEnv` and `getSchemaRefs`. Registering the embedded resources
separately with `addSchema` would bundle the schema, which § 5.4 forbids, and it does not reach
`root.refs`.

## Decision

**Narrow the contract (the second option): a call schema keeps one schema resource, its root, and
declares its anchors only where Ajv registers them.** These are three refusals in the walk
`checkCallSchema` already runs before compiling (`src/schema.js` lines 193–251 at `45c3e4e`). They
apply at any schema position of `input.state`, `input.parameters`, `result.schema`,
`result.state` or `error.schema`, referenced or not. Each makes the schema `schema-invalid`
(§ 5.1 step 5), with a message naming the keyword, its value and its position:

1. **`$id` only at the root.** An `$id` at any other schema position is refused, even one equal to
   the enclosing base. This settles rows 2 and 3 for `$id`: no embedded resource remains for Ajv to
   alias or miss.
2. **No root `$id` that names an `Object.prototype` member.** The root's `$id`, resolved and without
   its fragment, may not be one of the names `Object.getOwnPropertyNames(Object.prototype)` lists
   (`__proto__` included). This settles row 1 and its root-level variant. A `$ref` to such a name
   with no `$id` declaring it is already refused, because the walk resolves references through own
   members (`Object.hasOwn` on `validator.schemas`, line 246).
3. **No `$anchor` beneath `prefixItems`, `dependentSchemas`, `contentSchema` or
   `unevaluatedItems`.** This applies at any depth below those keywords. It settles row 3 for
   anchors. `$ref` stays allowed there: with no embedded `$id`, the base does not change, and
   pointer references are already checked through own members (adr-002 item 4).

The preferred option, one index that governs both preflight and compilation, is set aside.
Making Ajv resolve through that index means replacing `resolveRef`, `root.refs` and the
traversal. That is the tie to Ajv's internals that adr-002 refused. A preflight index that Ajv
does not use would leave the three rows wrong.

Why the whole of embedded `$id` rather than only the observed forms:

- **The observed forms are not all the forms.** Row 2's trigger comes from reading the code, not
  from a run. Ajv's own `TODO`s in the same functions (`index.js` lines 172 and 178, and
  `PREVENT_SCOPE_CHANGE`, lines 205–211, which lists `definitions` but not `$defs`) show more
  base-tracking paths. No evidence covers them. Refusing the embedded `$id` removes every one of
  them at once. A rule matching only row 2 would hold only as far as the reading does.
- **Little use is lost.** An embedded `$id` makes a compound schema document: it bundles resources
  that would otherwise be separate files (JSON Schema Core draft 2020-12 § 9.3, not re-read in
  this step). A call schema is compiled standalone, with no external resource (§ 5.4), so it has
  nothing to bundle. `$anchor` at the root's other positions, JSON Pointer `$ref` and recursion
  through `#` still cover references within a schema.
- **Widening later is compatible; narrowing later is not** (as adr-001 and adr-002 argued). A later
  ADR can admit embedded resources once a test shows the pinned validator resolves them.

**The specification is amended accordingly** once this ADR is accepted
(`trunk:spec-001-dfd-llm-library-specification`, through `memory amend`):

- § 4.3: after the wording of adr-001 and adr-002, add "with `$id` only at its root and naming no
  `Object.prototype` member, and no `$anchor` beneath `prefixItems`, `dependentSchemas`,
  `contentSchema` or `unevaluatedItems`", with a reference to § 5.1 step 5.
- § 5.1 step 5: add the three refusals, with their tests. Each of these gives `schema-invalid`:
  the three rows of the Context; an embedded `$id` in `$defs`, in `properties` and in an
  unreferenced `$defs` entry; a root `$id` `toString`, `constructor` and `__proto__`; `$anchor`
  beneath each of the four keywords.
- § 5.4: keep "no identifier is rewritten, renamed or bundled". Add that a call schema is a single
  schema resource, so "two components may declare the same `$id`" concerns root `$id`s only.
- § 14: a new row noting that these refusals are this ADR's.

## Checks (directive `adr-bounds`)

- **Against the specification.** Items 1–3 narrow § 4.3 and touch § 5.1 step 5 and § 5.4 as
  listed. Nothing is widened. No issue code is added (`schema-invalid` exists, § 5.3), and no option
  or dependency is added, so § 2.1 is unchanged. No identifier is rewritten (§ 5.4). The library's
  own meta-schemas and envelope (§ 4.4, § 6.3) are not call schemas, so the refusals do not apply to
  them. The draft 2020-12 meta-schemas Ajv ships are resolved from `validator.schemas`, not walked.
  The approver rules on the narrowing by accepting this ADR.
- **Feasibility.** All three checks go into the existing `visit` of `checkCallSchema`. Item 1 tests
  `position.length > 0` and `Object.hasOwn(node, '$id')`. Item 2 tests the root's resolved URI
  against a set built once from `Object.getOwnPropertyNames(Object.prototype)`. Item 3 tests a flag
  passed down from the four keywords. `resources` then holds only the root. These checks come from
  reading the code, not from running it. The task's first tests are the three rows and the controls
  the Options list (ordinary relative root IDs, escaped pointers, static anchors at registered
  positions, recursion through `#`, independent roots with the same `$id`). Everything is checked
  with local unit tests, with no agent run. If a control fails, or a form outside the refusals still
  resolves wrongly, the task stops and returns to the architect without choosing a fallback alone.
  That would be a fourth ADR on this subject, so the approver reviews the subject first (below).
- **Cost.** No new task. The work goes into the rework of
  `trunk:task-002-canonical-json-and-the-validator-factories`, which its second review returned to
  `in-progress`: three checks in the walk and their tests, in one green and review round, not
  estimated separately. `trunk:task-003-the-two-stage-answer-check` and
  `trunk:task-004-the-configuration-and-its-form-check` get the refusals through the shared compiler.
  The form check asserts them in its Cases. The specification amendment above is added. Tokens: no
  live call.
- **The subject's count.** This is the third ADR on the pinned Ajv's differences from draft
  2020-12, after `trunk:adr-001-resolve-draft-2020-12-dynamic-references-in-standalone-call-schemas`
  and `trunk:adr-002-handle-the-json-object-member-names-that-ajv-8.20.0-validates-wrongly`. Under
  directive `adr-bounds`, the approver reviews the subject before a fourth is raised. Accepting this
  ADR does not do that review. The agent that would raise the fourth writes that the subject needs
  the approver, cites the three, and stops.

## Consequences

- A configuration whose call schemas declare an `$id` below the root, a root `$id` naming an
  `Object.prototype` member, or an `$anchor` beneath `prefixItems`, `dependentSchemas`,
  `contentSchema` or `unevaluatedItems` fails `checkConfig` and `createClient` with
  `schema-invalid`, and the message names the cause. Before this, row 1 compiled with a wrong
  verdict, row 2 failed with `Maximum call stack size exceeded`, and row 3 failed with Ajv's
  unresolved-reference message.
- All three rows are settled by refusal, not by resolution.
- Admitting embedded schema resources, or anchors at those positions, takes a new ADR. It needs
  evidence that the pinned validator, or a correction of it, resolves them as JSON Schema Core
  draft 2020-12 specifies.
- Requirements: R-01 (the call file, § 4), R-03 (the form check, § 5) and R-04 (the answer check,
  § 6.3), as `trunk:spec-001-dfd-llm-library-specification` § 1.1 maps them. Each keeps its
  wording, and R-01's call file admits a narrower schema language. The stories task-002 serves
  (US-1-04, US-1-05, US-1-10) do not change.

## Not verified in this step

The architect's session did not run Node, so the three rows and the root-level variant of row 1
were **not re-run** here. The rows come from this ADR's Context, which records the reviewer's run at
`45c3e4e`. The causes and line numbers come from reading the installed files cited above with
`sed -n` and `grep -n` in `<trunk checkout>`. The code read is
`git show trunk/task-002-canonical-json-and-the-validator-factories:src/schema.js` (`45c3e4e`).
WingFoil `0.3.2` (`package.json` pin; `npx --no-install wingfoil workflow next
sw-life-cycle-1-plan` ran with it).
