import { defineAsyncComponent, type Component } from 'vue'
import {
  SKIN_PARTS,
  isSkinId,
  skinById,
  skinForTheme,
  type SkinId,
  type SkinPart,
} from '~/utils/skins'

/**
 * Skin parts discovered by file name: app/components/skins/<skin>/<Part>.vue, where <Part>
 * is one of SKIN_PARTS. Each part is its own chunk, loaded only when its skin is in use, so a
 * visitor downloads one faction's artwork rather than all of them. Async components render
 * on the server and hydrate once their chunk arrives, so the skinned markup still matches.
 */
const modules = import.meta.glob<Component>('../components/skins/*/*.vue', { import: 'default' })

const PARTS: Partial<Record<SkinId, Partial<Record<SkinPart, Component>>>> = {}
for (const [path, load] of Object.entries(modules)) {
  const match = /skins\/([^/]+)\/([^/]+)\.vue$/.exec(path)
  if (!match) continue
  const [, skin, part] = match
  if (!isSkinId(skin) || !(SKIN_PARTS as readonly string[]).includes(part!)) continue
  ;(PARTS[skin] ??= {})[part as SkinPart] = defineAsyncComponent(load)
}

/** The part a skin supplies, or undefined so the caller renders its imperial default. */
export function skinPart(skin: SkinId, part: SkinPart): Component | undefined {
  return PARTS[skin]?.[part]
}

/**
 * The faction skin, derived from the colour theme (useTheme), so it shares the theme cookie
 * and is known during SSR. `part(name)` returns a reactive replacement component or undefined.
 */
export function useSkin() {
  const { theme } = useTheme()
  const skin = computed<SkinId>(() => skinForTheme(theme.value))
  return {
    skin,
    current: computed(() => skinById(skin.value)),
    part: (name: SkinPart) => computed(() => skinPart(skin.value, name)),
  }
}
