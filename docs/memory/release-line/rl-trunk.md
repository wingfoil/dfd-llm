---
type: release-line
format: 1
title: "trunk"
version: "trunk"
id: rl-trunk
status: planning
---

## Scope

The only line of `dfd-llm`: the trunk `main` (directive `agent-branches`), from `0.1.0` to `1.0.0`
published on npm. Every release on it has `kind: trunk` and its `scope` equal to its `version`
(directive `release-conventions`; `docs/pack-deviations.md` D5, D6).

**Comes from** the plan of releases of the approved inception (`docs/inception.md` § 5, version 1.0,
approved at `inception.approve`, run `sw-life-cycle-1-plan/frame/1`) and the approved specification
`trunk:spec-001-dfd-llm-library-specification` (`specification.approve`, run
`sw-life-cycle-1-plan/specify/1`); written by `delivery` › `plan-release` of
`trunk:sw-life-cycle-1-plan`.

| Release | Delivers | Stories | Acceptance |
|---|---|---|---|
| `trunk:rel-0.1.0` | a call with one agent (Claude Code); the agent and model chosen per call; the agents' list; the configuration and its check; the types | US-1-01 … US-1-10 | `docs/bootstrap/requirements.md` § 12, 0.1.0 |
| `trunk:rel-0.2.0` | the execution record and persistent sessions, with session-loss recovery inside the two-run budget | US-2-01 … US-2-04 | § 12, 0.2.0 |
| `trunk:rel-0.3.0` | the second agent (Codex) and the response retry, sharing the two-run budget | US-3-01 … US-3-04 | § 12, 0.3.0 |
| `trunk:rel-0.4.0` | the full CLI: `call` (with `--agent`, `--model`), `check`, `models refresh`, `agents` | US-4-01 … US-4-05 | § 12, 0.4.0 |
| `trunk:rel-1.0.0` | the publication on npm (`"private"` removed), the public API of the specification | US-10-01 | § 12, 1.0.0 |

One release is `in-development` at a time: `trunk:rel-0.1.0` first, the others `planning`;
`release-flow` › `next-release` opens the next only once the previous one is released and its
retrospective captured (`docs/pack-deviations.md` D5). The plan changes only through an approved
decision-log (`docs/pack-deviations.md` D10).
