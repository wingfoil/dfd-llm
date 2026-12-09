import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { checkConfig } from 'dfd-llm';
import { stringify } from 'yaml';

const call = {
  format: 1,
  id: 'add',
  prompt: 'Add a number to the running total.',
  input: { state: true, parameters: true },
  result: { schema: { type: 'string' }, state: true },
  error: { schema: { type: 'string' }, default: 'add is not available' },
};

function agent(overrides) {
  return {
    id: 'claude-code', executable: 'claude', version: '2.1.334',
    models: ['sonnet'], 'default-model': 'sonnet', ...overrides,
  };
}

const cases = [
  ['the executable', agent({ executable: 'cla\0ude' }), '/agents/0/executable'],
  ['a model', agent({ models: ['sonnet', 'op\0us'] }), '/agents/0/models/1'],
  ['the default model', agent({ 'default-model': 'sonnet\0' }), '/agents/0/default-model'],
];

for (const [name, entry, path] of cases) {
  test(`a NUL byte in ${name} is a form-invalid issue, and no process starts`, async (t) => {
    const directory = mkdtempSync(join(tmpdir(), 'dfd-llm-process-string-'));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    mkdirSync(join(directory, 'calls'));
    writeFileSync(join(directory, 'dfd-llm.yaml'), stringify({ format: 1, version: '2026-12-02.1', agents: [entry] }), 'utf8');
    writeFileSync(join(directory, 'calls/add.yaml'), stringify(call), 'utf8');
    const invocations = [];
    const issues = await checkConfig(directory, {
      transport: async (invocation) => {
        invocations.push(invocation);
        throw new Error('no process expected');
      },
    });
    assert.ok(
      issues.some((issue) => issue.path === path && issue.code === 'form-invalid' && issue.severity === 'error'),
      JSON.stringify(issues),
    );
    assert.deepEqual(invocations, []);
  });
}
