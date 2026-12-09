---
type: adr
format: 1
title: "Choose the identity policy for run directory teardown fallback"
origin: task-006-the-default-transport
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: adr-006-choose-the-identity-policy-for-run-directory-teardown-fallback
status: accepted
---

## Context

<!-- Why this adr exists. origin: the id of the element whose step raised it ("" when none). -->

Choose how teardown for `trunk:task-006-the-default-transport` retains and verifies
directory identity when acquiring a handle succeeds in part. This is the second
rejection for the same fallback cause after review round 7 (park commit `1465eab`).
`trunk:adr-005-choose-the-run-directory-teardown-strategy` point 5 requires
teardown to leave entries whose identities have changed, while
`trunk:dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0` C6 requires
cleanup of ordinary artifacts when handles cannot be obtained. ADR point 3 makes
the observer report whether the run directory is gone.

At `8c79282`, `src/transport.js:212–227,294–308,344–371` combines several
acquisition outcomes. If the opened handle cannot report its identity, the root
and nested callers fall back to the current name. If the identity is available
and the handle cannot be used for traversal, the nested caller checks the known
identity only for a directory. The non-directory path can unlink a replacement.
The same traversal setup failure closes a root handle that could otherwise report
the original directory's link count. The observer then loses that evidence at
`src/transport.js:400–418`.

### Options to assess

- Capture the named entry's identity before opening it and retain that identity
  for every fallback and mutation. Compare any opened handle or later name with
  it. This would add a metadata read to acquisition and reuse the existing
  asynchronous identity checks. Assess traversal and status separately, so a
  root handle that can report its identity can still establish removal when
  it cannot be used for traversal.
- Distinguish an unavailable handle from an opened handle whose identity is
  unknown. Use name-based cleanup for the first case and stop at the second.
  Keep the identity check for every kind of replacement and retain an available
  root status handle until teardown ends. Assess how to keep C6's ordinary
  cleanup guarantee when teardown's metadata reads fail.

Both options are scoped to `trunk:spec-001-dfd-llm-library-specification` § 6.2,
C1–C6 as read by the accepted ADR, and the task's internal observer. They use
the existing filesystem API, with no proposed changes to exports or dependencies.
The likely cost is one update to acquisition and traversal, a red amendment for
the relevant fallback cases, and a review. The relative cost and behaviour under
filesystem errors remain unverified. This is the second ADR on run directory
teardown, after `trunk:adr-005-choose-the-run-directory-teardown-strategy`.

### Review evidence

`git show --format=fuller 8c79282 -- src/transport.js` and
`rg -n 'hold\(|nameIdentity\(|\.stat\(|\.verify\(|\.change\(|unlink\(|rmdir\(|isDeleted\(' src/transport.js`
show the acquisition, fallback, mutation and status paths. The findings come from
source inspection. `npm test` exited 0 with 207 passed and 0 failed or skipped.
`npm run typecheck` exited 0.

### What the three findings have in common

At `8c79282` the identity an entry is checked against comes from the handle. `hold` reads it with
`handle.stat`. When that read fails, nothing is known, and both callers fall back to whatever the
name leads to now: `findRunDirectory` through `nameIdentity(path, undefined)`, and `removeEntry`
through the same call after `lstat`. When the read succeeds but the held path is unusable, the
identity is kept, but only the directory branch of `removeEntry` compares against it. The
non-directory branch goes straight to `parent.change(() => unlink(path))`, which checks the parent
and not the entry. And one condition, "the held path can be used for traversal", decides two
different things: whether the handle drives the walk, and whether it is kept at all. So the root's
handle is released, and `isDeleted` gets nothing to read its link count from.

The no-handle walk (C6) already shows the rule that closes all three. It reads the entry's identity
under its name with `lstat` and checks every later change against that identity. adr-005 point 5
approved this rule, and the reviewer accepts it.

## Decision

**The first option. Each entry's identity is read under its name before it is opened, and that
identity governs every fallback and every change. Status and traversal are decided separately.**
The second option is rejected (see "Why not the second option").

1. **One identity per entry, read first.** Teardown reads each entry it will act on with
   `lstat(path, { bigint: true })` before it tries to hold it. That covers the run directory in
   `findRunDirectory` and each entry in `removeEntry`. The `dev:ino` read there is the entry's
   identity for the rest of teardown, and the kind read there (directory or not) decides the path
   it takes. If this `lstat` fails, the entry is left. It would also be left on the no-handle walk
   today.
2. **A handle is used only once it is shown to be that entry.** On Linux, for a directory, teardown
   then opens it with `HOLD` and reads `handle.stat`. If the identity read matches point 1, the
   handle may be used. If it differs, the entry has changed between the two reads (C4): the handle
   is released and the entry is left, with nothing removed by its name. If the read fails, or `open`
   fails, the handle is released or was never there. The entry then goes on by its name, checked
   against the identity of point 1, exactly as on the no-handle walk. No path falls back to "what
   the name leads to now" without a known identity. `nameIdentity(path, undefined)` is no longer
   used.
3. **Every change compares the entry itself, whatever its kind.** Before `unlink` of an entry that
   is not a directory, teardown checks the parent chain (as now) and then checks that the entry's
   name still has the identity of point 1. If it does not, the entry is left. For directories,
   `verify` already does this through `TreeDirectory.identity`. The window between the check and
   the change is the one adr-005 accepted ("C1 and C4, as this ADR reads them").
4. **Status and traversal are two separate uses of a handle.** A root handle that passed point 2 is
   kept as the run directory's **status handle** until `removeRunDirectory` has read it, even when
   `/proc/self/fd/<fd>` cannot be used for traversal. The walk then goes on by name. `isDeleted`
   reads the status handle's `nlink`, so `removed` can still be `true` without a traversal handle.
   A nested handle that cannot be used for traversal is released at once, as now: no status is read
   from it.
5. **C6 is kept by construction.** The only metadata read the fallback needs is the `lstat` of
   point 1. The no-handle walk already needs that read and already leaves the entry when it fails.
   A failing `handle.stat`, or an unusable held path, sends the entry to the no-handle walk with a
   known identity. It never stops cleanup of ordinary artifacts.

### Why not the second option

- **It drops C1 where C6 keeps it.** C6 says that when handles cannot be obtained "C1 holds". Under
  the second option, an opened handle whose identity cannot be read stops that part of the tree.
  Ordinary artifacts under it would be left, and C6 accepts only read-only residue. Keeping C1
  would mean reading an identity some other way. That is point 1 of the first option.
- **Its distinction is weaker than the first option's identity.** "Opened but unknown" against
  "never opened" tells teardown when to stop. It does not tell it what the name must still lead to.
  The first option gives every path, the no-handle one included, the same identity to check against.
- **What it adds is in the first option.** The identity check for every kind of replacement is
  point 3. Keeping the root's status handle is point 4.

## Checks (directive `adr-bounds`)

- **Against the specification.** Nothing is added to or taken from
  `trunk:spec-001-dfd-llm-library-specification`. § 6.2 and its amendment by adr-005 stay as they
  are. No export, public type, issue code, option or dependency changes, so § 2.1, § 3 and § 5.3 do
  not change. Against `trunk:dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0`, as
  `trunk:adr-005-choose-the-run-directory-teardown-strategy` reads it: C2 is tightened, because a
  permission is changed only through a handle whose identity matched the name's. C3 and C4 now hold
  on the fallback paths. C5 is untouched (teardown stays asynchronous and unawaited). C6 keeps C1
  (point 5). Nothing is widened or narrowed, so the approver's ruling on this ADR is on the design
  choice only.
- **Feasibility.** Every call is already in `src/transport.js` at `8c79282`: `lstat` with `bigint`
  (`nameIdentity`, `verify`), `open` with `HOLD`, `handle.stat`, and `identityOf`. The change is
  confined to `hold`, `findRunDirectory`, `removeEntry`, `removeDirectory` and `TreeDirectory`,
  which gains a status handle beside its traversal handle. The committed tests already replace
  `node:fs/promises` methods through `mockFilesystem` (`test/transport.test.js` on the task branch,
  lines 183–197 and 340–460). The fallback cases below can wrap `open` so that the returned handle's
  `stat` rejects, or so that `stat` of `/proc/self/fd/<fd>` rejects. Nothing was run (see "Not
  verified").
- **Cost.** No new task. Teardown makes one more `lstat` for each entry it holds. A red amendment by
  the tester on `test/transport.test.js`, for the run directory and for a nested directory:
  - the handle opens and its `stat` rejects → ordinary artifacts are still removed (C1 through C6);
  - the name is replaced after the `lstat` of point 1 and before `open` → the replacement is left
    and nothing is removed by the name (C4);
  - the held path cannot be used and the nested directory's name then leads to a file → the file is
    not unlinked (C4);
  - the root's held path cannot be used → teardown still removes the tree by name, and `onTeardown`
    reports `removed: true` (point 4).
  Then green by the developer in `src/transport.js` only, and review. No `memory amend` of the
  specification. The task's Design paragraph "The run directory" gains points 1 … 4 at green. No
  live call, no tokens.
- **The subject's count.** This is the second ADR on run directory teardown, after
  `trunk:adr-005-choose-the-run-directory-teardown-strategy`. A third one on this subject would
  have the approver review the subject before a fourth is raised.

## Consequences

- Every path of teardown checks each change against an identity read before that entry was used.
  "The current name, whatever it leads to" no longer occurs anywhere in teardown.
- A replacement of any kind (a directory, a file, a link) that appears under a known name between
  teardown's reads is left, not removed.
- `onTeardown` reports `removed: true` whenever Linux gives the root a handle whose identity can be
  read, even if that handle cannot drive the walk.
- An entry whose `lstat` fails is left, as on the no-handle walk. This is residue that C6 already
  covers. It is not a new defect of `trunk:task-006-the-default-transport`.
- Requirements: R-05 and story US-1-06 do not change. The decision works inside § 6.2 as adr-005
  reads it.

## Not verified in this step

The architect's session runs no test. No probe was run, and nothing here was measured. In
<trunk checkout> on `main` at `0a7ac24`, these were read: `git show 8c79282:src/transport.js`
(lines 150–470); `git show trunk/task-006-the-default-transport:test/transport.test.js`, searched
for `mockFilesystem` and `mock`; dl-006 C1 … C6; adr-005; and the directive `adr-bounds`. The step
was read with `npx --no-install wingfoil workflow next sw-life-cycle-1-plan`. **Unverified**, from
reading the code only:

- that `handle.stat` on an `O_PATH` handle can fail while `open` succeeded, outside a mock. The
  review's cause is reached through the code paths, not observed;
- that `fstat` on a held directory reports `nlink` `0` after `rmdir`, whatever the held path's
  usability (the assumption `isDeleted` already makes at `8c79282`);
- the cost of one more `lstat` per entry, which is assumed negligible next to the existing
  `verify` chain.
