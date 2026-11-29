# Kopfnuss Agent Guide

Kopfnuss is an ad-free puzzle site for kids aged 10 and up, in German and English. It is plain HTML, CSS and JavaScript without a build step, deployed to GitHub Pages from `site/`.

## Structure

- `site/index.html`: the start page, rendered by `site/js/app.js`.
- `site/js/games.js`: the list of games (`GAMES`), with id, category, color, icon, name and description.
- `site/js/app.js`: the shared game frame, the start page, translations of shared texts, theme, language, saving and the streak.
- `site/css/style.css`: colors, the frame and the start page. Every color is a token on `:root`.
- `site/games/<id>/`: one folder per game with `index.html`, `game.js`, `style.css` and its own data (word lists, generators).
- `site/sw.js`: the service worker that caches every file for offline play.

## Rules for every game

Every game runs inside the shared game frame and follows the same layout, controls, texts and end. Read [Docs/agents/game-frame.md](Docs/agents/game-frame.md) before adding or changing a game. In short:

- A game only draws its board (and its input or side panel). The frame owns the game bar, difficulty, progress, timer, tools, rules, settings, messages, the success animation, the end card and saving.
- Every game has exactly three levels, `easy`, `medium` and `hard`. New players start on `easy`, and the last chosen level is remembered per game.
- Rules use the same template in every game: goal, steps, controls, then levels and options, which the frame adds.
- Every text exists in German and English.

## Constraints

- No build step, no frameworks, no npm packages at runtime.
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

1. Add an entry to `site/js/games.js` (pick an unused game color token, never `brand`, and a category: `words`, `numbers` or `logic`), with an `icon` and a `preview` for the start page tile. Use `status: "soon"` to show a dimmed tile before the game is ready.
2. Create `site/games/<id>/` from an existing game. Keep the page markup: a `.play` element with a `data-zone="board"` element, plus optional `data-zone="side"` and `data-zone="input"`.
3. Register the game with the frame as described in [Docs/agents/game-frame.md](Docs/agents/game-frame.md).
4. Add every new file to `FILES` in `site/sw.js` and bump `CACHE`.
5. Add the game to the list in `README.md`.

## Testing

There are no automated tests. Serve `site/` over HTTP (for example `npx serve site`), because the Codeword dictionary and the service worker need it, then check:

- Desktop and a 390 px wide phone viewport.
- Light, dark, German and English (switch in ⚙ on a game page).
- A full game to the end card, a reload in the middle of a game (it must resume), and changing the level during a game (it must ask first).

## Git

Branch from `main`, use conventional commit titles (`feat:`, `fix:`, `docs:`, `chore:`) and open a pull request.
