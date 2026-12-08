/**
 * The default transport of `dfd-llm`, the one place the library starts a process, and the temporary
 * directory a run happens in. Nothing here prints, and the environment is neither read nor written:
 * the child inherits it.
 *
 * @module dfd-llm/transport
 */

import { spawn } from 'node:child_process';
import { chmodSync, constants, lstatSync, rmdirSync, unlinkSync } from 'node:fs';
import { lstat, mkdtemp, open, readdir, stat } from 'node:fs/promises';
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
 * path may name something else by the time it is used. One rule holds for every change teardown makes
 * (a permission, an entry, the run directory itself): the directory it is made in or to, and each one
 * above it up to the run directory, is checked to be still the one that was found under that name; if
 * not, that part of the tree is left as it is. Check and change are synchronous calls, one after the
 * other. On Linux each step also starts from a directory held open, which a link put in its place
 * cannot redirect.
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
 * What tells one file-system entry from another.
 *
 * @param {{ dev: bigint, ino: bigint }} stats The entry's status.
 * @returns {string} Its identity.
 */
function identityOf({ dev, ino }) {
  return `${dev}:${ino}`;
}

/**
 * Closes a held directory without being waited for.
 *
 * @param {import('node:fs/promises').FileHandle} handle The held directory.
 */
function release(handle) {
  handle.close().catch(() => {});
}

/**
 * Holds a directory and reads which one it is.
 *
 * @param {Buffer} path The directory.
 * @returns {Promise<{ handle: import('node:fs/promises').FileHandle, identity: string }>} The held
 * directory and its identity; it rejects where the system gives no way to work from a handle.
 */
async function hold(path) {
  const handle = await open(path, HOLD);
  try {
    await stat(heldPath(handle));
    return { handle, identity: identityOf(await handle.stat({ bigint: true })) };
  } catch (error) {
    release(handle);
    throw error;
  }
}

/** A directory of a run tree, as teardown found it. */
class TreeDirectory {
  /**
   * @param {Buffer} path Where it was found, named from its parent.
   * @param {string | undefined} identity Which directory it is; `undefined` when that is not known,
   * and then nothing in it is changed.
   * @param {import('node:fs/promises').FileHandle} [handle] It as held, where that can be done.
   * @param {TreeDirectory} [parent] The directory it is in; none for the run directory.
   */
  constructor(path, identity, handle, parent) {
    this.path = path;
    this.identity = identity;
    this.handle = handle;
    this.parent = parent;
  }

  /** @returns {Buffer} The path its entries are named from. */
  get inside() {
    return this.handle === undefined ? this.path : Buffer.from(heldPath(this.handle));
  }

  /** Throws unless it and every directory above it are still where they were found. */
  verify() {
    this.parent?.verify();
    if (identityOf(lstatSync(this.path, { bigint: true })) !== this.identity) {
      throw new Error('no longer in the run tree');
    }
  }

  /**
   * Makes one change in or to this directory, only if it is still part of the run tree.
   *
   * @param {() => void} make Makes the change, synchronously.
   */
  change(make) {
    this.verify();
    make();
  }
}

/**
 * The run directory as it is when new, before anything else has been told of it.
 *
 * @param {string} directory The directory.
 * @returns {Promise<TreeDirectory>} It, held where that can be done.
 */
async function findRunDirectory(directory) {
  const path = Buffer.from(directory);
  if (process.platform === 'linux') {
    try {
      const { handle, identity } = await hold(path);
      return new TreeDirectory(path, identity, handle);
    } catch {
      // Without a handle it is known by its identity alone.
    }
  }
  const identity = await lstat(path, { bigint: true }).then(identityOf, () => undefined);
  return new TreeDirectory(path, identity);
}

/**
 * Removes what a directory contains. A held one first has its owner's access given back, if any was
 * taken away; without a handle no permission is changed.
 *
 * @param {TreeDirectory} directory The directory.
 * @param {() => void} leave Called for each thing that is left behind.
 * @returns {Promise<void>}
 */
async function emptyDirectory(directory, leave) {
  const { handle } = directory;
  if (handle !== undefined) {
    const { mode } = await handle.stat();
    if ((mode & 0o700) !== 0o700) {
      directory.change(() => chmodSync(heldPath(handle), mode | 0o700));
    }
  }
  directory.verify();
  // Names are read as bytes: one need not be valid UTF-8.
  const names = await readdir(directory.inside, { encoding: 'buffer' });
  for (const name of names.sort(Buffer.compare)) {
    await removeEntry(directory, name, leave).catch(leave);
  }
}

/**
 * Removes one entry of a directory, with its content if it is a directory itself. A symbolic link is
 * removed, never followed.
 *
 * @param {TreeDirectory} parent The directory the entry is in.
 * @param {Buffer} name The entry's name.
 * @param {() => void} leave Called for each thing that is left behind.
 * @returns {Promise<void>} It rejects when the entry is left.
 */
async function removeEntry(parent, name, leave) {
  const path = Buffer.concat([parent.inside, Buffer.from('/'), name]);
  if (parent.handle === undefined) {
    const stats = await lstat(path, { bigint: true });
    if (stats.isDirectory()) {
      await removeDirectory(new TreeDirectory(path, identityOf(stats), undefined, parent), leave);
      return;
    }
  } else {
    // Only `ENOTDIR`, which a link gives too, says that the entry is not a directory.
    const held = await hold(path).catch((error) => {
      if (error.code !== 'ENOTDIR') throw error;
      return undefined;
    });
    if (held !== undefined) {
      await removeDirectory(new TreeDirectory(path, held.identity, held.handle, parent), leave);
      return;
    }
  }
  parent.change(() => unlinkSync(path));
}

/**
 * Removes a directory and its content. What cannot be removed is left, and the rest is still removed.
 *
 * @param {TreeDirectory} directory The directory.
 * @param {() => void} leave Called for each thing inside it that is left behind.
 * @returns {Promise<void>} It rejects when the directory itself is left.
 */
async function removeDirectory(directory, leave) {
  try {
    await emptyDirectory(directory, leave).catch(leave);
    directory.change(() => rmdirSync(directory.path));
  } finally {
    if (directory.handle !== undefined) release(directory.handle);
  }
}

/**
 * Removes a run directory and its content. It resolves when that is done, or as soon as something is
 * left behind, the rest of the removal then going on unwaited. It never rejects. So a removal that
 * stops or fails neither replaces nor holds back a run's result or error.
 *
 * @param {TreeDirectory} directory The run directory.
 * @returns {Promise<void>}
 */
function removeRunDirectory(directory) {
  return new Promise((resolve) => {
    const leave = () => resolve();
    removeDirectory(directory, leave).then(leave, leave);
  });
}

/**
 * Creates a new empty directory under the system's temporary directory, hands it to `use`, and
 * removes it with its content once `use` has ended, however it ended. A symbolic link in it is removed
 * and its target left alone. A directory that was renamed or moved, or whose name now leads
 * elsewhere, is left as it is, as is anything that cannot be removed; neither changes nor holds back
 * what `use` ended with. On Linux, directories made read-only or unreadable are given back to their
 * owner to be removed.
 *
 * @template T
 * @param {(directory: string) => T | Promise<T>} use What to do in the directory.
 * @returns {Promise<T>} What `use` returns; it rejects with what `use` rejects with.
 */
export async function withRunDirectory(use) {
  const directory = await mkdtemp(join(tmpdir(), 'dfd-llm-'));
  const found = await findRunDirectory(directory);
  try {
    return await use(directory);
  } finally {
    await removeRunDirectory(found);
  }
}
