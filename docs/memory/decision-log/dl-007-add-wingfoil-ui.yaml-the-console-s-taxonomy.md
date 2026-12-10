---
type: decision-log
format: 1
title: "Add .wingfoil/ui.yaml: the console's taxonomy"
origin: governance-evolution-1-4-plan
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: dl-007-add-wingfoil-ui.yaml-the-console-s-taxonomy
status: ready
---

## Context

Should the project add `.wingfoil/ui.yaml`, so that the local WingFoil UI console (0.3.0) shows a
taxonomy of the Memory types and recognises the requirement and story ids? Today the repository has
no such file, and the console's Configuration > Taxonomy, traceability and reference coverage are
empty (the approver's request, `trunk:governance-evolution-1-4-plan`, Context). `.wingfoil/` is
governance, so the change goes through `governance-evolution` and the approver.

This is the revision of this decision-log after the approver rejected its first version (a push
command was pasted as the reason by mistake). The approver's ruling
(N-040) gives the intended reasons, applied here:

- The pattern `^(R-\d{2}|US-\d{1,2}-\d{2})$` holds 3 quantifiers, and the console refuses it
  ("at most 2 quantifiers", `patternProblem` of WingFoil UI 0.3.0). The replacement is
  `^R-\d\d$|^US-\d\d?-\d\d$`, which the console accepts and which matches `R-05`, `US-1-01`,
  `US-10-01` and not `R-5`, `R-055`, `US-1-1`.
- `requires` is left empty (`{}`): the console reads references from top-level frontmatter values
  only (WingFoil UI `spec-005` section 4), and none of the 11 tasks and `spec-001` carries a
  requirement or story id there, so every one would be flagged.
- The rest of option B stands.

Evidence (assessment in the Execution Notes of `trunk:governance-evolution-1-4-plan`): the Memory
types are the seven directories of `docs/memory/` (`adr`, `bug`, `decision-log`, `release`,
`release-line`, `task`, `tech-spec`).

## Options

- **A. Add the file with the taxonomy and the pattern, `requires` empty.** Cost: the console does
  not flag a task or spec without a reference. Gives the taxonomy and the reference coverage with
  no false flags.
- **B. Add the file with `requires` for `task` and `tech-spec`.** Cost: every task and `spec-001`
  would be flagged, since the ids are in the body and not in top-level frontmatter. Rejected by the
  ruling.
- **C. Do not add the file.** The console stays without taxonomy.

## Decision

**Proposed** by the facilitator (Claude Sonnet): **option A**, which is the approver's ruling on
its first version (N-040). It holds only once the approver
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
       - match: ^R-\d\d$|^US-\d\d?-\d\d$
         category: requirement
     requires: {}
   ```

2. **`requires`:** empty, for every type (the reason above).
3. **`progress`, `holds`, `artifacts`:** left out; the console keeps its defaults.
4. **Check:** before the push, `apply` checks that the file parses as YAML and that the `match`
   expression compiles, has at most 2 quantifiers, and matches `R-05`, `US-1-01`, `US-10-01` and
   not `R-5`, `R-055`, `US-1-1`, and records the output in its note. After the push, the approver
   opens the project in the console and checks that Configuration > Taxonomy shows the categories
   with no `ui.yaml` warning. The runner does not read the file, so no bound check covers it.
5. **Where it is written:** `docs/pack-deviations.md` gets a new entry after D16 (the project adds a
   console presentation file that no pack ships and that touches no workflow, role, directive or
   Memory type); `AGENTS.md`, outside its generated region, gets one line saying the file maps the
   Memory types to the console's categories, recognises the requirement and story ids, and is
   changed through `governance-evolution`.

**Consequences:** the console shows the taxonomy; no workflow, role, directive, Memory type or bound
check changes.

## Execution Notes

Raised by `propose` of `trunk:governance-evolution-1-4-plan`; revised after the rejection of its
first version. The revision was first written as a new element,
`trunk:dl-008-add-wingfoil-ui.yaml-the-console-s-taxonomy`, from which the propose step cannot
complete (after a reject the step revises this element); that element also took the number of
`trunk:dl-008-bound-the-review-rejects-of-0.1.0-to-the-declared-inputs-and-the-named-cases`. In
the approver's session its text was moved here unchanged except for these references. The
duplicate stays in-discussion while this instance is open (the step's evidence counts every
decision-log it created) and is deprecated once the instance closes.

### apply (facilitator, Claude Sonnet, 2026-12-10)

- **Point 1:** `.wingfoil/ui.yaml` written exactly as point 1 gives it, commit `68858c7`.
- **Points 2, 3:** `requires: {}`; `progress`, `holds`, `artifacts` left out. Evidence: the file,
  `git show 68858c7 -- .wingfoil/ui.yaml`.
- **Point 4, the check before the push:** a throwaway `node:test` file outside the repository
  (`node --test <tmp>/ui-yaml.test.mjs`, the file read from `<trunk checkout>`, parsed with the
  `yaml` package of its `node_modules`) gave `# tests 8 · # pass 8 · # fail 0`: the file parses
  as YAML (`version: 1`, seven categories, one pattern, `requires: {}`), the `match` expression
  compiles, holds 1 quantifier (the `?` of `\d\d?`; `\d\d` holds none), matches `R-05`,
  `US-1-01`, `US-10-01` and does not match `R-5`, `R-055`, `US-1-1`. After the push, the approver
  opens the project in the console and checks Configuration > Taxonomy (no `ui.yaml` warning);
  no bound check covers it.
- **The configuration loads:** `node scripts/checks/governance-valid.mjs` after commit `68858c7`:
  `ok: the configuration loads with no diagnostic (7 loaders)`.
- **Point 5:** `docs/pack-deviations.md` gets **D18** (the decision says "a new entry after D16";
  D17 already exists, from `trunk:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node`,
  so the new one is D18), version 1.3 → 1.4; `AGENTS.md`, outside its generated region, gets the
  line **The console** under "This project". Commit `eb6d498`.
- **Not done here:** no push (the runner's); the duplicate
  `trunk:dl-008-add-wingfoil-ui.yaml-the-console-s-taxonomy` stays in-discussion until the instance
  closes, as said above.
