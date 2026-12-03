# dfd-llm — user stories

**Version:** 1.0 · **Date:** 2026-12-02 · **Source:** `docs/bootstrap/use-cases.md`; `docs/bootstrap/vision.md`

The stories the plan delivers, grouped by release scope. The tasks are written from them in each
release's `scope` step; a task cites its story (`US-<scope>-<n>`). Acceptance is in the
specification and in each task.

## 0.1.0 — a call with one agent

- **US-1-01** As a developer, I describe an entry point in one YAML file (prompt, input, result,
  error, examples), so that its behaviour lives outside my code. (UC-1)
- **US-1-02** As an application, I run a call id with a state and parameters and get an outcome,
  never a raw text. (UC-1)
- **US-1-03** As an application, I get the call's default error when the agent fails, times out or
  answers the wrong form, so I handle one error shape. (UC-1)
- **US-1-04** As a developer, I check a configuration and get every defect with its file and path.
  (UC-2)
- **US-1-05** As a developer, I know the prompt is the same byte for byte for the same call and
  input, so tests on recorded responses are reliable. (UC-1)
- **US-1-06** As a developer, I run Claude Code with no tool permissions and no access key in my
  application. (UC-1, UC-3)
- **US-1-07** As an application, I choose the agent and the model of one call among the configured
  ones, without changing the configuration. (UC-3)
- **US-1-08** As an application, I list the configured agents, whether each is installed, its
  detected version, its models and its default model. (UC-4)
- **US-1-09** As a TypeScript developer, I get the library's types from the package. (UC-10)
- **US-1-10** As a developer, creating a client prints nothing on stdout or stderr. (UC-1)

## 0.2.0 — the execution record and sessions

- **US-2-01** As a developer, I find every execution in a local record, valid or not, with
  duration and tokens. (UC-5)
- **US-2-02** As an approver, I am sure the record never holds a key, a password or an environment
  variable. (UC-5)
- **US-2-03** As an application, I learn from the outcome when a record could not be written.
  (UC-5)
- **US-2-04** As an application, related calls share one agent session, resumed in the order I
  issued them. (UC-6)

## 0.3.0 — the second agent and the retry

- **US-3-01** As a developer, I run the same configuration on Codex by changing the configuration
  only, or by choosing Codex for one call. (UC-3)
- **US-3-02** As an application, one invalid answer or one timeout is retried once with the retry
  message before I get the default error. (UC-7)
- **US-3-03** As a developer, a model a call names must be one of its agent's configured models.
  (UC-3)
- **US-3-04** As an application, a call never runs the agent more than twice, whether for a retry
  or for a lost session, and the record shows each run. (UC-6, UC-7)

## 0.4.0 — the CLI

- **US-4-01** As an operator, I run a call from the command line and read its outcome as JSON, with
  an exit code I can script on. (UC-8)
- **US-4-02** As an operator, I check a configuration from the command line, with the same exit
  code scheme as `call`. (UC-2)
- **US-4-03** As an operator, I refresh an agent's models and write them into the configuration
  only when the result passes the check; hidden models are never written. (UC-9)
- **US-4-04** As an operator, I choose the agent and the model of one call from the command line,
  with the same rules as the library's override. (UC-3, UC-8)
- **US-4-05** As an operator, I list the configured agents, whether each is installed, its detected
  version and its models from the command line. (UC-4, UC-8)

## 1.0.0 — the publication

- **US-10-01** As the developer of `dfd-calculator`, I depend on a published `1.0.0` whose public
  API, types included, is the specification's. (vision, "what success looks like")
