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
  button that opens them in a dialog with **JSON**, **Plain text**,
  **Markdown**, and **HTML** modes (plus copy). A string containing a JSON
  object or array opens as pretty-printed JSON, and the row also gets a
  **Convert to JSON** button next to **View more** that replaces the string
  with a real, expandable tree node; converted nodes keep an accent colour and
  a small **converted** badge so the change is visible. Otherwise the dialog
  falls back to plain text (or Markdown/HTML when the text looks like markup).
  Markdown is rendered to React nodes and HTML is sanitized, so string content
  can never execute scripts.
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

## Deploying

The app is a static bundle, so it is published to **Cloudflare Pages** with
[Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/):
every push to `main` builds and deploys automatically. No adapter or base-path
configuration is needed.

Project settings (Cloudflare dashboard → Workers & Pages → `a-jsonl-viewer` →
Settings → Build):

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Build command | `pnpm build` |
| Build output directory | `dist` |
| Root directory | `/` |

Cloudflare's build image ships Node.js 22 and pnpm 10, which satisfy Vite 8 and
`pnpm-lock.yaml` (lockfile v9). `public/_headers` gives the hashed `/assets/*`
files a one-year immutable cache and keeps `index.html` revalidated.

`.node-version` pins Node 22 for the build image. Do not add a `.tool-versions`
file: Pages runs `asdf install` from it and ends up on a Node version that has
no `pnpm` shim, so the build fails before `pnpm install` runs.

The site is served from <https://ajv.randomutils.top>, with
<https://a-jsonl-viewer.pages.dev> as the Pages hostname. Branches other than
`main` and pull requests get preview deployments.

Git-integrated projects cannot accept direct uploads (`wrangler pages deploy`),
so there is no `pnpm deploy` script and no CI workflow to maintain.

## Discovery and metadata

The long-form landing copy lives in `src/components/HomeSeo.jsx` and is rendered
by React in the empty state, so it stays in the DOM after the app mounts. The
static metadata is in `index.html`: title, description, canonical, Open Graph /
Twitter tags, and `WebApplication` + `FAQPage` JSON-LD.

Static discovery files live in `public/`:

- `robots.txt` — allows search and AI crawlers and points at the sitemap.
- `sitemap.xml` — add every public URL; keep it in sync when routes are added.
- `404.html` — Cloudflare Pages serves this with a real 404 status.
- `llms.txt` — short map for AI assistants.
- `og-image.png` / `og-image.svg` — social preview image.
- `favicon.svg`, `apple-touch-icon.png`, `site.webmanifest`.

When adding client-side routes, remember that a single `index.html` only carries
the homepage. A direct visit to a new route will hit `404.html` unless that route
has its own generated HTML (or a Pages fallback). Prerendering each route to
`dist/<route>/index.html` is the way to keep both Google and non-JS AI crawlers
happy. Update the canonical, sitemap, and `llms.txt` at the same time.

Regenerate the social image after editing the SVG:

```sh
rsvg-convert -w 1200 -h 630 public/og-image.svg -o public/og-image.png
```

## Project layout

```
src/
  App.jsx                      file loading, drop zone, paste handling, row list, toolbar
  components/HomeSeo.jsx       landing-page copy, format comparison, FAQ
  components/JsonTree.jsx      collapsible, line-numbered JSON tree
  components/PasteDialog.jsx   modal for pasting JSON/JSONL before loading
  components/StringDialog.jsx  plain-text / JSON / Markdown / HTML string dialog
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
