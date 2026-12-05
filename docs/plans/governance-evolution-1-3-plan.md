---
type: plan
format: 1
title: "governance-evolution — the values the governance lacked after task-001"
workflow: "governance-evolution"
phase: "1-3"
element: ""
parent: ""
id: governance-evolution-1-3-plan
status: active
---

## Context

<!-- Why this run starts now, its preconditions, and what it produces. -->

**The approver's request (2026-12-05).** This is the planned `governance-evolution` of
`docs/bootstrap/bootstrap.md` § 11 step 9 and `trunk:spec-001-dfd-llm-library-specification` § 2.3
(last paragraph): right after the first task is `done`, set the values the governance lacked.
`trunk:task-001-initialise-the-javascript-project` is `done`; the starts of
`trunk:task-002-canonical-json-and-the-validator-factories`, `trunk:task-006-the-default-transport`
and `trunk:task-007-the-claude-code-adapter` stopped on it (notices `N-011`, ruled "wait", `N-012`,
`N-013`).

- **What the brief asks this run to set** (§ 11 step 9, § 8):
  - `paths.sources` and `paths.tests` in `.wingfoil/dna.yaml`, today `[]`;
  - `stacks.technologies` with versions: already listed in `dna.yaml`; check them against
    `package.json` and `package-lock.json` on `main`;
  - the `types` check: `npm run typecheck` bound in green, refactor and review
    (`.wingfoil/workflows/bindings.yaml` binds no such check today);
  - the headless permissions for the scripts task-001 created (`test`, `typecheck`, `build:types`,
    and `test:live` when it exists), in `config/runner.yaml` (the approver's file, directive
    `runner`);
  - the project sections of the built-in `testing`, `code-quality`, `code-review` and
    `documentation`: the exact commands, the folders, the JSDoc style;
  - the commands in `AGENTS.md`, outside its generated region.
- **Also seen during task-001, for the assessment to weigh:**
  1. no headless run may execute `npm audit`, which task-001's Acceptance asked for: the review was
     rejected and the step blocked until the approver's session ran it (notice `N-010`; the task's
     `### npm audit (approver's session)`);
  2. `@types/node` is not a dependency, and a source importing a `node:` module fails `typecheck`
     (task-001, **For the retrospective**); whether it belongs here or to the first task that needs
     it.
- **The tasks' `needs`.** Tasks 002 … 011 say in their Context that this run's decision-log is
  added to their `needs` with `memory amend` once it exists, and that they do not start before the
  change is applied. Say who adds it and when, so that the notices `N-012` and `N-013` can be
  closed after `apply`.
- **Preconditions.** `trunk:task-001-initialise-the-javascript-project` `done`;
  `trunk:governance-evolution-1-2-plan` applied; release `0.1.0` `in-development`.

## Steps

1. `assess` (facilitator): the assessment, in the Execution Notes below.
2. `propose` (facilitator): the decision-log that rules points P1 … P9 of the assessment.
3. `approve` (approver): rules the decision-log.
4. `apply` (facilitator): the approved changes; last, the decision-log added to the tasks' `needs`.
5. `close-retrospectives`: no retrospective was found, so the runner's finalize closes it.

## Handoff

- **The approver:** approves or rejects the decision-log; makes the `config/runner.yaml` change (P4);
  after the push, brings the runner home level, removes the three stale task worktrees (P8) and
  closes `N-014`, `N-015`, `N-016`.
- **The agents:** everything else.
- **Done when** the changes are on `origin/main` and in the runner home, tasks 002 … 011 have the
  decision-log in their `needs`, and a task's `start` is no longer held.

## Execution Notes

### assess

Facilitator (Claude Sonnet, `claude-sonnet-5-5`). `npx --no-install wingfoil --version` → `0.3.2`;
`main` at `5fc77a7`. Sources: the approver's request above, the session context, and the files and
commands cited. No captured retrospective was found (`docs/memory/` has no `retrospective/`), so
there is no retrospective point to rule. "Read" means read from the code, not run.

#### The state

- **Confirmed missing:** `dna.yaml` `paths.sources: []` and `paths.tests: []`;
  `workflows/bindings.yaml` has no `types` check; the four built-ins have no project section;
  `AGENTS.md` names no command outside its generated region (lines 86–end).
- **Notices.** `N-012` and `N-013` are already closed, as "applied", while it was not
  (`trunk:task-002-canonical-json-and-the-validator-factories`, `start (round 2, not pulled)`). The
  open ones are `N-014`, `N-015`, `N-016` (`docs/notices.md`).

#### What the brief asks

- **Paths.** On `main`, `src/` holds `index.js` and `test/` holds `project.test.js` and `fixtures/`
  (`git ls-files`). The specification's layout also has `schemas/` (§ 2.3) and, from 0.4.0,
  `bin/dfd-llm.js` (§ 13). `paths.sources` has an effect: the runner refuses a change under it by
  `reviewer`, `qa` or `tester` (`config/runner.yaml` `sources_read_only`;
  `scripts/runner/run.mjs` lines 1668–1681, read). The check skips scripted and integrating steps,
  and the last `done` was scripted (`docs/runs/task-001-initialise-the-javascript-project.jsonl`,
  `done/1`), so the merge is not refused by it. **Proposed:** `sources: [src/, schemas/, bin/]`,
  naming the two folders not yet there so no further change is needed for them; `tests: [test/]`.
  `scripts/**/*.test.mjs` test the checks and the runner, not the library: left out.
- **Technologies.** No change needed: `dna.yaml` says Node.js `>=22.12.0`, WingFoil `0.3.2`, `yaml`
  `2.9.1`, `ajv` `8.20.0`, TypeScript `7.0.2`; `package.json` has the same, and
  `package-lock.json` locks those four package versions.
- **`types` check.** `npm test` already ends with `typecheck`, so `tests-green` covers it in green
  and refactor; `review` has no test check at all (`dev-loop.yaml`). **Proposed:** bind
  `types: run: [npm, run, typecheck]`, severity `reject`, and add it to the post checks of green,
  refactor and review, as the brief says. The runner runs a check in the task's worktree with the
  binding of its home (`run.mjs` `runChecks`, read), so the home must be level before it counts.
  Unverified until `apply`: that WingFoil loads the changed workflow in `sw-life-cycle-1-plan`.
- **Headless permissions.** The runner already allows `Bash(npm test:*)` and `Bash(npm run:*)` to
  every Claude role (`scripts/runner/lib.mjs` line 995). So `test`, `typecheck`, `build:types` and a
  later `test:live` need no entry. Whether `DFD_LLM_LIVE=1 npm run test:live` matches that rule is
  unverified; no task of 0.1.0 has a live test (`package.json` has no `test:live`; spec § 2.3).
  - `docs/bootstrap/bootstrap.md` § 7 also lists `npm pack --dry-run` for after the first task:
    **proposed** `Bash(npm pack --dry-run:*)`. The rehearsal is `qa`'s, Codex, which has no
    per-command list; the entry serves the Claude roles.
  - **An entry that does not work:** `node scripts/checks/governance-valid.mjs` was refused in this
    run ("This command requires approval") although `permissions.extra` has
    `Bash(node scripts/checks/:*)`. The `apply` of `trunk:governance-evolution-1-2-plan` met the
    same. By inference (unverified) `:*` does not match inside a file name. **Proposed:** name the
    script, `Bash(node scripts/checks/governance-valid.mjs:*)`, since directive `wingfoil-cli` asks
    for it before a governance commit.
- **Project sections.** The built-ins' own note says to override with a custom directive of the same
  id. Here that would likely break a bound check (read, not run): WingFoil warns
  `directive '<id>' defined in …; using …` for a doubled id (`dist/core/context.js`
  `selectDirectivesById`), `directives list` carries that warning (`dist/core/directives-list.js`),
  the CLI writes warnings to stderr (`dist/cli/registrar.js` line 105), and `governance-valid` fails
  on any stderr. Today `directives list --format json` → `"warnings":[]`. An override also replaces
  the built-in text, and `AGENTS.md` says custom directives only add and never reuse a pack's id.
  **Proposed:** four new custom directives, `Precedence: foundation`, with new ids
  (`project-testing`, `project-code-quality`, `project-code-review`, `project-documentation`),
  assigned in `roles.yaml` as their built-ins are (testing: developer, qa, tester; code-quality:
  developer; code-review: reviewer, tech-lead; documentation: global). `apply` checks that
  `directives list` stays without warnings.
  - **testing:** `npm test` (`build:types`, `node --test` over `test/**/*.test.js` and
    `scripts/**/*.test.mjs`, `typecheck`); `npm run test:checks`, `npm run test:runner`;
    `npm run test:live` from the first live test, with `DFD_LLM_LIVE=1` (spec § 11, `live-runs`);
    tests in `test/`, recordings in `test/fixtures/`. No coverage threshold is declared today.
  - **code-quality:** `npm run typecheck`; `npm run build:types`; sources in `src/`; exact
    dependency versions. The project has no linter, which the built-in's first rule assumes.
  - **code-review:** the reviewer re-runs `npm test` and `npm run typecheck`; checks exact versions,
    and `package-lock.json` against `package.json`.
  - **documentation:** the style of `src/index.js`: a `@module` comment per file, a description on
    every export, `@param {Type} name Description.`, `@returns {Type} Description.`, `@typedef` with
    one `@property` per field; `README.md` for what a user does.
- **`AGENTS.md`.** A short **Commands** list under "This project", outside the generated region:
  `npm ci`, `npm test`, `npm run typecheck`, `npm run build:types`, `npm run test:checks`,
  `npm run test:runner`, and `test:live` as not yet there.

#### Also seen during task-001

- **`npm audit`.** Needed whenever a task adds a dependency (directive `security`; spec § 2.1), and
  refused headless (`N-010`). **Proposed:** `Bash(npm audit)` and `Bash(npm audit --json)` in
  `permissions.extra_by_role.developer`, exact, with no `:*`, so `npm audit fix`, which can rewrite
  the lockfile, stays refused. It queries the npm registry with the dependency list.
- **`@types/node`.** Not a governance value: it is a dependency, and spec § 2.1 names `typescript`
  as the development dependency. It cannot be left unruled: the specification's module design has
  a transport that spawns processes (§ 13, `src/transport.js`), and a `node:` import fails
  `typecheck` today (task-001, **For the retrospective**). **Proposed:** the decision-log rules that
  `trunk:task-006-the-default-transport` adds `@types/node`, major 22 (the `engines` floor), pinned
  exact, with `npm audit`; that spec § 2.1 is amended to name it; and that any other task of 0.1.0
  whose source imports a `node:` module gets task-006 in its `needs`. Unverified: the exact version
  to pin, and whether TypeScript `7.0.2` also needs `types: ["node"]` in `tsconfig.json`.
  `apply` changes no `package.json`.

#### The tasks' `needs` and the order after approval

- **Who and when:** the facilitator, as the last act of `apply`, with `memory amend`, adds the
  decision-log id to `needs` of tasks 002 … 011 (all `backlog`), as the ruling of `N-011` says. A
  decision-log in `ready` holds nothing: `need-closed.yaml` does not list that status as open.
  Unverified until `apply`: the `memory amend` itself for a facilitator.
- **`N-014`, `N-015`, `N-016` stay open until the change is on `origin/main` and in the runner
  home**: an open `blocked` notice holds its step, so closing earlier relaunches a start that stops
  again. Then the approver closes each with
  `cd <runner home> && node scripts/runner/run.mjs --line trunk --close <N-id> --how "<what solved it>"`.
- **Stale worktrees.** The branches of tasks 002, 006 and 007 exist already, cut before this change.
  `git rev-list --count main..<branch>` → `0` for each, so they hold no commit of their own, and
  the runner reuses an existing worktree without updating it (`run.mjs` `worktreeFor`, read): their
  agents would read the old `AGENTS.md` and directives. **Proposed:** after `apply`, the approver
  runs, from `<trunk checkout>`, `git worktree remove <path>` (the paths of `git worktree list`)
  and `git branch -d trunk/<id>` for the three; the runner then cuts them anew from `main`. Their
  uncommitted state is unverified; `git worktree remove` refuses a dirty worktree.

#### Points for the decision-log

- **P1.** `dna.yaml` `version: 2`: `paths.sources: [src/, schemas/, bin/]`, `paths.tests: [test/]`;
  `stacks.technologies` unchanged.
- **P2.** The `types` check: `bindings.yaml` `version: 3`, `dev-loop.yaml` `version: 3`.
- **P3.** The four `project-*` directives, `roles.yaml` `version: 3`; no coverage threshold and no
  linter for now, left to the retrospective.
- **P4.** `config/runner.yaml`, changed by the approver: `npm pack --dry-run` and the named
  `governance-valid` script in `permissions.extra`; the two exact `npm audit` forms for
  `developer`. `apply` hands over the lines; directive `runner` forbids an agent the edit.
- **P5.** The commands in `AGENTS.md`.
- **P6.** `@types/node`, as above.
- **P7.** `docs/pack-deviations.md` `1.3`: D7 (the `types` check), a new entry for the `project-*`
  directives, and for WingFoil: the built-ins' override advice against `governance-valid` (only
  once `apply` or `propose` has reproduced it).
- **P8.** The order: `needs` amended last; stale worktrees removed; `N-014` … `N-016` closed after
  the home is level.
- **P9.** Nothing else changes; the other **For the retrospective** notes (task-001, task-002) stay
  for the retrospective.

### apply

Facilitator (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-05. **First run, not complete** (completed
by **Second run**, at the end of these notes): the amendments of P6 and P8 step 2 are refused to an
agent. `npx --no-install wingfoil --version` → `0.3.2`. Rules
`trunk:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node`.

#### Done

| Point | Change | Commit |
|---|---|---|
| P1 | `dna.yaml` 2: the source and test paths | `e7c180d` |
| P2 | `bindings.yaml` 3, `dev-loop.yaml` 3: `types`; D7 of `pack-deviations.md` 1.3 | `ea30fb7` |
| P3 | the four `project-*` directives, `roles.yaml` 3; D17 | `ebc7390` |
| P4 | the approver's, found done: the lines are in `config/runner.yaml` | `bf2a1a1` |
| P5 | `AGENTS.md`: Commands, and the four directives | `2604098` |
| P7 | D7 and D17 above; under "For WingFoil", the `memory amend` refusal | `021dafb` |

#### Evidence

- `node scripts/checks/governance-valid.mjs` → `ok: the configuration loads with no diagnostic (7
  loaders)`, after the commits of P1, P2, P3 and again at `021dafb`. It also shows P4's entry for it
  works headless.
- The check cannot pass before a commit: on the uncommitted `dna.yaml` it exited 1 with
  `W_UNCOMMITTED_INPUTS`. So each change was committed locally and checked next; nothing was pushed.
- `npx --no-install wingfoil directives list --format json` → `"warnings":[]`.
- `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` → loads with the changed `dev-loop`
  (first step `dev-loop.start@task:task-002-canonical-json-and-the-validator-factories`).
- `npm test` → 172 tests, 172 passed, 0 failed (run with P1 … P3 committed and P5 in the working
  tree); `npm run typecheck` → no error; `npm run test:checks` → 13 passed, 0 failed.
- Not run: the `types` check by the runner, `npm run test:runner`, `npm audit`.
- `package.json` and `package-lock.json` are unchanged (`git diff 16ac44c --stat`).

#### Not done

- `npx --no-install wingfoil memory amend task-004-the-configuration-and-its-form-check --dry-run
  --reason "dl-004 P6"`, on a trial edit then undone → exit 1, `error: user not authorized to
  approve type 'task'`. The dry run wrote nothing. By `dist/core/index.js` line 1510 every
  amendment asks for that authority (read). dl-004 says: "If an amendment is refused, `apply` stops
  and says so."
- So these are not made: spec § 2.1 and task-006's Acceptance (P6), task-004's `needs` on task-006
  (P6), and dl-004 in the `needs` of tasks 002 … 011 (P8 step 2).
- P7's conflict between the built-ins' override advice and `governance-valid` is **not written**: it
  was not reproduced (the runner's permissions refused the scratch clone), and P7 writes it only if
  reproduced. D17 names the choice without claiming it.

#### For the approver: the amendments

**Do not close `N-014`, `N-015`, `N-016` before these are on `origin/main` and in the runner home:**
by the workflow, the starts of tasks 002, 006 and 007 are already on the frontier.

In `<trunk checkout>`, on a clean `main`, in your own session. The `sed` expressions are
**unverified** (the run was refused `sed`; their anchor lines were found once each by search);
`git diff` after each, or `memory amend … --dry-run`, shows the edit.

```sh
git pull --ff-only
DL=dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node

# P6: the specification, § 2.1
S=docs/memory/tech-spec/spec-001-dfd-llm-library-specification.md
sed -i 's/^\*\*Version:\*\* 1\.0 · \*\*Date:\*\* 2026-12-04 ·/**Version:** 1.1 · **Date:** 2026-12-05 ·/' "$S"
sed -i '/^- \*\*Schemas\*\* are JSON Schema/i - **Development dependency:** `@types/node`, major 22 (the `engines` floor), pinned to an exact version in `package.json` and the lockfile by `trunk:task-006-the-default-transport`, after `npm audit` (`trunk:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node` P6).' "$S"
npx --no-install wingfoil memory amend spec-001-dfd-llm-library-specification --reason "trunk:$DL P6: name @types/node in section 2.1"

# P6 and P8: task-006, its Acceptance and its needs
T=docs/memory/task/task-006-the-default-transport.md
sed -i '/^- \*\*Documentation:\*\* JSDoc on the transport/i - `@types/node` is added as a development dependency, major 22, pinned exact in `package.json` and `package-lock.json`, after `npm audit` (spec § 2.1; `trunk:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node` P6). The task checks the exact version to pin, whether TypeScript `7.0.2` also needs `types: ["node"]` in `tsconfig.json`, and whether the published declarations then refer to Node.js types; if they do, it raises an ADR.' "$T"
sed -i "s/^\(needs: \[.*\)\]\$/\1, $DL]/" "$T"
npx --no-install wingfoil memory amend task-006-the-default-transport --reason "trunk:$DL P6, P8: add @types/node; need the change"

# P6 and P8: task-004 needs task-006 too
T=docs/memory/task/task-004-the-configuration-and-its-form-check.md
sed -i "s/^\(needs: \[.*\)\]\$/\1, task-006-the-default-transport, $DL]/" "$T"
npx --no-install wingfoil memory amend task-004-the-configuration-and-its-form-check --reason "trunk:$DL P6, P8: need task-006 and the change"

# P8: the other tasks
for T in docs/memory/task/task-0{02,03,05,07,08,09,10,11}-*.md; do
  sed -i "s/^\(needs: \[.*\)\]\$/\1, $DL]/" "$T" &&
  npx --no-install wingfoil memory amend "$(basename "$T" .md)" --reason "trunk:$DL P8: need the change" || break
done
git push
```

Then:

1. Bring the runner home level.
2. Close the notice of this blocked step, so `apply` runs again: it checks the amendments and records
   the step.
3. P8 steps 3 and 4 as the decision-log says (the three worktrees are still there: `git worktree
   list`).

#### For the retrospective

- A decision-log and a plan gave `memory amend` to an agent, which WingFoil refuses; the tasks'
  Context says the same ("added with `memory amend`").
- Directive `wingfoil-cli` asks for `governance-valid` to pass before a governance change is
  committed, while the check rejects any uncommitted configuration change.

#### Second run

Facilitator (Claude Sonnet, `claude-sonnet-5-5`), 2026-12-05, on `main` at `62f1056`, after the
approver closed `N-018`: they ran the amendments, pushed and levelled the runner home. **`apply` of
`trunk:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node`
is complete.**

- **P6 and P8 step 2, the approver's commits `3b9635b` … `163d52f`** (`git diff 5a5fea5..163d52f --
  docs/memory`): spec § 2.1 names `@types/node`, version `1.1`, date 2026-12-05; task-006's
  Acceptance asks for it (the text of **For the approver** without "(the `engines` floor)", which
  the specification keeps); task-004 needs task-006; tasks 002 … 011 have the decision-log in
  `needs`.
- **P1, P2, P4** (search of the files): `dna.yaml` paths; `types` in `bindings.yaml` and in the post
  checks of green, refactor and review; the four lines in `config/runner.yaml`.
- `node scripts/checks/governance-valid.mjs` → `ok: the configuration loads with no diagnostic (7
  loaders)`, run headless.
- `npx --no-install wingfoil directives list --format json` → `"warnings":[]`.
- `npx --no-install wingfoil workflow next sw-life-cycle-1-plan` → loads; `dev-loop.start` is ready
  for tasks 002, 006 and 007.
- `npm test` → 172 tests, 172 passed, 0 failed; `npm run typecheck` → no error; `npm run
  test:checks` → 13 passed, 0 failed.
- `git diff 16ac44c HEAD --stat -- package.json package-lock.json` → no change to either.
- Not run: the `types` check by the runner, `npm run test:runner`, `npm audit`, `npm pack
  --dry-run`. That the runner home is level is the approver's statement in `N-018`, not checked here.

**Left to the approver** (P8 steps 3 and 4). `git rev-list --count main..trunk/<id>` → `0` for the
branches of tasks 002, 006 and 007, and `git worktree list` still shows their three worktrees. First,
in `<trunk checkout>`, for each of the three ids: `git worktree remove <path>`, then `git branch -d
trunk/<id>`. Only then close `N-014`, `N-015` and `N-016`, each with
`cd <runner home> && node scripts/runner/run.mjs --line trunk --close <N-id> --how "<what solved it>"`.
