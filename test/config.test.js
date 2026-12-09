import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { stringify } from 'yaml';
import { checkConfig } from 'dfd-llm';
import { recordedVersionTransport, versionProbeFailures } from './fixtures/version-transport.js';

const configFile = 'dfd-llm.yaml';
const callFile = 'calls/add.yaml';
const silenceFixture = fileURLToPath(new URL('./fixtures/config-silence.js', import.meta.url));
const cases = [];

function sampleConfig() {
  return {
    format: 1,
    version: '2026-12-02.1',
    agents: [
      {
        id: 'claude-code', executable: 'claude', version: '2.1.334',
        models: ['sonnet', 'opus'], 'default-model': 'sonnet',
      },
      {
        id: 'codex', executable: 'codex', version: '0.171.0',
        models: ['gpt-6.1-terra', 'gpt-6.2-sol'], 'default-model': 'gpt-6.2-sol',
      },
    ],
    defaults: { 'timeout-ms': 120000, 'retry-message': 'make sure you respect the required output' },
  };
}

function sampleCall(id = 'add') {
  const total = { type: 'object', required: ['total'], properties: { total: { type: 'number' } } };
  return {
    format: 1,
    id,
    description: 'Add a number to the running total.',
    prompt: 'You are the "add" entry point of a calculator. Add parameters.value to state.total.\n',
    input: {
      state: structuredClone(total),
      parameters: { type: 'object', required: ['value'], properties: { value: { type: 'number' } } },
    },
    options: { agent: 'claude-code', model: 'sonnet', 'timeout-ms': 60000 },
    result: { schema: structuredClone(total), state: structuredClone(total) },
    error: {
      schema: { type: 'object', required: ['message'], properties: { message: { type: 'string' } } },
      default: { message: 'add is not available' },
    },
    examples: [{
      input: { state: { total: 1 }, parameters: { value: 2 } },
      output: { ok: true, result: { total: 3 }, state: { total: 3 } },
    }],
    'retry-message': 'Answer with the JSON object only.',
  };
}

function temporaryDirectory(t) {
  const directory = mkdtempSync(join(tmpdir(), 'dfd-llm-config-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

function writeConfiguration(t, files) {
  const directory = temporaryDirectory(t);
  for (const [file, value] of Object.entries(files)) {
    const path = join(directory, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, typeof value === 'string' ? value : stringify(value), 'utf8');
  }
  return directory;
}

function issue(file, path, code) {
  return { file, path, code, severity: 'error' };
}

function checkCase(name, configure, expected = []) {
  function prepare(t) {
    const files = { [configFile]: sampleConfig(), [callFile]: sampleCall() };
    return configure(files, t) ?? writeConfiguration(t, files);
  }

  cases.push(prepare);
  test(name, async (t) => {
    const issues = await checkConfig(prepare(t), { transport: recordedVersionTransport });
    assert.deepEqual(issues.map(({ message, ...location }) => {
      assert.equal(typeof message, 'string');
      assert.ok(message.trim());
      return location;
    }), expected);
  });
}

checkCase('accepts the configuration and call from the specification', (files) => {
  files[configFile].sessions = [{ id: 'calculator', calls: ['add', 'undo'] }];
  files['calls/undo.yaml'] = sampleCall('undo');
});

checkCase('reports a missing configuration directory', (_files, t) => {
  return join(temporaryDirectory(t), 'missing');
}, [issue(configFile, '', 'config-missing')]);

checkCase('reports a file in place of the configuration directory as missing', (_files, t) => {
  return join(writeConfiguration(t, { file: 'contents' }), 'file');
}, [issue(configFile, '', 'config-missing')]);

checkCase('reports a missing configuration file', (files) => {
  delete files[configFile];
  files[callFile] = 'format: [\n';
}, [issue(configFile, '', 'config-missing')]);

checkCase('reports malformed configuration YAML', (files) => {
  files[configFile] = 'format: [\n';
}, [issue(configFile, '', 'yaml-invalid')]);

checkCase('reports a duplicate YAML key as a parse error', (files) => {
  files[configFile] = `${stringify(files[configFile])}format: 1\n`;
}, [issue(configFile, '', 'yaml-invalid')]);

for (const [description, path, change] of [
  ['an unsupported format', '/format', (config) => { config.format = 2; }],
  ['an unknown root key', '', (config) => { config.extra = true; }],
  ['an empty agent list', '/agents', (config) => { config.agents = []; }],
  ['an unknown agent id', '/agents/0/id', (config) => { config.agents[0].id = 'other'; }],
  ['an unknown agent key', '/agents/0', (config) => { config.agents[0].extra = true; }],
  ['duplicate models', '/agents/0/models', (config) => { config.agents[0].models.push('sonnet'); }],
  ['an unknown defaults key', '/defaults', (config) => { config.defaults.extra = true; }],
  ['a timeout of 999', '/defaults/timeout-ms', (config) => { config.defaults['timeout-ms'] = 999; }],
  ['a timeout of 3600001', '/defaults/timeout-ms', (config) => { config.defaults['timeout-ms'] = 3600001; }],
  ['an unknown session key', '/sessions/0', (config) => {
    config.sessions = [{ id: 'calculator', calls: ['add'], extra: true }];
  }],
]) {
  checkCase(`reports ${description} in the configuration`, (files) => {
    change(files[configFile]);
  }, [issue(configFile, path, 'form-invalid')]);
}

checkCase('accepts both inclusive timeout limits', (files) => {
  files[configFile].defaults['timeout-ms'] = 1000;
  files[callFile].options['timeout-ms'] = 3600000;
});

checkCase('reports a default model absent from its agent models', (files) => {
  files[configFile].agents[0]['default-model'] = 'unlisted';
}, [issue(configFile, '/agents/0/default-model', 'model-unknown')]);

checkCase('reports malformed call YAML', (files) => {
  files[callFile] = 'format: [\n';
}, [issue(callFile, '', 'yaml-invalid')]);

checkCase('reports a missing error.default before checking the call id', (files) => {
  delete files[callFile].error.default;
  files[callFile].id = 'sub';
}, [issue(callFile, '/error', 'form-invalid')]);

for (const [path, select] of [
  ['', (call) => call],
  ['/input', (call) => call.input],
  ['/options', (call) => call.options],
  ['/result', (call) => call.result],
  ['/error', (call) => call.error],
  ['/examples/0', (call) => call.examples[0]],
  ['/examples/0/input', (call) => call.examples[0].input],
]) {
  checkCase(`rejects an unknown call key at ${path || 'the root'}`, (files) => {
    select(files[callFile]).extra = true;
  }, [issue(callFile, path, 'form-invalid')]);
}

checkCase('reports the call id mismatch before compiling its schemas', (files) => {
  files[callFile].id = 'sub';
  files[callFile].input.state = { type: 'object', requried: ['total'] };
}, [issue(callFile, '/id', 'id-mismatch')]);

checkCase('reports misspelt keywords in every schema root before validating values', (files) => {
  const misspelt = () => ({ type: 'object', requried: ['value'] });
  const call = files[callFile];
  call.input = { state: misspelt(), parameters: misspelt() };
  call.result = { schema: misspelt(), state: misspelt() };
  call.error.schema = misspelt();
  call.options.model = 'unlisted';
}, ['/error/schema', '/input/parameters', '/input/state', '/result/schema', '/result/state']
  .map((path) => issue(callFile, path, 'schema-invalid')));

checkCase('accepts call schemas with untyped properties, a union type and boolean schemas', (files) => {
  const call = files[callFile];
  call.input.state = { properties: { total: { type: 'number' } } };
  call.result.schema = { type: ['string', 'null'] };
  call.result.state = true;
  call.error = { schema: true, default: null };
  call.examples[0].output.result = null;
});

checkCase('compiles schemas with the same root id and independent local references', (files) => {
  const root = { $id: 'https://schemas.example.test/calc', $ref: '#/$defs/value' };
  const call = files[callFile];
  call.result.schema = { ...root, $defs: { value: { type: 'string' } } };
  call.result.state = { ...root, $defs: { value: { type: 'number' } } };
  call.examples[0].output = { ok: true, result: 'three', state: 3 };
});

checkCase('reports a named anchor refused by the call schema language', (files) => {
  files[callFile].result.schema = { type: 'object', $anchor: 'result' };
}, [issue(callFile, '/result/schema', 'schema-invalid')]);

checkCase('reports an invalid error default before checking examples and options', (files) => {
  const call = files[callFile];
  call.error.default.message = false;
  call.examples[0].output.result.total = 'three';
  call.options.model = 'unlisted';
}, [issue(callFile, '/error/default/message', 'default-error-invalid')]);

checkCase('reports an example parameter error at its prefixed pointer', (files) => {
  files[callFile].examples[0].input.parameters.value = 'two';
  files[callFile].options.model = 'unlisted';
}, [issue(callFile, '/examples/0/input/parameters/value', 'example-invalid')]);

checkCase('reports an example state error at its prefixed pointer', (files) => {
  files[callFile].examples[0].input.state.total = 'one';
}, [issue(callFile, '/examples/0/input/state/total', 'example-invalid')]);

checkCase('accepts a valid example with an error answer', (files) => {
  files[callFile].examples[0].output = { ok: false, error: { message: 'Unavailable' } };
});

checkCase('checks example outputs against the selected answer components', (files) => {
  const call = files[callFile];
  delete call.result.state;
  call.examples[0].output = { ok: true, result: { total: 'three' }, state: { total: false } };
  call.examples.push({
    input: { state: { total: 1 }, parameters: { value: 2 } },
    output: { ok: false, error: { message: 3 } },
  });
}, [
  issue(callFile, '/examples/0/output/result/total', 'example-invalid'),
  issue(callFile, '/examples/0/output/state/total', 'example-invalid'),
  issue(callFile, '/examples/1/output/error/message', 'example-invalid'),
]);

checkCase('checks the answer envelope of an example output', (files) => {
  files[callFile].examples[0].output = { ok: true, result: { total: 3 } };
}, ['', '', '', '', '/ok'].map((path) => issue(callFile, `/examples/0/output${path}`, 'example-invalid')));

checkCase('reports an unconfigured call agent before resolving its model', (files) => {
  files[configFile].agents.pop();
  files[callFile].options = { agent: 'codex', model: 'gpt-6.2-sol' };
}, [issue(callFile, '/options/agent', 'agent-unknown')]);

checkCase('checks the call model against its explicit agent', (files) => {
  files[callFile].options = { agent: 'codex', model: 'sonnet' };
}, [issue(callFile, '/options/model', 'model-unknown')]);

checkCase('checks the call model against the first agent when options.agent is absent', (files) => {
  files[callFile].options = { model: 'gpt-6.2-sol' };
}, [issue(callFile, '/options/model', 'model-unknown')]);

checkCase('accepts a model of the first configured agent even when it is codex', (files) => {
  files[configFile].agents.reverse();
  files[callFile].options = { model: 'gpt-6.2-sol' };
});

checkCase('reports an unknown session call and a call in two groups', (files) => {
  files[configFile].sessions = [
    { id: 'calculator', calls: ['add', 'undo'] },
    { id: 'second', calls: ['add'] },
  ];
}, [
  issue(configFile, '/sessions/0/calls/1', 'session-call-unknown'),
  issue(configFile, '/sessions/1/calls/0', 'session-call-duplicate'),
]);

checkCase('recognizes session call ids by the files found even if a call fails validation', (files) => {
  files[configFile].sessions = [{ id: 'calculator', calls: ['add'] }];
  files[callFile] = 'format: [\n';
}, [issue(callFile, '', 'yaml-invalid')]);

checkCase('reports no calls when calls/ is missing', (files) => {
  delete files[callFile];
}, [issue(configFile, '', 'no-calls')]);

checkCase('reports no calls when calls/ exists and is empty', (files, t) => {
  delete files[callFile];
  const directory = writeConfiguration(t, files);
  mkdirSync(join(directory, 'calls'));
  return directory;
}, [issue(configFile, '', 'no-calls')]);

checkCase('ignores non-YAML files and subdirectories of calls/', (files) => {
  files['calls/notes.txt'] = 'format: [\n';
  files['calls/sub/x.yaml'] = 'format: [\n';
  files['calls/sub.yaml/x.yaml'] = 'format: [\n';
});

checkCase('reads UTF-8 call files with CRLF line endings', (files) => {
  const call = files[callFile];
  call.input.parameters = { type: 'string', pattern: '^\\u00e9\\nligne\\n$' };
  call.examples[0].input.parameters = 'é\nligne\n';
  files[callFile] = stringify(call).replaceAll('\n', '\r\n');
});

checkCase('skips checks that need a valid config and still checks each call file', (files) => {
  files[configFile].format = 2;
  files[configFile].agents[0]['default-model'] = 'unlisted';
  files[configFile].sessions = [{ id: 'calculator', calls: ['missing'] }];
  files[callFile].options.model = 'unlisted';
  files['calls/bad.yaml'] = 'format: [\n';
}, [
  issue('calls/bad.yaml', '', 'yaml-invalid'),
  issue(configFile, '/format', 'form-invalid'),
]);

checkCase('reports defects across files and sorts pointers by code unit', (files) => {
  files[configFile].agents[1]['default-model'] = 'unlisted';
  delete files[callFile];
  files['calls/z.yaml'] = 'format: [\n';
  const call = sampleCall('a');
  call.input.parameters = { properties: { a: { type: 'number' }, Z: { type: 'number' } } };
  call.examples[0].input.parameters = { a: 'two', Z: 'three' };
  call.examples[0].output.result.total = 'three';
  files['calls/a.yaml'] = call;
}, [
  issue('calls/a.yaml', '/examples/0/input/parameters/Z', 'example-invalid'),
  issue('calls/a.yaml', '/examples/0/input/parameters/a', 'example-invalid'),
  issue('calls/a.yaml', '/examples/0/output/result/total', 'example-invalid'),
  issue('calls/z.yaml', '', 'yaml-invalid'),
  issue(configFile, '/agents/1/default-model', 'model-unknown'),
]);

test('rejects a configuration I/O error other than a missing file or directory', async (t) => {
  const directory = temporaryDirectory(t);
  mkdirSync(join(directory, configFile));

  await assert.rejects(
    () => checkConfig(directory, { transport: recordedVersionTransport }),
    { code: 'EISDIR' },
  );
});

async function checkAgentVersions(t, { configure = () => {}, reply = recordedVersionTransport } = {}) {
  const files = { [configFile]: sampleConfig(), [callFile]: sampleCall() };
  configure(files);
  const invocations = [];
  const issues = await checkConfig(writeConfiguration(t, files), {
    async transport(invocation) {
      invocations.push(invocation);
      return reply(invocation);
    },
  });
  return { issues, invocations };
}

function assertOnlyClaudeProbe(invocations) {
  assert.deepEqual(invocations.map(({ agent, executable, args, stdin }) => ({
    agent, executable, args, stdin,
  })), [{ agent: 'claude-code', executable: 'claude', args: ['--version'], stdin: '' }]);
}

function assertVersionWarning({ message, ...location }, path, configured, detected) {
  assert.deepEqual(location, {
    file: configFile,
    path,
    code: 'agent-version-differs',
    severity: 'warning',
  });
  assert.ok(message.includes(configured), `warning names configured version ${configured}`);
  assert.ok(message.includes(detected), `warning names detected version ${detected}`);
}

test('probes Claude Code and reports no issue for the recorded configured version', async (t) => {
  const { issues, invocations } = await checkAgentVersions(t);

  assert.deepEqual(issues, []);
  assertOnlyClaudeProbe(invocations);
});

test('warns at the configured array index when the detected version differs', async (t) => {
  const { issues, invocations } = await checkAgentVersions(t, {
    configure(files) {
      files[configFile].agents[0].version = '2.1.300';
      files[configFile].agents.reverse();
    },
  });

  assert.equal(issues.length, 1);
  assertVersionWarning(issues[0], '/agents/1/version', '2.1.300', '2.1.334');
  assertOnlyClaudeProbe(invocations);
});

test('warns with a null detected version when successful stdout contains no version', async (t) => {
  const { issues, invocations } = await checkAgentVersions(t, {
    async reply() {
      return { ...await recordedVersionTransport(), stdout: 'Claude Code\n', stderr: '9.8.7\n' };
    },
  });

  assert.equal(issues.length, 1);
  assertVersionWarning(issues[0], '/agents/0/version', '2.1.334', 'null');
  assertOnlyClaudeProbe(invocations);
});

for (const { name, reply } of versionProbeFailures) {
  test(`reports no version issue when ${name}`, async (t) => {
    const { issues, invocations } = await checkAgentVersions(t, { reply });

    assert.deepEqual(issues, []);
    assertOnlyClaudeProbe(invocations);
  });
}

test('reports no version issue or probe for a Codex-only configuration in 0.1.0', async (t) => {
  const { issues, invocations } = await checkAgentVersions(t, {
    configure(files) {
      files[configFile].agents.shift();
      delete files[callFile].options;
    },
  });

  assert.deepEqual(issues, []);
  assert.deepEqual(invocations, []);
});

for (const [description, expected, configure] of [
  ['the configuration is missing', issue(configFile, '', 'config-missing'), (files) => {
    delete files[configFile];
  }],
  ['the YAML is invalid', issue(configFile, '', 'yaml-invalid'), (files) => {
    files[configFile] = 'format: [\n';
  }],
  ['the form check fails', issue(configFile, '/format', 'form-invalid'), (files) => {
    files[configFile].format = 2;
  }],
  ['the default model is unlisted', issue(configFile, '/agents/0/default-model', 'model-unknown'), (files) => {
    files[configFile].agents[0]['default-model'] = 'unlisted';
  }],
]) {
  test(`skips the version probe when ${description}`, async (t) => {
    const { issues, invocations } = await checkAgentVersions(t, { configure });

    assert.deepEqual(issues.map(({ message, ...location }) => location), [expected]);
    assert.deepEqual(invocations, []);
  });
}

test('still warns about a version difference when a call file fails its YAML check', async (t) => {
  const { issues, invocations } = await checkAgentVersions(t, {
    configure(files) {
      files[configFile].agents[0].version = '2.1.300';
      files[callFile] = 'format: [\n';
    },
  });

  assert.equal(issues.length, 2);
  const { message, ...location } = issues[0];
  assert.deepEqual(location, issue(callFile, '', 'yaml-invalid'));
  assertVersionWarning(issues[1], '/agents/0/version', '2.1.300', '2.1.334');
  assertOnlyClaudeProbe(invocations);
});

test('keeps library stdout and stderr empty across valid and invalid configurations', (t) => {
  const directories = cases.map((prepare) => prepare(t));
  // Capture raw bytes in a separate process so the test runner can report normally.
  const child = spawnSync(process.execPath, [silenceFixture, ...directories], { timeout: 30_000 });

  assert.ifError(child.error);
  assert.equal(child.status, 0, child.stderr.toString());
  assert.equal(child.stdout.length, 0, 'checkConfig wrote to library stdout');
  assert.equal(child.stderr.length, 0, 'checkConfig wrote to library stderr');
});
