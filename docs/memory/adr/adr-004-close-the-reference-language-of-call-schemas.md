---
type: adr
format: 1
title: "Close the reference language of call schemas"
origin: task-002-canonical-json-and-the-validator-factories
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: adr-004-close-the-reference-language-of-call-schemas
status: accepted
---

## Context

Raised by `refactor (round 6)` of `trunk:task-002-canonical-json-and-the-validator-factories`. Its
round 5 met the stop condition of
`trunk:adr-003-resolve-static-references-to-embedded-call-schema-resources`: five reference forms
outside that ADR's refusals still failed. This is the fourth ADR on the pinned Ajv's differences
from draft 2020-12, after
`trunk:adr-001-resolve-draft-2020-12-dynamic-references-in-standalone-call-schemas`,
`trunk:adr-002-handle-the-json-object-member-names-that-ajv-8.20.0-validates-wrongly` and adr-003.

### The approver's ruling (notice N-025, `docs/notices.md`)

The approver reviewed the subject and allowed one fourth ADR, **the last on the subject**:

- it does not add one more refusal: it replaces the case-by-case refusals with **a closed reference
  language for call schemas**, checked in the existing walk:
  - `$id` only at the root (items 1 and 2 of adr-003 stay);
  - `$ref` only as `#`, or as `#/` followed by a JSON Pointer with `~0` and `~1` escapes and no
    percent sign;
  - no `$anchor` at any position (supersedes item 3 of adr-003: the approver's probe shows that a
    root `$anchor` referenced from a plain `items` subschema does not resolve in Ajv 8.20.0);
  - no member named `$id` in `$defs` or `dependentSchemas`;
- the ADR rests on probes the developer runs and records, since the architect run cannot run Node;
- after it, a form inside that language that Ajv still resolves wrongly is a bug raised through
  `bug-ingest`, not an ADR.

### Probes

Developer, 2026-12-08, in <worktree> at `af61372`, Ajv `8.20.0`: temporary files
`test/zz-tmp-probe.test.js`, run with `npm run test -- test/zz-tmp-probe.test.js`, removed and never
committed. Each schema was compiled by `createCallSchemaValidator().compile` (Ajv with the library's
keywords) and by `compileCallSchema` (the same after the library's walk), unless a row says
otherwise. `S` is `{"type":"string"}`, `N` is `{"type":"number"}`. "As expected" means the verdicts
draft 2020-12 gives for one conforming and one non-conforming instance.

**Forms the language excludes.** Observed the same by both compilers:

| Schema | Observed |
|---|---|
| `{"$anchor":"top","anyOf":[S,{"type":"array","items":{"$ref":"#top"}}]}` | does not compile: `can't resolve reference #top` |
| `{"$anchor":"top","type":"array","items":{"$ref":"#top"}}` (the approver's case), also with a root `$id` | does not compile: `can't resolve reference #top` |
| `{"$ref":"https://json-schema.org/draft/2020-12/schema#meta"}` | does not compile |
| `{"$defs":{"x/not":N,"x":{"not":S}},"$ref":"#/$defs/x%2Fnot"}` | accepts `1`, rejects `"s"` (the wrong member, by RFC 6901 § 6, not re-read) |
| `{"$defs":{"$id":N,"b":S},"$ref":"#/$defs/b"}`, the same nested one `$defs` down, and with `"$id": true` as the member | does not compile: `id.replace is not a function` |
| `{"dependentSchemas":{"$id":S,"b":S},"$ref":"#/dependentSchemas/b"}` | does not compile: `id.replace is not a function` |

A member `$id` in `$defs` or `dependentSchemas` compiled when no `$ref` passed through that map, and
when its value was `false`. A member `$id` in `properties` or `patternProperties`, or `$id` or
`$anchor` in `dependentRequired`, and a member `$anchor` in `$defs` or `properties`, gave the
expected verdicts.

**Inside the language, as expected** (raw compiler, and both where a row was run through both):

- a matrix of `#/<map>/<name>` references over `$defs`, `properties`, `patternProperties` and
  `dependentSchemas`, with names holding spaces, `/`, `~`, non-ASCII and punctuation characters,
  control characters, keyword names and `Object.prototype` member names; and one reference into each
  single-schema and array keyword. Each ran with no root `$id`, an `https:` one, a `urn:` one,
  `entry` and `dir/entry`. 1440 schemas; the only failures are the rows of the next table that name
  `#`, U+2028, U+D800 and `$id`;
- root `$id`s `""`, `#`, `./x`, `../x`, `/x`, `//host/x`, `?q`, `a b`, `HTTP://EX.test/A/../B`;
  recursion through `#`, with and without a root `$id`; chains and recursion through `#/$defs/…`;
  boolean targets; `$ref` beneath `prefixItems` and `dependentSchemas`;
- `$id` and `$anchor` inside `const`, `default` and `examples` values, duplicated or equal to a
  meta-schema's URI included: no effect on compilation or verdicts.

A root `$id` equal to the draft 2020-12 meta-schema's URI does not compile (`already exists`).

**Inside the language, not as expected.** The decision has to say what happens to each:

| Schema or form | Observed |
|---|---|
| `{"$defs":{"a#":S,"a":N},"$ref":"#/$defs/a#"}`, also under `properties`, under `allOf`, and with a root `$id` (`compileCallSchema`) | **wrong verdicts**: rejects `"s"`, accepts `1`. It resolves to the member `a` |
| `{"$defs":{"#":S,"":N},"$ref":"#/$defs/#"}` (`compileCallSchema`) | **wrong verdicts**, the same way |
| a last segment ending in `#`, with no sibling to fall on | does not compile: `can't resolve reference` |
| a segment holding U+2028 or U+2029, at any place in the name; the lone surrogate U+D800 | does not compile: `can't resolve reference` |
| `{"$ref":"#"}` | compiles; validating throws `Maximum call stack size exceeded` |
| `{"$defs":{"a":{"$ref":"#/$defs/a"}},"$ref":"#/$defs/a"}`, and two definitions referring to each other | does not compile: `Maximum call stack size exceeded` |

- The `#` rows follow from the `replace(/#\/?$/, '')` that Ajv applies to a reference (the walk at
  `src/schema.js` lines 208–210 copies it). A `#` inside a name, not at its end, resolved as
  expected. A literal `#` is not allowed in a URI fragment (RFC 3986 § 3.5, not re-read), so refusing
  it in `$ref` would exclude no well-formed reference. That is one refusal beyond the ruled language.
- U+2028 and U+2029 were found by compiling 3120 references over U+0000–U+02FF and a list of
  spacing characters, alone, first, last and inside a name; the only other failures were `#`, alone
  or last. U+D800 comes from the matrix; no other surrogate was run.
- The last two rows are schemas that recurse without consuming the instance. What draft 2020-12
  requires of them was not checked.

**Also seen, for the wording of the language.** `#/` alone is the pointer to the member `""`; the raw
compiler treats it as `#` (validating throws), and the walk's own-member pointer check (adr-002
item 4) refuses it. `#/$defs/v~2` naming a member `v~2` resolves today in both compilers, though
`~2` is no RFC 6901 escape.

### What the language removes from what is accepted today

At `af61372` `compileCallSchema` accepts, and the ruled language refuses: any `$anchor` and
`$ref`s by name; a `$ref` with a URI before the fragment (`entry#/$defs/v`, and every `$ref` to a
draft meta-schema, which adr-002 item 4 names as resolving); `"$ref": ""`; percent-encoded
pointers.

Committed tests that use those forms:

- `test/schema.test.js` (the tester's): `call roots can reuse an id and resolve their own anchor and
  reference` and `a call root keeps its static reference and validates recursive children` (lines
  96–145), and the `$dynamicRef` / `$dynamicAnchor` cases, whose schemas declare an `$anchor` (lines
  147–167). Once this ADR is accepted they need a red amendment;
- `test/schema-regressions.test.js` (the developer's, in the same task): the `$anchor` and
  named-anchor cases and the kept references (lines 174–218), to be rewritten with the
  implementation.

`trunk:spec-001-dfd-llm-library-specification` § 4.3, § 5.1 step 5, § 5.4 and § 14 do not yet carry
the amendments adr-001, adr-002 and adr-003 announce, so this ADR's amendment can state the final
language once.

## Decision

**A call schema references only within itself, by JSON Pointer, in a closed language the walk
checks.** The case-by-case refusals of adr-003 go. In their place are the rules below, in the walk
`checkCallSchema` already runs before compiling (`src/schema.js` at `af61372`). They apply at every
schema position of `input.state`, `input.parameters`, `result.schema`, `result.state` and
`error.schema`, whether a reference reaches it or not. A schema that breaks one is
`schema-invalid` (§ 5.1 step 5), and the message names the keyword, its value and its position.

1. **`$id` only at the root, naming no `Object.prototype` member.** Items 1 and 2 of adr-003, kept
   as they are.
2. **No `$anchor`, at any position.** This supersedes item 3 of adr-003. It covers the approver's
   case and the first two rows the Context excludes: a root `$anchor` that a subschema references
   does not resolve.
3. **`$ref` is `#`, or `#` followed by a JSON Pointer written as a URI fragment with no percent
   sign.** Its value must match

   ```
   ^#(/([A-Za-z0-9._!$&'()*+,;=:@?-]|~[01])*)*$
   ```

   Each segment is made of the characters RFC 3986 § 3.5 allows unescaped in a fragment (unreserved,
   sub-delims, `:`, `@`, `?`), less `%`, and holds `~` only as `~0` or `~1` (RFC 6901 § 3). Not
   re-read in this step. The pointer then has to resolve through own members and schema positions,
   as adr-002 item 4 already checks. That check refuses `#/` alone (the member `""` of the root is no
   keyword), so the rule needs no case for it.
4. **No member named `$id` in `$defs` or `dependentSchemas`.** This sits in the walk next to the
   `__proto__` member check of adr-002, whether a reference passes through the map or not.
5. **No reference cycle that consumes no part of the instance.** Picture the graph whose edges go
   from a schema position to its `$ref` target and to its in-place subschemas (`allOf`, `anyOf` and
   `oneOf` items, `not`, `if`, `then`, `else`, `dependentSchemas` members). That graph has no cycle.
   Since in-place edges go strictly deeper, every such cycle passes through a `$ref`. Examples:
   `{"$ref":"#"}`, `{"anyOf":[S,{"$ref":"#"}]}`, and the self-referring and mutually referring
   `$defs` rows. Recursion through `items`, `prefixItems`, `properties`, `patternProperties`,
   `additionalProperties`, `contains`, `propertyNames` or `unevaluatedItems` stays allowed.

**What the reading of rule 3 settles.** The ruling gives "`#/` followed by a JSON Pointer with `~0`
and `~1` escapes and no percent sign". There are two ways to read it:

- **Literal:** any character in a segment except `%`. This leaves inside the language the forms the
  Context found not as expected: a segment ending in `#` (wrong verdicts or no compilation), U+2028,
  U+2029, the lone surrogate U+D800, and `~2`. Each would need either one more refusal, which the
  ruling excludes, or a bug against a known Ajv behaviour with no fix in view.
- **As a URI fragment (chosen):** draft 2020-12 makes `$ref` a URI-reference (Core § 8.2.3.1, not
  re-read), and a JSON Pointer inside a URI fragment escapes what a fragment does not allow (RFC 6901
  § 6, not re-read). With percent signs excluded, nothing can be escaped, so a segment holds only
  fragment characters. One character class settles every observed failure, with no separate case:
  `#` (wrong verdicts), U+2028 and U+2029 and U+D800 (no compilation), and `~2` (no RFC 6901
  escape). Every `$ref` it refuses is either one draft 2020-12 already does not admit (not a
  URI-reference) or one that needs a percent sign. It also refuses references to names that hold a
  space, a non-ASCII character, a control character, or one of `"`, `<`, `>`, `\`, `^`, the
  backtick, `{`, `|`, `}`, `[`, `]`, which the probes showed resolving today. Such a name can still
  be declared. Only a pointer to it is refused, and the author renames the definition or moves the
  subschema into `$defs` under a name in the class.

**Why rule 5.** The ruling does not name it, and it is the one rule here outside the four ruled.
These schemas are not "resolved wrongly". Draft 2020-12 calls infinite recursion of this kind
undefined behaviour that schemas should not use (Core § 9.4.1, not re-read), so no verdict exists to
expect and `bug-ingest` has nothing to compare against. Left in, `{"$ref":"#"}` passes the form check
and then throws `RangeError: Maximum call stack size exceeded` from the answer check (§ 6.3) at every
call, outside the library's error contract. The other rows fail compilation with that message rather
than a named cause. The approver rules on rule 5 by accepting this ADR. If they reject it, the
alternative is to leave these schemas to Ajv and catch the `RangeError` in the answer check as a
library defect. That needs its own error path in § 6.3, which costs more and is less clear than a
refusal at load.

**After this ADR,** a `$ref` the language admits that Ajv 8.20.0 resolves other than draft 2020-12
specifies is a bug raised through `bug-ingest`, not an ADR (the approver's ruling). A root `$id`
equal to a meta-schema URI Ajv ships stays refused by Ajv's own `already exists` error. That is a
refusal with a message, not a wrong verdict, so it needs no rule.

**In the walk** (the developer's Design, sketched here only to check feasibility):

- `$anchor` moves from `keywordKinds` to `refusedKeywords`. `anchorlessKeywords`, the `anchors` set
  and the name branch of `fragmentResolves` go. The `addKeyword('$anchor')` of
  `createCallSchemaValidator` can go as well, since no `$anchor` reaches Ajv any more.
- Each `$ref` string is tested against the expression above before it is resolved. The branch for
  `validator.schemas` (meta-schema URIs) and the `decodeURIComponent` of `fragmentResolves` go:
  there is no URI before the fragment and no percent sign.
- The map check refuses a member `$id` in `$defs` and `dependentSchemas`.
- The walk records each schema position's in-place children and its `$ref` target, the target
  being what `fragmentResolves` reaches. A depth-first search over those edges then refuses a cycle,
  naming the `$ref` that closes it.

**The specification is amended once, with the final language** (spec-001 does not yet carry
adr-001 … adr-003). Once this ADR is accepted, `trunk:spec-001-dfd-llm-library-specification` is
amended through `memory amend`:

- § 4.3: "any JSON Schema draft 2020-12" becomes "any JSON Schema draft 2020-12 within the call schema
  language of § 5.1 step 5".
- § 5.1 step 5: state the call schema language in one list:
  - adr-001: no `$dynamicRef` or `$dynamicAnchor`;
  - adr-002: no `unevaluatedProperties`; no member `__proto__` in a schema map; pointer references
    through own members and schema positions;
  - this ADR: rules 1–5.

  Each comes with its tests. For this ADR: each excluded row of the Context; `$anchor` at the root,
  in `$defs` and in `items`; a `$ref` with a URI before `#`, and `""`; `%2F`; `#` at the end of a
  segment and inside one; U+2028; a space; `~2`; `#/`; a member `$id` in each of the two maps, with
  no reference through it; the two cycle rows and `{"anyOf":[S,{"$ref":"#"}]}`. Controls that compile
  with the expected verdicts: every character of the class in a segment, `~0` and `~1`, recursion
  through `#` beneath `items`, chains through `$defs`, references into each schema keyword, root
  `$id`s from the Context's list, and two roots with the same `$id`.
- § 5.4: the identifiers never rewritten become `$id` and `$ref`. "Two components may declare the
  same `$id`" concerns root `$id`s, the only ones there are.
- § 14: one row noting that the call schema language is adr-001 … adr-004's, not a choice the
  specification settles.

## Checks (directive `adr-bounds`)

- **Against the specification.** This ADR narrows § 4.3 and rewrites § 5.1 step 5 and § 5.4 as
  listed. Nothing is widened. No issue code is added (`schema-invalid` exists, § 5.3), and no option
  or dependency, so § 2.1 does not change. No identifier is rewritten (§ 5.4). The library's own
  meta-schemas and envelope (§ 4.4, § 6.3) are not call schemas, so the language does not apply to
  them. It removes the forms listed in "What the language removes" above, plus pointers outside the
  character class and in-place cycles. The approver rules on these removals, and on the reading of
  rule 3 and on rule 5, by accepting this ADR.
- **Feasibility.** Rules 1–4 are checks of one node or one string in the existing `visit`. Rule 5 is
  a graph built from what `visit` and `fragmentResolves` already walk, plus one depth-first search
  per schema, linear in its positions. Every observed form, both the excluded ones and the ones not
  as expected, is a developer's probe at `af61372` (Context). The Decision rests on those probes. The
  rules' effect on them is read, not run (see below). If a control of § 5.1 step 5 fails once the
  rules are in, it is a bug through `bug-ingest`, not a fifth ADR.
- **Cost.** No new task. The work goes into the refactor rework of
  `trunk:task-002-canonical-json-and-the-validator-factories`: the walk's rules, the removal of
  adr-003 item 3 and of the meta-schema branch, and their tests. The tester amends the red tests of
  `test/schema.test.js` the Context lists, and the developer rewrites the cases of
  `test/schema-regressions.test.js`. `trunk:task-003-the-two-stage-answer-check` and
  `trunk:task-004-the-configuration-and-its-form-check` get the language through the shared compiler,
  and the form check asserts it in its Cases. One specification amendment covers adr-001 … adr-004.
  Tokens: no live call.
- **The subject's count.** This is the fourth ADR on the pinned Ajv's differences from draft
  2020-12, raised with the approver's leave (N-025) as the last on the subject. Any later difference
  inside the language is a bug.

## Consequences

- A configuration whose call schemas use `$anchor`, a `$ref` other than `#` or `#/…` within the
  class, a member `$id` in `$defs` or `dependentSchemas`, or an in-place reference cycle fails
  `checkConfig` and `createClient` with `schema-invalid`, and the message names the cause. Before
  this, depending on the form, it compiled with wrong verdicts (`a#`), failed with Ajv's
  unresolved-reference message, failed with `id.replace is not a function` or `Maximum call stack
  size exceeded`, or threw at validation (`{"$ref":"#"}`).
- References between schemas are by JSON Pointer only. A schema written with named anchors, or one
  referencing a draft meta-schema, has to be rewritten.
- Widening the language, for example to anchors or percent-encoded pointers, takes a new ADR with
  evidence that the pinned validator, or a correction of it, resolves the added forms as draft
  2020-12 specifies.
- Requirements: R-01 (the call file, § 4), R-03 (the form check, § 5) and R-04 (the answer check,
  § 6.3), as `trunk:spec-001-dfd-llm-library-specification` § 1.1 maps them. Their wording stays,
  and R-01's call file admits a narrower schema language. The stories task-002 serves (US-1-04,
  US-1-05, US-1-10) do not change.

## Not verified in this step

The architect's session runs no Node, so no row and no rule was run here. The observed behaviour is
the developer's probes recorded in the Context (2026-12-08, `af61372`, Ajv 8.20.0). The rules'
effect on those rows is read, not run. In particular, nobody has run whether every character of the
class resolves in Ajv 8.20.0: the probes covered "punctuation characters" as a group. The tests
of § 5.1 step 5 above cover each character. The walk was read with `git show af61372:src/schema.js`
in `<trunk checkout>`. RFC 3986, RFC 6901 and JSON Schema Core draft 2020-12 are cited from
memory, not re-read. The step was read with `npx --no-install wingfoil workflow next
sw-life-cycle-1-plan` (WingFoil as `package.json` pins it).
