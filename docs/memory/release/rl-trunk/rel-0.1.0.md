---
type: release
format: 1
title: "dfd-llm 0.1.0"
version: "0.1.0"
release-line: "rl-trunk"
kind: "trunk"
scope: "0.1.0"
backlog_committed:     # optional — the count of the release's tasks when its backlog was committed; the baseline later additions are counted against
waves: []              # optional — the release's wave keys, e.g. [w0]; a later wave is appended when the previous one is re-planned
id: rel-0.1.0
status: in-development
---

## Scope

A call with one agent (Claude Code); the agent and the model chosen per call; the agents' list
(`client.agents()`); the configuration and its check; the types. `kind: trunk`, `scope: 0.1.0`:
every task of this release carries `release: "0.1.0"` (directive `release-conventions`).

- **Comes from:** the plan of releases of the approved inception (`docs/inception.md` § 5), on the
  release-line `trunk:rl-trunk`; written by `delivery` › `plan-release` of
  `trunk:sw-life-cycle-1-plan`.
- **Use cases and stories:** UC-1, UC-2, UC-3, UC-4, UC-10 (`docs/inception.md` § 3); US-1-01 …
  US-1-10 (`docs/bootstrap/stories.md`).
- **Specification:** `trunk:spec-001-dfd-llm-library-specification`, § 2–§ 7 with Claude Code, as
  its § 1.2 maps the requirements to this release.
- **Acceptance:** `docs/bootstrap/requirements.md` § 12, 0.1.0: the package and its types (§ 2.2),
  the API of § 3 without `refreshModels` (override and `client.agents()` included), the
  configuration, the form check, the prompt and the two-stage answer check, the availability rule
  and the `agent-version-differs` warning; no record, no sessions, no retry, no CLI; `npm test`
  passes, type checks included; the library prints nothing; a README shows a configuration
  directory, one call, the override and `client.agents()`, and says that the configured version is
  the verified one, not a condition of availability.
- **Inside the release** (`docs/inception.md` § 5): the first task initialises the JavaScript
  project and is the only task with no `needs`; right after it is `done`, a short
  `governance-evolution` sets what the governance lacked (`paths.sources`, `paths.tests`, the
  `types` check, the headless permissions of the new scripts, the project sections of the built-in
  directives); the other tasks need both.

## Scope changes

<!-- One row per task added after the backlog was committed: the task, the element it came from
     (a bug, a decision-log, a review finding), when it was admitted, and the count against
     `backlog_committed`. -->

| Task | From | Admitted at | Count vs backlog_committed |
|---|---|---|---|
