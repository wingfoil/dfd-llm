---
id: live-runs
name: live-runs
type: directive
kind: custom
format: 1
title: "Live runs"
---

# Live runs

Precedence: governance

**Version:** 1.0 · **Date:** 2026-12-03 · **Source:** docs/bootstrap/bootstrap.md § 3, § 7, § 8

A **live run** calls a real agent CLI: it spends tokens, needs the agent installed and logged in,
and its answer is not deterministic. Tests on recorded responses (no agent, no cost) are the
default; live tests are opt-in and never part of `npm test`.

- **Opt-in.** Live tests run only when asked for explicitly (`npm run test:live` and the
  environment variable the specification names); without it they are skipped, and say so.
- **The agents run them themselves**, within a budget of **at most 3 live agent calls per task**
  (`config/runner.yaml`); each call is written in the task's Execution Notes with its command and
  result. Beyond the budget, or for a check that needs a login, a paid account or a network the
  sandbox does not give, the agent stops and hands the approver the exact command.
- **A live test that fails once** is run again once, unchanged. It blocks only when it fails twice:
  then the failure is recorded with both answers, and a test on the recorded response is added so
  the defect is reproduced without the agent.
- **A recording** (`test/fixtures/`) holds no key, token, password, environment variable or local
  path. A test needing a recording that does not exist asks the approver for it, naming the exact
  command and file.
