---
type: decision-log
format: 1
title: "Red amendment of the transport tests: their process.stdout mock swallows the test runner's own reports"
origin: "task-006-the-default-transport"
contributor: ""        # optional — who originated this contribution, if not the git author; credited for AI-generated work derived from it
credit: ""             # optional — free-text credit note
reported_by: []        # optional — list of the feedback ids or feedback note paths this element answers, as provenance only; restate each in this element, never copy it
id: dl-005-red-amendment-of-the-transport-tests-their-process.stdout-mock-swallows-the-test-runner-s-own-reports
status: draft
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

## Execution Notes
