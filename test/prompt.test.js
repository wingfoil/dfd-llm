import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildPrompt } from '../src/prompt.js';

const call = {
  format: 1,
  id: 'add',
  prompt: 'Calculez le total en euros (€).\nAjoutez parameters.value à state.total.',
  input: {
    state: { type: 'object' },
    parameters: { type: 'object', required: ['value'], properties: { value: { type: 'number' } } },
  },
  result: {
    schema: { type: 'number' },
    state: { type: 'object', required: ['total'], properties: { total: { type: 'number' } } },
  },
  error: {
    schema: { type: 'object', required: ['message'], properties: { message: { type: 'string' } } },
    default: { message: 'Addition indisponible' },
  },
};

const examples = [
  {
    input: { state: { total: 4 }, parameters: { value: 2 } },
    output: { state: { total: 6 }, result: 6, ok: true },
  },
  {
    input: { state: { total: 0 }, parameters: { value: 1 } },
    output: { ok: false, error: { message: 'Échec' } },
  },
];

const runInput = {
  state: { total: 3, details: { zone: '東京', label: 'café\rchaud' } },
  parameters: { value: 4 },
};

// Expected text from specification §§ 6.1 and 6.3.
const expectedIntroduction = `Calculez le total en euros (€).
Ajoutez parameters.value à state.total.`;

const expectedExamples = `## Examples
### Example 1
Input:
{
  "parameters": {
    "value": 2
  },
  "state": {
    "total": 4
  }
}
Output:
{
  "ok": true,
  "result": 6,
  "state": {
    "total": 6
  }
}
### Example 2
Input:
{
  "parameters": {
    "value": 1
  },
  "state": {
    "total": 0
  }
}
Output:
{
  "error": {
    "message": "Échec"
  },
  "ok": false
}`;

const expectedInput = `## Input
{
  "parameters": {
    "value": 4
  },
  "state": {
    "details": {
      "label": "café\\rchaud",
      "zone": "東京"
    },
    "total": 3
  }
}`;

const expectedOutput = `## Output
Answer with one JSON object and nothing else: no prose, no code fence.
It must match this JSON Schema:
{
  "oneOf": [
    {
      "additionalProperties": false,
      "properties": {
        "ok": {
          "const": true
        },
        "result": true,
        "state": true
      },
      "required": [
        "ok",
        "result",
        "state"
      ],
      "type": "object"
    },
    {
      "additionalProperties": false,
      "properties": {
        "error": true,
        "ok": {
          "const": false
        }
      },
      "required": [
        "ok",
        "error"
      ],
      "type": "object"
    }
  ]
}

The member "result" must match this JSON Schema:
{
  "type": "number"
}

The member "state" must match this JSON Schema:
{
  "properties": {
    "total": {
      "type": "number"
    }
  },
  "required": [
    "total"
  ],
  "type": "object"
}

The member "error" must match this JSON Schema:
{
  "properties": {
    "message": {
      "type": "string"
    }
  },
  "required": [
    "message"
  ],
  "type": "object"
}`;

const expectedWithoutExamples = `${expectedIntroduction}\n\n${expectedInput}\n\n${expectedOutput}`;
const expectedWithExamples = `${expectedIntroduction}\n\n${expectedExamples}\n\n${expectedInput}\n\n${expectedOutput}`;

test('buildPrompt matches the full prompt for a call without examples', () => {
  assert.equal(buildPrompt(call, runInput), expectedWithoutExamples);
});

test('buildPrompt matches the full prompt with two examples in file order', () => {
  assert.equal(buildPrompt({ ...call, examples }, runInput), expectedWithExamples);
});

test('buildPrompt omits the examples section for an empty list', () => {
  assert.equal(buildPrompt({ ...call, examples: [] }, runInput), expectedWithoutExamples);
});

test('buildPrompt trims trailing whitespace and preserves leading whitespace in call.prompt', () => {
  const prompt = `  ${call.prompt} \t\n \n`;
  assert.equal(buildPrompt({ ...call, prompt }, runInput), `  ${expectedWithoutExamples}`);
});

test('buildPrompt converts CRLF in call.prompt to LF and escapes CR in JSON', () => {
  const prompt = `${call.prompt.replaceAll('\n', '\r\n')}\r\n`;
  assert.equal(buildPrompt({ ...call, prompt }, runInput), expectedWithoutExamples);
});

test('buildPrompt preserves non-ASCII text and ignores input key order at every depth', () => {
  const reorderedInput = {
    parameters: { value: 4 },
    state: { details: { label: 'café\rchaud', zone: '東京' }, total: 3 },
  };

  assert.equal(buildPrompt(call, runInput), expectedWithoutExamples);
  assert.equal(buildPrompt(call, reorderedInput), expectedWithoutExamples);
});

test('buildPrompt prints input.state as the output state schema when result.state is absent', () => {
  const prompt = buildPrompt({ ...call, result: { schema: call.result.schema } }, runInput);

  assert.equal(prompt.split('\n\n').at(-2), `The member "state" must match this JSON Schema:
{
  "type": "object"
}`);
});

test('buildPrompt prints an explicit false result.state schema', () => {
  const prompt = buildPrompt({ ...call, result: { ...call.result, state: false } }, runInput);

  assert.equal(prompt.split('\n\n').at(-2), 'The member "state" must match this JSON Schema:\nfalse');
});

test('buildPrompt produces the same text on repeated calls and leaves both arguments intact', () => {
  const fixtureCall = structuredClone({ ...call, examples });
  const fixtureInput = structuredClone(runInput);

  assert.equal(buildPrompt(fixtureCall, fixtureInput), expectedWithExamples);
  assert.equal(buildPrompt(fixtureCall, fixtureInput), expectedWithExamples);
  assert.deepEqual(fixtureCall, { ...call, examples });
  assert.deepEqual(fixtureInput, runInput);
});
