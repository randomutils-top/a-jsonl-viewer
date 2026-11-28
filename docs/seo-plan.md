# SEO & AI-discovery plan — JSONL Viewer

Status: draft · Started 2026-11-20 · Updated 2026-11-28
Site: https://ajv.randomutils.top

> **2026-11-28:** the site moved to `ajv.randomutils.top` and Cloudflare Pages
> now builds from GitHub (`a-jsonl-viewer` project). Host strings below are kept
> as the historical record; the canonical host is the one above.

**Phase 0 progress (2026-11-22):** done — title/description/canonical/OG/Twitter,
`WebApplication` + `FAQPage` JSON-LD, `robots.txt`, `sitemap.xml`, `404.html`,
`llms.txt`, favicon/apple-touch icon/manifest, social image, and the React-rendered
homepage copy + FAQ. Still open — domain decision, `pages.dev` redirect, GSC/Bing/
analytics, per-route HTML or prerendering, and the first landing/guide pages.

---

## 0. Diagnosis (what is actually wrong today)

| Check | Current state | Consequence |
| --- | --- | --- |
| HTML body | `<div id="root"></div>` only | Google *may* render the JS, but GPTBot, ClaudeBot, PerplexityBot, OAI-SearchBot and most AI crawlers do **not**. They see an empty page. |
| `<title>` | `JSONL Viewer` (12 chars) | No keyword or intent signal; weak SERP snippet. |
| Meta description | missing | Google writes its own snippet; lower CTR. |
| Canonical | missing | `*.pages.dev` and the custom domain compete as duplicates. |
| `robots.txt` | returns the SPA HTML with 200 | No crawl directives, no sitemap pointer. |
| `sitemap.xml` | returns the SPA HTML with 200 | Nothing to submit to Search Console / Bing. |
| Unknown paths / 404 | return the SPA with 200 | Soft-404s; crawlers index junk URLs. |
| Structured data | none | No `SoftwareApplication` / FAQ / HowTo signals. |
| Social preview | none | Links on Reddit/X/HN look bare; lower click-through. |
| Analytics / GSC / Bing | none | No way to see queries, indexing, or AI referrals. |
| Hostname | long subdomain, root domain does not resolve | Weak brand/trust signal; hard to remember and share. |

**Bottom line:** the site is currently invisible to the crawlers that matter. Fix that before writing a single keyword-targeted page.

---

## 1. Positioning: where you can actually win

Generic "JSON viewer" is a brutal SERP (jsonformatter.org, jsonviewer.stack.hu, browser extensions, etc.). "JSONL viewer" is smaller and already has SEO-built competitors (`jsonltools.com`, `jsonlify.com`, `streams.dbconvert.com`, `jsontotable.org`, `table.studio`).

Do **not** fight them head-on yet. Own a narrower, high-intent niche:

> **A private, browser-only JSONL viewer for LLM datasets and agent traces.**

Why this wedge fits the product today:

- One record per line with **stable line numbers** matching `JSON.stringify(value, null, 2)` — useful when a dataset line is referenced in an error message.
- **Invalid lines are preserved** with their parse error — exactly what you need when a fine-tuning file has 3 bad records out of 40k.
- **Long-string inspector** with Plain / Markdown / HTML modes — prompts, completions, tool outputs and agent messages are long strings. This is a real differentiator for LLM traces.
- Everything runs client-side — a credible privacy story for production data.

Keep the broader "JSON and JSONL" scope for the homepage, but use the LLM/agent angle as the reason to exist and the reason to be linked to.

### Naming / domain

The current host `a-jsonl-viewer.randomutils.top` is long, hyphenated, and on a root domain that doesn't serve a page. Two options:

1. **Recommended:** move to a dedicated domain now (`jsonlviewer.com`, `jsonl.dev`, `jsonlines.dev`, `jsonlviewer.dev` — check availability). Redirect the old host permanently. Doing this after ranking costs more.
2. **If staying:** make `randomutils.top` itself resolve with a small landing page linking to the tool. A live root domain makes the subdomain look less like a throwaway and gives you internal links.

Pick one product name and use it everywhere (title, OG, GitHub, npm, footer, `sameAs`). Right now the repo says `a-json-viewer`, the title says `JSONL Viewer`, and the host says `a-jsonl-viewer`. Consolidate.

---

## 2. Phase 0 — Technical foundation (do this first, ~1–2 days)

### 2.1 Per-page `<head>`

Every page needs a unique title/description and a self-referencing canonical. Target 50–60 char titles, 140–160 char descriptions.

```html
<title>JSONL Viewer — View & Explore JSON Lines / NDJSON Online</title>
<meta name="description"
  content="Open JSONL and NDJSON files in your browser. Inspect one record per line, filter rows, catch invalid lines, and read long strings. No upload, no signup." />
<link rel="canonical" href="https://a-jsonl-viewer.randomutils.top/" />

<meta property="og:type" content="website" />
<meta property="og:site_name" content="JSONL Viewer" />
<meta property="og:title" content="JSONL Viewer — View & Explore JSON Lines / NDJSON Online" />
<meta property="og:description" content="Inspect JSONL/NDJSON one record at a time. Invalid lines are kept. Long strings are readable. Everything stays in your browser." />
<meta property="og:url" content="https://a-jsonl-viewer.randomutils.top/" />
<meta property="og:image" content="https://a-jsonl-viewer.randomutils.top/og-image.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="JSONL Viewer — View & Explore JSON Lines / NDJSON Online" />
<meta name="twitter:description" content="Browser-only JSONL/NDJSON viewer for LLM datasets and agent traces." />
<meta name="twitter:image" content="https://a-jsonl-viewer.randomutils.top/og-image.png" />
```

Also add:

- `public/favicon.svg` (and a 32×32 PNG fallback, `apple-touch-icon.png`).
- `public/og-image.png` at 1200×630 (dark background, product name, a one-line value prop, a screenshot fragment).
- `public/site.webmanifest` with name, short_name, theme/background colors, icons.
- `<html lang="en">` (already present).

### 2.2 Real `robots.txt`

`public/robots.txt`:

```
User-agent: *
Allow: /

# AI search and assistant crawlers — allow them.
User-agent: GPTBot
Allow: /
User-agent: OAI-SearchBot
Allow: /
User-agent: ChatGPT-User
Allow: /
User-agent: ClaudeBot
Allow: /
User-agent: Claude-SearchBot
Allow: /
User-agent: PerplexityBot
Allow: /
User-agent: Google-Extended
Allow: /
User-agent: Applebot-Extended
Allow: /
User-agent: CCBot
Allow: /

Sitemap: https://a-jsonl-viewer.randomutils.top/sitemap.xml
```

Important: if you ever enable Cloudflare's one-click **"Block AI bots"** (Security → Bots / AI Crawl Control), it can inject or override rules and silently make the site invisible to ChatGPT/Claude/Perplexity. Check that setting before launch.

Do **not** block `/assets/` — Google needs CSS/JS to render a JS app.

### 2.3 Sitemap + 404

- `public/sitemap.xml` (or generate it at build time — see 2.4). Every public page, absolute URLs, consistent trailing slash, `lastmod`.
- `public/404.html` — Cloudflare Pages serves this automatically and returns a real 404 status. Without it, every typo URL returns the app with 200.
- Keep `_headers` as-is; add `X-Content-Type-Options: nosniff` and a sensible `Referrer-Policy` if you want (Cloudflare already sends some).

Minimal sitemap:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://a-jsonl-viewer.randomutils.top/</loc><lastmod>2026-11-20</lastmod><priority>1.0</priority></url>
  <url><loc>https://a-jsonl-viewer.randomutils.top/ndjson-viewer/</loc><lastmod>2026-11-20</lastmod><priority>0.9</priority></url>
</urlset>
```

Generate it from a single `routes` manifest so it can't drift from the pages.

### 2.4 Make the content present in the initial HTML (the big one)

"Server render" here means **build-time prerendering (SSG)**, not a running server. Cloudflare Pages stays fully static. For a single page, hand-writing the content into `index.html` produces the same result as SSG — SSG only becomes useful when the same layout/metadata has to be repeated across many pages.

You have four realistic options:

| Option | Effort | Notes |
| --- | --- | --- |
| **0. Static HTML in `index.html`** (simplest) | Very low | Add the hero and long-form copy as plain HTML outside `#root`. Perfectly valid for crawlers. Fine for 1–2 pages; manual and repetitive beyond that. |
| **A. Astro + React island** (recommended long-term) | Medium | Static content pages get zero JS; the existing `<App />` becomes a `client:load` island. Best Core Web Vitals and easiest content authoring. |
| **B. `vite-react-ssg` (or Vike) + React Router** | Low–medium | Keeps the current stack. Add routes, render each to HTML at build. Verify compatibility with Vite 8 before committing. |
| **C. Build-time prerender script (Playwright)** | Low | After `vite build`, load each route in a headless browser and save the DOM into `dist/<route>/index.html`, then hydrate on the client. Framework-agnostic stopgap; more moving parts. |

If you go with Option 0, two details matter:

- `createRoot().render()` **wipes everything inside `#root`**. Put static content outside it (`<header>` before, `<main>` after), not inside as a fallback. Using `hydrateRoot()` instead requires the markup to match React exactly — not worth it here.
- You will have two `<h1>`s if the app header keeps its own. Demote the app's `<h1>` to a styled `<div>`/`<span>` (update the `.brand h1` selector in `App.css`) and let the static hero own the H1 — or accept two H1s, which is not fatal but is sloppy.

#### "Why not put the copy inside `#root` and let React replace it?"

Because "replace" is the problem. React clears `#root` on the first `createRoot().render()`, and Google indexes the **rendered DOM**, not the raw HTML it fetched. If React renders only the tool, the SEO copy is:

- visible to non-JS crawlers (the AI bots you are trying to reach),
- gone for Google after rendering,
- briefly flashed at users and then removed.

That means bots see content users do not, which is the cloaking-shaped pattern Google warns about, and it is fragile even if nothing is penalised. It is only correct if **React renders the same copy itself**, so it survives the render. At that point you are no longer "letting it be replaced" — you are rendering it, and the only question is whether the initial HTML is generated from that render (prerender + `hydrateRoot`) or left empty.

If the copy lives outside `#root`, no hydration is involved: React mounts into an empty `#root` next to it, and the copy stays put. That is the simple, robust version.

#### Single SPA source, multiple generated HTML files

"We don't have multiple HTML, we'll add to the SPA" is a fine *source* architecture. The "multiple HTML files" in options A–C are **build outputs**, generated from that one SPA source — you do not hand-maintain them, and you do not run a server. `vite-react-ssg`/Vike/Astro take one route tree and emit `dist/index.html`, `dist/ndjson-viewer/index.html`, etc.

That distinction matters because a single physical `index.html` can only carry static content for `/`. Every other SPA route is client-rendered, so Google can still index it after rendering, but GPTBot/ClaudeBot/PerplexityBot will see the empty shell. If AI discovery is a goal, those routes need their own generated HTML (or a runtime worker that renders per request — more complexity than SSG).

Whichever you choose, the HTML must contain:

- The real H1 and intro copy.
- A short "What is a JSONL viewer?" section.
- Feature list and privacy statement.
- FAQ answers (as text, not only inside React state).
- Internal links to the other tool/guide pages.
- The JSON-LD block.

> The minimum viable version of this: keep the React tool exactly as it is, put a static hero (`<h1>` + one-sentence value prop) above `#root`, and put the definition/features/FAQ copy below it. That alone fixes the empty-body problem, with no SSR or framework change. It covers `/` only; add generated HTML per route when you add routes.

### 2.5 Canonical host and duplicate content

- Canonical every page to `https://a-jsonl-viewer.randomutils.top/...`.
- `a-json-viewer.pages.dev` serves identical content. Cloudflare Pages `_redirects` cannot match on hostname, so either:
  - add a tiny `_worker.js` at the project root that 301s `*.pages.dev` to the custom domain, or
  - accept canonical-only for now, and make sure GSC only ever sees the custom domain.
- If you move domains, 301 every old URL one-to-one. Don't chain redirects.

### 2.6 Structured data

Add one `@graph` per page:

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      "@id": "https://a-jsonl-viewer.randomutils.top/#app",
      "name": "JSONL Viewer",
      "url": "https://a-jsonl-viewer.randomutils.top/",
      "applicationCategory": "DeveloperApplication",
      "operatingSystem": "Any",
      "browserRequirements": "Requires JavaScript",
      "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
      "description": "Browser-only viewer for JSONL, NDJSON and JSON files.",
      "featureList": [
        "One row per JSONL record",
        "Stable line numbers",
        "Invalid line detection",
        "Long string viewer with Markdown and HTML modes",
        "Client-side processing"
      ]
    },
    {
      "@type": "FAQPage",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "How do I open a JSONL file?",
          "acceptedAnswer": { "@type": "Answer", "text": "Drop the file onto the viewer, choose it with the file picker, or paste its contents. Parsing happens in your browser." }
        }
      ]
    }
  ]
}
```

Also add `BreadcrumbList` on sub-pages and `HowTo` on "how to view a JSONL file". Note: Google no longer shows FAQ rich results for most sites (restricted to gov/health since 2023). Keep FAQ schema for entity/AI clarity, not for stars.

### 2.7 Core Web Vitals

- 240 KB JS is acceptable but split it: the tool can load after the landing content.
- Preload the main font if you add one; otherwise use system fonts.
- Set explicit width/height on images and the OG image references.
- Ensure the drop zone doesn't cause layout shift when rows appear.
- Test with PageSpeed Insights and Chrome UX Report after deploy.

### 2.8 Measurement setup (same day as deploy)

- **Google Search Console**: verify the domain (DNS TXT is easiest on Cloudflare), submit `sitemap.xml`.
- **Bing Webmaster Tools**: import from GSC, submit the sitemap. Bing feeds Copilot and ChatGPT search. Submit via **IndexNow** on every deploy (Cloudflare has an integration; otherwise a 10-line CI step).
- **Analytics**: Cloudflare Web Analytics (free, cookie-less) or Plausible/Umami. Track:
  - landing page,
  - referrer host (to catch `chatgpt.com`, `perplexity.ai`, `copilot.microsoft.com`, `gemini.google.com`),
  - `file_loaded` / `sample_loaded` / `paste_used` events.
  - Never send file names or contents.
- **Rank tracking**: start with a spreadsheet of 20 target queries checked weekly in incognito, or a free Ahrefs/Semrush trial later.

---

## 3. Site architecture & keyword map

One page per intent. Don't create two pages targeting the same query — they cannibalize each other.

### Tier 1 — Tool pages (transactional intent)

| URL | Primary keyword | Secondary | Needs |
| --- | --- | --- | --- |
| `/` | jsonl viewer | json lines viewer, view jsonl online, open jsonl file | Prerender + homepage copy |
| `/ndjson-viewer/` | ndjson viewer | view ndjson online, ndjson file viewer | Unique NDJSON copy/examples |
| `/json-viewer/` | json viewer | online json viewer, json tree viewer | Prerender; high competition, lower priority |
| `/jsonl-formatter/` | jsonl formatter | format jsonl online, prettify jsonl | Format/export action |
| `/jsonl-validator/` | jsonl validator | validate jsonl online, jsonl error checker | Summary of valid/invalid + error list |
| `/jsonl-to-json/` | jsonl to json | convert jsonl to json array | Export/download feature |
| `/jsonl-to-csv/` | jsonl to csv | jsonl to spreadsheet | Export feature (P2) |
| `/jsonl-viewer-large-files/` | large jsonl viewer | open big jsonl file | **Only after virtualization** |

### Tier 2 — Guides (informational intent)

| URL | Target query | Angle |
| --- | --- | --- |
| `/guides/what-is-jsonl/` | what is jsonl, json lines format | Definition, example, why streaming formats use it |
| `/guides/jsonl-vs-ndjson/` | jsonl vs ndjson | They are the same format; explain the naming history and MIME types |
| `/guides/jsonl-vs-json/` | jsonl vs json | One document vs one record per line; when to use each |
| `/guides/openai-fine-tuning-jsonl/` | openai fine tuning jsonl format | Message schema, roles, common mistakes, validate before upload |
| `/guides/anthropic-batch-jsonl/` | anthropic batch api jsonl | Request shape, custom_id, common errors |
| `/guides/inspect-claude-code-traces/` | claude code jsonl, claude code session file | Where traces live and how to read them (trending, low competition) |
| `/guides/inspect-codex-traces/` | codex session jsonl | Same, for Codex/agent logs |
| `/guides/jsonl-line-numbers/` | jsonl line number | Why line numbers matter when a parser reports an error; ties to your stable-line-number feature |
| `/guides/jsonl-examples/` | jsonl example, sample jsonl file | Real sample files, downloadable and openable in the viewer |

### Tier 3 — Comparison (commercial investigation)

| URL | Target query | Note |
| --- | --- | --- |
| `/alternatives/` | best jsonl viewer, jsonl viewer alternatives | Honest comparison table; link out. Don't fake reviews. |
| `/vs/jsonltools/` | jsonltools alternative | Only after you have a clear differentiator (privacy, traces, price) |

### Tier 4 — Sample datasets (crawlable, genuinely useful)

`/samples/openai-chat/`, `/samples/openai-fine-tune/`, `/samples/anthropic-batch/`, `/samples/agent-trace/`, `/samples/log-events/`

Each page contains:

- the real sample as a crawlable `<pre>` block (10–30 records),
- what the format is and what to look for,
- a "Open this sample in the viewer" deep link,
- links to the relevant guide.

This gives crawlers and AI assistants actual JSONL text to index and cite. It is also the most natural way to demo the tool.

### Keywords to avoid until the feature exists

- "jsonl editor" / "edit jsonl" — the app is read-only.
- "large jsonl" / "100k lines" — the app loads and parses the whole file in memory; competitors virtualize. Don't claim it.
- "jsonl to csv" — no export yet.
- "jsonl diff" — no diff yet.

Shipping the feature is the SEO play: virtualization, table view, CSV/JSON export, and URL-based sharing each unlock a whole cluster of queries and a shareable demo link.

---

## 4. Content plan

### 4.1 Homepage outline (~900–1,200 words, unique)

Above the fold: H1 + one-sentence value prop + the tool. Content below:

1. **H1:** `JSONL Viewer — view JSON Lines and NDJSON in your browser`
2. Two-sentence answer: what it does, what stays local.
3. The tool (drop zone).
4. **H2 What is a JSONL viewer?** — short definition, one example.
5. **H2 How to open a JSONL or NDJSON file** — 3 steps (drop / choose / paste), screenshot or short GIF.
6. **H2 JSONL vs JSON vs NDJSON** — a 3-row table.
7. **H2 Built for LLM datasets and agent traces** — OpenAI fine-tuning, Anthropic batches, Claude Code/Codex traces; mention the long-string inspector.
8. **H2 Features** — line numbers, invalid lines, filter, copy, expand/collapse. Link each to a guide where relevant.
9. **H2 Privacy** — no upload, no account, no file retention.
10. **H2 FAQ** — 6–8 questions matching real search prompts.
11. **H2 Related tools and guides** — internal links.

Rules for every page:

- Answer the query in the first 2 sentences (AI assistants quote the first clear answer).
- One H1; descriptive H2s phrased as questions where natural.
- At least one table, one code block, and one concrete example.
- Include a visible "Last updated" date.
- Internal-link to at least 2 other pages with descriptive anchors.
- No filler intro ("In today's fast-paced world…"). No AI-spun padding.

### 4.2 Landing-page template

For `/ndjson-viewer/`, `/jsonl-validator/`, etc.:

- H1 containing the exact keyword.
- 2-sentence definition/answer.
- The tool, pre-configured where possible (e.g. validator shows the error summary).
- "How to use" steps.
- "Why use this" (3 bullets, concrete).
- Format-specific example.
- FAQ (5–7).
- Links to sibling pages and guides.

### 4.3 First 8 pages to ship

1. Homepage rewrite (prerendered).
2. `/guides/what-is-jsonl/`.
3. `/guides/jsonl-vs-ndjson/`.
4. `/ndjson-viewer/`.
5. `/guides/openai-fine-tuning-jsonl/`.
6. `/jsonl-validator/` (after adding a valid/invalid summary).
7. `/guides/inspect-claude-code-traces/`.
8. `/samples/openai-chat/`.

Ship 8 good pages, not 50 thin ones. Google's helpful-content systems ignore or demote mass-produced pages on a new domain.

---

## 5. AI search (AEO / GEO)

AI assistants are now a real discovery channel for developer tools. The mechanics are different from Google:

### 5.1 Be retrievable

- **Server-rendered text.** Most AI crawlers don't execute JavaScript. This is the single biggest lever.
- **Allow the bots** in `robots.txt` and check Cloudflare's AI-bot controls (see 2.2).
- **`llms.txt`** at the root (increasingly used as a curated map for LLMs):

```markdown
# JSONL Viewer

> Browser-only viewer for JSONL, NDJSON and JSON files. One record per line,
> stable line numbers, invalid-line detection, and a long-string inspector for
> prompts and agent messages. Nothing is uploaded.

## Tool
- [JSONL Viewer](https://a-jsonl-viewer.randomutils.top/): open and inspect JSONL/NDJSON
- [NDJSON Viewer](https://a-jsonl-viewer.randomutils.top/ndjson-viewer/)
- [JSONL Validator](https://a-jsonl-viewer.randomutils.top/jsonl-validator/)

## Learn
- [What is JSONL?](...)
- [JSONL vs NDJSON](...)
- [OpenAI fine-tuning JSONL format](...)

## Notes
- Client-side only; no file upload, no account.
- Read-only viewer; not an editor.
```

- **Bing Webmaster Tools + IndexNow.** Bing powers Copilot and is used by several AI answer engines. Submit on every deploy.
- **Be consistent as an entity.** Same name, description, and `sameAs` links (GitHub, npm, Product Hunt, X) everywhere. Add an `/about/` page with a human author and a contact link.

### 5.2 Be quotable

AI answers favor pages that are easy to extract:

- Direct answer in the first 2 sentences under each H2.
- Definitions written as complete sentences ("JSON Lines, often called JSONL, is a format where…").
- Comparison tables with clear columns.
- Short numbered steps.
- Code blocks with realistic examples.
- Named facts: file extensions, MIME types (`application/x-ndjson`, `application/jsonl`), schema field names.
- A visible date and, where relevant, a version (e.g. "OpenAI chat fine-tuning format, checked November 2026").

### 5.3 Be cited

AI assistants cite sources they already trust. You need third-party mentions:

- Reddit answers (r/LocalLLaMA, r/dataengineering, r/webdev, r/SideProject) — help first, link only when relevant.
- Stack Overflow answers where someone asks how to inspect a `.jsonl` file.
- GitHub: a public repo, README, topics, and links from related awesome-lists.
- dev.to / Hashnode posts that are genuinely useful, with a canonical link back.
- "Best JSON viewer" listicles — pitch inclusion; these are exactly what AI answers summarize.

### 5.4 Distribution ideas specific to this tool

- **`npx jsonl-viewer` CLI** or a tiny npm package — npm pages rank and get linked.
- **VS Code extension** that opens `.jsonl` in the web viewer — the marketplace is a discovery channel, and the existing competitors already have one.
- **MCP server** so Claude/ChatGPT can inspect a local JSONL file — a natural way to be recommended *by* AI tools.
- **Browser extension / bookmarklet** "open JSONL from URL".

### 5.5 Track AI referrals

In analytics, create a segment for referrers matching `chatgpt.com`, `openai.com`, `perplexity.ai`, `copilot.microsoft.com`, `gemini.google.com`, `claude.ai`. Review monthly; this is where you'll see whether the AEO work is landing.

---

## 6. Off-page and launch

A new subdomain has no authority. Links and mentions are the only shortcut.

### 6.1 Make the project public

- Mirror the Gitea repo to **GitHub** (or move it). A public repo with a clear README, screenshots, demo link, and topics (`jsonl`, `ndjson`, `json-viewer`, `llm`, `developer-tools`) can rank on its own and earns a link.
- Add the live URL at the top of the README and in the repo description.
- Add a "Built with" / "Who made this" section on the site linking to the repo.

### 6.2 Launch sequence (one per week, not all at once)

1. **Show HN:** "Show HN: A browser-only JSONL viewer for LLM datasets and agent traces". Lead with the privacy + long-string angle, not "yet another JSON viewer".
2. **Reddit:** r/LocalLLaMA and r/dataengineering — post a genuine "I built this because…" write-up, answer every comment.
3. **Product Hunt** — prepare a 30-second demo GIF and a clear one-liner.
4. **Directories:** AlternativeTo, SaaSHub, Toolify, Indie Hackers, Tiny Startups.
5. **Awesome lists:** PRs to relevant JSON/dev-tool/LLM lists. Read each list's contribution rules first.
6. **dev.to / Hashnode:** publish the "What is JSONL?" and "OpenAI fine-tuning JSONL" guides with a canonical back to your site.

Avoid paid link schemes and mass directory spam; they can hurt a new domain.

---

## 7. Measurement & KPIs

### Weekly routine (30 minutes)

- GSC → Pages: which pages are indexed, excluded, or soft-404.
- GSC → Performance: new queries, average position, CTR.
- Bing Webmaster: crawl errors, IndexNow status.
- Analytics: landing pages, referrers, AI referrals.
- Spot-check 10 target queries in incognito.

### Directional targets (new domain, realistic)

| Time | Indexed pages | Impressions/mo | Clicks/mo |
| --- | --- | --- | --- |
| Week 2 | 8–12 | — | — |
| Month 1 | 10–15 | 100–500 | 10–50 |
| Month 3 | 15–25 | 1k–5k | 100–300 |
| Month 6 | 25–40 | 5k–15k | 500–1.5k |

These depend heavily on the domain decision and how many real links you earn. Treat them as sanity checks, not promises. SEO for a brand-new site typically takes 3–6 months to compound.

---

## 8. Roadmap

| When | Work | Effort | Impact |
| --- | --- | --- | --- |
| Week 1 | `<head>` metadata, OG image, favicon, manifest | 2–3 h | High |
| Week 1 | `robots.txt`, `sitemap.xml`, `404.html` | 1 h | High |
| Week 1 | Canonical tags; decide on domain; redirect `pages.dev` | 2 h | High |
| Week 1 | GSC + Bing + analytics + IndexNow | 2 h | High |
| Week 2 | Prerender/SSG + hydrate (Astro or Vite SSG) | 1–2 d | **Critical** |
| Week 2 | Homepage SEO copy + FAQ + JSON-LD | 1 d | High |
| Week 3 | `/guides/what-is-jsonl/`, `/guides/jsonl-vs-ndjson/` | 1 d | High |
| Week 3 | `/ndjson-viewer/` landing page | 0.5 d | Medium |
| Week 4 | `/guides/openai-fine-tuning-jsonl/`, `/samples/openai-chat/` | 1 d | High |
| Week 4 | Publish GitHub repo + README + topics | 0.5 d | High |
| Week 5 | Show HN + Reddit launch | 0.5 d | High (spiky) |
| Week 6 | `/jsonl-validator/` + valid/invalid summary feature | 1–2 d | Medium |
| Month 3 | Virtualized rendering → target "large JSONL viewer" | 3–5 d | High |
| Month 3 | Table view + CSV export → `/jsonl-to-csv/` | 2–3 d | Medium |
| Month 4 | `/alternatives/` + 2 more guides | 2 d | Medium |
| Month 4 | Product Hunt + directories + awesome-list PRs | 1 d | Medium |
| Month 5 | VS Code extension or npm CLI | 3–5 d | High |
| Month 6 | MCP server; link-building; refresh content | ongoing | Medium |

---

## 9. Guardrails (what not to do)

- **Don't mass-generate pages.** 30 thin AI-written pages on a new domain will be ignored or demoted. 8–15 genuinely useful pages beat 50 filler pages.
- **Don't block JS/CSS** in `robots.txt` while relying on client rendering.
- **Don't claim features you don't have** ("large files", "editor", "CSV export") — it hurts trust and rankings.
- **Don't rank two pages for the same query** (e.g. `/` and `/jsonl-viewer/` both targeting "JSONL viewer"). Pick one canonical target.
- **Don't fake reviews/ratings** in schema or copy.
- **Respect trademarks.** "Works with OpenAI fine-tuning JSONL" is fine; OpenAI logos implying endorsement are not.
- **Keep the privacy claim true.** If you add analytics, don't send file names, contents, or per-keystroke events.
- **Keep one host.** Canonical + redirect beats letting `pages.dev` and the custom domain drift.
- **Fix soft-404s.** A real `404.html` protects crawl budget.
- **Don't ignore accessibility.** Clear labels, landmarks, focus states, keyboard support — it also improves engagement signals and expands who can use the tool.

---

## 10. Phase 0 checklist (copy into an issue)

- [ ] Decide: dedicated domain vs stay on `randomutils.top`; make root domain resolve.
- [ ] Add unique title + meta description + canonical to every page.
- [ ] Add Open Graph + Twitter tags; create `og-image.png`.
- [ ] Add favicon + `site.webmanifest`.
- [ ] Add `public/robots.txt` with AI crawlers allowed and sitemap URL.
- [ ] Add `public/sitemap.xml` (generated from a routes manifest).
- [ ] Add `public/404.html`.
- [ ] Canonicalize; redirect or de-index `a-json-viewer.pages.dev`.
- [ ] Choose SSG approach; render real HTML for `/` and every landing page.
- [ ] Hydrate over pre-rendered HTML (no empty first paint).
- [ ] Add `WebApplication` + `FAQPage` JSON-LD.
- [ ] Write homepage copy (900–1,200 words) + 6 FAQs.
- [ ] Verify GSC + Bing; submit sitemap; enable IndexNow.
- [ ] Add privacy-friendly analytics with AI-referrer tracking.
- [ ] Run PageSpeed Insights; fix CLS/LCP regressions.
- [ ] Create the GitHub mirror with README, demo link, topics.
- [ ] Ship the first 4 content pages; then launch.

---

## Appendix — target query seed list

Tool intent: `jsonl viewer`, `json lines viewer`, `ndjson viewer`, `view jsonl online`, `open jsonl file`, `jsonl file viewer`, `jsonl formatter`, `prettify jsonl`, `jsonl validator`, `validate jsonl`, `jsonl to json`, `jsonl to csv`, `jsonl parser online`, `jsonl pretty print`, `read jsonl file`, `jsonl reader`.

LLM intent: `openai fine tuning jsonl format`, `openai jsonl validator`, `anthropic batch jsonl`, `claude code jsonl`, `codex session jsonl`, `llm agent trace viewer`, `inspect training data jsonl`, `jsonl dataset viewer`.

Informational: `what is jsonl`, `jsonl vs ndjson`, `jsonl vs json`, `json lines format`, `ndjson full form`, `jsonl line number`, `jsonl example`, `sample jsonl file`.

Comparison: `best jsonl viewer`, `jsonl viewer alternatives`, `jsonltools alternative`, `jsonlify alternative`.

Long-tail to validate with a keyword tool before writing: `jsonl viewer large file`, `jsonl viewer no upload`, `jsonl viewer for chatgpt`, `jsonl viewer vscode`, `jsonl viewer mac`.
