---
id: project-code-quality
name: project-code-quality
type: directive
kind: custom
format: 1
title: "Code quality in this project"
---

# Code quality in this project

Precedence: foundation

**Version:** 1.0 · **Date:** 2026-12-05 · **Source:** `trunk:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node` P3; adds to the built-in `code-quality`

- `npm run typecheck` checks the types of the sources; `npm run build:types` generates the
  declarations.
- The library's sources are in `src/`.
- Dependency versions are exact, never a range.
- The project has no linter.
