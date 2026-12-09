/**
 * The Claude Code adapter: the only code that knows Claude Code's flags and output. It builds the
 * arguments of a new run, not persisted, and parses the result. Claude Code 2.1.334; the grouped
 * run, the resume and the unknown-session recognition are not built here.
 *
 * @module dfd-llm/agents/claude-code
 */

/**
 * What a run of Claude Code gave, as the library reads it.
 *
 * @typedef {object} ParsedOutput
 * @property {string | null} finalText The `result` text; `null` when absent or empty.
 * @property {string | null} sessionId The `session_id`; `null` when absent.
 * @property {boolean} error `true` when `is_error` is `true` or the output is not a JSON object.
 * @property {{ input: number, output: number } | null} tokens The tokens used; `null` without `usage`.
 */

/**
 * Builds the arguments of a new run, not persisted (spec § 7.3).
 *
 * @param {string} model The model name given to `--model`.
 * @returns {string[]} A new array; each element is one argument.
 */
export function buildArgs(model) {
  return [
    // Print mode: one prompt in, one result out, no interactive session (§ 7.1, non-interactive).
    '-p',
    // A single JSON object on the standard output the parser can read (§ 7.1, parseable output).
    '--output-format', 'json',
    // The model the call's configuration names.
    '--model', model,
    // An empty tool list: the agent answers with no tool, so no permission is ever asked (§ 7.1).
    '--tools', '',
    // No user, project or local settings are read, so none changes the run (§ 7.1, isolation).
    '--setting-sources', '',
    // Only the MCP servers given on the command line; none is given (§ 7.1, no external tools).
    '--strict-mcp-config',
    // Nothing is written to the session store: the run leaves no session behind (§ 7.1).
    '--no-session-persistence',
    // The auto memory is switched off, so no earlier run leaks into this one (§ 7.1, isolation).
    '--settings', '{"autoMemoryEnabled":false}',
  ];
}

/**
 * Counts a token member: a finite number as it is, anything else (a missing member) as 0.
 *
 * @param {unknown} value A member of `usage`.
 * @returns {number} The count.
 */
function count(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

/**
 * Parses the standard output of a run. Never throws for a string.
 *
 * @param {string} stdout The standard output of Claude Code.
 * @returns {ParsedOutput} The reading; an error with no text when the output is not a JSON object.
 */
export function parseOutput(stdout) {
  /** @type {unknown} */
  let parsed;
  try {
    parsed = JSON.parse(stdout);
  } catch {
    parsed = null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { finalText: null, sessionId: null, error: true, tokens: null };
  }
  const out = /** @type {Record<string, any>} */ (parsed);
  const usage = out.usage;
  const hasUsage = typeof usage === 'object' && usage !== null && !Array.isArray(usage);
  return {
    finalText: typeof out.result === 'string' && out.result !== '' ? out.result : null,
    sessionId: typeof out.session_id === 'string' ? out.session_id : null,
    error: out.is_error === true,
    tokens: hasUsage
      ? {
          input:
            count(usage.input_tokens) +
            count(usage.cache_creation_input_tokens) +
            count(usage.cache_read_input_tokens),
          output: count(usage.output_tokens),
        }
      : null,
  };
}
