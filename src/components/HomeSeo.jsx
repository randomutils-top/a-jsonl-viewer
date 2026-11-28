// Long-form landing copy. Rendered by React so it stays in the DOM after
// hydration; keep the FAQ answers in sync with the FAQPage JSON-LD in
// index.html.

const FAQS = [
  {
    question: 'How do I open a JSONL file?',
    answer:
      'Drop the file onto the viewer, choose it with the file picker, or paste its contents. The file is parsed in your browser; nothing is uploaded.',
  },
  {
    question: 'What is the difference between JSONL and NDJSON?',
    answer:
      'They are the same format: one JSON value per line. JSONL is the more common name for datasets and logs, while NDJSON is often used for streaming APIs. The viewer treats both the same way.',
  },
  {
    question: 'Can I open a regular .json file?',
    answer:
      'Yes. If the file contains one complete JSON value, the viewer shows it as a single expandable document instead of one row per line.',
  },
  {
    question: 'Are my files uploaded to a server?',
    answer:
      'No. Files are read with the browser File API and parsed in the page. There is no upload endpoint, no account, and no server-side copy.',
  },
  {
    question: 'What happens to invalid JSONL lines?',
    answer:
      'They are kept and shown with their JSON parse error, so one broken record does not hide the rest of the file. The line number still points to the original source line.',
  },
  {
    question: 'Is there a file size limit?',
    answer:
      'There is no fixed limit, but the whole file is loaded into browser memory. It is best for files that fit comfortably in a browser tab; very large files may be limited by available memory.',
  },
  {
    question: 'Can I use it to inspect OpenAI fine-tuning data?',
    answer:
      'Yes. A fine-tuning file is JSONL, so each training example appears as one row. The viewer shows the JSON and any parse errors, but it does not validate the OpenAI message schema specifically.',
  },
]

const EXAMPLE = `{"id":1,"level":"info","message":"job started"}
{"id":2,"level":"info","message":"job finished","duration_ms":184}`

export default function HomeSeo() {
  return (
    <section className="seo" id="about" aria-labelledby="seo-title">
      <nav className="seo-toc" aria-label="On this page">
        <a href="#what-is-jsonl">What is JSONL</a>
        <a href="#how-to-open">How to open</a>
        <a href="#jsonl-vs-json">Format comparison</a>
        <a href="#llm-data">LLM data</a>
        <a href="#features">Features</a>
        <a href="#privacy">Privacy</a>
        <a href="#faq">FAQ</a>
      </nav>

      <h2 id="seo-title">What is a JSONL viewer?</h2>
      <p>
        A JSONL viewer opens files that store one JSON value per line, and lets you inspect
        the records one at a time instead of forcing the whole file through a single
        <code>JSON.parse</code> call. That is the format used by logs, data exports, and most
        large language model datasets.
      </p>
      <p>
        This viewer reads <code>.jsonl</code>, <code>.ndjson</code>, and <code>.json</code>{' '}
        files, plus anything you paste into the page. Each line becomes a row you can expand
        into a formatted JSON tree.
      </p>

      <pre className="seo-code">
        <code>{EXAMPLE}</code>
      </pre>

      <h2 id="how-to-open">How to open a JSONL or NDJSON file</h2>
      <ol>
        <li>Drop the file onto the viewer, or use <strong>Choose file</strong>.</li>
        <li>Click a row to expand that record into a formatted JSON tree.</li>
        <li>
          Use the filter box to search by text or by original line number. Click{' '}
          <strong>Copy</strong> on a row to copy its formatted JSON.
        </li>
      </ol>
      <p>
        You can also press <strong>Ctrl+V</strong> / <strong>⌘V</strong> anywhere outside a
        text field to paste JSON or JSONL directly, or use the <strong>Paste</strong> button
        to review it first.
      </p>

      <h2 id="jsonl-vs-json">JSONL vs JSON vs NDJSON</h2>
      <div className="seo-table-wrap">
        <table className="seo-table">
          <thead>
            <tr>
              <th scope="col">Format</th>
              <th scope="col">Layout</th>
              <th scope="col">Good for</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>JSON</td>
              <td>One document: an object, array, or primitive</td>
              <td>Config files, API responses, nested documents</td>
            </tr>
            <tr>
              <td>JSONL</td>
              <td>One JSON value per line</td>
              <td>Logs, datasets, fine-tuning files, streams</td>
            </tr>
            <tr>
              <td>NDJSON</td>
              <td>Same as JSONL, under a different name</td>
              <td>Streaming APIs and newline-delimited exports</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        JSONL and NDJSON are the same format. The names come from different communities:
        JSON Lines is common for datasets and logs, while newline-delimited JSON is common
        for streaming endpoints. A single invalid line breaks a whole-file parse, which is
        why this viewer keeps bad lines visible instead of dropping them.
      </p>

      <h2 id="llm-data">Built for LLM datasets and agent traces</h2>
      <p>
        Fine-tuning files and agent session logs are usually JSONL: one training example,
        request, or event per line. Common sources include OpenAI fine-tuning exports,
        Anthropic batch requests, and local agent logs such as Claude Code or Codex
        sessions.
      </p>
      <p>
        Those records are full of long strings: system prompts, completions, tool output, and
        message content. Strings over 200 characters get a <strong>View more</strong> button
        that opens them in a dialog with <strong>Plain text</strong>,{' '}
        <strong>Markdown</strong>, and sanitized <strong>HTML</strong> modes.
      </p>
      <p>
        Invalid lines are preserved with their parse error, so a single broken record does
        not hide the rest of the file. Line numbers match the fully expanded pretty-print,
        which makes it easier to point at the exact record a parser complained about.
      </p>

      <h2 id="features">Features</h2>
      <ul>
        <li>One row per line for JSONL and NDJSON, with collapsible JSON for each record.</li>
        <li>Single JSON documents are shown as one expandable tree.</li>
        <li>Stable line numbers that match <code>JSON.stringify(value, null, 2)</code>.</li>
        <li>Filter rows by text or original source line number.</li>
        <li>Copy a row's formatted JSON, or expand and collapse everything at once.</li>
        <li>Long-string viewer for prompts, completions, and agent messages.</li>
        <li>Invalid lines are kept and labelled with their parse error.</li>
      </ul>

      <h2 id="privacy">Privacy</h2>
      <p>
        Files are read with the browser File API and parsed in the page. There is no upload
        endpoint, no account, and no server-side copy. Closing the tab discards the data.
      </p>
      <p>
        The viewer loads the whole file into memory and parses it on the client, so it is
        aimed at files that fit comfortably in a browser tab. Very large files may be limited
        by the memory available to the browser.
      </p>

      <h2 id="faq">Frequently asked questions</h2>
      {FAQS.map((faq) => (
        <details className="seo-details" key={faq.question}>
          <summary>{faq.question}</summary>
          <p>{faq.answer}</p>
        </details>
      ))}

      <p className="seo-meta">Updated November 2026. JSONL Viewer is free and runs in your browser.</p>
      <a className="seo-cta" href="#dropzone">
        Back to the file picker
      </a>
    </section>
  )
}
