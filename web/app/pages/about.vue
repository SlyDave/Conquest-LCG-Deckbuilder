<script setup lang="ts">
/** About this site: what it does, the game, Tabletop Simulator, the API, credits and disclaimer. */
const FEATURES = [
  {
    to: '/cards',
    icon: 'i-fas-layer-group',
    title: 'Search the cards',
    text: 'Every card and planet, with errata, FAQ entries and rules clarifications on its page.',
  },
  {
    to: '/builder',
    icon: 'i-fas-pen-to-square',
    title: 'Build decks',
    text: 'Pick a warlord and the builder checks the deck against the rules of your format as you go.',
  },
  {
    to: '/decks',
    icon: 'i-fas-book',
    title: 'Share decks',
    text: 'Publish your decks, and like and comment on other players’ decks.',
  },
  {
    to: '/collection',
    icon: 'i-fas-box-open',
    title: 'Track your collection',
    text: 'Mark the packs you own, then search and build with only the cards you have.',
  },
  {
    to: '/formats',
    icon: 'i-fas-scale-balanced',
    title: 'Formats and ban lists',
    text: 'The official FFG card pool, the community Apoka cycles, and what each format bans.',
  },
  {
    to: '/print',
    icon: 'i-fas-print',
    title: 'Print proxies',
    text: 'Print a deck’s cards to play with at the table.',
  },
] as const

useSeoMeta({
  title: 'About · Conquest Deckbuilder',
  description:
    'What Conquest Deckbuilder is: an unofficial fan site for building, sharing and playing Warhammer 40,000: Conquest decks.',
})
</script>

<template>
  <div class="mx-auto max-w-4xl px-4 pt-8 pb-16 sm:px-6 lg:px-8">
    <header class="mb-8">
      <p class="eyebrow">About this site</p>
      <h1 class="stencil text-3xl sm:text-4xl">About Conquest Deckbuilder</h1>
      <p class="mt-3 text-lg text-toned">
        A free, unofficial fan site for <strong>Warhammer 40,000: Conquest</strong>, the living card
        game from Fantasy Flight Games. The game lives on through its players and the community’s
        own Apoka cycles, and this site helps you build, share and play decks for it.
      </p>
    </header>

    <section aria-labelledby="about-features" class="mb-10">
      <h2 id="about-features" class="stencil mb-4 text-xl">What you can do here</h2>
      <ul class="grid gap-3 sm:grid-cols-2" data-testid="about-features">
        <li v-for="f in FEATURES" :key="f.to">
          <NuxtLink
            :to="f.to"
            class="plate metal-texture flex h-full gap-3 p-4 transition-colors hover:border-primary"
          >
            <UIcon :name="f.icon" class="mt-0.5 size-5 shrink-0 text-primary" />
            <span>
              <span class="block font-semibold text-highlighted">{{ f.title }}</span>
              <span class="mt-1 block text-sm text-muted">{{ f.text }}</span>
            </span>
          </NuxtLink>
        </li>
      </ul>
    </section>

    <div class="grid gap-6 md:grid-cols-2">
      <PlatePanel title="New to the game?" eyebrow="Learn to play">
        <p class="text-sm text-toned">
          Conquest is a two-player card game of warlords fighting across a line of planets. Watch
          <a
            class="link"
            href="https://www.youtube.com/watch?v=NE8NL9PfjXU"
            rel="noopener"
            target="_blank"
            >The Hive Tyrant’s tutorial</a
          >
          to learn how it plays, see the game on
          <a
            class="link"
            href="https://boardgamegeek.com/boardgame/156776/warhammer-40000-conquest"
            rel="noopener"
            target="_blank"
            >BoardGameGeek</a
          >, or read the <NuxtLink to="/rules" class="link">deck-building rules</NuxtLink>.
        </p>
      </PlatePanel>

      <PlatePanel title="Play online" eyebrow="Tabletop Simulator">
        <p class="text-sm text-toned">
          Any deck can be played in the
          <a
            class="link"
            href="https://steamcommunity.com/sharedfiles/filedetails/?id=2471847304"
            rel="noopener"
            target="_blank"
            >Tabletop Simulator add-on</a
          >. On the deck’s page, open the export menu, copy the deck key and paste it into the
          add-on. You can also download the deck as a Tabletop Simulator object, or as text or an
          OCTGN list.
        </p>
      </PlatePanel>

      <PlatePanel title="For developers" eyebrow="The API">
        <p class="text-sm text-toned">
          Cards, planets, packs, formats and published decks are available as JSON. The
          <a class="link" href="/api/docs">API reference</a> lists every endpoint and lets you try
          them in the browser.
        </p>
      </PlatePanel>

      <PlatePanel title="Source and credits" eyebrow="Who made this">
        <p class="text-sm text-toned">
          The site is open source on
          <a
            class="link"
            href="https://github.com/SlyDave/warhammer-conquest-manager"
            rel="noopener"
            target="_blank"
            >GitHub</a
          >. It is a rewrite of C-C-Coalback’s
          <a
            class="link"
            href="https://github.com/C-C-Coalback/Conquest-LCG-Deckbuilder"
            rel="noopener"
            target="_blank"
            >Conquest LCG Deckbuilder</a
          >. Thanks to warder808 for the Tabletop Simulator add-on, and to zzorba, creator of the
          earlier ConquestDB.
        </p>
      </PlatePanel>
    </div>

    <GiltDivider glyph="cog" class="my-10" />

    <section aria-labelledby="about-disclaimer" class="text-sm text-muted">
      <h2 id="about-disclaimer" class="eyebrow mb-2">Disclaimer</h2>
      <p>
        Conquest Deckbuilder is an unofficial fan site. It is not produced, endorsed or supported
        by, or affiliated with, Games Workshop or Fantasy Flight Games. Warhammer 40,000 and all
        related marks, names and images are trademarks of Games Workshop Ltd. Card images and card
        text © their respective owners.
      </p>
    </section>
  </div>
</template>
