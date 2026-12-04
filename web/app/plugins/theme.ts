/**
 * Puts the chosen colour theme on <html data-theme> and its faction skin on <html data-skin>
 * during SSR (no flash), and keeps both in sync.
 */
export default defineNuxtPlugin(() => {
  const { theme } = useTheme()
  const { skin } = useSkin()
  useHead({ htmlAttrs: { 'data-theme': theme, 'data-skin': skin } })
})
