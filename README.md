# warhammer-conquest-manager

A deckbuilder and collection manager for **Warhammer 40,000: Conquest**, the living card game
from Fantasy Flight Games. See the game on
[BoardGameGeek](https://boardgamegeek.com/boardgame/156776/warhammer-40000-conquest), or learn
to play with [The Hive Tyrant's tutorial](https://www.youtube.com/watch?v=NE8NL9PfjXU).

It is a rewrite of C-C-Coalback's
[Conquest LCG Deckbuilder](https://github.com/C-C-Coalback/Conquest-LCG-Deckbuilder), a Python
Django site, in Nuxt, Bun and TypeScript.

## Features

- Search cards and planets, with rulings, FAQs and errata on each card's page.
- Build decks for a chosen warlord, publish them, and like and comment on other people's decks.
- See deck statistics, and print proxies.
- Track which packs you own, then search only the cards you own or are missing.
- Browse the packs and cycles, the formats and their ban lists, and the rules.
- Make your own cards with the card creator.
- Import decks from ConquestDB text or Tabletop Simulator, and export them as text, OCTGN or
  Tabletop Simulator files.
- A JSON API, with an interactive reference at `/api/docs`.

## Tech stack

Nuxt 4 with Nuxt UI, running on Bun. SQLite through Drizzle ORM. Zod for validation,
nuxt-auth-utils for sessions, Vitest for tests. Icons come from Font Awesome Pro, which needs a
paid registry token.

## Running it locally

You need Docker and a [Font Awesome Pro](https://fontawesome.com/account) package token.

1. Copy `.env.example` to `.env` and set `FONTAWESOME_PACKAGE_TOKEN`. The other settings are
   explained in that file and can stay as they are for development.
2. Start the app:

   ```
   docker compose up --build
   ```

3. Find the address to open:

   ```
   docker compose port web 3000
   ```

   It prints something like `0.0.0.0:3001`; open `http://localhost:3001`.

The app takes the first free port from 3000 to 3010, so it still starts when something else
already uses port 3000. Set `WEB_PORT` in `.env` to choose a different port or range. The
startup log inside the container always says port 3000; that is the container's own port, not
the one on your machine.

The code in `web/` is mounted into the container, so the page reloads when you edit it. The
database lives in a Docker volume and survives restarts. On every start the server loads the
card data from `web/data/seed` and `web/data/rules` into it (set `SEED_ON_START=false` to skip
that).

## Checks

CI runs the same checks on every pull request and on pushes to `main`. Run them inside the
container:

```
docker compose exec web bun run check
```

That runs Prettier, ESLint, the TypeScript type check and the Vitest tests. Each also has its
own script (`fmt:check`, `lint`, `typecheck`, `test`); see `web/package.json`.

## Production image

`web/Dockerfile` has a `prod` target that builds a self-contained image:

```
docker build --target prod --secret id=fontawesome_token,env=FONTAWESOME_PACKAGE_TOKEN -t warhammer-conquest-manager web
docker run -p 3000:3000 -e NUXT_APP_SECRET=<32+ random characters> -v conquest-data:/var/lib/conquest warhammer-conquest-manager
```

The database and uploads are stored in `/var/lib/conquest`; mount a volume there to keep them.
Set `NUXT_APP_SECRET` (for example from `openssl rand -base64 32`) so sign-ins survive restarts,
and set `NUXT_TRUST_PROXY=true` only when the app sits behind a reverse proxy you control.

## Project layout

| Path               | What it holds                                                          |
| ------------------ | ---------------------------------------------------------------------- |
| `web/app`          | Pages, components and styles                                           |
| `web/server`       | API routes, services and the database schema and migrations            |
| `web/shared`       | API contracts and game vocabulary used by both the browser and server |
| `web/data`         | Card and planet data, rulings, the ban list and card images            |
| `web/scripts`      | Asset builds (icons, images, API docs) and the seed script             |
| `web/test`         | Unit and component tests                                               |
| `conquestdb`       | The original Django site, kept as the source of the card data          |

Pack box art is optional: put an image named after the pack's slug in
`web/data/images/packs/` (for example `the-scourge.jpg`; jpg, png or webp) and the packs page
shows it on that pack's tile. Slugs are in `web/data/seed/packs.json`. The image pipeline
converts it on the next start.

The Django code in `conquestdb/` and `requirements.txt` is not run any more.
`web/scripts/legacy/extract_cards.py` reads the card data from it and writes `web/data`; its
header explains how to rerun it.

## Tabletop Simulator

Decks can be played with the
[Tabletop Simulator add-on](https://steamcommunity.com/sharedfiles/filedetails/?id=2471847304).
On a deck's page, open the export menu and choose **Deck key for Tabletop Simulator**, then
paste the key into the add-on's text field. The deck appears from the centre of the table.

Rarely, the add-on spawns two decks in the same place when both are imported at the same time.
To avoid it, move the first deck to your HQ or deck area before importing the second.

To import from your local copy instead of the live site, open the add-on's scripting section
and change the site URL from `conquestdb.com/api/tts/` to `localhost:<port>/api/tts/`, using
the port from `docker compose port web 3000`.

## Credits

Built on C-C-Coalback's
[Conquest LCG Deckbuilder](https://github.com/C-C-Coalback/Conquest-LCG-Deckbuilder). Thanks
to warder808 for letting the Tabletop Simulator add-on import decks from the site, and to
[zzorba](https://github.com/zzorba), creator of the previous conquestdb site.

This is an unofficial fan project. It is not produced, endorsed or supported by, or affiliated
with, Games Workshop or Fantasy Flight Games. Warhammer 40,000 and all related marks, names and
images are trademarks of Games Workshop Ltd.
