---
id: wingfoil-cli
name: wingfoil-cli
type: directive
kind: custom
format: 1
title: "Always the pinned WingFoil CLI"
---

# Always the pinned WingFoil CLI

Precedence: governance

**Version:** 1.0 · **Date:** 2026-12-03 · **Source:** docs/bootstrap/bootstrap.md § 2, § 9, § 10

- Always the CLI pinned in `package.json` (`wingfoil` `0.3.2`, exact), run as `npx wingfoil …` from
  the repository root, after `npm ci`. Never a global `wingfoil`, never `npx wingfoil@<other>`.
  WingFoil stays at `0.3.2` up to `1.0.0` included; changing the pin is a governance change.
- Before a step, read it with `npx wingfoil workflow next`; when a step creates an element, pass
  `--workflow` and `--step` (directive `cli-only-writes`).
- Reads WingFoil says are "as committed at HEAD" see only committed files: commit before checking a
  configuration change.
- What WingFoil 0.3.2 does not do, and who does it here:
  - `agent execute` launches agents only interactively: the runner launches them headless;
  - it validates and shows `checks:` bindings but runs none: the runner runs them;
  - it validates `distinct_from` but `workflow finalize` does not enforce it: the runner does;
  - `memory add --set` takes only path or id tokens: custom fields are written in the draft;
  - WIP limits and ids are counted on every local and remote-tracking branch: the trunk's
    checkout holds `main` and the task branches only (directive `agent-branches`).
- **A governance change keeps the configuration's rules** (docs/bootstrap/bootstrap.md § 9):
  1. a step's `produces` names a file or an element, never a directory, and no placeholder file
     sits in a directory a step produces;
  2. every approval gate has a reject with a fallback step;
  3. the runner keeps its home on `origin/main`, or the step names the command, when a push changes
     what decides what runs (`package.json`, `package-lock.json`; directive `runner`);
  4. a forbidden-commands audit matches commands, never quoted prose;
  5. the tests' glob includes `scripts/**/*.test.mjs`, so the checks' own tests run with
     `npm test`.
- A configuration that loads with a diagnostic is a defect: the bound check `governance-valid` must
  pass before a governance change is committed.
- Every way the configuration differs from the packs is listed in `docs/pack-deviations.md`; a
  WingFoil defect or surprise is written there with the command that reproduces it, for the
  approver to carry.
