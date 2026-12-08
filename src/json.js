/**
 * The JSON helpers the library's modules share: canonical JSON, JSON equality, deep copy, JSON
 * Pointer building and code-unit sorting. Internal: the main export does not re-export them.
 *
 * @module dfd-llm/json
 */

/** @typedef {import('./index.js').Issue} Issue */

/** One level of canonical JSON's indentation. */
const indentUnit = '  ';

/**
 * Compares two strings by code-unit order, never by locale, so the order is the same on every host.
 *
 * @param {string} a The first string.
 * @param {string} b The second string.
 * @returns {number} Negative when `a` comes first, positive when `b` does, `0` when equal.
 */
export function compareCodeUnits(a, b) {
  if (a < b) return -1;
  return a > b ? 1 : 0;
}

/**
 * Writes a value as canonical JSON: object keys in code-unit order at every depth, two-space indent.
 *
 * @param {unknown} value A JSON value.
 * @returns {string} Its canonical JSON, with no trailing newline.
 */
export function canonicalJson(value) {
  return writeValue(value, '');
}

/**
 * Writes the text itself: an object rebuilt with sorted keys would not do, since integer-like keys
 * are always listed first, in numeric order.
 *
 * @param {unknown} value A JSON value.
 * @param {string} indent The indentation of the line the value starts on.
 * @returns {string} The value's text.
 */
function writeValue(value, indent) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  const inner = `${indent}${indentUnit}`;
  if (Array.isArray(value)) {
    return writeBlock('[', value.map((item) => writeValue(item, inner)), ']', indent);
  }
  const members = Object.entries(value)
    .sort(([a], [b]) => compareCodeUnits(a, b))
    .map(([key, member]) => `${JSON.stringify(key)}: ${writeValue(member, inner)}`);
  return writeBlock('{', members, '}', indent);
}

/**
 * Lays out an array or an object, one entry per line; an empty one stays on its line.
 *
 * @param {string} open The opening bracket.
 * @param {string[]} entries The text of each entry.
 * @param {string} close The closing bracket.
 * @param {string} indent The indentation of the line the block starts on.
 * @returns {string} The block's text.
 */
function writeBlock(open, entries, close, indent) {
  if (entries.length === 0) return `${open}${close}`;
  const lineStart = `\n${indent}${indentUnit}`;
  return `${open}${lineStart}${entries.join(`,${lineStart}`)}\n${indent}${close}`;
}

/**
 * Tells whether two values are the same JSON value. Objects are compared by their own members only,
 * and no member of a value is ever called, so one named `toString`, `valueOf` or `constructor` is
 * data like any other.
 *
 * @param {unknown} a A JSON value.
 * @param {unknown} b A JSON value.
 * @returns {boolean} `true` when both have the same type and content.
 */
export function jsonEqual(a, b) {
  if (a === b) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    return (
      Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((item, index) => jsonEqual(item, b[index]))
    );
  }
  const first = /** @type {Record<string, unknown>} */ (a);
  const second = /** @type {Record<string, unknown>} */ (b);
  const names = Object.keys(first);
  return (
    names.length === Object.keys(second).length &&
    names.every((name) => Object.hasOwn(second, name) && jsonEqual(first[name], second[name]))
  );
}

/**
 * Copies a JSON value so that the copy shares no object or array with it. A key named `__proto__`
 * stays an own property.
 *
 * @template T
 * @param {T} value A JSON value.
 * @returns {T} The copy.
 */
export function deepCopy(value) {
  if (value === null || typeof value !== 'object') return value;
  const copy = Array.isArray(value)
    ? value.map(deepCopy)
    : Object.fromEntries(Object.entries(value).map(([key, member]) => [key, deepCopy(member)]));
  return /** @type {T} */ (copy);
}

/**
 * Builds the RFC 6901 JSON Pointer of a sequence of property names and array indexes.
 *
 * @param {...(string | number)} segments The segments, outermost first.
 * @returns {string} The pointer; `''` for no segment.
 */
export function jsonPointer(...segments) {
  return segments
    .map((segment) => `/${String(segment).replaceAll('~', '~0').replaceAll('/', '~1')}`)
    .join('');
}

/**
 * Sorts issues by `file`, then `path`, then `code`, in code-unit order.
 *
 * @param {Issue[]} issues The issues, left as they are.
 * @returns {Issue[]} A new, sorted array.
 */
export function sortIssues(issues) {
  return [...issues].sort(
    (a, b) =>
      compareCodeUnits(a.file, b.file) ||
      compareCodeUnits(a.path, b.path) ||
      compareCodeUnits(a.code, b.code),
  );
}
