# Kopfnuss

Ad-free puzzle games for kids, in German and English. Plain HTML, CSS and JavaScript without a build step, deployed to GitHub Pages from the `site/` folder.

## Games

- **Codewort / Codeword**: guess the hidden word.
- **Zickzack / Zigzag**: draw one line through all numbers that fills the whole grid.
- **Königreiche / Kingdoms**: place one crown per row, column and kingdom.
- **Buchstabensalat / Letter Soup**: find the hidden words.

## Local use

Open `site/index.html` in a browser.

## Adding a game

1. Add an entry to `site/js/games.js`.
2. Add its texts to `site/js/app.js`, if it needs any beyond the name and description.
3. Create `site/games/<id>/index.html`, based on an existing game page.
