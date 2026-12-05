---
id: project-testing
name: project-testing
type: directive
kind: custom
format: 1
title: "Testing in this project"
---

# Testing in this project

Precedence: foundation

**Version:** 1.0 · **Date:** 2026-12-05 · **Source:** `trunk:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node` P3; adds to the built-in `testing`

- `npm test` runs the tests: `build:types`, then `node --test` over `test/**/*.test.js` and
  `scripts/**/*.test.mjs`, then `typecheck`.
- `npm run test:checks` runs the tests of the bound checks; `npm run test:runner` the runner's.
- `npm run test:live` runs the live tests, from the first release that has one, with
  `DFD_LLM_LIVE=1` (`trunk:spec-001-dfd-llm-library-specification` § 11; directive `live-runs`).
- The library's tests are in `test/`; recordings are in `test/fixtures/`.
