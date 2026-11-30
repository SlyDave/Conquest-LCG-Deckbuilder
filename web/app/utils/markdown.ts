/**
 * Safe Markdown for user-written deck descriptions and comments.
 *
 * The parser turns Markdown into a small tree of plain data that `SafeMarkdown.vue` renders
 * with Vue's own elements: text is always text, so raw HTML (`<script>`, `<img onerror>`…)
 * shows as typed and can never run. Links keep only http(s), mailto and same-site paths;
 * anything else (`javascript:`, `data:`, `vbscript:`…) is shown as plain text.
 *
 * Supported: paragraphs, line breaks, headings (#–###), bulleted and numbered lists,
 * block quotes, fenced code, horizontal rules, **bold**, *italic*, `code`, [links](…),
 * bare https:// URLs and [[Card Name]] links to card pages.
 */
export type MdInline =
  | { kind: 'text'; text: string }
  | { kind: 'strong'; children: MdInline[] }
  | { kind: 'em'; children: MdInline[] }
  | { kind: 'code'; text: string }
  | { kind: 'link'; href: string; children: MdInline[]; internal: boolean }
  | { kind: 'br' }

export type MdBlock =
  | { kind: 'p'; children: MdInline[] }
  | { kind: 'h'; level: 1 | 2 | 3; children: MdInline[] }
  | { kind: 'ul' | 'ol'; items: MdInline[][] }
  | { kind: 'quote'; blocks: MdBlock[] }
  | { kind: 'code'; text: string }
  | { kind: 'hr' }

const MAX_DEPTH = 4

/** The link target if it is safe to follow, otherwise null. */
export function safeHref(raw: string): string | null {
  // Browsers ignore control characters and whitespace inside schemes ("java\tscript:").
  // eslint-disable-next-line no-control-regex
  const href = raw.trim().replace(/[\u0000-\u001F\u007F\s]+/g, '')
  if (!href) return null
  if (href.startsWith('/') && !href.startsWith('//') && !href.startsWith('/\\')) return href
  if (href.startsWith('#')) return href
  if (/^https?:\/\/[^/]/i.test(href)) return href
  if (/^mailto:[^@\s]+@[^@\s]+$/i.test(href)) return href
  return null
}

function slugify(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

// Order matters: code spans first so their contents are left alone.
const INLINE =
  /`([^`\n]+)`|\[\[([^\]\n]{1,80})\]\]|\[([^\]\n]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)|\*\*(.+?)\*\*|__(.+?)__|\*([^*\s](?:[^*]*[^*\s])?)\*|_([^_\s](?:[^_]*[^_\s])?)_|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])|( {2,}|\\)\n/g

export function parseInline(text: string, depth = 0): MdInline[] {
  const out: MdInline[] = []
  const push = (t: string) => {
    if (!t) return
    const last = out[out.length - 1]
    if (last?.kind === 'text') last.text += t
    else out.push({ kind: 'text', text: t })
  }
  if (depth > MAX_DEPTH) {
    push(text)
    return out
  }
  let last = 0
  for (const m of text.matchAll(INLINE)) {
    const index = m.index
    push(text.slice(last, index))
    last = index + m[0].length
    if (m[1] !== undefined) out.push({ kind: 'code', text: m[1] })
    else if (m[2] !== undefined) {
      const slug = slugify(m[2])
      if (slug) {
        out.push({
          kind: 'link',
          href: `/cards/${slug}`,
          internal: true,
          children: [{ kind: 'text', text: m[2] }],
        })
      } else push(m[0])
    } else if (m[3] !== undefined) {
      const href = safeHref(m[4]!)
      if (href) {
        out.push({
          kind: 'link',
          href,
          internal: href.startsWith('/') || href.startsWith('#'),
          children: parseInline(m[3], depth + 1),
        })
      } else {
        // Unsafe target: keep the label, drop the link.
        out.push(...parseInline(m[3], depth + 1))
      }
    } else if (m[5] !== undefined || m[6] !== undefined) {
      out.push({ kind: 'strong', children: parseInline((m[5] ?? m[6])!, depth + 1) })
    } else if (m[7] !== undefined || m[8] !== undefined) {
      out.push({ kind: 'em', children: parseInline((m[7] ?? m[8])!, depth + 1) })
    } else if (m[9] !== undefined) {
      out.push({
        kind: 'link',
        href: m[9],
        internal: false,
        children: [{ kind: 'text', text: m[9] }],
      })
    } else out.push({ kind: 'br' })
  }
  push(text.slice(last))
  return out
}

const FENCE = /^\s*(```|~~~)/
const HEADING = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/
const HR = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/
const BULLET = /^\s{0,3}[-*+]\s+(.*)$/
const ORDERED = /^\s{0,3}\d{1,3}[.)]\s+(.*)$/
const QUOTE = /^\s{0,3}>\s?(.*)$/

export function parseMarkdown(source: string, depth = 0): MdBlock[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  const blocks: MdBlock[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]!
    if (!line.trim()) {
      i++
      continue
    }
    if (FENCE.test(line)) {
      const fence = line.trim().slice(0, 3)
      const body: string[] = []
      i++
      while (i < lines.length && !lines[i]!.trim().startsWith(fence)) body.push(lines[i++]!)
      i++
      blocks.push({ kind: 'code', text: body.join('\n') })
      continue
    }
    const heading = HEADING.exec(line)
    if (heading) {
      const level = Math.min(3, heading[1]!.length) as 1 | 2 | 3
      blocks.push({ kind: 'h', level, children: parseInline(heading[2]!, depth) })
      i++
      continue
    }
    if (HR.test(line)) {
      blocks.push({ kind: 'hr' })
      i++
      continue
    }
    if (QUOTE.test(line)) {
      const body: string[] = []
      while (i < lines.length && QUOTE.test(lines[i]!)) body.push(QUOTE.exec(lines[i++]!)![1]!)
      blocks.push(
        depth >= MAX_DEPTH
          ? { kind: 'p', children: parseInline(body.join('\n'), depth) }
          : { kind: 'quote', blocks: parseMarkdown(body.join('\n'), depth + 1) },
      )
      continue
    }
    const listKind = BULLET.test(line) ? 'ul' : ORDERED.test(line) ? 'ol' : null
    if (listKind) {
      const pattern = listKind === 'ul' ? BULLET : ORDERED
      const items: string[] = []
      while (i < lines.length && lines[i]!.trim()) {
        const m = pattern.exec(lines[i]!)
        if (m) items.push(m[1]!)
        else if (items.length) items[items.length - 1] += `\n${lines[i]!.trim()}`
        i++
      }
      blocks.push({ kind: listKind, items: items.map((item) => parseInline(item, depth)) })
      continue
    }
    const para: string[] = []
    while (
      i < lines.length &&
      lines[i]!.trim() &&
      !FENCE.test(lines[i]!) &&
      !HEADING.test(lines[i]!) &&
      !QUOTE.test(lines[i]!) &&
      !(para.length > 0 && (BULLET.test(lines[i]!) || HR.test(lines[i]!)))
    ) {
      para.push(lines[i++]!)
    }
    blocks.push({ kind: 'p', children: parseInline(para.join('\n').trim(), depth) })
  }
  return blocks
}

function inlineText(nodes: MdInline[]): string {
  return nodes
    .map((n) =>
      n.kind === 'text' || n.kind === 'code'
        ? n.text
        : n.kind === 'br'
          ? ' '
          : inlineText(n.children),
    )
    .join('')
}

function blockText(block: MdBlock): string {
  switch (block.kind) {
    case 'p':
    case 'h':
      return inlineText(block.children)
    case 'ul':
    case 'ol':
      return block.items.map(inlineText).join('; ')
    case 'code':
      return block.text
    case 'quote':
      return block.blocks.map(blockText).join(' ')
    default:
      return ''
  }
}

/** Plain text of a Markdown string (for previews and meta descriptions). */
export function markdownToPlain(source: string, max = 200): string {
  const text = parseMarkdown(source)
    .map(blockText)
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
}
