---
type: adr
format: 1
title: "Close the reference language of call schemas"
origin: task-002-canonical-json-and-the-validator-factories
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: adr-004-close-the-reference-language-of-call-schemas
status: draft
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
