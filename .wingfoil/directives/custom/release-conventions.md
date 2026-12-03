---
id: release-conventions
name: release-conventions
type: directive
kind: custom
format: 1
title: "Releases, tasks and the dev-loop"
---

# Releases, tasks and the dev-loop

Precedence: governance

**Version:** 1.0 · **Date:** 2026-12-03 · **Source:** docs/bootstrap/bootstrap.md § 5, § 6, § 9

## Releases

- **One line.** Every release has `kind: trunk` and the release-line `rl-trunk` (`version: trunk`).
- **Version and scope.** A release's `version` is its `scope` (`0.2.0`); workflow filters read
  `scope`. A task's `release` holds that scope (`release: "0.2.0"`), or `n/a — <reason>` until it
  is planned, which is what directive `kanban` calls the release's version.
- **The plan** (docs/bootstrap/bootstrap.md § 5): `0.1.0` a call with one agent (Claude Code), the
  agent and model chosen per call, the agents' list, the types; `0.2.0` the execution record and
  sessions; `0.3.0` the second agent (Codex), retry and recovery; `0.4.0` the full CLI; then
  `1.0.0`, published on npm. The approved inception may refine it; afterwards it changes through
  an approved decision-log (release-lines are amendable).
- **One release in development at a time:** `delivery` writes every release of the plan, the first
  `in-development`; `release-flow`'s `next-release` opens the next only once the previous one is
  released and its retrospective captured.
- **The release commit** (`release-commit`) holds README, `package.json` (the version) and
  `CHANGELOG.md`; the release's Acceptance is checked after it.
- **The tag** is `v<version>`, annotated, with the message `dfd-llm <version> (trunk:<release id>)`;
  the bound check `tag-annotated` refuses a lightweight one. No step queries the remote: the runner
  pushes with `--follow-tags`, and a tag already on the remote makes the push fail and the runner
  stop with a notice.
- **The rehearsal** runs `npm pack --dry-run --cache "$(mktemp -d)"`: a writable npm cache
  (`docs/setup.md`).
- **Bugs.** A triaged bug names the release it goes in, its scope in the bug's `release` field; that release's `scope` writes its fix task
  and submits the bug to `planned`, or writes why it moves. The bound check `bugs-planned` refuses
  a release with a bug triaged for it and not planned, or planned and not closed. The task that
  fixes a bug moves the bug on, through the CLI, as it moves itself: `in-progress` at its start,
  `in-review` with it, `resolved` and `closed` at its done.
- **The approver approves** the inception, the specification, every public contract change (an
  ADR), every decision-log, every governance change, every release. Tasks, bugs, release-lines, the
  retrospective and the publication move without the approver.

## Writing a task (`scope`)

- Its `needs` is settled when it is written, from the specification and the open ADRs: the ids of
  the elements it cannot go on without, `[]` when none. In `0.1.0` the task that initialises the
  JavaScript project is the only one with no `needs`, and every other task needs it.
- Its Context cites the story and the sections of the specification it implements.
- Its Acceptance names the documentation it needs (README, design notes), so a review does not
  reject what the task never asked for; where a behaviour has cases (inputs, flags, outcomes), the
  Acceptance lists them under **Cases**.

## The dev-loop

- **Execution Notes.** Every step writes its own entry in the task's Execution Notes: the step,
  what it did, the commands and their evidence (directive `claim-evidence`), under a heading that
  starts with the step's name (`### red`, `### green (round 2)`); the bound check `execution-notes`
  refuses a step whose entry is missing or empty. Observations that are not yet a bug or a
  decision go under **For the retrospective**.
- **Red** (tester) writes the failing tests from the specification, the Acceptance and its Cases,
  never from the code, and nothing else. A red that changes an earlier assertion says why and keeps
  the coverage.
- **A faulty red test** is corrected only by a red amendment: green or review that finds one stops
  and raises a decision-log asking for it (`origin`: the task); the bound check
  `red-tests-untouched` stays.
- **Review** exercises the error paths, and checks `meta` and the execution record on every path
  that runs the agent more than once.
- **Cases.** After two review rejects on the same surface of cases, the next step is a decision-log
  asking the approver to establish the cases, not a third round; a defect outside the established
  cases goes to `bug-ingest`.
