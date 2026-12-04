# dfd-llm — bootstrap brief

**Version:** 1.0 · **Date:** 2026-12-02 · **Source:** the approver's decisions of 2026-12-01

The text this project starts from, with `docs/bootstrap/vision.md`, `docs/bootstrap/use-cases.md`, `docs/bootstrap/stories.md`
and `docs/bootstrap/requirements.md`. Its first session builds the repository's governance from it;
afterwards it is history: the directives, `AGENTS.md` and Memory written from it are the source of
truth. Where this brief and a later approved decision-log disagree, the decision-log wins.

## 1. The methodology

**Directive First Development (DFD).** An interface's entry points (a key pressed, a command run,
an API call) do not start traditional code: each one starts an LLM call with a preset prompt that
defines what the entry point does and the result it must give. Every execution is recorded; with
those data, traditional code replaces the calls, most used first, while the complex and rarely used
ones stay with the LLM until code is worth it.

This library is the DFD component that owns every dialogue with the agents. A companion
application (`dfd-calculator`, its own repository, TypeScript) uses it from the library's `1.0.0`;
the library stays usable by any other application.

The project is built by AI agents with one human approver, on one line: the trunk `main`. The
agents of one provider specify and implement; the agents of the other provider write the failing
tests and review (§ 4). The work follows three methods:

- **Kanban** (the Kanban Guide, May 2025) as the delivery: pull within limits, one item's flow;
- **Spec-Driven Development:** the approved specification is the source of every task; each task
  cites the sections it implements; a divergence between code and specification is an ADR or an
  amendment, never a choice made in the code;
- **Test-Driven Development:** red writes the failing tests from the task's Acceptance, green does
  not touch them, refactor keeps them green.

## 2. The project

| | |
|---|---|
| Repository | `wingfoil/dfd-llm` on GitHub, public from the first commit: write everything for a public reader |
| Package | `dfd-llm`, JavaScript (ESM) with JSDoc, types checked by `tsc` and published as `.d.ts` |
| WingFoil | `0.3.2`, pinned in `package.json` for the whole project, `1.0.0` included; an upgrade is decided after `1.0.0` |
| Runner | the common runner, tag `runner-1.2.14`, manifest digest `sha256:a9f9362e094bb9b985396d4d55559651e3d2d11ad53bcc0390677fe70cbd71ab` (§ 7) |
| Methodology | Kanban, Spec-Driven Development, Test-Driven Development (§ 1) |
| Packs | `base@2.1.0` + `software@1.1.0` + `methodology/kanban@1.1.0`, composed by hand (§ 10) |
| Agent CLIs | Claude Code `2.1.334`; codex-cli `0.171.0` |
| Dependencies | `yaml` `2.9.1`, `ajv` `8.20.0` (runtime); `typescript` `7.0.2` (development) |
| Models | Anthropic: `claude-opus-5-5`, `claude-sonnet-5-5`; OpenAI: `gpt-6.2-sol`, optional fallback `gpt-6.1-terra` |
| Licence | **Elastic License 2.0** (SPDX `Elastic-2.0`), source-available, not open source: any use, internal and commercial, embedding in applications that are sold included, except offering the library to third parties as a hosted or managed service (for example a cloud portal for building DFD software). `LICENSE` and `"license": "Elastic-2.0"` in `package.json` from the first commit; a legal reading of the text before `1.0.0` is published |

The model names are the approver's; they are not checked against the providers' catalogues
(`unverified`). The Codex models are selectable (`visibility: "list"`) in the recording of `codex debug models` on
codex-cli `0.171.0`.

## 3. What the library does

The product is described in `docs/bootstrap/vision.md` (why and for whom), `docs/bootstrap/use-cases.md` (what a user
does with it) and `docs/bootstrap/stories.md` (the stories the releases deliver). In short:

- **API:** one method takes a **call id**; configuration files resolve it into the prompt, its
  options and the expected result. One YAML file per call id: prompt, input (state and parameters,
  each with its schema), options (agent, model, timeout), expected result as a schema **with its
  error form and a default error**, examples, retry message. The application may choose another
  configured agent and model for one call.
- **Agents' list:** the client tells, for each configured agent, whether it is installed, the
  version it detected, its models and its default model.
- **Stateless:** the library carries the state and parameters an application sends without knowing
  their shape. The result of a call is an **outcome**, never an exception, except for a call id
  that does not exist or a configuration that does not load.
- **Agents:** Claude Code and Codex, run as headless CLIs (no access key in the application), each
  with a **launch profile** that gives the agent no tool permissions and no file writes.
- **Sessions, response check and retry, execution record, CLI, tests:** as `docs/bootstrap/requirements.md`
  says.
- **Types:** the package publishes declarations generated from its JSDoc; `tsc --noEmit` with
  `checkJs` is part of the tests.

**`docs/bootstrap/requirements.md` holds the requirements already established** — the contract details, the
exact texts and the cases that must not be rediscovered during development: the two-stage answer
check, the budget of two agent runs per call shared by the retry and the session recovery, the
Codex launch flags, the model listing, the cases of `models refresh --write`, the exit codes of the
CLI, and the agents' behaviours established on recorded responses.

The **specification** (`spec-001`) is written in the `specification` phase from this section,
`docs/bootstrap/requirements.md` and `docs/bootstrap/use-cases.md`, and approved by the approver. It names every
dependency the first task installs, with its version (`yaml` 2.9.1, `ajv` 8.20.0, `typescript`
7.0.2), so that task raises no ADR. A
task that needs to change a public contract raises an ADR (directive `adr-bounds`).

**Recorded responses** (`test/fixtures/claude-code/`, `test/fixtures/codex/`) are in the repository
from the first commit: real outputs of the pinned CLIs, cleaned of paths and names, among them
`codex exec resume` on an unknown session id and `codex debug models`. Each file is
`{ <cli>Version, invocation, exitCode, stdout, stderr }`. A test needing a recording that does not
exist asks the approver for it through a notice, naming the exact command and file.

## 4. Identities and roles

- One human, the approver (`approver` role): Roberto Pompermaier.
- Three agent entries in `dna.yaml` `team.agents`, each with its own adapter and roles, all with
  `approval_authority: false`. A separate identity prevents mistakes, not a deliberate approval.

  | Entry | Email | Adapter | Roles (`executes_as`) |
  |---|---|---|---|
  | Claude Opus | `noreply@anthropic.com` | `claude-opus` | product-owner, architect |
  | Claude Sonnet | `noreply@anthropic.com` | `claude-sonnet` | developer, tech-lead, facilitator |
  | Codex | `noreply@openai.com` | `codex-sol` | tester, qa, reviewer |

- **The agent that verifies is never the agent that writes:** red (tester), the release checks and
  rehearsal (qa) and review (reviewer) are Codex; specification, green and refactor are Claude.
- **`tester`** is the common role of every project that runs the runner: agent-executable, no
  approval authority; it writes the failing tests of the red step from the task's Acceptance,
  before the code, and nothing else, and commits them. qa keeps the release's checks
  (`pre-release-checks`) and the rehearsal (`staging-rehearsal`). In `roles.yaml` `tester` reads at
  least `testing`. WingFoil refuses an agent a verb of a role
  it does not execute.
- The runner picks each step's entry as `wingfoil agent execute` does — the first entry that
  executes the step's role and has an adapter — and commits, signs the trailers and writes the run
  record under that entry (`agents: team`, § 7).
- `gpt-6.1-terra` (adapter `codex-terra`) is a fallback the approver switches to by a
  governance-evolution, not an automatic one.

## 5. The trunk and the releases

- `main` is the only line. Every release has `kind: trunk`; one release-line, `rl-trunk`.
- **Version and scope:** a release's `version` is its `scope` (`0.2.0`); its tag is `v<version>`,
  annotated, with the message `dfd-llm <version> (trunk:<release id>)`.
- **Plan:** `0.1.0` (a call with one agent: Claude Code; the agent and model chosen per call; the
  agents' list; the types), `0.2.0` (execution record and sessions), `0.3.0` (second agent: Codex;
  retry and recovery), `0.4.0` (full CLI); then `1.0.0`, published on npm (`"private"` removed),
  whose public API is the specification's. The inception may refine the plan.
- **One release `in-development` at a time:** `delivery` opens the next release only after the
  previous one is `released`.
- **The first task of `0.1.0`** initialises the JavaScript project and is the only task with no
  `needs`; every other task of `0.1.0` needs it (§ 11).
- **Git rules:** one checkout of `main`, one worktree per task; task branches are cut from `main`
  after the task's `needs` are `done`, and `main` is never merged into a task branch before then.

## 6. Approvals

The approver approves: the inception, the specification, every public contract change (an ADR),
every decision-log, every governance change, every release. Tasks, bugs, release-lines, the
retrospective and the publication move without the approver.

- **The release-line** becomes active without a gate: the plan of releases is in the approved
  inception.
- **The retrospective** is a report, an element of type `retrospective`, with no gate; its points
  reach the approver together, in the next `governance-evolution`, which rules on each of them
  (applied, or dropped and why).
- Every gate that can be approved can also be rejected, back to the step that produced what it
  rules on.

## 7. Autonomy: the runner

The common runner at `runner-1.2.14`, installed from the first commit: one step per run, headless;
a lock; the step's bound checks; `distinct_from` between sessions and agents; a run record; a
signed ledger of the approver's rulings; a journal of every launch; `--doctor` and `--dry-run`.

- **Agents:** `agents: team` on the line: the agent and adapter of each step come from
  `team.agents` (§ 4).
- **Weekly token budget:** **25M weighted tokens** for `trunk` (input 1, output 1, cache write
  1.25, cache read 0.1). It is set from measured consumption of comparable work: from 4M to 9M per
  release of this size, 16M for a first release with its inception and specification, at most 19M
  in one week; the margin covers the Codex cache writes, which the runner counts. It is reviewed at the first
  retrospective.
- **Live checks:** the agents run the live checks themselves, **at most 3 live agent calls per
  task**, declared in the runner's configuration and in directive `live-runs`; each is written in
  the task's Execution Notes; beyond the budget the agent stops with a notice for the approver.
- **Stops:** the runner stops and writes a notice in `docs/notices.md` when a gate waits for the
  approver, the weekly token budget is spent, a task is rejected twice in review, or three runs
  fail in a row. A usage limit of an agent CLI is an error to resume, not a failure.
- **Loop:** `node scripts/runner/run.mjs --line trunk --watch` (`loop.stop_on: new`,
  `loop.poll_minutes: 1`, `limits.max_load`); it ends with exit 0 (nothing left or a limit), 13 (a
  notice stopped it) or 11 (the line is halted: `--resume`). The stop file is
  `.git/wingfoil-runner.stop` in the checkout. The scheduled timer is turned on only after a few
  clean dev-loop cycles.
- **Push:** on from the first run. The runner pushes the release commit and its tag with
  `--follow-tags`; a tag that already exists on the remote makes the push fail and the runner stop
  with a notice. No step queries the remote.
- **Headless permissions** (`permissions.extra`, Claude Code): `npm ci`, `npm test`, `node --test`,
  `node scripts/checks/`, `npm run test:checks`, `npx wingfoil`; after the first task, the scripts
  it creates (`npm run typecheck`, `npm run test:live`, `npm pack --dry-run` with a writable npm
  cache). Per role (`permissions.extra_by_role`): `developer` alone may run
  `npm install --save-exact --ignore-scripts`; the runner then installs from the lock with
  `npm ci --ignore-scripts`. Codex runs with the `workspace-write` sandbox in every role, reviewer
  included, for the whole project; the check after the step keeps sources read-only for tester, qa
  and reviewer, and `role_scope` limits what they may change:
  `tester` may write only `test/`, `tests/` and `docs/` (`mode: reject`), and `permissions.read_deny`
  forbids it to read `src/`, `bin/`, `scripts/` and `dist/`, so the red tests come from the
  specification and the Acceptance, not from the code. `tester` has a tier in `roles:`.
- **Journal:** `journal.compress_days: 30`; `journal.stream` is not `full` (a full stream would also
  keep any secret an agent printed).
- **Notice queue:** `docs/notices.md`: element (`trunk:<id>`), reason, the exact command that
  unblocks it. A notice is closed with the runner's `--close`, never by editing the file.
- **Weekly report:** `docs/reports/weekly/trunk/<yyyy>-W<ww>.md`.
- **Version:** the files of `common/` at the tag and its `adapters/`, copied as they are;
  `node scripts/runner/manifest.mjs --digest` prints the digest of § 2, and the `runner-manifest`
  check keeps them unchanged. A later version comes in through `governance-evolution`, between
  releases, unless it unblocks the work.
- **Names:** the runner's own: environment variables `WINGFOIL_RUNNER_<KEY>`, files
  `.git/wingfoil-runner.*`, the sync trailer `WingFoil-Runner-Sync`.
- **Public text:** `scripts/runner/runner.test.mjs` fails when a file of the runner's manifest
  names a private project; it runs with the project's tests. The machine files
  (`install-schedule.sh`, the systemd units, `codex-apparmor.sh`) may stay out of the repository;
  the runner then finds `codex-apparmor.sh` through `paths.setup` in the untracked
  `config/runner.local.yaml`.

## 8. Directives

From the packs: `claim-sources`, `traceability`, `doc-versioning`, `security-secrets` (base),
`determinism` (software), `kanban`, `definition-of-workflow` (kanban). WingFoil built-ins:
`architecture`, `code-quality`, `code-review`, `documentation`, `security`, `testing`. Written for
this project:

| Directive | Says |
|---|---|
| `git-conventions` | commit identity per agent entry, message form, trailers |
| `claim-evidence` | every claim names the command that establishes it |
| `cli-only-writes` | Memory changes only through the WingFoil CLI |
| `wingfoil-cli` | always the pinned CLI, from the repository root; the configuration's rules |
| `release-conventions` | version and scope, the plan (§ 5); writing a task; the annotated tag and its message; the release commit (README, `package.json`, `CHANGELOG.md`) before the Acceptance is checked; a triaged bug is planned in the `scope` of its release; the cases rule (§ 9, rule 13) |
| `agent-branches` | the trunk, the worktrees, branches cut after the `needs` are `done`, ids cited as `trunk:<id>` |
| `runner` | what the runner does and what an agent must not do (§ 7) |
| `adr-bounds` | an ADR is raised for a public contract or a design choice with alternatives; at the second review reject with the same cause; always for a conflict between two sections of the specification; a requirement an ADR adds is checked first against the specification, its feasibility and its cost; at the third ADR on one subject the approver reviews the subject first |
| `live-runs` | the agents run live checks themselves within the budget of § 7, write them in the notes, and ask the approver beyond it; a live test that fails once is retried once before it blocks; a recording holds no key, token or environment variable |

The built-in `testing`, `code-quality`, `code-review` and `documentation` get a project section:
the exact commands (`npm test`, `npm run typecheck`, `npm run test:live`), the folders and the
JSDoc style, written once the first task has created them (§ 11).

**Measures** (per release, in its retrospective): tests passed, review rejects and their reasons,
rework, ADRs and decision-logs raised, approver interventions split into those an agent caused and
those the process caused, elapsed time per release, cycle time per task, tokens per role and per
agent.

## 9. Rules the configuration holds from the first run

1. A step's `produces` names a file or an element, never a directory; no placeholder file sits in
   a directory a step produces.
2. Every approval gate has a reject with a fallback step.
3. The runner keeps its home on `origin/main`, or names the command, when a push changes what
   decides what runs (`package.json`, `package-lock.json`).
4. A task's `needs` is settled when the task is written, from the specification and the open ADRs;
   `start` refuses a task whose `needs` are not all `done`.
5. A task's Acceptance names the documentation it needs (README, design notes), so a review does
   not reject what the task never asked for; where a behaviour has cases (inputs, flags,
   outcomes), the Acceptance lists them under **Cases**.
6. The forbidden-commands audit matches commands, never quoted prose.
7. **Execution Notes:** every `dev-loop` step writes its notes in the task (what it did, the
   commands, the evidence); a check refuses a step whose notes are empty. A section **For the
   retrospective** in the notes collects observations that are not yet a bug or a decision.
8. **A faulty red test** is corrected only by a red amendment: green or review that finds one stops
   with a decision asking for it; the `red-tests-untouched` check stays.
9. **Red that changes an earlier assertion** says why and keeps the coverage; review exercises the
   error paths.
10. **Review checks `meta` and the record** on the paths that run the agent more than once.
11. **Release:** `scope` lists the triaged bugs of the release and writes their fix tasks or asks
    to move them; a check refuses a release with an open bug not planned. The release commit
    holds README, `package.json` and `CHANGELOG.md`; the tag is annotated with the fixed message
    and a check refuses a lightweight one; the rehearsal runs `npm pack --dry-run` with a writable
    npm cache.
12. **Retrospective:** `explore` writes the inventory into the release's `retrospective` element,
    starting from the tasks' "For the retrospective" notes; `capture` adds the agent's points,
    numbered (`R1`, `R2`, …).
13. **Cases:** after two review rejects on the same surface of cases, the next step is a decision
    asking the approver to establish the cases, not a third round; a defect outside the
    established cases goes to `bug-ingest`.
14. **The tests' glob** includes `scripts/**/*.test.mjs`, so the checks' own tests run with
    `npm test`.

## 10. Configuration

Start with `wingfoil init --template Kanban`, remove the Kanban template's own delivery workflow,
then compose the three packs by hand as their READMEs describe (WingFoil `0.3.2` does not install
packs), with these changes; every change is listed in `docs/pack-deviations.md` for the approver to
carry to WingFoil and its templates.

### DNA

- `stacks.technologies`: Node.js `>=22.12.0`, JavaScript ESM with JSDoc, WingFoil `0.3.2`, `yaml`
  `2.9.1`, `ajv` `8.20.0`, TypeScript `7.0.2`.
- `stacks.methodologies`: Kanban, Spec-Driven Development, Test-Driven Development, each with the
  notes of § 1.
- `paths.sources` and `paths.tests` are empty until the first task creates them (§ 11).

### Memory

- **Task:** `sequence: [draft, backlog, in-progress, in-review, done]`, no gates,
  `returns: { in-progress: backlog, in-review: in-progress }`, `limits: { in-progress: 2,
  in-review: 1 }`; required fields `release` (not applicable allowed) and `needs` (`[]` when none);
  the template has **Acceptance** (with **Cases**) and **Execution Notes** (with **For the
  retrospective**).
- **Bug:** `sequence: [draft, open, triaged, planned, in-progress, in-review, resolved, closed]`, no
  triage gate, `returns: { in-progress: planned }`.
- **Release:** required fields `version`, `release-line`, `kind`, `scope`.
- **Release-line:** amendable, so the plan can change through an approved decision-log; active
  without a gate.
- **Retrospective** (new type): `sequence: [draft, captured, applied]`, no gates; required field
  `release`, origin `release:<id>`; path `docs/memory/retrospective/{id}.md`, id
  `retro-{n}-{slug}`. `explore` creates it, `capture` brings it to `captured`, the
  `governance-evolution` that rules on its points brings it to `applied`.
- **Decision-log, ADR, tech-spec:** with the approver's gate.
- **Templates declare every field a workflow filter reads**; `memory add --set` takes only path or
  id tokens, so custom fields are written in the draft right after `add`.

### Workflows

- **Mains:** `sw-life-cycle` (once), `adr-ingest`, `bug-ingest` (agent triage),
  `decision-log-ingest`, `governance-evolution`, `retrospective-periodic`, `weekly-report`.
- **`sw-life-cycle`:** `inception` → `specification` → `delivery` (`plan-release`, then
  `release-flow` for each release) → `end-of-life`.
- **`release-flow`** (one release):

  | Phase | Runs |
  |---|---|
  | `scope` | write the release's tasks; plan the triaged bugs of the release |
  | `work` | `dev-loop` on each task with `release: '{release.scope}'` |
  | `release` | `release-submit` (bound checks, enter `releasing`, the approver's gate) → `release-publishing` (release commit, rehearsal, annotated tag, `released`; the runner pushes) |
  | `retrospective` | `explore` (inventory in the `retrospective` element), `capture` (the agent's points, `captured`); no gate |

- **`dev-loop`** (one task): start → red (tester, Codex: the failing tests) → green (developer,
  Claude, another session; it does not touch red's tests) → refactor → review (reviewer, Codex) →
  done. A reject goes back to green; a second reject stops the runner.

## 11. First steps

1. Create the public repository `wingfoil/dfd-llm` (the approver's OK); the runner's home and the
   trunk's checkout.
2. Pin WingFoil `0.3.2`, `init`, compose (§ 10); the configuration loads with no diagnostic.
3. `dna.yaml` (§ 4, § 10), the directives (§ 8, § 9), `AGENTS.md`, `CLAUDE.md`,
   `docs/notices.md`, `docs/reports/weekly/trunk/`, `docs/pack-deviations.md`, `docs/setup.md`
   (the home, the loop, the stop file, the writable npm cache of the rehearsal).
4. A skeleton `package.json`: `name: dfd-llm`, `private: true`, `type: module`, `license:
   Elastic-2.0`, `engines`, WingFoil pinned as a devDependency, the scripts `test:runner` and
   `test:checks`. Everything else is the first task's. `LICENSE` holds the Elastic License 2.0 text,
   with the approver as licensor.
5. The runner from the common source at `runner-1.2.14` (§ 7), with its adoption steps and its
   configuration; `manifest.mjs --digest` gives the digest of § 2, and `--doctor` passes.
6. The recordings of § 3 in `test/fixtures/`.
7. Start `sw-life-cycle` and draft the inception from `docs/bootstrap/vision.md`; then the specification
   from § 3, `docs/bootstrap/requirements.md` and `docs/bootstrap/use-cases.md`. The first release is `0.1.0`.
8. **The first task** initialises the JavaScript project: `package.json` (`exports`, `types`,
   `files`, the scripts `test`, `test:live`, `typecheck`), the dependencies of the specification
   installed pinned, `jsconfig.json` or `tsconfig.json`, `src/`, `test/`, a minimal README,
   `.gitignore`. Its Acceptance lists the scripts, folders and files it creates.
9. **Right after it is `done`**, a short `governance-evolution` sets the values the governance
   lacked: `paths.sources`, `paths.tests`, `stacks.technologies` with versions, the `types` check
   (`npm run typecheck` in green, refactor and review), the headless permissions for the new
   scripts, the project sections of the built-in directives, the commands in `AGENTS.md`. The
   other tasks of `0.1.0` need it as well as the first task.

## 12. Open points

None.
