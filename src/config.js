/**
 * The form check of a configuration directory: steps 1 to 11 of the specification's § 5.1, step 11
 * being the version warning. Internal: the main export re-exports `checkConfig` only.
 *
 * @module dfd-llm/config
 */

import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'yaml';
import { createAgentRegistry } from './agents/index.js';
import { checkAnswerValue } from './answer.js';
import { compareCodeUnits, jsonPointer, sortIssues } from './json.js';
import { compileCallSchema, createStrictValidator, errorsToIssues } from './schema.js';

/** @typedef {import('./index.js').Issue} Issue */
/** @typedef {Record<string, any>} Json A parsed JSON object, whose members are checked by its meta-schema. */

const configFile = 'dfd-llm.yaml';
const callsDirectory = 'calls';
const yamlSuffix = '.yaml';
/** The error codes of a file or directory that is not there. */
const missingCodes = new Set(['ENOENT', 'ENOTDIR']);

/** The schemas of a call, each as a root of its own, with the place of each in the call file. */
const callSchemaPlaces = [
  ['input', 'state'],
  ['input', 'parameters'],
  ['result', 'schema'],
  ['result', 'state'],
  ['error', 'schema'],
];

/**
 * Builds an issue of severity `error`.
 *
 * @param {string} file The file, relative to the configuration directory.
 * @param {string} path The JSON Pointer inside it.
 * @param {string} code The code.
 * @param {string} message What was expected.
 * @returns {Issue} The issue.
 */
function issueOf(file, path, code, message) {
  return { file, path, code, severity: 'error', message };
}

/**
 * Runs the form check, steps 1 to 11.
 *
 * @param {string} configDir The configuration directory.
 * @param {object} [options] The check's options.
 * @param {import('./transport.js').Transport} [options.transport] The transport the version probe runs through.
 * @returns {Promise<Issue[]>} The issues, sorted; `[]` when the form is valid.
 */
export async function checkConfigForm(configDir, options = {}) {
  return (await inspectConfig(configDir, options)).issues;
}

/**
 * Runs the form check and keeps the registry of agents it probed, so that the holder's later
 * availability and resolution requests reuse those probes (§ 7.2).
 *
 * @param {string} configDir The configuration directory.
 * @param {object} [options] The check's options.
 * @param {import('./transport.js').Transport} [options.transport] The transport the version probe runs through.
 * @returns {Promise<{ issues: Issue[], registry?: import('./agents/index.js').AgentRegistry }>} The
 *   issues, sorted, and the registry; none when step 11 did not run.
 */
export async function inspectConfig(configDir, { transport } = {}) {
  const text = await readText(join(configDir, configFile));
  if (text === undefined) {
    return { issues: [issueOf(configFile, '', 'config-missing', `expected ${configFile} in the configuration directory`)] };
  }

  const validators = createStrictValidator();
  const matchesConfig = validators.compile(await readSchema('config.schema.json'));
  const matchesCall = validators.compile(await readSchema('call.schema.json'));

  /** @type {Issue[]} */
  const issues = [];
  const config = parseYaml(configFile, text, issues);
  const configState = config.parsed ? checkConfigFile(config.value, matchesConfig, issues) : 'invalid';
  // Step 11 runs only when steps 1 to 3 passed: the configuration file gave no issue.
  const stepsPassed = configState !== 'invalid' && issues.length === 0;

  const names = await listCalls(configDir);
  const callIds = new Set(names.map((name) => name.slice(0, -yamlSuffix.length)));
  for (const name of names) {
    const file = `${callsDirectory}/${name}`;
    const source = await readText(join(configDir, callsDirectory, name));
    if (source === undefined) continue;
    const call = parseYaml(file, source, issues);
    if (!call.parsed) continue;
    checkCallFile(file, name.slice(0, -yamlSuffix.length), call.value, matchesCall, configState, issues);
  }

  if (configState !== 'invalid') checkSessions(configState.sessions, callIds, issues);
  if (names.length === 0) {
    issues.push(issueOf(configFile, '', 'no-calls', `expected at least one ${callsDirectory}/*${yamlSuffix} file`));
  }
  /** @type {import('./agents/index.js').AgentRegistry | undefined} */
  let registry;
  if (stepsPassed) {
    registry = createAgentRegistry({ config: { agents: configState.agents }, transport });
    await checkAgentVersions(configState.agents, registry, issues);
  }
  return { issues: sortIssues(issues), registry };
}

/**
 * Step 11: a Claude Code found whose detected version differs from the configured one is a warning.
 * An agent not found, or whose probe fails, gives no issue. No token is spent.
 *
 * @param {Json[]} agents The agents of the form-valid configuration.
 * @param {import('./agents/index.js').AgentRegistry} registry The registry that probes them.
 * @param {Issue[]} issues Receives `agent-version-differs`.
 */
async function checkAgentVersions(agents, registry, issues) {
  for (const [index, agent] of agents.entries()) {
    // eslint-disable-next-line no-await-in-loop -- one probe at a time keeps the order.
    const { available, detectedVersion } = await registry.probe(agent);
    if (available && detectedVersion !== agent.version) {
      issues.push({
        file: configFile,
        path: jsonPointer('agents', index, 'version'),
        code: 'agent-version-differs',
        severity: 'warning',
        message: `expected the detected version of ${agent.id} to be ${agent.version}, found ${detectedVersion}`,
      });
    }
  }
}

/**
 * Reads a meta-schema the package ships.
 *
 * @param {string} name The file's name in `schemas/`.
 * @returns {Promise<Json>} The schema.
 */
async function readSchema(name) {
  const path = new URL(`../schemas/${name}`, import.meta.url);
  return JSON.parse(await readFile(path, 'utf8'));
}

/**
 * Reads a file as UTF-8, `\r\n` read as `\n`.
 *
 * @param {string} path The file.
 * @returns {Promise<string | undefined>} Its text; `undefined` when the file or a directory of its
 *   path is missing. Any other error rejects.
 */
async function readText(path) {
  try {
    return (await readFile(path, 'utf8')).replaceAll('\r\n', '\n');
  } catch (error) {
    if (missingCodes.has(/** @type {NodeJS.ErrnoException} */ (error).code ?? '')) return undefined;
    throw error;
  }
}

/**
 * Lists the call files: the files of `calls/` whose name ends in `.yaml`, sorted by code unit.
 *
 * @param {string} configDir The configuration directory.
 * @returns {Promise<string[]>} Their names; `[]` when `calls/` is missing.
 */
async function listCalls(configDir) {
  const directory = join(configDir, callsDirectory);
  /** @type {import('node:fs').Dirent[]} */
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (missingCodes.has(/** @type {NodeJS.ErrnoException} */ (error).code ?? '')) return [];
    throw error;
  }
  const candidates = entries
    .filter((entry) => entry.name.endsWith(yamlSuffix))
    .sort((first, second) => compareCodeUnits(first.name, second.name));
  const names = [];
  for (const entry of candidates) {
    if (entry.isFile() || (entry.isSymbolicLink() && (await isFile(join(directory, entry.name))))) {
      names.push(entry.name);
    }
  }
  return names;
}

/**
 * Tells whether a path leads to a file.
 *
 * @param {string} path The path.
 * @returns {Promise<boolean>} `false` when it leads to nothing or to another kind of entry; any
 *   error other than a missing path rejects.
 */
async function isFile(path) {
  try {
    return (await stat(path)).isFile();
  } catch (error) {
    if (missingCodes.has(/** @type {NodeJS.ErrnoException} */ (error).code ?? '')) return false;
    throw error;
  }
}

/**
 * Parses a YAML text; a duplicate key is an error, and nothing is printed.
 *
 * @param {string} file The file, for the issue.
 * @param {string} text The text.
 * @param {Issue[]} issues Receives `yaml-invalid`.
 * @returns {{ parsed: true, value: unknown } | { parsed: false }} The value, or its failure.
 */
function parseYaml(file, text, issues) {
  try {
    return { parsed: true, value: parse(text, { logLevel: 'error', uniqueKeys: true }) };
  } catch {
    // The parser's own message names positions of its own; the contract is the code.
    issues.push(issueOf(file, '', 'yaml-invalid', 'expected the file to be valid YAML'));
    return { parsed: false };
  }
}

/**
 * Steps 2 and 3: the configuration's form, then its default models.
 *
 * @param {unknown} value The parsed configuration.
 * @param {import('ajv/dist/2020.js').ValidateFunction} matches Its meta-schema.
 * @param {Issue[]} issues Receives the issues.
 * @returns {Json | 'invalid'} The configuration when it matches its meta-schema, else `'invalid'`.
 */
function checkConfigFile(value, matches, issues) {
  if (!matches(value)) {
    issues.push(...errorsToIssues(matches.errors, { file: configFile, pointer: '' }));
    return 'invalid';
  }
  const config = /** @type {Json} */ (value);
  /** @type {Json[]} */
  const agents = config.agents;
  /** @type {Json[]} */
  const sessions = config.sessions ?? [];
  // Step 2 ends with the repeated session id, which no meta-schema can compare by member; step 3
  // and the checks that need a form-valid configuration come only after it.
  const before = issues.length;
  reportDuplicates(sessions.map((session) => session.id), (index) => jsonPointer('sessions', index, 'id'), 'session', issues);
  if (issues.length > before) return 'invalid';
  agents.forEach((agent, index) => {
    if (!agent.models.includes(agent['default-model'])) {
      issues.push(
        issueOf(configFile, jsonPointer('agents', index, 'default-model'), 'model-unknown',
          `expected one of the models of ${agent.id}: ${agent.models.join(', ')}`),
      );
    }
  });
  return config;
}

/**
 * Reports each repeated id of a list that the meta-schema cannot compare by member.
 *
 * @param {string[]} ids The ids, in order.
 * @param {(index: number) => string} pointerOf The pointer of the id at an index.
 * @param {string} what What the ids name.
 * @param {Issue[]} issues Receives `form-invalid`.
 */
function reportDuplicates(ids, pointerOf, what, issues) {
  const seen = new Set();
  ids.forEach((id, index) => {
    if (seen.has(id)) {
      issues.push(issueOf(configFile, pointerOf(index), 'form-invalid', `expected each ${what} id at most once: ${id}`));
    }
    seen.add(id);
  });
}

/**
 * Finds what in a parsed YAML value is not JSON: a cycle (an alias of an ancestor), a number that is
 * not finite, or a value that is no string, boolean, null, array or plain object.
 *
 * @param {unknown} value The value.
 * @param {(string | number)[]} segments Its JSON Pointer segments.
 * @param {{ path: string, message: string }[]} found Receives one entry per defect.
 * @param {Set<unknown>} [ancestors] The collections being walked.
 * @param {WeakSet<object>} [clean] The collections already walked without a defect.
 */
function findNonJson(value, segments, found, ancestors = new Set(), clean = new WeakSet()) {
  const defect = (/** @type {string} */ message) => found.push({ path: jsonPointer(...segments), message });
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) defect('expected a JSON number, not a value that is not finite');
    return;
  }
  if (typeof value !== 'object') {
    defect(`expected a JSON value, not ${typeof value}`);
    return;
  }
  if (ancestors.has(value)) {
    defect('expected a JSON value, not a value that contains itself');
    return;
  }
  if (clean.has(value)) return;
  const before = found.length;
  ancestors.add(value);
  if (Array.isArray(value)) {
    value.forEach((item, index) => findNonJson(item, [...segments, index], found, ancestors, clean));
  } else {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      defect('expected a JSON value, not an object of another kind');
    } else {
      for (const key of Object.keys(value)) {
        findNonJson(/** @type {Record<string, unknown>} */ (value)[key], [...segments, key], found, ancestors, clean);
      }
    }
  }
  ancestors.delete(value);
  if (found.length === before) clean.add(value);
}

/**
 * Checks that a value is JSON before a validator sees it.
 *
 * @param {string} file The call file.
 * @param {unknown} value The value.
 * @param {(string | number)[]} segments Its pointer segments in the file.
 * @param {string} code The code of the issues.
 * @param {Issue[]} issues Receives one issue per defect.
 * @returns {boolean} Whether the value is JSON.
 */
function checkJson(file, value, segments, code, issues) {
  /** @type {{ path: string, message: string }[]} */
  const found = [];
  findNonJson(value, segments, found);
  for (const { path, message } of found) issues.push(issueOf(file, path, code, message));
  return found.length === 0;
}

/**
 * Steps 4 to 8 for one call file; a step that an earlier step of the same file failed is skipped.
 *
 * @param {string} file The file, relative to the configuration directory.
 * @param {string} baseName The file's name without `.yaml`.
 * @param {unknown} value The parsed call file.
 * @param {import('ajv/dist/2020.js').ValidateFunction} matches Its meta-schema.
 * @param {Json | 'invalid'} config The configuration, when it matched its meta-schema.
 * @param {Issue[]} issues Receives the issues.
 */
function checkCallFile(file, baseName, value, matches, config, issues) {
  if (!matches(value)) {
    issues.push(...errorsToIssues(matches.errors, { file, pointer: '' }));
    return;
  }
  const call = /** @type {Json} */ (value);
  if (call.id !== baseName) {
    issues.push(issueOf(file, '/id', 'id-mismatch', `expected the id "${baseName}", the file's base name`));
    return;
  }

  /** @type {Map<string, import('ajv/dist/2020.js').ValidateFunction>} */
  const compiled = new Map();
  let compiles = true;
  for (const place of callSchemaPlaces) {
    const schema = call[place[0]][place[1]];
    if (schema === undefined) continue;
    if (!checkJson(file, schema, place, 'schema-invalid', issues)) {
      compiles = false;
      continue;
    }
    try {
      compiled.set(place.join('.'), compileCallSchema(schema));
    } catch (error) {
      compiles = false;
      issues.push(issueOf(file, jsonPointer(...place), 'schema-invalid', error instanceof Error ? error.message : String(error)));
    }
  }
  if (!compiles) return;

  const before = issues.length;
  checkErrorDefault(file, call, /** @type {import('ajv/dist/2020.js').ValidateFunction} */ (compiled.get('error.schema')), issues);
  if (issues.length > before) return;

  checkExamples(file, call, compiled, issues);
  if (issues.length > before) return;

  if (config !== 'invalid') checkOptions(file, call, config, issues);
}

/**
 * Step 6: `error.default` matches `error.schema`.
 *
 * @param {string} file The call file.
 * @param {Json} call The call.
 * @param {import('ajv/dist/2020.js').ValidateFunction} validate The compiled `error.schema`.
 * @param {Issue[]} issues Receives `default-error-invalid`.
 */
function checkErrorDefault(file, call, validate, issues) {
  if (!checkJson(file, call.error.default, ['error', 'default'], 'default-error-invalid', issues)) return;
  if (validate(call.error.default)) return;
  const found = errorsToIssues(validate.errors, { file, pointer: '/error/default' });
  issues.push(...found.map((issue) => ({ ...issue, code: 'default-error-invalid' })));
}

/**
 * Step 7: each example's input against `input`, its output against the answer check.
 *
 * @param {string} file The call file.
 * @param {Json} call The call.
 * @param {Map<string, import('ajv/dist/2020.js').ValidateFunction>} compiled The compiled schemas.
 * @param {Issue[]} issues Receives `example-invalid`.
 */
function checkExamples(file, call, compiled, issues) {
  /** @type {Json[]} */
  const examples = call.examples ?? [];
  examples.forEach((example, index) => {
    const prefix = jsonPointer('examples', index);
    for (const name of ['state', 'parameters']) {
      const validate = /** @type {import('ajv/dist/2020.js').ValidateFunction} */ (compiled.get(`input.${name}`));
      if (!checkJson(file, example.input[name], ['examples', index, 'input', name], 'example-invalid', issues)) continue;
      if (!validate(example.input[name])) {
        issues.push(...asExampleIssues(errorsToIssues(validate.errors, { file, pointer: `${prefix}/input/${name}` })));
      }
    }
    if (!checkJson(file, example.output, ['examples', index, 'output'], 'example-invalid', issues)) return;
    const answer = checkAnswerValue(example.output, /** @type {import('./answer.js').AnswerSchemas} */ (call));
    if (answer.code === 'response-invalid') {
      issues.push(...asExampleIssues(answer.issues.map((found) => ({ ...found, file, path: `${prefix}/output${found.path}` }))));
    }
  });
}

/**
 * Gives issues the code `example-invalid`.
 *
 * @param {Issue[]} found The issues.
 * @returns {Issue[]} The same issues, recoded.
 */
function asExampleIssues(found) {
  return found.map((issue) => ({ ...issue, code: 'example-invalid' }));
}

/**
 * Step 8: `options.agent` is configured, and `options.model` is one of its agent's models.
 *
 * @param {string} file The call file.
 * @param {Json} call The call.
 * @param {Json} config The configuration.
 * @param {Issue[]} issues Receives `agent-unknown` and `model-unknown`.
 */
function checkOptions(file, call, config, issues) {
  const options = call.options ?? {};
  /** @type {Json[]} */
  const agents = config.agents;
  const agent = options.agent === undefined ? agents[0] : agents.find(({ id }) => id === options.agent);
  if (agent === undefined) {
    issues.push(issueOf(file, '/options/agent', 'agent-unknown', `expected one of the configured agents: ${agents.map(({ id }) => id).join(', ')}`));
    return;
  }
  if (options.model !== undefined && !agent.models.includes(options.model)) {
    issues.push(issueOf(file, '/options/model', 'model-unknown', `expected one of the models of ${agent.id}: ${agent.models.join(', ')}`));
  }
}

/**
 * Step 9: each call a session group names is a call, and is in one group only.
 *
 * @param {Json[] | undefined} sessions The groups.
 * @param {Set<string>} callIds The ids of the call files found.
 * @param {Issue[]} issues Receives `session-call-unknown` and `session-call-duplicate`.
 */
function checkSessions(sessions, callIds, issues) {
  /** @type {Map<string, number>} The first group of each call. */
  const groupOf = new Map();
  (sessions ?? []).forEach((session, group) => {
    /** @type {string[]} */
    const calls = session.calls;
    calls.forEach((callId, index) => {
      const path = jsonPointer('sessions', group, 'calls', index);
      if (!callIds.has(callId)) {
        issues.push(issueOf(configFile, path, 'session-call-unknown', `expected the id of a call file: ${callId}`));
      }
      if (groupOf.has(callId) && groupOf.get(callId) !== group) {
        issues.push(issueOf(configFile, path, 'session-call-duplicate', `expected ${callId} in one group only`));
      } else if (!groupOf.has(callId)) {
        groupOf.set(callId, group);
      }
    });
  });
}
