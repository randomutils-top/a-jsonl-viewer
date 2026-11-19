// A small, dependency-free Markdown renderer that emits React nodes.
//
// It intentionally supports a useful subset (headings, lists, fenced code,
// blockquotes, rules, links, images, emphasis) rather than the full CommonMark
// spec. Because output is React elements, text is escaped by React and raw HTML
// inside the Markdown is never executed.

import { isSafeUrl } from './url.js'

const INLINE_PATTERN =
  /(`[^`\n]+`|\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\n]+\*|_[^_\n]+_|~~[^~\n]+~~|!?\[[^\]\n]*\]\([^)\n]+\))/g

const BLOCK_START =
  /^\s*```|^#{1,6}\s|^\s*([-*_])(?:\s*\1){2,}\s*$|^\s*>|^\s*(?:[-*+]|\d+[.)])\s/

/**
 * Render inline Markdown spans into an array of React nodes.
 *
 * Uses a fresh regex per call: emphasis/link tokens recurse, and a shared
 * global regex would let an inner call reset `lastIndex` and loop the outer one.
 *
 * @param {string} text
 * @returns {Array<import('react').ReactNode>}
 */
function renderInline(text) {
  const nodes = []
  const pattern = new RegExp(INLINE_PATTERN.source, 'g')
  let last = 0
  let match

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index))
    nodes.push(renderInlineToken(match[0], match.index))
    last = match.index + match[0].length
  }
  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}

/**
 * Turn one inline token (code, emphasis, link, image) into a React node.
 *
 * @param {string} token
 * @param {number} position
 * @returns {import('react').ReactNode}
 */
function renderInlineToken(token, position) {
  const key = `i${position}`

  if (token.startsWith('`')) {
    return (
      <code key={key} className="md-code">
        {token.slice(1, -1)}
      </code>
    )
  }
  if (token.startsWith('**') || token.startsWith('__')) {
    return <strong key={key}>{renderInline(token.slice(2, -2))}</strong>
  }
  if (token.startsWith('~~')) {
    return <del key={key}>{renderInline(token.slice(2, -2))}</del>
  }
  if (token.startsWith('*') || token.startsWith('_')) {
    return <em key={key}>{renderInline(token.slice(1, -1))}</em>
  }

  const image = token.match(/^!\[([^\]]*)\]\((\S+?)(?:\s+"[^"]*")?\)$/)
  if (image) {
    if (!isSafeUrl(image[2])) return token
    return <img key={key} src={image[2]} alt={image[1]} loading="lazy" />
  }

  const link = token.match(/^\[([^\]]*)\]\((\S+?)(?:\s+"[^"]*")?\)$/)
  if (link) {
    if (!isSafeUrl(link[2])) return <span key={key}>{renderInline(link[1])}</span>
    return (
      <a key={key} href={link[2]} target="_blank" rel="noopener noreferrer">
        {renderInline(link[1])}
      </a>
    )
  }

  return token
}

/**
 * Render a Markdown document into an array of React block nodes.
 *
 * @param {string} source
 * @returns {Array<import('react').ReactNode>}
 */
export function renderMarkdown(source) {
  const lines = String(source).replace(/\r\n?/g, '\n').split('\n')
  const blocks = []
  let index = 0
  let key = 0

  while (index < lines.length) {
    const line = lines[index]

    if (/^\s*$/.test(line)) {
      index += 1
      continue
    }

    const fence = line.match(/^\s*```\s*([\w+-]*)\s*$/)
    if (fence) {
      const language = fence[1]
      const code = []
      index += 1
      while (index < lines.length && !/^\s*```\s*$/.test(lines[index])) {
        code.push(lines[index])
        index += 1
      }
      if (index < lines.length) index += 1
      blocks.push(
        <pre key={key++} className="md-pre">
          <code className={language ? `md-code-block language-${language}` : 'md-code-block'}>
            {code.join('\n')}
          </code>
        </pre>,
      )
      continue
    }

    const heading = line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/)
    if (heading) {
      const Tag = `h${heading[1].length}`
      blocks.push(
        <Tag key={key++} className="md-heading">
          {renderInline(heading[2])}
        </Tag>,
      )
      index += 1
      continue
    }

    if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
      blocks.push(<hr key={key++} />)
      index += 1
      continue
    }

    if (/^\s*>/.test(line)) {
      const quote = []
      while (index < lines.length && /^\s*>/.test(lines[index])) {
        quote.push(lines[index].replace(/^\s*>\s?/, ''))
        index += 1
      }
      blocks.push(
        <blockquote key={key++} className="md-quote">
          {renderMarkdown(quote.join('\n'))}
        </blockquote>,
      )
      continue
    }

    if (/^\s*(?:[-*+]|\d+[.)])\s+/.test(line)) {
      const ordered = /^\s*\d+[.)]\s+/.test(line)
      const items = []
      while (index < lines.length && /^\s*(?:[-*+]|\d+[.)])\s+/.test(lines[index])) {
        items.push(lines[index].replace(/^\s*(?:[-*+]|\d+[.)])\s+/, ''))
        index += 1
      }
      const Tag = ordered ? 'ol' : 'ul'
      blocks.push(
        <Tag key={key++} className="md-list">
          {items.map((item, itemIndex) => (
            <li key={itemIndex}>{renderInline(item)}</li>
          ))}
        </Tag>,
      )
      continue
    }

    const paragraph = []
    while (index < lines.length && !/^\s*$/.test(lines[index]) && !BLOCK_START.test(lines[index])) {
      paragraph.push(lines[index])
      index += 1
    }
    blocks.push(
      <p key={key++} className="md-p">
        {renderInline(paragraph.join(' '))}
      </p>,
    )
  }

  return blocks
}
