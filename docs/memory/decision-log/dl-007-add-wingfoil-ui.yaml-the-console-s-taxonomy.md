---
type: decision-log
format: 1
title: "Add .wingfoil/ui.yaml: the console's taxonomy"
origin: governance-evolution-1-4-plan
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: dl-007-add-wingfoil-ui.yaml-the-console-s-taxonomy
status: draft
rejection_reason: "cd ~/Workspaces/wingfoil_project/runner-lines/wingfoil-benchmark-trunk && git push \"$(git remote get-url origin)\" main && git fetch origin"
---

## Context

Should the project add `.wingfoil/ui.yaml`, so that the local WingFoil UI console (0.3.0) shows a
taxonomy of the Memory types and recognises the requirement and story ids the elements cite?
Today the repository has no such file, and the console's Configuration > Taxonomy, traceability
and reference coverage are empty (the approver's request, `trunk:governance-evolution-1-4-plan`,
Context). The console's preset would write and commit the file in the runner's trunk checkout, and
`.wingfoil/` is governance, so the change goes through `governance-evolution` and the approver.

Evidence (assessment in the Execution Notes of `trunk:governance-evolution-1-4-plan`): the Memory
types are the seven directories of `docs/memory/` (`adr`, `bug`, `decision-log`, `release`,
`release-line`, `task`, `tech-spec`); each of the 11 tasks cites a requirement or story id in its
body (`grep -c "R-[0-9][0-9]\|US-[0-9]*-[0-9][0-9]" docs/memory/task/*.md` gives 2, task-011: 3);
`spec-001` cites 28; all 7 ADRs cite 1 to 3; 0 of 6 decision-logs cite one. The console's schema is
not in this checkout (`node_modules/wingfoil` 0.3.2 holds only `dist/`; the search found no
schema), so whether the console reads references from the body is unverified here.

## Options

- **A. Add the file as the draft has it** (`requires` for `task` only). Cost: `tech-spec` is not
  checked. Gives the smallest rule.
- **B. Add the draft with `requires` extended to `tech-spec`** (the assessment's recommendation).
  Cost: one more rule that could be flagged if the console reads frontmatter only. Gives the
  check on the two types that always trace to a requirement.
- **C. Also require `adr` (and `decision-log`).** Cost: an ADR is raised by a decision about a
  contract and need not trace to a requirement (directive `adr-bounds`), and 0 of 6 decision-logs
  cite one, so each would be flagged.
- **D. Do not add the file.** The console stays without taxonomy.

## Decision

**Proposed** by the facilitator (Claude Sonnet): **option B.** It holds only once the approver
approves this decision-log; the approval covers the points below together. To change one point,
reject with the reason.

1. **The file** `.wingfoil/ui.yaml`, exactly:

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
       task: [requirement]
       tech-spec: [requirement]
   ```

2. **`requires`:** `task` and `tech-spec` only; not `adr`, not `decision-log` (option C's reasons).
3. **`progress`, `holds`, `artifacts`:** left out; the console keeps its defaults.
4. **Check:** before the push, `apply` checks that the file parses as YAML and that the `match`
   expression compiles and matches `R-05`, `US-1-01`, `US-10-01` and not `R-5`, and records the
   output in its note. After the push, the approver opens the project in the console and checks
   that Configuration > Taxonomy shows the categories with no `ui.yaml` warning and that the tasks
   are not flagged; if they are, the `requires` rules are dropped through a new
   `governance-evolution`. The runner does not read the file, so no bound check covers it.
5. **Where it is written:** `docs/pack-deviations.md` gets a new entry after D16 (the project adds a
   console presentation file that no pack ships and that touches no workflow, role, directive or
   Memory type); `AGENTS.md`, outside its generated region, gets one line saying the file maps the
   Memory types to the console's categories, recognises the requirement and story ids, and is
   changed through `governance-evolution`.

**Consequences:** the console shows the taxonomy and the reference coverage; no workflow, role,
directive, Memory type or bound check changes.

## Execution Notes

Raised by `propose` of `trunk:governance-evolution-1-4-plan`.
