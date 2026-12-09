---
type: adr
format: 1
title: "Choose the identity policy for run directory teardown fallback"
origin: task-006-the-default-transport
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: adr-006-choose-the-identity-policy-for-run-directory-teardown-fallback
status: draft
---

## Context

<!-- Why this adr exists. origin: the id of the element whose step raised it ("" when none). -->

Choose how teardown for `trunk:task-006-the-default-transport` retains and verifies
directory identity when acquiring a handle succeeds in part. This is the second
rejection for the same fallback cause after review round 7 (park commit `1465eab`).
`trunk:adr-005-choose-the-run-directory-teardown-strategy` point 5 requires
teardown to leave entries whose identities have changed, while
`trunk:dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0` C6 requires
cleanup of ordinary artifacts when handles cannot be obtained. ADR point 3 makes
the observer report whether the run directory is gone.

At `8c79282`, `src/transport.js:212–227,294–308,344–371` combines several
acquisition outcomes. If the opened handle cannot report its identity, the root
and nested callers fall back to the current name. If the identity is available
and the handle cannot be used for traversal, the nested caller checks the known
identity only for a directory. The non-directory path can unlink a replacement.
The same traversal setup failure closes a root handle that could otherwise report
the original directory's link count. The observer then loses that evidence at
`src/transport.js:400–418`.

### Options to assess

- Capture the named entry's identity before opening it and retain that identity
  for every fallback and mutation. Compare any opened handle or later name with
  it. This would add a metadata read to acquisition and reuse the existing
  asynchronous identity checks. Assess traversal and status separately, so a
  root handle that can report its identity can still establish removal when
  it cannot be used for traversal.
- Distinguish an unavailable handle from an opened handle whose identity is
  unknown. Use name-based cleanup for the first case and stop at the second.
  Keep the identity check for every kind of replacement and retain an available
  root status handle until teardown ends. Assess how to keep C6's ordinary
  cleanup guarantee when teardown's metadata reads fail.

Both options are scoped to `trunk:spec-001-dfd-llm-library-specification` § 6.2,
C1–C6 as read by the accepted ADR, and the task's internal observer. They use
the existing filesystem API, with no proposed changes to exports or dependencies.
The likely cost is one update to acquisition and traversal, a red amendment for
the relevant fallback cases, and a review. The relative cost and behaviour under
filesystem errors remain unverified. This is the second ADR on run directory
teardown, after `trunk:adr-005-choose-the-run-directory-teardown-strategy`.

### Review evidence

`git show --format=fuller 8c79282 -- src/transport.js` and
`rg -n 'hold\(|nameIdentity\(|\.stat\(|\.verify\(|\.change\(|unlink\(|rmdir\(|isDeleted\(' src/transport.js`
show the acquisition, fallback, mutation and status paths. The findings come from
source inspection. `npm test` exited 0 with 207 passed and 0 failed or skipped.
`npm run typecheck` exited 0.
