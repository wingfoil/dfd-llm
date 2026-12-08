/**
 * The prompt of a call: a pure function of the call file and the input, the same byte for byte.
 * Internal: the main export does not re-export it.
 *
 * @module dfd-llm/prompt
 */

import { envelopeSchema, stateSchemaOf } from './answer.js';
import { canonicalJson } from './json.js';

/**
 * One example of a call.
 *
 * @typedef {object} Example
 * @property {unknown} input The example's input, a JSON value.
 * @property {unknown} output The answer it expects, a JSON value.
 */

/**
 * What the prompt reads of a call, as its file is read.
 *
 * @typedef {object} PromptCall
 * @property {string} prompt The call's own text.
 * @property {Example[]} [examples] Its examples, in file order.
 * @property {{ state: unknown }} input Its `state` is the state's schema when `result` has none.
 * @property {{ schema: unknown, state?: unknown }} result The schemas of a success answer.
 * @property {{ schema: unknown }} error The schema of an error answer.
 */

/**
 * The input of one run, already checked.
 *
 * @typedef {object} PromptInput
 * @property {unknown} state The state, a JSON value.
 * @property {unknown} parameters The parameters, a JSON value.
 */

// The four constant texts below are part of the contract: specification § 6.1.
const answerInstruction = `Answer with one JSON object and nothing else: no prose, no code fence.
It must match this JSON Schema:`;
const resultLead = 'The member "result" must match this JSON Schema:';
const stateLead = 'The member "state" must match this JSON Schema:';
const errorLead = 'The member "error" must match this JSON Schema:';

/** What separates two sections, and two parts of the Output section. */
const emptyLine = '\n\n';

/**
 * Builds the prompt of one run of a call.
 *
 * @param {PromptCall} call The call.
 * @param {PromptInput} input The run's input.
 * @returns {string} The prompt, its sections separated by one empty line, with no trailing newline.
 */
export function buildPrompt(call, input) {
  const { parameters, state } = input;
  return [
    // The one raw text of the prompt: canonical JSON escapes a CR in everything else.
    call.prompt.replace(/\r\n?/g, '\n').trimEnd(),
    ...examplesSection(call.examples),
    `## Input\n${canonicalJson({ parameters, state })}`,
    outputSection(call),
  ].join(emptyLine);
}

/**
 * Writes the examples section.
 *
 * @param {Example[]} [examples] The call's examples.
 * @returns {string[]} The section alone; `[]` when the call has no example.
 */
function examplesSection(examples = []) {
  if (examples.length === 0) return [];
  const blocks = examples.map(({ input, output }, index) =>
    [
      `### Example ${index + 1}`,
      'Input:',
      canonicalJson(input),
      'Output:',
      canonicalJson(output),
    ].join('\n'),
  );
  return [['## Examples', ...blocks].join('\n')];
}

/**
 * Writes the Output section: the envelope's schema, then the schema of each of its members.
 *
 * @param {PromptCall} call The call.
 * @returns {string} The section's text.
 */
function outputSection(call) {
  return [
    schemaPart(`## Output\n${answerInstruction}`, envelopeSchema),
    schemaPart(resultLead, call.result.schema),
    schemaPart(stateLead, stateSchemaOf(call)),
    schemaPart(errorLead, call.error.schema),
  ].join(emptyLine);
}

/**
 * Writes one part of the Output section.
 *
 * @param {string} lead The text before the schema.
 * @param {unknown} schema The schema.
 * @returns {string} The lead and the schema's canonical JSON, on the next line.
 */
function schemaPart(lead, schema) {
  return `${lead}\n${canonicalJson(schema)}`;
}
