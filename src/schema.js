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

/** The keywords beneath which a call schema declares no `$anchor` (adr-003). */
const anchorlessKeywords = new Set([
  'contentSchema',
  'dependentSchemas',
  'prefixItems',
  'unevaluatedItems',
]);

/** The URIs a call schema's `$id` may not resolve to: Ajv would find an inherited member (adr-003). */
const inheritedNames = new Set(Object.getOwnPropertyNames(Object.prototype));

/**
 * Compiles a call file's schema as a root of its own, in a validator of its own, so that two schemas
 * may declare the same `$id`. Throws when the schema does not compile, or when any of its subschemas,
 * referenced or not, uses a keyword or a member name a call schema may not use, declares an `$id` or
 * an `$anchor` where it may not, or holds a `$ref` that does not resolve; the error names what it
 * refuses.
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
 * member named `__proto__` and follows references through inherited members. The schema is one
 * resource, its root (adr-003). Values that are not schemas are not read, and a malformed one is left
 * to Ajv's meta-schema.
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
  const id = isObject(schema) && Object.hasOwn(schema, '$id') ? Reflect.get(schema, '$id') : '';
  /** The URI every reference of the schema resolves against. */
  const base = typeof id === 'string' ? resolveUri('', id) : '';
  const rootUri = resourceUri(base);
  /** @type {Set<unknown>} The names the schema's `$anchor`s declare. */
  const anchors = new Set();
  /** @type {{ reference: string, where: string }[]} */
  const references = [];

  /**
   * @param {unknown} node What is at a schema position.
   * @param {string[]} position The pointer segments of that position.
   * @param {boolean} anchorless Whether the position is beneath a keyword that admits no `$anchor`.
   */
  const visit = (node, position, anchorless) => {
    if (node === null || typeof node !== 'object') return;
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
      /** @param {string} reason Why the keyword's value is refused. */
      const refuse = (reason) => {
        throw new Error(`keyword "${keyword}": ${JSON.stringify(value)} ${reason}, ${where}`);
      };
      if (keyword === '$id') {
        if (position.length > 0) refuse('is supported only at the root of a call schema');
        if (inheritedNames.has(rootUri)) refuse('names a member of Object.prototype');
      }
      if (keyword === '$anchor') {
        if (anchorless) refuse(`is not supported beneath ${[...anchorlessKeywords].join(', ')}`);
        anchors.add(value);
      }
      if (keyword === '$ref' && typeof value === 'string') {
        references.push({ reference: value, where });
      }
      const beneath = anchorless || anchorlessKeywords.has(keyword);
      if (kind === 'schema') {
        visit(value, [...position, keyword], beneath);
      } else if (kind !== 'value' && value !== null && typeof value === 'object') {
        for (const [name, subschema] of Object.entries(value)) {
          visit(subschema, [...position, keyword, name], beneath);
        }
      }
    }
  };

  visit(schema, [], false);
  // Once every anchor is known: a reference may come before the `$anchor` it names.
  for (const { reference, where } of references) {
    const uri = resourceUri(resolveUri(base, reference));
    let resolves = false;
    if (uri === rootUri) {
      resolves = fragmentResolves(schema, anchors, reference);
    } else if (Object.hasOwn(validator.schemas, uri)) {
      // One of the draft's meta-schemas, which name only their root, by `$dynamicAnchor`.
      const meta = /** @type {{ $dynamicAnchor?: unknown }} */ (validator.schemas[uri]?.schema);
      resolves = fragmentResolves(meta, new Set([meta.$dynamicAnchor]), reference);
    }
    if (!resolves) {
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
 * Tells whether the fragment of a reference resolves in the resource it addresses: a name must be one
 * of the resource's anchors; a JSON Pointer must lead to a schema through own members and schema
 * positions only, since Ajv would follow an inherited member, or compile a value (a `default`) as a
 * schema.
 *
 * @param {unknown} resource The schema the reference addresses.
 * @param {Set<unknown>} anchors The names that schema declares.
 * @param {string} reference The value of a `$ref`.
 * @returns {boolean} `false` when the fragment names nothing, or something else than a schema.
 */
function fragmentResolves(resource, anchors, reference) {
  const hash = reference.indexOf('#');
  const fragment = decodeURIComponent(hash === -1 ? '' : reference.slice(hash + 1));
  if (fragment === '') return true;
  if (!fragment.startsWith('/')) return anchors.has(fragment);
  let node = resource;
  /** What `node` is: a schema, or the array or map of schemas a keyword holds. */
  let holds = 'schema';
  for (const escaped of fragment.slice(1).split('/')) {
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
