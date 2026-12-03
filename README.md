# dfd-llm

A library that owns every dialogue between an application and an LLM agent, built for
**Directive First Development (DFD)**: each entry point of an application starts as an LLM call
with a preset prompt, and the record of every execution tells which entry points deserve ordinary
code, most used first.

> **Status:** bootstrap. There is no code yet: the project is setting up its governance, then its
> specification. Nothing here is ready to use.

## What it will do

- The application calls **one method with a call id** and gets back a result it can trust, or an
  error of a form it declared.
- **What a call does lives in one YAML file:** prompt, input, options, expected result, error form.
- The agents are the **installed CLIs** (Claude Code, Codex), run headless: no access key in the
  application.
- The answer is **validated** against the call's schema before the application sees it.
- Every execution is **recorded locally**, so the most used calls can be replaced by code first.

## Documents

- [Vision](docs/bootstrap/vision.md): the problem and the idea.
- [Use cases](docs/bootstrap/use-cases.md) and [stories](docs/bootstrap/stories.md): what the library must allow.
- [Requirements](docs/bootstrap/requirements.md): the input of the specification.
- [Bootstrap](docs/bootstrap/bootstrap.md): how the project is governed and built.

## How it is built

The project is governed with [WingFoil](https://github.com/wingfoil/wingfoil): its decisions,
tasks and plans are recorded in the repository, and AI agents write, test and review the code
under rules the approver sets and approves.

## Licence

Source-available under the [Elastic License 2.0](LICENSE) (`Elastic-2.0`): free for any use,
internal and commercial, including inside applications you sell; not for offering the library to
third parties as a hosted or managed service.
