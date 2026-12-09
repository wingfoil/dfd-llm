import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { chmodSync, mkdirSync, readdirSync, writeFileSync, writeSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [mode, ...args] = process.argv.slice(2);

// Let a fixture exit on its own if the transport fails to terminate it.
function waitForSignal() {
  setTimeout(() => { process.exitCode = 99; }, 10_000);
}

function writeArtifacts() {
  writeFileSync('agent-output.json', '{}');
  if (args.length === 0) return;

  mkdirSync('artifacts/nested', { recursive: true });
  writeFileSync('artifacts/output.txt', 'run output');
  writeFileSync('artifacts/nested/output.txt', 'nested output');
  if (args[0] === 'read-only') {
    chmodSync('artifacts/output.txt', 0o400);
    chmodSync('artifacts/nested', 0o400);
  }
}

switch (mode) {
  case 'echo':
    writeFileSync('agent-output.json', JSON.stringify({
      entries: readdirSync('.'),
      marker: process.env.DFD_LLM_TRANSPORT_TEST_MARKER,
    }));
    for await (const chunk of process.stdin) process.stdout.write(chunk);
    break;
  case 'args':
    process.stdout.write(JSON.stringify(args));
    break;
  case 'artifacts':
    writeArtifacts();
    break;
  case 'fail':
    writeArtifacts();
    process.stderr.write('fixture failed\n');
    process.exitCode = 3;
    break;
  case 'exit-without-reading':
    break;
  case 'wait':
  case 'ignore-term':
    if (mode === 'ignore-term') {
      process.on('SIGTERM', () => writeSync(2, 'SIGTERM\n'));
    }
    process.kill(-process.pid, 0);
    writeArtifacts();
    writeSync(1, `${process.pid}\n`);
    writeSync(2, 'fixture waiting\n');
    waitForSignal();
    break;
  case 'parent': {
    // Keep the parent around to reap the child and report its exit signal.
    process.on('SIGTERM', () => {});
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url), 'child'], {
      stdio: ['ignore', 'inherit', 'inherit'],
    });
    const [, signal] = await once(child, 'close');
    writeSync(2, `${signal}\n`);
    break;
  }
  case 'parent-exits': {
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url), 'lingering-child'], {
      stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
    });
    await once(child, 'message');
    child.disconnect();
    child.unref();
    writeSync(1, `${process.pid}\n`);
    break;
  }
  case 'lingering-child':
    process.on('SIGTERM', () => {});
    waitForSignal();
    process.send('ready');
    break;
  case 'child':
    writeSync(1, `${process.pid}\n`);
    waitForSignal();
    break;
  default:
    throw new Error(`Unknown fixture mode: ${mode}`);
}
