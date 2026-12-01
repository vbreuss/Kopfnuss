# Kopfnuss

Ad-free puzzle games for kids, in German and English. Plain HTML, CSS and JavaScript without a build step, deployed to GitHub Pages from the `site/` folder.

## Games

- **Codewort / Codeword**: guess the hidden word.
- **Zickzack / Zigzag**: draw one line through all numbers that fills the whole grid.
- **Königreiche / Kingdoms**: place one crown per row, column and kingdom.
- **Buchstabensalat / Letter Soup**: find the hidden words.
- **Buchstabenrad / Letter Wheel**: make words from the letters in a wheel and find the long word that uses all of them.
- **Geheimbild / Secret Picture**: fill in cells by the numbers at the edge to reveal a pixel picture.
- **Sudoku**: every symbol once in every row, column and box.
- **Lückenlos / No Gaps**: fill the white cells so every section is a run of numbers without gaps.
- **Rundherum / All Around**: fill cells so each number matches the filled cells in its 3×3 block, revealing a picture.
- **Rohrbruch / Pipe Fix**: turn the pipes until water flows from the source to every house.
- **Lichter aus / Lights Off**: a tap switches a light and its neighbors; turn all the lights off.
- **Inselhüpfer / Island Hopper**: connect the islands with one or two bridges each, as many as their numbers say.
- **Perlenschnur / Bead String**: connect matching numbers with strings as long as the number, revealing a picture.
- **Wortgitter / Word Grid**: fit a list of themed words into a crossword grid so they match where they cross.
- **Obstrechnen / Fruit Math**: find the value of each fruit from picture equations.
- **Feuer und Eis / Fire and Ice**: fill the grid with fire and ice, half and half in every row and column, never three of a kind side by side.

## Daily puzzle

Every day one game is the "Tagesrätsel", the same puzzle for everyone, picked from the date without a server. Solving it keeps the streak going and lets kids challenge friends with their time.

## Local use

Open `site/index.html` in a browser. The word check in Codeword and offline play only work when the site is served over HTTP, as on GitHub Pages.

## Tests

`npm install`, `npx playwright install chromium` once, then `npm test`. The tests serve `site/` themselves and open every game in Chromium. They also run on every pull request.

## Offline play

`site/sw.js` caches every file of the site on the first visit, so the games keep working without a connection.

## Adding a game

Every game runs inside the shared game frame, so rules, difficulty, new game, saving and the end look the same everywhere. See [AGENTS.md](AGENTS.md) for the steps and [Docs/agents/game-frame.md](Docs/agents/game-frame.md) for the design rules and the frame API.

## Word lists

The Codeword dictionaries in `site/games/codeword/dictionary` check whether a guess is a real word, and `site/games/letter-wheel/puzzles.js` lists every word that can be made from each Letter Wheel. Both are built from:

- English: [ENABLE](https://norvig.com/ngrams/enable1.txt) (public domain)
- German: [enz/german-wordlist](https://github.com/enz/german-wordlist) (CC0 1.0)

Sexual, vulgar, slur and drug words listed in `tests/letter-wheel-blocked.js` are removed from `puzzles.js`, and a test keeps them out.
