---
type: decision-log
format: 1
title: "The values the governance lacked after task-001: paths, the types check, headless permissions, the project directives, the commands and @types/node"
origin: ""
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node
status: in-discussion
---

## Context

<!-- The question and why it needs an answer now. origin: the id of the element whose step raised it ("" when none). -->

Which values does the governance still lack now that `trunk:task-001-initialise-the-javascript-project`
is `done`? The brief asks for them right after that task (`docs/bootstrap/bootstrap.md` § 11 step 9;
`trunk:spec-001-dfd-llm-library-specification` § 2.3), and every other task of `0.1.0` waits for them
(the ruling of notice `N-011`; the open notices `N-014`, `N-015`, `N-016`). This decision-log rules
points P1 … P9 of the assessment in `trunk:governance-evolution-1-3-plan` (Execution Notes,
`assess`), which holds the full evidence. `origin` is `""`, so that no `dev-loop` step of a task
iterates over it.

No captured retrospective exists (`docs/memory/` has no `retrospective/`), so there is no
retrospective point to rule.

## Options

<!-- The options weighed, each with what it costs and what it gives. -->

### The `types` check (P2)

- **A. A bound check `types` in green, refactor and review** (proposed), as the brief says. In green
  and refactor it repeats the `typecheck` that `npm test` already ends with; in review it is the only
  bound check of the code.
- **B. Bind it in review only.** No repetition, but the brief names the three steps, and a change of
  the `test` script could silently drop the type check from green and refactor.

### The project sections of the built-in directives (P3)

- **A. Four new custom directives `project-*`** (proposed) beside the built-ins. Four more files to
  read; the built-ins stay verbatim.
- **B. Override each built-in with a custom directive of the same id,** as the built-ins' note
  suggests. `AGENTS.md` forbids reusing a pack's directive id, the override replaces the built-in
  text, and by reading WingFoil's code (not run) the duplicate-id warning would fail
  `governance-valid`.
- **C. Edit the built-ins.** The packs' files stay verbatim in this project
  (`docs/pack-deviations.md`), which this would break.

### `npm audit` (P4)

- **A. The two exact forms, for `developer` only** (proposed). `npm audit fix` stays refused. The
  command sends the dependency list to the npm registry.
- **B. `Bash(npm audit:*)`.** Also allows `npm audit fix`, which can rewrite the lockfile.
- **C. Leave it to the approver's session.** Each task that adds a dependency stops, as in `N-010`.

### `@types/node` (P6)

- **A. `trunk:task-006-the-default-transport` adds it** (proposed). One owner and one audit; the other
  tasks that need it wait for task-006.
- **B. A new task for it alone.** The others no longer wait for the transport, for one more
  `dev-loop` cycle for one dependency.
- **C. Leave it to the first task that meets the error.** No change now, but the specification names
  only `typescript`, so that task would stop for a ruling.

## Decision

<!-- What was decided, by whom, and the consequences. -->

**Proposed** by the facilitator (Claude Sonnet); it holds only once the approver approves this
decision-log, and the approval covers P1 … P9 together. To change one point, reject with the reason.

### P1 — paths

`.wingfoil/dna.yaml` (`version: 2`): `paths.sources: [src/, schemas/, bin/]`, `paths.tests: [test/]`.
`schemas/` and `bin/` are not there yet (spec § 2.3, § 13). `scripts/**/*.test.mjs` test the checks
and the runner, not the library, and are left out. `stacks.technologies` is unchanged: by the
assessment it already matches `package.json` and `package-lock.json`.

### P2 — the `types` check

- `.wingfoil/workflows/bindings.yaml` (`version: 3`): `types`, `run: [npm, run, typecheck]`,
  `severity: reject`.
- `.wingfoil/workflows/custom/dev-loop.yaml` (`version: 3`): `types` in the post checks of `green`,
  `refactor` and `review`.

### P3 — four project directives

New files in `.wingfoil/directives/custom/`, each `Precedence: foundation`, each only adding to its
built-in; `.wingfoil/roles.yaml` (`version: 3`) assigns them as their built-ins are assigned.

| Directive | Assigned to | Says |
|---|---|---|
| `project-testing` | developer, qa, tester | `npm test` (`build:types`, `node --test` over `test/**/*.test.js` and `scripts/**/*.test.mjs`, `typecheck`); `npm run test:checks`, `npm run test:runner`; `npm run test:live` from the first live test, with `DFD_LLM_LIVE=1` (spec § 11, `live-runs`); tests in `test/`, recordings in `test/fixtures/` |
| `project-code-quality` | developer | `npm run typecheck`, `npm run build:types`; sources in `src/`; exact dependency versions; the project has no linter |
| `project-code-review` | reviewer, tech-lead | the reviewer re-runs `npm test` and `npm run typecheck`; checks that dependency versions are exact and that `package-lock.json` agrees with `package.json` |
| `project-documentation` | global | the JSDoc style of `src/index.js`: a `@module` comment per file, a description on every export, `@param {Type} name Description.`, `@returns {Type} Description.`, `@typedef` with one `@property` per field; `README.md` for what a user does |

No coverage threshold and no linter are set now; the retrospective may raise them. `apply` checks that
`npx --no-install wingfoil directives list --format json` still reports `"warnings":[]`.

### P4 — headless permissions (`config/runner.yaml`, changed by the approver)

No entry is needed for `test`, `typecheck`, `build:types` or `test:live`: the runner already allows
`Bash(npm test:*)` and `Bash(npm run:*)` (`scripts/runner/lib.mjs` line 995). Whether the form
`DFD_LLM_LIVE=1 npm run test:live` matches is **unverified**; no task of `0.1.0` has a live test.

The approver, not an agent (directive `runner`), right after approving and with no run in progress,
adds these lines to the existing lists, commits under their own identity, pushes and brings the runner
home level:

```yaml
permissions:
  extra:
    - Bash(npm pack --dry-run:*)
    - Bash(node scripts/checks/governance-valid.mjs:*)
  extra_by_role:
    developer:
      - Bash(npm audit)
      - Bash(npm audit --json)
```

- `npm pack --dry-run` is the brief's (§ 7). These entries serve the Claude roles; Codex runs in its
  sandbox with no list of commands (directive `runner`). Whether the entry covers a form that sets the
  npm cache by an environment variable is **unverified**.
- `governance-valid` is named because the assessment's run was refused it ("This command requires
  approval") although `Bash(node scripts/checks/:*)` is listed. That `:*` does not match inside a file
  name is an inference, and that the new entry works is **unverified** until `apply` runs it.

### P5 — commands in `AGENTS.md`

Outside the generated region, under "This project": a **Commands** list with `npm ci`, `npm test`,
`npm run typecheck`, `npm run build:types`, `npm run test:checks`, `npm run test:runner`, and
`test:live` marked as not there yet. The **Directives** section gains the four `project-*` directives.

### P6 — `@types/node`

- `trunk:task-006-the-default-transport` adds `@types/node` as a development dependency, major 22 (the
  `engines` floor), pinned exact, with `npm audit`.
- `trunk:spec-001-dfd-llm-library-specification` § 2.1 is amended to name it; the approval of this
  decision-log is the approval of that amendment. A development dependency changes no public contract,
  so no ADR is proposed (directive `adr-bounds`).
- `apply` writes both with `memory amend`: the specification, and task-006's Acceptance.
- Every other task of `0.1.0` whose source imports a `node:` module needs task-006.
  `trunk:task-004-the-configuration-and-its-form-check` reads a directory (spec § 13, `src/config.js`)
  and does not need task-006 today, so `apply` adds it to task-004's `needs`. Tasks 008 … 011 already
  need task-006, directly or through another task. That tasks 002, 003, 005 and 007 import no `node:`
  module is **unverified** (inferred from § 13); one that does raises it.
- **Unverified:** the exact version to pin, whether TypeScript `7.0.2` also needs `types: ["node"]` in
  `tsconfig.json`, and whether the published declarations will then refer to Node.js types, which a
  user of the package would need. Task-006 checks the three, and raises an ADR if the last one holds,
  since that would touch the public contract.
- `apply` changes no `package.json` and no `package-lock.json`.

### P7 — `docs/pack-deviations.md` (version 1.3)

D7 gains the `types` check; a new entry records the four `project-*` directives. Under "For WingFoil
and its templates", the conflict between the built-ins' advice to override by id and
`governance-valid` is written **only if `apply` reproduces it**, with the command.

### P8 — the order after approval

1. The approver makes the change of P4.
2. `apply` (facilitator) makes P1 … P3 and P5 … P7, and **last** adds this decision-log to the `needs`
   of tasks 002 … 011 with `memory amend`, as the ruling of `N-011` says.
3. After the push, the approver brings the runner home level, then removes the stale worktrees of tasks
   002, 006 and 007, cut before this change: in `<trunk checkout>`, `git worktree remove <path>` (the
   paths of `git worktree list`) and `git branch -d trunk/<id>` for each. In this step
   `git rev-list --count main..trunk/<id>` gave `0` for each of the three; the runner then cuts them
   anew from `main`. That their worktrees hold no uncommitted file is **unverified**
   (`git worktree remove` refuses a dirty one).
4. Only then the approver closes `N-014`, `N-015` and `N-016`, each with
   `cd <runner home> && node scripts/runner/run.mjs --line trunk --close <N-id> --how "<what solved it>"`.

### P9 — what does not change

`stacks.technologies`, `memory.yaml`, the built-in directives, the common runner's files,
`package.json`, `package-lock.json` and the generated region of `AGENTS.md`. The other **For the
retrospective** notes of tasks 001 and 002 stay for the retrospective.

### Consequences and who does what

- **Approver:** rules this decision-log; if approved, does P4, then after `apply` is pushed does P8
  steps 3 and 4.
- **Facilitator (`apply`):** P1 … P3, P5 … P7 and P8 step 2, with
  `node scripts/checks/governance-valid.mjs` passing before the governance change is committed; checks
  with `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` that the running instance still
  loads with the changed `dev-loop`.
- **Unverified until `apply`:** that loading, and the `memory amend` of tasks and of the specification
  by a facilitator. If an amendment is refused, `apply` stops and says so.
- The runner runs a check with the bindings of its home, so `types` counts only once the home is level.

## Execution Notes

### propose

Facilitator (Claude Sonnet, `claude-sonnet-5-5`). `npx --no-install wingfoil --version` → `0.3.2`;
`main` at `0943275` when the step started. Read for this proposal: the plan's assessment;
`custom/governance-evolution.yaml`, `custom/dev-loop.yaml`, `custom/need-closed.yaml`,
`workflows/bindings.yaml`; `.wingfoil/dna.yaml`, `roles.yaml`, `memory.yaml`; `config/runner.yaml`;
`scripts/runner/lib.mjs` line 995; `scripts/checks/governance-valid.mjs`; `package.json`;
`docs/bootstrap/bootstrap.md` § 7 … § 11; spec § 2.1 … § 2.3 and § 13; the `needs` of tasks
001 … 011; `docs/notices.md` `N-008` and `N-011` … `N-016`; `docs/pack-deviations.md`. Run:
`git rev-list --count main..trunk/<id>` → `0` for tasks 002, 006, 007; `git ls-files src test schemas
bin` lists only `src/` and `test/` files; `npx --no-install wingfoil directives list --format json` →
`"warnings":[]`. Added to the assessment here: task-004's `needs` and the ADR condition (P6), and the
Directives section of `AGENTS.md` (P5). `package-lock.json` was not re-read. No test or bound check
was run, and no governance file was changed.
