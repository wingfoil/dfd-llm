---
type: plan
format: 1
title: "governance-evolution — the WingFoil UI taxonomy"
workflow: "governance-evolution"
phase: "1-4"
element: ""
parent: ""
id: governance-evolution-1-4-plan
status: active
---

## Context

**The approver's request (2026-12-09).** The local WingFoil UI console (0.3.0) shows this project
with no taxonomy: its Configuration › Taxonomy, its traceability and its reference coverage are
empty, because the repository has no `.wingfoil/ui.yaml`. Add one, so that the console maps the
Memory types to categories and recognises the requirement and story ids the elements cite.

- **Why not the console's preset.** Configuration › Taxonomy › *Use preset* writes and commits
  `.wingfoil/ui.yaml` in the checkout the console shows, which is the runner's trunk line checkout,
  and `.wingfoil/` is governance: the change goes through this workflow and the approver.
- **The draft to assess** (the approver's starting point, not yet checked against the console):

  ```yaml
  version: 1
  taxonomy:
    categories:
      task: work
      bug: defect
      adr: decision
      decision-log: decision
      tech-spec: spec
      release: release
      release-line: release
    patterns:
      - match: ^(R-\d{2}|US-\d{1,2}-\d{2})$
        category: requirement
    requires:
      task:
        - requirement
  ```

  - The Memory types are those under `docs/memory/` (`adr`, `bug`, `decision-log`, `release`,
    `release-line`, `task`, `tech-spec`; `ls docs/memory`). The id shapes are those of
    `docs/bootstrap/requirements.md` (`R-05`) and `docs/bootstrap/stories.md` (`US-1-01`,
    `US-10-01`).
  - `progress`, `holds` and `artifacts` are left out, so the console keeps its defaults; the
    assessment says whether any of them is wanted now.
- **For the assessment to settle:**
  1. whether `requires: task: [requirement]` holds for the tasks as written (do they cite an `R-`
     or `US-` id in a field the console reads?), or flags most of them as missing references;
  2. whether `adr`, `decision-log` and `tech-spec` should also require a requirement;
  3. how the file is checked: the console reports a `ui.yaml` that does not parse or match its
     schema in Configuration and in `GET /api/p/<pid>/config`;
  4. the entry in `docs/pack-deviations.md`, and the line of `AGENTS.md` (outside its generated
     region) that says what the file is for.
- **Preconditions.** None: the change touches no workflow, role, directive or Memory type, and the
  runner does not read `.wingfoil/ui.yaml`.

## Steps

1. `assess` (facilitator): the assessment of the draft and of points 1 … 4, in the Execution Notes
   below.
2. `propose` (facilitator): the decision-log with the final `.wingfoil/ui.yaml` and the ruling of
   each point.
3. `approve` (approver): rules the decision-log.
4. `apply` (facilitator): adds `.wingfoil/ui.yaml`, the `docs/pack-deviations.md` entry and the
   `AGENTS.md` line.
5. `close-retrospectives`: no captured retrospective is expected, so the runner's finalize closes
   it.

## Handoff

- **The approver:** approves or rejects the decision-log; after the push, opens the project in the
  console and checks that Configuration › Taxonomy shows the categories and no `ui.yaml` warning.
- **The agents:** everything else.
- **Done when** `.wingfoil/ui.yaml` is on `origin/main` and in the runner's trunk checkout, and the
  console shows the taxonomy with no warning.

## Execution Notes

### assess (facilitator)

**Limit of this assessment.** The console's `ui.yaml` schema and the way it reads references are not
in this checkout: `node_modules/wingfoil` (0.3.2) holds only `dist/`, and a search of it
(`grep -rl "ui.yaml\|taxonomy" node_modules/wingfoil/dist`) and of the repository finds no schema.
So what follows is checked against the Memory elements, not against the console; `propose` carries
the console-side checks to the approver.

1. **`requires: task: [requirement]`.** Every task cites a requirement or story id in its body:
   `grep -c "R-[0-9][0-9]\|US-[0-9]*-[0-9][0-9]" docs/memory/task/*.md` gives 2 (task-011: 3) for
   each of the 11 tasks, in the `Implements:` and `Stories:` lines. No task has a frontmatter field
   holding such an id (`needs`, `tags` and `reported_by` hold element ids). So the rule holds for
   the tasks only if the console reads references from the body; if it reads frontmatter fields
   alone, it would flag all 11. Unverified here: ask the approver to open the console after the
   change (the Handoff check) and, if the tasks are flagged, drop the `requires` rule.
2. **`adr`, `decision-log`, `tech-spec`.** From the same `grep -c` over `docs/memory/*/*.md`:
   - `tech-spec` (`spec-001`): 28 citations. Requiring a requirement holds.
   - `adr`: all 7 (`adr-001` … `adr-007`) cite one (1 … 3 each). Requiring holds today, but an ADR
     is raised by a decision about a contract and need not trace to a requirement
     (directive `adr-bounds`); recommend **not** requiring it, so a future ADR is not flagged for
     the lack of one.
   - `decision-log`: 0 of 6 cite one. Do **not** require it.
   Recommendation: `requires` for `task` and `tech-spec`.
3. **How the file is checked.** The console reports a `ui.yaml` that does not parse or match its
   schema in Configuration and in `GET /api/p/<pid>/config` (the request's text). That is the check
   after the push (Handoff); before it, `apply` checks that the file parses as YAML and that the
   `match` regular expression compiles and matches `R-05`, `US-1-01`, `US-10-01` and not `R-5` (a
   local `node` one-liner, whose output is recorded in the `apply` note). The runner does not read
   the file, so no bound check covers it.
4. **Where it is written.** `docs/pack-deviations.md` gets a new entry (next number after D16):
   the project adds `.wingfoil/ui.yaml`, a presentation file of the console that no pack ships and
   that touches no workflow, role, directive or Memory type. `AGENTS.md`, outside its generated
   region (in "This project"), gets one line: `.wingfoil/ui.yaml` maps the Memory types to the
   console's categories and recognises the requirement and story ids; it is governance, changed
   through `governance-evolution`.
5. **`progress`, `holds`, `artifacts`.** Not wanted now: nothing in the request needs them, and
   leaving them out keeps the console's defaults.
6. **Draft's other lines.** The id pattern `^(R-\d{2}|US-\d{1,2}-\d{2})$` matches the shapes in
   `docs/bootstrap/requirements.md` and `stories.md`; the seven `categories` keys are exactly the
   directories of `ls docs/memory`. No change.

**Proposed final file:** the draft with `requires` extended to `tech-spec`:

```yaml
version: 1
taxonomy:
  categories: {task: work, bug: defect, adr: decision, decision-log: decision, tech-spec: spec, release: release, release-line: release}
  patterns:
    - match: ^(R-\d{2}|US-\d{1,2}-\d{2})$
      category: requirement
  requires:
    task: [requirement]
    tech-spec: [requirement]
```
