<template>
  <footer class="metal-texture gilt-edge-t mt-16">
    <div class="mx-auto max-w-(--ui-container) px-4 py-10 sm:px-6 lg:px-8">
      <div class="grid gap-8 md:grid-cols-[auto_1fr] md:items-start md:gap-12">
        <div class="flex flex-col items-start gap-3">
          <AppWordmark size="sm" />
          <p class="max-w-56 text-sm text-muted">
            Deckbuilding for the Warhammer 40,000: Conquest living card game.
          </p>
        </div>
        <div class="grid gap-6 text-sm sm:grid-cols-2">
          <section aria-labelledby="footer-disclaimer">
            <h2 id="footer-disclaimer" class="eyebrow mb-2">Disclaimer</h2>
            <p class="text-muted">
              Conquest Deckbuilder is an unofficial fan site. It is not produced, endorsed or
              supported by, or affiliated with, Games Workshop or Fantasy Flight Games. Warhammer
              40,000 and all related marks, names and images are trademarks of Games Workshop Ltd.
              Card images and card text © their respective owners.
            </p>
          </section>
          <section aria-labelledby="footer-credits">
            <h2 id="footer-credits" class="eyebrow mb-2">Credits</h2>
            <ul class="space-y-1 text-muted">
              <li>
                Source code on
                <a
                  class="link"
                  href="https://github.com/SlyDave/warhammer-conquest-manager"
                  rel="noopener"
                  target="_blank"
                  >GitHub</a
                >. A rewrite of the open-source
                <a
                  class="link"
                  href="https://github.com/C-C-Coalback/Conquest-LCG-Deckbuilder"
                  rel="noopener"
                  target="_blank"
                  >Conquest LCG Deckbuilder</a
                >
                by C-C-Coalback.
              </li>
              <li>
                Icons by Font Awesome. Typefaces Black Ops One, Saira, Share Tech Mono and Rubik
                Dirt, Creepster, Metal Mania, Oxanium, Michroma, New Rocker, Uncial Antiqua (SIL
                Open Font Licence).
              </li>
              <li>Faction and game symbols drawn for this site.</li>
            </ul>
          </section>
        </div>
      </div>
      <GiltDivider glyph="cog" class="mt-8" />
      <p class="mt-4 text-center font-mono text-xs text-dimmed">
        Thought for the day: a well-built deck is its own reward.
      </p>
    </div>
  </footer>
</template>

<style scoped>
.link {
  color: var(--ui-text-highlighted);
  text-decoration: underline;
  text-decoration-color: var(--rule);
  text-underline-offset: 3px;
}
.link:hover {
  text-decoration-color: currentColor;
}
</style>
