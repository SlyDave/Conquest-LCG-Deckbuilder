<script setup lang="ts">
import {
  cycleState,
  formatAvailability,
  isSinglePackCycle,
  releaseSections,
  releaseSummary,
  sectionState,
  setCycles,
  setPack,
  unofficialTag,
  type FilterFormat,
  type ReleaseCycle,
  type ReleaseSelection,
  type TriState,
} from '~/utils/card-filters'
import { TOOLTIP_UI } from '~/utils/stat-help'

/**
 * The "Pack or cycle" filter: a popover of checkboxes, official FFG cycles first, then each
 * unofficial source. A section or cycle checkbox selects or clears everything in it and shows
 * a dash when only some is selected. Choices combine as any-of.
 */
const props = defineProps<{
  cycles: ReleaseCycle[] | null | undefined
  selection: ReleaseSelection
  /** The format filter in force: packs outside it are disabled. */
  format?: FilterFormat | null
}>()
const emit = defineEmits<{ update: [selection: ReleaseSelection] }>()

const all = computed(() => props.cycles ?? [])
const sections = computed(() => releaseSections(all.value))
const availability = computed(() => formatAvailability(props.format))
const summary = computed(() => releaseSummary(all.value, props.selection))
const triggerLabel = computed(() => {
  const names = summary.value
  if (names.length === 0) return 'Any pack'
  if (names.length <= 2) return names.join(', ')
  return `${names.slice(0, 2).join(', ')} +${names.length - 2}`
})

function onSection(cycles: ReleaseCycle[], value: TriState) {
  emit(
    'update',
    setCycles(
      all.value,
      props.selection,
      cycles.map((c) => c.slug),
      value === true,
      availability.value.packAllowed,
    ),
  )
}
function onCycle(cycle: ReleaseCycle, value: TriState) {
  emit(
    'update',
    setCycles(
      all.value,
      props.selection,
      [cycle.slug],
      value === true,
      availability.value.packAllowed,
    ),
  )
}
function onPack(slug: string, value: TriState) {
  emit('update', setPack(all.value, props.selection, slug, value === true))
}
function clear() {
  emit('update', { cycle: [], pack: [] })
}

const sectionDisabled = (cycles: ReleaseCycle[]) =>
  !cycles.some((c) => availability.value.cycleAllowed(c))
const sectionValue = (cycles: ReleaseCycle[]) =>
  sectionState({ cycles }, props.selection, all.value, availability.value.packAllowed)
</script>

<template>
  <UPopover :content="{ align: 'start', side: 'bottom' }">
    <UButton
      color="neutral"
      variant="outline"
      block
      trailing-icon="i-fas-chevron-down"
      :loading="!props.cycles"
      class="justify-between normal-case tracking-normal font-normal"
      :class="summary.length ? 'text-highlighted' : 'text-dimmed'"
      :aria-label="`Pack or cycle: ${summary.length ? summary.join(', ') : 'any pack'}`"
      data-testid="release-picker"
    >
      <span class="truncate">{{ triggerLabel }}</span>
    </UButton>

    <template #content>
      <div
        class="max-h-[min(70vh,34rem)] w-[min(92vw,22rem)] overflow-y-auto p-3 text-sm"
        data-testid="release-options"
      >
        <div class="mb-2 flex items-center justify-between gap-2">
          <p class="text-xs text-muted">Shows cards from any ticked pack or cycle.</p>
          <UButton
            v-if="summary.length"
            size="xs"
            color="neutral"
            variant="ghost"
            label="Clear"
            @click="clear"
          />
        </div>
        <fieldset
          v-for="section in sections"
          :key="section.key"
          class="release-section mt-3 first-of-type:mt-0"
          :data-section="section.key"
        >
          <UTooltip
            :ui="TOOLTIP_UI"
            :text="availability.packReason ?? ''"
            :disabled="!sectionDisabled(section.cycles) || !availability.packReason"
          >
            <div>
              <UCheckbox
                :model-value="sectionValue(section.cycles)"
                :disabled="sectionDisabled(section.cycles)"
                :label="section.label"
                :description="
                  sectionDisabled(section.cycles) && props.format
                    ? `Not in the ${props.format.name} format`
                    : undefined
                "
                :ui="{ label: 'section-label' }"
                :data-testid="`release-section-${section.key}`"
                @update:model-value="(v: TriState) => onSection(section.cycles, v)"
              />
            </div>
          </UTooltip>
          <ul class="mt-1.5 space-y-1 border-s border-(--rule-soft) ps-3">
            <li v-for="cycle in section.cycles" :key="cycle.slug">
              <UTooltip
                :ui="TOOLTIP_UI"
                :text="availability.packReason ?? ''"
                :disabled="availability.cycleAllowed(cycle) || !availability.packReason"
              >
                <div>
                  <UCheckbox
                    :model-value="cycleState(cycle, props.selection, all)"
                    :disabled="!availability.cycleAllowed(cycle)"
                    :data-testid="`release-cycle-${cycle.slug}`"
                    @update:model-value="(v: TriState) => onCycle(cycle, v)"
                  >
                    <template #label>
                      <span class="font-semibold text-highlighted">{{
                        isSinglePackCycle(cycle) ? cycle.name : `All of ${cycle.name}`
                      }}</span>
                      <span v-if="!cycle.official" class="ms-1 text-xs text-muted">{{
                        unofficialTag(cycle)
                      }}</span>
                    </template>
                  </UCheckbox>
                </div>
              </UTooltip>
              <ul v-if="!isSinglePackCycle(cycle)" class="mt-1 mb-1.5 space-y-1 ps-6">
                <li v-for="pack in cycle.packs" :key="pack.slug">
                  <UCheckbox
                    size="sm"
                    :model-value="
                      cycleState(cycle, props.selection, all) === true ||
                      props.selection.pack.includes(pack.slug)
                    "
                    :disabled="!availability.packAllowed(pack.slug)"
                    :label="pack.name"
                    :data-testid="`release-pack-${pack.slug}`"
                    @update:model-value="(v: TriState) => onPack(pack.slug, v)"
                  />
                </li>
              </ul>
            </li>
          </ul>
        </fieldset>
      </div>
    </template>
  </UPopover>
</template>

<style scoped>
.release-section :deep(.section-label) {
  font-family: var(--font-display);
  font-size: 0.75rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--ui-text-toned);
}
</style>
