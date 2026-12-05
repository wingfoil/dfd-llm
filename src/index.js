/**
 * The main export of `dfd-llm`, the library that owns every dialogue between an application and an
 * LLM agent. It declares the public names of 0.1.0; `createClient` and `checkConfig` reject, and the
 * schema files are not shipped, until the code that implements them arrives.
 *
 * @module dfd-llm
 */

/**
 * One finding about a configuration, an input or an answer.
 *
 * @typedef {object} Issue
 * @property {string} file The file, relative to the configuration directory; `''` when none.
 * @property {string} path A JSON Pointer inside the file; `''` for the whole of it.
 * @property {string} code The code of the finding.
 * @property {'error' | 'warning'} severity Whether it makes the configuration invalid.
 * @property {string} message What was expected.
 */

/** The rejection of a configuration that has at least one issue of severity `error`. */
export class ConfigError extends Error {
  /** @param {Issue[]} issues Every issue found, warnings included. */
  constructor(issues) {
    super('dfd-llm: the configuration is not valid');
    /** @type {Issue[]} */
    this.issues = issues;
  }
}

/** The rejection of a call id the configuration does not hold. */
export class UnknownCallError extends Error {
  /** @param {string} callId The id asked for. */
  constructor(callId) {
    super(`dfd-llm: unknown call id: ${callId}`);
    /** @type {string} */
    this.callId = callId;
  }
}

// `import.meta.dirname` is typed by `@types/node`, which is not a dependency.
const sourceDirectory = /** @type {ImportMeta & { dirname: string }} */ (import.meta).dirname;
const packageDirectory = sourceDirectory.slice(0, -'src'.length);

/**
 * The absolute path of the JSON Schema of `dfd-llm.yaml`.
 *
 * @type {string}
 */
export const configSchemaPath = `${packageDirectory}schemas/config.schema.json`;

/**
 * The absolute path of the JSON Schema of a call file.
 *
 * @type {string}
 */
export const callSchemaPath = `${packageDirectory}schemas/call.schema.json`;

/**
 * Loads and checks a configuration directory and returns its client. Not implemented yet.
 *
 * @param {string} configDir The configuration directory.
 * @param {object} [options] The client's options.
 * @returns {Promise<never>} A rejection.
 */
export async function createClient(configDir, options) {
  throw new Error('dfd-llm: createClient is not implemented yet');
}

/**
 * Checks the form of a configuration directory. Not implemented yet.
 *
 * @param {string} configDir The configuration directory.
 * @param {object} [options] The check's options.
 * @returns {Promise<never>} A rejection.
 */
export async function checkConfig(configDir, options) {
  throw new Error('dfd-llm: checkConfig is not implemented yet');
}
