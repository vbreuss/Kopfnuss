# The game frame

Every game in Kopfnuss looks and behaves the same way. A child who has learned one game already knows where the rules, the difficulty and "Neues Spiel" are in the next one. `site/js/app.js` implements this frame; a game only draws its board and tells the frame what happened.

## The screen

From top to bottom, always in this order. A game may leave out the optional zones, but never moves them.

1. **Game bar** (frame): back to the start page, game name, then always the same three icon buttons: rules, settings, new game.
2. **Level and progress** (frame): Leicht, Mittel, Schwer (and Profi, if the game has it) as a switch, then the progress text from the game and the timer.
3. **Board** (game): `data-zone="board"`. Messages and hint texts never cover it: they slide down from the top edge of the screen over the game bar, between the game name and the icon buttons where there is room, and across the full width on phones.
4. **Tools** (frame, optional): buttons in the fixed order undo, notes, reset, hint, give up. A game declares which ones it uses. After a hint, the frame pauses the hint button for 2, 3, 5 or 7 seconds depending on the level, while its bulb fills with the game color. Give up asks first inside the game bar, like a new game, and only then calls `onTool("giveUp")`, where the game ends with `frame.finish({ won: false, solution })`.
5. **Input** (game, optional): `data-zone="input"`, for example a letter keyboard or a number pad, always at the bottom.
6. **Side panel** (game, optional): `data-zone="side"`, for example a word list. Right of the board from 900 px, below it on phones.

On a 390 × 640 phone, board, tools and input should fit without scrolling, and on a desktop the board should use the space instead of leaving half the screen empty. Size boards with `min(100%, <max>, max(<minimum>, calc(100svh - <chrome>)))`, as the existing games do: a `<max>` of about 600 to 640 px for square boards, a `<minimum>` of about 260 px, and a `<chrome>` of about 300 px (360 px when the game has a number pad or keyboard below the board).

## Interaction rules

- **Difficulty**: three levels, `easy`, `medium`, `hard`. A game whose largest level still isn't hard enough can add a fourth, `expert` ("Profi"), by listing it in `levels`; only use it when the game stays fast and fits a 390 px phone at that size. A level changes the size or the amount of help, never the rules. New games start on the level chosen under "Schwierigkeit" in ⚙ (`easy` by default); a level the player picks in a game is stored for that game and wins over it.
- **New game and level changes** during a running game ask first, inside the game bar. Never use `alert`, `confirm` or `prompt`.
- **Options** (for example Streng, Thema) live in ⚙ and apply from the next game on. A toggle that only helps while playing and doesn't change the puzzle (for example "× automatisch setzen") is marked `live` and applies at once.
- **Rules** open automatically on the first visit to a game, then only on **?** (or the `?` key). The sheet shows the game's preview picture, the goal and the first three steps; further steps, controls, levels and options are folded under "Mehr Regeln und Bedienung". So keep the goal to one sentence and put the three steps a child needs to start first, each short.
- **Saving**: the game saves after every move. A reload or a visit to the start page continues the same game.
- **Timer**: always shown. It runs while the page is visible and the rules are closed.
- **Messages**: short hints (for example "Dieses Wort kenne ich nicht") go through `frame.message`. Never put help text or status boxes on the page.
- **End**: every game ends through `frame.finish`. On a win the frame plays the board wave and lifts the board, then the end card slides up from the bottom edge, where the tools and input were. The walnut drops onto it, wobbles and cracks open with confetti and a cheer, then the time counts up (with a "Bestzeit!" stamp), one walnut per level plops in, a yellow "ohne Tipp" ribbon with a medal slides over the corner when the hint tool was never used, and after the daily puzzle the streak flips to the new day. A lost game keeps the walnut closed and shows the solution instead. The end card never covers the board: if the board would reach under it, the frame shrinks the board until it fits. Sounds play only when "Töne" is switched on in ⚙, and with reduced motion the end state appears at once.
- **Small wins** during play (a found word, a finished row) use `frame.pulse` on the affected cells.
- **Hints** first clear or fix all wrong input at once and say so. Only when nothing is wrong do they make one step the player could have found from the current board, simplest reasoning first, and explain it in a short `text` so the player learns the rule; revealing a solution step is the last resort and says so honestly. Word games where input can't be wrong (Buchstabenrad) may reveal without a text. A hint ends with `frame.hint(cells, text, reasons)` after the game saved and updated. `cells` are all elements the hint changed, both set and cleared; the frame rings them in the game color until the next move (the next `frame.save`). Whenever the text names something on the board other than the changed cells ("die 6", "diese Zeile", "dieses Königreich", "die anderen Richtungen"), put those words in `[brackets]` and pass what they mean as the matching group in `reasons`: the first bracket goes with `reasons[0]`, the second with `reasons[1]`, and so on. Each group is a list of elements. The frame tints the group and the bracketed words in the same color, one color per group, and pulses them. Mark a number by its number element rather than its cell, so its cell can belong to another group. When two groups would share a cell, give it to one of them. The text slides down from the top edge with the hint lightbulb and stays until the next move or until the player closes it, which also removes the marks. Pressing Tipp again meanwhile only pulses the rings and marks.
- **Input families**: word guessing uses an on-screen keyboard plus the physical keyboard; grid filling uses tap a cell, then a number pad or tap to cycle; search and draw games use drag, plus tap start and end as an alternative.

## Look

- The logo is the walnut with a graduation cap in `site/favicon.svg`. Kopfnuss itself uses its colors: walnut brown (`--brand`, with `--on-brand` for text on it, used for example by the switches under "Allgemein" in ⚙), yellow (`--sun`, with `--on-sun` for text on it) and ink (`--ink`, black in light and dark brown in dark theme, with `--on-ink` for text on it). Indicators that belong to no single game, like the streak, the "Tagesrätsel" star, the challenge button and the tile badges, use only these, plus `--pill-ok` with `--on-pill-ok` for "Gelöst".
- Colors come from tokens in `site/css/style.css`. Each game has its own color from the palette in [AGENTS.md](../../AGENTS.md#game-colors) (`color` in `games.js`), available as `var(--game)` on its page, with `var(--on-color)` for text on it.
- Icons in the frame (game bar and tools) are drawn as stroke SVGs in `app.js` (`ICONS`, `TOOLS`), never text characters or emoji.
- Every focusable control gets the shared focus ring (`:focus-visible`, game color).
- Cell states use the shared tokens everywhere: `--ok` right, `--near` almost or elsewhere, `--miss` not in it, `--bad` error or conflict.
- The icon in `games.js` is inner SVG markup for a `0 0 40 40` view box, drawn in white on the game color. No emoji icons.
- The preview in `games.js` is inner SVG markup for a `0 0 160 90` view box: a tiny board in a typical moment of play, shown at the top of the start page tile on a light tint of the game color. Use the classes `cell`, `ink`, `frame`, `mark`, `on`, `pick`, `line`, `dot`, `dot-text`, `block`, `block-text`, `ok`, `near` and `miss` instead of fixed colors, so it works in light and dark. `picture` is the light background behind a pixel picture in its palette colors (Geheimbild, Rundherum, Perlenschnur), light in both themes so dark colors stay visible.
- Difficulty is shown as one, two, three or four walnuts: in the level switch (after the label "Schwierigkeit", one walnut per level of the game, as many filled as the level is hard; each walnut is a button, the level name is its label and tooltip, and the name appears next to the switch for a moment when the level changes), in the rules next to each level's description, and on the start page tile for the level played last.
- Light theme is the default; dark and auto can be chosen in ⚙. Check both.

## Registering a game

`game.js` is an IIFE that keeps its own state and ends with `Kopfnuss.registerGame`. The frame calls `start` right after the page loaded, so `frame` is already assigned when `start` runs.

```js
const frame = Kopfnuss.registerGame({
	levels: {
		easy: { de: "6×6", en: "6×6" },
		medium: { de: "8×8", en: "8×8" },
		hard: { de: "9×9", en: "9×9" },
	},
	options: [
		{ id: "strict", type: "toggle", default: false, label: { de: "Streng", en: "Strict" }, help: { de: "…", en: "…" } },
		{ id: "theme", type: "select", default: "random", label: { de: "Thema", en: "Theme" }, choices: () => [{ value: "random", label: "…" }] },
	],
	tools: ["undo", "reset"],
	rules: {
		de: { goal: "…", steps: ["…"], controls: ["…"] },
		en: { goal: "…", steps: ["…"], controls: ["…"] },
	},
	start(saved) {
		// saved: the state last passed to frame.save, or null for a new game at frame.level with frame.options.
		// Return false if the saved state can't be used (for example another language); the frame then starts a new game.
	},
	onTool(name) {},
	onLanguage() {},
});
```

| Member | Purpose |
| --- | --- |
| `levels` | Required. A short description of each level for the rules: `easy`, `medium`, `hard`, and optionally `expert`. |
| `options` | Optional. Toggles and selects shown in ⚙. `help` is shown in the rules. A toggle with `live: true` applies to the running game at once. |
| `tools` | Optional. Any of `undo`, `notes`, `reset`, `hint`, `giveUp`. |
| `rules` | Required. Goal, steps and controls per language. |
| `start(saved)` | Required. Builds a new game or restores a saved one. |
| `onTool(name)` | Called when a tool button is pressed. |
| `onLanguage()` | Called after the language changed. Re-emit the progress text, or call `frame.restart()` if the content depends on the language. |

The returned `frame`:

| Member | Purpose |
| --- | --- |
| `frame.level` | Level of the current game. |
| `frame.options` | Options the current game was started with, with live toggles at their current value. |
| `frame.save(state)` | Stores plain JSON state after a move. The first save marks the game as started, so ↻ asks first. |
| `frame.progress(text)` | Sets the progress text, for example "3 / 8 Wörter". |
| `frame.tool(name, enabled, pressed)` | Enables or disables a tool button. The optional `pressed` marks a toggle like notes as switched on. |
| `frame.message(text)` | Shows a short toast. |
| `frame.pulse(cells)` | Plays the small-win jump on the given elements. |
| `frame.hint(cells, text, reasons)` | Rings the elements a hint changed and shows the optional explanation, both until the next move. The optional `reasons` are groups of elements the explanation refers to, like a clue or a row; group *i* and the *i*-th `[bracketed]` part of the text get the same mark color. The tip shows at the top edge. |
| `frame.finish({ won, cells, columns, stats, solution, picture })` | Ends the game. `cells` are the elements for the wave, in row-major order with `columns` for a diagonal wave, or in play order without. `stats` is a list of `[label, value]` shown between time and streak. `solution` is shown on a loss. `picture` is SVG markup of the solved board from the game's state (`pictureSvg()` in every game, checked by `tests/games.spec.js`), shown as the reward on the start page after the daily puzzle; the game's own CSS isn't loaded there, so use the preview classes, and keep it readable at about 96 px high. |
| `frame.restart()` | Starts a new game without asking. |
| `frame.linked` | While a game starts from a share link: the key the sender's game passed to `frame.share`, otherwise null. |
| `frame.daily` | True while the current game is the daily puzzle. A game that picks from what the player hasn't seen yet picks from everything then, so every device gets the same puzzle. |
| `frame.share(key)` | Puts what the game picked into its share link: a picture id, a word, anything that doesn't follow from the seed alone (letters, digits, `-`, `.`, umlauts). The link scrambles it, so it doesn't give the solution away. |

## Share links

The ⤴ button shares the running game as a link and a QR code; after a won game the player can add their time ("Andere herausfordern"). The friend's end card then compares both times and offers to send the own time back. The address bar always shows the link of the current game without a time, so sharing the page shares the game, and opening the link of the running game resumes it. A link holds the level, the language of word games, the options that aren't live, a seed and the game's key (see `js/share.js`).

While `start(null)` runs, `Math.random` gives the numbers of the game's seed, so a game that makes its puzzle from `Math.random` inside `start` needs nothing else. A game that picks from what the player hasn't seen yet (pictures, words) uses `frame.linked` when it is set, and calls `frame.share(key)` with what it picked before it generates anything: the call also restarts the seeded numbers, so the puzzle doesn't depend on how the key was picked. Generators that stop after a time budget must put the steps they made into the key too (Perlenschnur does). `tests/share.spec.js` checks for every game and level that a link gives the same board.

## Daily puzzle

The start page offers one "Tagesrätsel" a day, the same for everyone without a server. `dailyPuzzle()` in `app.js` takes the local date: every playable game comes up once per round, in an order shuffled with the round's seed, and the puzzle's seed comes from the date. The card links to `games/<id>/index.html#daily`; the frame starts that game with the level chosen under "Schwierigkeit" in ⚙ (Leicht by default), the default options and that seed, and marks the saved game with `daily`. The puzzle is the same for everyone at the same level, and for word games with the same language.

Before it is solved, the card shows only the game's icon and name, never the board, so nothing can be studied while the timer is paused. After a win the frame stores the time, the hints, a challenge link with the time and the game's `picture` in `kopfnuss.daily`, and the card shows the picture, a medal (gold without hints, silver with) and "Freunde herausfordern". Only the daily puzzle keeps the streak alive. Every level has its own daily puzzle: the card follows the level from ⚙, and a level solved today can't be started again from `#daily`, while the other levels stay open.

## Storage

All keys live in `localStorage` and stay on the device.

| Key | Content |
| --- | --- |
| `kopfnuss.language` | `de` or `en` |
| `kopfnuss.theme` | `light`, `dark` or `auto` |
| `kopfnuss.sound` | `on` or `off` (default) |
| `kopfnuss.streak` | `{ last, days }`: days in a row with a solved daily puzzle |
| `kopfnuss.level` | `easy`, `medium` or `hard`: the level of new games and of the daily puzzle |
| `kopfnuss.daily` | Today's solved daily puzzles, one per level: `{ date, levels: { <level>: { id, level, seconds, hints, link, picture } } }` |
| `kopfnuss.<id>.settings` | `{ difficulty, <options>, seenRules }`, where `difficulty` is only set once the player picked a level in this game |
| `kopfnuss.<id>.game` | The running game: `{ level, options, elapsed, hints, savedAt, seed, key, target, daily, state }`, where `target` is the time to beat from a share link and `daily` the date of the daily puzzle it is |
| `kopfnuss.<id>.stats` | `{ played, won, lastWon, lastPlayed, best: { <level>: seconds } }` |

The start page reads these keys for the "Weiterspielen" row, the daily puzzle card, the tile badges (Gelöst, Neu, Bald) and the order of the tiles. "Weiterspielen" shows one chip per running game except the daily puzzle, newest first and at most four; × deletes the game and "Zurückholen" brings it back for 8 seconds. "Neu" marks games whose `added` date in `games.js` is less than four weeks ago. Each category is a row that scrolls sideways, with arrow buttons on devices with a mouse; within a row the most recently played game comes first, then the games not played yet in the order of `games.js`, and games marked `soon` last.
