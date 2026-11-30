// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-11-30',
  devtools: { enabled: true },
  modules: ['@nuxt/ui', '@nuxt/eslint', '@nuxt/test-utils/module'],
  css: ['~/assets/css/main.css'],
  typescript: { strict: true, typeCheck: false },
  nitro: { preset: 'bun' },
  app: {
    head: {
      htmlAttrs: { lang: 'en-GB' },
      title: 'Conquest Deckbuilder',
    },
  },
  eslint: { config: { stylistic: false } },
})
