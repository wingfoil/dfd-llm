/**
 * Which agents are available, their detected version, and which agent and model a call resolves to
 * (spec § 7.2). Internal: no contract of its own. Nothing here prints.
 *
 * @module dfd-llm/agents
 */

import { defaultTransport, withRunDirectory } from '../transport.js';

/** @typedef {import('../transport.js').Transport} Transport */
/** @typedef {Record<string, any>} AgentEntry One entry of `agents` in `dfd-llm.yaml`. */

/**
 * What the probe of an agent found.
 *
 * @typedef {object} Availability
 * @property {boolean} available Whether the agent can be run.
 * @property {string | null} detectedVersion The version the probe printed; `null` when none.
 * @property {string} [reason] `not-found` or `no-version`: why it is unavailable.
 */

/**
 * The agent and model a call resolves to, or the code that makes it invalid.
 *
 * @typedef {object} Resolution
 * @property {string} [agent] The agent's id.
 * @property {string} [model] The model.
 * @property {boolean} [available] Whether the agent is available.
 * @property {string} [reason] Why it is unavailable.
 * @property {string | null} [detectedVersion] Its detected version.
 * @property {string} [code] `model-unknown` or `agent-unknown` when the call is invalid.
 */

/**
 * A call's agent and model choices.
 *
 * @typedef {object} Choice
 * @property {string} [agent] The agent's id.
 * @property {string} [model] The model.
 */

/**
 * What the static check of a call's agent and model found.
 *
 * @typedef {object} Validation
 * @property {string} [code] `agent-unknown` or `model-unknown` when the call is invalid.
 * @property {AgentEntry} [agent] The agent the call names, or the first, when it names a model only.
 * @property {string} [model] The model it names, or the agent's default.
 */

/**
 * The holder of the availability of the configured agents.
 *
 * @typedef {object} AgentRegistry
 * @property {(agent: AgentEntry) => Promise<Availability>} probe Probes an agent, once per registry.
 * @property {(request?: { options?: Choice, override?: Choice }) => Validation} validate Checks the
 *   names of a call with no I/O.
 * @property {(request?: { options?: Choice, override?: Choice }) => Promise<Resolution>} resolve
 *   Resolves a call's agent and model.
 */

const probeTimeoutMs = 10_000;
const versionPattern = /\d+\.\d+\.\d+/;
/** The error codes of an executable that is not there. */
const notFoundCodes = new Set(['ENOENT', 'ENOTDIR']);

/**
 * Creates the holder of the availability of the configured agents. Each agent is probed once, on
 * first need.
 *
 * @param {object} holder What the registry works for.
 * @param {{ agents: AgentEntry[] }} holder.config The configuration.
 * @param {Transport} [holder.transport] The transport the probe runs through.
 * @returns {AgentRegistry} The registry.
 */
export function createAgentRegistry({ config, transport = defaultTransport }) {
  /** @type {Map<string, Promise<Availability>>} */
  const probes = new Map();

  /**
   * Runs `<executable> --version` in a new empty temporary directory. Only a failure to find the
   * executable is `not-found`; any other rejection, the directory's preparation included, is kept.
   *
   * @param {AgentEntry} agent The agent.
   * @returns {Promise<Availability>} What it found.
   */
  async function run(agent) {
    // Codex is unavailable in 0.1.0, with no probe.
    if (agent.id !== 'claude-code') return { available: false, detectedVersion: null, reason: 'not-found' };
    const result = await withRunDirectory(async (cwd) => {
      try {
        return await transport({
          agent: agent.id, executable: agent.executable, args: ['--version'], stdin: '', cwd, timeoutMs: probeTimeoutMs,
        });
      } catch (error) {
        // The transport rejects when the process cannot be started.
        if (notFoundCodes.has(/** @type {NodeJS.ErrnoException} */ (error).code ?? '')) return undefined;
        throw error;
      }
    });
    if (result === undefined) return { available: false, detectedVersion: null, reason: 'not-found' };
    if (result.timedOut || result.exitCode !== 0) {
      return { available: false, detectedVersion: null, reason: 'no-version' };
    }
    return { available: true, detectedVersion: versionPattern.exec(result.stdout)?.[0] ?? null };
  }

  /**
   * Probes an agent, once per registry.
   *
   * @param {AgentEntry} agent The agent.
   * @returns {Promise<Availability>} Its availability and detected version.
   */
  function probe(agent) {
    let found = probes.get(agent.id);
    if (found === undefined) {
      found = run(agent);
      probes.set(agent.id, found);
    }
    return found;
  }

  /**
   * @param {AgentEntry} agent The agent.
   * @param {Choice} options The call's options.
   * @param {Choice} override The call's override.
   * @returns {string | undefined} Its model; `undefined` when `override.model` is not one of its.
   */
  function modelOf(agent, options, override) {
    if (override.model !== undefined) return agent.models.includes(override.model) ? override.model : undefined;
    return options.model !== undefined && agent.models.includes(options.model) ? options.model : agent['default-model'];
  }

  /**
   * @param {AgentEntry} agent The agent.
   * @param {string} model Its model.
   * @param {Availability} found Its availability.
   * @returns {Resolution} The resolution.
   */
  function resolved(agent, model, found) {
    return found.available
      ? { agent: agent.id, model, available: true, detectedVersion: found.detectedVersion }
      : { agent: agent.id, model, available: false, reason: found.reason, detectedVersion: null };
  }

  /**
   * Checks the agent and model a call names by the static rules of § 7.2, with no probe and no I/O.
   * Without a named agent or model, the agent is not known until the probes have run.
   *
   * @param {{ options?: Choice, override?: Choice }} [request] The call's options and override.
   * @returns {Validation} The code that makes the call invalid; else the agent and model it names,
   *   none when it names neither.
   */
  function validate({ options = {}, override = {} } = {}) {
    const namedAgent = override.agent ?? options.agent;
    const named = namedAgent !== undefined || override.model !== undefined || options.model !== undefined;
    if (!named) return {};
    const entry = namedAgent === undefined ? config.agents[0] : config.agents.find(({ id }) => id === namedAgent);
    if (entry === undefined) return { code: 'agent-unknown' };
    const model = modelOf(entry, options, override);
    return model === undefined ? { code: 'model-unknown' } : { agent: entry, model };
  }

  /**
   * Resolves the agent and model of a call by the static rules of § 7.2; a named agent, or the agent
   * of a named model, is never replaced.
   *
   * @param {{ options?: Choice, override?: Choice }} [request] The call's options and override.
   * @returns {Promise<Resolution>} The resolution.
   */
  async function resolve(request = {}) {
    const checked = validate(request);
    if (checked.code !== undefined) return { code: checked.code };
    if (checked.agent !== undefined && checked.model !== undefined) {
      return resolved(checked.agent, checked.model, await probe(checked.agent));
    }
    for (const agent of config.agents) {
      // eslint-disable-next-line no-await-in-loop -- the first available agent wins, in order.
      const found = await probe(agent);
      if (found.available) return resolved(agent, agent['default-model'], found);
    }
    const [first] = config.agents;
    return resolved(first, first['default-model'], await probe(first));
  }

  return { probe, validate, resolve };
}
