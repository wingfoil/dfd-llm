import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { callSchemaPath, configSchemaPath } from 'dfd-llm';

function assertSingleTypes(schema) {
  if (typeof schema !== 'object' || schema === null) return;
  assert.ok(!Array.isArray(schema.type), 'declare each type in its own schema');
  for (const child of Object.values(schema)) assertSingleTypes(child);
}

for (const [file, path] of [
  ['config.schema.json', configSchemaPath],
  ['call.schema.json', callSchemaPath],
]) {
  test(`exports the absolute path to ${file}`, () => {
    assert.equal(path, fileURLToPath(new URL(`../schemas/${file}`, import.meta.url)));
  });

  test(`compiles ${file} as draft 2020-12 under strict types without warnings`, () => {
    const schema = JSON.parse(readFileSync(path, 'utf8'));
    const warnings = [];
    const validator = new Ajv2020({
      strict: true,
      strictTypes: true,
      logger: { log() {}, warn: (...args) => warnings.push(args), error: (...args) => warnings.push(args) },
    });

    assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
    assertSingleTypes(schema);
    assert.equal(typeof validator.compile(schema), 'function');
    assert.deepEqual(warnings, []);
  });
}
