# Pack deviations

**Version:** 1.4 · **Date:** 2026-12-10 · **Source:** `docs/bootstrap/bootstrap.md` § 4–§ 10; the
composition of `base@2.1.0` + `software@1.1.0` + `methodology/kanban@1.1.0` with the reference
composer of [wingfoil-templates](https://github.com/wingfoil/wingfoil-templates), on WingFoil
`0.3.2`; D15, D16 and the change of D7:
`trunk:dl-001-judge-the-bootstrap-red-step-without-an-npm-test-script`; the change of D4 and the two
reports on `distinct_from`:
`trunk:dl-003-review-distinct-from-green-and-refactor-not-from-red-task-branches-named-as-agent-branches-says`;
the `types` check of D7 and D17:
`trunk:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node`;
D18: `trunk:dl-007-add-wingfoil-ui.yaml-the-console-s-taxonomy`

Every way this project's configuration differs from the three packs, kept for the approver to
carry to WingFoil and its templates. Each entry names what the pack ships, what the project does
instead, where, and why.

**Composed:** `base@2.1.0`, `software@1.1.0`, `methodology/kanban@1.1.0` (the three tags), with the
parameters `project_name=dfd-llm`, `approver_name=Roberto Pompermaier`,
`approver_email=robypomper@gmail.com`, `agent_name=claude`, every other parameter at its default.
**On:** `wingfoil@0.3.2`, after `wingfoil init --template Kanban`. The packs' files stay verbatim
under `.wingfoil/*/built-in/`; every file the project changes is its own under `custom/`, and the
pack's file it replaces is removed. The Kanban template's own workflows (`kanban-delivery` and its
copies of the packs' workflows), its copies of the packs' directives and its flat templates are
removed; its agent adapters and WingFoil's built-in directives (`architecture`, `code-quality`,
`code-review`, `documentation`, `security`, `testing`) stay. The adapters under `agents/custom/` are
the common runner's (`runner-1.2.14`, `adapters/`), copied as they are.

| Id | Pack (file) | Deviation | Where | Why |
|---|---|---|---|---|
| D1 | `base` (`memory.yaml`, `task`) | The task machine has no gates: `draft → backlog → in-progress → in-review → done`, `returns: { in-progress: backlog, in-review: in-progress }`, limits unchanged (2, 1); required fields `release` (not applicable allowed) and `needs`, declared as a list field (`lists: [needs]`) so that `needs: []` is accepted. The template adds **Cases** under the Acceptance and **For the retrospective** under the Execution Notes. | `.wingfoil/memory.yaml`, `memory/templates/custom/task.md` | Tasks move without the approver (§ 6); `needs` is settled when the task is written (§ 9 rule 4); rules 5, 7. |
| D2 | `software` (`memory.yaml`, `bug`; `bug-ingest.yaml`) | The bug machine has no gates, `returns: { in-progress: planned }`; `bug-ingest`'s `triage` is the tech-lead's `memory submit`; a bug a task raised is opened and triaged the same way (`origin-bug`). | `.wingfoil/memory.yaml`, `workflows/custom/bug-ingest.yaml`, `origin-bug.yaml` | Bugs move without the approver (§ 6, § 10: agent triage). |
| D3 | `software` (`release-publishing.yaml`) | `publish` has no approval (no second gate); the runner pushes the release commit and its annotated tag after it (`git push --follow-tags`); `tag` binds `tag-annotated`. | `workflows/custom/release-publishing.yaml` | `approve-release` already approved the release (§ 6); § 7 Push; § 9 rule 11. |
| D4 | `methodology/kanban` (`work-item.yaml`) | `work-item` is replaced by `dev-loop`: the task waits in backlog until its `needs` are closed (`needed`, `need-closed`), then start, red (tester), the holds on what red raised (`raised-*`, `origin-adr`, `origin-decision-log`), green, refactor, review, done; `mode: fresh` on red, green and review; `green` is `distinct_from` `red`, and `review` from `green` and `refactor`, not from `red`: red and review are both Codex's, and writing the failing tests is read as part of verifying, so the reviewer never wrote the code under review (no second provider checks the tests' coverage, a risk the approver accepted, `trunk:dl-003-review-distinct-from-green-and-refactor-not-from-red-task-branches-named-as-agent-branches-says`); a review reject goes back to green; every step's Execution Notes are checked. | `workflows/custom/dev-loop.yaml`, `needed.yaml`, `need-closed.yaml`, `raised-adr.yaml`, `raised-decision-log.yaml`, `raised-bug.yaml`, `origin-adr.yaml`, `origin-decision-log.yaml` | Test first, separate sessions and agents, no approver on a task (§ 4, § 9 rules 4, 7, 8, 13, § 10). |
| D5 | `methodology/kanban` (`delivery.yaml`, `release-flow.yaml`) | `delivery`'s `plan-release` writes `rl-trunk` and every release of the approved plan at once, the first `in-development` and the others `planning`. `release-flow` runs `scope` (the project's own sub: the tasks, then the plan of the triaged bugs), the work filtered on the release's `scope`, the release, the retrospective, and a last phase `next-release` that opens the next planned release. | `workflows/custom/delivery.yaml`, `release-flow.yaml`, `scope.yaml` | One line, one release in development at a time, the next opened only after the previous one is released and its retrospective captured (§ 5); the common runner opens a planned release by itself only on a line other than the trunk. |
| D6 | `software` (`memory.yaml`, `release`) | Release fields `kind` (always `trunk`) and `scope` required; `work` filters tasks on `release: '{release.scope}'`. | `.wingfoil/memory.yaml`, `memory/templates/custom/release.md` | Version and scope (§ 5); the same filter as every project that runs the common runner. |
| D7 | `software` (`release-submit.yaml`) | `pre-release-checks` binds `tests-green`, `governance-valid`, `runner-manifest` and `bugs-planned` (severity `reject`); `dev-loop` binds `start-state-only` on start, `tests-red` on red, `tests-green` and `red-tests-untouched` on green and refactor, `types` (`npm run typecheck`) on green, refactor and review, `execution-notes-<step>` on red, green, refactor and review, `commit-trailers` on red, green and refactor; `tag-annotated` on `tag`. The runner runs them; the scripts are in `scripts/checks/`, and `tests-red` is the project's own (D15). | `workflows/custom/release-submit.yaml`, `dev-loop.yaml`, `release-publishing.yaml`, `workflows/bindings.yaml` | WingFoil `0.3.2` validates and shows bindings but runs none (§ 7, § 9). |
| D8 | `base`, `software` (templates) | The templates declare every field a workflow filter or token reads (`task`: `id`, `release`, `needs`, `tags`; `release`: `kind`, `scope`; `bug`: `origin`, `release`; `adr`, `decision-log`: `origin`), and keep the packs' optional fields. | `memory/templates/custom/` | § 10: otherwise a filter reads a field no template declares. |
| D9 | — | The project's own main `weekly-report`, started by the runner once a week, with no `produces`. | `workflows/custom/weekly-report.yaml` | Weekly report (§ 7); its path depends on the week. |
| D10 | `base` (`memory.yaml`, `release-line`) | `release-line` is amendable and has no gate on `planning`. | `.wingfoil/memory.yaml` | The plan can change through an approved decision-log; the plan of releases is in the approved inception (§ 6, § 10). |
| D11 | `base` (`dna.yaml`, `roles.yaml`) | The role `tester`; three agent entries, `Claude Opus` (product-owner, architect), `Claude Sonnet` (developer, tech-lead, facilitator) and `Codex` (tester, qa, reviewer), each with its adapter and `approval_authority: false`; `roles.yaml` keeps beside the packs' assignments WingFoil's built-in directives as `init` assigned them, and assigns `tester`. | `.wingfoil/dna.yaml`, `.wingfoil/roles.yaml` | § 4, § 8; the composer names one agent and gives `tech-lead` to no one. |
| D12 | `base` (`retrospective.yaml`, `governance-evolution.yaml`) | `governance-evolution`'s `apply` has no `produces` (the pack names `.wingfoil/` and `AGENTS.md`) and is the facilitator's `agent.execute`; its `assess` reads the captured retrospectives, `propose` rules each of their points, and a last phase `close-retrospectives` moves them to `applied`. | `workflows/custom/governance-evolution.yaml` | A `produces` names a file or an element, never a directory (§ 9 rule 1); the retrospective's points reach the approver together (§ 6). |
| D13 | `base` (`memory.yaml`; `retrospective.yaml`) | A new Memory type `retrospective` (`draft → captured → applied`, no gates; required `release`; path `docs/memory/retrospective/{id}.md`, id `retro-{n}-{slug}`). The retrospective workflow has no `additional-points` checkpoint, no decision-log and no `approve`: `explore` creates the element and writes its Inventory, `capture` adds the points (`R1`, `R2`, …) and moves it to `captured`. | `.wingfoil/memory.yaml`, `memory/templates/custom/retrospective.md`, `workflows/custom/retrospective.yaml` | The retrospective is a report with no gate, still a citable element with a state (§ 6, § 9 rule 12, § 10). |
| D14 | `base`, `software`, `methodology/kanban` (the generated region of `AGENTS.md`) | The region is adapted to D1–D13: `delivery` and `release-flow` as D5, the three agent entries, the bug triage without a gate, one release approval, `dev-loop` as the item's flow, the `release` field holding the scope. | `AGENTS.md` | The region as composed describes `work-item`, the approval at `publish` and one agent, which this configuration does not run. |
| D15 | — (the common runner's `scripts/checks/tests.mjs`) | `tests-red` is bound to `scripts/checks/tests-red.mjs`, not to `tests.mjs --expect red`. With `scripts.test` in `package.json` it runs `tests.mjs --expect red`; without it, `node --test` over `test/**/*.test.js` through `npm exec`, where a non-zero exit passes, whatever its cause, and exit 0 or no matching file rejects. `tests-green` is unchanged. | `workflows/bindings.yaml`, `scripts/checks/tests-red.mjs`, `tests-red.test.mjs` | The task that creates the `test` script creates it in green, so the common check cannot pass its red; the common runner's files stay unchanged (`runner-manifest`). |
| D16 | `methodology/kanban` (`work-item.yaml`, as replaced by D4) | Only `green`, `refactor` and `review` are held on what they raise (`phases.raising`; the runner's default is every step of `dev-loop`). A `blocked` answer of `start`, `red` or `done` opens a `blocked` notice, and whoever reads it raises what is needed. The description of `raised-bug` says what runs. | `config/runner.yaml`, `workflows/custom/raised-bug.yaml` | `raised-*` come after `start` and `red` in `dev-loop`, so a hold on what those steps raised could not end and opened no notice. |
| D17 | — (WingFoil's built-in `testing`, `code-quality`, `code-review`, `documentation`) | The project's sections of the built-ins are four custom directives with ids of their own, `project-testing`, `project-code-quality`, `project-code-review` and `project-documentation` (`Precedence: foundation`), assigned as their built-ins are; no built-in is overridden or edited. | `.wingfoil/directives/custom/project-*.md`, `.wingfoil/roles.yaml` | The built-ins' note advises an override by the same id, which `AGENTS.md` forbids and which would replace the built-in's text (`trunk:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node` P3). |
| D18 | — (no pack ships it) | The project adds `.wingfoil/ui.yaml`, a presentation file of the WingFoil UI console: it maps the seven Memory types to the console's categories, recognises the requirement and story ids (`^R-\d\d$\|^US-\d\d?-\d\d$`, category `requirement`) and requires no reference (`requires: {}`); `progress`, `holds` and `artifacts` keep the console's defaults. It touches no workflow, role, directive or Memory type, and the runner does not read it. | `.wingfoil/ui.yaml` | The console's Configuration > Taxonomy and reference coverage were empty; the ids are in the bodies, not in top-level frontmatter, so a `requires` would flag every task and `spec-001` (`trunk:dl-007-add-wingfoil-ui.yaml-the-console-s-taxonomy`). |

## For WingFoil and its templates

- A project with one line has no way, in the packs, to open its next release: `methodology/kanban`'s
  `delivery` asks for the next release to be added before the current one leaves
  `in-development`, which opens it before the previous one is released (D5).
- `governance-evolution` and `retrospective` name directories in `produces` (D12).
- The composer names one agent and assigns no role `tech-lead` or `tester` (D11).
- Common runner (`1.2.14`): `tests-red` cannot pass the task that creates the project's `test`
  script (D15). Reproduce: `node scripts/checks/tests.mjs --expect red` where `package.json` has no
  `scripts.test`. Observed in run `task-001-initialise-the-javascript-project/red/1`
  (`docs/runs/task-001-initialise-the-javascript-project.jsonl`).
- Common runner (`1.2.14`): a hold on an element that no step on the frontier can move should open a
  notice (D16). Read from the code, not run: `scripts/runner/run.mjs` lines 1736–1738 set the hold,
  and line 1788 opens a `blocked` notice only when nothing holds.
- WingFoil `0.3.2` with D4's `dev-loop`: a `raised-*` phase (`iterate_over`) counts as complete once
  a later phase is complete, so `workflow next` does not return to it for an element raised by
  `refactor` or `review`, which D16 still holds. Read from
  `node_modules/wingfoil/dist/workflow/deduce.js` lines 517–550, not run.
- Common runner (`1.2.14`): with `agents: team`, the unblock of a `distinct` notice says to map the
  role to another adapter in `config/runner.yaml`. `pickAdapter` takes agent and adapter from
  `dna.yaml` and ignores that mapping, and another adapter of the same agent is still refused. The
  unblock text is observed in notice `N-008` (`docs/notices.md`); the mapping is read from
  `scripts/runner/lib.mjs` `pickAdapter`, not run; the refusal of adapter `codex-terra` was run in
  the assessment of `trunk:governance-evolution-1-2-plan` (a temporary test, not committed).
- Common runner (`1.2.14`): a conflict that follows from `dna.yaml`, `dev-loop.yaml` and
  `reviewer_agent` alone shows only when the review is about to launch, after red, green and refactor
  are paid for (notice `N-008`); `--doctor` could report it. That it does not is read from
  `scripts/runner/run.mjs`, not run.
- WingFoil `0.3.2`: `memory amend` asks for approval authority over the element's type, so no agent
  entry (`approval_authority: false`) can amend, while a workflow step or a decision-log may give the
  amendment to an agent. Reproduce, under an agent's git identity: change a task's body, then
  `npx --no-install wingfoil memory amend <task id> --dry-run --reason x` → exit 1,
  `error: user not authorized to approve type 'task'`. Observed in the `apply` of
  `trunk:governance-evolution-1-3-plan`.
