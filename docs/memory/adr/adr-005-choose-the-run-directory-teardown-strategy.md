---
type: adr
format: 1
title: "Choose the run directory teardown strategy"
origin: task-006-the-default-transport
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: adr-005-choose-the-run-directory-teardown-strategy
status: draft
---

## Context

Choose the teardown strategy for `trunk:task-006-the-default-transport`.
`trunk:spec-001-dfd-llm-library-specification` § 6.2 requires removal of each run directory.
`trunk:dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0` defines the approved
Linux acceptance, including containment under moves (C4), preserving outcome delivery when
teardown stops or fails (C5), and ordinary cleanup when handles are unavailable (C6).

Review of task branch commit `1066ba8` found that checking identity synchronously still
leaves a gap between the check and each filesystem mutation. A concurrent writer can move a
directory after the check. The handle can then identify a directory that is no longer in
the run tree. The same check/use split covers permission changes, entry deletion and final
directory removal (`src/transport.js:232–248,279–336`). This recurs after the containment
rejects recorded in `59a9505` and `33f9a6f`; the current finding is from source inspection.

The outcome also waits for teardown to report its first failure (`src/transport.js:350–375`).
A review probe delayed a directory read before returning an I/O error. Both the original
result and the original rejection were pending until that read was released. With the
temporary probe, `npm run test -- test/transport-review-delivery-probe.test.js` exited 1
with 204 passes and two failed outcome-delivery assertions. The probe was removed.

### Options to assess

- Keep the approved cases by designing for exclusive control of the run tree during teardown,
  including the no-handle path. Deliver the run outcome independently of cleanup I/O that
  can stop or fail. Feasibility depends on establishing control over surviving writers and on
  preserving the completion semantics that callers need for ordinary cleanup. This likely
  affects both process supervision and teardown. No end-to-end strategy was verified in review.
- Assess confinement and teardown primitives that enforce the necessary filesystem boundaries,
  with the same independent delivery requirement. Verify that the strategy also handles moved
  directories and final removal, and determine how ordinary artifacts are removed when handles
  are unavailable. This likely costs a platform integration and more tests. Any added dependency
  or change to the specified platform or cleanup guarantee needs explicit approval.

Both options are evaluated against C1–C6 and § 6.2. If either requires changing the
guarantee, state the affected requirements, verify feasibility and estimate work before proposing
that change.
