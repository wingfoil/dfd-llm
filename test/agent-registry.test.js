import assert from 'node:assert/strict';
import { readdir, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname } from 'node:path';
import { test } from 'node:test';
import { createAgentRegistry } from '../src/agents/index.js';
import { recordedVersionTransport, versionProbeFailures } from './fixtures/version-transport.js';

const claude = {
  id: 'claude-code',
  executable: 'fixture-claude',
  version: '2.1.334',
  models: ['sonnet', 'opus'],
  'default-model': 'sonnet',
};
const codex = {
  id: 'codex',
  executable: 'fixture-codex',
  version: '0.171.0',
  models: ['terra', 'opus'],
  'default-model': 'terra',
};

function makeRegistry(agents, reply = recordedVersionTransport) {
  const invocations = [];
  const registry = createAgentRegistry({
    config: { format: 1, version: 'test-version', agents },
    async transport(invocation) {
      invocations.push(invocation);
      return reply(invocation);
    },
  });
  return { registry, invocations };
}

function assertResolution(result, { reason, ...expected }) {
  const { agent, model, available } = result;
  assert.deepEqual({ agent, model, available }, expected);
  if (!available) assert.equal(result.reason, reason);
}

test('probes on first need with only --version, empty stdin and a new empty temp directory', async () => {
  async function inspectInvocation({ cwd, ...invocation }) {
    assert.deepEqual(invocation, {
      agent: 'claude-code', executable: 'fixture-claude', args: ['--version'], stdin: '', timeoutMs: 10_000,
    });
    assert.equal(await realpath(dirname(cwd)), await realpath(tmpdir()));
    assert.deepEqual(await readdir(cwd), []);
    return recordedVersionTransport();
  }

  const first = makeRegistry([claude], inspectInvocation);
  const second = makeRegistry([claude], inspectInvocation);
  assert.deepEqual(first.invocations, []);
  assert.deepEqual(second.invocations, []);

  for (const { registry, invocations } of [first, second]) {
    const { available, detectedVersion } = await registry.probe(claude);
    assert.deepEqual({ available, detectedVersion }, { available: true, detectedVersion: '2.1.334' });
    assert.equal(invocations.length, 1);
  }
  assert.notEqual(first.invocations[0].cwd, second.invocations[0].cwd);
});

test('uses the first version in stdout and keeps an agent with a different configured version available', async () => {
  const agent = { ...claude, version: '2.1.300' };
  const { registry } = makeRegistry([agent], async () => {
    const recorded = await recordedVersionTransport();
    return { ...recorded, stdout: `version: ${recorded.stdout}build: 4.5.6\n`, stderr: '7.8.9\n' };
  });

  const { available, detectedVersion } = await registry.probe(agent);
  assert.deepEqual({ available, detectedVersion }, { available: true, detectedVersion: '2.1.334' });
});

test('keeps an agent available with a null version when successful stdout contains none', async () => {
  const { registry } = makeRegistry([claude], async () => ({
    ...await recordedVersionTransport(), stdout: 'Claude Code\n', stderr: '9.8.7\n',
  }));

  const { available, detectedVersion } = await registry.probe(claude);
  assert.deepEqual({ available, detectedVersion }, { available: true, detectedVersion: null });
});

for (const { name, reason, reply } of versionProbeFailures) {
  test(`caches unavailability when ${name}`, async () => {
    const { registry, invocations } = makeRegistry([claude], reply);

    for (let need = 0; need < 2; need += 1) {
      const { available, detectedVersion, reason: actualReason } = await registry.probe(claude);
      assert.deepEqual({ available, detectedVersion, reason: actualReason }, {
        available: false, detectedVersion: null, reason,
      });
    }
    assert.equal(invocations.length, 1);
  });
}

test('reports Codex as unavailable with no detected version and no probe in 0.1.0', async () => {
  const { registry, invocations } = makeRegistry([codex]);

  const { available, detectedVersion } = await registry.probe(codex);
  assert.deepEqual({ available, detectedVersion }, { available: false, detectedVersion: null });
  assert.deepEqual(invocations, []);
});

test('shares one successful probe across simultaneous and later needs of an agent', async () => {
  const { registry, invocations } = makeRegistry([claude]);

  const [first, resolution] = await Promise.all([registry.probe(claude), registry.resolve({})]);
  const later = await registry.probe(claude);

  assert.equal(first.available, true);
  assert.equal(later.available, true);
  assert.equal(later.detectedVersion, '2.1.334');
  assertResolution(resolution, { agent: 'claude-code', model: 'sonnet', available: true });
  assert.equal(invocations.length, 1);
});

for (const agents of [[claude, codex], [codex, claude]]) {
  test(`selects the first available agent and its default with ${agents[0].id} first`, async () => {
    const { registry, invocations } = makeRegistry(agents);

    const result = await registry.resolve({});

    assertResolution(result, { agent: 'claude-code', model: 'sonnet', available: true });
    assert.deepEqual(invocations.map(({ agent }) => agent), ['claude-code']);
  });
}

for (const [description, request] of [
  ['configured model', { options: { model: 'opus' } }],
  ['override model', { override: { model: 'opus' } }],
  ['configured agent', { options: { agent: 'codex', model: 'opus' } }],
  ['override agent', { options: { agent: 'claude-code', model: 'opus' }, override: { agent: 'codex' } }],
]) {
  test(`does not fall back from the unavailable agent selected by the ${description}`, async () => {
    const agents = request.options?.agent || request.override?.agent ? [claude, codex] : [codex, claude];
    const { registry, invocations } = makeRegistry(agents);

    const result = await registry.resolve(request);

    assertResolution(result, { agent: 'codex', model: 'opus', available: false, reason: 'not-found' });
    assert.deepEqual(invocations, []);
  });
}

test('reports the first configured agent and its reason when no agent is available or named', async () => {
  const nonzero = async () => ({ ...await recordedVersionTransport(), exitCode: 1 });
  const { registry, invocations } = makeRegistry([codex, claude], nonzero);

  const result = await registry.resolve({});

  assertResolution(result, { agent: 'codex', model: 'terra', available: false, reason: 'not-found' });
  assert.deepEqual(invocations.map(({ agent }) => agent), ['claude-code']);
});

for (const [description, request, model] of [
  ['its configured model', { options: { agent: 'claude-code', model: 'opus' } }, 'opus'],
  ['an override model on its configured agent', {
    options: { agent: 'claude-code', model: 'sonnet' }, override: { model: 'opus' },
  }, 'opus'],
  ['an override model on its override agent', {
    options: { agent: 'codex', model: 'opus' }, override: { agent: 'claude-code', model: 'sonnet' },
  }, 'sonnet'],
  ['the configured model shared by the override agent', {
    options: { agent: 'codex', model: 'opus' }, override: { agent: 'claude-code' },
  }, 'opus'],
  ['the override agent default when it lacks the configured model', {
    options: { agent: 'codex', model: 'terra' }, override: { agent: 'claude-code' },
  }, 'sonnet'],
]) {
  test(`selects ${description}`, async () => {
    const { registry, invocations } = makeRegistry([codex, claude]);

    const result = await registry.resolve(request);

    assertResolution(result, { agent: 'claude-code', model, available: true });
    assert.deepEqual(invocations.map(({ agent }) => agent), ['claude-code']);
  });
}

for (const [description, request] of [
  ['the override agent', {
    options: { agent: 'codex' }, override: { agent: 'claude-code', model: 'terra' },
  }],
  ['the configured agent', { options: { agent: 'claude-code' }, override: { model: 'terra' } }],
  ['the first configured agent', { override: { model: 'sonnet' } }],
]) {
  test(`reports model-unknown before any probe when the override model is absent from ${description}`, async () => {
    const { registry, invocations } = makeRegistry([codex, claude]);

    const result = await registry.resolve(request);

    assert.equal(result.code, 'model-unknown');
    assert.deepEqual(invocations, []);
  });
}
