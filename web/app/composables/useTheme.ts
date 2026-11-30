import { DEFAULT_THEME, THEMES, isThemeId, themeById } from '~/utils/themes'

export const THEME_COOKIE = 'theme'

/**
 * The site colour theme. Stored in a long-lived cookie so the server renders
 * <html data-theme="..."> straight away (no flash of the default theme), and shared across
 * components through useState.
 */
export function useTheme() {
  const cookie = useCookie<string | null>(THEME_COOKIE, {
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
    path: '/',
  })
  const state = useState<string>(THEME_COOKIE, () =>
    isThemeId(cookie.value) ? cookie.value : DEFAULT_THEME,
  )
  const theme = computed<string>({
    get: () => state.value,
    set: (id) => {
      const next = isThemeId(id) ? id : DEFAULT_THEME
      state.value = next
      cookie.value = next
    },
  })
  return { theme, current: computed(() => themeById(theme.value)), themes: THEMES }
}
