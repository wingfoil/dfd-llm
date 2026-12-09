import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { checkConfig } from 'dfd-llm';
import { stringify } from 'yaml';
import { recordedVersionTransport } from './fixtures/version-transport.js';

const callFile = 'calls/add.yaml';
const config = {
  format: 1,
  version: '2026-12-02.1',
  agents: [{
    id: 'claude-code', executable: 'claude', version: '2.1.334',
    models: ['sonnet'], 'default-model': 'sonnet',
  }],
};

function sampleCall() {
  return {
    format: 1,
    id: 'add',
    prompt: 'Add a number to the running total.',
    input: { state: true, parameters: true },
    result: { schema: { type: 'string' }, state: true },
    error: { schema: { type: 'string' }, default: 'add is not available' },
  };
}

async function checkCall(t, call) {
  const directory = mkdtempSync(join(tmpdir(), 'dfd-llm-config-schema-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  mkdirSync(join(directory, 'calls'));
  writeFileSync(join(directory, 'dfd-llm.yaml'), stringify(config), 'utf8');
  writeFileSync(join(directory, callFile), stringify(call), 'utf8');
  return checkConfig(directory, { transport: recordedVersionTransport });
}

function assertSchemaIssues(issues, paths) {
  assert.deepEqual(
    issues.map(({ file, path, code, severity }) => ({ file, path, code, severity })),
    paths.map((path) => ({ file: callFile, path, code: 'schema-invalid', severity: 'error' })),
  );
}

const refusals = [
  ['$dynamicRef', '/input/state', { type: 'array', items: { $dynamicRef: '#' } }],
  ['$dynamicAnchor', '/input/parameters', { $dynamicAnchor: 'value', type: 'string' }],
  ['unevaluatedProperties in an unreferenced definition', '/result/schema', {
    $defs: { unused: { type: 'object', unevaluatedProperties: false } },
  }],
  ['a __proto__ member in properties', '/result/state', {
    type: 'object', properties: { ['__proto__']: { type: 'string' } },
  }],
  ['a pointer to a missing definition', '/error/schema', {
    $defs: { value: { type: 'string' } }, $ref: '#/$defs/missing',
  }],
  ['an $id below the root', '/input/state', {
    $defs: { value: { $id: 'value', type: 'string' } },
  }],
  ['a root $id named toString', '/input/parameters', { $id: 'toString', type: 'string' }],
  ['a URI before the reference fragment', '/result/schema', {
    $id: 'https://schemas.example.test/call',
    $defs: { value: { type: 'string' } },
    $ref: 'https://schemas.example.test/call#/$defs/value',
  }],
  ['a percent-encoded slash in a reference', '/result/state', {
    $defs: { value: { type: 'string' } }, $ref: '#/$defs%2Fvalue',
  }],
  ['an unreferenced $id member in $defs', '/error/schema', {
    type: 'string', $defs: { $id: { type: 'number' } },
  }],
  ['a direct in-place reference cycle', '/input/state', { $ref: '#' }],
  ['an in-place reference cycle through anyOf', '/input/parameters', {
    anyOf: [{ type: 'string' }, { $ref: '#' }],
  }],
];

for (const [description, path, schema] of refusals) {
  test(`reports ${description} at ${path}`, async (t) => {
    const call = sampleCall();
    const [, section, key] = path.split('/');
    call[section][key] = schema;
    assertSchemaIssues(await checkCall(t, call), [path]);
  });
}

test('accepts recursion through items in a call schema', async (t) => {
  const call = sampleCall();
  call.input.parameters = {
    anyOf: [{ type: 'string' }, { type: 'array', items: { $ref: '#' } }],
  };
  call.examples = [{
    input: { state: null, parameters: [['two']] },
    output: { ok: true, result: 'three', state: null },
  }];
  assert.deepEqual(await checkCall(t, call), []);
});

test('accepts a chain of local references through definitions', async (t) => {
  const call = sampleCall();
  call.result.schema = {
    $defs: { first: { $ref: '#/$defs/second' }, second: { type: 'string' } },
    $ref: '#/$defs/first',
  };
  call.examples = [{
    input: { state: null, parameters: 2 },
    output: { ok: true, result: 'three', state: null },
  }];
  assert.deepEqual(await checkCall(t, call), []);
});

test('reports both invalid schemas in pointer order and skips the default and examples', async (t) => {
  const call = sampleCall();
  call.input.state = { $ref: '#' };
  call.input.parameters = { $dynamicAnchor: 'value' };
  call.error.default = false;
  call.examples = [{
    input: { state: null, parameters: 2 },
    output: { ok: true, result: false, state: null },
  }];
  assertSchemaIssues(await checkCall(t, call), ['/input/parameters', '/input/state']);
});
