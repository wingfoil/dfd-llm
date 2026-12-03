# Pack deviations

**Version:** 1.0 · **Date:** 2026-12-03 · **Source:** `docs/bootstrap/bootstrap.md` § 4–§ 10; the
composition of `base@2.1.0` + `software@1.1.0` + `methodology/kanban@1.1.0` with the reference
composer of [wingfoil-templates](https://github.com/wingfoil/wingfoil-templates), on WingFoil
`0.3.2`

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
the common runner's (`runner-1.2.13`, `adapters/`), copied as they are.

| Id | Pack (file) | Deviation | Where | Why |
|---|---|---|---|---|
| D1 | `base` (`memory.yaml`, `task`) | The task machine has no gates: `draft → backlog → in-progress → in-review → done`, `returns: { in-progress: backlog, in-review: in-progress }`, limits unchanged (2, 1); required fields `release` (not applicable allowed) and `needs`, declared as a list field (`lists: [needs]`) so that `needs: []` is accepted. The template adds **Cases** under the Acceptance and **For the retrospective** under the Execution Notes. | `.wingfoil/memory.yaml`, `memory/templates/custom/task.md` | Tasks move without the approver (§ 6); `needs` is settled when the task is written (§ 9 rule 4); rules 5, 7. |
| D2 | `software` (`memory.yaml`, `bug`; `bug-ingest.yaml`) | The bug machine has no gates, `returns: { in-progress: planned }`; `bug-ingest`'s `triage` is the tech-lead's `memory submit`; a bug a task raised is opened and triaged the same way (`origin-bug`). | `.wingfoil/memory.yaml`, `workflows/custom/bug-ingest.yaml`, `origin-bug.yaml` | Bugs move without the approver (§ 6, § 10: agent triage). |
| D3 | `software` (`release-publishing.yaml`) | `publish` has no approval (no second gate); the runner pushes the release commit and its annotated tag after it (`git push --follow-tags`); `tag` binds `tag-annotated`. | `workflows/custom/release-publishing.yaml` | `approve-release` already approved the release (§ 6); § 7 Push; § 9 rule 11. |
| D4 | `methodology/kanban` (`work-item.yaml`) | `work-item` is replaced by `dev-loop`: the task waits in backlog until its `needs` are closed (`needed`, `need-closed`), then start, red (tester), the holds on what red raised (`raised-*`, `origin-adr`, `origin-decision-log`), green, refactor, review, done; `mode: fresh` and `distinct_from` on red, green and review; a review reject goes back to green; every step's Execution Notes are checked. | `workflows/custom/dev-loop.yaml`, `needed.yaml`, `need-closed.yaml`, `raised-adr.yaml`, `raised-decision-log.yaml`, `raised-bug.yaml`, `origin-adr.yaml`, `origin-decision-log.yaml` | Test first, separate sessions and agents, no approver on a task (§ 4, § 9 rules 4, 7, 8, 13, § 10). |
| D5 | `methodology/kanban` (`delivery.yaml`, `release-flow.yaml`) | `delivery`'s `plan-release` writes `rl-trunk` and every release of the approved plan at once, the first `in-development` and the others `planning`. `release-flow` runs `scope` (the project's own sub: the tasks, then the plan of the triaged bugs), the work filtered on the release's `scope`, the release, the retrospective, and a last phase `next-release` that opens the next planned release. | `workflows/custom/delivery.yaml`, `release-flow.yaml`, `scope.yaml` | One line, one release in development at a time, the next opened only after the previous one is released and its retrospective captured (§ 5); the common runner opens a planned release by itself only on a line other than the trunk. |
| D6 | `software` (`memory.yaml`, `release`) | Release fields `kind` (always `trunk`) and `scope` required; `work` filters tasks on `release: '{release.scope}'`. | `.wingfoil/memory.yaml`, `memory/templates/custom/release.md` | Version and scope (§ 5); the same filter as every project that runs the common runner. |
| D7 | `software` (`release-submit.yaml`) | `pre-release-checks` binds `tests-green`, `governance-valid`, `runner-manifest` and `bugs-planned` (severity `reject`); `dev-loop` binds `start-state-only` on start, `tests-red` on red, `tests-green` and `red-tests-untouched` on green and refactor, `execution-notes-<step>` on red, green, refactor and review, `commit-trailers` on red, green and refactor; `tag-annotated` on `tag`. The runner runs them; the scripts are in `scripts/checks/`. | `workflows/custom/release-submit.yaml`, `dev-loop.yaml`, `release-publishing.yaml`, `workflows/bindings.yaml` | WingFoil `0.3.2` validates and shows bindings but runs none (§ 7, § 9). |
| D8 | `base`, `software` (templates) | The templates declare every field a workflow filter or token reads (`task`: `id`, `release`, `needs`, `tags`; `release`: `kind`, `scope`; `bug`: `origin`, `release`; `adr`, `decision-log`: `origin`), and keep the packs' optional fields. | `memory/templates/custom/` | § 10: otherwise a filter reads a field no template declares. |
| D9 | — | The project's own main `weekly-report`, started by the runner once a week, with no `produces`. | `workflows/custom/weekly-report.yaml` | Weekly report (§ 7); its path depends on the week. |
| D10 | `base` (`memory.yaml`, `release-line`) | `release-line` is amendable and has no gate on `planning`. | `.wingfoil/memory.yaml` | The plan can change through an approved decision-log; the plan of releases is in the approved inception (§ 6, § 10). |
| D11 | `base` (`dna.yaml`, `roles.yaml`) | The role `tester`; three agent entries, `Claude Opus` (product-owner, architect), `Claude Sonnet` (developer, tech-lead, facilitator) and `Codex` (tester, qa, reviewer), each with its adapter and `approval_authority: false`; `roles.yaml` keeps beside the packs' assignments WingFoil's built-in directives as `init` assigned them, and assigns `tester`. | `.wingfoil/dna.yaml`, `.wingfoil/roles.yaml` | § 4, § 8; the composer names one agent and gives `tech-lead` to no one. |
| D12 | `base` (`retrospective.yaml`, `governance-evolution.yaml`) | `governance-evolution`'s `apply` has no `produces` (the pack names `.wingfoil/` and `AGENTS.md`) and is the facilitator's `agent.execute`; its `assess` reads the captured retrospectives, `propose` rules each of their points, and a last phase `close-retrospectives` moves them to `applied`. | `workflows/custom/governance-evolution.yaml` | A `produces` names a file or an element, never a directory (§ 9 rule 1); the retrospective's points reach the approver together (§ 6). |
| D13 | `base` (`memory.yaml`; `retrospective.yaml`) | A new Memory type `retrospective` (`draft → captured → applied`, no gates; required `release`; path `docs/memory/retrospective/{id}.md`, id `retro-{n}-{slug}`). The retrospective workflow has no `additional-points` checkpoint, no decision-log and no `approve`: `explore` creates the element and writes its Inventory, `capture` adds the points (`R1`, `R2`, …) and moves it to `captured`. | `.wingfoil/memory.yaml`, `memory/templates/custom/retrospective.md`, `workflows/custom/retrospective.yaml` | The retrospective is a report with no gate, still a citable element with a state (§ 6, § 9 rule 12, § 10). |
| D14 | `base`, `software`, `methodology/kanban` (the generated region of `AGENTS.md`) | The region is adapted to D1–D13: `delivery` and `release-flow` as D5, the three agent entries, the bug triage without a gate, one release approval, `dev-loop` as the item's flow, the `release` field holding the scope. | `AGENTS.md` | The region as composed describes `work-item`, the approval at `publish` and one agent, which this configuration does not run. |

## For WingFoil and its templates

- A project with one line has no way, in the packs, to open its next release: `methodology/kanban`'s
  `delivery` asks for the next release to be added before the current one leaves
  `in-development`, which opens it before the previous one is released (D5).
- `governance-evolution` and `retrospective` name directories in `produces` (D12).
- The composer names one agent and assigns no role `tech-lead` or `tester` (D11).
- Runner `runner-1.2.13`: with `agents: team`, two tests of `scripts/runner/runner.test.mjs` ("every role
  maps to a tier…", "every line's reviewer…") call `pickAdapter` without `team.agents` and fail;
  reported to the common runner. `npm run test:runner` gives 143 passed and 2 failed until a fix.
