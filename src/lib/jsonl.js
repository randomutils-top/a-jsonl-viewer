// Parsing helpers for JSON and JSON Lines documents.

/**
 * Parse a JSONL document into row records.
 *
 * Blank lines are skipped but the original 1-based line number is preserved so
 * the viewer can point back at the source file. A line that fails to parse is
 * kept as an invalid row so the raw text stays visible.
 *
 * @param {string} text Raw file contents.
 * @returns {Array<{
 *   id: number,
 *   lineNumber: number,
 *   raw: string,
 *   ok: boolean,
 *   value: unknown,
 *   error: string | null,
 * }>}
 */
export function parseJsonl(text) {
  const rows = []
  const lines = text.split(/\r?\n/)

  lines.forEach((raw, index) => {
    if (raw.trim() === '') return

    const row = {
      id: rows.length,
      lineNumber: index + 1,
      raw,
      ok: true,
      value: undefined,
      error: null,
    }

    try {
      row.value = JSON.parse(raw)
    } catch (err) {
      row.ok = false
      row.error = err instanceof Error ? err.message : String(err)
    }

    rows.push(row)
  })

  return rows
}

/**
 * Parse a JSON or JSON Lines document.
 *
 * A file whose entire contents form a single valid JSON value (a pretty-printed
 * `.json` object, array, or primitive) is treated as one document row. Anything
 * else falls back to JSON Lines parsing, where each line is its own row.
 *
 * @param {string} text Raw file contents.
 * @returns {{ mode: 'json' | 'jsonl', rows: ReturnType<typeof parseJsonl> }}
 */
export function parseJsonText(text) {
  const source = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
  const trimmed = source.trim()

  if (trimmed === '') return { mode: 'jsonl', rows: [] }

  try {
    const value = JSON.parse(trimmed)
    return {
      mode: 'json',
      rows: [{ id: 0, lineNumber: 1, raw: trimmed, ok: true, value, error: null }],
    }
  } catch {
    return { mode: 'jsonl', rows: parseJsonl(source) }
  }
}

/** @param {unknown} value */
export function isContainer(value) {
  return value !== null && typeof value === 'object'
}

/**
 * Try to read a string value as a JSON document. Only objects and arrays are
 * treated as JSON — scalars such as `123` or `true` are ordinary text and
 * should not make every string sprout a JSON tab.
 *
 * @param {string} value
 * @returns {unknown} The parsed value, or `undefined` when the string is not a
 *   JSON object or array.
 */
export function parseJsonDocument(value) {
  const trimmed = value.trim()
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return undefined
  try {
    return JSON.parse(trimmed)
  } catch {
    return undefined
  }
}

/**
 * Stable string key for a node path, used to remember which nodes were
 * converted from string values.
 *
 * @param {Array<string | number>} path
 * @returns {string}
 */
export function pathKey(path) {
  return JSON.stringify(path)
}

/**
 * Return a copy of `root` with the value at `path` replaced. Arrays are cloned
 * as arrays and objects as objects, so React state updates stay immutable.
 *
 * @param {unknown} root
 * @param {Array<string | number>} path Keys from the root to the target node.
 * @param {unknown} value Replacement value.
 * @returns {unknown}
 */
export function setValueAtPath(root, path, value) {
  if (path.length === 0) return value
  const [key, ...rest] = path
  if (Array.isArray(root)) {
    const next = root.slice()
    next[key] = setValueAtPath(root[key], rest, value)
    return next
  }
  return { ...root, [key]: setValueAtPath(root[key], rest, value) }
}

/**
 * Assign each node the line number it would occupy in the fully expanded
 * pretty-printed output. Line numbers stay stable regardless of which nodes
 * are collapsed, matching `JSON.stringify(value, null, 2)`.
 *
 * @param {unknown} value
 */
export function buildTree(value) {
  const counter = { line: 0 }
  return buildNode(value, null, counter)
}

function buildNode(value, key, counter) {
  const node = {
    key,
    line: (counter.line += 1),
    value,
    size: 0,
    children: null,
    closeLine: null,
  }

  if (isContainer(value)) {
    const entries = Array.isArray(value)
      ? value.map((item, index) => [index, item])
      : Object.entries(value)

    node.size = entries.length

    if (entries.length > 0) {
      node.children = entries.map(([childKey, childValue]) =>
        buildNode(childValue, childKey, counter),
      )
      node.closeLine = (counter.line += 1)
    }
  }

  return node
}

/**
 * Short human label for a top-level value, e.g. `object · 4 keys`.
 * @param {unknown} value
 */
export function describeValue(value) {
  if (Array.isArray(value)) {
    return `array · ${value.length} item${value.length === 1 ? '' : 's'}`
  }
  if (value === null) return 'null'
  if (typeof value === 'object') {
    const count = Object.keys(value).length
    return `object · ${count} key${count === 1 ? '' : 's'}`
  }
  return typeof value
}
