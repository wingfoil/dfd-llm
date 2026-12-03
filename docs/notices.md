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
