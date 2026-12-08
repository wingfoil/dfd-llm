/**
 * The default transport of `dfd-llm`, the one place the library starts a process, and the temporary
 * directory a run happens in. Nothing here prints, and the environment is neither read nor written:
 * the child inherits it.
 *
 * @module dfd-llm/transport
 */

import { spawn } from 'node:child_process';
import { constants } from 'node:fs';
import { chmod, mkdtemp, open, readdir, rm, rmdir, stat, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * One process to run.
 *
 * @typedef {object} Invocation
 * @property {string} agent The agent the process is run for; the default transport does not use it.
 * @property {string} executable The program to start.
 * @property {string[]} args Its arguments, each passed as it is, never through a shell.
 * @property {string} stdin What is written to its standard input, which is then closed.
 * @property {string} cwd Its working directory.
 * @property {number} timeoutMs How long it may run before its process group is terminated.
 */

/**
 * What a process that ran left behind.
 *
 * @typedef {object} TransportResult
 * @property {number | null} exitCode Its exit code; `null` when a signal ended it.
 * @property {string} stdout Its standard output, decoded as UTF-8.
 * @property {string} stderr Its standard error, decoded as UTF-8.
 * @property {boolean} timedOut Whether it reached the timeout.
 */

/**
 * Runs an invocation. It resolves for every process that ran and rejects only when the process
 * cannot be started.
 *
 * @callback Transport
 * @param {Invocation} invocation The process to run.
 * @returns {Promise<TransportResult>} What it left behind.
 */

/**
 * Sends a signal to a process group. The signal `0` sends nothing and only asks whether the group is
 * there.
 *
 * @param {number} pid The id of the group's leader.
 * @param {'SIGTERM' | 'SIGKILL' | 0} signal The signal.
 * @returns {boolean} `false` when the group is gone.
 */
function signalGroup(pid, signal) {
  try {
    process.kill(-pid, signal);
    return true;
  } catch (error) {
    // This runs in timers and event handlers, where a throw would end the application.
    return /** @type {{ code?: string }} */ (error).code !== 'ESRCH';
  }
}

/**
 * Keeps what a stream carries, to be read as text once it has ended.
 *
 * @param {import('node:stream').Readable} stream The stream to read.
 * @returns {() => string} What it has carried so far, decoded as UTF-8.
 */
function collect(stream) {
  /** @type {Buffer[]} */
  const chunks = [];
  stream.on('data', (chunk) => chunks.push(chunk));
  // Decoded as a whole, so that a character split between two chunks stays whole.
  return () => Buffer.concat(chunks).toString('utf8');
}

/**
 * Creates a transport that runs each invocation as a child process leading its own process group.
 * On timeout the group is sent `SIGTERM`, and `SIGKILL` after the grace period if any of it is left.
 *
 * @param {object} [options] The transport's options.
 * @param {number} [options.killGraceMs] The time between `SIGTERM` and `SIGKILL`; only tests set it.
 * @returns {Transport} The transport.
 */
export function createTransport({ killGraceMs = 5000 } = {}) {
  return ({ executable, args, stdin, cwd, timeoutMs }) => new Promise((resolve, reject) => {
    const child = spawn(executable, args, { cwd, shell: false, detached: true, stdio: 'pipe' });
    const { pid } = child;
    if (pid === undefined) {
      // The process did not start; its streams may not exist.
      child.once('error', reject);
      return;
    }

    const stdout = collect(child.stdout);
    const stderr = collect(child.stderr);
    // A process may end without reading its input: its result is what counts, not the broken pipe.
    child.stdin.on('error', () => {});
    child.stdin.end(stdin, 'utf8');

    let timedOut = false;
    let killed = false;
    let closed = false;
    /** @type {number | null} */
    let exitCode = null;
    /** @type {NodeJS.Timeout | undefined} */
    let killTimer;

    const finish = () => {
      clearTimeout(timeoutTimer);
      clearTimeout(killTimer);
      resolve({ exitCode, stdout: stdout(), stderr: stderr(), timedOut });
    };

    const kill = () => {
      killed = true;
      signalGroup(pid, 'SIGKILL');
      // A descendant that left the group may still hold the pipes: do not wait for it.
      child.stdin.destroy();
      child.stdout.destroy();
      child.stderr.destroy();
      if (closed) finish();
    };

    const timeoutTimer = setTimeout(() => {
      timedOut = true;
      signalGroup(pid, 'SIGTERM');
      killTimer = setTimeout(kill, killGraceMs);
    }, timeoutMs);

    child.once('close', (code) => {
      closed = true;
      exitCode = code;
      // After a timeout, a descendant that outlives the child is still owed its `SIGKILL`.
      if (!timedOut || killed || !signalGroup(pid, 0)) finish();
    });
  });
}

/**
 * The default transport: `createTransport()` with its defaults.
 *
 * @type {Transport}
 */
export const defaultTransport = createTransport();

/*
 * The removal of a run directory. A process the run left behind may still be changing the tree, so a
 * path that was checked may name something else by the time it is used: a link out of the tree, say.
 * On Linux every step therefore starts from a directory that is held open, which cannot be redirected.
 */

/** Linux's `O_PATH`, which `node:fs` does not name: it holds a directory whatever its mode is. */
const O_PATH = 0o10000000;

/** Opens a directory only to hold it; a symbolic link to one is refused. */
const HOLD = O_PATH | constants.O_DIRECTORY | constants.O_NOFOLLOW;

/**
 * The path of a held directory itself: it leads to what was opened, wherever that is now.
 *
 * @param {import('node:fs/promises').FileHandle} handle The held directory.
 * @returns {string} The path.
 */
function heldPath(handle) {
  return `/proc/self/fd/${handle.fd}`;
}

/**
 * Holds a new run directory, before anything else has been told of it.
 *
 * @param {string} directory The directory.
 * @returns {Promise<import('node:fs/promises').FileHandle | undefined>} The held directory, or
 * `undefined` where the system gives no way to work from it.
 */
async function holdRunDirectory(directory) {
  if (process.platform !== 'linux') return undefined;
  /** @type {import('node:fs/promises').FileHandle | undefined} */
  let handle;
  try {
    handle = await open(directory, HOLD);
    await stat(heldPath(handle));
    return handle;
  } catch {
    await handle?.close();
    return undefined;
  }
}

/**
 * Removes what a held directory contains, first giving its owner back any access to it that was taken
 * away. What cannot be removed is left, and the rest is still removed.
 *
 * @param {import('node:fs/promises').FileHandle} handle The held directory.
 * @returns {Promise<void>}
 */
async function emptyDirectory(handle) {
  const held = heldPath(handle);
  const { mode } = await handle.stat();
  if ((mode & 0o700) !== 0o700) await chmod(held, mode | 0o700);
  // Names are read as bytes: one need not be valid UTF-8.
  for (const name of await readdir(held, { encoding: 'buffer' })) {
    await removeEntry(Buffer.concat([Buffer.from(`${held}/`), name])).catch(() => {});
  }
}

/**
 * Removes one entry of a held directory, with its content if it is a directory itself. A symbolic
 * link is removed, never followed.
 *
 * @param {Buffer} path The entry, named from the held directory.
 * @returns {Promise<void>}
 */
async function removeEntry(path) {
  /** @type {import('node:fs/promises').FileHandle} */
  let handle;
  try {
    handle = await open(path, HOLD);
  } catch (error) {
    if (/** @type {{ code?: string }} */ (error).code !== 'ENOTDIR') throw error;
    await unlink(path);
    return;
  }
  try {
    await emptyDirectory(handle);
  } finally {
    await handle.close();
  }
  await rmdir(path);
}

/**
 * Removes a run directory and its content. It never rejects, so that it cannot replace a run's result
 * or error.
 *
 * @param {string} directory The directory.
 * @param {import('node:fs/promises').FileHandle | undefined} handle The directory as held since it
 * was created. Without it no access is restored, and the removal is Node.js's own, by path.
 * @returns {Promise<void>}
 */
async function removeRunDirectory(directory, handle) {
  if (handle === undefined) {
    await rm(directory, { recursive: true, force: true }).catch(() => {});
    return;
  }
  // What was created is emptied, even if something else has taken its name since.
  await emptyDirectory(handle).catch(() => {});
  await handle.close().catch(() => {});
  // Neither call follows a link or removes a directory that has content.
  await rmdir(directory).catch(() => unlink(directory)).catch(() => {});
}

/**
 * Creates a new empty directory under the system's temporary directory, hands it to `use`, and
 * removes it with its content once `use` has ended, however it ended. What cannot be removed is left.
 * On Linux, directories in it that were made read-only or unreadable are given back to their owner to
 * be removed, and the removal stays in the tree even if a process is still changing it.
 *
 * @template T
 * @param {(directory: string) => T | Promise<T>} use What to do in the directory.
 * @returns {Promise<T>} What `use` returns; it rejects with what `use` rejects with.
 */
export async function withRunDirectory(use) {
  const directory = await mkdtemp(join(tmpdir(), 'dfd-llm-'));
  const handle = await holdRunDirectory(directory);
  try {
    return await use(directory);
  } finally {
    await removeRunDirectory(directory, handle);
  }
}
