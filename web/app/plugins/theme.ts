/** Puts the chosen colour theme on <html data-theme> during SSR and keeps it in sync. */
export default defineNuxtPlugin(() => {
  const { theme } = useTheme()
  useHead({ htmlAttrs: { 'data-theme': theme } })
})
