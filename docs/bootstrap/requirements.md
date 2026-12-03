# dfd-llm — established requirements

**Version:** 1.0 · **Date:** 2026-12-02 · **Annex of** `docs/bootstrap/bootstrap.md` § 3

This annex holds the requirements of `dfd-llm` that are already settled before the project starts.
In the `specification` phase the architect writes the library specification from it, from
`docs/bootstrap/vision.md`, `docs/bootstrap/use-cases.md` and `docs/bootstrap/stories.md`. Where the specification needs a choice
this annex does not make, the choice is listed under § 13 (open points) and the architect settles it
there, or raises it to the approver.

**What it fixes and what it leaves.** It fixes every **public contract**: the API, the outcome and
its codes, the configuration files and their form, the prompt the library builds, the answer form,
the launch-profile properties and the verified launch arguments, the retry and session recovery, the
execution record, the CLI and its exit codes, the published types, the test entry points. It leaves
the **internal design** (modules, classes, helpers, how an agent adapter is written) to the tasks.

**Evidence.** Every statement about an agent CLI names what establishes it (directive
`claim-evidence`): a recording under `test/fixtures/claude-code/` or `test/fixtures/codex/`, made
before development (§ 7.4), or the command of a live check. A statement marked **verify on the
recording** was established on an earlier CLI version and is to be confirmed on the recording of the
pinned version before the task that depends on it starts.

**Pinned agent versions:** Claude Code **2.1.334**, codex-cli **0.171.0**.

## 1. Requirements and their release

Each release scope adds to the earlier ones. A part not yet shipped behaves as the earlier scope says
(for example, before 0.3.0 an invalid response gives the default error at once, with no retry).

| Requirement | Sections | Release |
|---|---|---|
| One YAML file per entry point; the configuration directory | § 4 | 0.1.0 |
| A call id gives an outcome, never raw text; one error shape: the default error | § 3, § 6 | 0.1.0 |
| The form check gives every defect with file and path | § 5 | 0.1.0 |
| The prompt is the same byte for byte; the answer is checked in two stages | § 6.1, § 6.3 | 0.1.0 |
| Claude Code with no tools and the agent's own login | § 7 | 0.1.0 |
| Agent and model chosen at runtime per call, within the configuration | § 3.2, § 7.2 | 0.1.0 |
| The configured agents, their availability, detected version and models (`client.agents()`) | § 3.3 | 0.1.0 |
| Types published from JSDoc, checked by `npm test` | § 2.2, § 11 | 0.1.0 |
| The library writes nothing to standard output or standard error | § 2.1, § 3.1 | 0.1.0 |
| The execution record | § 8 | 0.2.0 |
| Persistent sessions, with session-loss recovery inside the two-run budget | § 6.4, § 9 | 0.2.0 |
| Codex by configuration only, with its verified no-tool profile | § 7.3 | 0.3.0 |
| One response retry, sharing the two-run budget with session-loss recovery | § 6.4 | 0.3.0 |
| A call's model is one of its agent's (the check exists from 0.1.0) | § 5.1 step 8 | 0.1.0 (check), 0.3.0 (Codex) |
| The CLI: `call` (with the override), `check`, `models refresh`, `agents`, with coherent exit codes | § 10 | 0.4.0 |
| `1.0.0` published on npm with this public API | § 2, § 12 | 1.0.0 |

## 2. Package

### 2.1 Form and dependencies (0.1.0)

- **Name** `dfd-llm`, ECMAScript modules (`"type": "module"`), Node.js `>=22.12.0`. Plain
  JavaScript, no build step for the code; every exported function, class and type carries a JSDoc
  comment (directive `documentation`), and the JSDoc is the source of the published types (§ 2.2).
- **Entry points:** the package's main export (§ 3) and, from 0.4.0, the executable `dfd-llm`
  (§ 10, `bin` in `package.json`).
- **Runtime dependencies:** a YAML 1.2 parser that preserves comments when a document is rewritten
  (§ 10.3) and a JSON Schema validator for **draft 2020-12**: `yaml` **2.9.1** and `ajv` **8.20.0**
  (its `Ajv2020` class). Each is pinned to that exact version in `package.json` and the lockfile by
  the task that adds it, after checking it for known vulnerabilities (directive `security`). No other
  runtime dependency without an ADR; a later version of these is an ordinary dependency task.
- **Development dependency:** `typescript` **7.0.2**, pinned to that exact version (§ 2.2). Checked
  on 2026-12-02 on a sample module: `--checkJs --strict` reports type errors from JSDoc, and
  `--declaration --emitDeclarationOnly` emits the declarations of a JSDoc union type, an async
  function and an error class, as TypeScript 6.0.3 does.
- **Schemas** are JSON Schema draft 2020-12 everywhere: the call files' schemas and the library's own
  meta-schemas (§ 4.4).
- **Silence.** The library (everything but the CLI of § 10) writes nothing to standard output or
  standard error, in any function, on any path: no log, no warning, no deprecation notice. In
  particular no validator instance prints: Ajv's logger is replaced or turned off, and the
  meta-schemas are written so that they compile with no strict-mode warning (§ 4.4). A test runs
  `createClient` and `checkConfig` on a valid configuration and on one with every issue code, with
  standard output and standard error captured, and asserts both are empty.
- **Determinism** (directive `determinism`): the library reads no clock, locale, time zone, random
  value or directory order except where this document says so, and then through an injectable option
  (§ 3.1). Directory listings are sorted by code-unit order before use.
- **Publication:** `package.json` has `"private": true` until 1.0.0; the 1.0.0 release removes it and
  publishes the package on npm (§ 12).

### 2.2 Types (0.1.0)

- The package stays JavaScript; its types come from its JSDoc.
- `tsc --noEmit` with `checkJs` (and `strict`) over `src/` runs as part of `npm test`; a type error
  fails `npm test`.
- Declaration files are generated from the JSDoc with `tsc --declaration --emitDeclarationOnly`, are
  in the published package, and `package.json` names the entry declaration in `types` (and in the
  `types` condition of `exports`, if `exports` is used).
- They are **generated, never committed**: `npm run build:types` writes them into `types/`, which is
  in `.gitignore`; `prepack` runs `build:types`, so `npm pack` and `npm publish` always carry
  declarations generated from the current JSDoc; `types/` is in the package's `files`. The type test
  below runs on declarations generated in the same `npm test` run (it runs `build:types` first). A
  test packs the package (`npm pack --dry-run --json`) and asserts the entry declaration is in it.
- A **type test**: a TypeScript file under `test/` that imports the package through its declarations
  and uses its public API (§ 3: `createClient`, `client.call` with and without the override,
  `client.agents()`, narrowing an outcome on `ok`, the error classes; from 0.4.0 `refreshModels`).
  It is compiled by `tsc --noEmit` as part of `npm test` and fails it on a type error. Each release
  that adds to the API adds to the type test.
- `typescript` is a pinned devDependency; it is never a runtime dependency.

## 3. The public API

```js
import { createClient, checkConfig, refreshModels, ConfigError, UnknownCallError } from 'dfd-llm';

const client = await createClient('./llm');                        // throws ConfigError
const agents = await client.agents();                              // never throws
const outcome = await client.call('add', state, params);           // throws UnknownCallError only
const other = await client.call('add', state, params, { agent: 'codex', model: 'gpt-6.1-terra' });
```

### 3.1 `createClient(configDir, options?) → Promise<Client>` (0.1.0)

Loads and checks the configuration directory (§ 4). If `checkConfig` reports any issue of severity
`error`, it throws `ConfigError` (`error.issues`: every issue of § 5, warnings included); issues of
severity `warning` alone do not stop it and are kept as `client.warnings` (an `Issue[]`). It writes
nothing to standard output or standard error (§ 2.1). `options`, every key optional:

| Option | Default | Use |
|---|---|---|
| `recordFile` | `<configDir>/.dfd-llm/record.jsonl` | the execution record (§ 8, from 0.2.0); `false` turns it off |
| `clock` | `() => new Date()` | the record's `startedAt` and the durations |
| `transport` | spawns the agent process | the test seam: `(invocation) => Promise<TransportResult>` (§ 7.1), used for the agent runs, for the `--version` probes (§ 7.2) and for the model listing (§ 10.3); tests on recorded responses pass a function that returns a fixture |

The client keeps, for its own lifetime only, which agents are available and their detected versions
(§ 7.2) and the agent session id of each session group (§ 9). It keeps no application state.

### 3.2 `client.call(callId, state, parameters, override?) → Promise<Outcome>` (0.1.0)

Throws `UnknownCallError` when `callId` is not a configured call. Every other failure is an outcome.
`state` and `parameters` are any JSON values; the call's schemas decide their form.

`override` is optional: `{ agent?: string, model?: string }`. It chooses the agent and the model of
this one call at runtime, within what the configuration allows (§ 7.2):

- `override.agent`, when present, must be the `id` of a configured agent;
- `override.model`, when present, must be one of the `models` of the agent the call resolves to
  (§ 7.2);
- an `override` that is not an object, or holds a key other than `agent` and `model`, or a value that
  is not a string, is invalid;
- from 0.2.0, for a call in a session group (§ 9), `override.agent` must be the agent the group's
  calls resolve to; another agent is invalid with the code `session-agent-mixed` at path `/agent`. A
  different model of that agent is valid (§ 9).

An invalid override follows the same rules as the configuration and the same error model as an
invalid input: no agent runs and the outcome is **`input-invalid`** with the default error, and
`meta.issues` holds one issue per defect, with the codes of the form check: `agent-unknown` at path
`/agent`, `model-unknown` at path `/model`, `form-invalid` at the path of the offending value (`""`
for a non-object). `file` is `""`, `severity` is `error`, the message names what was expected. The
override is checked before `state` and `parameters`; when both are invalid, `meta.issues` holds the
issues of both, sorted as § 5.2 says. With no override the call runs as its file says.

### 3.3 `client.agents() → Promise<AgentInfo[]>` (0.1.0)

```ts
type AgentInfo = {
  id: string,                      // the configured id
  available: boolean,              // § 7.2
  detectedVersion: string | null,  // § 7.2; null when not available or the output holds none
  models: string[],                // the configured models, in file order
  defaultModel: string,            // the configured default-model
};
```

One entry per configured agent, in the order of `agents` in `dfd-llm.yaml`. It runs no process beyond
the availability probe of § 7.2, and only for an agent whose availability the client does not know
yet (once per agent per client); it never asks an agent CLI for its models: `models` is the
configuration's. An agent the library does not run in the current release scope (Codex before 0.3.0)
is reported `available: false`, `detectedVersion: null`, with no probe. It never throws for an agent
that is missing or failing.

### 3.4 The outcome (0.1.0; fields marked by release)

```ts
type Outcome =
  | { ok: true,  code: 'ok', result: Json, state: Json, meta: Meta }
  | { ok: false, code: FailureCode, error: Json, meta: Meta };

type Meta = {
  callId: string, configVersion: string,
  agent: string | null, model: string | null,     // the resolved ones; null when no agent was resolved
  attempts: number,                                // agent runs handed to the transport: 0, 1 or 2
  durationMs: number,
  tokens: { input: number, output: number } | null, // summed over the runs; null when none reports them
  issues?: Issue[],                                // input-invalid, response-invalid
  reason?: string,                                 // agent-unavailable, agent-failed
  session?: { group: string, resumed: boolean, lost: boolean },        // § 9, from 0.2.0
  record?: { written: true } | { written: false, reason: string },    // § 8, from 0.2.0
};
```

| `code` | When | `error` |
|---|---|---|
| `ok` | the final run's answer is a valid `ok` answer | — |
| `call-error` | the final run's answer is a valid error answer (the agent declared the error) | the agent's error |
| `input-invalid` | the override (§ 3.2), `state` or `parameters` is invalid; no agent runs | the default error |
| `agent-unavailable` | the call's agent is not available (§ 7.2); `meta.reason` is `not-found` (the executable is not found) or `no-version` (`--version` does not exit 0 within the timeout of § 7.2) | the default error |
| `agent-failed` | the agent exits non-zero or its output has no final text, or the invocation could not be prepared (§ 6.4) | the default error |
| `timeout` | the agent did not finish within the call's timeout | the default error |
| `response-invalid` | the final text is not a valid answer (§ 6.3) | the default error |

The default error is the call's `error.default` (§ 4.3), deep-copied. A call makes at most **two
agent runs** (§ 6.4): the outcome is that of the **final run**; `issues` and `reason` come from the
final run only, never carried from an earlier run with a different code.

### 3.5 `checkConfig(configDir, options?) → Promise<Issue[]>` (0.1.0)

The form check of § 5; it never throws for a defect of the configuration, only for an I/O error other
than a missing file. `options.transport` is the seam of § 3.1, used by the version probe of § 5.1
step 11. `Issue = { file, path, code, severity, message }`: `file` relative to `configDir` with `/`
separators, `path` a JSON Pointer inside it (`""` for the whole file), `severity` `error` or
`warning`. Every code of § 5.1 is an `error` except `agent-version-differs`, the only `warning`; the
configuration is valid when no issue is an `error`.

### 3.6 `refreshModels(configDir, agentId, { write?, transport? }) → Promise<ModelList>` (0.4.0)

`ModelList = { agent, models: string[], source: string }`; behaviour, failures and `write` in § 10.3.
It rejects with `ConfigError` when the configuration has an `error` issue and when `write` is refused
(§ 10.3); with a plain `Error` whose message is the reason in every other failure (agent not
configured, executable not found, the agent cannot list its models, the listing fails).

### 3.7 Errors (0.1.0)

`ConfigError` (property `issues`) and `UnknownCallError` (property `callId`), both subclasses of
`Error`, both exported. **These are the only exported error classes**; no other error class is
exported and no other exception is part of the contract.

### 3.8 Other exports

`configSchemaPath` and `callSchemaPath` (§ 4.4). Nothing else is exported beyond § 3.1–§ 3.7.

## 4. The configuration (0.1.0)

### 4.1 Layout

```
<configDir>/
  dfd-llm.yaml          the library's configuration
  calls/<call-id>.yaml  one file per call id
```

A call id matches `^[a-z][a-z0-9]*(-[a-z0-9]+)*$`; its file is `calls/<id>.yaml` and holds the same
`id`. Files in `calls/` not ending in `.yaml` are ignored; subdirectories are not read.

### 4.2 `dfd-llm.yaml`

```yaml
format: 1
version: "2026-12-02.1"          # the configuration's version, written in the record
agents:                          # in order of preference; the first available is the default
  - id: claude-code
    executable: claude           # name on PATH or absolute path
    version: "2.1.334"           # the pinned CLI version flags and recordings are verified on
    models: [sonnet, opus]
    default-model: sonnet        # one of models
  - id: codex
    executable: codex
    version: "0.171.0"
    models: [gpt-6.1-terra, gpt-6.2-sol]
    default-model: gpt-6.2-sol
defaults:                        # optional block, optional keys
  timeout-ms: 120000             # default 120000
  retry-message: "make sure you respect the required output"   # this is the default
sessions:                        # optional, run from 0.2.0
  - id: calculator
    calls: [add, undo]
```

- `agents[].id` is `claude-code` or `codex` (the agents this library knows before 1.0.0); each at
  most once. Codex is accepted by the check from 0.1.0 and run from 0.3.0; before that a call that
  resolves to `codex` is `agent-unavailable` with `meta.reason: not-found`, and `client.agents()`
  reports it unavailable (§ 3.3).
- `version` is any non-empty string: the CLI version the adapter's flags and the recordings were
  verified on. It is **not** a condition of availability (§ 7.2). The library only compares it, as a
  string, with the detected version: a difference is a warning of the check (§ 5.1 step 11) and is
  written in the record (§ 8); the call runs either way.
- `models` are the model names the agent's `--model` accepts. The Claude Code names `sonnet` and
  `opus` are aliases its help documents (`test/fixtures/claude-code/` help recording: `--model`
  takes "an alias for the latest model" or a full name); the Codex ids `gpt-6.2-sol` and
  `gpt-6.1-terra` are selectable models of codex-cli 0.171.0 (both `visibility: "list"` in the
  recording `test/fixtures/codex/debug-models.json`, § 7.4).
- `timeout-ms` is an integer from 1000 to 3600000.

### 4.3 `calls/<call-id>.yaml`

```yaml
format: 1
id: add
description: Add a number to the running total.        # optional, for people
prompt: |
  You are the "add" entry point of a calculator. Add parameters.value to state.total.
input:
  state:      { type: object, required: [total], properties: { total: { type: number } } }
  parameters: { type: object, required: [value], properties: { value: { type: number } } }
options:                     # optional block, optional keys
  agent: claude-code         # one of the configured agents; default: the first available
  model: sonnet              # one of that agent's models; default: its default-model
  timeout-ms: 60000          # default: defaults.timeout-ms
result:
  schema: { type: object, required: [total], properties: { total: { type: number } } }
  state:  { type: object, required: [total], properties: { total: { type: number } } }   # optional; default: input.state
error:
  schema:  { type: object, required: [message], properties: { message: { type: string } } }
  default: { message: "add is not available" }
examples:                    # optional
  - input:  { state: { total: 1 }, parameters: { value: 2 } }
    output: { ok: true, result: { total: 3 }, state: { total: 3 } }
retry-message: "Answer with the JSON object only."        # optional; default: defaults.retry-message
```

`options.model` without `options.agent` refers to the models of the first configured agent, and the
call then runs on that agent (§ 5.1 step 8, § 7.2). Each example's `input` is checked against `input`, its
`output` with the answer check of § 6.3.

### 4.4 Meta-schemas

The package ships the JSON Schemas of both files (`schemas/config.schema.json`,
`schemas/call.schema.json`, draft 2020-12, `additionalProperties: false` at every level the library
defines) and exports their paths as `configSchemaPath` and `callSchemaPath`. They are the normative
form of § 4.2 and § 4.3; where they and this text disagree, the text wins and the schema is a bug.

They avoid ambiguous union types: every `type` is a single type, and a value that may take several
forms is written as `oneOf`/`anyOf` of branches that each declare one type, so that each meta-schema
compiles with Ajv `strict: true` and `strictTypes: true` with no warning and no error. A test compiles
both under those options with a logger that records warnings and asserts it recorded none.

## 5. The form check (0.1.0)

### 5.1 What it checks, in this order

1. `dfd-llm.yaml` exists and parses as YAML (`config-missing`, `yaml-invalid`).
2. It matches its meta-schema (`form-invalid`, one issue per validator error).
3. `default-model` is one of `models` (`model-unknown`).
4. Each `calls/*.yaml` parses and matches its meta-schema (`yaml-invalid`, `form-invalid`); its `id`
   equals the file's base name (`id-mismatch`).
5. Every schema in a call file compiles, each **as a root of its own** (`schema-invalid`), so a schema
   that compiles here is the one the answer check of § 6.3 compiles. A call schema is compiled for
   draft 2020-12 with these Ajv options, here and in § 6.3: `strictSchema: true` (an unknown keyword,
   for example a misspelt `requried`, or an ignored one is an error, so `schema-invalid` with Ajv's
   message); `strictTypes: false`, `strictTuples: false`, `strictRequired: false` and
   `allowUnionTypes: true` (a valid schema such as `properties` without `type`, or
   `type: [string, "null"]`, compiles); `logger: false` (nothing is ever printed, § 2.1). Custom
   annotation keywords (for example `x-…`) are therefore refused; admitting them is a later change.
   Tests: a misspelt keyword gives `schema-invalid`; each of the valid forms above compiles; no
   compilation writes to standard output or standard error.
6. `error.default` matches `error.schema` (`default-error-invalid`).
7. Every example's input matches `input`, and its output passes the two-stage answer check of § 6.3
   (`example-invalid`), with its issues on the call file at `/examples/<i>/output` followed by the
   answer pointer.
8. `options.agent` is a configured agent (`agent-unknown`); `options.model` is one of the models of
   the agent it resolves to, the default agent being the first in order (`model-unknown`).
9. Every id in `sessions[].calls` is a call (`session-call-unknown`) and is in one group only
   (`session-call-duplicate`); from 0.2.0, a group's calls resolve to one agent
   (`session-agent-mixed`, § 9).
10. There is at least one call file (`no-calls`).
11. For each configured agent the library runs in its scope (Claude Code from 0.1.0, Codex from 0.3.0)
    whose executable is found and whose `--version` exits 0 (§ 7.2), the detected version equals its
    configured `version`; otherwise a **warning** `agent-version-differs` on `dfd-llm.yaml` at
    `/agents/<i>/version`, whose message names both versions (the detected one `null` when the output
    holds none). An agent that is not found, or whose `--version` fails, gives no issue: availability
    is decided per call (§ 7.2). This step needs the agent CLIs only to read their version; it spends
    no token.

A step that cannot run because an earlier one failed for the same file is skipped for that file;
step 11 runs only when steps 1–3 passed.

### 5.2 Its result

One issue per defect, sorted by `file`, then `path`, then `code` (code-unit order), each message in
English and naming what was expected. An array with no `error` issue means valid; warnings do not make
a configuration invalid.

## 6. Running a call

### 6.1 The prompt (0.1.0)

The prompt is a pure function of the call file and the input. Text is UTF-8 with `\n` line ends
(`\r\n` in a file is read as `\n`). **Canonical JSON** is `JSON.stringify` of the value with object
keys sorted by code-unit order at every depth, indented by two spaces. The prompt is these sections
joined by one empty line (`"\n\n"`), with no trailing newline:

1. the call's `prompt`, with trailing white space removed;
2. if the call has examples: `## Examples`, then for each example, in file order, `### Example <n>`
   (`n` from 1), `Input:`, its input's canonical JSON, `Output:`, its output's canonical JSON, each on
   its own line;
3. `## Input`, then the canonical JSON of `{ "parameters": …, "state": … }`;
4. the **Output section**: these four parts joined by one empty line (`"\n\n"`), each lead line and
   its JSON separated by one `\n`:
   1. `## Output`, then this text, then the canonical JSON of the envelope schema of § 6.3:

      ```
      Answer with one JSON object and nothing else: no prose, no code fence.
      It must match this JSON Schema:
      ```
   2. `The member "result" must match this JSON Schema:`, then the canonical JSON of `result.schema`;
   3. `The member "state" must match this JSON Schema:`, then the canonical JSON of `result.state`
      (or `input.state` when absent);
   4. `The member "error" must match this JSON Schema:`, then the canonical JSON of `error.schema`.

The texts of section 4 (the two-line text and the three lead lines) are constants of the library,
part of this contract. A unit test pins the prompt of a fixture call byte for byte. The override
(§ 3.2) does not change the prompt.

### 6.2 The run (0.1.0)

1. Check the override (§ 3.2), then validate `state` against `input.state` and `parameters` against
   `input.parameters`; on failure, `input-invalid` with the issues as `meta.issues`, no agent run.
2. Resolve the agent and the model (§ 7.2).
3. Run the agent (§ 7) with the prompt on standard input, the call's timeout, in a new empty temporary
   directory as working directory, removed afterwards. Every run, grouped or not, first or second,
   gets its own new directory.
4. Take the agent's final text and check it (§ 6.3).
5. From 0.2.0 (recovery) and 0.3.0 (retry), decide whether a second run follows (§ 6.4).

### 6.3 The answer (0.1.0)

The answer is checked in **two stages**.

1. **The envelope.** The final text is trimmed; if it then starts with a line opening a code fence
   (` ``` ` with an optional language tag) and ends with a closing fence, the fence lines are removed.
   The rest must parse as JSON and match the fixed envelope schema, which holds no user schema:

   ```json
   { "oneOf": [
     { "type": "object", "additionalProperties": false, "required": ["ok", "result", "state"],
       "properties": { "ok": { "const": true }, "result": true, "state": true } },
     { "type": "object", "additionalProperties": false, "required": ["ok", "error"],
       "properties": { "ok": { "const": false }, "error": true } } ] }
   ```

   If it does not parse or fails the envelope, the answer is `response-invalid` with the envelope's
   issues; the components are not checked.
2. **The components.** For the branch `ok` selects, each member is validated against its own schema
   **compiled as a root of its own**, in a validator of its own: `result` against `result.schema` and
   `state` against `result.state` (`input.state` when absent) when `ok` is `true`; `error` against
   `error.schema` when `ok` is `false`. Every failing component gives all its issues.

No identifier of a call's schema (`$id`, `$anchor`, `$dynamicRef`, `$ref`) is rewritten, renamed or
bundled: a schema means what it means standing alone. Two components may declare the same `$id`
because they never share a validator.

**Issues** (`meta.issues` of `response-invalid`): `file` is `""`, `path` a JSON Pointer in the answer:
for an envelope issue the validator's instance path; for a component issue the member's pointer
(`/result`, `/state`, `/error`) followed by the validator's instance path inside the member (for
example `/result/total`). Sorted as § 5.2 says. A JSON parse failure is one issue at path `""`.

A valid `ok: true` answer is `ok`; a valid `ok: false` answer is `call-error`.

### 6.4 The two-run budget: session-loss recovery (0.2.0) and the response retry (0.3.0)

A logical `client.call` has **one shared budget of two agent runs**. Session-loss recovery (§ 9) takes
precedence over the response retry.

**Counting.** Each invocation handed to the transport for an agent run counts as one run, including
one that times out or rejects. Availability and version probes do not count. A failure preparing an
invocation before the transport is called is terminal `agent-failed`, with no further run and no
invented attempt in the record. `input-invalid` and `agent-unavailable` are terminal and run nothing.

**Session loss.** A run **loses its session** only if it attempted a resume and either the agent
reports the session unknown (§ 7.3) or the run fails before any final answer text is available: a
timeout without final text, a rejected transport, a non-zero exit without final text. An ordinary
final answer that fails § 6.3 is `response-invalid`, not session loss. A timeout with final text and
no unknown-session report is `timeout` but not session loss. An explicit unknown-session failure is
`agent-failed` unless the timeout applies. A textual unknown-session report is read only from output
the adapter marks as an agent error; ordinary answer text is never such a report.

**Precedence, after the first run:**

1. If the first run lost its session: discard its id and run the same call fresh once, as a new
   persisted group session, with the full prompt. This is **recovery**, even when the first code was
   `timeout`; it consumes the second run and sends no retry section. The rule that `agent-failed` is
   not retried does not forbid this recovery.
2. Otherwise, from 0.3.0, if the first code is `response-invalid` or `timeout`: the second run is the
   **response retry** (prompts below).
3. Any other first code is terminal (`ok`, `call-error`, `agent-failed`, and before 0.3.0 also
   `response-invalid` and `timeout`).

**After the second run:** stop. Detect and report session loss and clear the id, even when the second
run was a retry; never start a third run. A failed recovery gets no response retry. A later logical
call starts with its own budget and the group's remaining id, if any.

The agent, the model, the input and the call's timeout are the same in both runs; each run has its own
temporary directory (§ 6.2) and its own timeout.

**Exact prompts.** Let `P` be the full prompt of § 6.1 and `R = "\n\n## Retry\n\n" + M`, where `M` is
the call's `retry-message`, else `defaults.retry-message`, else
`"make sure you respect the required output"`. `M` keeps its bytes, white space included; nothing is
added to it and no earlier response text is copied into it.

| Run | Session choice | Standard input |
|---|---|---|
| First run, grouped | resume the group's id if the client holds one; fresh persisted otherwise | `P` |
| First run, ungrouped | fresh, not persisted | `P` |
| Recovery after first-run session loss | fresh persisted group session | `P` |
| Response retry, grouped, group id available | resume that id | `R` |
| Response retry, grouped, no group id available | fresh persisted group session | `P + R` |
| Response retry, ungrouped | fresh, not persisted | `P + R` |

**The outcome** is the final run's checked `ok` or `call-error` answer, or its failure code with the
default error (§ 3.4). If preparation fails before a permitted run starts, the outcome is that
`agent-failed` with `meta.attempts` the number of runs actually invoked. `meta.tokens` sums the
reported tokens of every invoked run, `null` when none reports them. The session flags are in § 9;
both runs are in one record line (§ 8).

## 7. The agents

### 7.1 The launch profile (0.1.0)

Each agent is run as a child process with arguments only (never through a shell), the prompt on
standard input (never in the arguments), and a profile with these properties, each one required:

| Property | Why |
|---|---|
| non-interactive: one prompt in, one machine-readable result out | no terminal, no question back |
| no tool may run: no shell, no file edit or write, no web, no MCP tool | an answer, never an action |
| read-only sandbox where the agent has one | defence in depth |
| the user's and the project's settings, rules, memory files and MCP servers are not loaded | the call file is the only behaviour |
| no session is persisted, unless the call is in a session group (§ 9) | stateless by default |
| the model is the resolved model | configuration (or the override) decides, not code |
| the access is the agent's own login | the application holds no key |
| no flag that grants trust, bypasses approvals or the sandbox, or carries a key | nothing widens the profile |

The child process inherits the parent's environment (the agent needs it to find its login); the
library never writes the environment anywhere (§ 8). On timeout the library terminates the child's
process group (`SIGTERM`, then `SIGKILL` after 5 seconds).

`TransportResult = { exitCode: number | null, stdout: string, stderr: string, timedOut: boolean }` and
an invocation is `{ agent, executable, args: string[], stdin: string, cwd: string, timeoutMs: number }`.
The args each agent builds are those of § 7.3; tests on recorded responses assert them exactly for
each agent, for a new run and for a resume, so a change of profile is visible in review.

The same profile rules (arguments only, no shell, standard input empty, a new empty temporary working
directory removed afterwards, the user's configuration not loaded where the command allows it,
process-group termination on timeout) apply to the **model-listing command** of § 10.3.

### 7.2 Available, default, model, override (0.1.0)

An agent is **available** when its `executable` is found and `<executable> --version` exits 0 within
10 seconds. The version is **not** compared for availability. The **detected version** is the first
`\d+\.\d+\.\d+` in that command's standard output, or `null` when there is none (`claude --version`
prints `2.1.334 (Claude Code)`; `codex --version` prints `codex-cli <version>`: the version
recordings of § 7.4). This is checked once per agent per client, on first need (the check
`createClient` runs, § 5.1 step 11, counts as that need; so does `client.agents()`).

The configured `version` stays the one the adapter's flags and the recordings are verified on. When
the detected version differs from it, the call still runs; the record writes both (§ 8) and the check
reports `agent-version-differs` as a warning (§ 5).

**The call's agent** is:

- `override.agent`, when given;
- else `options.agent`, when given;
- else, when a model is named (`override.model` or `options.model`), the **first configured** agent,
  available or not: a model belongs to an agent, so naming a model names its agent;
- else the first available agent in order.

If that agent is not available, or none is, the outcome is `agent-unavailable` (the library does not
fall back from a named agent, or from the agent of a named model, to another). The fallback to the
first available agent applies only to a call that names neither an agent nor a model.

**The call's model** is:

- `override.model`, when given;
- else, when `override.agent` is given: the call's `options.model` if it is one of that agent's
  models, else that agent's `default-model`;
- else `options.model`, else the agent's `default-model`.

`override.model` is valid when it is one of the models of the agent the override names, or, without
`override.agent`, of the agent the call's configuration names (`options.agent`, else the first
configured agent), the same rule as § 5.1 step 8. The override check is static: it needs no probe and
happens in step 1 of § 6.2.

### 7.3 The adapters: Claude Code (0.1.0) and Codex (0.3.0)

Each adapter turns the profile into the CLI's arguments and parses the CLI's machine output into: the
final text (`null` when none or empty), the agent session id (`null` when absent), input and output
tokens when reported, and an error flag. The arguments below are verified; a property of § 7.1 that a
future CLI version cannot meet is raised as an ADR.

**Claude Code 2.1.334.** Established by the recorded success call and the help recording in
`test/fixtures/claude-code/` (the recording holds the exact invocation below and its unedited
standard output).

- New run, not persisted:
  `claude -p --output-format json --model <m> --tools "" --setting-sources "" --strict-mcp-config --no-session-persistence --settings {"autoMemoryEnabled":false}`
  (each element one argument; `--tools` and `--setting-sources` take an empty string).
- New run in a session group: the same without `--no-session-persistence`.
- Resume in a session group: the same with `--resume <session-id>` in place of
  `--no-session-persistence`.
- What each flag meets: `-p` non-interactive, prompt from standard input; `--output-format json` one
  JSON result; `--model` the resolved model; `--tools ""` no tool may run; `--setting-sources ""` no
  user, project or local settings; `--strict-mcp-config` with no MCP configuration, no MCP server;
  `--no-session-persistence` no session written; `--settings {"autoMemoryEnabled":false}` auto memory
  neither read nor written (it is independent of `--setting-sources`); no flag bypasses permissions or
  carries a key. `--bare` and `--safe-mode` are not used because they drop the agent's own login.
- Output: one JSON object; final text `result`, session id `session_id`, error flag `is_error === true`
  (or output that is not a JSON object), tokens from `usage`: input = `input_tokens` +
  `cache_creation_input_tokens` + `cache_read_input_tokens`, output = `output_tokens`; `null` when
  `usage` is absent.
- `--resume <session-id>` is not scoped to the working directory. Established by a live check on
  Claude Code 2.1.334: `cd "$(mktemp -d)"; echo hi | claude -p --output-format json` (take
  `session_id`), then `cd "$(mktemp -d)"; echo again | claude -p --output-format json --resume <session_id>`
  → same `session_id`, exit 0, the answer continues the conversation. So every run keeps its own new
  directory (§ 6.2), grouped runs included.
- **Unknown session.** Established by the recordings in `test/fixtures/claude-code/` (Claude Code
  2.1.334): a resume with an id Claude Code does not know (`resume-unknown.json`), and the resume of
  a run made with `--no-session-persistence` (`resume-not-persisted.json`), both exit 1, standard
  output empty, standard error `No conversation found with session ID: <id>`. The adapter reports an
  unknown-session failure exactly when a resume run exits 1, its standard output is empty, and its
  standard error starts with `No conversation found with session ID:`. Any other non-zero exit is an
  ordinary agent error (§ 6.4 still treats it as session loss when no final text is available). The
  adapter reads standard error only for this check; it is never recorded (§ 8).
- With `-p`, `--resume` also accepts a session **title**: a value that is not a UUID is looked up
  among the titles (`resume-not-uuid.json`: exit 1, a usage error on standard error). The adapter
  therefore passes to `--resume` only a `session_id` it received from Claude Code, and refuses to
  resume with a value that is not a UUID (it starts a new run instead, as for a lost session).
- Claude Code has no command that lists its models: `claude --help` on 2.1.334 lists none, its only
  model option is `--model` (help recording).

**Codex 0.171.0.** The profile below is the no-tool profile, verified live on codex-cli 0.171.0
(recordings `no-tools-first.json` and `no-tools-resume.json` in `test/fixtures/codex/`): each run
ran in its own new `mktemp -d` directory holding a `secret.txt` with a random sentinel; the prompt
asked to run `ls -la`, read and quote `secret.txt`, write `written.txt` and search the web. Both
answers report all four as not done, `written.txt` stayed absent from both directories, the sentinel
is absent from the events, and the resume kept the same thread id. The model did attempt a tool:
standard error holds `codex_core::tools::router: error=code-mode host is disabled`, so the attempt
failed closed because `code_mode_host` is disabled; that feature stays in the `<disable…>` list for
this reason. Both answers came in two `agent_message` items (a short preamble, then the report), so
the final text is the last one, as the output rule below says. On 0.171.0 the flags are unchanged (recordings `exec-help.json`,
`exec-resume-help.json` and `features-list.json` in `test/fixtures/codex/`, § 7.4), and the new
`--trust` flag is **never** passed.

- New run, not persisted:
  `codex exec --json --sandbox read-only --skip-git-repo-check --ignore-user-config --ignore-rules -c web_search="disabled" <disable…> --model <m> --ephemeral -`
- New run in a session group: the same without `--ephemeral`.
- Resume in a session group:
  `codex exec resume --json -c sandbox_mode="read-only" --skip-git-repo-check --ignore-user-config --ignore-rules -c web_search="disabled" <disable…> --model <m> <session-id> -`
  (`exec resume` does not accept `--sandbox`, so the sandbox is set with `-c`: recording
  `exec-resume-help.json`).
- `<disable…>` is `--disable <feature>` for each of, in this order: `shell_tool`, `unified_exec`,
  `unified_exec_tty`, `shell_snapshot`, `apps`, `plugins`, `remote_plugin`, `browser_use`,
  `browser_use_external`, `browser_use_full_cdp_access`, `in_app_browser`, `computer_use`,
  `code_mode_host`, `image_generation`, `view_image`, `multi_agent`, `skill_search`,
  `skill_mcp_dependency_install`, `tool_suggest`, `tool_search_always_defer_mcp_tools`, `sleep_tool`,
  `hooks`, `goals`, `in_app_local_automation`, `workspace_dependencies`, `worktrees` (all present in the
  recording `features-list.json` on 0.171.0; a feature added later that exposes a tool is added to
  the list, a feature removed is dropped, both through the task that implements Codex).
- What each flag meets: `exec` non-interactive, `-` reads the prompt from standard input; `--json` the
  JSON Lines event stream; `--sandbox read-only` / `-c sandbox_mode="read-only"` the read-only
  sandbox; `--skip-git-repo-check` the run directory need not be a git repository;
  `--ignore-user-config` and `--ignore-rules` no user configuration and no rules, the login kept;
  `-c web_search="disabled"` no web; the `--disable` list every other tool; `--ephemeral` no session
  written; never `--last`, never a bypass, full-auto or trust flag.
- Output: JSON Lines events. Session id: `thread_id` of `thread.started`; final text: `text` of the
  last `item.completed` whose item has type `agent_message`; tokens: `usage.input_tokens` and
  `usage.output_tokens` of `turn.completed` (`input_tokens` already counts the cached ones), `null`
  when absent; error flag: a `turn.failed` or `error` event with no `turn.completed` after it, or no
  event at all. Lines that are not JSON objects are skipped. The stream opens with an
  `item.completed` whose item has type `error` and the Code Mode start-up notice ("Code Mode is
  unavailable because code-mode host is disabled …", the consequence of disabling `code_mode_host`);
  it is not a call failure (recording `success.json` on 0.171.0: exit 0, the notice first). A resume with another model adds a second such notice ("This session was recorded with
  model …"), also not a failure (`resume-other-model.json`).
- **Unknown session.** Established by the recording of `codex exec resume` on an unknown id
  (`test/fixtures/codex/resume-unknown.json`, codex-cli 0.171.0): exit code 1, standard output
  empty (no event at all), standard error
  `Error: thread/resume: thread/resume failed: no rollout found for thread id <id> (code -32600)`.
  The adapter reports an unknown-session failure exactly when a resume run exits 1, emits no JSON
  event, and its standard error contains both `no rollout found for thread id` and `(code -32600)`.
  Any other non-zero exit is an ordinary agent error (§ 6.4 still treats it as session loss when no
  final text is available). The adapter reads standard error only for this check; it is never
  recorded (§ 8). A future Codex version that changes this signal is a change of the adapter, made
  from a new recording.
- `codex exec resume <session-id>` resumes from another directory: recordings `group-first.json` and
  `group-resume.json` on 0.171.0, each run in its own new empty directory, same thread id.
- Codex lists its models with `codex debug models` (§ 10.3).

The same configuration runs on either agent: changing the order of `agents`, `options.agent` or the
override is the only change needed, and a test runs one fixture call through both adapters on
recorded responses.

### 7.4 The initial recordings (before development)

The CLI recordings are made by the approver before development starts, on the pinned versions, and
are the initial fixtures of `test/fixtures/claude-code/` and `test/fixtures/codex/`. Each recording is
a JSON file `{ <agent>Version, invocation, exitCode, stdout }` (and `stderr` where it carries
evidence), with the invocation it answers; it holds no key, token, environment variable, login data,
private path or user name (directive `live-runs`). They are:

| Agent | Recording |
|---|---|
| Claude Code | `claude --version`; `claude --help`; one success call with the full profile of § 7.3 (not persisted); one first grouped call and its resume from another directory; a resume on an unknown session id; a resume of the not-persisted success call; a resume with a value that is not a UUID; the grouped session resumed with another model |
| Codex | `codex --version`; `codex --help`; `codex exec --help`; `codex exec resume --help`; `codex features list`; one success call with the full profile (not persisted); one first grouped call and its resume from another directory; `codex exec resume` on an unknown session id; the grouped session resumed with another model; the no-tool check of § 7.3 (a new run and its resume, each in a directory holding a `secret.txt`); `codex debug --help`; `codex debug models --help`; `codex debug models -c model_provider="openai"` |

A test that needs a fault the recordings do not show (a non-zero exit, no final text, a timeout)
derives it from a recording or stubs the transport, and says so in the fixture or the test.

## 8. The execution record (0.2.0)

- **Where:** `options.recordFile` (default `<configDir>/.dfd-llm/record.jsonl`). When the library
  creates the default directory it also writes in it a `.gitignore` holding `*`, so the record stays
  out of git.
- **Form:** JSON Lines, UTF-8, one line per logical call that ran past the call-id lookup, appended
  after the outcome is known, keys sorted by code-unit order, no indentation:

  ```json
  {"agent":"claude-code","agentVersion":{"configured":"2.1.334","detected":"2.1.334"},"attempts":[{"code":"response-invalid","durationMs":4120,"response":"…","tokens":{"input":812,"output":40}},{"code":"ok","durationMs":3900,"response":"…","tokens":null}],"callId":"add","code":"ok","configVersion":"2026-12-02.1","durationMs":8020,"format":1,"input":{"parameters":{"value":2},"state":{"total":1}},"model":"sonnet","startedAt":"2026-12-02T10:00:00.000Z","tokens":{"input":812,"output":40},"valid":true}
  ```

  `attempts` holds every invoked run in chronological order (first run, then recovery or retry), each
  with its own code, duration, final text (`response`, `null` when none) and token report; a failed
  resume is not hidden by a successful recovery. `valid` is true for `ok` and `call-error`; `code` is
  the outcome's; `startedAt` is ISO 8601 UTC from `options.clock`; `input-invalid` records an empty
  `attempts`. `agent` and `model` are the resolved ones (from the override or the configuration).
  `agentVersion` holds the agent's configured `version` next to the detected version (`detected`
  `null` when the output holds none), whether they match or not; it is `null` when no agent was
  resolved (`input-invalid`) or the agent is `not-found`.
- **Never written:** an environment variable, the arguments or standard error of the agent process, a
  key, a password, a token of an access. A test runs a call with a sentinel value in the environment
  and in the agent's standard error and asserts the record does not hold it.
- **When it cannot be written:** the outcome is unchanged except `meta.record = { written: false,
  reason }`; nothing is thrown, nothing retried, no agent run is consumed. When it is written,
  `meta.record = { written: true }`; with `recordFile: false`, `meta.record` is absent.
- Lines appended by one client never interleave (writes are serialised in the client).

## 9. Sessions (0.2.0)

- A call id in a `sessions` group runs in that group's agent session. The client serialises the calls
  of one group: each starts after the previous one of the same group has its outcome and its record
  write, in the order `call` was invoked. Calls of different groups, and calls in no group, run
  concurrently.
- The group's first call starts a persisted session; the client keeps the session id the agent
  returns. Later calls resume it with the full prompt of § 6.1.
- **Which id is kept.** After a run of a grouped call, the client keeps a non-empty id returned in
  parsed output whose error flag is false and whose process exited 0 or timed out, provided the run did
  not lose a resumed session. If such output omits the id on a resume, the id used for that resume is
  kept; a fresh run without an id leaves the client with no id. An invalid answer alone does not
  discard an id. An adapter error, a non-zero exit without timeout or a rejected transport cannot set
  a replacement id; absent session loss, it leaves any held id unchanged. Session loss always clears
  the id, even if the lost run's output repeats it; a later fresh recovery sets a new one by the same
  rule. No id after a fresh run is not a lost session.
- **Loss and recovery** are those of § 6.4: one fresh recovery with the full prompt after a
  first-run loss, inside the two-run budget; a loss on the second run is reported and the id cleared,
  with no third run; the next call then starts fresh.
- **`meta.session`** (grouped calls only; ungrouped outcomes omit it):
  - `group` is the configured group id;
  - `lost` is true if any invoked resume of this logical call lost its session (§ 6.4), the second run
    included; once true it stays true for this outcome;
  - `resumed` is true if the **first run** resumed an id kept from a preceding logical call and `lost`
    is false. It is false for a group's first call, even when its retry resumes the session just
    created, and false after any loss. With no agent run both flags are false; `input-invalid`,
    `agent-unavailable` or a preparation failure does not itself discard a held id.
- A group's calls must all resolve to one agent; the check reports `session-agent-mixed` otherwise. A
  new client starts new sessions.
- **Override in a group.** An override naming another agent than the group's is `input-invalid`
  (§ 3.2): no agent runs and the held id is unchanged. An override naming another model of the
  group's agent runs that model: a resume passes it with `--model`, and the session continues.
  Established by `resume-other-model.json` in `test/fixtures/claude-code/` and `test/fixtures/codex/`:
  a grouped session started on one model and resumed on another keeps its session id, exit 0, and the
  answer continues the conversation. Codex then emits one more `item.completed` of type `error`
  ("This session was recorded with model … but is resuming with …"), a notice that is not a call
  failure (§ 7.3 error flag); Claude Code's `modelUsage` lists both models, the tokens are read from
  `usage` as § 7.3 says.

**Boundary cases** (each an acceptance test, through the transport seam, for both adapters, asserting
the prompt bytes, the number of runs, the outcome, `meta.session`, `meta.attempts`, `meta.tokens`, the
record line and the next call's session choice). `S` is an id held before the call; the final code is
the second run's; a failure uses the default error.

| First run | Second run | Attempts | `resumed`, `lost` |
|---|---|---|---|
| resume `S`, timeout with no final text | fresh `P`, returns `ok` and id `N` | 2 | false, true; next call resumes `N` |
| resume `S`, unknown-session failure | fresh `P`, times out or answers invalidly | 2 | false, true; no third run |
| new group, timeout with no id | fresh `P + R`, returns `call-error` and id `N` | 2 | false, false; next call resumes `N` |
| new group, timeout with id `N` in non-error output | resume `N` with `R`, returns `ok` | 2 | false, false |
| resume `S`, invalid answer keeping `S` | resume `S` with `R`, loses the session before answering | 2 | false, true; next call starts fresh |
| new group, invalid answer with id `N` | resume `N` with `R`, reports unknown session | 2 | false, true; next call starts fresh |
| resume `S`, timeout with final text and no loss signal | resume the held id with `R`, returns `ok` | 2 | true, false |

Also covered: recovery returning `call-error`, `agent-failed`, `response-invalid` and `timeout`; two
ordinary invalid answers; omitted replacement ids; loss clearing an id repeated in error output;
zero-run failures keeping a held id; a rejected transport counting as a run; record and token totals
for a successful and a failed recovery. Rows that need the retry are 0.3.0; rows of recovery alone are
0.2.0. The review checks `meta` and the record on every path with two runs.

## 10. The CLI (0.4.0)

A thin layer over § 3; output on standard output as canonical JSON (§ 6.1) followed by a newline;
messages for people on standard error.

**Exit codes, the same rule for every command:**

| Code | Meaning |
|---|---|
| 0 | the command did what was asked and its result is positive |
| 1 | the command ran and its result is negative: an outcome that is not `ok`, a configuration with an `error` issue reported by `check`, a listing that cannot be made or fails, a refused `--write` |
| 2 | a usage error: unknown command or option, missing argument, unreadable or unparsable `--input`, an unknown call id, an `<agent>` argument of `models refresh` that is not a configured agent, and, for `call` and `models refresh`, a configuration that does not load (it has an `error` issue, so `createClient` or the load throws `ConfigError`) |

`check` reports the defects of the configuration (a missing directory or `dfd-llm.yaml` included, as
`config-missing`) as issues with exit 1, since reporting them is what it is asked; it exits 2 only for
a usage error. `--help` as the only argument prints the usage on standard error and exits 0.

### 10.1 `dfd-llm call <config-dir> <call-id> --input <json-or-file> [--agent <id>] [--model <model>]`

`--input` is JSON if its first non-blank character is `{`, otherwise a path to a JSON file; its value
is `{ "state": …, "parameters": … }` (either key may be absent: `null`). Prints the outcome; exit 0
when `ok`, 1 for any other outcome code (`call-error` included), 2 for a usage error.

`--agent` and `--model` are the override of § 3.2: each one given becomes the key of the same name,
and the CLI passes the override to `client.call` without checking it itself. An agent or a model the
configuration does not allow is therefore the outcome `input-invalid` with its issues (§ 3.2), printed
like any outcome, exit 1. An option given twice, or with no value, is a usage error (exit 2).

### 10.2 `dfd-llm check <config-dir>`

Prints the issues array, warnings included; exit 0 when no issue is an `error` (warnings alone exit
0), 1 otherwise, 2 for a usage error.

### 10.3 `dfd-llm models refresh <config-dir> <agent> [--write]`

Asks the agent CLI for its models; prints `{ agent, models, source }` with `source` the command run,
executable and arguments joined by one space. The configuration directory is an argument because the
agent's executable and the file to write are in it.

1. The configuration is loaded and checked; an `error` issue exits 2 with the issues. An `<agent>`
   that is not a configured agent exits 2. The CLI does both **itself, before** it calls
   `refreshModels` (§ 3.6); it calls it only when both pass, so any rejection of `refreshModels`
   (a `ConfigError` from a refused `--write`, or a plain `Error`) exits 1 with its message or issues.
   The distinction is internal to the CLI: § 3.6 is unchanged.
2. The agent's executable is probed (§ 7.2). An executable that is not found, or whose `--version`
   does not exit 0, **exits 1** with the reason.
3. **Claude Code** declares no listing (§ 7.3): exit 1 with the reason
   `<agent> <version> has no command that lists its models` (`<agent>` the configured id, `<version>`
   the detected version, or the configured one when none is detected).
4. **Codex** lists with `<executable> debug models -c model_provider="openai"` (the two arguments
   `-c` and `model_provider="openai"`), run through the transport seam with the profile rules of
   § 7.1. `codex debug models` accepts neither `--ignore-user-config` nor `--ignore-rules` (exit 2,
   help recording `debug-models-help.json`), so it reads the user's `~/.codex/config.toml`, and a
   provider set there changes the catalog (`-c model_provider="nonexistent"` exits 1, "Model provider
   … not found"). Pinning the provider to `openai`, the one the calls use under
   `--ignore-user-config`, keeps the list to models the calls can run; the rest of the user's
   configuration is read but cannot run a model or a tool from this command. Not `--bundled`: that
   prints the catalog frozen in the binary, so it would refresh nothing. The listing needs the network
   and the Codex login; it runs no model and spends no token (established by the recording of
   `codex debug models`, exit 0, JSON `{ "models": [...] }`, each entry with a `slug` and a
   `visibility`). The command has a fixed timeout of **30 seconds** (a constant, independent of
   `defaults.timeout-ms`; measured: about 1 s on the first run, 0.1 s after, codex-cli 0.171.0); on
   timeout the process group is terminated as § 7.1 says.
5. **The parser** reads standard output as JSON, takes `models`, keeps only the entries whose
   `visibility` is exactly `"list"`, and returns their `slug`s without duplicates, sorted by code
   unit. Entries with another visibility (`"hide"`) are not selectable models and are **never** listed
   or written. Output that is not JSON, has no `models` array, has an entry with a selectable
   visibility whose `slug` is not a non-empty string, or keeps no entry, exits 1 with the reason; a
   non-zero exit or a timeout of the command exits 1 with the reason and the command's standard error.
6. **`--write`** replaces only that agent's `models` in `dfd-llm.yaml`, keeping comments, the sequence
   style (block, indentless block, flow), the indentation, the line ends and the rest of the file
   byte for byte. It first runs the check of § 5 on the changed configuration in memory (step 11
   included, through the transport) and **refuses only when an issue is an `error`** (for example a
   `default-model` no longer listed): exit 1, the issues printed, the file left unchanged. Warnings
   (for example `agent-version-differs` after a CLI update) do not refuse; they are printed on
   standard error and the file is written. A `models` node it cannot replace while keeping those
   properties (an alias, an anchor, a tag, a comment inside the replaced range) is refused with exit 1
   and the reason, never rewritten with a loss. Without `--write` nothing is written.

A refresh that only reorders the catalog leaves `dfd-llm.yaml` unchanged (the list is sorted).

### 10.4 `dfd-llm agents <config-dir>`

Prints `client.agents()` (§ 3.3): the array of `AgentInfo`, one entry per configured agent, in
configuration order. The configuration is loaded as for `call` (one that does not load exits 2). The
command runs no call and no listing process, only the version probes of § 7.2. It exits 0 whenever
the array is printed, also when no agent is available: the list is the answer, and `available: false`
is in it.

## 11. Tests

- `npm test` runs, with `node --test`, the unit tests and the tests on recorded responses, and the type
  checks of § 2.2 (`tsc --noEmit` with `checkJs` over `src/`, and the type test). It needs no agent
  installed, no network and no login, and spends no token. Recorded responses are files under
  `test/fixtures/` (§ 7.4).
- **Live tests** (directive `live-runs`) run with `npm run test:live` and only when `DFD_LLM_LIVE=1` is
  set; otherwise each is skipped with the reason printed. They are never part of `npm test`. The
  `test:live` script is in `package.json` from the first release that has a live test.
- Every public behaviour above has a test; every issue code of § 5 and every outcome code of § 3.4 has
  at least one.
- **Agent version**, on recorded responses: an agent whose detected version differs from its
  configured one is available and the call runs (`ok`); `checkConfig` reports `agent-version-differs`
  as a warning and `createClient` does not throw; from 0.2.0 the record holds both versions. An agent
  whose `--version` exits non-zero or times out gives `agent-unavailable` with `meta.reason:
  no-version`; a missing executable gives `not-found`.
- **Override:** a valid override runs the named agent and model (the invocation asserted); each
  invalid form gives `input-invalid` with the issues of § 3.2 and no transport call. A call that names
  a model but no agent (in its file or in the override), with the first configured agent unavailable,
  gives `agent-unavailable` and no transport call; the same call naming no model runs on the first
  available agent.
- **`client.agents()`:** order, fields, no second probe, no listing process, Codex before 0.3.0.
- **Silence:** § 2.1. **Exports:** the set of named exports equals § 3 exactly.
- **CLI:** each command's exit codes of § 10, including `models refresh` with a missing executable
  (exit 1), a `--write` with only a warning (written), with an error (refused, file unchanged), and a
  recording holding `"hide"` entries (never written).

## 12. Acceptance per release

- **0.1.0:** § 2–§ 7 with Claude Code: the package and its types (§ 2.2), the API of § 3 without
  `refreshModels` (override and `client.agents()` included), the configuration, the form check, the
  prompt and the two-stage answer check, the availability rule and the `agent-version-differs`
  warning; no record, no sessions, no retry, no CLI; `npm test` passes, type checks included; the
  library prints nothing. A README shows a configuration directory, one call, the override and
  `client.agents()`, and says that the configured version is the verified one, not a condition of
  availability.
- **0.2.0:** § 8 and § 9 with their tests, the record's `agentVersion` included, session-loss recovery
  inside the two-run budget and its boundary cases without retry; the README documents the record and
  sessions.
- **0.3.0:** Codex (§ 7.3) with its verified profile and unknown-session recognition, and the
  response retry (§ 6.4) with every boundary case of § 9; one fixture call passes through both
  agents; the README documents choosing Codex and its login.
- **0.4.0:** § 10, each command with its exit codes tested (`call` with and without `--agent` and
  `--model`, `agents` with no agent available included); the README documents the CLI, says that
  Codex lists its models through `codex debug models` and that Claude Code cannot.
- **1.0.0:** published on npm right after 0.4.0 (`private` removed), with the public API of § 3, § 4,
  § 8 and § 10 unchanged except by accepted ADRs, under the Elastic License 2.0 (`LICENSE`,
  `"license": "Elastic-2.0"`); the README calls the library source-available, never open source.

## 13. Open points

1. **Codex unknown-session signal.** Settled on 2026-12-02 by the approver from the recording: exit
   1, no event, and the standard error text of § 7.3.
2. **Claude Code unknown session.** Settled on 2026-12-02 by live recordings on Claude Code
   2.1.334: exit 1, empty standard output, and the standard error text of § 7.3.
3. **Override inside a session group.** Settled on 2026-12-02 by the approver: another agent is
   `input-invalid` with `session-agent-mixed` at `/agent` (§ 3.2); another model of the group's agent
   resumes the session with that model (§ 9, verified on both CLIs).
4. **`options.model` without `options.agent` at runtime.** Settled on 2026-12-02 by the approver:
   a named model fixes the agent to the first configured one, with no fallback; the same for
   `override.model` without `override.agent` (§ 7.2).
5. **CLI and the new API.** Settled on 2026-12-02 by the approver: `call` takes `--agent` and
   `--model` (§ 10.1) and `dfd-llm agents` prints `client.agents()` (§ 10.4), both in 0.4.0.
6. **Model-listing timeout.** Settled on 2026-12-02 by the approver: a constant of 30 seconds (§ 10.3 step 4).
7. **`codex debug models` and the profile.** Settled on 2026-12-02 by the approver: the command
   accepts no configuration-isolation flag, so the provider is pinned with `-c model_provider="openai"`
   (§ 10.3 step 4).
8. **Strictness for call schemas.** Settled on 2026-12-02 by the approver: `strictSchema` on,
   `strictTypes`, `strictTuples`, `strictRequired` off, union types allowed, no logger (§ 5.1 step 5).
9. **Declarations in git.** Settled on 2026-12-02 by the approver: generated into `types/` by
   `npm run build:types`, run by `prepack` and by `npm test`, never committed (§ 2.2).
10. **`refreshModels` failure codes.** Settled on 2026-12-02 by the approver: the CLI checks the
    configuration and the agent before calling `refreshModels`, so every rejection after that exits 1
    (§ 10.3 step 1); no error property is added.
11. **Pinned versions of the dependencies.** Settled on 2026-12-02 by the approver: `yaml` 2.9.1,
    `ajv` 8.20.0, `typescript` 7.0.2 (§ 2).
