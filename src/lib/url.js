/**
 * Whether a URL is safe to put in an `href`/`src`. Rejects `javascript:` and
 * `vbscript:` URLs and their control-character- or whitespace-obfuscated forms.
 * Relative and `http(s)`/`mailto:` URLs are allowed.
 *
 * @param {string} raw
 * @returns {boolean}
 */
export function isSafeUrl(raw) {
  const url = stripWhitespaceAndControls(String(raw)).toLowerCase()

  if (url === '') return false
  if (url.startsWith('javascript:')) return false
  if (url.startsWith('vbscript:')) return false
  if (url.startsWith('data:')) return false
  return true
}

/**
 * Remove whitespace and control characters, which browsers ignore when they
 * resolve a scheme (so `java\nscript:` still runs as JavaScript).
 *
 * @param {string} input
 * @returns {string}
 */
function stripWhitespaceAndControls(input) {
  let output = ''
  for (const char of input.trim()) {
    const code = char.codePointAt(0) ?? 0
    if (code <= 0x20 || code === 0x7f) continue
    output += char
  }
  return output
}
