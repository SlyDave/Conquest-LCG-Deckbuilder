import type { Component } from 'vue'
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
 * is one of SKIN_PARTS. Eager, so the server renders the skinned markup and hydration matches.
 */
const modules = import.meta.glob<Component>('../components/skins/*/*.vue', {
  eager: true,
  import: 'default',
})

const PARTS: Partial<Record<SkinId, Partial<Record<SkinPart, Component>>>> = {}
for (const [path, component] of Object.entries(modules)) {
  const match = /skins\/([^/]+)\/([^/]+)\.vue$/.exec(path)
  if (!match) continue
  const [, skin, part] = match
  if (!isSkinId(skin) || !(SKIN_PARTS as readonly string[]).includes(part!)) continue
  ;(PARTS[skin] ??= {})[part as SkinPart] = component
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
