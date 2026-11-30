---
format: apoka
updated: 2026-11-30
source: conquestdb/cards/views.py (hard-coded banned_cards) and the legacy Ban Lists page
---

# Ban list

The Apoka format's ban list (the `format:` line names the format it applies to: `ffg`, `apoka`
or `anything-goes`). In Apoka, banned cards may stay in a deck but cannot be played, so the deck
builder shows a warning rather than an error.

How to edit: each `##` heading is the card that does the banning (Team Apoka bans cards with
"Cycle" cards), and the paragraph under it explains how that ban works; it is shown on every card
the section bans. Under it goes one bullet per banned card: the card name, its slug in backticks
(the slug is what the app reads; see `web/data/seed/cards.json`), then optionally a dash and a
reason specific to that card, which is shown on the card's page. Update `updated:` in the front
matter when you change the list.

## First Dawn

Banned by the Apoka Cycle card First Dawn, which removes these cards from the game when they would
enter play. First Dawn works differently from the other two Cycle cards: it has a limit, so if you
play two copies of a banned card and both are removed, a third copy can stay in play; and because
First Dawn is itself played, it can be cancelled by Nullify or similar effects, letting a banned
card enter play. In competitive games neither situation is likely to come up.

- Archon's Palace `archons-palace`
- Bonesinger Choir `bonesinger-choir`
- Corrupted Teleportarium `corrupted-teleportarium`
- Gun Drones `gun-drones`
- Land Speeder Vengeance `land-speeder-vengeance`
- Squiggoth Brute `squiggoth-brute`

## Last Dawn

Banned by the Apoka Cycle card Last Dawn: the card cannot be played while Last Dawn is in effect.

- Purveyor of Hubris `purveyor-of-hubris`
- Smasha Gun Battery `smasha-gun-battery`
- Sowing Chaos `sowing-chaos`
- The Prince's Might `the-princes-might`

## Virgin Dusk

Banned by the Apoka Cycle card Virgin Dusk: the card cannot be played while Virgin Dusk is in
effect.

- Crypt of Saint Camila `crypt-of-saint-camila`
- Doom `doom`
- Exterminatus `exterminatus`
- Mind Shackle Scarab `mind-shackle-scarab`
- Warpstorm `warpstorm`
