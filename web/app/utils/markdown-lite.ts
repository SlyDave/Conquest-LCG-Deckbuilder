/**
 * A tiny, safe Markdown subset for FAQ answers and clarifications: paragraphs (blank-line
 * separated), **bold**, *italic* and [links](https://…). Produces data, never HTML.
 */
export type InlineNode =
  | { kind: 'text'; text: string }
  | { kind: 'strong'; text: string }
  | { kind: 'em'; text: string }
  | { kind: 'link'; text: string; href: string }

const INLINE = /\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*|\[([^\]]+)\]\(([^)\s]+)\)/g

function safeHref(href: string): string | null {
  if (href.startsWith('/') && !href.startsWith('//')) return href
  return /^https?:\/\//i.test(href) ? href : null
}

export function parseInline(text: string): InlineNode[] {
  const out: InlineNode[] = []
  let last = 0
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) out.push({ kind: 'text', text: text.slice(last, m.index) })
    if (m[1] !== undefined) out.push({ kind: 'strong', text: m[1] })
    else if (m[2] !== undefined) out.push({ kind: 'em', text: m[2] })
    else {
      const href = safeHref(m[4]!)
      out.push(href ? { kind: 'link', text: m[3]!, href } : { kind: 'text', text: m[0] })
    }
    last = m.index + m[0].length
  }
  if (last < text.length) out.push({ kind: 'text', text: text.slice(last) })
  return out
}

export function parseMarkdownLite(text: string): InlineNode[][] {
  return text
    .replace(/\r\n?/g, '\n')
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, ' ').trim())
    .filter(Boolean)
    .map(parseInline)
}
