/**
 * The Ajv (JSON Schema draft 2020-12) factories of the library and the turning of validator errors
 * into issues. No instance is shared or cached, none prints, and no schema is rewritten before it is
 * compiled. Both factories read only an object's own members, so a JSON object has no member it does
 * not write (`toString`, `constructor`), and both replace Ajv's `const`, `enum` and `uniqueItems`,
 * whose comparison calls such members. Internal: the main export does not re-export them.
 *
 * @module dfd-llm/schema
 */

import { Ajv2020 } from 'ajv/dist/2020.js';
import { jsonEqual, jsonPointer, sortIssues } from './json.js';

/** @typedef {import('./index.js').Issue} Issue */
/** @typedef {import('ajv/dist/2020.js').AnySchema} AnySchema */
/** @typedef {import('ajv/dist/2020.js').ErrorObject} ErrorObject */
/** @typedef {import('ajv/dist/2020.js').ValidateFunction} ValidateFunction */

/**
 * Creates a validator for a call file's schemas: unknown keywords are refused, while types, tuples
 * and required properties may be written as plain JSON Schema allows.
 *
 * @returns {Ajv2020} A new instance.
 */
export function createCallSchemaValidator() {
  const validator = new Ajv2020({
    allErrors: true,
    logger: false,
    strictSchema: true,
    strictTypes: false,
    strictTuples: false,
    strictRequired: false,
    allowUnionTypes: true,
    ownProperties: true,
  });
  // Ajv resolves `$anchor` but does not list it as a keyword, so strict mode would refuse it.
  validator.addKeyword('$anchor');
  return useJsonEquality(validator);
}

/**
 * Creates a validator for the library's own schemas (meta-schemas and envelope), in strict mode.
 *
 * @returns {Ajv2020} A new instance.
 */
export function createStrictValidator() {
  const validator = new Ajv2020({
    allErrors: true,
    logger: false,
    strict: true,
    strictTypes: true,
    ownProperties: true,
  });
  return useJsonEquality(validator);
}

/**
 * Defines a keyword that compares JSON values, with the error shape and message of Ajv's own keyword
 * of that name.
 *
 * @param {string} keyword The keyword.
 * @param {(expected: any, data: any) => { message: string, params: object } | null} failureOf What
 *   the data fails of the keyword's value; `null` when it passes.
 * @returns {import('ajv/dist/2020.js').FuncKeywordDefinition} The definition.
 */
function comparisonKeyword(keyword, failureOf) {
  return {
    keyword,
    errors: true,
    compile(expected) {
      // Ajv's own refusal, which its replaced keyword would otherwise take with it.
      if (keyword === 'enum' && expected.length === 0) {
        throw new Error('enum must have non-empty array');
      }
      /** @type {{ (data: unknown): boolean, errors?: Partial<ErrorObject>[] }} */
      const check = (data) => {
        const failure = failureOf(expected, data);
        check.errors = failure === null ? [] : [{ keyword, ...failure }];
        return failure === null;
      };
      return check;
    },
  };
}

/**
 * The keywords the library implements itself, by `jsonEqual` (adr-002).
 *
 * @type {import('ajv/dist/2020.js').FuncKeywordDefinition[]}
 */
const comparisonKeywords = [
  comparisonKeyword('const', (allowedValue, data) =>
    jsonEqual(data, allowedValue)
      ? null
      : { message: 'must be equal to constant', params: { allowedValue } },
  ),
  {
    ...comparisonKeyword('enum', (allowedValues, data) =>
      allowedValues.some((/** @type {unknown} */ value) => jsonEqual(data, value))
        ? null
        : { message: 'must be equal to one of the allowed values', params: { allowedValues } },
    ),
    schemaType: 'array',
  },
  {
    ...comparisonKeyword('uniqueItems', (unique, items) => {
      if (!unique) return null;
      for (let i = items.length - 1; i > 0; i -= 1) {
        for (let j = i - 1; j >= 0; j -= 1) {
          if (jsonEqual(items[i], items[j])) {
            const message = `must NOT have duplicate items (items ## ${j} and ${i} are identical)`;
            return { message, params: { i, j } };
          }
        }
      }
      return null;
    }),
    type: 'array',
    schemaType: 'boolean',
  },
];

/**
 * Replaces Ajv's comparing keywords with the library's.
 *
 * @param {Ajv2020} validator An instance that has compiled nothing yet.
 * @returns {Ajv2020} The same instance.
 */
function useJsonEquality(validator) {
  for (const definition of comparisonKeywords) {
    validator.removeKeyword(/** @type {string} */ (definition.keyword)).addKeyword(definition);
  }
  return validator;
}

/**
 * What each keyword of the draft 2020-12 vocabularies a call schema may use holds: one subschema, an
 * array or a map of subschemas, or a value that is no schema. The refused keywords are left out, as
 * are the keywords of earlier drafts and Ajv's extensions.
 *
 * @type {Map<string, 'schema' | 'array' | 'map' | 'value'>}
 */
const keywordKinds = new Map();
for (const [kind, keywords] of /** @type {const} */ ([
  [
    'schema',
    'additionalProperties contains contentSchema else if items not propertyNames then ' +
      'unevaluatedItems',
  ],
  ['array', 'allOf anyOf oneOf prefixItems'],
  ['map', '$defs dependentSchemas patternProperties properties'],
  [
    'value',
    '$anchor $comment $id $ref $schema $vocabulary const contentEncoding contentMediaType default ' +
      'dependentRequired deprecated description enum examples exclusiveMaximum exclusiveMinimum ' +
      'format maxContains maxItems maxLength maxProperties maximum minContains minItems minLength ' +
      'minProperties minimum multipleOf pattern readOnly required title type uniqueItems writeOnly',
  ],
])) {
  for (const keyword of keywords.split(' ')) keywordKinds.set(keyword, kind);
}

/**
 * The draft keywords a call schema may not use: the dynamic references (adr-001) and
 * `unevaluatedProperties` (adr-002).
 */
const refusedKeywords = new Set(['$dynamicAnchor', '$dynamicRef', 'unevaluatedProperties']);

/**
 * Compiles a call file's schema as a root of its own, in a validator of its own, so that two schemas
 * may declare the same `$id`. Throws when the schema does not compile, or when any of its subschemas,
 * referenced or not, uses a keyword or a member name a call schema may not use, or a `$ref` that does
 * not resolve; the error names what it refuses.
 *
 * @param {AnySchema} schema The schema.
 * @returns {ValidateFunction} Its validate function.
 */
export function compileCallSchema(schema) {
  const validator = createCallSchemaValidator();
  checkCallSchema(schema, validator);
  return validator.compile(schema);
}

/**
 * Checks a schema and every subschema it holds before Ajv compiles it. Ajv does not do it: it skips
 * the definitions no reference reaches, admits keywords of its own (`$async`, `nullable`), ignores a
 * member named `__proto__` and follows references through inherited members. Values that are not
 * schemas are not read, and a malformed one is left to Ajv's meta-schema.
 *
 * @param {unknown} schema The schema.
 * @param {Ajv2020} validator The validator that is to compile it.
 */
function checkCallSchema(schema, validator) {
  const { uriResolver } = validator.opts;
  // As Ajv does: a trailing `#` or `#/` is dropped before resolving.
  const resolveUri = (/** @type {string} */ base, /** @type {string} */ uri) =>
    uriResolver.resolve(base, uri.replace(/#\/?$/, ''));
  const resourceUri = (/** @type {string} */ uri) =>
    uriResolver.serialize(uriResolver.parse(uri)).split('#')[0];
  /** @type {Map<string, unknown>} The resources the schema holds, by URI. */
  const resources = new Map();
  /** @type {{ reference: string, base: string, where: string }[]} */
  const references = [];

  /**
   * @param {unknown} node What is at a schema position.
   * @param {string[]} position The pointer segments of that position.
   * @param {string} parentBase The URI the enclosing schema resolves references against.
   */
  const visit = (node, position, parentBase) => {
    if (node === null || typeof node !== 'object') return;
    const id = Object.hasOwn(node, '$id') ? /** @type {{ $id: unknown }} */ (node).$id : undefined;
    const base = typeof id === 'string' ? resolveUri(parentBase, id) : parentBase;
    if (position.length === 0 || base !== parentBase) resources.set(resourceUri(base), node);
    const where = `at "${jsonPointer(...position)}"`;
    for (const [keyword, value] of Object.entries(node)) {
      if (refusedKeywords.has(keyword)) {
        throw new Error(`keyword "${keyword}" is not supported in a call schema, ${where}`);
      }
      const kind = keywordKinds.get(keyword);
      if (kind === undefined) throw new Error(`strict mode: unknown keyword: "${keyword}" ${where}`);
      const holdsNames = kind === 'map' || keyword === 'dependentRequired';
      if (holdsNames && isObject(value) && Object.hasOwn(value, '__proto__')) {
        throw new Error(`keyword "${keyword}": member name "__proto__" is not supported, ${where}`);
      }
      if (keyword === '$ref' && typeof value === 'string') {
        references.push({ reference: value, base, where });
      }
      if (kind === 'schema') {
        visit(value, [...position, keyword], base);
      } else if (kind !== 'value' && value !== null && typeof value === 'object') {
        for (const [name, subschema] of Object.entries(value)) {
          visit(subschema, [...position, keyword, name], base);
        }
      }
    }
  };

  visit(schema, [], '');
  // Once every resource is known: a reference may come before the `$id` it names.
  for (const { reference, base, where } of references) {
    const uri = resourceUri(resolveUri(base, reference));
    // A resource the schema does not hold may be one of the draft's meta-schemas.
    const resource =
      resources.get(uri) ??
      (Object.hasOwn(validator.schemas, uri) ? validator.schemas[uri]?.schema : undefined);
    if (resource === undefined || !fragmentLeadsToSchema(resource, reference)) {
      throw new Error(`keyword "$ref": "${reference}" does not resolve to a schema, ${where}`);
    }
  }
}

/**
 * Tells an object from an array and from the other values.
 *
 * @param {unknown} value Any value.
 * @returns {value is object} `true` for an object that is not an array.
 */
function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Tells whether the JSON Pointer fragment of a reference leads to a schema through own members and
 * schema positions only: Ajv would follow an inherited member, or compile a value (a `default`) as a
 * schema. A fragment that is no pointer names an anchor, which Ajv resolves.
 *
 * @param {unknown} resource The schema the reference addresses.
 * @param {string} reference The value of a `$ref`.
 * @returns {boolean} `false` when its fragment is a pointer to something else than a schema.
 */
function fragmentLeadsToSchema(resource, reference) {
  const hash = reference.indexOf('#');
  const fragment = hash === -1 ? '' : reference.slice(hash + 1);
  if (!fragment.startsWith('/')) return true;
  let node = resource;
  /** What `node` is: a schema, or the array or map of schemas a keyword holds. */
  let holds = 'schema';
  for (const escaped of decodeURIComponent(fragment).slice(1).split('/')) {
    const token = escaped.replaceAll('~1', '/').replaceAll('~0', '~');
    if (node === null || typeof node !== 'object' || !Object.hasOwn(node, token)) return false;
    const next = holds === 'schema' ? keywordKinds.get(token) : 'schema';
    if (next === undefined || next === 'value') return false;
    holds = next;
    node = /** @type {Record<string, unknown>} */ (node)[token];
  }
  return holds === 'schema' && (typeof node === 'boolean' || isObject(node));
}

/**
 * Turns a validator's errors into `form-invalid` issues, one per error, sorted.
 *
 * @param {ErrorObject[] | null | undefined} errors The `errors` of a validate function.
 * @param {object} location Where the validated value is.
 * @param {string} location.file The issues' `file`.
 * @param {string} location.pointer The JSON Pointer of the value, prefixed to each instance path.
 * @returns {Issue[]} The issues; `[]` when there is no error.
 */
export function errorsToIssues(errors, { file, pointer }) {
  return sortIssues(
    (errors ?? []).map((error) => ({
      file,
      path: `${pointer}${error.instancePath}`,
      code: 'form-invalid',
      severity: /** @type {const} */ ('error'),
      message: errorMessage(error),
    })),
  );
}

/** The parameter of a keyword's error that Ajv's message leaves out. */
const unnamedParameters = new Map([
  ['additionalProperties', 'additionalProperty'],
  ['const', 'allowedValue'],
  ['enum', 'allowedValues'],
  ['propertyNames', 'propertyName'],
  ['unevaluatedProperties', 'unevaluatedProperty'],
]);

/**
 * Names the failing keyword and what it expected.
 *
 * @param {ErrorObject} error A validator error.
 * @returns {string} The message, in English.
 */
function errorMessage({ keyword, message, params }) {
  const text = `keyword "${keyword}": ${message}`;
  const parameter = unnamedParameters.get(keyword);
  return parameter === undefined ? text : `${text}: ${JSON.stringify(params[parameter])}`;
}
