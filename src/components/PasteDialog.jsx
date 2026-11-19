import { useEffect, useMemo, useRef, useState } from 'react'

/**
 * Compute a short summary of the pasted text without parsing it. Parsing is
 * deliberately left to `applyText` so pasting a large document does not run on
 * every keystroke.
 *
 * @param {string} text
 */
function describePaste(text) {
  if (text.trim() === '') return 'Nothing pasted yet'
  const lines = text.split(/\r?\n/).length
  return `${text.length.toLocaleString()} chars · ${lines.toLocaleString()} line${
    lines === 1 ? '' : 's'
  }`
}

/**
 * Modal for pasting a JSON document or JSON Lines text straight into the
 * viewer. The textarea receives focus on open so the clipboard contents can be
 * pasted in immediately.
 *
 * @param {object} props
 * @param {(text: string) => void} props.onLoad
 * @param {() => void} props.onClose
 */
export default function PasteDialog({ onLoad, onClose }) {
  const [text, setText] = useState('')
  const [notice, setNotice] = useState(null)
  const areaRef = useRef(null)
  const closeRef = useRef(null)

  const stats = useMemo(() => describePaste(text), [text])
  const empty = text.trim() === ''

  const load = () => {
    if (empty) return
    onLoad(text)
  }

  const readClipboard = async () => {
    try {
      const clipboard = await navigator.clipboard.readText()
      if (clipboard.trim() === '') {
        setNotice('The clipboard is empty.')
        return
      }
      setText(clipboard)
      setNotice(null)
      areaRef.current?.focus()
    } catch {
      setNotice('The browser blocked clipboard access. Click the box and press Ctrl+V (⌘V).')
    }
  }

  useEffect(() => {
    areaRef.current?.focus()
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

  return (
    <div className="modal-overlay" onMouseDown={onClose}>
      <div
        className="modal modal--paste"
        role="dialog"
        aria-modal="true"
        aria-label="Paste JSON or JSONL"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal-head">
          <div className="modal-title">
            <span className="modal-label">Paste JSON or JSONL</span>
            <span className="modal-stats">{stats}</span>
          </div>
          <button
            type="button"
            className="modal-close"
            ref={closeRef}
            onClick={onClose}
            aria-label="Close"
          >
            ✕
          </button>
        </header>

        <div className="modal-body modal-body--paste">
          <textarea
            ref={areaRef}
            className="paste-area"
            value={text}
            spellCheck={false}
            placeholder={
              'Paste here — a single JSON document or one JSON value per line.\n\n' +
              '{"id":1,"name":"Ada Lovelace"}\n{"id":2,"name":"Grace Hopper"}'
            }
            onChange={(event) => {
              setText(event.target.value)
              setNotice(null)
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault()
                load()
              }
            }}
          />
          {notice && <div className="paste-notice">{notice}</div>}
        </div>

        <footer className="modal-foot">
          <span className="paste-hint">Tip: Ctrl+V / ⌘V pastes anywhere in the viewer.</span>
          <button type="button" className="btn" onClick={readClipboard}>
            Paste from clipboard
          </button>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={load}
            disabled={empty}
          >
            Load
          </button>
        </footer>
      </div>
    </div>
  )
}
