# dfd-llm — vision

**Version:** 1.0 · **Date:** 2026-12-02 · **Source:** the approver's decisions of 2026-12-01;
`docs/bootstrap/bootstrap.md` § 1 and § 3

## The problem

An application that wants an LLM to do part of its work today writes the prompt in its code,
chooses a provider and an access key, parses whatever text comes back, and has no record of what
was asked and answered. The prompt, the expected result and the error cases are scattered in the
code; nothing checks that the answer has the form the application needs; nothing tells which calls
are used most and which could be replaced by ordinary code.

## The idea

**Directive First Development:** every entry point of an application starts as an LLM call with a
preset prompt that defines what it does and the result it must give. The application works from
the first day; the record of every execution tells which entry points deserve ordinary code, most
used first, and gives the examples that code must reproduce.

`dfd-llm` is the library that owns every dialogue with the agents, so the application never does:

- the application calls **one method with a call id** and gets back a result it can trust, or an
  error of a form it declared;
- **what a call does lives in one YAML file**: prompt, input, options, expected result, error form,
  examples, retry message; changing a call is changing a file, reviewed like code;
- the library runs **the agents already installed** on the machine (Claude Code, Codex) as headless
  CLIs, with no tool permissions and no file writes, so the application holds no access key;
- the application **knows which agents are installed and which models they offer**, and may choose
  the agent and the model of each call at runtime, within what the configuration allows;
- **every execution is recorded** locally, outside git, as the data the replacement by code is
  planned from.

## For whom

- **The developer of a DFD application** (first: `dfd-calculator`, a TypeScript application), who
  wants to ship entry points before writing their logic, to let the user pick the agent and the
  model, and to replace the calls by code later with evidence.
- **The developer of any application** that needs a structured answer from an LLM without binding
  itself to one provider's API.
- **The approver of a DFD project**, who reads the record to decide what becomes code.

## What success looks like at 1.0.0

- An application integrates the library with a configuration directory and one method call; the
  call's YAML file is the only place its behaviour is written.
- A response that does not match the declared form never reaches the application: it is retried
  once, then replaced by the declared error.
- Every execution is in the record, valid or not, with its duration and tokens; no secret ever is.
- The same configuration runs on Claude Code or Codex; the configuration sets the default, and the
  application may pick another configured agent and model for one call.
- The application lists the configured agents, whether each is installed, its detected version and
  its models, without running a call.
- A TypeScript application gets the library's types from the published package.
- The CLI runs a call, checks a configuration and refreshes an agent's models without writing code.
- `1.0.0` is published on npm, and its public API is the specification's.

## What the library is not

- Not an SDK for a provider's API: it runs installed agent CLIs.
- Not an agent framework: an agent gets no tools and changes no file; a call is one question and
  one structured answer (or a short sequence in one session).
- Not a store: it keeps no state between calls; the application sends the state and receives the
  new one.

## The project as an experiment

The library is built by AI agents under a WingFoil governance, with one human approver. It is built
on one line, the trunk, where **the agent that verifies is never the agent that writes**: one
provider's agents specify and implement, the other provider's agents write the failing tests and
review (`docs/bootstrap/bootstrap.md` § 4). The approver rules only where a ruling is worth it: the inception,
the specification, a change of the public contract, a change of the governance, every release. The
measures each release records (`docs/bootstrap/bootstrap.md` § 8) are themselves a result of the project.
