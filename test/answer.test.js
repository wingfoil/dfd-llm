import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkAnswer, checkAnswerValue } from '../src/answer.js';

const totalSchema = {
  type: 'object',
  required: ['total'],
  properties: { total: { type: 'number' } },
};
const call = {
  input: { state: totalSchema },
  result: { schema: totalSchema, state: totalSchema },
  error: {
    schema: {
      type: 'object',
      required: ['message'],
      properties: { message: { type: 'string' }, retryable: { type: 'boolean' } },
    },
  },
};
const invalidSchema = { type: 'object', requried: ['total'] };
const success = { ok: true, result: { total: 3 }, state: { total: 3 } };
const successText = JSON.stringify(success);
const successAnswer = { code: 'ok', result: success.result, state: success.state };
const fence = '```';

function assertInvalid(answer, code, paths) {
  assert.deepEqual(answer, { code: 'response-invalid', issues: answer.issues });
  assert.deepEqual(
    answer.issues.map(({ message, ...location }) => {
      assert.equal(typeof message, 'string');
      assert.ok(message.trim());
      return location;
    }),
    paths.map((path) => ({ file: '', path, code, severity: 'error' })),
  );
}

for (const [description, text] of [
  ['plain JSON', successText],
  ['surrounding whitespace', ` \t\n${successText}\r\n `],
  ['a tagged fence surrounded by whitespace', ` \n\t${fence}json \r\n${successText}\r\n${fence} \t\n `],
  ['an untagged fence', `${fence}\n${successText}\n${fence}`],
]) {
  test(`a valid success answer accepts ${description}`, () => {
    assert.deepEqual(checkAnswer(text, call), successAnswer);
  });
}

test('a valid error answer returns call-error with the parsed error', () => {
  assert.deepEqual(checkAnswer('{"ok":false,"error":{"message":"x"}}', call), {
    code: 'call-error',
    error: { message: 'x' },
  });
});

for (const [description, text] of [
  ['text that is not JSON', 'not json'],
  ['an opening fence alone', `${fence}json\n${successText}`],
  ['a closing fence alone', `${successText}\n${fence}`],
  ['fences on the JSON line', `${fence}json ${successText} ${fence}`],
  ['a fence tag with internal whitespace', `${fence}application json\n${successText}\n${fence}`],
]) {
  test(`${description} yields one json-invalid issue at the root`, () => {
    assertInvalid(checkAnswer(text, call), 'json-invalid', ['']);
  });
}

const uncompiledCall = {
  input: { state: invalidSchema },
  result: { schema: invalidSchema },
  error: { schema: invalidSchema },
};

// The oneOf reports its own error and the errors of both branches.
for (const [description, value, paths] of [
  ['a missing state', { ok: true, result: {} }, ['', '', '', '', '/ok']],
  ['an extra member', { ok: true, result: {}, state: {}, extra: 1 }, ['', '', '', '', '', '', '/ok']],
  ['a non-boolean ok', { ok: 'yes', error: {} }, ['', '', '', '', '/ok', '/ok']],
  ['a missing error', { ok: false }, ['', '', '', '', '/ok']],
  ['a null value', null, ['', '', '']],
]) {
  test(`the envelope reports all errors for ${description} before compiling any components`, () => {
    assertInvalid(checkAnswer(JSON.stringify(value), uncompiledCall), 'form-invalid', paths);
  });
}

test('a wrong result type is reported at /result/total', () => {
  const text = JSON.stringify({ ...success, result: { total: '3' } });
  assertInvalid(checkAnswer(text, call), 'form-invalid', ['/result/total']);
});

test('invalid result and state return all issues in code-unit path order', () => {
  const schema = {
    ...totalSchema,
    properties: { ...totalSchema.properties, 'a/b~c': { type: 'boolean' } },
  };
  const text = JSON.stringify({
    ok: true,
    result: { total: '3', 'a/b~c': 1 },
    state: { total: false },
  });
  const withEscapedKey = { ...call, result: { ...call.result, schema } };

  assertInvalid(checkAnswer(text, withEscapedKey), 'form-invalid', [
    '/result/a~1b~0c',
    '/result/total',
    '/state/total',
  ]);
});

test('an invalid error returns every issue under /error', () => {
  const text = JSON.stringify({ ok: false, error: { message: 3, retryable: 'yes' } });
  assertInvalid(checkAnswer(text, call), 'form-invalid', ['/error/message', '/error/retryable']);
});

test('state uses input.state when result.state is absent', () => {
  const withFallback = { ...call, result: { schema: totalSchema } };
  const invalidState = JSON.stringify({ ...success, state: { total: '3' } });

  assert.deepEqual(checkAnswer(successText, withFallback), successAnswer);
  assertInvalid(checkAnswer(invalidState, withFallback), 'form-invalid', ['/state/total']);
});

test('an explicit false result.state rejects a value accepted by input.state', () => {
  const withFalseState = { ...call, result: { schema: totalSchema, state: false } };
  assertInvalid(checkAnswer(successText, withFalseState), 'form-invalid', ['/state']);
});

test('result and explicit state resolve the same $id and local reference in separate validators', () => {
  const root = {
    $id: 'https://schemas.example.test/answer-component',
    $ref: '#/$defs/value',
  };
  const withReferences = {
    ...call,
    result: {
      schema: { ...root, $defs: { value: { type: ['number', 'null'] } } },
      state: { ...root, $defs: { value: { properties: { label: { type: 'string' } } } } },
    },
    error: { schema: invalidSchema },
  };
  const state = { label: 'three' };
  const text = JSON.stringify({ ok: true, result: null, state });

  assert.deepEqual(checkAnswer(text, withReferences), { code: 'ok', result: null, state });
});

test('the parsed-value entry point returns the original result, state and error members', () => {
  const checked = checkAnswerValue(success, call);
  assert.deepEqual(checked, successAnswer);
  assert.strictEqual(checked.result, success.result);
  assert.strictEqual(checked.state, success.state);

  const error = { message: 'x' };
  const withInvalidSuccessSchemas = { ...uncompiledCall, error: call.error };
  const checkedError = checkAnswerValue({ ok: false, error }, withInvalidSuccessSchemas);
  assert.deepEqual(checkedError, { code: 'call-error', error });
  assert.strictEqual(checkedError.error, error);
});

test('the parsed-value entry point checks the envelope and the components', () => {
  const missingError = checkAnswerValue({ ok: false }, uncompiledCall);
  assertInvalid(missingError, 'form-invalid', ['', '', '', '', '/ok']);
  const invalid = { ...success, state: { total: '3' } };
  assertInvalid(checkAnswerValue(invalid, call), 'form-invalid', ['/state/total']);
});

test('a selected schema that fails to compile throws from both entry points', () => {
  assert.throws(() => checkAnswer(successText, uncompiledCall), /unknown keyword.*requried/i);
  assert.throws(() => checkAnswerValue(success, uncompiledCall), /unknown keyword.*requried/i);
});
