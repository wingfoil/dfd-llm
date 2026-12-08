// Regression cases of the accepted decisions on the pinned Ajv: adr-002 (JSON object member names),
// adr-003 (embedded resources) and adr-004 (the reference language), beside red's cases in
// schema.test.js.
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
  ]) {
    refuses(schema, '$ref', 'does not resolve');
  }
  for (const $ref of ['toString', 'constructor', '__proto__', 'valueOf', 'hasOwnProperty']) {
    refuses({ $ref }, '$ref', $ref);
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

const text = { type: 'string' };
const number = { type: 'number' };

const assertJudgesStrings = (schema) => {
  const validate = compileCallSchema(schema);

  assert.equal(validate('value'), true, JSON.stringify(schema));
  assert.equal(validate(1), false, JSON.stringify(schema));
};

test('a call schema rejects $anchor at every position', () => {
  const anchored = { $anchor: 'v', type: 'string' };
  for (const [schema, position] of [
    [{ $anchor: 'v' }, ''],
    [{ $defs: { unused: anchored } }, '/$defs/unused'],
    [{ items: anchored }, '/items'],
    [{ prefixItems: [anchored] }, '/prefixItems/0'],
  ]) {
    refuses(schema, '$anchor', '"v"', `at "${position}"`);
  }
  refuses({ $anchor: 'top', type: 'array', items: { $ref: '#top' } }, '$anchor', 'top');
  refuses({ $anchor: 'top', anyOf: [text, { type: 'array', items: { $ref: '#top' } }] }, '$anchor');
});

test('a call schema rejects a $ref that is no JSON Pointer within itself', () => {
  const meta = 'https://json-schema.org/draft/2020-12/schema';
  const $defs = { v: text, 'a#': text, a: number, 'a#b': text, 'a b': text, 'v~2': text };
  for (const $ref of [
    '',
    'entry',
    'entry#/$defs/v',
    `${root}#/$defs/v`,
    meta,
    `${meta}#meta`,
    '#v',
    '#/$defs/a%2Fb',
    '#/$defs/a%20b',
    '#/$defs/a#',
    '#/$defs/a#b',
    '#/$defs/a b',
    '#/$defs/a ',
    '#/$defs/a ',
    '#/$defs/\ud800',
    '#/$defs/é',
    '#/$defs/v~2',
    '#/$defs/v~',
  ]) {
    refuses({ $id: 'entry', $defs, $ref }, '$ref', JSON.stringify($ref), 'at ""');
    refuses({ $defs: { unused: { $ref } } }, '$ref', JSON.stringify($ref), '/$defs/unused');
  }
});

test('a call schema rejects a pointer that leads to no schema', () => {
  for (const $ref of ['#/', '#/$defs', '#/$defs/missing', '#/type', '#/allOf/length']) {
    refuses({ allOf: [true], type: 'string', $defs: {}, not: { $ref } }, $ref, 'does not resolve');
  }
});

test('a call schema rejects a member $id in $defs or dependentSchemas, referenced or not', () => {
  for (const keyword of ['$defs', 'dependentSchemas']) {
    for (const member of [number, true, false]) {
      const map = { $id: member, b: text };
      refuses({ [keyword]: map }, keyword, '"$id"');
      refuses({ [keyword]: map, $ref: `#/${keyword}/b` }, keyword, '"$id"');
      refuses({ items: { [keyword]: map } }, keyword, '"$id"', '/items');
    }
  }
});

test('a call schema rejects a reference cycle that consumes no part of the instance', () => {
  const self = { $ref: '#/$defs/a' };
  for (const [schema, closing] of [
    [{ $ref: '#' }, '"#"'],
    [{ anyOf: [text, { $ref: '#' }] }, '"#"'],
    [{ $defs: { a: self }, $ref: '#/$defs/a' }, '"#/$defs/a"'],
    [{ $defs: { a: self } }, '"#/$defs/a"'],
    [{ $defs: { a: { $ref: '#/$defs/b' }, b: self } }, '"#/$defs/'],
    ...['allOf', 'oneOf'].map((keyword) => [{ [keyword]: [{ $ref: '#' }] }, '"#"']),
    ...['not', 'if', 'then', 'else'].map((keyword) => [{ [keyword]: { $ref: '#' } }, '"#"']),
    [{ dependentSchemas: { a: { $ref: '#' } } }, '"#"'],
    // The cycle is first entered from a definition, and closed by an in-place subschema.
    [{ $defs: { a: { $ref: '#' } }, allOf: [{ $ref: '#/$defs/a' }] }, '"#'],
  ]) {
    refuses(schema, '$ref', closing, 'cycle');
  }
});

test('a call schema recurses through every keyword that moves into the instance', () => {
  const again = { $ref: '#' };
  for (const [schema, data] of [
    [{ items: again }, [[[]]]],
    [{ prefixItems: [again] }, [[[]]]],
    [{ properties: { a: again } }, { a: { a: {} } }],
    [{ patternProperties: { '^a': again } }, { a: { ab: {} } }],
    [{ additionalProperties: again }, { x: { y: {} } }],
    [{ contains: again }, 1],
    [{ propertyNames: again }, { x: 1 }],
    [{ unevaluatedItems: again }, [[[]]]],
  ]) {
    assert.equal(compileCallSchema(schema)(data), true, JSON.stringify(schema));
  }

  const validate = compileCallSchema({ type: 'array', items: again });
  assert.equal(validate([[[]]]), true);
  assert.equal(validate([[1]]), false);
});

test('a call schema resolves a pointer segment of every character of the language', () => {
  for (const character of "AZaz09-._!$&'()*+,;=:@?") {
    for (const name of [character, `${character}x`, `x${character}`, `x${character}x`]) {
      assertJudgesStrings({ $defs: { x: number, [name]: text }, $ref: `#/$defs/${name}` });
    }
  }
  assertJudgesStrings({ $defs: { 'a/b~c~1': text }, $ref: '#/$defs/a~1b~0c~01' });
  assertJudgesStrings({ $defs: { toString: text }, $ref: '#/$defs/toString' });
});

test('a call schema keeps a pointer into each keyword that holds a subschema', () => {
  const target = { $defs: { v: text } };
  for (const keyword of [
    'additionalProperties',
    'contains',
    'contentSchema',
    'else',
    'if',
    'items',
    'not',
    'propertyNames',
    'then',
    'unevaluatedItems',
  ]) {
    assertJudgesStrings({
      $defs: { holder: { [keyword]: target } },
      $ref: `#/$defs/holder/${keyword}/$defs/v`,
    });
  }
  for (const keyword of ['allOf', 'anyOf', 'oneOf', 'prefixItems']) {
    assertJudgesStrings({
      $defs: { holder: { [keyword]: [text] } },
      $ref: `#/$defs/holder/${keyword}/0`,
    });
  }
  for (const keyword of ['dependentSchemas', 'patternProperties', 'properties']) {
    assertJudgesStrings({
      $defs: { holder: { [keyword]: { v: text } } },
      $ref: `#/$defs/holder/${keyword}/v`,
    });
  }
});

test('two call roots with one $id each resolve their own pointer', () => {
  const $ref = '#/$defs/v';
  const strings = compileCallSchema({ $id: root, $defs: { v: text }, $ref });
  const numbers = compileCallSchema({ $id: root, $defs: { v: number }, $ref });

  assert.equal(strings('value'), true);
  assert.equal(strings(1), false);
  assert.equal(numbers(1), true);
  assert.equal(numbers('value'), false);
});

test('a call schema keeps chains of references under root $ids of every form', () => {
  const $defs = { a: { $ref: '#/$defs/b' }, b: text };
  // A schema reached twice closes no cycle.
  assertJudgesStrings({ $defs, allOf: [{ $ref: '#/$defs/a' }, { $ref: '#/$defs/a' }] });
  for (const $id of [
    '',
    '#',
    './x',
    '../x',
    '/x',
    '//host/x',
    '?q',
    'a b',
    'HTTP://EX.test/A/../B',
    'entry',
    'dir/entry',
    'urn:example:call',
    root,
  ]) {
    assertJudgesStrings({ $id, $defs, $ref: '#/$defs/a' });
  }
});
