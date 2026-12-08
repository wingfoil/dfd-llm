---
type: decision-log
format: 1
title: "Establish the run directory cleanup cases for 0.1.0"
origin: task-006-the-default-transport
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0
status: in-discussion
---

## Context

Which run directory cleanup cases must release 0.1.0 pass before
`trunk:task-006-the-default-transport` can be accepted? The specification requires a fresh
directory per run and its removal afterwards (`trunk:spec-001-dfd-llm-library-specification`
§ 6.2 step 3 and § 7.1). It does not name supported platforms or set expectations for a tree
that changes during teardown. The task's two reviews rejected the same cleanup surface, first
for leaving artifacts under read-only directories and then for permission repair that could
traverse outside the run tree. The `review` phase of `.wingfoil/workflows/custom/dev-loop.yaml`
calls for the approver to establish the cases at this point.

At `807bbe3`, `src/transport.js:177–188,242–245` falls back to path-based removal without
permission repair when Linux directory handles are unavailable. A probe on Linux verified that
this fallback leaves an artifact in a read-only subdirectory after both callback success and
callback rejection. Both cases passed using the native Linux path. On that path a handle pins a
directory's identity, but `src/transport.js:198–229` continues to empty a directory if it is
moved after opening. The final removal at `src/transport.js:247–251` also uses the current name.
Those filesystem safety findings come from source inspection. The fallback itself was simulated
on Linux, and behavior on other platforms and during concurrent moves was not measured.

## Options

- Require cleanup of ordinary and permission-restricted run artifacts after success, failure,
  timeout and rejection in every supported runtime. Include symbolic links, changed directory
  names and environments without directory handles in the acceptance cases. When the run's
  ownership or containment cannot be verified, require teardown to stop operating on that part of
  the tree and preserve the original result or error. This requires a safe teardown strategy for
  each supported environment and tests for each strategy. Feasibility outside the tested Linux
  environment is unverified.
- Establish the initial acceptance cases in a documented runtime environment where the required
  safeguards can be verified. Apply the same restrictions on operating outside the run tree.
  This reduces immediate verification work and leaves other environments to a later decision.
  Any change to public platform support or the specified cleanup guarantee goes through an ADR.

## Decision

<!-- What was decided, by whom, and the consequences. -->

**Proposed** by the product-owner (Claude Opus): **the second option**, with the cases C1 … C6
below. It holds only once the approver approves this decision-log, and the approval covers C1 … C6
and the consequences together. To change one point, reject with the reason.

- **Why the second option:** `trunk:spec-001-dfd-llm-library-specification` § 6.2 step 3 asks
  for a new empty directory per run, "removed afterwards", and names no platform; § 12 sets the
  0.1.0 acceptance without one. `package.json` declares only `engines.node: ">=22.12.0"`. The
  only environment where the safeguards were measured is Linux (Execution Notes, "Raised in
  review"). The first option would make 0.1.0 depend on teardown strategies whose feasibility is
  unverified; the second keeps the same safety rule and leaves the other environments to a later,
  evidenced decision.

### The environment of the cases

Linux, with a Node.js that `package.json` `engines` admits, on the transport's native
directory-handle path. The cases say what the default transport must do there; they claim no
support for, and exclude no, other environment. Nothing in `README.md` or the types states a
supported platform as a result of this decision-log: such a statement, or any change of the
cleanup guarantee of § 6.2, goes through an ADR (directive `adr-bounds`).

### The cases

The run tree is the directory created for one run and what the run created inside it.

- **C1 — ordinary artifacts.** Files and nested directories the run created are removed, and the
  run directory with them, after each of: the callback resolving (success), the agent exiting
  non-zero (failure), the call's timeout, and the callback rejecting.
- **C2 — permission-restricted artifacts.** In the same four outcomes, read-only files and
  read-only (including non-searchable) subdirectories the run created are removed. A permission is
  changed only on an entry whose identity was verified to be inside the run tree when it was
  opened.
- **C3 — symbolic links.** A symbolic link in the run tree is removed as a link. Its target,
  inside or outside the run tree, is never followed, emptied, removed or changed in permissions.
- **C4 — a tree that changes during teardown.** When a directory of the run tree is renamed or
  moved after teardown opened it, or the run directory's own name no longer resolves to the
  directory that was created, teardown stops operating on that part of the tree: it does not empty
  it, does not change its permissions and does not remove by the current name. What remains there
  is accepted in this case only.
- **C5 — the outcome is preserved.** A teardown that stops (C4) or fails never replaces, wraps or
  delays the run's result or error, and prints nothing (§ 12: "the library prints nothing").
- **C6 — no directory handles.** When the transport cannot obtain directory handles, it never
  operates outside the run tree and never changes a permission it cannot tie to a verified entry
  (C2, C3, C4); C5 holds. C1 holds. Read-only artifacts left in this mode (the probe's residue,
  Execution Notes) are accepted for 0.1.0; whether this mode can occur in the environment above is
  unverified and is recorded as a point for the next decision on environments, not as a defect of
  `trunk:task-006-the-default-transport`.

### Consequences

- The tester writes the failing tests of C1 … C6 in a red round on the task's branch, from this
  decision-log and the specification, never from the code (directive `release-conventions`,
  "Red"); C6 is exercised by simulating the absence of handles, as the review probe did. The
  developer then makes them pass in green.
- The reviewer judges the run directory cleanup of `trunk:task-006-the-default-transport`
  against C1 … C6 only; a cleanup defect outside them goes to `bug-ingest` (directive
  `release-conventions`, "Cases"), not to a further review round.
- Other environments, and C6's residue, wait for a later decision-log or ADR backed by
  measurements there.

### Evidence of the capture

Claude Opus (product-owner), 2026-12-08, in <trunk checkout>: read
`docs/memory/tech-spec/spec-001-dfd-llm-library-specification.md` § 6.2 (lines 556–569), § 6.4
(lines 609–613, 638–639) and § 12 (lines 1080–1088); read `package.json` (`engines.node`, line 9);
read `.wingfoil/directives/custom/release-conventions.md` lines 64–74. The source locations and the
probe results in Context come from the reviewer's notes below and were not re-run in this step.

## Execution Notes

### Raised in review

Codex (`gpt-6.2-sol`), 2026-12-08. In <trunk checkout>,
`npx --no-install wingfoil memory history task-006-the-default-transport` showed cleanup rejects
at `122fdc9` and `59a9505`. The `memory search cleanup`, `memory search transport` and
`memory search platform` queries through `npx --no-install wingfoil` found no existing ruling on
the cleanup cases. In <worktree>, `npm test` exited 0 with 182 passes. With a temporary probe,
`npm run test -- test/transport-review-round3.test.js` exited 1 with 184 passes and two failed
cleanup assertions. Both failures were on the simulated fallback. The probe restored permissions,
removed its artifacts and was removed from the worktree.
