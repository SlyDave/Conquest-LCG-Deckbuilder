/**
 * Data for the per-format Rules FAQ tabs and the format comparison. Everything rule-like comes from
 * the shared rules engine (`buildFormats`, `WARLORD_RULES`, `PLEDGE_RULES`) or the formats API, so
 * the page cannot drift from what the deck builder checks. The only hand-kept data is the name and
 * origin of the few cards whose text changes deck building; a unit test checks it against the seed.
 */
import {
  buildFormats,
  DEFAULT_FORMAT,
  FORMAT_SLUGS,
  isFormatSlug,
  type FormatSlug,
} from '#shared/rules/formats'
import type { BanMode, ErrataPolicy } from '#shared/rules/types'
import { PLEDGE_RULES, WARLORD_RULES } from '#shared/rules/warlordRules'
import { FORMAT_GUIDES } from '~/utils/format-guides'

export type RulesTab = FormatSlug | 'compare'
export const RULES_TABS: readonly RulesTab[] = [...FORMAT_SLUGS, 'compare']

/** The tab named by `?format=`, falling back to the default format. */
export function parseRulesTab(value: unknown): RulesTab {
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string') return DEFAULT_FORMAT
  return raw === 'compare' || isFormatSlug(raw) ? raw : DEFAULT_FORMAT
}

export type CardOrigin = 'ffg' | 'apoka'

/** Who published a card or pack: Fantasy Flight Games, or the fan-made Apoka team. */
export const ORIGIN_LABELS: Record<CardOrigin, string> = {
  ffg: 'Official FFG',
  apoka: 'Unofficial – Apoka',
}

export interface RuleCard {
  name: string
  /** The pack the card was printed in. */
  pack: string
  origin: CardOrigin
}

/** The cards whose text changes deck building (the rules engine stores only slugs). */
export const RULE_CARDS: Readonly<Record<string, RuleCard>> = {
  'commander-starblaze': { name: 'Commander Starblaze', pack: 'Decree of Ruin', origin: 'ffg' },
  gorzod: { name: 'Gorzod', pack: 'Deadly Salvage', origin: 'ffg' },
  'farseer-tadheris': {
    name: 'Farseer Tadheris',
    pack: 'Herald of the Plague God',
    origin: 'apoka',
  },
  'kariaq-dreadking': { name: 'Kariaq Dreadking', pack: 'Last Stand', origin: 'apoka' },
  yvraine: { name: 'Yvraine', pack: 'The Laughing God', origin: 'apoka' },
  'holy-crusade': { name: 'Holy Crusade', pack: 'For the Enclaves', origin: 'apoka' },
}

const titleCase = (slug: string) =>
  slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')

function ruleCard(slug: string): RuleCard {
  // Unknown cards are assumed fan-made, so FFG never shows a rule it may not have.
  return RULE_CARDS[slug] ?? { name: titleCase(slug), pack: '', origin: 'apoka' }
}

/** One format as the rules page needs it. */
export interface RulesFormat {
  slug: FormatSlug
  name: string
  /** Only cards from official FFG packs are legal. */
  officialOnly: boolean
  banMode: BanMode
  errata: ErrataPolicy
  minimumDeckSize: number
  maxCopies: number
  deckNameMax: number
  pledgeCountsTowardsMinimum: boolean
  /** From the formats API; `null` until (or unless) it has loaded. */
  bannedCount: number | null
  isDefault: boolean
}

/** The subset of the formats API's `FormatSummary` used here. */
export interface ApiFormatSummary {
  slug: string
  name: string
  bannedCount: number
  isDefault: boolean
  rules?: {
    allowedPacks: string[] | null
    banMode: BanMode
    errata: ErrataPolicy
    minimumDeckSize: number
    maxCopies: number
    deckNameMax: number
    pledgeCountsTowardsMinimum: boolean
  } | null
}

/**
 * The three formats in tab order. Policy comes from the shared engine's `buildFormats`; when the
 * formats API has answered, its values (and ban counts) take precedence.
 */
export function rulesFormats(api: readonly ApiFormatSummary[] = []): RulesFormat[] {
  // Packs and bans are only needed for the pack/ban sets, which this page summarises separately.
  const built = buildFormats({ banList: [], packs: [] })
  return FORMAT_SLUGS.map((slug) => {
    const base = built[slug]
    const live = api.find((f) => f.slug === slug)
    const rules = live?.rules
    return {
      slug,
      name: live?.name ?? base.name,
      officialOnly: rules ? rules.allowedPacks !== null : base.allowedPacks !== null,
      banMode: rules?.banMode ?? base.banMode,
      errata: rules?.errata ?? base.errata,
      minimumDeckSize: rules?.minimumDeckSize ?? base.minimumDeckSize,
      maxCopies: rules?.maxCopies ?? base.maxCopies,
      deckNameMax: rules?.deckNameMax ?? base.deckNameMax,
      pledgeCountsTowardsMinimum:
        rules?.pledgeCountsTowardsMinimum ?? base.pledgeCountsTowardsMinimum,
      bannedCount: live?.bannedCount ?? null,
      isDefault: live?.isDefault ?? slug === DEFAULT_FORMAT,
    }
  })
}

/** Whether a card of this origin is legal in the format. */
export function originAllowed(format: Pick<RulesFormat, 'officialOnly'>, origin: CardOrigin) {
  return !format.officialOnly || origin === 'ffg'
}

export interface RuleException {
  slug: string
  name: string
  pack: string
  origin: CardOrigin
  text: string
  noPledge: boolean
}

/** Warlords whose text changes deck building and that are legal in the format. */
export function warlordExceptions(format: Pick<RulesFormat, 'officialOnly'>): RuleException[] {
  return Object.entries(WARLORD_RULES)
    .map(([slug, rule]) => ({
      slug,
      ...ruleCard(slug),
      text: rule.cardText,
      noPledge: rule.pledgeAllowed === false,
    }))
    .filter((w) => originAllowed(format, w.origin))
}

/** Pledges with deck-building text that are legal in the format. */
export function pledgeExceptions(format: Pick<RulesFormat, 'officialOnly'>): RuleException[] {
  return Object.entries(PLEDGE_RULES)
    .map(([slug, rule]) => ({ slug, ...ruleCard(slug), text: rule.cardText, noPledge: false }))
    .filter((p) => originAllowed(format, p.origin))
}

/** Every pledge card is from an Apoka pack, so pledges exist only where Apoka cards are legal. */
export function pledgesAllowed(format: Pick<RulesFormat, 'officialOnly'>): boolean {
  return originAllowed(format, 'apoka')
}

const guideFact = (slug: string, label: string) =>
  FORMAT_GUIDES[slug]?.facts.find((f) => f.label === label)?.value

export function cardPoolText(format: RulesFormat): string {
  return format.officialOnly
    ? 'Official FFG packs only'
    : 'Every pack: official FFG and unofficial Apoka'
}

export function banListText(format: RulesFormat): string {
  const fact = guideFact(format.slug, 'Ban list')
  if (format.banMode === 'ignore') return fact ?? 'None'
  const count = format.bannedCount === null ? '' : `${format.bannedCount} cards. `
  return format.banMode === 'warn'
    ? `${count}Banned cards may be put in a deck but cannot be played`
    : `${count}Banned cards cannot be put in a deck`
}

const ERRATA_TEXT: Record<ErrataPolicy, string> = {
  none: 'None: every card is played as printed',
  latest: 'The latest Apoka errata apply',
  optional: 'Optional: agree with your opponent',
}

export function errataText(format: RulesFormat): string {
  return ERRATA_TEXT[format.errata]
}

export function pledgeText(format: RulesFormat): string {
  if (!pledgesAllowed(format)) return 'None: every pledge is an Apoka card'
  return `One optional pledge, set aside at the start; it ${
    format.pledgeCountsTowardsMinimum ? 'counts' : 'does not count'
  } towards the ${format.minimumDeckSize}`
}

const listNames = (items: { name: string }[]) =>
  items.length ? items.map((i) => i.name).join(', ') : 'None'

export interface CompareRow {
  key: string
  label: string
  values: Record<FormatSlug, string>
  /** True when at least two formats disagree. */
  differs: boolean
}

/** The side-by-side comparison of every rule the formats are built from. */
export function compareFormats(formats: readonly RulesFormat[]): CompareRow[] {
  const row = (key: string, label: string, value: (f: RulesFormat) => string): CompareRow => {
    const values = Object.fromEntries(formats.map((f) => [f.slug, value(f)])) as Record<
      FormatSlug,
      string
    >
    return { key, label, values, differs: new Set(Object.values(values)).size > 1 }
  }
  return [
    row('pool', 'Card pool', cardPoolText),
    row('bans', 'Ban list', banListText),
    row('errata', 'Errata', errataText),
    row('warlord', 'Warlord', () => 'One, with its signature squad in exactly the printed numbers'),
    row('minimum', 'Deck minimum', (f) => `${f.minimumDeckSize} cards, signature squad included`),
    row(
      'copies',
      'Copies per card',
      (f) => `Up to ${f.maxCopies} by title; signature cards exempt`,
    ),
    row('ally', 'Allied faction', () => 'Up to one, next to yours on the Alignment wheel'),
    row('loyal', 'Loyal and signature cards', () => 'Own faction only, never from an ally'),
    row(
      'tyranids',
      'Tyranids',
      () => 'No ally; neutral non-units only; exactly one synapse unit outside the deck',
    ),
    row(
      'necrons',
      'Necrons',
      () => 'No ally; common army units from any wheel faction; any neutral cards',
    ),
    row('pledges', 'Pledges', pledgeText),
    row('warlord-exceptions', 'Warlord exceptions', (f) => listNames(warlordExceptions(f))),
    row('pledge-exceptions', 'Pledge exceptions', (f) => listNames(pledgeExceptions(f))),
    row('name', 'Deck name', (f) => `Up to ${f.deckNameMax} characters`),
  ]
}
