---
type: decision-log
format: 1
title: "Red amendment of the transport tests: their process.stdout mock swallows the test runner's own reports"
origin: "task-006-the-default-transport"
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: dl-005-red-amendment-of-the-transport-tests-their-process.stdout-mock-swallows-the-test-runner-s-own-reports
status: in-discussion
---

## Context

<!-- The question and why it needs an answer now. origin: the id of the element whose step raised it ("" when none). -->

Is the red test `test/transport.test.js` (commit `25b36ac`) amended by red? Green of
`trunk:task-006-the-default-transport` cannot end until it is (directive `release-conventions`, "A
faulty red test").

**The fault.** `inRunDirectory` replaces `process.stdout.write` with a function that writes nothing
and asserts it was never called (lines 26 and 39). Under `node --test` the test file's process sends
its own reports to the parent through that same function, so the mock counts and swallows them.

**Evidence** (developer, Node.js `v22.23.5`, in <worktree> at `c5ca93c` or the same files before the
commit; every temporary change of the test file was removed with `git checkout`):

- `npm test`, the file unchanged → exit 1; `tests 174`, `pass 173`, `fail 1`:
  `rejects a missing executable and removes the working directory`, "transport wrote to library
  stdout", `4 !== 0`. `src/transport.js` has no call that writes to standard output.
- With the mocked calls and their stacks printed → the chunks are the runner's `test:enqueue`,
  `test:dequeue`, `test:complete`, `test:start` and `test:fail` messages, written from
  `node:internal/streams`. They include `test:fail` messages of earlier tests of the file ("transport
  wrote to library stdout"), which the summary of that run did not count (`fail 1`).
- With a temporary mock that passes every chunk on and counts only string chunks → `tests 181`,
  `pass 181`, `fail 0`. So the unchanged file loses 7 results: a failure in them would not be seen.

**What the test is for** stays right: the library prints nothing
(`trunk:spec-001-dfd-llm-library-specification` § 2.1). No assertion on the transport's behaviour is
in question.

## Options

<!-- The options weighed, each with what it costs and what it gives. -->

- **A. Check silence in a child process** (proposed by the developer): the test runs a small script
  that uses the transport and `withRunDirectory` on each path, captures the script's standard output
  and standard error, and asserts what the script itself did not write is empty; the two mocks of
  `process.stdout` and `process.stderr` go. It sees every kind of write and leaves the runner's
  reports alone, for one more fixture.
- **B. Keep the mock, pass every chunk on and count only strings.** A few lines, and it ran green as
  above; it does not see a library that writes bytes, and it rests on the runner not writing strings,
  which is not a documented behaviour (**unverified**).
- **C. Drop the standard output check.** The smallest change; the silence of § 2.1 is then checked
  here for standard error only.

## Decision

<!-- What was decided, by whom, and the consequences. -->

**Proposed** by the product-owner (Claude Opus): **option A**. It holds only once the approver
approves this decision-log; to change it, reject it with the reason.

- **Why A:** it is the only option that keeps the silence of
  `trunk:spec-001-dfd-llm-library-specification` § 2.1 checked on both streams and for any kind of
  write, without resting on how `node --test` writes its reports. B rests on an unverified behaviour
  of the runner and misses byte writes; C drops half of what § 2.1 asks the test to see.
- **What changes:** only `test/transport.test.js` and one new fixture under `test/fixtures/`.
  - `inRunDirectory` stops mocking `process.stdout.write` and `process.stderr.write` (lines 26–27,
    37–40). Its other assertions stay: the directory is under `tmpdir()`, starts empty, the callback
    ran, the directory is removed.
  - A new test runs the fixture script as a child process. The script uses `withRunDirectory` and
    `defaultTransport` (and `createTransport` where the file does) on each path the file now covers
    with the mock: echo with and without stdin, literal arguments, a nonzero exit, an exit without
    reading stdin, timeout, SIGKILL escalation, a spawned descendant, a missing executable. The
    script writes nothing itself (it reports its own result through its exit code or a file in a
    temporary directory), and the test asserts the child's standard output and standard error are
    both empty and the script succeeded.
  - No assertion on the transport's results, test name or other fixture changes.
- **Who does it:** the tester (Codex), in a red amendment run on the task branch, asked as
  `Red amendment (trunk:dl-005-red-amendment-of-the-transport-tests-their-process.stdout-mock-swallows-the-test-runner-s-own-reports): test/transport.test.js`.
  The bound check `red-tests-untouched` stays (directive `release-conventions`, "A faulty red
  test"): this decision-log is what lets the file change.
- **What the tester records in Execution Notes:** the `npm test` output of the amended file on the
  task branch, with its `tests` count. The aim is that no test result is lost (the count is the
  number of tests of the suite, not fewer) and that only assertions that wait for green's code fail.
  If a result is still lost or the silence test fails on a write that is not the library's, the
  tester records that and stops.
- **Then:** green of `trunk:task-006-the-default-transport` resumes; `tests-green` must pass with
  `npm test` exit 0 and none of red's assertions weakened.
- **What does not change:** `src/`, the specification, the governance and the other test files.

## Execution Notes

### capture

Product-owner (Claude Opus). Read for this capture: `npx --no-install wingfoil workflow next
sw-life-cycle-1-plan` (the step), `test/transport.test.js` lines 1–80 and its `test(` and `run(t`
calls on the task branch (`<worktree>` at `c5ca93c`), directive `release-conventions` lines 67–69,
and `trunk:dl-002-red-amendment-of-test-project.test.js-run-the-fixture-s-npm-commands-without-the-outer-node-test-context`
for the form of a red amendment. No test or check was run: the Context's evidence is the
developer's, from green.
