---
id: git-conventions
name: git-conventions
type: directive
kind: custom
format: 1
title: "Git conventions"
---

# Git conventions

Precedence: governance

**Version:** 1.0 · **Date:** 2026-12-03 · **Source:** docs/bootstrap/bootstrap.md § 4, § 5, § 7

- **Identity.** An agent the runner launches commits under the identity of its entry in `dna.yaml`
  `team.agents`: `Claude Opus <noreply@anthropic.com>`, `Claude Sonnet <noreply@anthropic.com>` or
  `Codex <noreply@openai.com>`, set by the runner as the `GIT_AUTHOR_*` and `GIT_COMMITTER_*`
  variables of the agent's process. Never write an identity in the repository's or the global git
  configuration, never unset or override these variables. Before the first commit of a run, check
  `git var GIT_AUTHOR_IDENT`: an identity that is not the entry's stops the run, and the agent says
  so.
- **The approver's own sessions.** A commit made in a session the approver drives (an assistant
  working with the approver, not launched by the runner) carries the approver's identity, with the
  assistant in a `Co-Authored-By` trailer, so the approver's interventions are told apart from the
  agents' work in the measures (docs/bootstrap/bootstrap.md § 8).
- The identity prevents mistakes, not a deliberate approval: an agent never approves, whatever
  identity it holds (`approval_authority: false`).
- **Small commits**, one change each, in English, Conventional Commits:
  `<type>(<scope>): <summary>` in the imperative (`feat`, `fix`, `test`, `refactor`, `docs`,
  `chore`, `ci`). The body says why and cites elements as `trunk:<id>` (directive
  `agent-branches`). Memory transitions are committed by the WingFoil CLI with its own subjects
  (directive `cli-only-writes`).
- **Trailers.** A commit an agent authors ends with `Co-Authored-By: <name> <<email>>` of its entry
  and `AI-Model: <model id>` of the adapter that launched it; the bound check `commit-trailers`
  refuses a red, green or refactor commit without them.
- **Branches** follow directive `agent-branches`.
- **Never** rewrite a pushed history, force-push, skip hooks, or push: the runner pushes. Never
  commit a secret, a key, a token or an environment dump (directive `security-secrets`).
- **Tags** are the releases' (directive `release-conventions`), made only by `release-publishing`.
