# Notices

**Source:** directive `runner` (docs/bootstrap/bootstrap.md § 7)

The runner's queue of what waits for the approver or blocks the trunk. The runner appends an entry
when it stops: a gate waits for the approver, the weekly token budget is spent, a task is rejected
twice in review, three runs fail in a row. An entry is closed with the runner's `--close`, never by
editing this file: its status becomes `closed` with the date and how.

Each entry: the element (`trunk:<id>`), the reason, the exact command that unblocks it.

## Open

<!-- runner:open -->

## Closed

<!-- runner:closed -->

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
