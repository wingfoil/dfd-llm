---
type: decision-log
format: 1
title: "Bound the review rejects of 0.1.0 to the declared inputs and the named cases"
origin: task-009-one-call-input-override-run-and-outcome
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: dl-008-bound-the-review-rejects-of-0.1.0-to-the-declared-inputs-and-the-named-cases
status: in-discussion
---

## Context

Which review findings may reject a task of release 0.1.0, and which go to `bug-ingest` instead?
The reviews converge slowly when a round finds a new defect by feeding a value that no declared
input can carry, or by injecting a fault that no document names. Each such finding is defensible,
but each fix opens the next one, and the line halts after two rejects (directive `runner`).

Evidence (in <trunk checkout>, `git log --format=%h --grep='park <task>'` and the runner's notices):

- `trunk:task-006-the-default-transport`: 8 review parks, 3 halts (N-030, N-032, N-034) and two
  ADRs on its teardown (`trunk:adr-005-choose-the-run-directory-teardown-strategy`,
  `trunk:adr-006-choose-the-identity-policy-for-run-directory-teardown-fallback`). Rounds 6 to 8
  were found with simulated `EMFILE` on one nested open, a held `close`, and a `handle.stat` that
  rejects after `open` succeeded (`7479fe3`, `1465eab`, `b46fc47`).
- `trunk:task-009-one-call-input-override-run-and-outcome`: 4 review parks, 2 halts (N-041,
  N-042). Round 3 (`4ed94ec`) used a function as the override, a symbol as the model and a function
  in an extra key; round 4 (`32aec21`) a transport that rejects with an object of null prototype.
  The public types (the declarations `npm run build:types` writes to `types/`) declare none of these values.
- By contrast, the findings of `trunk:task-004-the-configuration-and-its-form-check` (`73818e4`,
  `769eb06`) and `trunk:task-008-agent-availability-resolution-and-the-version-warning`
  (`fae7771`, `ac16649`) concern declared inputs or named cases, and each was fixed in one round.

`trunk:dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0` already bounded one surface this
way ("a cleanup defect outside them goes to `bug-ingest`"); this decision-log asks the same for
every review of the release.

## Options

- **A. Keep as now:** every defect a review finds is a reject. Costs: rounds and halts as above on
  the remaining tasks (`trunk:task-009-one-call-input-override-run-and-outcome`,
  `trunk:task-010-the-client-its-errors-and-the-exports`,
  `trunk:task-011-the-type-test-and-the-readme`). Gives: every finding is fixed before the task
  is done.
- **B. Bound the rejects to the declared inputs and the named cases;** the other findings become
  bugs. Costs: some defects outside the declared inputs ship in 0.1.0 as open bugs, triaged by the
  tech-lead and planned like any bug. Gives: a review converges on what the release promises, and
  nothing found is lost.
- **C. Cap the rounds** (after a number of rejects the task is accepted with its findings as bugs).
  Costs: the cap is arbitrary and also drops findings on declared inputs. Gives: a bound on time.

## Decision

**Proposed** by the product-owner (Claude Opus, in the approver's session): **option B.** It holds
only once the approver approves this decision-log; the approval covers the points below together.

1. **Scope.** Every review of a task of release 0.1.0 from the approval on, the tasks in review or
   in progress included. Fixes already made stay.
2. **What rejects.** A review rejects a task only for:
   - a requirement of its Acceptance, its Cases or a section of
     `trunk:spec-001-dfd-llm-library-specification` it implements, not met for **declared inputs**:
     values of the types the specification and the public declarations (`npm run build:types`, `types/`) give (for the
     configuration, what its schemas admit; for a call, the state, parameters and override its
     types declare; for the transport and the adapters, the results and errors their contracts
     specify);
   - a case that a section of the specification, an accepted ADR, an approved decision-log or the
     task's Cases names, the conditions it names included (C6's absence of handles, adr-005's
     quiescent tree, adr-006's four fallback cases);
   - a failing bound check, command, version or lockfile check, or a directive the reviewer applies
     (directive `project-code-review`).
3. **What goes to `bug-ingest`.** A defect found only with a value outside the declared inputs (a
   function, a symbol or a `BigInt` where a JSON value or a string is declared, an object of null
   prototype or another non-`Error` value thrown where the contract specifies an `Error`, an input
   changed while the call is pending, when no document names that case), or with a fault injected
   that no document names. The reviewer records the finding and its probe in the task's Execution
   Notes and raises it through `bug-ingest`; it does not reject on it. The tech-lead triages the
   bug; a bug planned into 0.1.0 is fixed through its own task.
4. **Security is not narrowed.** A finding under a security directive (`security-secrets`,
   WingFoil's `security`), or one that lets the library act outside the run tree or leak a secret
   for declared inputs, still rejects. This decision-log loosens no directive of a higher class.
5. **Doubt.** When the reviewer cannot tell whether an input is declared, the finding is a reject
   and the review note says which type it read; the developer may answer with the declaration.

**Consequences:** the remaining reviews of 0.1.0 converge on what the release promises; findings
outside it are kept as bugs, visible in the open bugs list. The retrospective of 0.1.0 counts the
bugs raised under point 3 and whether the bound should change for 0.2.0.

## Execution Notes

Raised by the product-owner in the approver's session after N-042, the second halt of
`trunk:task-009-one-call-input-override-run-and-outcome`. Evidence read: the park commits above
(`git log --grep='park task-00[4689]'`) and the notices N-030 … N-042 in `docs/notices.md`.
