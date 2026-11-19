# JSONL Viewer

A small React app for exploring JSON (`.json`) and JSON Lines (`.jsonl` /
`.ndjson`) files. Drop a file or pick one, then inspect it line by line with
collapsible JSON.

## Features

- **Drag & drop or upload** a `.jsonl`, `.ndjson`, `.json` or `.txt` file.
- **Paste directly** — press Ctrl+V / ⌘V anywhere outside a text field to load
  the clipboard contents, or use the **Paste** button to stage JSON/JSONL in a
  dialog first. Pasted data is labelled `pasted.json` or `pasted.jsonl` based on
  what was detected.
- **Single JSON documents** — a `.json` file whose contents are one JSON value
  is shown as a single expandable document instead of one row per line.
- **One row per line** for JSONL — click a row to expand or collapse it.
- **Formatted, pretty-printed JSON** when a row is expanded.
- **Collapsible nodes** — click any line number in the gutter to collapse or
  expand that branch. Container carets, opening lines, closing brackets, and
  collapsed previews toggle too, so a plain single click on a node opens or
  closes it. Hold Ctrl, Shift, Alt, or Super/⌘ while clicking to select the
  node without toggling it.
- **View long strings** — strings over 200 characters get a **View more**
  button that opens them in a dialog with **Plain text**, **Markdown**, and
  **HTML** modes (plus copy). Markdown is rendered to React nodes and HTML is
  sanitized, so string content can never execute scripts.
- **Stable line numbers** that match `JSON.stringify(value, null, 2)` of the
  fully expanded value, so they do not shift when other branches collapse.
- **Filter** rows by text or source line number.
- **Copy** a row's formatted JSON, plus **Expand all** / **Collapse all**.
- **Invalid lines** are kept and shown with their JSON parse error instead of
  being dropped.

## Getting started

```sh
pnpm install
pnpm dev      # dev server with HMR
pnpm build    # production build to dist/
pnpm preview  # preview the production build
pnpm lint     # oxlint
```

## Project layout

```
src/
  App.jsx                      file loading, drop zone, paste handling, row list, toolbar
  components/JsonTree.jsx      collapsible, line-numbered JSON tree
  components/PasteDialog.jsx   modal for pasting JSON/JSONL before loading
  components/StringDialog.jsx  plain-text / Markdown / HTML string dialog
  lib/jsonl.js                 JSON/JSONL parsing and tree building
  lib/markdown.jsx             small Markdown-to-React renderer
  lib/sanitizeHtml.js          allowlist sanitizer for the HTML mode
  lib/url.js                   shared URL-safety check
  index.css                    design tokens and base styles
  App.css                      application styles
```

## Notes

- The viewer loads the whole file into memory and parses it on the client; it is
  aimed at files that fit comfortably in a browser tab.
- Node line numbers are the line each node would occupy in the fully expanded
  pretty-print, not the number of lines currently visible.
