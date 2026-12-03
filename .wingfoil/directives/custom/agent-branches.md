---
id: agent-branches
name: agent-branches
type: directive
kind: custom
format: 1
title: "The trunk, the worktrees and the ids"
---

# The trunk, the worktrees and the ids

Precedence: governance

**Version:** 1.0 · **Date:** 2026-12-03 · **Source:** docs/bootstrap/bootstrap.md § 4, § 5

- **The trunk** `main` is the only line: specification, governance and the library's code. The
  agent that verifies is never the agent that writes: Claude (Opus, Sonnet) specifies and
  implements, Codex writes the failing tests, checks the release and reviews (`dna.yaml`
  `team.agents`).
- **The runner pushes**, never the agent.
- **Task branches** are `trunk/<id>` (`trunk/task-3-load-config`), **one worktree per task**, cut
  from `main` only once the task's `needs` are all `done` (`dev-loop` holds the task in backlog
  until then); `main` is never merged into a task branch before then.
- **The merge is done from the trunk's checkout, never inside the task's worktree**: rebase the task
  branch onto `main` on an integration branch, run the tests, fast-forward `main`, delete the
  integration branch. On a conflict or a failing test, abort, return the checkout to `main` and
  stop with the reason. The checkout always ends on `main`.
- **The checkout** holds `main` and the task branches only: WingFoil counts WIP limits and ids on
  every local and remote-tracking branch.
- **Ids are cited as `trunk:<id>`** in every report, notice, review and commit message
  (`trunk:task-12`, `trunk:sw-life-cycle-1-plan`). An id is unique when it is created: an element
  is created from an up-to-date checkout and pushed at once.
- **Governance changes run through `governance-evolution`** only. A task never edits `.wingfoil/`,
  `AGENTS.md`, `CLAUDE.md`, `config/` or the directives.
