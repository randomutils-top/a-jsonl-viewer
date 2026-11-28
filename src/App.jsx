import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import HomeSeo from './components/HomeSeo.jsx'
import JsonTree from './components/JsonTree.jsx'
import PasteDialog from './components/PasteDialog.jsx'
import { buildTree, describeValue, parseJsonText, pathKey, setValueAtPath } from './lib/jsonl.js'
import './App.css'

const PREVIEW_LIMIT = 300

function truncate(text) {
  return text.length > PREVIEW_LIMIT ? `${text.slice(0, PREVIEW_LIMIT)}…` : text
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function App() {
  const [rows, setRows] = useState([])
  const [convertedPaths, setConvertedPaths] = useState(() => new Map())
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [mode, setMode] = useState('jsonl')
  const [query, setQuery] = useState('')
  const [expandedRows, setExpandedRows] = useState(() => new Set())
  const [selection, setSelection] = useState(null)
  const [error, setError] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [copiedRow, setCopiedRow] = useState(null)
  const [pasteOpen, setPasteOpen] = useState(false)
  const [loadId, setLoadId] = useState(0)
  const dragDepth = useRef(0)
  const inputRef = useRef(null)

  const applyText = useCallback((text, name, size) => {
    const { mode: nextMode, rows: parsed } = parseJsonText(text)
    setRows(parsed)
    setConvertedPaths(new Map())
    setLoadId((id) => id + 1)
    // Pasted data has no file name; label it after the detected format.
    setFileName(name || `pasted.${nextMode === 'json' ? 'json' : 'jsonl'}`)
    setFileSize(size ?? text.length)
    setMode(nextMode)
    setExpandedRows(
      nextMode === 'json' && parsed.length > 0 ? new Set([parsed[0].id]) : new Set(),
    )
    setSelection(null)
    setQuery('')
    setError(
      parsed.length === 0
        ? 'No JSON found.'
        : parsed.every((row) => !row.ok)
          ? 'The input is not valid JSON. Raw lines are shown below.'
          : null,
    )
  }, [])

  const loadFile = useCallback(
    async (file) => {
      if (!file) return
      try {
        const text = await file.text()
        applyText(text, file.name, file.size)
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err))
      }
    },
    [applyText],
  )

  const loadPastedText = useCallback(
    (text) => {
      setPasteOpen(false)
      applyText(text, '', text.length)
    },
    [applyText],
  )

  // Pasting anywhere outside a text field loads the clipboard contents directly.
  useEffect(() => {
    const onPaste = (event) => {
      const target = event.target
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
      ) {
        return
      }
      const text = event.clipboardData?.getData('text')
      if (!text || text.trim() === '') return
      event.preventDefault()
      loadPastedText(text)
    }
    document.addEventListener('paste', onPaste)
    return () => document.removeEventListener('paste', onPaste)
  }, [loadPastedText])

  // Rebuild trees lazily and memoize per row so toggling state stays cheap.
  const trees = useMemo(
    () => rows.map((row) => (row.ok ? buildTree(row.value) : null)),
    [rows],
  )

  const visibleRows = useMemo(() => {
    if (!query.trim()) return rows
    const needle = query.trim().toLowerCase()
    return rows.filter(
      (row) => row.raw.toLowerCase().includes(needle) || String(row.lineNumber) === needle,
    )
  }, [rows, query])

  const toggleRow = useCallback((id) => {
    setExpandedRows((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const expandAll = useCallback(() => {
    setExpandedRows(new Set(rows.map((row) => row.id)))
  }, [rows])

  const collapseAll = useCallback(() => setExpandedRows(new Set()), [])

  const clearFile = useCallback(() => {
    setRows([])
    setConvertedPaths(new Map())
    setFileName('')
    setFileSize(0)
    setMode('jsonl')
    setExpandedRows(new Set())
    setSelection(null)
    setQuery('')
    setError(null)
  }, [])

  const handleSelectNode = useCallback((rowId, line) => {
    setSelection((prev) =>
      prev && prev.rowId === rowId && prev.line === line ? null : { rowId, line },
    )
  }, [])

  // A string in the tree was converted to JSON: swap it in, remember the path
  // so the tree can badge the converted node, and refresh the row.
  const replaceNodeValue = useCallback((rowId, path, value) => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) return row
        const nextValue = setValueAtPath(row.value, path, value)
        return { ...row, value: nextValue, raw: JSON.stringify(nextValue) }
      }),
    )
    setConvertedPaths((prev) => {
      const key = pathKey(path)
      const current = prev.get(rowId)
      if (current?.has(key)) return prev
      const next = new Map(prev)
      next.set(rowId, new Set(current).add(key))
      return next
    })
  }, [])

  const copyRow = useCallback(async (row) => {
    const text = row.ok ? JSON.stringify(row.value, null, 2) : row.raw
    try {
      await navigator.clipboard.writeText(text)
      setCopiedRow(row.id)
      window.setTimeout(() => setCopiedRow((id) => (id === row.id ? null : id)), 1200)
    } catch {
      /* Clipboard access can be denied by the browser; the row stays visible. */
    }
  }, [])

  const onDrop = useCallback(
    (event) => {
      event.preventDefault()
      dragDepth.current = 0
      setDragging(false)
      const file = event.dataTransfer?.files?.[0]
      if (file) loadFile(file)
    },
    [loadFile],
  )

  const onDragEnter = useCallback((event) => {
    event.preventDefault()
    dragDepth.current += 1
    setDragging(true)
  }, [])

  const onDragLeave = useCallback((event) => {
    event.preventDefault()
    dragDepth.current = Math.max(0, dragDepth.current - 1)
    if (dragDepth.current === 0) setDragging(false)
  }, [])

  const invalidCount = rows.reduce((count, row) => (row.ok ? count : count + 1), 0)
  const isEmpty = rows.length === 0

  return (
    <div
      className={`app${dragging ? ' is-dragging' : ''}${isEmpty ? ' is-landing' : ''}`}
      onDragEnter={onDragEnter}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark">{'{ }'}</span>
          <div>
            <h1>JSONL Viewer</h1>
            <p>Drop a .jsonl, .ndjson or .json file, or paste JSON. Everything stays in your browser.</p>
          </div>
        </div>

        <div className="header-actions">
          {!isEmpty && (
            <>
              <button type="button" className="btn" onClick={expandAll}>
                Expand all
              </button>
              <button type="button" className="btn" onClick={collapseAll}>
                Collapse all
              </button>
              <button type="button" className="btn" onClick={clearFile}>
                Clear
              </button>
            </>
          )}
          <button type="button" className="btn" onClick={() => setPasteOpen(true)}>
            Paste
          </button>
          <button type="button" className="btn btn--primary" onClick={() => inputRef.current?.click()}>
            Choose file
          </button>
          <input
            ref={inputRef}
            type="file"
            accept=".jsonl,.json,.ndjson,application/json,application/x-ndjson,text/plain"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) loadFile(file)
              event.target.value = ''
            }}
          />
        </div>
      </header>

      {!isEmpty && (
        <div className="toolbar">
          <div className="file-meta" title={fileName}>
            <span className="file-name">{fileName}</span>
            <span className="file-stats">
              {mode === 'json' ? (
                <>
                  JSON document
                  {invalidCount > 0 && <span className="stat-invalid"> · {invalidCount} invalid</span>}
                  {fileSize > 0 && ` · ${formatBytes(fileSize)}`}
                </>
              ) : (
                <>
                  {rows.length} line{rows.length === 1 ? '' : 's'}
                  {invalidCount > 0 && <span className="stat-invalid"> · {invalidCount} invalid</span>}
                  {fileSize > 0 && ` · ${formatBytes(fileSize)}`}
                </>
              )}
            </span>
          </div>
          <input
            type="search"
            className="search"
            placeholder="Filter rows…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      )}

      {error && <div className="notice">{error}</div>}

      <main className="content">
        {isEmpty ? (
          <>
            <button
              type="button"
              id="dropzone"
              className="dropzone"
              onClick={() => inputRef.current?.click()}
            >
              <span className="dropzone-icon">⇩</span>
              <span className="dropzone-title">Drop a JSONL or NDJSON file here</span>
              <span className="dropzone-sub">
                or click to browse · JSONL lines, NDJSON, or a single JSON document
              </span>
              <span className="dropzone-actions">
                <span
                  className="dropzone-sample"
                  onClick={(event) => {
                    event.stopPropagation()
                    setPasteOpen(true)
                  }}
                >
                  Paste JSON
                </span>
              </span>
            </button>
            <HomeSeo />
          </>
        ) : visibleRows.length === 0 ? (
          <div className="empty-filter">No rows match “{query}”.</div>
        ) : (
          <ul className="rows">
            {visibleRows.map((row) => {
              const isOpen = expandedRows.has(row.id)
              const tree = trees[row.id]
              const selectedLine =
                selection && selection.rowId === row.id ? selection.line : null
              return (
                <li key={row.id} className={`row${isOpen ? ' is-open' : ''}`}>
                  <div className="row-head">
                    <button
                      type="button"
                      className="row-toggle"
                      aria-expanded={isOpen}
                      aria-label={isOpen ? 'Collapse line' : 'Expand line'}
                      onClick={() => toggleRow(row.id)}
                    >
                      <span className="row-caret">{isOpen ? '▾' : '▸'}</span>
                      <span className="row-no">{row.lineNumber}</span>
                    </button>

                    {isOpen ? (
                      <span className="row-kind">
                        {row.ok ? describeValue(row.value) : 'invalid JSON'}
                      </span>
                    ) : (
                      <button
                        type="button"
                        className={`row-preview${row.ok ? '' : ' is-invalid'}`}
                        onClick={() => toggleRow(row.id)}
                        title={row.raw}
                      >
                        {truncate(row.raw)}
                      </button>
                    )}

                    {isOpen && !row.ok && <span className="badge badge--error">invalid</span>}

                    <button
                      type="button"
                      className="row-copy"
                      title="Copy formatted JSON"
                      onClick={() => copyRow(row)}
                    >
                      {copiedRow === row.id ? 'Copied' : 'Copy'}
                    </button>
                  </div>

                  {isOpen && (
                    <div className="row-body">
                      {row.ok ? (
                        <JsonTree
                          key={`${loadId}-${row.id}`}
                          node={tree}
                          selection={selectedLine}
                          onSelect={(line) => handleSelectNode(row.id, line)}
                          onReplaceValue={(path, value) => replaceNodeValue(row.id, path, value)}
                          convertedPaths={convertedPaths.get(row.id)}
                        />
                      ) : (
                        <div className="invalid-line">
                          <p className="invalid-msg">{row.error}</p>
                          <pre>{row.raw}</pre>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </main>

      <footer className="app-footer">
        <span>
          Click a row to expand it. Inside, click any node — or its{' '}
          <strong>line number</strong> — to collapse or expand it. Paste JSON or JSONL anywhere
          with <strong>Ctrl+V</strong> / <strong>⌘V</strong>.
        </span>
      </footer>

      {dragging && <div className="drag-overlay">Drop to open</div>}

      {pasteOpen && (
        <PasteDialog onLoad={loadPastedText} onClose={() => setPasteOpen(false)} />
      )}
    </div>
  )
}
