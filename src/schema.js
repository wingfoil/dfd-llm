/**
 * The Ajv (JSON Schema draft 2020-12) factories of the library and the turning of validator errors
 * into issues. No instance is shared or cached, none prints, and no schema is rewritten before it is
 * compiled. Both factories read only an object's own members, so a JSON object has no member it does
 * not write (`toString`, `constructor`). Internal: the main export does not re-export them.
 *
 * @module dfd-llm/schema
 */

import { Ajv2020 } from 'ajv/dist/2020.js';
import { jsonPointer, sortIssues } from './json.js';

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
  return validator;
}

/**
 * Creates a validator for the library's own schemas (meta-schemas and envelope), in strict mode.
 *
 * @returns {Ajv2020} A new instance.
 */
export function createStrictValidator() {
  return new Ajv2020({
    allErrors: true,
    logger: false,
    strict: true,
    strictTypes: true,
    ownProperties: true,
  });
}

/**
 * What each keyword of the draft 2020-12 vocabularies a call schema may use holds: one subschema, an
 * array or a map of subschemas, or a value that is no schema. `$dynamicRef` and `$dynamicAnchor` are
 * left out (adr-001), as are the keywords of earlier drafts and Ajv's extensions.
 *
 * @type {Map<string, 'schema' | 'array' | 'map' | 'value'>}
 */
const keywordKinds = new Map();
for (const [kind, keywords] of /** @type {const} */ ([
  [
    'schema',
    'additionalProperties contains contentSchema else if items not propertyNames then ' +
      'unevaluatedItems unevaluatedProperties',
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

/** The draft keywords a call schema may not use (adr-001). */
const dynamicKeywords = new Set(['$dynamicAnchor', '$dynamicRef']);

/**
 * Compiles a call file's schema as a root of its own, in a validator of its own, so that two schemas
 * may declare the same `$id`. Throws when the schema does not compile, or when any of its subschemas,
 * referenced or not, uses a keyword a call schema may not use; the error names the keyword.
 *
 * @param {AnySchema} schema The schema.
 * @returns {ValidateFunction} Its validate function.
 */
export function compileCallSchema(schema) {
  checkKeywords(schema, []);
  return createCallSchemaValidator().compile(schema);
}

/**
 * Checks the keywords of a schema and of every subschema it holds. Ajv does not do it: it skips the
 * definitions no reference reaches and admits keywords of its own (`$async`, `nullable`). Values
 * that are not schemas are not read, and a malformed one is left to Ajv's meta-schema.
 *
 * @param {unknown} schema What is at a schema position.
 * @param {string[]} position The pointer segments of that position.
 */
function checkKeywords(schema, position) {
  if (schema === null || typeof schema !== 'object') return;
  for (const [keyword, value] of Object.entries(schema)) {
    const where = `at "${jsonPointer(...position)}"`;
    if (dynamicKeywords.has(keyword)) {
      throw new Error(`keyword "${keyword}" is not supported in a call schema, ${where}`);
    }
    const kind = keywordKinds.get(keyword);
    if (kind === undefined) throw new Error(`strict mode: unknown keyword: "${keyword}" ${where}`);
    if (keyword === '$ref' && typeof value === 'string' && !leadsToSchema(value)) {
      throw new Error(`keyword "$ref": "${value}" does not point to a schema, ${where}`);
    }
    if (kind === 'schema') {
      checkKeywords(value, [...position, keyword]);
    } else if (kind !== 'value' && value !== null && typeof value === 'object') {
      for (const [name, subschema] of Object.entries(value)) {
        checkKeywords(subschema, [...position, keyword, name]);
      }
    }
  }
}

/**
 * Tells whether a reference stays on schema positions: one whose JSON Pointer fragment enters a
 * value (a `default`, an unknown member) would have Ajv compile as a schema what was not checked.
 *
 * @param {string} reference The value of a `$ref`.
 * @returns {boolean} `false` when its fragment is a pointer to something else than a schema.
 */
function leadsToSchema(reference) {
  const hash = reference.indexOf('#');
  const fragment = hash === -1 ? '' : reference.slice(hash + 1);
  if (!fragment.startsWith('/')) return true;
  const tokens = decodeURIComponent(fragment)
    .slice(1)
    .split('/')
    .map((token) => token.replaceAll('~1', '/').replaceAll('~0', '~'));
  for (let index = 0; index < tokens.length; index += 1) {
    const kind = keywordKinds.get(tokens[index]);
    if (kind === undefined || kind === 'value') return false;
    // An array's index or a map's name follows its keyword.
    if (kind !== 'schema' && (index += 1) === tokens.length) return false;
  }
  return true;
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
