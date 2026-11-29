# Kopfnuss

Ad-free puzzle games for kids, in German and English. Plain HTML, CSS and JavaScript without a build step, deployed to GitHub Pages from the `site/` folder.

## Games

- **Codewort / Codeword**: guess the hidden word.
- **Zickzack / Zigzag**: draw one line through all numbers that fills the whole grid.
- **Königreiche / Kingdoms**: place one crown per row, column and kingdom.
- **Buchstabensalat / Letter Soup**: find the hidden words.

## Local use

Open `site/index.html` in a browser. The word check in Codeword and offline play only work when the site is served over HTTP, as on GitHub Pages.

## Offline play

`site/sw.js` caches every file of the site on the first visit, so the games keep working without a connection.

## Adding a game

1. Add an entry to `site/js/games.js`.
2. Create `site/games/<id>/index.html`, based on an existing game page. Texts used only by the game live in its own folder.
3. Add the new files to `FILES` in `site/sw.js`, so they are available offline.

## Word lists

The Codeword dictionaries in `site/games/codeword/dictionary` check whether a guess is a real word. They contain the 4 to 6 letter words of:

- English: [ENABLE](https://norvig.com/ngrams/enable1.txt) (public domain)
- German: [enz/german-wordlist](https://github.com/enz/german-wordlist) (CC0 1.0)
