import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { parseJsonDocument, pathKey } from '../lib/jsonl.js'
import StringDialog from './StringDialog.jsx'

/** Strings longer than this are truncated with a "View more" button. */
const STRING_PREVIEW_LIMIT = 200

/** Path of the root node, shared so memoized nodes keep stable props. */
const ROOT_PATH = []

/**
 * A single expandable JSON node. Rows are rendered flat — one source line per
 * row — with indentation derived from `depth`, so the line-number gutter stays
 * aligned while the value column nests.
 *
 * Each node is identified by its stable pretty-print line number (`node.line`),
 * which is unique within a row and never changes when other nodes collapse.
 */
const TreeNode = memo(function TreeNode({
  node,
  path,
  depth,
  isLast,
  expanded,
  onToggle,
  selection,
  onSelect,
  onExpandString,
  onConvertString,
  convertedPaths,
}) {
  const open = expanded.has(node.line)
  const hasChildren = node.children !== null && node.children.length > 0
  const isSelected = selection === node.line
  const rowRef = useRef(null)
  const nodePath = useMemo(
    () => (node.key === null ? path : [...path, node.key]),
    [path, node.key],
  )
  const isConverted = convertedPaths?.has(pathKey(nodePath)) ?? false

  const toggle = useCallback(
    (event) => {
      // Plain single click toggles; modifier clicks are left alone.
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.stopPropagation()
      onToggle(node.line, !open)
    },
    [onToggle, node.line, open],
  )

  const select = useCallback(() => onSelect(node.line), [onSelect, node.line])

  // A modifier click selects the node instead of toggling it.
  const toggleOrSelect = useCallback(
    (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
        event.stopPropagation()
        select()
        return
      }
      toggle(event)
    },
    [select, toggle],
  )

  // Keep the toggled line in view when a branch collapses.
  useEffect(() => {
    if (!open && isSelected) rowRef.current?.scrollIntoView({ block: 'nearest' })
  }, [open, isSelected])

  const gutterProps = hasChildren
    ? {
        role: 'button',
        tabIndex: 0,
        'aria-expanded': open,
        title: open ? 'Collapse' : 'Expand',
        onClick: toggle,
        onKeyDown: (event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            toggle(event)
          }
        },
      }
    : {}

  const comma = isLast ? '' : ','
  const isArray = Array.isArray(node.value)
  const bracket = isArray ? '[' : '{'
  const closing = isArray ? ']' : '}'
  const indent = { paddingLeft: `${depth * 18}px` }
  const lineClass = `jt-line${isSelected ? ' is-selected' : ''}${
    isConverted ? ' is-converted' : ''
  }`
  const label = node.key !== null ? String(node.key) : `line ${node.line}`

  let content
  if (hasChildren && open) {
    content = (
      <span className={`${lineClass} jt-line--toggle`} onClick={toggleOrSelect}>
        <span className="jt-toggle" onClick={toggle}>
          ▾
        </span>
        {node.key !== null && <Key name={node.key} />}
        <span className="jt-bracket">{bracket}</span>
        {isConverted && <ConvertedBadge />}
      </span>
    )
  } else if (hasChildren) {
    content = (
      <span className={`${lineClass} jt-line--preview`} onClick={toggleOrSelect}>
        <span className="jt-toggle" onClick={toggle}>
          ▸
        </span>
        {node.key !== null && <Key name={node.key} />}
        <span className="jt-bracket">{bracket}</span>
        <span className="jt-ellipsis"> … </span>
        <span className="jt-bracket">{closing}</span>
        {isConverted && <ConvertedBadge />}
        <span className="jt-punctuation">{comma}</span>
      </span>
    )
  } else {
    content = (
      <span className={lineClass} onClick={select}>
        <span className="jt-toggle-spacer" />
        {node.key !== null && <Key name={node.key} />}
        {isPlainObject(node.value) || isArray ? (
          <span className="jt-bracket">{isArray ? '[]' : '{}'}</span>
        ) : (
          <Value
            value={node.value}
            label={label}
            onExpand={onExpandString}
            onConvert={onConvertString && ((next) => onConvertString(next, nodePath, node.line))}
          />
        )}
        {isConverted && <ConvertedBadge />}
        <span className="jt-punctuation">{comma}</span>
      </span>
    )
  }

  return (
    <>
      <div className="jt-row" ref={rowRef}>
        <span className="jt-gutter" {...gutterProps}>
          {node.line}
        </span>
        <span className="jt-body" style={indent}>
          {content}
        </span>
      </div>
      {hasChildren && open
        ? node.children.map((child, index) => (
            <TreeNode
              key={child.line}
              node={child}
              path={nodePath}
              depth={depth + 1}
              isLast={index === node.children.length - 1}
              expanded={expanded}
              onToggle={onToggle}
              selection={selection}
              onSelect={onSelect}
              onExpandString={onExpandString}
              onConvertString={onConvertString}
              convertedPaths={convertedPaths}
            />
          ))
        : null}
      {hasChildren && open ? (
        <div className="jt-row">
          <span className="jt-gutter jt-gutter--static">{node.closeLine}</span>
          <span className="jt-body" style={indent}>
            <span className={`${lineClass} jt-line--toggle`} onClick={toggleOrSelect}>
              <span className="jt-toggle-spacer" />
              <span className="jt-bracket">{closing}</span>
              <span className="jt-punctuation">{comma}</span>
            </span>
          </span>
        </div>
      ) : null}
    </>
  )
})

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function Key({ name }) {
  return (
    <>
      <span className="jt-key">{typeof name === 'number' ? name : JSON.stringify(name)}</span>
      <span className="jt-colon">: </span>
    </>
  )
}

function ConvertedBadge() {
  return (
    <span className="jt-converted" title="Converted from a string value">
      converted
    </span>
  )
}

function Value({ value, label, onExpand, onConvert }) {
  if (value === null) return <span className="jt-null">null</span>
  if (typeof value === 'number') return <span className="jt-number">{String(value)}</span>
  if (typeof value === 'boolean') return <span className="jt-boolean">{String(value)}</span>
  if (typeof value === 'string') {
    if (value.length > STRING_PREVIEW_LIMIT) {
      const json = parseJsonDocument(value)
      return (
        <>
          <span className="jt-string">{JSON.stringify(value.slice(0, STRING_PREVIEW_LIMIT))}</span>
          <span className="jt-ellipsis">…</span>
          <button
            type="button"
            className="jt-viewmore"
            title="Open in viewer"
            onClick={(event) => {
              event.stopPropagation()
              onExpand(value, label)
            }}
          >
            View more
          </button>
          {json !== undefined && onConvert && (
            <button
              type="button"
              className="jt-viewmore jt-convert"
              title="Replace this string with a real JSON node"
              onClick={(event) => {
                event.stopPropagation()
                onConvert(json)
              }}
            >
              Convert to JSON
            </button>
          )}
        </>
      )
    }
    return <span className="jt-string">{JSON.stringify(value)}</span>
  }
  return <span>{String(value)}</span>
}

/**
 * Pretty-printed JSON tree for one value. Every line carries the number it
 * would have in the fully expanded output; a plain single click on a node (or
 * its line number, or the closing bracket) toggles that branch. Holding Ctrl,
 * Shift, Alt, or Super/⌘ and clicking selects the node instead of toggling it.
 * The root is expanded on mount, deeper containers start collapsed so rows stay
 * compact until the user drills in. Long strings expose a "View more" button
 * that opens the value in a plain-text / JSON / Markdown / HTML dialog; strings
 * holding a JSON object or array also get a "Convert to JSON" button that
 * replaces them with real, expandable tree nodes.
 *
 * @param {object} props
 * @param {import('../lib/jsonl.js').TreeNode} props.node Root node from `buildTree`.
 * @param {number | null} [props.selection] Line number of the selected node.
 * @param {(line: number) => void} [props.onSelect] Called with a clicked node's line.
 * @param {(path: Array<string | number>, value: unknown) => void} [props.onReplaceValue]
 *   Replace the node at `path` with a new JSON value.
 * @param {Set<string>} [props.convertedPaths] Path keys of nodes that were
 *   converted from strings, highlighted in the tree.
 */
export default function JsonTree({
  node,
  selection = null,
  onSelect,
  onReplaceValue,
  convertedPaths,
}) {
  const [expanded, setExpanded] = useState(() => new Set([node.line]))
  const [dialog, setDialog] = useState(null)

  const handleToggle = useCallback((line, next) => {
    setExpanded((prev) => {
      const copy = new Set(prev)
      if (next) copy.add(line)
      else copy.delete(line)
      return copy
    })
  }, [])

  const handleSelect = useCallback((line) => onSelect?.(line), [onSelect])

  const handleExpandString = useCallback(
    (value, label) => setDialog({ value, label }),
    [],
  )
  const closeDialog = useCallback(() => setDialog(null), [])

  // Turn a JSON-looking string node into a real JSON node in the tree.
  const handleConvert = useCallback(
    (value, path, line) => {
      onReplaceValue?.(path, value)
      setExpanded((prev) => new Set(prev).add(line))
    },
    [onReplaceValue],
  )

  return (
    <div className="jt">
      <TreeNode
        node={node}
        path={ROOT_PATH}
        depth={0}
        isLast={true}
        expanded={expanded}
        onToggle={handleToggle}
        selection={selection}
        onSelect={handleSelect}
        onExpandString={handleExpandString}
        onConvertString={onReplaceValue ? handleConvert : undefined}
        convertedPaths={convertedPaths}
      />
      {dialog && (
        <StringDialog
          key={`${dialog.label}:${dialog.value.length}:${dialog.value.slice(0, 24)}`}
          value={dialog.value}
          label={dialog.label}
          onClose={closeDialog}
        />
      )}
    </div>
  )
}
