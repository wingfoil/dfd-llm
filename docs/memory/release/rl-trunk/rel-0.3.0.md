---
type: release
format: 1
title: "dfd-llm 0.3.0"
version: "0.3.0"
release-line: "rl-trunk"
kind: "trunk"
scope: "0.3.0"
backlog_committed:     # optional — the count of the release's tasks when its backlog was committed; the baseline later additions are counted against
waves: []              # optional — the release's wave keys, e.g. [w0]; a later wave is appended when the previous one is re-planned
id: rel-0.3.0
status: planning
---

## Scope

The second agent (Codex) and the response retry, sharing the two-run budget. `kind: trunk`,
`scope: 0.3.0`: every task of this release carries `release: "0.3.0"` (directive
`release-conventions`).

- **Comes from:** the plan of releases of the approved inception (`docs/inception.md` § 5), on the
  release-line `trunk:rl-trunk`; written by `delivery` › `plan-release` of
  `trunk:sw-life-cycle-1-plan`. Opened by `release-flow` › `next-release` once `trunk:rel-0.2.0` is
  released and its retrospective captured (`docs/pack-deviations.md` D5).
- **Use cases and stories:** UC-3 (Codex), UC-7 (`docs/inception.md` § 3); US-3-01 … US-3-04
  (`docs/bootstrap/stories.md`).
- **Specification:** `trunk:spec-001-dfd-llm-library-specification`, § 7.3 and § 6.4, with the
  boundary cases of § 9.
- **Acceptance:** `docs/bootstrap/requirements.md` § 12, 0.3.0: Codex (§ 7.3) with its verified
  profile and unknown-session recognition, and the response retry (§ 6.4) with every boundary case
  of § 9; one fixture call passes through both agents; the README documents choosing Codex and its
  login.

## Scope changes

<!-- One row per task added after the backlog was committed: the task, the element it came from
     (a bug, a decision-log, a review finding), when it was admitted, and the count against
     `backlog_committed`. -->

| Task | From | Admitted at | Count vs backlog_committed |
|---|---|---|---|
