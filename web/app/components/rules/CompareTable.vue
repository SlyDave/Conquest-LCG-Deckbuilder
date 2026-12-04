<script setup lang="ts">
import { FORMAT_GUIDES } from '~/utils/format-guides'
import { compareFormats, ORIGIN_LABELS, type RulesFormat } from '~/utils/rules-formats'

/**
 * Every rule the formats are built from, side by side. Rows where the formats disagree are marked
 * and can be shown on their own.
 */
const props = defineProps<{ formats: RulesFormat[] }>()

const onlyDifferences = ref(false)
const rows = computed(() => compareFormats(props.formats))
const differing = computed(() => rows.value.filter((r) => r.differs).length)
const shown = computed(() =>
  onlyDifferences.value ? rows.value.filter((r) => r.differs) : rows.value,
)
</script>

<template>
  <section aria-labelledby="compare-h" data-testid="rules-compare">
    <div class="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div class="max-w-2xl">
        <h2 id="compare-h" class="stencil text-2xl">Compare the formats</h2>
        <p class="mt-2 text-toned">
          The deck-building rules are the same in every format. What changes is the card pool, the
          ban list and errata, and the fan-made cards and pledges that come with Apoka.
          <strong class="text-highlighted">{{ differing }} of {{ rows.length }}</strong>
          rules differ.
        </p>
      </div>
      <USwitch
        v-model="onlyDifferences"
        label="Show only differences"
        data-testid="only-differences"
      />
    </div>

    <div class="plate metal-texture overflow-x-auto">
      <table class="compare-table w-full min-w-[44rem] text-start text-sm">
        <caption class="sr-only">
          Deck-building rules in each format; rows marked “Differs” are not the same in every
          format.
        </caption>
        <thead>
          <tr>
            <th scope="col" class="w-44">Rule</th>
            <th v-for="f in props.formats" :key="f.slug" scope="col">
              <NuxtLink
                :to="{ path: '/rules', query: { format: f.slug } }"
                class="inline-flex items-center gap-2 font-display text-base text-highlighted normal-case hover:text-primary"
              >
                <UIcon :name="FORMAT_GUIDES[f.slug]?.icon ?? 'i-fas-scale-balanced'" />
                {{ f.name }}
              </NuxtLink>
              <span class="mt-0.5 block text-[0.7rem] font-normal tracking-wider text-muted">
                {{ f.officialOnly ? ORIGIN_LABELS.ffg : `FFG + ${ORIGIN_LABELS.apoka}` }}
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="row in shown"
            :key="row.key"
            :data-row="row.key"
            :data-differs="row.differs ? 'true' : 'false'"
            :class="{ differs: row.differs }"
          >
            <th scope="row">
              <span class="block text-highlighted">{{ row.label }}</span>
              <UBadge
                v-if="row.differs"
                color="warning"
                variant="subtle"
                size="sm"
                icon="i-fas-triangle-exclamation"
                class="mt-1"
                >Differs</UBadge
              >
              <span v-else class="mt-1 block text-xs text-muted">Same in all</span>
            </th>
            <td v-for="f in props.formats" :key="f.slug" :data-format="f.slug">
              {{ row.values[f.slug] }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.compare-table th,
.compare-table td {
  padding: 0.75rem 1rem;
  vertical-align: top;
  text-align: start;
  border-bottom: 1px solid var(--rule-soft);
}
.compare-table thead th {
  font-size: 0.7rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--ui-text-muted);
  border-bottom: 2px solid var(--rule);
}
.compare-table tbody th {
  font-weight: 600;
}
.compare-table td {
  color: var(--ui-text-toned);
}
.compare-table tr.differs {
  background: color-mix(in oklab, var(--color-gilt-400) 9%, transparent);
}
.compare-table tr.differs th {
  box-shadow: inset 3px 0 0 var(--color-gilt-400);
}
.compare-table tr.differs td {
  color: var(--ui-text-highlighted);
}
.compare-table tbody tr:last-child > * {
  border-bottom: 0;
}
</style>
