---
id: project-code-review
name: project-code-review
type: directive
kind: custom
format: 1
title: "Code review in this project"
---

# Code review in this project

Precedence: foundation

**Version:** 1.0 · **Date:** 2026-12-05 · **Source:** `trunk:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node` P3; adds to the built-in `code-review`

- The reviewer re-runs `npm test` and `npm run typecheck`.
- The reviewer checks that dependency versions are exact and that `package-lock.json` agrees with
  `package.json`.
