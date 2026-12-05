import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canonicalJson, compareCodeUnits, deepCopy, jsonPointer, sortIssues } from '../src/json.js';

test('canonical JSON sorts nested keys and preserves array order and exact whitespace', () => {
  const value = { b: 1, a: { d: [2, { z: 0, y: 1 }], c: null } };

  assert.equal(canonicalJson(value), `{
  "a": {
    "c": null,
    "d": [
      2,
      {
        "y": 1,
        "z": 0
      }
    ]
  },
  "b": 1
}`);
});

test('canonical JSON sorts integer-like, case-sensitive and non-ASCII keys by code unit', () => {
  const value = { é: [], z: {}, a: 'line\n"quote"', B: true, 2: false, 10: null };

  assert.equal(canonicalJson(value), `{
  "10": null,
  "2": false,
  "B": true,
  "a": "line\\n\\"quote\\"",
  "z": {},
  "é": []
}`);
});

test('deep copy detaches nested arrays and objects and preserves an own __proto__ key', () => {
  const input = [{ items: [{ value: 1 }], ['__proto__']: { label: 'own property' } }];
  const copy = deepCopy(input);

  assert.deepEqual(copy, input);
  assert.notStrictEqual(copy, input);
  assert.notStrictEqual(copy[0], input[0]);
  assert.notStrictEqual(copy[0].items, input[0].items);
  assert.notStrictEqual(copy[0].items[0], input[0].items[0]);
  assert.ok(Object.hasOwn(copy[0], '__proto__'));
  assert.notStrictEqual(copy[0].__proto__, input[0].__proto__);
  assert.equal(deepCopy(null), null);
});

test('JSON Pointer joins indexes, empty segments and escaped property names', () => {
  assert.equal(jsonPointer(), '');
  assert.equal(jsonPointer(''), '/');
  assert.equal(jsonPointer('examples', 0, 'a/b~c', '~1', ''), '/examples/0/a~1b~0c/~01/');
});

test('code-unit comparison reports both directions and equality', () => {
  assert.ok(compareCodeUnits('B', 'a') < 0);
  assert.ok(compareCodeUnits('é', 'z') > 0);
  assert.ok(compareCodeUnits('\u{10000}', '\uE000') < 0);
  assert.equal(compareCodeUnits('é', 'é'), 0);
});

test('issues sort by file, path and code without changing the input array', () => {
  const expected = [
    { file: 'B.yaml', path: '/z', code: 'yaml-invalid', severity: 'error', message: 'Invalid YAML.' },
    { file: 'a.yaml', path: '/B', code: 'form-invalid', severity: 'error', message: 'Invalid form.' },
    { file: 'a.yaml', path: '/B', code: 'id-mismatch', severity: 'error', message: 'Different id.' },
    { file: 'a.yaml', path: '/a', code: 'form-invalid', severity: 'error', message: 'Invalid form.' },
    { file: 'z.yaml', path: '', code: 'yaml-invalid', severity: 'error', message: 'Invalid YAML.' },
    { file: 'é.yaml', path: '', code: 'yaml-invalid', severity: 'error', message: 'Invalid YAML.' },
  ];
  const input = [...expected].reverse();
  const original = [...input];

  const sorted = sortIssues(input);

  assert.deepEqual(sorted, expected);
  assert.notStrictEqual(sorted, input);
  assert.deepEqual(input, original);
});
