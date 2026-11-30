/** Resolves the session during server rendering, so the header renders the right state. */
export default defineNuxtPlugin({
  name: 'session-user',
  async setup() {
    if (import.meta.server) await useUser().ensure()
  },
})
