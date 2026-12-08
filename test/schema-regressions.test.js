// Regression cases of the accepted decisions on the pinned Ajv: adr-002 (JSON object member names)
// and adr-003 (static references), beside red's cases in schema.test.js.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import Ajv2020 from 'ajv/dist/2020.js';
import { compileCallSchema, createCallSchemaValidator, createStrictValidator } from '../src/schema.js';

const factories = [
  ['call-schema', createCallSchemaValidator],
  ['strict', createStrictValidator],
];

const errorShapes = (validate) =>
  validate.errors.map(({ keyword, params, message }) => ({ keyword, params, message }));

for (const [name, create] of factories) {
  test(`the ${name} validator compares members named like built-ins without calling them`, () => {
    for (const [schema, data] of [
      [{ const: { a: 1 } }, { toString: 'x' }],
      [{ enum: [{ a: 1 }] }, { valueOf: 'x' }],
      [{ type: 'array', uniqueItems: true }, [{ toString: 'x' }, { toString: 'x' }]],
    ]) {
      assert.equal(create().compile(schema)(data), false, JSON.stringify(schema));
    }

    const equal = create().compile({ const: { constructor: 1 } });
    assert.equal(equal({ constructor: 1 }), true);
    assert.equal(equal({ constructor: 2 }), false);
    const unique = create().compile({ type: 'array', uniqueItems: true });
    assert.equal(unique([{ constructor: 1 }, { constructor: 1 }]), false);
    assert.equal(unique([{ constructor: 1 }, { constructor: 2 }]), true);
  });

  test(`the ${name} validator gives Ajv's error shape for const, enum and uniqueItems`, () => {
    for (const [schema, data] of [
      [{ const: { a: 1 } }, { a: 2 }],
      [{ enum: ['small', 'large'] }, 'medium'],
      [{ type: 'array', uniqueItems: true }, [1, 2, 1]],
    ]) {
      const own = create().compile(schema);
      const ajv = new Ajv2020({ allErrors: true }).compile(schema);

      assert.equal(own(data), false);
      assert.equal(ajv(data), false);
      assert.deepEqual(errorShapes(own), errorShapes(ajv));
    }
  });

  test(`the ${name} validator judges schemas by the draft meta-schema as Ajv does`, () => {
    for (const [schema, valid] of [
      [{ type: 'string' }, true],
      [{ type: ['string', 'null'] }, true],
      [{ type: 'text' }, false],
      [{ type: [] }, false],
      [{ type: ['string', 'string'] }, false],
      [{ type: 1 }, false],
      [{ required: ['a', 'b'] }, true],
      [{ required: ['a', 'a'] }, false],
      [{ dependentRequired: { a: ['b', 'b'] } }, false],
      [{ enum: 'a' }, false],
      [{ uniqueItems: 'yes' }, false],
      [{ properties: { a: { type: 'integer', const: 1 } } }, true],
      [{ properties: { a: { type: 'whole' } } }, false],
    ]) {
      assert.equal(create().validateSchema(schema), valid, JSON.stringify(schema));
      assert.equal(new Ajv2020().validateSchema(schema), valid, JSON.stringify(schema));
    }
  });

  test(`the ${name} validator reads only the own members of a value`, () => {
    // The strict validator wants a required name declared.
    const required = create().compile({
      type: 'object',
      required: ['toString'],
      properties: { toString: true },
    });
    const optional = create().compile({
      type: 'object',
      properties: { toString: { type: 'string' } },
    });

    assert.equal(required({}), false);
    assert.equal(required({ toString: 'x' }), true);
    assert.equal(optional({}), true);
    assert.equal(optional({ toString: 1 }), false);
  });
}

const refuses = (schema, ...named) =>
  assert.throws(
    () => compileCallSchema(schema),
    (error) => named.every((part) => error.message.includes(part)),
    JSON.stringify(schema),
  );

test('a call schema rejects unevaluatedProperties at every schema position', () => {
  for (const schema of [
    { unevaluatedProperties: false },
    { properties: { child: { unevaluatedProperties: false } } },
    { $defs: { unused: { unevaluatedProperties: false } } },
  ]) {
    refuses(schema, 'unevaluatedProperties');
  }
});

test('a call schema rejects a __proto__ member name in a schema map', () => {
  for (const [keyword, member] of [
    ['properties', '{}'],
    ['patternProperties', '{}'],
    ['dependentSchemas', '{}'],
    ['dependentRequired', '[]'],
    ['$defs', '{}'],
  ]) {
    refuses(JSON.parse(`{"${keyword}":{"__proto__":${member}}}`), keyword, '__proto__');
  }
});

test('a call schema rejects a reference that only an inherited member would resolve', () => {
  for (const schema of [
    { $ref: '#/$defs/constructor', $defs: {} },
    { $ref: '#/properties/toString', properties: {} },
    { $defs: { unused: { $ref: '#/$defs/valueOf' } } },
    ...['toString', 'constructor', '__proto__', 'valueOf', 'hasOwnProperty'].map(($ref) => ({
      $ref,
    })),
  ]) {
    refuses(schema, '$ref', 'does not resolve');
  }
});

const root = 'https://schemas.example.test/root';

test('a call schema rejects the three embedded resource forms of adr-003', () => {
  const resource = 'https://schemas.example.test/resource';
  for (const name of ['toString', 'constructor', 'valueOf', 'hasOwnProperty']) {
    refuses({ $defs: { entry: { $id: name, type: 'string' } }, $ref: name }, '$id', name);
  }
  refuses(
    {
      $defs: {
        resource: { $id: resource, $ref: '#/$defs/value', $defs: { value: { type: 'string' } } },
      },
      $ref: resource,
    },
    '$id',
    resource,
  );
  refuses(
    { $id: root, prefixItems: [{ $id: 'entry', type: 'string' }], $ref: 'entry' },
    '$id',
    'entry',
    '/prefixItems/0',
  );
});

test('a call schema rejects $id below the root, referenced or not', () => {
  for (const [schema, position] of [
    [{ $defs: { a: { $id: 'a' } }, $ref: '#/$defs/a' }, '/$defs/a'],
    [{ properties: { child: { $id: 'child' } } }, '/properties/child'],
    [{ $defs: { unused: { $id: 'unused' } } }, '/$defs/unused'],
    [{ $id: root, $defs: { same: { $id: root } } }, '/$defs/same'],
  ]) {
    refuses(schema, '$id', position);
  }
});

test('a call schema rejects a root $id that names an Object.prototype member', () => {
  for (const name of Object.getOwnPropertyNames(Object.prototype)) {
    refuses({ $id: name, type: 'string' }, '$id', name);
  }
  refuses({ $id: 'toString#', $ref: '#' }, '$id', 'toString');
});

test('a call schema rejects $anchor beneath the keywords Ajv does not register reliably', () => {
  const anchored = { $anchor: 'v', type: 'string' };
  for (const [schema, position] of [
    [{ prefixItems: [anchored] }, '/prefixItems/0'],
    [{ dependentSchemas: { a: anchored } }, '/dependentSchemas/a'],
    [{ contentSchema: anchored }, '/contentSchema'],
    [{ unevaluatedItems: anchored }, '/unevaluatedItems'],
    [{ prefixItems: [{ properties: { a: anchored } }] }, '/prefixItems/0/properties/a'],
    [{ $defs: { unused: { contentSchema: { not: anchored } } } }, '/$defs/unused/contentSchema/not'],
  ]) {
    refuses(schema, '$anchor', '"v"', position);
  }
});

test('a call schema rejects a named anchor it does not declare, in unused definitions too', () => {
  for (const schema of [
    { $ref: '#missing' },
    { $defs: { unused: { $ref: '#missing' } } },
    { $id: root, $defs: { unused: { $ref: `${root}#missing` } } },
    { $defs: { a: { $anchor: 'v' }, unused: { $ref: '#toString' } } },
    { $defs: { unused: { $ref: 'https://json-schema.org/draft/2020-12/schema#missing' } } },
  ]) {
    refuses(schema, '$ref', 'does not resolve');
  }
});

test('a call schema keeps the static references adr-003 leaves in place', () => {
  const text = { type: 'string' };
  for (const schema of [
    { $id: 'entry', $defs: { v: text }, $ref: '#/$defs/v' },
    { $id: 'entry', $defs: { v: text }, $ref: 'entry#/$defs/v' },
    { $id: 'entry', $defs: { v: { $anchor: 'v', ...text } }, $ref: 'entry#v' },
    { $id: root, $defs: { v: { $anchor: 'v', ...text } }, $ref: `${root}#v` },
    { $defs: { 'a/b~c d': text }, $ref: '#/$defs/a~1b~0c%20d' },
    { allOf: [{ $ref: '#v' }], not: { not: { $anchor: 'v', ...text } } },
    { $defs: { toString: text }, $ref: '#/$defs/toString' },
    { $defs: { a: { $anchor: 'toString', ...text } }, $ref: '#toString' },
    { prefixItems: [{ $ref: '#/$defs/v' }], $defs: { v: text }, type: 'string' },
  ]) {
    const validate = compileCallSchema(schema);

    assert.equal(validate('value'), true, JSON.stringify(schema));
    assert.equal(validate(1), false, JSON.stringify(schema));
  }
});

test('a call schema recurses through its root', () => {
  const validate = compileCallSchema({ type: 'array', items: { $ref: '#' } });

  assert.equal(validate([[[]]]), true);
  assert.equal(validate([[1]]), false);
});
