/**
 * The Ajv (JSON Schema draft 2020-12) factories of the library and the turning of validator errors
 * into issues. No instance is shared or cached, none prints, and no schema is rewritten before it is
 * compiled. Internal: the main export does not re-export them.
 *
 * @module dfd-llm/schema
 */

import { Ajv2020 } from 'ajv/dist/2020.js';
import { sortIssues } from './json.js';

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
  return new Ajv2020({ allErrors: true, logger: false, strict: true, strictTypes: true });
}

/**
 * Compiles a call file's schema as a root of its own, in a validator of its own, so that two schemas
 * may declare the same `$id`. Throws Ajv's error when the schema does not compile.
 *
 * @param {AnySchema} schema The schema.
 * @returns {ValidateFunction} Its validate function.
 */
export function compileCallSchema(schema) {
  return createCallSchemaValidator().compile(schema);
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
