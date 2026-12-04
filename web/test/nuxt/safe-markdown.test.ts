import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import SafeMarkdown from '~/components/comments/SafeMarkdown.vue'
import { markdownToPlain, parseMarkdown, safeHref } from '~/utils/markdown'

describe('safe Markdown', () => {
  it('keeps raw HTML as text and never renders script elements', async () => {
    const wrapper = await mountSuspended(SafeMarkdown, {
      props: {
        text: 'Hello <script>alert("x")</script> and <img src=x onerror=alert(1)>\n\n**bold** *it*',
      },
    })
    expect(wrapper.find('script').exists()).toBe(false)
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.text()).toContain('<script>alert("x")</script>')
    expect(wrapper.get('strong').text()).toBe('bold')
    expect(wrapper.get('em').text()).toBe('it')
  })

  it('strips javascript: and other unsafe link targets but keeps the label', async () => {
    const wrapper = await mountSuspended(SafeMarkdown, {
      props: {
        text: '[click](javascript:alert(1)) [tab](java\tscript:alert(1)) [data](data:text/html,x) [ok](https://example.com) [rules](/rules)',
      },
    })
    const hrefs = wrapper.findAll('a').map((a) => a.attributes('href'))
    expect(hrefs).toEqual(['https://example.com', '/rules'])
    expect(wrapper.html()).not.toContain('javascript:')
    expect(wrapper.html()).not.toContain('data:text')
    expect(wrapper.text()).toContain('click')
    const external = wrapper.get('a[href="https://example.com"]')
    expect(external.attributes('rel')).toContain('noopener')
  })

  it('parses headings, lists, quotes, code and card links', () => {
    const blocks = parseMarkdown(
      '# Plan\n\n- one\n- two\n\n> quoted\n\n```\n<b>x</b>\n```\n\nSee [[Fall Back!]]',
    )
    expect(blocks.map((b) => b.kind)).toEqual(['h', 'ul', 'quote', 'code', 'p'])
    const last = blocks[4]!
    expect(last.kind === 'p' && last.children[1]).toMatchObject({
      kind: 'link',
      href: '/cards/fall-back',
      internal: true,
    })
    expect(markdownToPlain('**Bold** move\n\n- a\n- b')).toBe('Bold move a; b')
  })

  it('only allows safe hrefs', () => {
    expect(safeHref('JaVaScRiPt:alert(1)')).toBeNull()
    expect(safeHref('//evil.example')).toBeNull()
    expect(safeHref('vbscript:x')).toBeNull()
    expect(safeHref('mailto:a@b.co')).toBe('mailto:a@b.co')
    expect(safeHref('/decks/abc')).toBe('/decks/abc')
  })
})
