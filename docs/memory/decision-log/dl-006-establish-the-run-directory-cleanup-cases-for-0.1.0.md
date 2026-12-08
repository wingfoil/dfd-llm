---
type: decision-log
format: 1
title: "Establish the run directory cleanup cases for 0.1.0"
origin: task-006-the-default-transport
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0
status: draft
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
