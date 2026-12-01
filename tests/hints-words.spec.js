const { test, expect } = require("@playwright/test");
const { evaluate, open } = require("./site");

const FRUIT_LEVELS = { easy: [3, 10, ["+"]], medium: [4, 15, ["+", "-"]], hard: [5, 15, ["+", "-", "×"], true] };
const GRID_LEVELS = { easy: [6, 9], medium: [8, 11], hard: [10, 12] };

function seededFruitMath() {
	const fruit = { Math: Object.assign(Object.create(Math), { random: evaluate("js/share.js", "seededRandom")(1) }) };
	evaluate("games/fruit-math/generator.js", "0", fruit);
	return fruit;
}

test("fruit-math: following only the hints works out every fruit, and Hard always needs two lines together", async ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	const fruit = seededFruitMath();
	for (const [level, [count, maxValue, operators, pair]] of Object.entries(FRUIT_LEVELS)) {
		for (let game = 0; game < 50; game++) {
			const puzzle = fruit.generateFruitMath(count, maxValue, operators, pair);
			const known = puzzle.fruits.map(() => false);
			let combined = 0;
			while (known.includes(false)) {
				const hint = fruit.fruitHint(puzzle, known);
				expect(hint, `${level} must always find a next step`).not.toBeNull();
				expect(known[hint.fruit], "a hint must explain a fruit that is still unknown").toBe(false);
				const unknown = new Set(hint.equations.flatMap((index) => puzzle.equations[index].tokens).filter((token) => "fruit" in token && !known[token.fruit]).map((token) => token.fruit));
				if (hint.kind === "solve") {
					expect([...unknown], "the line must contain no other unknown fruit").toEqual([hint.fruit]);
				} else {
					combined++;
					const [first, second] = hint.equations.map((index) => puzzle.equations[index].result);
					expect([...unknown].sort(), "both lines must contain only the two fruits the hint names").toEqual([hint.fruit, hint.other].sort());
					expect(hint.kind === "add" ? (first + second) / 2 : first - second, `the ${hint.kind} step must give the fruit's value`).toBe(puzzle.values[hint.fruit]);
				}
				known[hint.fruit] = true;
			}
			expect(combined > 0, `only Hard has two lines that must be combined`).toBe(Boolean(pair));
		}
	}
});

test("fruit-math: every puzzle has exactly one solution and stays mental maths", async ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	const fruit = seededFruitMath();
	for (const [level, [count, maxValue, operators, pair]] of Object.entries(FRUIT_LEVELS)) {
		for (let game = 0; game < 50; game++) {
			const puzzle = fruit.generateFruitMath(count, maxValue, operators, pair);
			expect(puzzle.equations, `${level} has one line per fruit`).toHaveLength(count);
			expect(Math.max(...puzzle.values), `${level} values stay up to ${maxValue}`).toBeLessThanOrEqual(maxValue);
			for (const { result } of puzzle.equations) {
				expect(result >= 0 && result <= 150, `${level} results stay between 0 and 150`).toBe(true);
			}
			const last = puzzle.equations.map(({ tokens }) => Math.max(...tokens.filter((token) => "fruit" in token).map((token) => token.fruit)));
			const values = [];
			let solutions = 0;
			const search = (index) => {
				if (index === count) {
					solutions++;
					return;
				}
				for (let value = 1; value <= 150; value++) {
					values[index] = value;
					if (puzzle.equations.every((equation, line) => last[line] !== index || fruit.fruitEvaluate(equation.tokens, values) === equation.result)) {
						search(index + 1);
					}
				}
			};
			search(0);
			expect(solutions, `${level} must have exactly one solution with values from 1 to 150`).toBe(1);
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
	const puzzle = fruit.generateFruitMath(3, 10, ["+"]);
	const answers = puzzle.fruits.map(() => "");
	answers[1] = String(puzzle.values[1] === 1 ? 2 : puzzle.values[1] - 1);
	await open(page, "/games/fruit-math/index.html", "de", {
		"kopfnuss.fruit-math.settings": { difficulty: "easy", seenRules: true },
		"kopfnuss.fruit-math.game": { level: "easy", options: {}, elapsed: 0, savedAt: Date.now(), state: { puzzle, answers, correct: [false, false, false], wrong: [false, false, false], tries: 0, hints: 0 } },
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

for (const [kind, words] of [["add", "fällt weg"], ["more", "mehr als"]]) {
	test(`fruit-math: a hint explains how two lines with the same two unknown fruits give one of them (${kind})`, async ({ page }) => {
		const fruit = seededFruitMath();
		let puzzle;
		let hint;
		do {
			puzzle = fruit.generateFruitMath(5, 15, ["+", "-", "×"], true);
			hint = fruit.fruitHint(puzzle, puzzle.fruits.map(() => false));
		} while (hint.kind !== kind);
		const empty = puzzle.fruits.map(() => false);
		await open(page, "/games/fruit-math/index.html", "de", {
			"kopfnuss.fruit-math.settings": { difficulty: "hard", seenRules: true },
			"kopfnuss.fruit-math.game": { level: "hard", options: {}, elapsed: 0, savedAt: Date.now(), state: { puzzle, answers: puzzle.fruits.map(() => ""), correct: empty, wrong: empty, tries: 0, hints: 0 } },
		});
		await page.locator(".tools .tool", { hasText: "Tipp" }).click();

		await expect(page.locator(".answer").nth(hint.fruit)).toHaveClass(/correct/);
		await expect(page.locator(".tip")).toContainText(words);
		await expect(page.locator(".tip .hint-ref"), "both lines are named in the text").toHaveCount(2);
		for (const index of hint.equations) {
			await expect(page.locator(".equation").nth(index), "both lines are marked on the board").toHaveClass(/hint-mark/);
		}
		await page.locator(".tip").evaluate((element) => Promise.all(element.getAnimations({ subtree: true }).map((animation) => animation.finished)));
		const tip = await page.locator(".tip").boundingBox();
		const board = await page.locator(".equations").boundingBox();
		expect(tip.y + tip.height, "the explanation must not cover the equations").toBeLessThanOrEqual(board.y);
	});
}
