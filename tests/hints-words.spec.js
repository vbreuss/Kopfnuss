const { test, expect } = require("@playwright/test");
const { evaluate, open } = require("./site");

const FRUIT_LEVELS = { easy: [2, 10, ["+"]], medium: [3, 12, ["+", "-"]], hard: [4, 12, ["+", "-", "×"]] };
const GRID_LEVELS = { easy: [6, 9], medium: [8, 11], hard: [10, 12] };

test("fruit-math: following only the hints works out every fruit from a line with one unknown", async ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	const fruit = {};
	evaluate("games/fruit-math/generator.js", "0", fruit);
	for (const [level, [count, maxValue, operators]] of Object.entries(FRUIT_LEVELS)) {
		for (let game = 0; game < 50; game++) {
			const puzzle = fruit.generateFruitMath(count, maxValue, operators);
			const known = puzzle.fruits.map(() => false);
			while (known.includes(false)) {
				const hint = fruit.fruitHint(puzzle, known);
				expect(hint, `${level} must always find a line with one unknown fruit`).not.toBeNull();
				const unknown = puzzle.equations[hint.equation].tokens.filter((token) => "fruit" in token && !known[token.fruit]);
				expect(unknown.every((token) => token.fruit === hint.fruit), "the line must contain no other unknown fruit").toBe(true);
				known[hint.fruit] = true;
			}
		}
	}
});

test("word-grid: following only the hints fills the grid without a wrong word", async ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	const grid = {};
	const WORDS = evaluate("games/letter-soup/words.js", "WORDS", grid);
	evaluate("games/word-grid/generator.js", "0", grid);
	for (const language of ["de", "en"]) {
		const themes = Object.values(WORDS[language]);
		for (const [level, [count, maxSize]] of Object.entries(GRID_LEVELS)) {
			for (let game = 0; game < 20; game++) {
				let puzzle = null;
				for (let attempt = 0; !puzzle; attempt++) {
					const theme = themes[Math.floor(Math.random() * themes.length)];
					puzzle = grid.generateWordGrid(grid.pickWordForms(theme.words, maxSize), Math.max(4, count - Math.floor(attempt / 40)), maxSize);
				}
				const words = puzzle.slots.map((slot) => slot.word).sort((a, b) => a.length - b.length || a.localeCompare(b));
				const placed = new Array(puzzle.slots.length).fill(-1);
				while (placed.includes(-1)) {
					const hint = grid.wordGridHint(puzzle, words, placed);
					expect(words[hint.word], `${language} ${level} ${hint.reason} must place the right word`).toBe(puzzle.slots[hint.slot].word);
					placed[hint.slot] = hint.word;
				}
			}
		}
	}
});

test("fruit-math: a hint deletes a wrong number first and then explains the next fruit", async ({ page }) => {
	const fruit = {};
	evaluate("games/fruit-math/generator.js", "0", fruit);
	const puzzle = fruit.generateFruitMath(2, 10, ["+"]);
	const answers = puzzle.fruits.map(() => "");
	answers[1] = String(puzzle.values[1] === 1 ? 2 : puzzle.values[1] - 1);
	await open(page, "/games/fruit-math/index.html", "de", {
		"kopfnuss.fruit-math.settings": { difficulty: "easy", seenRules: true },
		"kopfnuss.fruit-math.game": { level: "easy", options: {}, elapsed: 0, savedAt: Date.now(), state: { puzzle, answers, correct: [false, false], wrong: [false, false], tries: 0, hints: 0 } },
	});
	const answer = page.locator(".answer");
	await page.locator(".tools .tool", { hasText: "Tipp" }).click();

	await expect(answer.nth(1).locator(".value"), "the wrong number must be deleted first").toHaveText("");
	await expect(answer.nth(1)).toHaveClass(/hinted/);
	await expect(page.locator(".tip")).toContainText("stimmt nicht");
	await expect(answer.nth(0), "nothing is revealed while a mistake is on the board").not.toHaveClass(/correct/);

	await page.getByRole("button", { name: "Tipp schließen" }).click();
	await page.locator(".tools .tool", { hasText: "Tipp" }).click();

	await expect(answer.nth(0), "the first fruit is the only unknown in the first line").toHaveClass(/correct/);
	await expect(page.locator(".tip")).toContainText("unbekannt");
});
