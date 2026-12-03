---
id: adr-bounds
name: adr-bounds
type: directive
kind: custom
format: 1
title: "When an ADR is raised"
---

# When an ADR is raised

Precedence: governance

**Version:** 1.0 · **Date:** 2026-12-03 · **Source:** docs/bootstrap/bootstrap.md § 3, § 8

- **An ADR is raised** (`adr-ingest`, or by a task with `origin` set to it) for a change of a public
  contract of the specification, or for a design choice that has real alternatives. A choice with
  one sensible answer is written in the task's Design, not raised.
- **Always an ADR:** a conflict between two sections of the specification; and the second review
  reject with the same cause.
- **A requirement an ADR adds is checked first** against the specification (does it contradict or
  widen it?), its feasibility (can the agents and the library do it, with which evidence?) and its
  cost (tasks, tokens). The ADR states the three.
- **At the third ADR on one subject** the approver reviews the subject before another is raised:
  the agent that would raise the fourth writes in its answer that the subject needs the approver,
  citing the three, and stops.
