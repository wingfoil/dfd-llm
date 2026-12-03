---
id: cli-only-writes
name: cli-only-writes
type: directive
kind: custom
format: 1
title: "Memory is written through the WingFoil CLI"
---

# Memory is written through the WingFoil CLI

Precedence: governance

**Version:** 1.0 · **Date:** 2026-12-03 · **Source:** docs/bootstrap/bootstrap.md § 8, § 10

- Memory (`docs/memory/`, `docs/plans/`, `docs/runs/`) changes state only through the pinned
  WingFoil CLI (directive `wingfoil-cli`): `memory add`, `submit`, `park`, `amend`, `deprecate`,
  `workflow start`, `finalize`, `end`, `adopt`. A state, an id or a `status` field is never edited
  by hand, a transition commit is never written by hand, and a Memory file is never created, moved,
  renamed or deleted with the editor or git alone.
- An element's **body** and the **custom fields** `memory add --set` does not take (it takes only
  path or id tokens: `release`, `kind`, `scope`, `needs`, `tags`, `origin`, …) are written in the
  draft right after `memory add`, before its first `submit`, and committed by that transition.
  Later corrections go through `memory amend`.
- An element a workflow step creates is created with `--workflow` and `--step`: without them it is
  not linked to the step, and the step waits.
- WingFoil reads its configuration and Memory as committed at `HEAD`: commit a `.wingfoil/` change
  (through `governance-evolution`) before any command that depends on it.
- The approver's verbs (`memory approve`, `memory reject`, an approver gate's `workflow finalize`)
  are the approver's: an agent hands the approver the exact command (directive `runner`,
  `docs/notices.md`), never runs it.
