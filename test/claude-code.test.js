import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { buildArgs, parseOutput } from '../src/agents/claude-code.js';

const recording = JSON.parse(readFileSync(new URL('./fixtures/claude-code/success.json', import.meta.url), 'utf8'));
const recordedResult = JSON.parse(recording.stdout);
const expectedSuccess = {
  finalText: recordedResult.result,
  sessionId: recordedResult.session_id,
  error: false,
  tokens: { input: 2578, output: 10 },
};

const flagsWithValues = new Set(['--output-format', '--model', '--tools', '--setting-sources', '--settings']);

function flagGroups(args) {
  const groups = [];
  for (let index = 0; index < args.length;) {
    const width = flagsWithValues.has(args[index]) ? 2 : 1;
    groups.push(args.slice(index, index + width));
    index += width;
  }
  return groups.sort();
}

for (const model of ['sonnet', 'opus']) {
  test(`builds the exact non-persistent Claude Code arguments for ${model}`, () => {
    assert.deepEqual(buildArgs(model), [
      '-p',
      '--output-format', 'json',
      '--model', model,
      '--tools', '',
      '--setting-sources', '',
      '--strict-mcp-config',
      '--no-session-persistence',
      '--settings', '{"autoMemoryEnabled":false}',
    ]);
  });
}

test('builds a fresh argument array on each call', () => {
  assert.notStrictEqual(buildArgs('sonnet'), buildArgs('sonnet'));
});

test('matches the flag groups in the recorded Claude Code invocation', () => {
  // N-029 fixes the order to spec § 7.3 and compares the recording by flag and value.
  assert.deepEqual(flagGroups(buildArgs('sonnet')), flagGroups(recording.invocation.args));
});

test('parses the recorded Claude Code result and sums input token counts', () => {
  assert.deepEqual(parseOutput(recording.stdout), expectedSuccess);
});

// Derive missing-usage cases from the success recording.
for (const [member, input] of [
  ['input_tokens', 2576],
  ['cache_creation_input_tokens', 651],
  ['cache_read_input_tokens', 1929],
]) {
  test(`counts absent usage.${member} as zero`, () => {
    const usage = { ...recordedResult.usage };
    delete usage[member];
    const stdout = JSON.stringify({ ...recordedResult, usage });

    assert.deepEqual(parseOutput(stdout), {
      ...expectedSuccess,
      tokens: { input, output: 10 },
    });
  });
}

test('returns null tokens when usage is absent', () => {
  const { usage, ...resultWithoutUsage } = recordedResult;
  const stdout = JSON.stringify(resultWithoutUsage);

  assert.deepEqual(parseOutput(stdout), { ...expectedSuccess, tokens: null });
});

// Derive error flag variants from the success recording.
for (const [is_error, error] of [[true, true], ['true', false], [undefined, false]]) {
  test(`parses is_error=${JSON.stringify(is_error)} as error=${error}`, () => {
    const stdout = JSON.stringify({ ...recordedResult, is_error });

    assert.deepEqual(parseOutput(stdout), { ...expectedSuccess, error });
  });
}

// Stub malformed, array, null and scalar stdout to exercise the object requirement.
for (const [description, stdout] of [
  ['malformed JSON', 'not json'],
  ['a JSON array', JSON.stringify([recordedResult])],
  ['JSON null', 'null'],
  ['a JSON string', '"result"'],
  ['a JSON number', '42'],
  ['a JSON boolean', 'true'],
]) {
  test(`returns an error when Claude Code stdout is ${description}`, () => {
    assert.deepEqual(parseOutput(stdout), {
      finalText: null,
      sessionId: null,
      error: true,
      tokens: null,
    });
  });
}

// Derive empty and missing fields from the success recording.
for (const result of ['', undefined]) {
  test(`returns null final text when result is ${result === '' ? 'empty' : 'absent'}`, () => {
    const stdout = JSON.stringify({ ...recordedResult, result });

    assert.deepEqual(parseOutput(stdout), { ...expectedSuccess, finalText: null });
  });
}

test('returns a null session id when session_id is absent', () => {
  const stdout = JSON.stringify({ ...recordedResult, session_id: undefined });

  assert.deepEqual(parseOutput(stdout), { ...expectedSuccess, sessionId: null });
});
