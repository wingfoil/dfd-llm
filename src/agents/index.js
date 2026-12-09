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

const probeTimeoutMs = 10_000;
const versionPattern = /\d+\.\d+\.\d+/;

/**
 * Creates the holder of the availability of the configured agents. Each agent is probed once, on
 * first need.
 *
 * @param {object} holder What the registry works for.
 * @param {{ agents: AgentEntry[] }} holder.config The configuration.
 * @param {Transport} [holder.transport] The transport the probe runs through.
 * @returns {{ probe: (agent: AgentEntry) => Promise<Availability>, resolve: (request?: { options?: Choice, override?: Choice }) => Promise<Resolution> }} The registry.
 */
export function createAgentRegistry({ config, transport = defaultTransport }) {
  /** @type {Map<string, Promise<Availability>>} */
  const probes = new Map();

  /**
   * Runs `<executable> --version` in a new empty temporary directory.
   *
   * @param {AgentEntry} agent The agent.
   * @returns {Promise<Availability>} What it found.
   */
  async function run(agent) {
    // Codex is unavailable in 0.1.0, with no probe.
    if (agent.id !== 'claude-code') return { available: false, detectedVersion: null, reason: 'not-found' };
    try {
      const result = await withRunDirectory((cwd) => transport({
        agent: agent.id, executable: agent.executable, args: ['--version'], stdin: '', cwd, timeoutMs: probeTimeoutMs,
      }));
      if (result.timedOut || result.exitCode !== 0) {
        return { available: false, detectedVersion: null, reason: 'no-version' };
      }
      return { available: true, detectedVersion: versionPattern.exec(result.stdout)?.[0] ?? null };
    } catch {
      // The transport rejects only when the process cannot be started.
      return { available: false, detectedVersion: null, reason: 'not-found' };
    }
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
   * Resolves the agent and model of a call by the static rules of § 7.2; a named agent, or the agent
   * of a named model, is never replaced.
   *
   * @param {{ options?: Choice, override?: Choice }} [request] The call's options and override.
   * @returns {Promise<Resolution>} The resolution.
   */
  async function resolve({ options = {}, override = {} } = {}) {
    const { agents } = config;
    const namedAgent = override.agent ?? options.agent;
    const named = namedAgent !== undefined || override.model !== undefined || options.model !== undefined;

    /** @type {AgentEntry | undefined} */
    let entry;
    if (namedAgent !== undefined) {
      entry = agents.find(({ id }) => id === namedAgent);
      if (entry === undefined) return { code: 'agent-unknown' };
    } else if (named) {
      [entry] = agents;
    }

    if (entry === undefined) {
      for (const agent of agents) {
        // eslint-disable-next-line no-await-in-loop -- the first available agent wins, in order.
        const found = await probe(agent);
        if (found.available) return resolved(agent, agent['default-model'], found);
      }
      [entry] = agents;
    }
    const model = modelOf(entry, options, override);
    if (model === undefined) return { code: 'model-unknown' };
    return resolved(entry, model, await probe(entry));
  }

  return { probe, resolve };
}
