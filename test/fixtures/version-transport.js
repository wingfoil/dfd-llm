/** @module Test transport for the recorded Claude Code version probe. */
import { readFileSync } from 'node:fs';

const recording = JSON.parse(readFileSync(new URL('./claude-code/version.json', import.meta.url), 'utf8'));

/** Returns the recorded Claude Code version response in the transport result format. */
export async function recordedVersionTransport() {
  return {
    exitCode: recording.exitCode,
    stdout: recording.stdout,
    stderr: recording.stderr,
    timedOut: false,
  };
}

/** Probe failures derived from the transport contract and the version recording. */
export const versionProbeFailures = [
  {
    name: 'the executable is missing',
    reason: 'not-found',
    async reply() {
      throw Object.assign(new Error('spawn failed'), { code: 'ENOENT' });
    },
  },
  {
    name: 'the probe exits nonzero',
    reason: 'no-version',
    async reply() {
      return { ...await recordedVersionTransport(), exitCode: 1 };
    },
  },
  {
    name: 'the probe times out',
    reason: 'no-version',
    async reply() {
      return { ...await recordedVersionTransport(), exitCode: null, timedOut: true };
    },
  },
  {
    name: 'the probe times out after the direct child exits zero',
    reason: 'no-version',
    async reply() {
      // The direct child can exit while a descendant still holds the output pipes.
      return { ...await recordedVersionTransport(), timedOut: true };
    },
  },
];
