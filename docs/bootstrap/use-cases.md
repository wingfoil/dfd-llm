# dfd-llm — use cases

**Version:** 1.0 · **Date:** 2026-12-02 · **Source:** `docs/bootstrap/vision.md`; `docs/bootstrap/bootstrap.md` § 3

The actors: the **application** (code that uses the library), the **developer** (who writes the
application and its call files), the **operator** (who runs the CLI), the **agent** (Claude Code or
Codex, run by the library). Each use case names the release scope that delivers it
(`docs/bootstrap/bootstrap.md` § 5).

## UC-1 · Run a call (0.1.0)

**Actor:** application. **Goal:** a structured result for one entry point.

1. The application creates a client on a configuration directory.
2. It calls the library with a call id, the state and the parameters.
3. The library checks the input against the call's schemas; an invalid input runs no agent and
   returns `input-invalid`.
4. It builds the prompt deterministically (the call's prompt, the input, the examples, the output
   instruction) and runs the chosen agent headless, with no tool permissions.
5. It checks the response against the result form or the error form.
6. It returns an outcome: `ok` with the result and the new state, or not `ok` with the error and an
   outcome code.

**Exceptions:** an unknown call id or a configuration that does not load throws; every other
failure (agent not installed, timeout, invalid response, agent error) is an outcome with the call's
default error.

## UC-2 · Check a configuration (0.1.0, CLI 0.4.0)

**Actor:** developer. **Goal:** know that the configuration is valid before running it.

1. The developer runs the check on a configuration directory (from code or the CLI).
2. The library checks every file against its meta-schema, each call file's name against its id,
   that every schema compiles, the default error against the error form, the examples, and that
   each call's agent and model are configured.
3. It returns one issue per defect, with file, path and message; none when valid.

## UC-3 · Choose the agent and the model (0.1.0, second agent 0.3.0, CLI 0.4.0)

**Actor:** developer, then application. **Goal:** decide which agent and model a call runs on.

1. The configuration orders the agents; the first installed is the default.
2. A call file may name its agent, its model (one of that agent's configured models) and its
   timeout.
3. The application may name, for one call, another configured agent and one of its configured
   models; the choice applies to that call only and changes no file.
4. The library runs the agent with that model; an agent that is not installed is an outcome, not an
   exception; an agent or a model the configuration does not have is refused as the specification
   says.

## UC-4 · Know the agents and their models (0.1.0, CLI 0.4.0)

**Actor:** application. **Goal:** offer the user only the agents that work and their models (the
drop-downs of `dfd-calculator`).

1. The application asks the client for its agents.
2. For each configured agent the library gives its id, whether it is installed, the version it
   detected, its configured models and its default model.
3. No call is run and no model list is requested from the agent: the models are the
   configuration's (refreshed with UC-9).

## UC-5 · Record every execution (0.2.0)

**Actor:** application, then developer. **Goal:** the data to decide what becomes code.

1. After every call, valid or not, the library appends one line to the local record: call id,
   configuration version, input, agent, model, response, validity, duration, tokens.
2. No key, password or environment variable is ever written.
3. If the line cannot be written, the outcome says so; the call's result is not affected.

## UC-6 · Keep a session across calls (0.2.0)

**Actor:** application. **Goal:** related calls share the agent's context.

1. The configuration groups call ids into a persistent session.
2. The first call of the group starts the agent's session; the next ones resume it, in the order
   the application issued them.
3. A session that cannot be resumed is reported in the outcome and a new one is started, within the
   call's budget of two agent runs.

## UC-7 · Retry an invalid response or a timeout (0.3.0)

**Actor:** application. **Goal:** a valid result despite one bad answer.

1. A response that does not match the form, or a timeout, triggers one more run with the retry
   message.
2. A call never runs the agent more than twice, whether the second run is a retry or the recovery
   of a lost session.
3. A second failure returns the default error; the execution is recorded invalid, with both
   attempts.

## UC-8 · Run a call from the command line (0.4.0)

**Actor:** operator. **Goal:** use a call without writing code.

1. The operator runs `call <config-dir> <call-id> --input <json or file>`, optionally with
   `--agent` and `--model` to choose the agent and the model of that call (UC-3).
2. The CLI prints the outcome as JSON, with an exit code a script can rely on, the same scheme as
   `check`.
3. The operator runs `agents <config-dir>` to see the configured agents, whether each is installed,
   its detected version and its models (UC-4).

## UC-9 · Refresh an agent's models (0.4.0)

**Actor:** operator. **Goal:** the configured model list matches the agent's.

1. The operator runs `models refresh <agent>`; the CLI prints the agent's selectable models and
   their source.
2. With `--write` it rewrites only that agent's models in the configuration, and refuses a list
   the form check would reject.
3. An agent that cannot list its models, or is not installed, exits with the reason.

## UC-10 · Use the library from TypeScript (0.1.0, published 1.0.0)

**Actor:** developer of a TypeScript application. **Goal:** typed calls without writing
declarations.

1. The developer installs the package; its declarations come with it.
2. The client, the outcome, the issues and the agents' list have their types; the result and the
   state stay `unknown` until the application narrows them.
