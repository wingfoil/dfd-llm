/**
 * The check of an agent's answer, in two stages: first the fixed envelope, which holds no user
 * schema, then each component of the branch `ok` selects against the call's own schema for it.
 * Nothing is cached between checks. Internal: the main export does not re-export it.
 *
 * @module dfd-llm/answer
 */

import { sortIssues } from './json.js';
import { compileCallSchema, createStrictValidator, errorsToIssues } from './schema.js';

/** @typedef {import('./index.js').Issue} Issue */
/** @typedef {import('ajv/dist/2020.js').AnySchema} AnySchema */

/**
 * What the check reads of a call, as its file is read.
 *
 * @typedef {object} AnswerSchemas
 * @property {{ state: AnySchema }} input Its `state` is the state's schema when `result` has none.
 * @property {{ schema: AnySchema, state?: AnySchema }} result The schemas of a success answer.
 * @property {{ schema: AnySchema }} error The schema of an error answer.
 */

/**
 * A success answer that passes the check.
 *
 * @typedef {object} SuccessAnswer
 * @property {'ok'} code The outcome's code.
 * @property {unknown} result The answer's `result`.
 * @property {unknown} state The answer's `state`.
 */

/**
 * The agent's error answer that passes the check.
 *
 * @typedef {object} ErrorAnswer
 * @property {'call-error'} code The outcome's code.
 * @property {unknown} error The answer's `error`.
 */

/**
 * An answer that fails the check.
 *
 * @typedef {object} InvalidAnswer
 * @property {'response-invalid'} code The outcome's code.
 * @property {Issue[]} issues Why it fails, sorted.
 */

/**
 * What an answer is.
 *
 * @typedef {SuccessAnswer | ErrorAnswer | InvalidAnswer} Answer
 */

/** The schema every answer matches, whatever its call; the prompt prints it too. */
export const envelopeSchema = {
  oneOf: [
    {
      type: 'object',
      additionalProperties: false,
      required: ['ok', 'result', 'state'],
      properties: { ok: { const: true }, result: true, state: true },
    },
    {
      type: 'object',
      additionalProperties: false,
      required: ['ok', 'error'],
      properties: { ok: { const: false }, error: true },
    },
  ],
};

/**
 * Selects the schema of a success answer's `state`: `result.state`, or `input.state` when `result`
 * has none. The prompt prints the one the answer is checked against.
 *
 * @template S
 * @param {{ input: { state: S }, result: { state?: S } }} call The call's schemas.
 * @returns {S} The state's schema.
 */
export function stateSchemaOf(call) {
  return call.result.state === undefined ? call.input.state : call.result.state;
}

/** A line ending of a fenced text: LF, CRLF or CR, which may be mixed in one text. */
const lineEnding = /\r\n|\r|\n/;

/** A line that opens a code fence, with its optional language tag. */
const openingFence = /^```[^\s`]*$/;

/**
 * Checks an agent's final text: trimmed, taken out of its code fence if it is in one, parsed as JSON
 * and then checked as `checkAnswerValue` does. Throws when a schema it needs does not compile.
 *
 * @param {string} text The agent's final text.
 * @param {AnswerSchemas} call The call's schemas.
 * @returns {Answer} The answer; a text that is not JSON is `response-invalid` with one
 *   `json-invalid` issue.
 */
export function checkAnswer(text, call) {
  let value;
  try {
    value = JSON.parse(withoutFence(text.trim()));
  } catch {
    // The parser's own message depends on the Node.js version.
    return invalid([
      {
        file: '',
        path: '',
        code: 'json-invalid',
        severity: 'error',
        message: 'expected the answer to be one JSON value',
      },
    ]);
  }
  return checkAnswerValue(value, call);
}

/**
 * Checks an answer already parsed: the envelope first and, only when it matches, each component of
 * its branch against that component's schema. Throws when a schema it needs does not compile.
 *
 * @param {unknown} value A JSON value.
 * @param {AnswerSchemas} call The call's schemas.
 * @returns {Answer} The answer, holding the value's own members, not copies; `response-invalid` has
 *   the envelope's issues, or those of every failing component.
 */
export function checkAnswerValue(value, call) {
  const matchesEnvelope = createStrictValidator().compile(envelopeSchema);
  if (!matchesEnvelope(value)) {
    return invalid(errorsToIssues(matchesEnvelope.errors, { file: '', pointer: '' }));
  }
  const envelope =
    /** @type {{ ok: true, result: unknown, state: unknown } | { ok: false, error: unknown }} */ (
      value
    );

  if (envelope.ok) {
    const { result, state } = envelope;
    const issues = [
      ...componentIssues(result, call.result.schema, '/result'),
      ...componentIssues(state, stateSchemaOf(call), '/state'),
    ];
    return issues.length > 0 ? invalid(issues) : { code: 'ok', result, state };
  }

  const { error } = envelope;
  const issues = componentIssues(error, call.error.schema, '/error');
  return issues.length > 0 ? invalid(issues) : { code: 'call-error', error };
}

/**
 * Removes the code fence around a text, when both of its fence lines are there.
 *
 * @param {string} text A trimmed text.
 * @returns {string} The lines between the fences, joined with LF; the text itself when it is not
 *   fenced.
 */
function withoutFence(text) {
  const lines = text.split(lineEnding);
  const fenced =
    lines.length > 1 &&
    openingFence.test(lines[0].trimEnd()) &&
    lines[lines.length - 1] === '```';
  return fenced ? lines.slice(1, -1).join('\n') : text;
}

/**
 * Validates one member of an answer against its schema, compiled as a root of its own.
 *
 * @param {unknown} member The member.
 * @param {AnySchema} schema Its schema.
 * @param {string} pointer The member's JSON Pointer in the answer.
 * @returns {Issue[]} Its issues; `[]` when it matches.
 */
function componentIssues(member, schema, pointer) {
  const validate = compileCallSchema(schema);
  return validate(member) ? [] : errorsToIssues(validate.errors, { file: '', pointer });
}

/**
 * Builds the answer that fails the check.
 *
 * @param {Issue[]} issues Its issues, in any order.
 * @returns {InvalidAnswer} The `response-invalid` answer, its issues sorted.
 */
function invalid(issues) {
  return { code: 'response-invalid', issues: sortIssues(issues) };
}
