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
    '$comment $id $ref $schema $vocabulary const contentEncoding contentMediaType default ' +
      'dependentRequired deprecated description enum examples exclusiveMaximum exclusiveMinimum ' +
      'format maxContains maxItems maxLength maxProperties maximum minContains minItems minLength ' +
      'minProperties minimum multipleOf pattern readOnly required title type uniqueItems writeOnly',
  ],
])) {
  for (const keyword of keywords.split(' ')) keywordKinds.set(keyword, kind);
}

/**
 * The draft keywords a call schema may not use: the dynamic references (adr-001),
 * `unevaluatedProperties` (adr-002) and `$anchor` (adr-004).
 */
const refusedKeywords = new Set([
  '$anchor',
  '$dynamicAnchor',
  '$dynamicRef',
  'unevaluatedProperties',
]);

/** The maps of subschemas where Ajv may read a member named `$id` as an identifier (adr-004). */
const idlessMaps = new Set(['$defs', 'dependentSchemas']);

/** The keywords whose subschemas apply to the same instance as the schema that holds them. */
const inPlaceKeywords = new Set([
  'allOf',
  'anyOf',
  'dependentSchemas',
  'else',
  'if',
  'not',
  'oneOf',
  'then',
]);

/**
 * The only form of a `$ref` (adr-004): `#`, or `#` and a JSON Pointer made of the characters a URI
 * fragment holds unescaped, with `~` only as `~0` or `~1`.
 */
const pointerReference = /^#(?:\/(?:[A-Za-z0-9._!$&'()*+,;=:@?-]|~[01])*)*$/;

/** The URIs a call schema's `$id` may not resolve to: Ajv would find an inherited member (adr-003). */
const inheritedNames = new Set(Object.getOwnPropertyNames(Object.prototype));

/**
 * Compiles a call file's schema as a root of its own, in a validator of its own, so that two schemas
 * may declare the same `$id`. Throws when the schema does not compile, or when any of its subschemas,
 * referenced or not, leaves the call schema language: a keyword or a member name it may not use, an
 * `$id` below the root, a `$ref` that is no JSON Pointer to one of the schema's own subschemas, or a
 * reference cycle that consumes no part of the instance. The error names what it refuses.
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
 * A step from a schema to one that applies to the same instance; a step a `$ref` makes carries it.
 *
 * @typedef {object} InPlaceStep
 * @property {unknown} target The schema the step reaches.
 * @property {string} [reference] The value of the `$ref`.
 * @property {string} [where] The position of the `$ref`.
 */

/**
 * Checks a schema and every subschema it holds before Ajv compiles it. Ajv does not do it: it skips
 * the definitions no reference reaches, admits keywords of its own (`$async`, `nullable`), ignores a
 * member named `__proto__`, follows references through inherited members and fails on some forms of
 * reference. The schema is one resource, its root (adr-003), and refers only within itself
 * (adr-004). Values that are not schemas are not read, and a malformed one is left to Ajv's
 * meta-schema.
 *
 * @param {unknown} schema The schema.
 * @param {Ajv2020} validator The validator that is to compile it.
 */
function checkCallSchema(schema, validator) {
  const { uriResolver } = validator.opts;
  /** @type {Map<unknown, InPlaceStep[]>} The in-place steps out of each schema. */
  const steps = new Map();
  /** @type {{ node: unknown, reference: string, where: string }[]} */
  const references = [];

  /**
   * @param {unknown} node What is at a schema position.
   * @param {string[]} position The pointer segments of that position.
   */
  const visit = (node, position) => {
    if (node === null || typeof node !== 'object') return;
    const where = `at "${jsonPointer(...position)}"`;
    /** @type {InPlaceStep[]} */
    const out = [];
    steps.set(node, out);
    for (const [keyword, value] of Object.entries(node)) {
      /** @param {string} reason Why the keyword's value is refused. */
      const refuse = (reason) => {
        throw new Error(`keyword "${keyword}": ${JSON.stringify(value)} ${reason}, ${where}`);
      };
      if (refusedKeywords.has(keyword)) refuse('is not supported in a call schema');
      const kind = keywordKinds.get(keyword);
      if (kind === undefined) throw new Error(`strict mode: unknown keyword: "${keyword}" ${where}`);
      if ((kind === 'map' || keyword === 'dependentRequired') && isObject(value)) {
        for (const name of idlessMaps.has(keyword) ? ['__proto__', '$id'] : ['__proto__']) {
          if (!Object.hasOwn(value, name)) continue;
          throw new Error(`keyword "${keyword}": member name "${name}" is not supported, ${where}`);
        }
      }
      if (keyword === '$id') {
        if (position.length > 0) refuse('is supported only at the root of a call schema');
        if (typeof value === 'string') {
          const uri = uriResolver.serialize(uriResolver.parse(uriResolver.resolve('', value)));
          if (inheritedNames.has(uri.split('#')[0])) refuse('names a member of Object.prototype');
        }
      }
      if (keyword === '$ref' && typeof value === 'string') {
        if (!pointerReference.test(value)) {
          refuse('is not "#", nor "#" and a JSON Pointer of unescaped URI fragment characters');
        }
        references.push({ node, reference: value, where });
      }
      /** @type {[string[], unknown][]} The subschemas the keyword holds, by position. */
      let held = [];
      if (kind === 'schema') {
        held = [[[keyword], value]];
      } else if (kind !== 'value' && value !== null && typeof value === 'object') {
        held = Object.entries(value).map(([name, subschema]) => [[keyword, name], subschema]);
      }
      for (const [segments, subschema] of held) {
        if (inPlaceKeywords.has(keyword)) out.push({ target: subschema });
        visit(subschema, [...position, ...segments]);
      }
    }
  };

  visit(schema, []);
  for (const { node, reference, where } of references) {
    const target = referenceTarget(schema, reference);
    if (target === undefined) {
      throw new Error(`keyword "$ref": "${reference}" does not resolve to a schema, ${where}`);
    }
    steps.get(node)?.push({ target, reference, where });
  }
  refuseInPlaceCycles(steps);
}

/**
 * Refuses a schema where `$ref`s and in-place subschemas lead back to where they started: validating
 * with it would never move into the instance, and so never end (adr-004).
 *
 * @param {Map<unknown, InPlaceStep[]>} steps The in-place steps out of each schema.
 */
function refuseInPlaceCycles(steps) {
  /** The schemas from which no cycle is reachable. */
  const done = new Set();
  /** @type {InPlaceStep[]} The steps taken to reach the current schema. */
  const path = [];
  /** @type {Map<unknown, number>} For each schema on the path, the number of steps up to it. */
  const open = new Map();

  /** @param {unknown} node A schema that is not on the path. */
  const follow = (node) => {
    if (done.has(node)) return;
    open.set(node, path.length);
    for (const step of steps.get(node) ?? []) {
      path.push(step);
      const from = open.get(step.target);
      if (from !== undefined) {
        // In-place subschemas only go deeper, so a `$ref` is among the steps of the cycle.
        const closing = path.slice(from).findLast(({ reference }) => reference !== undefined);
        throw new Error(
          `keyword "$ref": "${closing?.reference}" closes a reference cycle that consumes no part ` +
            `of the instance, ${closing?.where}`,
        );
      }
      follow(step.target);
      path.pop();
    }
    open.delete(node);
    done.add(node);
  };

  for (const node of steps.keys()) follow(node);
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
 * Finds the schema a reference's JSON Pointer leads to, through own members and schema positions
 * only, since Ajv would follow an inherited member, or compile a value (a `default`) as a schema.
 *
 * @param {unknown} root The schema the reference is written in.
 * @param {string} reference The value of a `$ref`, in the form `pointerReference` admits.
 * @returns {unknown} The schema; `undefined` when the pointer names nothing, or something else.
 */
function referenceTarget(root, reference) {
  let node = root;
  /** What `node` is: a schema, or the array or map of schemas a keyword holds. */
  let holds = 'schema';
  for (const escaped of reference.split('/').slice(1)) {
    const token = escaped.replaceAll('~1', '/').replaceAll('~0', '~');
    if (node === null || typeof node !== 'object' || !Object.hasOwn(node, token)) return undefined;
    const next = holds === 'schema' ? keywordKinds.get(token) : 'schema';
    if (next === undefined || next === 'value') return undefined;
    holds = next;
    node = /** @type {Record<string, unknown>} */ (node)[token];
  }
  return holds === 'schema' && (typeof node === 'boolean' || isObject(node)) ? node : undefined;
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
