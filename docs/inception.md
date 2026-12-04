# dfd-llm — inception

**Version:** 1.0 · **Date:** 2026-12-04 · **Element:** `trunk:sw-life-cycle-1-plan` (workflow
`inception`, phase `frame`) · **Source:** `docs/bootstrap/vision.md`, `docs/bootstrap/use-cases.md`,
`docs/bootstrap/stories.md`, `docs/bootstrap/bootstrap.md`, `docs/bootstrap/requirements.md` (each
version 1.0, 2026-12-02)

This document frames the purpose and the scope of `dfd-llm` for the approver's ruling (phase
`approve` of `inception`). Once approved it is the source of the plan of releases that `delivery`
writes (`docs/pack-deviations.md` D5, D10) and the frame the specification (`spec-001`, phase
`specification`) is written in. It adds no requirement: every statement below names the bootstrap
document it comes from. No decision-log has been approved yet (`docs/memory/` holds no element at
this commit), so the bootstrap documents are not overruled anywhere.

## 1. Purpose

**The problem** (`vision.md`, "The problem"). An application that wants an LLM to do part of its
work writes the prompt in its code, binds itself to one provider and an access key, parses free text,
and keeps no record of what was asked and answered. Nothing checks the form of the answer, and
nothing tells which calls deserve to become ordinary code.

**Directive First Development** (`bootstrap.md` § 1). Every entry point of an application starts as
an LLM call with a preset prompt that defines what it does and the result it must give. The
application works from the first day; the record of every execution tells which entry points
deserve ordinary code, most used first, and gives the examples that code must reproduce.

**The product.** `dfd-llm` is the library that owns every dialogue between an application and an LLM
agent, so the application never does (`vision.md`, "The idea"):

- one method, one **call id**, one **outcome**: a result the application can trust, or an error of
  the form it declared; never raw text, never an exception except for an unknown call id or a
  configuration that does not load (`bootstrap.md` § 3);
- **one YAML file per call**: prompt, input with its schemas, options, expected result with its
  error form and default error, examples, retry message;
- **the agents already installed** (Claude Code, Codex) run as headless CLIs with no tool
  permissions and no file writes, so the application holds no access key;
- **the agent and the model chosen per call** at runtime, within the configuration, and the list of
  the configured agents, their availability, detected version and models;
- **every execution recorded** locally, outside git, as the data the replacement by code is planned
  from.

## 2. For whom

From `vision.md`, "For whom":

| Who | Needs |
|---|---|
| The developer of a DFD application (first: `dfd-calculator`, TypeScript, its own repository, from the library's `1.0.0`) | ship entry points before their logic; let the user pick the agent and the model; replace calls by code later, with evidence |
| The developer of any application | a structured answer from an LLM without binding to one provider's API |
| The approver of a DFD project | the record, to decide what becomes code |

The actors of the use cases are the application, the developer, the operator and the agent
(`use-cases.md`).

## 3. Scope

### In scope, up to `1.0.0`

The ten use cases of `use-cases.md`, delivered by the stories of `stories.md`:

| Use case | Release scope |
|---|---|
| UC-1 Run a call | 0.1.0 |
| UC-2 Check a configuration | 0.1.0 (CLI 0.4.0) |
| UC-3 Choose the agent and the model | 0.1.0 (Codex 0.3.0, CLI 0.4.0) |
| UC-4 Know the agents and their models | 0.1.0 (CLI 0.4.0) |
| UC-5 Record every execution | 0.2.0 |
| UC-6 Keep a session across calls | 0.2.0 |
| UC-7 Retry an invalid response or a timeout | 0.3.0 |
| UC-8 Run a call from the command line | 0.4.0 |
| UC-9 Refresh an agent's models | 0.4.0 |
| UC-10 Use the library from TypeScript | 0.1.0 (published 1.0.0) |

The public contracts these need are already fixed in `requirements.md` (§ 1 maps each requirement to
its release); the specification writes them, it does not rediscover them (`bootstrap.md` § 3).

### Out of scope

From `vision.md`, "What the library is not":

- an SDK for a provider's API: the library runs installed agent CLIs only;
- an agent framework: an agent gets no tools and changes no file; a call is one question and one
  structured answer, or a short sequence in one session;
- a store: the library keeps no state between calls; the application sends the state and receives
  the new one;
- a hosted or managed service offered to third parties, which the licence excludes (`bootstrap.md`
  § 2).

Agents other than Claude Code and Codex are not in the plan; adding one is a change of the public
contract, through an ADR (directive `adr-bounds`).

## 4. What success looks like at `1.0.0`

From `vision.md`, "What success looks like at 1.0.0", each to be checked by the release Acceptance
of `requirements.md` § 12:

1. An application integrates the library with a configuration directory and one method call; the
   call's YAML file is the only place its behaviour is written.
2. A response that does not match the declared form never reaches the application: it is retried
   once, then replaced by the declared error.
3. Every execution is in the record, valid or not, with its duration and tokens; no secret ever is.
4. The same configuration runs on Claude Code or Codex; the configuration sets the default, and the
   application may pick another configured agent and model for one call.
5. The application lists the configured agents, whether each is installed, its detected version and
   its models, without running a call.
6. A TypeScript application gets the library's types from the published package.
7. The CLI runs a call, checks a configuration and refreshes an agent's models without writing
   code.
8. `1.0.0` is published on npm, and its public API is the specification's.

## 5. The plan of releases

The plan of `bootstrap.md` § 5 and directive `release-conventions`, kept as it is: this inception
does not refine it. Every release has `kind: trunk` and the release-line `rl-trunk`; a release's
`version` is its `scope`; one release is `in-development` at a time.

| Release | Delivers | Stories | Acceptance |
|---|---|---|---|
| `0.1.0` | a call with one agent (Claude Code); the agent and model chosen per call; the agents' list; the configuration and its check; the types | US-1-01 … US-1-10 | `requirements.md` § 12, 0.1.0 |
| `0.2.0` | the execution record and persistent sessions, with session-loss recovery inside the two-run budget | US-2-01 … US-2-04 | § 12, 0.2.0 |
| `0.3.0` | the second agent (Codex) and the response retry, sharing the two-run budget | US-3-01 … US-3-04 | § 12, 0.3.0 |
| `0.4.0` | the full CLI: `call` (with `--agent`, `--model`), `check`, `models refresh`, `agents` | US-4-01 … US-4-05 | § 12, 0.4.0 |
| `1.0.0` | the publication on npm (`"private"` removed), the public API of the specification | US-10-01 | § 12, 1.0.0 |

**Inside `0.1.0`** (`bootstrap.md` § 5, § 11 steps 8–9): the first task initialises the JavaScript
project and is the only task with no `needs`; right after it is `done`, a short
`governance-evolution` sets what the governance lacked (`paths.sources`, `paths.tests`, the `types`
check, the headless permissions of the new scripts, the project sections of the built-in
directives). The other tasks of `0.1.0` need both.

After this approval the plan changes only through an approved decision-log (release-lines are
amendable: `docs/pack-deviations.md` D10).

## 6. Constraints

From `bootstrap.md` § 2 and the DNA (`.wingfoil/dna.yaml`):

- **Package:** `dfd-llm`, JavaScript ESM with JSDoc, types checked by `tsc` and published as `.d.ts`;
  Node.js `>=22.12.0`; runtime dependencies `yaml` 2.9.1 and `ajv` 8.20.0 only, `typescript` 7.0.2
  for development; no other runtime dependency without an ADR (`requirements.md` § 2.1).
- **Licence:** Elastic License 2.0 (`Elastic-2.0`), source-available, never called open source; a
  legal reading of the text before `1.0.0` is published (`bootstrap.md` § 2).
- **Repository:** public from the first commit; everything is written for a public reader.
- **Tools:** WingFoil `0.3.2`, pinned up to `1.0.0` included (directive `wingfoil-cli`); agent CLIs
  Claude Code `2.1.334` and codex-cli `0.171.0`, the versions the recorded responses and the
  requirements are established on (`requirements.md`, "Pinned agent versions").
- **Methods:** Kanban as the delivery, Spec-Driven Development (every task cites the specification),
  Test-Driven Development (red before green, by another agent) (`bootstrap.md` § 1).
- **Budget:** 25M weighted tokens a week for the trunk, at most 3 live agent calls per task
  (`bootstrap.md` § 7; directives `runner`, `live-runs`).
- **Silence and determinism:** the library writes nothing to standard output or error and reads no
  clock, locale or random value except through an injectable option (`requirements.md` § 2.1).

## 7. The project as an experiment

The library is built by AI agents under WingFoil with one human approver, on one line, where the
agent that verifies is never the agent that writes (`vision.md`, "The project as an experiment";
`bootstrap.md` § 4): Claude Opus (product-owner, architect) and Claude Sonnet (developer, tech-lead,
facilitator) specify and implement; Codex (tester, qa, reviewer) writes the failing tests, checks the
release and reviews. The approver rules on the inception, the specification, every public contract
change, every decision-log, every governance change and every release (`bootstrap.md` § 6). The
measures of `bootstrap.md` § 8, recorded in each release's retrospective, are themselves a result of
the project.

## 8. Risks

Each named with what bounds it; none is a requirement.

| Risk | Bound |
|---|---|
| An agent CLI changes its output or flags after the pinned version | the requirements are established on recordings of the pinned versions (`requirements.md` § 7.4); a detected version that differs is a warning, not a failure (`requirements.md` § 11) |
| The model names of `bootstrap.md` § 2 are not checked against the providers' catalogues (`unverified`) | the models are configuration, refreshed with UC-9; no public contract depends on a model name |
| The weekly token budget is too small for the first release with its inception and specification | it was set from measured consumption (16M for a comparable first release) and is reviewed at the first retrospective (`bootstrap.md` § 7) |
| A statement marked "verify on the recording" in `requirements.md` does not hold on the pinned CLI | it is confirmed before the task that depends on it starts (`requirements.md`, "Evidence"); a divergence is an ADR (directive `adr-bounds`) |
| The licence is misread | a legal reading before `1.0.0` is published (`bootstrap.md` § 2) |

## 9. Open points

None. `bootstrap.md` § 12 lists none, and the eleven open points of `requirements.md` § 13 are all
settled by the approver or by recordings on 2026-12-02.

## 10. What comes next

1. The approver rules this document (`inception` › `approve`); a reject returns to `frame`.
2. `specification`: the architect writes `spec-001` from `bootstrap.md` § 3,
   `requirements.md` and `use-cases.md`, for the approver's ruling.
3. `delivery`: `rl-trunk` and the five releases of § 5, `0.1.0` first `in-development`.
