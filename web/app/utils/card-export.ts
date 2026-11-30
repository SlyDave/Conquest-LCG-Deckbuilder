/**
 * Rasterises the creator's SVG card frame to PNG in the browser: the page's own OFL fonts
 * (Black Ops One, Saira, Share Tech Mono) and the artwork are inlined as data URLs so the
 * standalone SVG renders identically, then drawn onto a canvas.
 */
const FAMILIES = ['Black Ops One', 'Saira Variable', 'Saira', 'Share Tech Mono']

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  return (await fetch(dataUrl)).blob()
}

/** @font-face rules for our fonts, with every src inlined. Cached per page. */
let fontCss: Promise<string> | null = null
function embeddedFontCss(): Promise<string> {
  fontCss ??= (async () => {
    const rules: CSSFontFaceRule[] = []
    const visit = (list: CSSRuleList) => {
      for (const rule of Array.from(list)) {
        if (rule instanceof CSSFontFaceRule) {
          const family = rule.style.getPropertyValue('font-family').replace(/["']/g, '').trim()
          if (FAMILIES.includes(family)) rules.push(rule)
        } else if ('cssRules' in rule && (rule as CSSGroupingRule).cssRules) {
          visit((rule as CSSGroupingRule).cssRules)
        }
      }
    }
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        visit(sheet.cssRules)
      } catch {
        // Cross-origin stylesheet: not ours.
      }
    }
    const out = await Promise.all(
      rules.map(async (rule) => {
        let css = rule.cssText
        const urls = [...css.matchAll(/url\((["']?)([^"')]+)\1\)/g)].map((m) => m[2]!)
        for (const u of new Set(urls)) {
          if (u.startsWith('data:')) continue
          try {
            const res = await fetch(new URL(u, location.href))
            if (!res.ok) continue
            css = css.split(u).join(await blobToDataUrl(await res.blob()))
          } catch {
            // Leave the URL; the canvas falls back to a system font for that subset.
          }
        }
        return css
      }),
    )
    return out.join('\n')
  })()
  return fontCss
}

/** A standalone SVG string for the given frame element, fonts and artwork inlined. */
export async function standaloneSvg(svg: SVGSVGElement, artDataUrl: string | null) {
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.querySelectorAll('[data-export="omit"]').forEach((el) => el.remove())
  const image = clone.querySelector('image')
  if (image) {
    if (artDataUrl) image.setAttribute('href', artDataUrl)
    else image.remove()
  }
  const style = document.createElementNS('http://www.w3.org/2000/svg', 'style')
  style.textContent = await embeddedFontCss()
  clone.insertBefore(style, clone.firstChild)
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  return new XMLSerializer().serializeToString(clone)
}

/** Renders the SVG frame to a PNG blob at its own pixel size (750 × 1050 for cards). */
export async function exportPng(
  svg: SVGSVGElement,
  artDataUrl: string | null,
  size: { width: number; height: number },
): Promise<Blob> {
  await document.fonts?.ready
  const markup = await standaloneSvg(svg, artDataUrl)
  const svgUrl = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml' }))
  try {
    const img = new Image()
    img.decoding = 'async'
    img.src = svgUrl
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = size.width
    canvas.height = size.height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas is not available in this browser.')
    ctx.drawImage(img, 0, 0, size.width, size.height)
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('PNG export failed.'))),
        'image/png',
      ),
    )
  } finally {
    URL.revokeObjectURL(svgUrl)
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const href = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = href
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(href), 1000)
}
