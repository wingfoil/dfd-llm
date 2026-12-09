---
type: adr
format: 1
title: "Choose the run directory teardown strategy"
origin: task-006-the-default-transport
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: adr-005-choose-the-run-directory-teardown-strategy
status: accepted
---

## Context

Choose the teardown strategy for `trunk:task-006-the-default-transport`.
`trunk:spec-001-dfd-llm-library-specification` § 6.2 requires removal of each run directory.
`trunk:dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0` defines the approved
Linux acceptance, including containment under moves (C4), preserving outcome delivery when
teardown stops or fails (C5), and ordinary cleanup when handles are unavailable (C6).

Review of task branch commit `1066ba8` found that checking identity synchronously still
leaves a gap between the check and each filesystem mutation. A concurrent writer can move a
directory after the check. The handle can then identify a directory that is no longer in
the run tree. The same check/use split covers permission changes, entry deletion and final
directory removal (`src/transport.js:232–248,279–336`). This recurs after the containment
rejects recorded in `59a9505` and `33f9a6f`; the current finding is from source inspection.

The outcome also waits for teardown to report its first failure (`src/transport.js:350–375`).
A review probe delayed a directory read before returning an I/O error. Both the original
result and the original rejection were pending until that read was released. With the
temporary probe, `npm run test -- test/transport-review-delivery-probe.test.js` exited 1
with 204 passes and two failed outcome-delivery assertions. The probe was removed.

### Options to assess

- Keep the approved cases by designing for exclusive control of the run tree during teardown,
  including the no-handle path. Deliver the run outcome independently of cleanup I/O that
  can stop or fail. Feasibility depends on establishing control over surviving writers and on
  preserving the completion semantics that callers need for ordinary cleanup. This likely
  affects both process supervision and teardown. No end-to-end strategy was verified in review.
- Assess confinement and teardown primitives that enforce the necessary filesystem boundaries,
  with the same independent delivery requirement. Verify that the strategy also handles moved
  directories and final removal, and determine how ordinary artifacts are removed when handles
  are unavailable. This likely costs a platform integration and more tests. Any added dependency
  or change to the specified platform or cleanup guarantee needs explicit approval.

Both options are evaluated against C1–C6 and § 6.2. If either requires changing the
guarantee, state the affected requirements, verify feasibility and estimate work before proposing
that change.

### What the two findings have in common

Both findings come from the same assumption: teardown can run while something else still writes to
the tree, and checks can make that safe.

- **Containment.** No check-then-change sequence closes the window against a writer that runs at the
  same time. That holds whatever primitive is used. A directory-relative call (`unlinkat`,
  `fchmodat` on a held descriptor) acts on the directory the descriptor holds, wherever that
  directory has moved, so it does not meet C4 either. `openat2` with `RESOLVE_BENEATH` limits
  how a path is resolved. It does not stop a held directory from leaving the tree after it was
  opened. None of these is in `node:fs` (read from `src/transport.js` at `1066ba8`, which already
  works from `/proc/self/fd/<fd>` for this reason, and from the Context's review). C4, as dl-006
  words it, can be met only if no writer is left, or if the tree cannot be moved. Making the tree
  immovable takes mount namespaces, bind mounts or attributes that need privileges.
- **Delivery.** At `1066ba8` every check and change is synchronous (`lstatSync`, `chmodSync`,
  `unlinkSync`, `rmdirSync`). The outcome waits until teardown ends or something is left
  (`removeRunDirectory`, `withRunDirectory`'s `finally`). A call that stalls before it fails,
  whether synchronous or awaited before the first thing is left, holds the outcome back. No bound
  fixes this, because a stalled call cannot be told apart from a slow one. C5 is met only if the
  outcome waits on no teardown I/O at all.

Who can write to the run tree: `mkdtemp` creates the directory with mode `0700` (Node.js
documentation, not re-read), so only processes with the library user's uid can. Such a process
already has every permission teardown has, so teardown gives it no new power. The risk C4 guards
against is the library itself acting outside the run tree when that tree changes under it, not an
attacker gaining access.

## Decision

**Exclusive control by quiescence, with a teardown that the outcome never waits for.** This is the
first option. It is completed with what plain Node.js can establish, and C1 and C4 are narrowed to
it, as stated below. The second option is rejected (see "Why not the second option").

1. **The run's process group is gone before the transport resolves, on every path.** Today this
   holds only after a timeout. When the child closes and the transport has not timed out, the
   transport checks the group (`process.kill(-pid, 0)`). If any member is left, it sends `SIGKILL`
   to the group and resolves only once the group is gone or has been sent `SIGKILL`. That is the
   rule the transport already applies after a timeout. The `TransportResult` does not change: an
   `exitCode` the child returned stays that exit code. This also closes the retrospective's
   observation that a group member left behind by a child that exits before the timeout is never
   signalled.
2. **Teardown starts only after `use` has ended.** In the library's composition
   (`withRunDirectory(cwd => transport(…))`, § 6.2 step 3), point 1 means that no process of the
   run's group writes to the tree when teardown starts. That is the exclusive control the first
   option asks for, as far as the process group reaches.
3. **The outcome never waits for teardown.** `withRunDirectory` settles with what `use` ended with,
   as soon as `use` has ended, and only then starts teardown, which is not awaited. Teardown never
   rejects and prints nothing. It is observed through an internal option: `withRunDirectory(use,
   { onTeardown })` calls `onTeardown(done)` once, synchronously, before it settles, with a
   `Promise<{ removed: boolean }>` that resolves when teardown ends. `removed` is `true` when the
   run directory is gone. The name and its shape are internal and no contract, as the task's
   Design names are (directive `adr-bounds`). Tests await `done` to check C1 … C4. The library's
   own callers do not need it in 0.1.0: Node.js keeps the process running while file-system calls
   are pending.
4. **Teardown uses only asynchronous `node:fs` calls.** A call that stalls then blocks no other work
   of the application, the outcome's continuations included. `chmodSync`, `unlinkSync`,
   `rmdirSync` and `lstatSync` become their `node:fs/promises` forms.
5. **The containment rule of `1066ba8` stays, as defence for the quiescent tree.** Before each
   change (a permission, an entry, the run directory itself), the directory it is made in or to,
   and each one above it up to the run directory, is checked to still have the identity found under
   its name. On a mismatch that part is left as it is. Handles are held where Linux gives them, and
   links are removed, never followed (C3). Without handles, ordinary artifacts are still removed
   and no permission is changed (C6). Once point 4 makes the check and the change asynchronous, the
   window between them is a few turns of the event loop instead of one system call. Points 1 and 2
   are what keep that window free of the run's own writers.

### C1 and C4, as this ADR reads them

Accepting this ADR approves the following reading of
`trunk:dl-006-establish-the-run-directory-cleanup-cases-for-0.1.0`. The decision-log itself is not
edited. The reviewer judges the task against C1 … C6 as read here.

- **C1, C2 and C3: when "removed after" is checked.** Removal is checked when the teardown that
  follows the outcome has ended, not when the outcome settles. The red tests read it the second way
  (`inRunDirectory` and `checkArtifactCleanup` in `test/transport.test.js` check that the directory
  is gone as soon as the call settles). That reading cannot hold together with C5: a teardown call
  that stalls and then fails would have to delay the outcome.
- **C4: which changes it covers.** C4 holds for every change to the tree that completes before
  teardown checks the entry concerned. That covers changes the run made before it ended (the run
  directory renamed or replaced, a subdirectory moved) and a move between opening a directory and
  checking it, which the committed test simulates through `open`. It does not cover a process
  **outside the run's ended process group** that moves an entry between teardown's check and its
  change. Examples are a descendant that left the group (`setsid`, a double fork) or an unrelated
  process with the same uid. What such a process causes is outside the cases, like C6's residue.
  It is recorded for the next decision on environments.

### Why not the second option

- **It does not meet C4 either.** Directory-relative primitives act on the held directory wherever
  it has moved (see "What the two findings have in common"). The only primitives that would stop
  moves, or reach escaped descendants (a PID or mount namespace, a cgroup with `cgroup.kill`), need
  privileges or a delegation that the environment of dl-006 does not promise. That they are
  available there is **unverified**.
- **It adds a platform integration that § 2.1 does not allow.** `openat`, `unlinkat` and `openat2`
  are not in `node:fs`. Reaching them takes a native addon, which is a third runtime dependency
  with a build or prebuilt binaries for each architecture (§ 2.1 allows exactly two dependencies,
  and others only through an ADR). The alternative is a helper program run for teardown, which adds
  a host dependency. Either way the delivery change of point 3 is still needed.
- **It still needs quiescence.** With the window closed for the paths it reaches, a writer outside
  the group can still move a held directory. So the second option ends with the same residual as
  the first, at a higher cost.

### The specification and the task, once this ADR is accepted

`trunk:spec-001-dfd-llm-library-specification` is amended through `memory amend`:

- **§ 6.2 step 3:** "removed afterwards" becomes "removed afterwards; the outcome does not wait for
  the removal, and a removal that stops or fails changes nothing in it".
- **§ 7.1:** after "On timeout the library terminates the child's process group (`SIGTERM`, then
  `SIGKILL` after 5 seconds)." add "When the child ends before its timeout, any process still in its
  group is sent `SIGKILL` before the transport resolves." The same applies to the model-listing
  command and the `--version` probe through the paragraph that already shares the profile.

`trunk:task-006-the-default-transport` is amended through `memory amend`:

- **Acceptance:** the process-group bullet gains point 1. The run-directory bullet says that the
  outcome does not wait for the removal and that the removal is observed through `onTeardown`.
- **Design:** `withRunDirectory(use, { onTeardown } = {})` replaces `withRunDirectory(use)` in the
  table. The paragraph "The run directory" says points 3 … 5.
- **Cases:** a child that exits 0 while a group member that ignores `SIGTERM` is still alive → the
  transport resolves `exitCode` 0, `timedOut` false, and the member is gone.

## Checks (directive `adr-bounds`)

- **Against the specification.** § 6.2 step 3 keeps "removed afterwards". This ADR adds that the
  outcome is not delayed by the removal. § 6.2 does not order the two today, and C5 already asks for
  this. § 7.1 gains one obligation of the transport (point 1) and loses none. No export, public type,
  issue code, option or dependency is added, so § 2.1, § 3 and § 5.3 do not change. C1's timing and
  C4's scope are narrowed as stated above. That narrows an approved guarantee, and the approver
  rules on it by accepting this ADR. Nothing is widened: no platform is claimed (dl-006, "The
  environment of the cases").
- **Feasibility.** Point 1 extends a rule the transport already has after a timeout
  (`createTransport` at `1066ba8`: `signalGroup(pid, 0)` in the `close` handler, `kill`). Points 3
  and 4 change `withRunDirectory`, `removeRunDirectory` and the four synchronous calls of the walk.
  Point 5 is the walk of `1066ba8` as it is. Nothing here was run (see "Not verified"). The
  committed C5 tests (`delivers the original … when teardown …`) already check delivery while a
  handle's `close` is held. The reviewer's stalled-read probe (Context) becomes a committed case.
- **Cost.** No new task. A red amendment by the tester on `test/transport.test.js` (and its fixture
  `test/fixtures/transport-agent.js`, for a group member that outlives a child exiting 0):
  - `inRunDirectory`, `checkArtifactCleanup` and the link and replacement tests check removal after
    awaiting `onTeardown`'s `done`;
  - one C5 case where a directory read stalls and then fails with `EIO`, for both the result and the
    error;
  - the case of point 1.
  Then green by the developer in `src/transport.js` only, and the two `memory amend` steps above.
  No live call, no tokens.
- **The subject's count.** This is the first ADR on run directory teardown. adr-001 … adr-004 are on
  the pinned Ajv's differences from draft 2020-12.

## Consequences

- An application gets its outcome as soon as the run ends, whatever teardown then meets. A
  directory that teardown is still removing, or has left, can still exist after `client.call`
  settles. It is removed in the background unless C4 or C6 leaves it.
- A process that the agent started and that stayed in its group no longer outlives the run, even
  when the agent exits 0 before its timeout.
- A process that left the group can still change the tree during teardown. What it causes is not a
  defect of `trunk:task-006-the-default-transport`. Closing that gap needs a later ADR backed by
  measurements of a confinement primitive in the environment of dl-006.
- Requirements: R-05 (the launch half, § 7.1), as `trunk:spec-001-dfd-llm-library-specification`
  § 1.1 maps it, gains the termination of point 1. Its wording stays. Story US-1-06 does not change.

## Not verified in this step

The architect's session runs no test. No probe was run, and nothing here was measured. In
<trunk checkout> on `main` at `725814f`, these were read: `git show 1066ba8:src/transport.js`;
`git show trunk/task-006-the-default-transport:test/transport.test.js`; the specification's § 2.1,
§ 6.2, § 6.4 and § 7.1; dl-006; the task and its Execution Notes. The step was read with
`npx --no-install wingfoil workflow next sw-life-cycle-1-plan`. **Unverified**, from memory or from
reading the code only:

- that `process.kill(-pid, 0)` reports `ESRCH` once every member of a group that was sent `SIGKILL`
  has been reaped. A member in uninterruptible sleep can finish the call it is in before it dies;
- that `mkdtemp` creates mode `0700` on Linux;
- that no `node:fs` call checks and changes in one step. The developer's search in refactor round 4
  found none;
- the behaviour of `openat2`, `unlinkat`, namespaces and `cgroup.kill`, which is cited from memory;
- that the agent CLIs of 0.1.0 start no process that leaves its group.
