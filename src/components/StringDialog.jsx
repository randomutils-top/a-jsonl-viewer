import { useEffect, useMemo, useRef, useState } from 'react'
import { parseJsonDocument } from '../lib/jsonl.js'
import { renderMarkdown } from '../lib/markdown.jsx'
import { sanitizeInto } from '../lib/sanitizeHtml.js'

const MODES = [
  { id: 'text', label: 'Plain text' },
  { id: 'markdown', label: 'Markdown' },
  { id: 'html', label: 'HTML' },
]

/**
 * Pick the most useful initial mode for a string: JSON when the text is a JSON
 * object or array, markup for HTML, Markdown for documents that look like
 * Markdown, plain text otherwise.
 */
function detectMode(value, json) {
  if (json !== undefined) return 'json'
  const head = value.trimStart()
  if (
    /^<(?:!doctype|html|head|body|div|p|span|table|section|article|ul|ol|pre|h[1-6])\b/i.test(
      head,
    ) ||
    /<\/[a-z][\w-]*>/i.test(value)
  ) {
    return 'html'
  }
  if (
    /^#{1,6}\s/m.test(value) ||
    /```/.test(value) ||
    /\*\*[^*\n]+\*\*/.test(value) ||
    /^\s*(?:[-*+]|\d+[.)])\s+\S/m.test(value) ||
    /\[[^\]\n]+\]\([^)\n]+\)/.test(value) ||
    /^\s*>/m.test(value)
  ) {
    return 'markdown'
  }
  return 'text'
}

/**
 * Modal for inspecting one long string value. The same text can be viewed as
 * plain text, pretty-printed JSON (when it holds a JSON object or array),
 * rendered Markdown, or sanitized HTML. HTML is sanitized before it is
 * inserted, so untrusted JSON cannot run scripts or load hostile resources.
 *
 * @param {object} props
 * @param {string} props.value
 * @param {string} [props.label] Path/key shown in the header.
 * @param {() => void} props.onClose
 */
export default function StringDialog({ value, label, onClose }) {
  const json = useMemo(() => parseJsonDocument(value), [value])
  const modes = useMemo(
    () => (json === undefined ? MODES : [{ id: 'json', label: 'JSON' }, ...MODES]),
    [json],
  )
  const [mode, setMode] = useState(() => detectMode(value, json))
  const [copied, setCopied] = useState(false)
  const htmlRef = useRef(null)
  const closeRef = useRef(null)

  const stats = useMemo(() => {
    const lines = value.split('\n').length
    return `${value.length.toLocaleString()} chars · ${lines.toLocaleString()} line${
      lines === 1 ? '' : 's'
    }`
  }, [value])

  // Insert only sanitized nodes; never via dangerouslySetInnerHTML.
  useEffect(() => {
    if (mode !== 'html' || !htmlRef.current) return
    htmlRef.current.replaceChildren()
    sanitizeInto(value, htmlRef.current)
  }, [mode, value])

  useEffect(() => {
    closeRef.current?.focus()
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [onClose])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1200)
    } catch {
      /* Clipboard access can be denied by the browser. */
    }
  }

  return (
    <div className="modal-overlay" onMouseDown={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="String value"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal-head">
          <div className="modal-title">
            <span className="modal-label" title={label}>
              {label}
            </span>
            <span className="modal-stats">{stats}</span>
          </div>
          <button type="button" className="modal-close" ref={closeRef} onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>

        <div className="modal-tabs">
          <div className="modal-tablist" role="tablist" aria-label="Render mode">
            {modes.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={mode === item.id}
                className={`modal-tab${mode === item.id ? ' is-active' : ''}`}
                onClick={() => setMode(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="modal-actions">
            <button type="button" className="modal-copy" onClick={copy}>
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        <div className="modal-body">
          {mode === 'json' && json !== undefined && (
            <pre className="modal-pre">{JSON.stringify(json, null, 2)}</pre>
          )}
          {mode === 'text' && <pre className="modal-pre">{value}</pre>}
          {mode === 'markdown' && <div className="md-body modal-doc">{renderMarkdown(value)}</div>}
          {mode === 'html' && <div className="modal-doc modal-html" ref={htmlRef} />}
        </div>
      </div>
    </div>
  )
}
