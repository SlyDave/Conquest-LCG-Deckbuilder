import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { nextTick } from 'vue'
import ThemePicker from '~/components/ThemePicker.vue'

const settle = () => new Promise((resolve) => setTimeout(resolve, 30))

describe('colour theme', () => {
  it('defaults to the Ultramarines theme', () => {
    const { theme, current } = useTheme()
    expect(theme.value).toBe('ultramarines')
    expect(current.value.label).toBe('Ultramarines')
  })

  it('persists the choice in a cookie and shares it between callers', async () => {
    const a = useTheme()
    a.theme.value = 'salamanders'
    await nextTick()
    expect(document.cookie).toContain('theme=salamanders')
    expect(useTheme().theme.value).toBe('salamanders')
    expect(useTheme().current.value.label).toBe('Salamanders')
  })

  it('puts the theme on <html data-theme>', async () => {
    useTheme().theme.value = 'bad-moons'
    await settle()
    expect(document.documentElement.getAttribute('data-theme')).toBe('bad-moons')
  })

  it('falls back to the default for unknown ids', async () => {
    const { theme } = useTheme()
    theme.value = 'khorne-berzerkers'
    await nextTick()
    expect(theme.value).toBe('ultramarines')
    expect(document.cookie).toContain('theme=ultramarines')
  })

  it('names the current theme on the picker button', async () => {
    useTheme().theme.value = 'blood-angels'
    const wrapper = await mountSuspended(ThemePicker)
    expect(wrapper.get('[data-testid="theme-picker"]').attributes('aria-label')).toBe(
      'Colour theme: Blood Angels',
    )
    const block = await mountSuspended(ThemePicker, { props: { block: true } })
    expect(block.text()).toContain('Theme: Blood Angels')
  })
})
