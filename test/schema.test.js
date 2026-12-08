import assert from 'node:assert/strict';
import { test } from 'node:test';
import Ajv2020 from 'ajv/dist/2020.js';
import {
  compileCallSchema,
  createCallSchemaValidator,
  createStrictValidator,
  errorsToIssues,
} from '../src/schema.js';

function testSilently(name, run) {
  test(name, (t) => {
    const stdout = [];
    const stderr = [];
    const record = (chunks) => (chunk) => {
      chunks.push(String(chunk));
      return true;
    };
    const output = t.mock.method(process.stdout, 'write', record(stdout));
    const errors = t.mock.method(process.stderr, 'write', record(stderr));

    try {
      run();
    } finally {
      output.mock.restore();
      errors.mock.restore();
      assert.deepEqual({ stdout, stderr }, { stdout: [], stderr: [] });
    }
  });
}

testSilently('each validator factory creates a fresh Ajv2020 with its specified options', () => {
  const call = createCallSchemaValidator();
  const strict = createStrictValidator();

  for (const [validator, another] of [
    [call, createCallSchemaValidator()],
    [strict, createStrictValidator()],
  ]) {
    assert.ok(validator instanceof Ajv2020);
    assert.notStrictEqual(validator, another);
    assert.equal(validator.opts.allErrors, true);
    assert.equal(validator.opts.logger, false);
  }

  const { strictSchema, strictTypes, strictTuples, strictRequired, allowUnionTypes } = call.opts;
  assert.deepEqual({ strictSchema, strictTypes, strictTuples, strictRequired, allowUnionTypes }, {
    strictSchema: true,
    strictTypes: false,
    strictTuples: false,
    strictRequired: false,
    allowUnionTypes: true,
  });
  assert.equal(strict.opts.strict, true);
  assert.equal(strict.opts.strictTypes, true);
});

testSilently('call schemas compile with typeless properties and a nullable type', () => {
  const typeless = compileCallSchema({ properties: { name: { type: 'string' } } });
  const nullable = createCallSchemaValidator().compile({ type: ['string', 'null'] });

  assert.equal(typeless({ name: 'value' }), true);
  assert.equal(typeless({ name: 3 }), false);
  assert.equal(nullable('value'), true);
  assert.equal(nullable(null), true);
  assert.equal(nullable(3), false);
});

testSilently('the call validator rejects a misspelt keyword and custom annotations', () => {
  const validator = createCallSchemaValidator();

  assert.throws(
    () => validator.compile({ type: 'object', requried: ['name'] }),
    /unknown keyword.*requried/i,
  );
  assert.throws(
    () => compileCallSchema({ type: 'object', 'x-annotation': 'custom annotation' }),
    /unknown keyword.*x-annotation/i,
  );
});

testSilently('the strict validator compiles a typed 2020-12 tuple and rejects typeless properties', () => {
  const validator = createStrictValidator();
  const tuple = validator.compile({
    type: 'array',
    prefixItems: [{ type: 'boolean' }],
    items: false,
    minItems: 1,
  });

  assert.equal(tuple([true]), true);
  assert.equal(tuple([true, false]), false);
  assert.throws(() => validator.compile({ properties: { name: { type: 'string' } } }), /properties/);
});

testSilently('call roots can reuse an id and resolve their own anchor and reference', () => {
  const id = 'https://schemas.example.test/call';
  const stringRoot = {
    $id: id,
    $defs: { value: { $anchor: 'value', type: 'string' } },
    $ref: '#value',
  };
  const numberRoot = {
    $id: id,
    $defs: { value: { $anchor: 'value', type: 'number' } },
    $ref: '#value',
  };
  const original = structuredClone([stringRoot, numberRoot]);

  const validateString = compileCallSchema(stringRoot);
  const validateNumber = compileCallSchema(numberRoot);

  assert.equal(validateString('value'), true);
  assert.equal(validateString(3), false);
  assert.equal(validateNumber(3), true);
  assert.equal(validateNumber('value'), false);
  assert.notStrictEqual(compileCallSchema(stringRoot), validateString);
  assert.deepEqual([stringRoot, numberRoot], original);
  assert.deepEqual([validateString.schema, validateNumber.schema], original);
});

testSilently('a call root keeps its static reference and validates recursive children', () => {
  const root = {
    $id: 'https://schemas.example.test/node',
    $defs: {
      node: {
        $anchor: 'node',
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string' },
          children: { type: 'array', items: { $ref: '#node' } },
        },
      },
    },
    $ref: '#node',
  };
  const original = structuredClone(root);
  const validate = compileCallSchema(root);

  assert.equal(validate({ name: 'root', children: [{ name: 'child' }] }), true);
  assert.equal(validate({ name: 'root', children: [{ name: 3 }] }), false);
  assert.deepEqual(root, original);
  assert.deepEqual(validate.schema, original);
});

for (const [keyword, value, message] of [
  ['$dynamicRef', '#value', /\$dynamicRef\b/],
  ['$dynamicAnchor', 'node', /\$dynamicAnchor\b/],
]) {
  const subschema = { [keyword]: value };

  for (const [placement, schema] of [
    ['at the root', subschema],
    ['in a property subschema', { properties: { child: subschema } }],
    ['in an unreferenced $defs entry', { $defs: { unused: subschema } }],
  ]) {
    testSilently(`a call schema rejects ${keyword} ${placement}`, () => {
      const root = {
        ...schema,
        $defs: { value: { $anchor: 'value', type: 'string' }, ...schema.$defs },
      };

      assert.throws(() => compileCallSchema(root), message);
    });
  }
}

testSilently('validator errors become sorted issues with prefixed instance pointers', () => {
  const validate = createStrictValidator().compile({
    type: 'object',
    properties: {
      zeta: { type: 'string', minLength: 5 },
      'a/b~c': { type: 'integer' },
    },
  });
  const file = 'calls/example.yaml';

  assert.equal(validate({ zeta: 'no', 'a/b~c': 'text' }), false);
  const issues = errorsToIssues(validate.errors, { file, pointer: '/examples/0/input' });

  assert.deepEqual(issues.map(({ message, ...location }) => location), [
    { file, path: '/examples/0/input/a~1b~0c', code: 'form-invalid', severity: 'error' },
    { file, path: '/examples/0/input/zeta', code: 'form-invalid', severity: 'error' },
  ]);
  assert.match(issues[0].message, /\btype\b/i);
  assert.match(issues[0].message, /\binteger\b/i);
  assert.match(issues[1].message, /\bminLength\b/i);
  assert.match(issues[1].message, /\b5\b/);
});

testSilently('issue messages name allowed values and unexpected properties', () => {
  const validate = compileCallSchema({
    type: 'object',
    properties: { size: { enum: ['small', 'large'] } },
    additionalProperties: false,
  });
  const location = { file: '', pointer: '' };

  assert.equal(validate({ size: 'medium', extra: 1 }), false);
  const issues = errorsToIssues(validate.errors, location);
  assert.deepEqual(issues.map(({ path }) => path), ['', '/size']);
  assert.match(issues[0].message, /\badditionalProperties\b/i);
  assert.match(issues[0].message, /\bextra\b/);
  assert.match(issues[1].message, /\benum\b/i);
  assert.match(issues[1].message, /\bsmall\b/);
  assert.match(issues[1].message, /\blarge\b/);

  assert.equal(validate({ size: 'small' }), true);
  assert.deepEqual(errorsToIssues(validate.errors, location), []);
});
