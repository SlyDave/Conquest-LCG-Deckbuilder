import { defineComponent, h, type Component } from 'vue'
import { UApp } from '#components'

/**
 * Wraps a page or component in UApp, as app.vue does, so Nuxt UI parts that need its providers
 * (tooltips, toasts) work under `mountSuspended`.
 */
export function withApp(component: Component, props: Record<string, unknown> = {}): Component {
  return defineComponent({
    name: 'WithApp',
    setup() {
      return () => h(UApp, null, { default: () => h(component, props) })
    },
  })
}
