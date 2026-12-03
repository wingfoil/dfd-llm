---
id: runner
name: runner
type: directive
kind: custom
format: 1
title: "The runner"
---

# The runner

Precedence: governance

**Version:** 1.0 · **Date:** 2026-12-03 · **Source:** docs/bootstrap/bootstrap.md § 7, § 9 rule 3

The runner is the common WingFoil runner, adopted at the version its manifest records (`node
scripts/runner/manifest.mjs --digest`; the bound check `runner-manifest` keeps its files
unchanged). A later version comes in through `governance-evolution`, between releases, unless it
unblocks the work.

**What it does.** One step per run, headless: it takes the line's lock, reads the frontier of the
open workflows, launches the step's role with the entry of `team.agents` that executes it (`agents:
team`), with a launch profile that gives the agent no more than the step needs; it runs the step's
bound checks and enforces `distinct_from` between sessions and agents; it writes a run record and a
journal of every launch, and the approver's rulings go in a signed ledger. `--doctor` checks the
setup, `--dry-run` prints the next run without launching it.

**When it stops** it writes a notice in `docs/notices.md` (element as `trunk:<id>`, reason, the exact
command that unblocks it): a gate waits for the approver; the weekly token budget (25M weighted
tokens) is spent; a task is rejected twice in review; three runs fail in a row. A usage limit of an
agent CLI is an error to resume, not a failure. A notice is closed with the runner's `--close`,
never by editing the file. The weekly report is `docs/reports/weekly/trunk/<yyyy>-W<ww>.md`.

**Names** are the runner's own: environment variables `WINGFOIL_RUNNER_<KEY>`, files
`.git/wingfoil-runner.*`, the stop file `.git/wingfoil-runner.stop`, the sync trailer
`WingFoil-Runner-Sync`. The project's directives, scripts and documents use these names only.

**Permissions.** Claude Code runs with the commands of `permissions.extra` and, per role,
`permissions.extra_by_role` (only `developer` may run `npm install --save-exact --ignore-scripts`;
the runner then installs from the lock with `npm ci --ignore-scripts`). Codex runs with the
`workspace-write` sandbox in every role; the check after the step keeps sources read-only for
tester, qa and reviewer, and `role_scope` limits what they change: `tester` writes only `test/`,
`tests/` and `docs/`, and does not read `src/`, `bin/`, `scripts/` or `dist/`.

**What an agent must not do:**

- run the runner, take or break its lock, create or remove its stop file, or change its files
  (`scripts/runner/`, the adapters, `config/runner.yaml`);
- push: the runner pushes;
- run an approver's verb (directive `cli-only-writes`) or edit `docs/notices.md`;
- change `package.json` or `package-lock.json` without saying so in its answer: they decide what
  runs, so the runner keeps its home on `origin/main` after such a push, or the step names the
  command that updates it.

**Manual first.** The trunk first runs as a manual terminal loop (`docs/setup.md`); the scheduled
timer is turned on only after a few clean `dev-loop` cycles.
