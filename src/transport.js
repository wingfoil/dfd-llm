/**
 * The default transport of `dfd-llm`, the one place the library starts a process, and the temporary
 * directory a run happens in. Nothing here prints, and the environment is neither read nor written:
 * the child inherits it.
 *
 * @module dfd-llm/transport
 */

import { spawn } from 'node:child_process';
import { chmod, lstat, mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';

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

/**
 * Gives the owner full access to a directory and to every directory below it, so that its content can
 * be removed. Symbolic links are not followed, and what cannot be changed is left as it is.
 *
 * @param {Buffer} path The top of the tree, as bytes: a name in it need not be valid UTF-8.
 * @returns {Promise<void>}
 */
async function unlockDirectories(path) {
  try {
    const stats = await lstat(path);
    if (!stats.isDirectory()) return;
    // Before the listing, which needs the access being restored.
    await chmod(path, stats.mode | 0o700);
    for (const name of await readdir(path, { encoding: 'buffer' })) {
      await unlockDirectories(Buffer.concat([path, Buffer.from(sep), name]));
    }
  } catch {
    // The removal that follows is what counts; the rest of the tree is still unlocked.
  }
}

/**
 * Removes a directory and its content, restoring the access a process took away if it has to. It
 * never rejects, so that it cannot replace a run's result or error.
 *
 * @param {string} directory The directory.
 * @returns {Promise<void>}
 */
async function removeDirectory(directory) {
  const remove = () => rm(directory, { recursive: true, force: true });
  try {
    await remove();
  } catch {
    await unlockDirectories(Buffer.from(directory));
    await remove().catch(() => {});
  }
}

/**
 * Creates a new empty directory under the system's temporary directory, hands it to `use`, and
 * removes it with its content once `use` has ended, however it ended. Directories in it that were
 * made read-only or unreadable are given back to their owner to be removed.
 *
 * @template T
 * @param {(directory: string) => T | Promise<T>} use What to do in the directory.
 * @returns {Promise<T>} What `use` returns; it rejects with what `use` rejects with.
 */
export async function withRunDirectory(use) {
  const directory = await mkdtemp(join(tmpdir(), 'dfd-llm-'));
  try {
    return await use(directory);
  } finally {
    await removeDirectory(directory);
  }
}
