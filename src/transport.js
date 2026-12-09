/**
 * The default transport of `dfd-llm`, the one place the library starts a process, and the temporary
 * directory a run happens in. Nothing here prints, and the environment is neither read nor written:
 * the child inherits it.
 *
 * @module dfd-llm/transport
 */

import { spawn } from 'node:child_process';
import { constants } from 'node:fs';
import { chmod, lstat, mkdtemp, open, readdir, rmdir, stat, unlink } from 'node:fs/promises';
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
 * When the child ends by itself, any member of the group still there is sent `SIGKILL` first. The
 * transport resolves only once the group is gone or has been sent `SIGKILL`.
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
      if (killed || !signalGroup(pid, 0)) finish();
      // A member of the group that outlives the child is sent `SIGKILL` at the end of the grace
      // period after a timeout, and at once when the child ended by itself: nothing of the run may
      // be left to write to its directory once the transport resolves.
      else if (!timedOut) kill();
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
 * The removal of a run directory. It starts only once the run has ended, and the transport has by then
 * ended the run's process group, so no process of the run writes to the tree. One rule still holds
 * for every change teardown makes (a permission, an entry, the run directory itself): the directory it
 * is made in or to, and each one above it up to the run directory, is checked to be still the one that
 * was found under that name; if not, that part of the tree is left as it is. Check and change are two
 * calls, so a process outside the ended group that moves a directory between them is not stopped.
 * On Linux each step also starts from a directory held open, which a link put in its place cannot
 * redirect. Every call is asynchronous, so a call that stalls blocks nothing else, and nothing waits
 * for the removal but its observer.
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
 * Starts closing a held directory. The close is kept in `releases`, which the teardown's end waits
 * for; a close that fails changes nothing.
 *
 * @param {import('node:fs/promises').FileHandle} handle The held directory.
 * @param {Promise<void>[]} releases The closes of the run tree's handles.
 */
function release(handle, releases) {
  releases.push(handle.close().catch(() => {}));
}

/**
 * Holds a directory that was read under its name, and shows it is that one: a handle is used only
 * when what was opened has the identity the name had when it was read.
 *
 * @param {Buffer} path The directory.
 * @param {string} expected The identity the name had when it was read.
 * @param {Promise<void>[]} releases Where the close of a handle that is not kept is recorded.
 * @param {boolean} keepUnusable Whether a handle whose held path cannot be used for traversal is
 * still kept (for its status) rather than released.
 * @returns {Promise<{ mismatch: true } | { handle?: import('node:fs/promises').FileHandle, usable: boolean }>}
 * `mismatch` when what was opened is not the expected directory (it is released); no handle when it
 * was released as unusable. It rejects when nothing could be opened or its status cannot be read: the
 * entry then goes on by its name, against the identity it had.
 */
async function hold(path, expected, releases, keepUnusable) {
  const handle = await open(path, HOLD);
  let identity;
  try {
    identity = identityOf(await handle.stat({ bigint: true }));
  } catch (error) {
    release(handle, releases);
    throw error;
  }
  if (identity !== expected) {
    release(handle, releases);
    return { mismatch: true };
  }
  const usable = await stat(heldPath(handle)).then(() => true, () => false);
  if (!usable && !keepUnusable) {
    release(handle, releases);
    return { usable };
  }
  return { handle, usable };
}

/** A directory of a run tree, as teardown found it. */
class TreeDirectory {
  /**
   * @param {Buffer} path Where it was found, named from its parent.
   * @param {string | undefined} identity Which directory it is; `undefined` when that is not known,
   * and then nothing in it is changed.
   * @param {import('node:fs/promises').FileHandle} [handle] It as held, where the walk can start from
   * it.
   * @param {TreeDirectory} [parent] The directory it is in; none for the run directory.
   * @param {Promise<void>[]} [releases] The closes of the run tree's handles; the parent's, if any.
   * @param {import('node:fs/promises').FileHandle} [status] The run directory's handle kept to read
   * its link count, whether or not the walk can start from it.
   */
  constructor(path, identity, handle, parent, releases, status) {
    this.path = path;
    this.identity = identity;
    this.handle = handle;
    this.parent = parent;
    this.releases = parent?.releases ?? releases ?? [];
    this.status = status;
  }

  /** @returns {Buffer} The path its entries are named from. */
  get inside() {
    return this.handle === undefined ? this.path : Buffer.from(heldPath(this.handle));
  }

  /** Throws unless it and every directory above it are still where they were found. */
  async verify() {
    await this.parent?.verify();
    if (identityOf(await lstat(this.path, { bigint: true })) !== this.identity) {
      throw new Error('no longer in the run tree');
    }
  }

  /**
   * Makes one change in or to this directory, only if it is still part of the run tree.
   *
   * @param {() => Promise<void>} make Makes the change.
   * @returns {Promise<void>}
   */
  async change(make) {
    await this.verify();
    await make();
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
  /** @type {Promise<void>[]} */
  const releases = [];
  // The identity is read under the name first; where that fails nothing is known and nothing is changed.
  const stats = await lstat(path, { bigint: true }).catch(() => undefined);
  if (stats === undefined || !stats.isDirectory()) return new TreeDirectory(path, undefined, undefined, undefined, releases);
  const identity = identityOf(stats);
  /** @type {Awaited<ReturnType<typeof hold>> | undefined} */
  let held;
  if (process.platform === 'linux') {
    held = await hold(path, identity, releases, true).catch(() => undefined);
  }
  if (held !== undefined && 'mismatch' in held) {
    return new TreeDirectory(path, undefined, undefined, undefined, releases);
  }
  const handle = held?.handle;
  // A handle that cannot drive the walk is still kept, to confirm the removal.
  return new TreeDirectory(path, identity, held?.usable ? handle : undefined, undefined, releases, handle);
}

/**
 * Removes what a directory contains. A held one first has its owner's access given back, if any was
 * taken away; without a handle no permission is changed. What cannot be removed is left, and the rest
 * is still removed.
 *
 * @param {TreeDirectory} directory The directory.
 * @returns {Promise<void>}
 */
async function emptyDirectory(directory) {
  const { handle } = directory;
  if (handle !== undefined) {
    // Where the handle's mode cannot be read nothing is changed; the walk goes on without a repair.
    const mode = await handle.stat().then((stats) => stats.mode, () => undefined);
    if (mode !== undefined && (mode & 0o700) !== 0o700) {
      await directory.change(() => chmod(heldPath(handle), mode | 0o700));
    }
  }
  await directory.verify();
  // Names are read as bytes: one need not be valid UTF-8.
  const names = await readdir(directory.inside, { encoding: 'buffer' });
  for (const name of names.sort(Buffer.compare)) {
    // An entry left behind keeps its directory from being removed, which is what reports it.
    await removeEntry(directory, name).catch(() => {});
  }
}

/**
 * Removes one entry of a directory, with its content if it is a directory itself. A symbolic link is
 * removed, never followed.
 *
 * @param {TreeDirectory} parent The directory the entry is in.
 * @param {Buffer} name The entry's name.
 * @returns {Promise<void>} It rejects when the entry is left.
 */
async function removeEntry(parent, name) {
  const path = Buffer.concat([parent.inside, Buffer.from('/'), name]);
  // The entry's identity and kind are read under its name first; if that fails it is left.
  const stats = await lstat(path, { bigint: true });
  const identity = identityOf(stats);
  if (!stats.isDirectory()) {
    await parent.change(async () => {
      // Whatever kind it is, the entry itself is still the one that was read.
      if (identityOf(await lstat(path, { bigint: true })) !== identity) {
        throw new Error('no longer the entry that was found');
      }
      await unlink(path);
    });
    return;
  }
  // A handle is held or not per directory, and used only when it shows to be this directory; where it
  // cannot be had the walk goes on by the name, against the same identity.
  /** @type {Awaited<ReturnType<typeof hold>> | undefined} */
  let held;
  if (process.platform === 'linux') {
    held = await hold(path, identity, parent.releases, false).catch(() => undefined);
  }
  if (held !== undefined && 'mismatch' in held) throw new Error('no longer the directory that was found');
  await removeDirectory(new TreeDirectory(path, identity, held?.handle, parent));
}

/**
 * Removes a directory and its content. What cannot be removed is left, and the rest is still removed.
 *
 * @param {TreeDirectory} directory The directory.
 * @returns {Promise<void>} It rejects when the directory itself is left.
 */
async function removeDirectory(directory) {
  try {
    await emptyDirectory(directory).catch(() => {});
    await directory.change(() => rmdir(directory.path));
  } finally {
    // The run directory's handle is kept for its status, until `removeRunDirectory` has read it.
    if (directory.handle !== undefined && directory.parent !== undefined) {
      release(directory.handle, directory.releases);
    }
  }
}

/**
 * Whether the directory that was found is gone, wherever its name now leads: a held directory with
 * no link left was deleted, one that was moved still has its link. Without a handle that cannot be
 * told, and the directory counts as left.
 *
 * @param {TreeDirectory} directory The run directory.
 * @returns {Promise<boolean>} `true` only when its deletion is confirmed.
 */
async function isDeleted({ status }) {
  if (status === undefined) return false;
  return status.stat({ bigint: true }).then(({ nlink }) => nlink === 0n, () => false);
}

/**
 * Removes a run directory and its content. It never rejects and prints nothing.
 *
 * @param {TreeDirectory} directory The run directory.
 * @returns {Promise<{ removed: boolean }>} It resolves when the removal ends and every handle held
 * for it is closed; `removed` is `true` when the run directory is confirmed gone, whoever removed it,
 * and `false` when it is left or was moved.
 */
async function removeRunDirectory(directory) {
  const removed = await removeDirectory(directory).then(() => true, () => isDeleted(directory));
  if (directory.status !== undefined) release(directory.status, directory.releases);
  // Closes are recorded as they start; each is waited for, whatever it ends with.
  await Promise.all(directory.releases);
  return { removed };
}

/**
 * Creates a new empty directory under the system's temporary directory, hands it to `use`, and
 * removes it with its content after `use` has ended, however it ended. The result settles as soon as
 * `use` has ended: it never waits for the removal, and a removal that stops or fails changes nothing in
 * it. The removal is meant to start once nothing of the run is left to write to the directory (the
 * transport ends the run's process group before it resolves). A symbolic link in the directory is
 * removed and its target left alone. A directory that was renamed or moved, or whose name now leads
 * elsewhere, is left as it is, as is anything that cannot be removed. On Linux, directories made
 * read-only or unreadable are given back to their owner to be removed.
 *
 * @template T
 * @param {(directory: string) => T | Promise<T>} use What to do in the directory.
 * @param {object} [options] Internal options; no contract.
 * @param {(done: Promise<{ removed: boolean }>) => void} [options.onTeardown] Called once, before the
 * result settles, with a promise of the removal's end.
 * @returns {Promise<T>} What `use` returns; it rejects with what `use` rejects with.
 */
export async function withRunDirectory(use, { onTeardown } = {}) {
  const directory = await mkdtemp(join(tmpdir(), 'dfd-llm-'));
  const found = await findRunDirectory(directory);
  /** @type {{ value?: T, error?: unknown, failed: boolean }} */
  const outcome = { failed: false };
  try {
    outcome.value = await use(directory);
  } catch (error) {
    outcome.failed = true;
    outcome.error = error;
  }
  const done = removeRunDirectory(found);
  try {
    onTeardown?.(done);
  } catch {
    // An observer's failure is not the run's.
  }
  if (outcome.failed) throw outcome.error;
  return /** @type {T} */ (outcome.value);
}
