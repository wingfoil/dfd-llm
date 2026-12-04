---
type: release
format: 1
title: "dfd-llm 1.0.0"
version: "1.0.0"
release-line: "rl-trunk"
kind: "trunk"
scope: "1.0.0"
backlog_committed:     # optional — the count of the release's tasks when its backlog was committed; the baseline later additions are counted against
waves: []              # optional — the release's wave keys, e.g. [w0]; a later wave is appended when the previous one is re-planned
id: rel-1.0.0
status: planning
---

## Scope

The publication on npm (`"private"` removed), with the public API of the specification.
`kind: trunk`, `scope: 1.0.0`: every task of this release carries `release: "1.0.0"` (directive
`release-conventions`).

- **Comes from:** the plan of releases of the approved inception (`docs/inception.md` § 5), on the
  release-line `trunk:rl-trunk`; written by `delivery` › `plan-release` of
  `trunk:sw-life-cycle-1-plan`. Opened by `release-flow` › `next-release` once `trunk:rel-0.4.0` is
  released and its retrospective captured (`docs/pack-deviations.md` D5).
- **Use cases and stories:** UC-10 (published) (`docs/inception.md` § 3); US-10-01
  (`docs/bootstrap/stories.md`).
- **Specification:** `trunk:spec-001-dfd-llm-library-specification`, § 3, § 4, § 8 and § 10 as the
  public API.
- **Acceptance:** `docs/bootstrap/requirements.md` § 12, 1.0.0: published on npm right after 0.4.0
  (`private` removed), with the public API of § 3, § 4, § 8 and § 10 unchanged except by accepted
  ADRs, under the Elastic License 2.0 (`LICENSE`, `"license": "Elastic-2.0"`); the README calls the
  library source-available, never open source. A legal reading of the licence precedes the
  publication (`docs/inception.md` § 6, § 8).

## Scope changes

<!-- One row per task added after the backlog was committed: the task, the element it came from
     (a bug, a decision-log, a review finding), when it was admitted, and the count against
     `backlog_committed`. -->

| Task | From | Admitted at | Count vs backlog_committed |
|---|---|---|---|
