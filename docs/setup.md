# Preparing a machine for dfd-llm

**Version:** 1.0 · **Date:** 2026-12-03 · **Source:** docs/bootstrap/bootstrap.md § 2, § 4, § 5, § 7

What a machine needs before anyone, human or agent, works on this project.

## Checklist

1. **Node** `>=22.12.0` (`package.json`, `engines`), then `npm ci` in every clone. WingFoil is the
   pinned `0.3.2`, always run as `npx wingfoil` from the repository root (directive
   `wingfoil-cli`).
2. **The agents' CLIs** on `PATH`, logged in, at the versions their adapters were verified with
   (`verified_with` in `.wingfoil/agents/custom/`): Claude Code `2.1.334` (`claude --version`) and
   codex-cli `0.171.0` (`codex --version`).
3. **Git identities** (directive `git-conventions`): the approver's own git configuration is the
   approver's identity; the agents' identities come only from the environment the runner launches
   them with, never from a git configuration.
4. **The clones** (directive `agent-branches`), each with `npm ci` done:
   - **the runner's home**: a clone of origin used only by the runner; the scheduled timer and
     `gate.mjs` run from it. Never the trunk's checkout, and no agent session works in it;
   - **the trunk's checkout**: a clone of origin holding `main` and the task branches only, with
     its worktrees in a folder beside it (one per task).
5. **The runner** (directive `runner`): its files from the common source, its configuration in
   `config/runner.yaml`, the machine's paths in the untracked `config/runner.local.yaml`, then
   `node scripts/runner/run.mjs --line trunk --doctor` until it answers `ok`.
6. **A writable npm cache** for the release rehearsal: the runner sets none, so the rehearsal
   passes its own, `npm pack --dry-run --cache "$(mktemp -d)"`, since the agent's sandbox may not
   write the user's npm cache.

## The loop

From the runner's home:

```bash
node scripts/runner/run.mjs --line trunk --watch
```

It runs one step at a time until nothing is left (exit 0), a notice stops it (exit 13) or the line
is halted (exit 11: `--resume`). It follows `loop.stop_on: new` and `loop.poll_minutes: 1` of
`config/runner.yaml`. To stop it between two steps, create the stop file in the trunk's checkout:

```bash
touch .git/wingfoil-runner.stop
```

The journal of every launch: `node scripts/runner/journal.mjs --line trunk`. The scheduled timer
is turned on only after a few clean `dev-loop` cycles.

## Machine-specific files

The scheduled timer's units, its install script and the Codex sandbox setup (`install-schedule.sh`,
the systemd units, `codex-apparmor.sh`) set up a computer and may stay out of the repository; the
runner finds `codex-apparmor.sh` through `paths.setup` in `config/runner.local.yaml`, which also
holds the home's and the checkout's paths. Neither file is committed.
