<!-- wingfoil:generated:begin -->
# dfd-llm

This project is governed by WingFoil. Its configuration is in `.wingfoil/`; its decisions, tasks
and plans are its Memory.

- **Approvals are the approver's.** An agent never approves or rejects: it hands the approver the
  exact command to run.
- **Memory changes only through the WingFoil CLI** (`memory add`, `memory submit`, `memory park`,
  …; `memory approve` is the approver's), never by editing an element's state by hand.
- **Which workflow to start:**
  - a decision that changes no governance: `decision-log-ingest`;
  - a change of the project's governance (its `.wingfoil/`, this file outside its generated
    region, the roles, the Memory types): `governance-evolution`;
  - a retrospective: `retrospective-periodic`, which runs `retrospective`.
- Read the directives that apply to the role you act in before you change anything.
- **Precedence of directives.** The stricter rule always wins: a pack never loosens what another
  ships, and a directive only adds or tightens obligations. Precedence decides only between two
  rules that are not comparable by strictness (they ask for different things and neither contains
  the other); then, from the strongest:

  | Class | Directives |
  |---|---|
  | 1 `law` | directives that implement a law, whatever pack ships them |
  | 2 `standard` | directives that implement a safety or sector standard, whatever pack ships them |
  | 3 `security` | every directive whose subject is security, whatever ships it: `base`'s `security-secrets`, WingFoil's built-in `security`, a pack's security directives |
  | 4 `foundation` | the other directives of `base` and `software`, and WingFoil's other built-in directives |
  | 5 `governance` | `governance` and `blueprint` packs |
  | 6 `method` | the methodology and the phase packs |
  | 7 `overlay` | `team-mode` and `stage` |

  - Each directive states its class on its first line (`Precedence: <class>`). Classes 1 … 3
    follow the directive's subject, the others its pack or axis (`foundation` has no axis); a
    class-1 or class-2 directive names the law or standard it implements (`Precedence: law
    (<act>)`).
  - A bridge directive (a pack's directive that reconciles two packs) takes the highest class
    among the stricter pack's directives it reconciles.
  - The project's `custom/` directives declare their class, only add or tighten, never claim
    classes 1 … 3 to override a pack's rule of those classes, and never reuse a pack's directive
    id.
  - An agent that still meets a contradiction stops, does not choose, and opens a decision-log
    through `decision-log-ingest`; the approver rules, and a ruling that becomes a `custom/`
    directive is applied through `governance-evolution`.

## The software life cycle

This project runs `sw-life-cycle`: inception, specification, delivery and end of life. Each of
these is a slot: its workflow is a phase pack's or `software`'s default, and `delivery` is the
project's own (`docs/pack-deviations.md` D5). `delivery` writes the release-line and the releases of
the approved plan and runs `release-flow` over each one: `scope` (the tasks, the plan of the triaged
bugs), `work` (`dev-loop` on each task), `release` (`submit`: the checks, `releasing`, the
approval; then `publishing`: commit, rehearsal, tag, publication, `released`), `retrospective`, and
`next-release`.

- **Which workflow to start:**
  - an architecture decision: `adr-ingest` (directive `adr-bounds`);
  - a bug found: `bug-ingest`; its triage is the tech-lead's, with no approver gate.
- **The agents act in the roles `dna.yaml` › `team.agents` gives each entry** (`Claude Opus`,
  `Claude Sonnet`, `Codex`, by their `executes_as`), and never approve: they hand the approver the
  exact command.
- **The release approval** is `release-submit` › `approve-release` (in `releasing`, before the
  release commit); `publish` has no second approval (`docs/pack-deviations.md` D3), and a release
  never moves past `releasing` by `submit` alone.
- **End of life:** `announce` passes `--tags end-of-life` to `memory add`, since `approve` selects
  the announcement by that tag.

## Kanban

This project runs Kanban (the Kanban Guide, May 2025) as the `delivery` of its life cycle.

- **Pull within the limits:** at most 2 tasks `in-progress` and
  1 `in-review` in the whole repository. WingFoil refuses a move past a limit; a
  state a reject pushed over its limit is brought back within it before anything else moves in.
- **One item's flow** is `dev-loop`: its needs, start, red, green, refactor, review, done. A review
  reject returns the task to `in-progress` and goes back to green; tasks move without the approver.
- **Service Level Expectation:** 85% of work items finish within 10 days; an older item is handled first.
- **A task's `release` field** holds the version (the scope) of the release it is delivered in, or
  `n/a — <reason>` until it is planned; its `needs` lists what it cannot go on without.
- **Releases** are decided by the Product Owner in the approved plan, one `in-development` at a
  time; a release moves to `releasing` only once its tasks are done or moved to another release, and
  the next one opens only once it is released.
- **The agents** work for the developers, as their tool, and never approve: they hand the
  approver the exact command.
<!-- wingfoil:generated:end -->

## This project

`dfd-llm` is the library that owns every dialogue between an application and an LLM agent, for
Directive First Development: `docs/bootstrap/vision.md`, `docs/bootstrap/use-cases.md`,
`docs/bootstrap/stories.md`, `docs/bootstrap/requirements.md`. The governance was built from
`docs/bootstrap/bootstrap.md`; where it and an approved decision-log disagree, the decision-log
wins.

- **The approver** is Roberto Pompermaier, the only human. The approver approves the inception,
  the specification, every public contract change (an ADR), every decision-log, every governance
  change, every release. Tasks, bugs, release-lines, the retrospective and the publication move
  without the approver.
- **One line.** `main` is the trunk and the only line. Claude specifies and implements (`Claude
  Opus`: product-owner, architect; `Claude Sonnet`: developer, tech-lead, facilitator); Codex writes
  the failing tests, checks the release and reviews (`tester`, `qa`, `reviewer`). Branches,
  worktrees and ids: directive `agent-branches`. Releases, tasks and the dev-loop: directive
  `release-conventions`.
- **Every claim carries its evidence** (directive `claim-evidence`), and every element is cited as
  `trunk:<id>`.
- **The runner** launches the agents, one step per run, and stops with a notice in
  `docs/notices.md` when it needs the approver (directive `runner`). Weekly reports are in
  `docs/reports/weekly/trunk/`.
- **Commits** follow directive `git-conventions`: an agent commits under its entry's identity, the
  approver's own sessions under the approver's.
- **The configuration** differs from the packs it is composed from as `docs/pack-deviations.md`
  lists, the generated region above included (D14); a change of it keeps the rules of directive
  `wingfoil-cli`.
- **The console:** `.wingfoil/ui.yaml` maps the Memory types to the WingFoil UI console's categories
  and recognises the requirement and story ids (`R-nn`, `US-n-nn`); it is changed through
  `governance-evolution` (D18).
- **Setting up a machine:** `docs/setup.md`.

## Commands

| Command | Does |
|---|---|
| `npm ci` | installs from the lockfile |
| `npm test` | `build:types`, the tests, `typecheck` |
| `npm run typecheck` | checks the types of `src/` |
| `npm run build:types` | generates the declarations into `types/` |
| `npm run test:checks` | the tests of the bound checks |
| `npm run test:runner` | the tests of the runner |
| `npm run test:live` | **not there yet**: the live tests, from the first release that has one |

## Directives

| Directive | Says |
|---|---|
| `git-conventions` | commit identity per agent entry, message form, trailers |
| `claim-evidence` | every claim names the command that establishes it |
| `cli-only-writes` | Memory changes only through the WingFoil CLI |
| `wingfoil-cli` | always the pinned CLI, from the repository root; the configuration's rules |
| `release-conventions` | version and scope, the plan, the release commit and tag, bugs, writing a task, the dev-loop |
| `agent-branches` | the trunk, the worktrees, branches cut after the `needs` are `done`, ids cited as `trunk:<id>` |
| `runner` | what the runner does, its permissions, and what an agent must not do |
| `adr-bounds` | when an ADR is raised, what it checks first, the third ADR on one subject |
| `live-runs` | the live checks the agents run within the budget, the retry, the recordings |
| `project-testing` | the test commands, the folders of tests and recordings |
| `project-code-quality` | the type commands, the sources' folder, exact versions, no linter |
| `project-code-review` | what the reviewer re-runs, the check of versions and lockfile |
| `project-documentation` | the JSDoc style, what `README.md` documents |

From the packs: `claim-sources`, `traceability`, `doc-versioning`, `security-secrets`,
`determinism`, `kanban`, `definition-of-workflow`; WingFoil's built-ins: `architecture`,
`code-quality`, `code-review`, `documentation`, `security`, `testing`. Which role reads which:
`.wingfoil/roles.yaml`.
