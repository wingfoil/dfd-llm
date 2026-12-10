# Notices

**Source:** directive `runner` (docs/bootstrap/bootstrap.md § 7)

The runner's queue of what waits for the approver or blocks the trunk. The runner appends an entry
when it stops: a gate waits for the approver, the weekly token budget is spent, a task is rejected
twice in review, three runs fail in a row. An entry is closed with the runner's `--close`, never by
editing this file: its status becomes `closed` with the date and how.

Each entry: the element (`trunk:<id>`), the reason, the exact command that unblocks it.

## Open

<!-- runner:open -->

<!-- key:budget-trunk-2026-W50 -->
### N-046 · 2026-12-10 · trunk:runner

- **Status:** open
- **Kind:** budget
- **Opened:** 2026-12-10T07:57:40Z
- **Line:** trunk
- **Element:** trunk:runner
- **Reason:** the weekly token budget is spent (25250486 of 25000000 weighted tokens, 2026-W50)
- **Unblock:** `wait for the next week, or raise lines.trunk.weekly_token_budget in config/runner.yaml (governance-evolution, on the trunk)`

## Closed

<!-- runner:closed -->

<!-- key:gate-trunk-governance-evolution-1-4-plan-governance-evolution.approve@decision-log:dl-007-add-wingfoil-ui.yaml-the-console-s-taxonomy -->
### N-045 · 2026-12-10 · trunk:dl-007-add-wingfoil-ui.yaml-the-console-s-taxonomy

- **Status:** closed 2026-12-10T07:40:31Z — the approver ruled the gate
- **Kind:** gate
- **Opened:** 2026-12-10T07:38:00Z
- **Line:** trunk
- **Element:** trunk:dl-007-add-wingfoil-ui.yaml-the-console-s-taxonomy
- **Reason:** governance-evolution.approve@decision-log:dl-007-add-wingfoil-ui.yaml-the-console-s-taxonomy waits for the approver
- **Ready:** no: the last run dl-007-add-wingfoil-ui.yaml-the-console-s-taxonomy/propose/4 ended error
- **Head:** c45f5e76
- **Evidence:** run dl-007-add-wingfoil-ui.yaml-the-console-s-taxonomy/propose/4 error
- **Unblock:** `cd <runner home> && node scripts/runner/gate.mjs --line trunk N-045 --reason 'Approved governance-evolution.approve@decision-log:dl-007-add-wingfoil-ui.yaml-the-console-s-taxonomy at c45f5e76: run dl-007-add-wingfoil-ui.yaml-the-console-s-taxonomy/propose/4 error'`

<!-- key:halt-trunk-errors -->
### N-044 · 2026-12-09 · trunk:dl-007-add-wingfoil-ui.yaml-the-console-s-taxonomy

- **Status:** closed 2026-12-10T07:37:48Z — resumed by the approver
- **Kind:** halt
- **Opened:** 2026-12-09T19:29:42Z
- **Line:** trunk
- **Element:** trunk:dl-007-add-wingfoil-ui.yaml-the-console-s-taxonomy
- **Reason:** 3 errors in a row, the last: finalize: {"error":"phase 'governance-evolution.propose' completes from its evidence: created"}; fix the cause first (npx wingfoil agent list)
- **Unblock:** `cd <runner home> && node scripts/runner/run.mjs --line trunk --resume`

<!-- key:gate-trunk-sw-life-cycle-1-plan-origin-decision-log.approve@decision-log:dl-008-bound-the-review-rejects-of-0.1.0-to-the-declared-inputs-and-the-named-cases -->
### N-043 · 2026-12-09 · trunk:dl-008-bound-the-review-rejects-of-0.1.0-to-the-declared-inputs-and-the-named-cases

- **Status:** closed 2026-12-09T19:27:06Z — the approver ruled the gate
- **Kind:** gate
- **Opened:** 2026-12-09T19:22:36Z
- **Line:** trunk
- **Element:** trunk:dl-008-bound-the-review-rejects-of-0.1.0-to-the-declared-inputs-and-the-named-cases
- **Reason:** origin-decision-log.approve@decision-log:dl-008-bound-the-review-rejects-of-0.1.0-to-the-declared-inputs-and-the-named-cases waits for the approver
- **Ready:** yes
- **Head:** f7d8b6f1
- **Evidence:** no run recorded on this element
- **Unblock:** `cd <runner home> && node scripts/runner/gate.mjs --line trunk N-043 --reason 'Approved origin-decision-log.approve@decision-log:dl-008-bound-the-review-rejects-of-0.1.0-to-the-declared-inputs-and-the-named-cases at f7d8b6f1: no run recorded on this element'`

<!-- key:halt-trunk-rejected-task-009-one-call-input-override-run-and-outcome -->
### N-042 · 2026-12-09 · trunk:task-009-one-call-input-override-run-and-outcome

- **Status:** closed 2026-12-09T19:14:28Z — resumed by the approver
- **Kind:** halt
- **Opened:** 2026-12-09T19:09:28Z
- **Line:** trunk
- **Element:** trunk:task-009-one-call-input-override-run-and-outcome
- **Reason:** trunk:task-009-one-call-input-override-run-and-outcome rejected 2 times in review: rule it first (npx wingfoil memory history task-009-one-call-input-override-run-and-outcome)
- **Unblock:** `cd <runner home> && node scripts/runner/run.mjs --line trunk --resume`

<!-- key:decision-trunk-dl-007-add-wingfoil-ui.yaml-the-console-s-taxonomy/propose/1 -->
### N-040 · 2026-12-09 · trunk:dl-007-add-wingfoil-ui.yaml-the-console-s-taxonomy

- **Status:** closed 2026-12-09T19:14:18Z — approved by the approver: Yes, the reject reason was pasted by mistake. The intended reason: the pattern ^(R-\d{2}|US-\d{1,2}-\d{2})$ holds 3 quantifiers and the console refuses it ("at most 2 quantifiers", patternProblem of WingFoil UI 0.3.0); use ^R-\d\d$|^US-\d\d?-\d\d$, which it accepts and which matches R-05, US-1-01, US-10-01 and not R-5, R-055, US-1-1. Leave requires empty ({}): the console reads references from top-level frontmatter values only (WingFoil UI spec-005 section 4), and none of the 11 tasks and spec-001 carries a requirement or story id there, so every one would be flagged. The rest of option B stands.
- **Kind:** decision
- **Opened:** 2026-12-09T18:02:11Z
- **Line:** trunk
- **Element:** trunk:dl-007-add-wingfoil-ui.yaml-the-console-s-taxonomy
- **Reason:** decision (run dl-007-add-wingfoil-ui.yaml-the-console-s-taxonomy/propose/1): was the reject reason on trunk:dl-007-add-wingfoil-ui.yaml-the-console-s-taxonomy (a push command for wingfoil-benchmark-trunk) pasted by mistake, and which point of the proposal should change?
- **Unblock:** `cd <runner home> && node scripts/runner/gate.mjs --line trunk N-040 --reason "<ruling>" [--reject]`

<!-- key:halt-trunk-rejected-task-009-one-call-input-override-run-and-outcome -->
### N-041 · 2026-12-09 · trunk:task-009-one-call-input-override-run-and-outcome

- **Status:** closed 2026-12-09T18:59:02Z — resumed by the approver
- **Kind:** halt
- **Opened:** 2026-12-09T18:39:05Z
- **Line:** trunk
- **Element:** trunk:task-009-one-call-input-override-run-and-outcome
- **Reason:** trunk:task-009-one-call-input-override-run-and-outcome rejected 2 times in review: rule it first (npx wingfoil memory history task-009-one-call-input-override-run-and-outcome)
- **Unblock:** `cd <runner home> && node scripts/runner/run.mjs --line trunk --resume`

<!-- key:gate-trunk-governance-evolution-1-4-plan-governance-evolution.approve@decision-log:dl-007-add-wingfoil-ui.yaml-the-console-s-taxonomy -->
### N-039 · 2026-12-09 · trunk:dl-007-add-wingfoil-ui.yaml-the-console-s-taxonomy

- **Status:** closed 2026-12-09T17:58:43Z — the approver ruled the gate
- **Kind:** gate
- **Opened:** 2026-12-09T17:52:04Z
- **Line:** trunk
- **Element:** trunk:dl-007-add-wingfoil-ui.yaml-the-console-s-taxonomy
- **Reason:** governance-evolution.approve@decision-log:dl-007-add-wingfoil-ui.yaml-the-console-s-taxonomy waits for the approver
- **Ready:** yes
- **Head:** 23663324
- **Evidence:** no run recorded on this element
- **Unblock:** `cd <runner home> && node scripts/runner/gate.mjs --line trunk N-039 --reason 'Approved governance-evolution.approve@decision-log:dl-007-add-wingfoil-ui.yaml-the-console-s-taxonomy at 23663324: no run recorded on this element'`

<!-- key:halt-trunk-rejected-task-008-agent-availability-resolution-and-the-version-warning -->
### N-038 · 2026-12-09 · trunk:task-008-agent-availability-resolution-and-the-version-warning

- **Status:** closed 2026-12-09T17:43:16Z — resumed by the approver
- **Kind:** halt
- **Opened:** 2026-12-09T14:31:41Z
- **Line:** trunk
- **Element:** trunk:task-008-agent-availability-resolution-and-the-version-warning
- **Reason:** trunk:task-008-agent-availability-resolution-and-the-version-warning rejected 2 times in review: rule it first (npx wingfoil memory history task-008-agent-availability-resolution-and-the-version-warning)
- **Unblock:** `cd <runner home> && node scripts/runner/run.mjs --line trunk --resume`

<!-- key:blocked-trunk-task-004-the-configuration-and-its-form-check/review/7 -->
### N-037 · 2026-12-09 · trunk:task-004-the-configuration-and-its-form-check

- **Status:** closed 2026-12-09T13:30:45Z — The approver amended the Cases of trunk:task-004-the-configuration-and-its-form-check with the public checks of trunk:adr-007-establish-the-public-configuration-schema-acceptance-coverage item 1
- **Kind:** blocked
- **Opened:** 2026-12-09T13:14:40Z
- **Line:** trunk
- **Element:** trunk:task-004-the-configuration-and-its-form-check
- **Reason:** blocked (run task-004-the-configuration-and-its-form-check/review/7): the approver must record the task Cases required by trunk:adr-007-establish-the-public-configuration-schema-acceptance-coverage
- **Unblock:** `cd <runner home> && node scripts/runner/run.mjs --line trunk --close N-037 --how "<what solved it>"`

<!-- key:gate-trunk-sw-life-cycle-1-plan-origin-adr.approve@adr:adr-007-establish-the-public-configuration-schema-acceptance-coverage -->
### N-036 · 2026-12-09 · trunk:adr-007-establish-the-public-configuration-schema-acceptance-coverage

- **Status:** closed 2026-12-09T11:27:24Z — the approver ruled the gate
- **Kind:** gate
- **Opened:** 2026-12-09T11:25:13Z
- **Line:** trunk
- **Element:** trunk:adr-007-establish-the-public-configuration-schema-acceptance-coverage
- **Reason:** origin-adr.approve@adr:adr-007-establish-the-public-configuration-schema-acceptance-coverage waits for the approver
- **Ready:** yes
- **Head:** 65baf2a7
- **Evidence:** run adr-007-establish-the-public-configuration-schema-acceptance-coverage/capture/1 completed
- **Unblock:** `cd <runner home> && node scripts/runner/gate.mjs --line trunk N-036 --reason 'Approved origin-adr.approve@adr:adr-007-establish-the-public-configuration-schema-acceptance-coverage at 65baf2a7: run adr-007-establish-the-public-configuration-schema-acceptance-coverage/capture/1 completed'`

<!-- key:halt-trunk-rejected-task-004-the-configuration-and-its-form-check -->
### N-035 · 2026-12-09 · trunk:task-004-the-configuration-and-its-form-check

- **Status:** closed 2026-12-09T11:15:57Z — resumed by the approver
- **Kind:** halt
- **Opened:** 2026-12-09T10:40:04Z
- **Line:** trunk
- **Element:** trunk:task-004-the-configuration-and-its-form-check
- **Reason:** trunk:task-004-the-configuration-and-its-form-check rejected 2 times in review: rule it first (npx wingfoil memory history task-004-the-configuration-and-its-form-check)
- **Unblock:** `cd <runner home> && node scripts/runner/run.mjs --line trunk --resume`

<!-- key:halt-trunk-rejected-task-006-the-default-transport -->
### N-034 · 2026-12-09 · trunk:task-006-the-default-transport

- **Status:** closed 2026-12-09T10:04:57Z — resumed by the approver
- **Kind:** halt
- **Opened:** 2026-12-09T09:53:58Z
- **Line:** trunk
- **Element:** trunk:task-006-the-default-transport
- **Reason:** trunk:task-006-the-default-transport rejected 2 times in review: rule it first (npx wingfoil memory history task-006-the-default-transport)
- **Unblock:** `cd <runner home> && node scripts/runner/run.mjs --line trunk --resume`

<!-- key:gate-trunk-sw-life-cycle-1-plan-origin-adr.approve@adr:adr-006-choose-the-identity-policy-for-run-directory-teardown-fallback -->
### N-033 · 2026-12-09 · trunk:adr-006-choose-the-identity-policy-for-run-directory-teardown-fallback

- **Status:** closed 2026-12-09T09:47:02Z — the approver ruled the gate
- **Kind:** gate
- **Opened:** 2026-12-09T08:48:42Z
- **Line:** trunk
- **Element:** trunk:adr-006-choose-the-identity-policy-for-run-directory-teardown-fallback
- **Reason:** origin-adr.approve@adr:adr-006-choose-the-identity-policy-for-run-directory-teardown-fallback waits for the approver
- **Ready:** yes
- **Head:** 3758594c
- **Evidence:** run adr-006-choose-the-identity-policy-for-run-directory-teardown-fallback/capture/1 completed
- **Unblock:** `cd <runner home> && node scripts/runner/gate.mjs --line trunk N-033 --reason 'Approved origin-adr.approve@adr:adr-006-choose-the-identity-policy-for-run-directory-teardown-fallback at 3758594c: run adr-006-choose-the-identity-policy-for-run-directory-teardown-fallback/capture/1 completed'`

<!-- key:halt-trunk-rejected-task-006-the-default-transport -->
### N-032 · 2026-12-09 · trunk:task-006-the-default-transport

- **Status:** closed 2026-12-09T08:39:17Z — resumed by the approver
- **Kind:** halt
- **Opened:** 2026-12-09T08:35:27Z
- **Line:** trunk
- **Element:** trunk:task-006-the-default-transport
- **Reason:** trunk:task-006-the-default-transport rejected 2 times in review: rule it first (npx wingfoil memory history task-006-the-default-transport)
- **Unblock:** `cd <runner home> && node scripts/runner/run.mjs --line trunk --resume`

<!-- key:gate-trunk-sw-life-cycle-1-plan-origin-adr.approve@adr:adr-005-choose-the-run-directory-teardown-strategy -->
### N-031 · 2026-12-09 · trunk:adr-005-choose-the-run-directory-teardown-strategy

- **Status:** closed 2026-12-09T08:13:07Z — the approver ruled the gate
- **Kind:** gate
- **Opened:** 2026-12-09T08:00:14Z
- **Line:** trunk
- **Element:** trunk:adr-005-choose-the-run-directory-teardown-strategy
- **Reason:** origin-adr.approve@adr:adr-005-choose-the-run-directory-teardown-strategy waits for the approver
- **Ready:** yes
- **Head:** 032045d4
- **Evidence:** run adr-005-choose-the-run-directory-teardown-strategy/capture/1 completed
- **Unblock:** `cd <runner home> && node scripts/runner/gate.mjs --line trunk N-031 --reason 'Approved origin-adr.approve@adr:adr-005-choose-the-run-directory-teardown-strategy at 032045d4: run adr-005-choose-the-run-directory-teardown-strategy/capture/1 completed'`

<!-- key:halt-trunk-rejected-task-006-the-default-transport -->
### N-030 · 2026-12-08 · trunk:task-006-the-default-transport

- **Status:** closed 2026-12-09T07:56:48Z — resumed by the approver
- **Kind:** halt
- **Opened:** 2026-12-08T20:39:01Z
- **Line:** trunk
- **Element:** trunk:task-006-the-default-transport
- **Reason:** trunk:task-006-the-default-transport rejected 2 times in review: rule it first (npx wingfoil memory history task-006-the-default-transport)
- **Unblock:** `cd <runner home> && node scripts/runner/run.mjs --line trunk --resume`

<!-- key:gate-trunk-sw-life-cycle-1-plan-origin-adr.approve@adr:adr-004-close-the-reference-language-of-call-schemas -->
### N-027 · 2026-12-08 · trunk:adr-004-close-the-reference-language-of-call-schemas

- **Status:** closed 2026-12-08T19:22:59Z — the approver ruled the gate
- **Kind:** gate
- **Opened:** 2026-12-08T17:10:57Z
- **Line:** trunk
- **Element:** trunk:adr-004-close-the-reference-language-of-call-schemas
- **Reason:** origin-adr.approve@adr:adr-004-close-the-reference-language-of-call-schemas waits for the approver
- **Ready:** yes
- **Head:** d07ae976
- **Evidence:** run adr-004-close-the-reference-language-of-call-schemas/capture/1 completed
- **Unblock:** `cd <runner home> && node scripts/runner/gate.mjs --line trunk N-027 --reason 'Approved origin-adr.approve@adr:adr-004-close-the-reference-language-of-call-schemas at d07ae976: run adr-004-close-the-reference-language-of-call-schemas/capture/1 completed'`

<!-- key:gate-trunk-sw-life-cycle-1-plan-origin-decision-log.approve@decision-log:dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0 -->
### N-028 · 2026-12-08 · trunk:dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0

- **Status:** closed 2026-12-08T19:22:59Z — the approver ruled the gate
- **Kind:** gate
- **Opened:** 2026-12-08T17:21:40Z
- **Line:** trunk
- **Element:** trunk:dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0
- **Reason:** origin-decision-log.approve@decision-log:dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0 waits for the approver
- **Ready:** yes
- **Head:** e541d8f5
- **Evidence:** run dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0/capture/1 completed
- **Unblock:** `cd <runner home> && node scripts/runner/gate.mjs --line trunk N-028 --reason 'Approved origin-decision-log.approve@decision-log:dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0 at e541d8f5: run dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0/capture/1 completed'`

<!-- key:decision-trunk-task-007-the-claude-code-adapter/start/3 -->
### N-029 · 2026-12-08 · trunk:task-007-the-claude-code-adapter

- **Status:** closed 2026-12-08T19:22:49Z — approved by the approver: Approved: the argument order of spec-001 section 7.3 is the contract and buildArgs returns it exactly; the comparison with success.json checks the same flags, each paired with its value, the order between flags ignored, with the recording model sonnet. The CLI does not depend on the order: the recording was made with the other one.
- **Kind:** decision
- **Opened:** 2026-12-08T17:23:09Z
- **Line:** trunk
- **Element:** trunk:task-007-the-claude-code-adapter
- **Reason:** decision (run task-007-the-claude-code-adapter/start/3): For trunk:task-007-the-claude-code-adapter, is the argument order of spec-001 § 7.3 the contract, with success.json compared only for the same flags and values (order between flags ignored, model sonnet)? Approve = yes; reject = the order recorded in success.json is the contract and § 7.3 and the Acceptance are amended to it.
- **Unblock:** `cd <runner home> && node scripts/runner/gate.mjs --line trunk N-029 --reason "<ruling>" [--reject]`

<!-- key:decision-trunk-task-002-canonical-json-and-the-validator-factories/refactor/5 -->
### N-025 · 2026-12-08 · trunk:task-002-canonical-json-and-the-validator-factories

- **Status:** closed 2026-12-08T16:59:55Z — approved by the approver: Subject reviewed (adr-001, adr-002, adr-003). One fourth ADR is allowed, the last on the subject. It does not add one more refusal: it replaces the case-by-case refusals with a closed reference language for call schemas, checked in the existing walk: $id only at the root (adr-003 items 1 and 2 stay); $ref only as # or as #/ followed by a JSON Pointer with ~0 and ~1 escapes and no percent sign; no $anchor at any position (it supersedes adr-003 item 3: the approver probe shows a root $anchor referenced from a plain items subschema does not resolve in Ajv 8.20.0); no member named $id in $defs or dependentSchemas. The ADR rests on probes the developer runs and records, since the architect run cannot run node. After it, a form inside that language that Ajv still resolves wrongly is a bug raised through bug-ingest, not an ADR.
- **Kind:** decision
- **Opened:** 2026-12-08T16:09:17Z
- **Line:** trunk
- **Element:** trunk:task-002-canonical-json-and-the-validator-factories
- **Reason:** decision (run task-002-canonical-json-and-the-validator-factories/refactor/5): Having reviewed the Ajv subject (adr-001, adr-002, adr-003), do you allow a fourth ADR to settle the five reference forms that still resolve wrongly, listed in the `refactor (round 5)` note of trunk:task-002-canonical-json-and-the-validator-factories?
- **Unblock:** `cd <runner home> && node scripts/runner/gate.mjs --line trunk N-025 --reason "<ruling>" [--reject]`

<!-- key:halt-trunk-rejected-task-006-the-default-transport -->
### N-026 · 2026-12-08 · trunk:task-006-the-default-transport

- **Status:** closed 2026-12-08T16:59:07Z — resumed by the approver
- **Kind:** halt
- **Opened:** 2026-12-08T16:32:16Z
- **Line:** trunk
- **Element:** trunk:task-006-the-default-transport
- **Reason:** trunk:task-006-the-default-transport rejected 2 times in review: rule it first (npx wingfoil memory history task-006-the-default-transport)
- **Unblock:** `cd <runner home> && node scripts/runner/run.mjs --line trunk --resume`

<!-- key:gate-trunk-sw-life-cycle-1-plan-origin-adr.approve@adr:adr-003-resolve-static-references-to-embedded-call-schema-resources -->
### N-024 · 2026-12-08 · trunk:adr-003-resolve-static-references-to-embedded-call-schema-resources

- **Status:** closed 2026-12-08T15:53:23Z — the approver ruled the gate
- **Kind:** gate
- **Opened:** 2026-12-08T15:45:46Z
- **Line:** trunk
- **Element:** trunk:adr-003-resolve-static-references-to-embedded-call-schema-resources
- **Reason:** origin-adr.approve@adr:adr-003-resolve-static-references-to-embedded-call-schema-resources waits for the approver
- **Ready:** yes
- **Head:** ec6ca301
- **Evidence:** run adr-003-resolve-static-references-to-embedded-call-schema-resources/capture/1 completed
- **Unblock:** `cd <runner home> && node scripts/runner/gate.mjs --line trunk N-024 --reason 'Approved origin-adr.approve@adr:adr-003-resolve-static-references-to-embedded-call-schema-resources at ec6ca301: run adr-003-resolve-static-references-to-embedded-call-schema-resources/capture/1 completed'`

<!-- key:halt-trunk-rejected-task-002-canonical-json-and-the-validator-factories -->
### N-023 · 2026-12-08 · trunk:task-002-canonical-json-and-the-validator-factories

- **Status:** closed 2026-12-08T15:41:49Z — resumed by the approver
- **Kind:** halt
- **Opened:** 2026-12-08T15:25:02Z
- **Line:** trunk
- **Element:** trunk:task-002-canonical-json-and-the-validator-factories
- **Reason:** trunk:task-002-canonical-json-and-the-validator-factories rejected 2 times in review: rule it first (npx wingfoil memory history task-002-canonical-json-and-the-validator-factories)
- **Unblock:** `cd <runner home> && node scripts/runner/run.mjs --line trunk --resume`

<!-- key:gate-trunk-sw-life-cycle-1-plan-origin-adr.approve@adr:adr-002-handle-the-json-object-member-names-that-ajv-8.20.0-validates-wrongly -->
### N-022 · 2026-12-08 · trunk:adr-002-handle-the-json-object-member-names-that-ajv-8.20.0-validates-wrongly

- **Status:** closed 2026-12-08T14:43:33Z — the approver ruled the gate
- **Kind:** gate
- **Opened:** 2026-12-08T14:39:04Z
- **Line:** trunk
- **Element:** trunk:adr-002-handle-the-json-object-member-names-that-ajv-8.20.0-validates-wrongly
- **Reason:** origin-adr.approve@adr:adr-002-handle-the-json-object-member-names-that-ajv-8.20.0-validates-wrongly waits for the approver
- **Ready:** yes
- **Head:** bc469273
- **Evidence:** run adr-002-handle-the-json-object-member-names-that-ajv-8.20.0-validates-wrongly/capture/1 completed
- **Unblock:** `cd <runner home> && node scripts/runner/gate.mjs --line trunk N-022 --reason 'Approved origin-adr.approve@adr:adr-002-handle-the-json-object-member-names-that-ajv-8.20.0-validates-wrongly at bc469273: run adr-002-handle-the-json-object-member-names-that-ajv-8.20.0-validates-wrongly/capture/1 completed'`

<!-- key:failure-trunk-git_fetch_-q_origin_ssh_Could_not_resolve_hostname_github. -->
### N-021 · 2026-12-06 · trunk:runner

- **Status:** closed 2026-12-08T14:10:46Z — the line ran again without a failure
- **Kind:** failure
- **Opened:** 2026-12-06T17:36:49Z
- **Line:** trunk
- **Element:** trunk:runner
- **Reason:** runner failure: git fetch -q origin: ssh: Could not resolve hostname github.com: Temporary failure in name resolution (the notice closes by itself once the line runs again without a failure)
- **Unblock:** `cd <runner home> && node scripts/runner/run.mjs --line trunk --dry-run`

<!-- key:gate-trunk-sw-life-cycle-1-plan-origin-adr.approve@adr:adr-001-resolve-draft-2020-12-dynamic-references-in-standalone-call-schemas -->
### N-019 · 2026-12-05 · trunk:adr-001-resolve-draft-2020-12-dynamic-references-in-standalone-call-schemas

- **Status:** closed 2026-12-08T14:07:41Z — the approver ruled the gate
- **Kind:** gate
- **Opened:** 2026-12-05T16:02:10Z
- **Line:** trunk
- **Element:** trunk:adr-001-resolve-draft-2020-12-dynamic-references-in-standalone-call-schemas
- **Reason:** origin-adr.approve@adr:adr-001-resolve-draft-2020-12-dynamic-references-in-standalone-call-schemas waits for the approver
- **Ready:** yes
- **Head:** cf1adfdf
- **Evidence:** run adr-001-resolve-draft-2020-12-dynamic-references-in-standalone-call-schemas/capture/1 completed
- **Unblock:** `cd <runner home> && node scripts/runner/gate.mjs --line trunk N-019 --reason 'Approved origin-adr.approve@adr:adr-001-resolve-draft-2020-12-dynamic-references-in-standalone-call-schemas at cf1adfdf: run adr-001-resolve-draft-2020-12-dynamic-references-in-standalone-call-schemas/capture/1 completed'`

<!-- key:gate-trunk-sw-life-cycle-1-plan-origin-decision-log.approve@decision-log:dl-005-red-amendment-of-the-transport-tests-their-process.stdout-mock-swallows-the-test-runner-s-own-reports -->
### N-020 · 2026-12-05 · trunk:dl-005-red-amendment-of-the-transport-tests-their-process.stdout-mock-swallows-the-test-runner-s-own-reports

- **Status:** closed 2026-12-08T14:07:41Z — the approver ruled the gate
- **Kind:** gate
- **Opened:** 2026-12-05T16:14:04Z
- **Line:** trunk
- **Element:** trunk:dl-005-red-amendment-of-the-transport-tests-their-process.stdout-mock-swallows-the-test-runner-s-own-reports
- **Reason:** origin-decision-log.approve@decision-log:dl-005-red-amendment-of-the-transport-tests-their-process.stdout-mock-swallows-the-test-runner-s-own-reports waits for the approver
- **Ready:** yes
- **Head:** 3149f1c8
- **Evidence:** run dl-005-red-amendment-of-the-transport-tests-their-process.stdout-mock-swallows-the-test-runner-s-own-reports/capture/1 completed
- **Unblock:** `cd <runner home> && node scripts/runner/gate.mjs --line trunk N-020 --reason 'Approved origin-decision-log.approve@decision-log:dl-005-red-amendment-of-the-transport-tests-their-process.stdout-mock-swallows-the-test-runner-s-own-reports at 3149f1c8: run dl-005-red-amendment-of-the-transport-tests-their-process.stdout-mock-swallows-the-test-runner-s-own-reports/capture/1 completed'`

<!-- key:blocked-trunk-task-007-the-claude-code-adapter/start/2 -->
### N-016 · 2026-12-05 · trunk:task-007-the-claude-code-adapter

- **Status:** closed 2026-12-05T15:35:08Z — dl-004 applied; dl-004 in task-007's needs; stale worktree removed
- **Kind:** blocked
- **Opened:** 2026-12-05T13:31:18Z
- **Line:** trunk
- **Element:** trunk:task-007-the-claude-code-adapter
- **Reason:** blocked (run task-007-the-claude-code-adapter/start/2): the governance-evolution of bootstrap.md § 11 step 9 that closed notice N-013 reports as applied is not on main (task-007 needs only task-001, no decision-log beyond dl-003, paths.sources and paths.tests empty), so trunk:task-007-the-claude-code-adapter stays in backlog; same gap as notices N-014 and N-015
- **Unblock:** `cd <runner home> && node scripts/runner/run.mjs --line trunk --close N-016 --how "<what solved it>"`

<!-- key:blocked-trunk-task-006-the-default-transport/start/2 -->
### N-015 · 2026-12-05 · trunk:task-006-the-default-transport

- **Status:** closed 2026-12-05T15:35:02Z — dl-004 applied; @types/node in task-006's Acceptance and dl-004 in its needs; stale worktree removed
- **Kind:** blocked
- **Opened:** 2026-12-05T13:30:27Z
- **Line:** trunk
- **Element:** trunk:task-006-the-default-transport
- **Reason:** blocked (run task-006-the-default-transport/start/2): the governance-evolution of bootstrap.md § 11 step 9 that N-012 reports as applied is not on main (task-006 needs only task-001, no decision-log beyond dl-003, paths.sources and paths.tests empty, no types check), so trunk:task-006-the-default-transport stays in backlog; same gap as open notice N-014
- **Unblock:** `cd <runner home> && node scripts/runner/run.mjs --line trunk --close N-015 --how "<what solved it>"`

<!-- key:blocked-trunk-task-002-canonical-json-and-the-validator-factories/start/2 -->
### N-014 · 2026-12-05 · trunk:task-002-canonical-json-and-the-validator-factories

- **Status:** closed 2026-12-05T15:34:52Z — dl-004 applied: paths, types check, project directives, permissions; dl-004 in task-002's needs; stale worktree removed
- **Kind:** blocked
- **Opened:** 2026-12-05T13:29:37Z
- **Line:** trunk
- **Element:** trunk:task-002-canonical-json-and-the-validator-factories
- **Reason:** blocked (run task-002-canonical-json-and-the-validator-factories/start/2): the governance-evolution required by the N-011 ruling (spec-001 § 2.3) is not applied on main, so task-002 must stay in backlog; notices N-012 and N-013 say it was applied, but the repository does not show it
- **Unblock:** `cd <runner home> && node scripts/runner/run.mjs --line trunk --close N-014 --how "<what solved it>"`

<!-- key:blocked-trunk-dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node/apply/1 -->
### N-018 · 2026-12-05 · trunk:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node

- **Status:** closed 2026-12-05T15:31:12Z — the approver ran the memory amend of dl-004 P6 and P8 step 2 (spec 1.1, task-006, task-004, needs of tasks 002-011), pushed and levelled the runner home
- **Kind:** blocked
- **Opened:** 2026-12-05T14:42:55Z
- **Line:** trunk
- **Element:** trunk:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node
- **Reason:** blocked (run dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node/apply/1): `memory amend` needs approval authority (`user not authorized to approve type 'task'`), so the approver must run the amendments of P6 and P8 step 2 of trunk:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node; the commands are under "### apply" in docs/plans/governance-evolution-1-3-plan.md (commit 1402943); P1-P3, P5 and the reproduced part of P7 are committed
- **Unblock:** `cd <runner home> && node scripts/runner/run.mjs --line trunk --close N-018 --how "<what solved it>"`

<!-- key:gate-trunk-governance-evolution-1-3-plan-governance-evolution.approve@decision-log:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node -->
### N-017 · 2026-12-05 · trunk:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node

- **Status:** closed 2026-12-05T14:39:33Z — the approver ruled the gate
- **Kind:** gate
- **Opened:** 2026-12-05T13:40:45Z
- **Line:** trunk
- **Element:** trunk:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node
- **Reason:** governance-evolution.approve@decision-log:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node waits for the approver
- **Ready:** yes
- **Head:** 58cc39a2
- **Evidence:** no run recorded on this element
- **Unblock:** `cd <runner home> && node scripts/runner/gate.mjs --line trunk N-017 --reason 'Approved governance-evolution.approve@decision-log:dl-004-the-values-the-governance-lacked-after-task-001-paths-the-types-check-headless-permissions-the-project-directives-the-commands-and-types-node at 58cc39a2: no run recorded on this element'`

<!-- key:blocked-trunk-task-007-the-claude-code-adapter/start/1 -->
### N-013 · 2026-12-05 · trunk:task-007-the-claude-code-adapter

- **Status:** closed 2026-12-05T13:28:24Z — governance-evolution of bootstrap.md § 11 step 9 applied; its decision-log is in task-007's needs
- **Kind:** blocked
- **Opened:** 2026-12-05T13:23:17Z
- **Line:** trunk
- **Element:** trunk:task-007-the-claude-code-adapter
- **Reason:** blocked (run task-007-the-claude-code-adapter/start/1): trunk:task-007-the-claude-code-adapter must not start until the governance-evolution of trunk:spec-001-dfd-llm-library-specification § 2.3 is applied and in its needs; no sign of it was found, and the approver's ruling is already pending in notice N-011
- **Unblock:** `cd <runner home> && node scripts/runner/run.mjs --line trunk --close N-013 --how "<what solved it>"`

<!-- key:blocked-trunk-task-006-the-default-transport/start/1 -->
### N-012 · 2026-12-05 · trunk:task-006-the-default-transport

- **Status:** closed 2026-12-05T13:28:17Z — governance-evolution of bootstrap.md § 11 step 9 applied; its decision-log is in task-006's needs
- **Kind:** blocked
- **Opened:** 2026-12-05T13:22:17Z
- **Line:** trunk
- **Element:** trunk:task-006-the-default-transport
- **Reason:** blocked (run task-006-the-default-transport/start/1): trunk:task-006-the-default-transport must not start until the governance-evolution of trunk:spec-001-dfd-llm-library-specification § 2.3 is applied and in its needs; it has not been raised, and the approver's ruling is already pending in notice N-011
- **Unblock:** `cd <runner home> && node scripts/runner/run.mjs --line trunk --close N-012 --how "<what solved it>"`

<!-- key:decision-trunk-task-002-canonical-json-and-the-validator-factories/start/1 -->
### N-011 · 2026-12-05 · trunk:task-002-canonical-json-and-the-validator-factories

- **Status:** closed 2026-12-05T13:28:04Z — approved by the approver: Yes: tasks 002-011 stay unstarted until the governance-evolution of bootstrap.md § 11 step 9 (spec-001 § 2.3) is applied; it is started now, and its decision-log id is added to their needs with memory amend in its apply
- **Kind:** decision
- **Opened:** 2026-12-05T13:21:14Z
- **Line:** trunk
- **Element:** trunk:task-002-canonical-json-and-the-validator-factories
- **Reason:** decision (run task-002-canonical-json-and-the-validator-factories/start/1): Should trunk:task-002-canonical-json-and-the-validator-factories (and with it tasks 003-011) stay unstarted until the governance-evolution of trunk:spec-001-dfd-llm-library-specification § 2.3 (paths.sources, paths.tests, the types check, the headless permissions of the new scripts, the project sections of the built-in directives) is raised, applied and added to their needs?
- **Unblock:** `cd <runner home> && node scripts/runner/gate.mjs --line trunk N-011 --reason "<ruling>" [--reject]`

<!-- key:distinct-trunk-sw-life-cycle-1-plan-dev-loop.review@task:task-001-initialise-the-javascript-project -->
### N-008 · 2026-12-05 · trunk:task-001-initialise-the-javascript-project

- **Status:** closed 2026-12-05T13:08:42Z — dl-003 P1 applied (review distinct from green and refactor); review/1 of task-001 ran
- **Kind:** distinct
- **Opened:** 2026-12-05T11:03:09Z
- **Line:** trunk
- **Element:** trunk:task-001-initialise-the-javascript-project
- **Reason:** distinct_from: agent Codex already ran red of task:task-001-initialise-the-javascript-project, and line trunk is reviewed by Codex
- **Unblock:** `map role reviewer of line trunk to another adapter in config/runner.yaml, or run dev-loop.review@task:task-001-initialise-the-javascript-project by hand`

<!-- key:blocked-trunk-task-001-initialise-the-javascript-project/refactor/2 -->
### N-010 · 2026-12-05 · trunk:task-001-initialise-the-javascript-project

- **Status:** closed 2026-12-05T13:08:19Z — npm audit run by the approver's session in the worktree at 6d505ae: found 0 vulnerabilities, recorded in the task's Execution Notes
- **Kind:** blocked
- **Opened:** 2026-12-05T11:51:33Z
- **Line:** trunk
- **Element:** trunk:task-001-initialise-the-javascript-project
- **Reason:** blocked (run task-001-initialise-the-javascript-project/refactor/2): the review requires a standalone npm audit result and this headless run is refused it: run `npm audit` in <worktree> at 6d505ae in an authorized session and record its output in the Execution Notes of trunk:task-001-initialise-the-javascript-project
- **Unblock:** `cd <runner home> && node scripts/runner/run.mjs --line trunk --close N-010 --how "<what solved it>"`

<!-- key:gate-trunk-governance-evolution-1-2-plan-governance-evolution.approve@decision-log:dl-003-review-distinct-from-green-and-refactor-not-from-red-task-branches-named-as-agent-branches-says -->
### N-009 · 2026-12-05 · trunk:dl-003-review-distinct-from-green-and-refactor-not-from-red-task-branches-named-as-agent-branches-says

- **Status:** closed 2026-12-05T11:43:45Z — the approver ruled the gate
- **Kind:** gate
- **Opened:** 2026-12-05T11:16:45Z
- **Line:** trunk
- **Element:** trunk:dl-003-review-distinct-from-green-and-refactor-not-from-red-task-branches-named-as-agent-branches-says
- **Reason:** governance-evolution.approve@decision-log:dl-003-review-distinct-from-green-and-refactor-not-from-red-task-branches-named-as-agent-branches-says waits for the approver
- **Ready:** yes
- **Head:** bacbfc90
- **Evidence:** no run recorded on this element
- **Unblock:** `cd <runner home> && node scripts/runner/gate.mjs --line trunk N-009 --reason 'Approved governance-evolution.approve@decision-log:dl-003-review-distinct-from-green-and-refactor-not-from-red-task-branches-named-as-agent-branches-says at bacbfc90: no run recorded on this element'`

<!-- key:failure-trunk-git_fetch_-q_origin_ssh_Could_not_resolve_hostname_github. -->
### N-007 · 2026-12-05 · trunk:runner

- **Status:** closed 2026-12-05T10:58:33Z — the line ran again without a failure
- **Kind:** failure
- **Opened:** 2026-12-05T07:48:04Z
- **Line:** trunk
- **Element:** trunk:runner
- **Reason:** runner failure: git fetch -q origin: ssh: Could not resolve hostname github.com: Temporary failure in name resolution (the notice closes by itself once the line runs again without a failure)
- **Unblock:** `cd <runner home> && node scripts/runner/run.mjs --line trunk --dry-run`

<!-- key:gate-trunk-sw-life-cycle-1-plan-origin-decision-log.approve@decision-log:dl-002-red-amendment-of-test-project.test.js-run-the-fixture-s-npm-commands-without-the-outer-node-test-context -->
### N-006 · 2026-12-04 · trunk:dl-002-red-amendment-of-test-project.test.js-run-the-fixture-s-npm-commands-without-the-outer-node-test-context

- **Status:** closed 2026-12-05T10:57:32Z — the approver ruled the gate
- **Kind:** gate
- **Opened:** 2026-12-04T17:09:35Z
- **Line:** trunk
- **Element:** trunk:dl-002-red-amendment-of-test-project.test.js-run-the-fixture-s-npm-commands-without-the-outer-node-test-context
- **Reason:** origin-decision-log.approve@decision-log:dl-002-red-amendment-of-test-project.test.js-run-the-fixture-s-npm-commands-without-the-outer-node-test-context waits for the approver
- **Ready:** yes
- **Head:** e0446c6e
- **Evidence:** run dl-002-red-amendment-of-test-project.test.js-run-the-fixture-s-npm-commands-without-the-outer-node-test-context/capture/1 completed
- **Unblock:** `cd <runner home> && node scripts/runner/gate.mjs --line trunk N-006 --reason 'Approved origin-decision-log.approve@decision-log:dl-002-red-amendment-of-test-project.test.js-run-the-fixture-s-npm-commands-without-the-outer-node-test-context at e0446c6e: run dl-002-red-amendment-of-test-project.test.js-run-the-fixture-s-npm-commands-without-the-outer-node-test-context/capture/1 completed'`

<!-- key:blocked-trunk-task-001-initialise-the-javascript-project/red/4 -->
### N-005 · 2026-12-04 · trunk:task-001-initialise-the-javascript-project

- **Status:** closed 2026-12-04T17:00:59Z — runner home brought level with origin/main: tests-red bound to scripts/checks/tests-red.mjs (trunk:dl-001-judge-the-bootstrap-red-step-without-an-npm-test-script)
- **Kind:** blocked
- **Opened:** 2026-12-04T16:58:17Z
- **Line:** trunk
- **Element:** trunk:task-001-initialise-the-javascript-project
- **Reason:** blocked (run task-001-initialise-the-javascript-project/red/4): runner home needs the bootstrap-aware tests-red binding from origin/main
- **Unblock:** `cd <runner home> && node scripts/runner/run.mjs --line trunk --close N-005 --how "<what solved it>"`

<!-- key:gate-trunk-governance-evolution-1-plan-governance-evolution.approve@decision-log:dl-001-judge-the-bootstrap-red-step-without-an-npm-test-script -->
### N-004 · 2026-12-04 · trunk:dl-001-judge-the-bootstrap-red-step-without-an-npm-test-script

- **Status:** closed 2026-12-04T16:49:25Z — the approver ruled the gate
- **Kind:** gate
- **Opened:** 2026-12-04T13:25:02Z
- **Line:** trunk
- **Element:** trunk:dl-001-judge-the-bootstrap-red-step-without-an-npm-test-script
- **Reason:** governance-evolution.approve@decision-log:dl-001-judge-the-bootstrap-red-step-without-an-npm-test-script waits for the approver
- **Ready:** yes
- **Head:** 9b12834a
- **Evidence:** no run recorded on this element
- **Unblock:** `cd <runner home> && node scripts/runner/gate.mjs --line trunk N-004 --reason 'Approved governance-evolution.approve@decision-log:dl-001-judge-the-bootstrap-red-step-without-an-npm-test-script at 9b12834a: no run recorded on this element'`

<!-- key:gate-trunk-sw-life-cycle-1-plan-specification.approve -->
### N-003 · 2026-12-04 · trunk:sw-life-cycle-1-plan

- **Status:** closed 2026-12-04T12:51:50Z — the approver ruled the gate
- **Kind:** gate
- **Opened:** 2026-12-04T12:04:46Z
- **Line:** trunk
- **Element:** trunk:sw-life-cycle-1-plan
- **Reason:** specification.approve waits for the approver
- **Ready:** yes
- **Head:** 75fd789d
- **Evidence:** run sw-life-cycle-1-plan/specify/1 completed
- **Unblock:** `cd <runner home> && node scripts/runner/gate.mjs --line trunk N-003 --reason 'Approved specification.approve at 75fd789d: run sw-life-cycle-1-plan/specify/1 completed'`

<!-- key:failure-trunk-git_fetch_-q_origin_ssh_Could_not_resolve_hostname_github. -->
### N-002 · 2026-12-04 · trunk:runner

- **Status:** closed 2026-12-04T12:04:46Z — the line ran again without a failure
- **Kind:** failure
- **Opened:** 2026-12-04T11:50:57Z
- **Line:** trunk
- **Element:** trunk:runner
- **Reason:** runner failure: git fetch -q origin: ssh: Could not resolve hostname github.com: Temporary failure in name resolution (the notice closes by itself once the line runs again without a failure)
- **Unblock:** `cd <runner home> && node scripts/runner/run.mjs --line trunk --dry-run`

<!-- key:gate-trunk-sw-life-cycle-1-plan-inception.approve -->
### N-001 · 2026-12-04 · trunk:sw-life-cycle-1-plan

- **Status:** closed 2026-12-04T11:44:55Z — the approver ruled the gate
- **Kind:** gate
- **Opened:** 2026-12-04T11:37:49Z
- **Line:** trunk
- **Element:** trunk:sw-life-cycle-1-plan
- **Reason:** inception.approve waits for the approver
- **Ready:** yes
- **Head:** 2ecc3944
- **Evidence:** run sw-life-cycle-1-plan/frame/1 completed
- **Unblock:** `cd <runner home> && node scripts/runner/gate.mjs --line trunk N-001 --reason 'Approved inception.approve at 2ecc3944: run sw-life-cycle-1-plan/frame/1 completed'`
