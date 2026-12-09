# Kopfnuss Agent Guide

Kopfnuss is an ad-free puzzle site for kids aged 10 and up, in German and English. It is plain HTML, CSS and JavaScript without a build step, deployed to GitHub Pages from `site/` once the tests on `main` pass.

## Structure

- `site/index.html`: the start page, rendered by `site/js/app.js`.
- `site/impressum.html`: the legal notice (Austrian ECG and MedienG) and privacy note in both languages, linked from the footer. Update it when the site starts storing or sending data differently.
- `site/js/games.js`: the list of games (`GAMES`), with id, category, color, icon, name, description and, for games added after the launch, the date they were `added`.
- `site/js/app.js`: the shared game frame, the start page with the daily puzzle, translations of shared texts, theme, language, saving and the streak.
- `site/js/share.js`: share links (seed, scrambled key and time) and the seeded `Math.random`. `site/js/qr.js`: the QR code in the share dialog.
- `site/css/style.css`: colors, the frame and the start page. Every color is a token on `:root`.
- `site/games/<id>/`: one folder per game with `index.html`, `game.js`, `style.css` and its own data (word lists, generators).
- `site/sw.js`: the service worker that caches every file for offline play.
- `site/favicon.svg`: the logo. `site/icon-192.png`, `site/icon-512.png` and `site/apple-touch-icon.png` (the logo on the light background) and `site/og-image.png` (the link preview, 1200 × 630) are rendered from it; render them again when the logo changes. `site/manifest.webmanifest` makes the site installable.

## Rules for every game

Every game runs inside the shared game frame and follows the same layout, controls, texts and end. Read [Docs/agents/game-frame.md](Docs/agents/game-frame.md) before adding or changing a game. In short:

- A game only draws its board (and its input or side panel). The frame owns the game bar, difficulty, progress, timer, tools, rules, settings, messages, the success animation, the end card and saving.
- Every game has the three levels `easy`, `medium` and `hard`. A game may add a fourth, `expert`, when its hardest level is too easy (Königreiche, Sudoku and Zickzack do), or when its easiest level is too hard and the old levels move up one (Feuer und Eis does); it then sets `levels: 4` in `site/js/games.js`, so the start page shows four walnuts. New games start on the level chosen under "Schwierigkeit" in ⚙ (`easy` by default), which is also the level of the daily puzzle; a level the player picks inside a game is remembered for that game.
- Rules use the same template in every game: goal, steps, controls, then levels and options, which the frame adds.
- Every text exists in German and English.
- Words for people in the themed word lists (`site/games/letter-soup/words.js`) list both forms, like `"Lehrer/Lehrerin"`. Games pick one form per word and game with `pickWordForms`, which also drops words with a form too long for the board, so both forms come up equally often. Characters with a fixed gender (Prinzessin, König, Hexe) keep one form.

## Constraints

- No build step, no frameworks, no npm packages at runtime. npm is only for the tests.
- No requests to other hosts: no CDNs, no web fonts, no analytics. The site must work offline and must not leak visitor data.
- Everything is stored in `localStorage` on the device only. Wrap every access in `try`/`catch` (the frame's helpers already do).
- Kids use phones: everything must work with touch, at 390 px wide, and fit board, tools and input on one screen where possible.
- Keep light and dark theme working. Use the color tokens from `style.css`, never hard-coded colors for text or surfaces.

## Style

- Tabs, double quotes, semicolons, `const`/`let`, no `var`.
- Each `game.js` is one IIFE that ends with `Kopfnuss.registerGame({...})`.
- No code comments unless a line would surprise a reader.
- Match the existing code; don't reformat untouched lines.

## Adding a game

1. Add an entry to `site/js/games.js` with a category (`words`, `numbers` or `logic`), a game color chosen as described in [Game colors](#game-colors), an `icon` and a `preview` for the start page tile, and the date it goes live as `added` (`"YYYY-MM-DD"`), so the tile shows "Neu" for four weeks. Use `status: "soon"` to show a dimmed tile before the game is ready. A new game also joins the daily puzzle; pass the solved board as `picture` to `frame.finish` (see [Docs/agents/game-frame.md](Docs/agents/game-frame.md#daily-puzzle)).
2. Create `site/games/<id>/` from an existing game. Keep the page markup: a `.play` element with a `data-zone="board"` element, plus optional `data-zone="side"` and `data-zone="input"`.
3. Register the game with the frame as described in [Docs/agents/game-frame.md](Docs/agents/game-frame.md).
4. Add every new file to `FILES` in `site/sw.js` and bump `CACHE`.
5. Add the game to the list in `README.md`.

## Game colors

Every game has one color from this palette, set as `color` in `site/js/games.js`. The tokens are defined in `site/css/style.css` for light and dark theme. The palette runs around the color wheel in this order:

| Token | Light | Dark | Used by |
| --- | --- | --- | --- |
| `red` | `#dc2626` | `#f87171` | Codewort, Feuer und Eis |
| `orange` | `#ea580c` | `#fb923c` | Lückenlos, Perlenschnur |
| `lime` | `#4d7c0f` | `#a3e635` | Buchstabenrad, Inselhüpfer |
| `green` | `#16a34a` | `#4ade80` | Königreiche |
| `teal` | `#0d9488` | `#2dd4bf` | Zickzack, Wortgitter |
| `cyan` | `#0891b2` | `#22d3ee` | Rundherum |
| `blue` | `#2563eb` | `#60a5fa` | Rohrbruch |
| `indigo` | `#4f46e5` | `#818cf8` | Geheimbild, Obstrechnen |
| `violet` | `#7c3aed` | `#a78bfa` | Buchstabensalat |
| `fuchsia` | `#c026d3` | `#e879f9` | Lichter aus |
| `pink` | `#db2777` | `#f472b6` | Sudoku |

The palette is complete: its eleven hues are as many as can be told apart at a glance. Hues squeezed in between (an earlier vermilion and rose next to red, emerald between green and teal, purple between violet and fuchsia) looked like the same color and were removed.

Choosing a color for a new game:

1. Use a token that no other game in the same category uses. The start page shows each category as one row, so within a row every color must be different.
2. Among those, pick the one farthest from the colors already in that row, so neighbouring hues (like `cyan` and `blue`) don't end up side by side.
3. A token may be used by several games in different categories; the icon and the preview tell them apart.
4. Never use `brand`, `sun` or `ink`, or yellow, amber or brown hues: they belong to Kopfnuss itself and to indicators that are not about one game (streak, badges, "Weiterspielen").
5. Don't add new hues. If a category ever needs more than eleven colors, split the category instead.
6. Use the game color sparingly: the icon square, the light tint behind the tile preview, selected and pressed states, lines in the game. Large areas stay neutral.

When a game takes a token, update the "Used by" column.

## Testing

Run `npm test` (after `npm install` and `npx playwright install chromium` once). The Playwright tests in `tests/` serve `site/` themselves and run in CI on every pull request. For every game, level and language, on desktop and at 390 px, they check that the page loads without JavaScript errors, draws the board, doesn't scroll sideways, and survives a new game and a language switch. They also check that `FILES` in `site/sw.js` lists exactly the files of the site. A new game is picked up from `GAMES` without changes to the tests. `tests/regressions.spec.js` keeps a test for every fixed bug, plus the rule that board, tools and input fit a 390 × 640 phone; add one there with each fix.

The tests don't play a game to the end. After a change, serve `site/` over HTTP (`node tests/server.js 8080`), because the Codeword dictionary and the service worker need it, then also check by hand:

- Desktop and a 390 px wide phone viewport.
- Light, dark, German and English (switch in ⚙ on a game page).
- A full game to the end card, a reload in the middle of a game (it must resume), and changing the level during a game (it must ask first).

## Git

Branch from `main`, use conventional commit titles (`feat:`, `fix:`, `docs:`, `chore:`) and open a pull request.
