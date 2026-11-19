// Sanitize an HTML string into a detached fragment safe to render.
//
// The viewer renders user-provided JSON, so this HTML mode is treated as
// untrusted. It parses the markup in an inert document, drops dangerous
// elements, strips every `on*` handler and `style` attribute, and rejects
// `javascript:`/`vbscript:`/`data:` URLs. Only an allowlist of tags survives.

import { isSafeUrl } from './url.js'

const ALLOWED_TAGS = new Set([
  'a',
  'abbr',
  'b',
  'blockquote',
  'br',
  'caption',
  'code',
  'col',
  'colgroup',
  'dd',
  'del',
  'details',
  'div',
  'dl',
  'dt',
  'em',
  'figcaption',
  'figure',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'hr',
  'i',
  'img',
  'ins',
  'kbd',
  'li',
  'mark',
  'ol',
  'p',
  'pre',
  'q',
  's',
  'samp',
  'section',
  'small',
  'span',
  'strong',
  'sub',
  'summary',
  'sup',
  'table',
  'tbody',
  'td',
  'tfoot',
  'th',
  'thead',
  'tr',
  'u',
  'ul',
  'var',
])

const ALLOWED_ATTRS = new Set(['href', 'src', 'alt', 'title', 'colspan', 'rowspan'])

const DROP_WITH_CONTENT = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'template',
  'noscript',
  'title',
])

const TEXT_NODE = 3
const ELEMENT_NODE = 1

/**
 * Sanitize untrusted HTML and append the result to `container`.
 *
 * @param {string} html
 * @param {HTMLElement} container
 */
export function sanitizeInto(html, container) {
  const doc = document.implementation.createHTMLDocument('')
  doc.body.innerHTML = String(html)
  sanitizeChildren(doc.body, container, doc, 0)
}

function sanitizeChildren(source, target, doc, depth) {
  if (depth > 64) return

  for (const node of source.childNodes) {
    if (node.nodeType === TEXT_NODE) {
      target.appendChild(doc.createTextNode(node.nodeValue ?? ''))
      continue
    }
    if (node.nodeType !== ELEMENT_NODE) continue

    const tag = node.tagName.toLowerCase()
    if (DROP_WITH_CONTENT.has(tag)) continue

    if (!ALLOWED_TAGS.has(tag)) {
      // Unwrap unknown tags but keep their text and safe children.
      sanitizeChildren(node, target, doc, depth + 1)
      continue
    }

    const el = doc.createElement(tag)
    for (const attr of node.attributes) {
      const name = attr.name.toLowerCase()
      if (name.startsWith('on')) continue
      if (!ALLOWED_ATTRS.has(name)) continue

      if ((name === 'href' || name === 'src') && !isSafeUrl(attr.value)) continue
      el.setAttribute(name, attr.value)
    }

    if (tag === 'a') {
      el.setAttribute('target', '_blank')
      el.setAttribute('rel', 'noopener noreferrer')
    }
    if (tag === 'img') {
      el.setAttribute('loading', 'lazy')
    }

    sanitizeChildren(node, el, doc, depth + 1)
    target.appendChild(el)
  }
}
