# Faction skins

A colour theme (`app/utils/themes.ts`) sets colours. A **skin** sets the shapes: wordmark,
divider glyphs, screen displays, plate textures, borders, buttons and the heading font. Each
theme wears one skin (`THEME_SKINS` in `app/utils/skins.ts`; unlisted themes are `imperial`).
The plugin `app/plugins/theme.ts` renders `<html data-theme="…" data-skin="…">` on the server
from the `theme` cookie, so there is no flash. `useSkin()` gives `{ skin, current, part }`.

All skin ids are already registered (`imperial`, `ork`, `necron`, `tyranid`, `chaos`,
`dark-eldar`, `eldar`, `tau`) and mapped to their themes. To build or finish one you only add
files; no shared file needs editing.

## Files a skin adds

1. `app/assets/css/skins/<skin>.css`: picked up by `nuxt.config.ts` by file name. Scope every
   rule to `html[data-skin='<skin>']` (light mode: `html[data-skin='<skin>']:not(.dark)`).
   Put restyles of the shared recipes in `@layer components`; rules that must beat Nuxt UI
   utility classes or the unlayered `h1–h3` font rule go outside any layer. Write fonts as a
   literal `font-family` (not through a custom property) so `@nuxt/fonts` emits the
   `@font-face`; register the npm package in `fonts.families` without `global`.
2. `app/components/skins/<skin>/<Part>.vue`: optional replacement parts, found by file name
   (`useSkin.ts`, `import.meta.glob`). Each part is loaded on demand as an async component,
   so only the active skin's parts are downloaded. Only `.vue` files here: a `.ts` file would be
   registered as a component. A missing part falls back to the imperial markup.

## Parts (props they receive)

| Part                | Used by                     | Props                                      | Notes                                                                                         |
| ------------------- | --------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------- |
| `Wordmark.vue`      | `AppWordmark`               | `size: 'sm'\|'md'\|'lg'\|'xl'`, `subtitle` | Decorative; the wrapper keeps `role="img"` and the name. `sm` must fit the 4rem header.       |
| `Glyph.vue`         | `GiltDivider`, `PuritySeal` | `glyph: 'skull'\|'cog'`                    | Root `<svg viewBox="0 0 24 24">` in `currentColor`; nested inside the seal's SVG too.         |
| `ScreenOverlay.vue` | `CogitatorPanel`            | `tone: 'green'\|'cyan'`, `flicker`         | Absolutely positioned, `aria-hidden`, `pointer-events: none`. No motion when `flicker` false. |
| `PlateDecor.vue`    | `PlatePanel`                | none                                       | Rendered first inside the plate, behind the content.                                          |
| `Loader.vue`        | `ServoSkullLoader`          | size class via `class`                     | Decorative; the wrapper keeps `role="status"` and the label.                                  |

## CSS hooks

`.page-texture` (page background), `.metal-texture`, `.plate`, `.rivets::after`, `.gilt-rule`,
`.gilt-divider`, `.divider-pip`, `.gilt-edge-b` / `.gilt-edge-t` (band edges: header, hero,
footer), `.stencil` (headings), `.eyebrow`, `.cogitator`, `.cogitator__screen`,
`.cogitator[data-flicker='true']`, `.cogitator[data-tone='cyan']`, `.skin-btn` (every Nuxt UI
button; `.skin-btn.bevel` for solid and outline ones).

## Rules

- Card text, stats, rules text, tables and forms keep the body font and AA contrast.
- Motion only on decoration, or brief and rare on screens with `data-flicker='true'`, and none
  under `prefers-reduced-motion`.
- Draw your own SVGs; no Games Workshop artwork or iconography.

`ork` is the worked example.
