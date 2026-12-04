/**
 * Writes app/assets/css/themes.css from the theme definitions in app/utils/themes.ts.
 * Run with `bun scripts/build-themes.ts` after changing a theme; a unit test fails if the
 * committed CSS is out of date.
 */
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { THEMES } from '../app/utils/themes'
import { themeCss } from '../app/utils/theme-palette'

const out = fileURLToPath(new URL('../app/assets/css/themes.css', import.meta.url))
writeFileSync(out, themeCss(THEMES))
console.log(`Wrote ${THEMES.length} themes to ${out}`)
