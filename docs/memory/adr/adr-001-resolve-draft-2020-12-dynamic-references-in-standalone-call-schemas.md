---
type: adr
format: 1
title: "Resolve draft 2020-12 dynamic references in standalone call schemas"
origin: task-002-canonical-json-and-the-validator-factories
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: adr-001-resolve-draft-2020-12-dynamic-references-in-standalone-call-schemas
status: draft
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
