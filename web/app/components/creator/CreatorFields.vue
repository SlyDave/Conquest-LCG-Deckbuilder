<script setup lang="ts">
import { CREATOR_FACTIONS, CREATOR_TYPES, TYPE_LABELS, type CardDesign } from '~/utils/card-creator'
import { FACTIONS } from '~/utils/factions'

/** The card creator's form: every printed field of the card, grouped. */
const design = defineModel<CardDesign>({ required: true })

const typeItems = CREATOR_TYPES.map((t) => ({ label: TYPE_LABELS[t], value: t }))
const factionItems = CREATOR_FACTIONS.map((f) => ({ label: FACTIONS[f].name, value: f }))
const loyaltyItems = [
  { label: 'Common', value: 'common' },
  { label: 'Loyal', value: 'loyal' },
  { label: 'Signature', value: 'signature' },
]

const isPlanet = computed(() => design.value.type === 'planet')
const isWarlord = computed(() => design.value.type === 'warlord')
const isArmy = computed(() => design.value.type === 'army')

const SYMBOLS = [
  { token: '[RESOURCE]', symbol: 'resource', label: 'Resource' },
  { token: '[FAITH]', symbol: 'faith', label: 'Faith' },
  { token: '[MATERIAL]', symbol: 'material', label: 'Material' },
  { token: '[STRONGPOINT]', symbol: 'strongpoint', label: 'Strongpoint' },
  { token: '[TECHNOLOGY]', symbol: 'technology', label: 'Technology' },
] as const

const textArea = useTemplateRef<{ textareaRef?: HTMLTextAreaElement }>('textArea')
function insertToken(token: string) {
  const el = textArea.value?.textareaRef
  const text = design.value.text
  const start = el?.selectionStart ?? text.length
  const end = el?.selectionEnd ?? text.length
  design.value.text = `${text.slice(0, start)}${token}${text.slice(end)}`
  nextTick(() => {
    el?.focus()
    el?.setSelectionRange(start + token.length, start + token.length)
  })
}
</script>

<template>
  <div class="space-y-6" data-testid="creator-fields">
    <PlatePanel title="Card" eyebrow="Identity" :rivets="false">
      <div class="grid gap-4 sm:grid-cols-2">
        <UFormField label="Name" class="sm:col-span-2">
          <UInput v-model="design.name" class="w-full" maxlength="60" data-testid="field-name" />
        </UFormField>
        <UFormField label="Type">
          <USelect
            v-model="design.type"
            :items="typeItems"
            class="w-full"
            data-testid="field-type"
          />
        </UFormField>
        <UFormField v-if="!isPlanet" label="Faction">
          <USelect
            v-model="design.faction"
            :items="factionItems"
            class="w-full"
            data-testid="field-faction"
          />
        </UFormField>
        <UFormField v-if="!isPlanet" label="Loyalty">
          <USelect v-model="design.loyalty" :items="loyaltyItems" class="w-full" />
        </UFormField>
        <UFormField v-if="!isPlanet" label="Unique" class="self-end pb-1.5">
          <USwitch v-model="design.unique" label="Unique card (marked before the name)" />
        </UFormField>
      </div>
    </PlatePanel>

    <PlatePanel title="Statistics" eyebrow="Numbers" :rivets="false">
      <div class="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <UFormField v-if="!isWarlord && !isPlanet" label="Cost">
          <UInputNumber v-model="design.cost" :min="0" :max="20" class="w-full" />
        </UFormField>
        <UFormField v-if="isArmy" label="Command icons">
          <UInputNumber v-model="design.command" :min="0" :max="5" class="w-full" />
        </UFormField>
        <UFormField v-if="!isWarlord && !isPlanet" label="Shields">
          <UInputNumber v-model="design.shields" :min="0" :max="5" class="w-full" />
        </UFormField>
        <template v-if="isArmy || isWarlord">
          <UFormField label="Attack (ATK)">
            <UInputNumber v-model="design.attack" :min="0" :max="20" class="w-full" />
          </UFormField>
          <UFormField label="Hit points (HP)">
            <UInputNumber v-model="design.health" :min="0" :max="30" class="w-full" />
          </UFormField>
        </template>
        <template v-if="isWarlord">
          <UFormField label="Starting resources">
            <UInputNumber
              v-model="design.warlord.startingResources"
              :min="0"
              :max="20"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Starting hand">
            <UInputNumber v-model="design.warlord.startingHand" :min="0" :max="20" class="w-full" />
          </UFormField>
          <UFormField label="Bloodied ATK">
            <UInputNumber
              v-model="design.warlord.bloodiedAttack"
              :min="0"
              :max="20"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Bloodied HP">
            <UInputNumber
              v-model="design.warlord.bloodiedHealth"
              :min="0"
              :max="30"
              class="w-full"
            />
          </UFormField>
        </template>
        <template v-if="isPlanet">
          <UFormField label="Cards won">
            <UInputNumber v-model="design.planet.cards" :min="0" :max="9" class="w-full" />
          </UFormField>
          <UFormField label="Resources won">
            <UInputNumber v-model="design.planet.resources" :min="0" :max="9" class="w-full" />
          </UFormField>
          <fieldset class="col-span-2 sm:col-span-3">
            <legend class="mb-2 text-sm font-medium text-default">Planet types</legend>
            <div class="flex flex-wrap gap-5">
              <UCheckbox v-model="design.planet.material" label="Material" />
              <UCheckbox v-model="design.planet.strongpoint" label="Strongpoint" />
              <UCheckbox v-model="design.planet.technology" label="Technology" />
            </div>
          </fieldset>
        </template>
      </div>
    </PlatePanel>

    <PlatePanel title="Text" eyebrow="Rules and lore" :rivets="false">
      <div class="space-y-4">
        <UFormField v-if="!isPlanet" label="Traits" help="For example: Soldier. Ultramarines.">
          <UInput v-model="design.traits" class="w-full" maxlength="120" />
        </UFormField>
        <UFormField :label="isWarlord ? 'Rules text (hale side)' : 'Rules text'">
          <template #help>
            One ability per line. Triggers such as <strong>Reaction:</strong> or
            <strong>Combat Action:</strong> become bold, and ATK and HP become stat labels.
          </template>
          <UTextarea
            ref="textArea"
            v-model="design.text"
            :rows="5"
            autoresize
            class="w-full"
            data-testid="field-text"
          />
        </UFormField>
        <div class="flex flex-wrap items-center gap-2" role="group" aria-label="Insert a symbol">
          <span class="text-xs tracking-wider text-muted uppercase">Insert</span>
          <UButton
            v-for="s in SYMBOLS"
            :key="s.token"
            size="xs"
            color="neutral"
            variant="outline"
            :aria-label="`Insert ${s.label} symbol`"
            @click="insertToken(s.token)"
          >
            <GameSymbol :name="s.symbol" class="size-4 text-gilt-400" />
            <span class="font-mono normal-case tracking-normal">{{ s.token }}</span>
          </UButton>
        </div>
        <UFormField v-if="isWarlord" label="Rules text (bloodied side)">
          <UTextarea v-model="design.warlord.bloodiedText" :rows="3" autoresize class="w-full" />
        </UFormField>
        <UFormField label="Flavour text" help="Shown in italics below the rules.">
          <UTextarea v-model="design.flavour" :rows="2" autoresize class="w-full" />
        </UFormField>
        <UFormField label="Illustrator" help="Credit whoever made the artwork.">
          <UInput v-model="design.illustrator" class="w-full" maxlength="60" />
        </UFormField>
      </div>
    </PlatePanel>
  </div>
</template>
