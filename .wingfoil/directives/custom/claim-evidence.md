---
id: claim-evidence
name: claim-evidence
type: directive
kind: custom
format: 1
title: "Claims carry their evidence"
---

# Claims carry their evidence

Precedence: governance

**Version:** 1.0 · **Date:** 2026-12-03 · **Source:** docs/bootstrap/bootstrap.md § 8; extends `claim-sources` to what an agent reports about its own work

- "Done", "passes", "fixed", "matches" are claims: each names the **exact command** run in this
  session and its result (exit code, counts), as `npm test` → exit 0, 42 passed, or the file and
  line that shows it. A claim without it is written as not verified.
- A claim about an element cites it as `trunk:<id>` (directive `agent-branches`).
- A claim about an agent CLI, a model or WingFoil names the version it was checked on
  (`claude --version`, `codex --version`, `npx wingfoil --version`). A fact about agents, models or
  tools not checked against its source is marked `unverified` until it is.
- A reviewer re-runs the evidence, never takes it from the author.
- The measures of docs/bootstrap/bootstrap.md § 8 are read from the run records, Memory and git,
  each cited.
- A report, a review or a notice never says done, passed or fixed without that evidence; a step's
  Execution Notes hold the commands and their evidence (directive `release-conventions`).
