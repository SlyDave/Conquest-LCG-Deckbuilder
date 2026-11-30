---
format: apoka
updated: 2026-11-30
source: conquestdb/cards/views.py (hard-coded banned_cards)
---

# Ban list

The Apoka format's ban list (the `format:` line names the format it applies to: `ffg`, `apoka`
or `anything-goes`). In Apoka, banned cards may stay in a deck but cannot be played, so the deck
builder shows a warning rather than an error. To edit, add or remove a bullet: one card per line,
the card name followed by its slug in backticks (the slug is what the app reads; see
`web/data/seed/cards.json`). Update `updated:` in the front matter when you change the list.

Provenance: the Apoka “Cycle” cards First Dawn, Last Dawn and Virgin Dusk, whose combined
text bans exactly these 15 cards.

- Archon's Palace `archons-palace`
- Bonesinger Choir `bonesinger-choir`
- Corrupted Teleportarium `corrupted-teleportarium`
- Crypt of Saint Camila `crypt-of-saint-camila`
- Doom `doom`
- Exterminatus `exterminatus`
- Gun Drones `gun-drones`
- Land Speeder Vengeance `land-speeder-vengeance`
- Mind Shackle Scarab `mind-shackle-scarab`
- Purveyor of Hubris `purveyor-of-hubris`
- Smasha Gun Battery `smasha-gun-battery`
- Sowing Chaos `sowing-chaos`
- Squiggoth Brute `squiggoth-brute`
- The Prince's Might `the-princes-might`
- Warpstorm `warpstorm`
