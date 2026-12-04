---
type: release
format: 1
title: "dfd-llm 0.2.0"
version: "0.2.0"
release-line: "rl-trunk"
kind: "trunk"
scope: "0.2.0"
backlog_committed:     # optional — the count of the release's tasks when its backlog was committed; the baseline later additions are counted against
waves: []              # optional — the release's wave keys, e.g. [w0]; a later wave is appended when the previous one is re-planned
id: rel-0.2.0
status: planning
---

## Scope

The execution record and persistent sessions, with session-loss recovery inside the two-run
budget. `kind: trunk`, `scope: 0.2.0`: every task of this release carries `release: "0.2.0"`
(directive `release-conventions`).

- **Comes from:** the plan of releases of the approved inception (`docs/inception.md` § 5), on the
  release-line `trunk:rl-trunk`; written by `delivery` › `plan-release` of
  `trunk:sw-life-cycle-1-plan`. Opened by `release-flow` › `next-release` once `trunk:rel-0.1.0` is
  released and its retrospective captured (`docs/pack-deviations.md` D5).
- **Use cases and stories:** UC-5, UC-6 (`docs/inception.md` § 3); US-2-01 … US-2-04
  (`docs/bootstrap/stories.md`).
- **Specification:** `trunk:spec-001-dfd-llm-library-specification`, § 8 and § 9.
- **Acceptance:** `docs/bootstrap/requirements.md` § 12, 0.2.0: § 8 and § 9 with their tests, the
  record's `agentVersion` included, session-loss recovery inside the two-run budget and its
  boundary cases without retry; the README documents the record and sessions.

## Scope changes

<!-- One row per task added after the backlog was committed: the task, the element it came from
     (a bug, a decision-log, a review finding), when it was admitted, and the count against
     `backlog_committed`. -->

| Task | From | Admitted at | Count vs backlog_committed |
|---|---|---|---|
