import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildPrompt } from '../src/prompt.js';

// Specification § 6.1: the prompt's text has `\n` line ends only.
const call = {
  prompt: 'text',
  input: { state: true },
  result: { schema: true },
  error: { schema: true },
};
const input = { state: null, parameters: null };

/**
 * The first section of the prompt of `call` with another `prompt`.
 *
 * @param {string} prompt The call's text.
 * @returns {string} What the prompt holds before `## Input`.
 */
function proseOf(prompt) {
  return buildPrompt({ ...call, prompt }, input).split('\n\n## Input\n')[0];
}

const cases = [
  ['a lone CR', 'first\rsecond', 'first\nsecond'],
  ['CRLF, CR and LF mixed', 'a\r\nb\rc\nd', 'a\nb\nc\nd'],
  ['two CRs in a row', 'a\r\rb', 'a\n\nb'],
  ['a CR before a CRLF', 'a\r\r\nb', 'a\n\nb'],
  ['an LF before a CR', 'a\n\rb', 'a\n\nb'],
  ['a leading CR', '\ra', '\na'],
  ['trailing CRs and spaces', 'a \r \r\n\r', 'a'],
];

for (const [name, prompt, expected] of cases) {
  test(`buildPrompt writes LF line ends for ${name} in call.prompt`, () => {
    assert.equal(proseOf(prompt), expected);
  });
}

test('buildPrompt puts no CR byte in the prompt, wherever the call and the input hold one', () => {
  const text = 'x\ry\r\nz';
  const schema = { description: text, properties: { [text]: true } };
  const prompt = buildPrompt(
    {
      prompt: text,
      examples: [{ input: { [text]: text }, output: [text] }],
      input: { state: true },
      result: { schema, state: schema },
      error: { schema },
    },
    { state: { [text]: text }, parameters: text },
  );

  assert.equal(prompt.includes('\r'), false);
  assert.ok(prompt.includes(JSON.stringify(text)));
});
