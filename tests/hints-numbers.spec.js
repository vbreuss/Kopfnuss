const { test, expect } = require("@playwright/test");
const { evaluate, open } = require("./site");

const sudoku = evaluate("games/sudoku/generator.js", "({ generateSudoku, sudokuPeers, sudokuHint })", { Math });
const lueckenlos = evaluate("games/lueckenlos/generator.js", "({ generateLueckenlos, lueckenlosHint })", { Math });

function savedGame(level, state) {
	return { level, options: {}, elapsed: 0, savedAt: Date.now(), state };
}

function solveByHints(values, solution, isOpen, hint) {
	let reveals = 0;
	while (values.some((value, index) => isOpen(index) && value === 0)) {
		const step = hint(values);
		if (!step) {
			reveals++;
			const index = values.findIndex((value, i) => isOpen(i) && value === 0);
			values[index] = solution[index];
			continue;
		}
		expect(step.value, `${step.reason} must match the solution`).toBe(solution[step.index]);
		values[step.index] = step.value;
	}
	return reveals;
}

test("sudoku: following only the hints solves the puzzle without a wrong step", ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	const seeded = Object.assign(Object.create(Math), { random: evaluate("js/share.js", "seededRandom")(1) });
	const generator = evaluate("games/sudoku/generator.js", "({ generateSudoku, sudokuPeers, sudokuHint })", { Math: seeded });
	for (const [size, givens] of [[4, 6], [6, 14], [9, 34], [9, 24]]) {
		for (let game = 0; game < 10; game++) {
			const puzzle = generator.generateSudoku(size, givens);
			const peers = generator.sudokuPeers(size);
			const reveals = solveByHints([...puzzle.givens], puzzle.solution, () => true, (values) => generator.sudokuHint(size, values, peers));
			expect(reveals, `${size}×${size} with ${givens} givens must be solved by reasoning alone; the seed keeps the same puzzles in every run`).toBe(0);
		}
	}
});

test("lueckenlos: following only the hints solves the puzzle without a wrong step", ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	const seeded = Object.assign(Object.create(Math), { random: evaluate("js/share.js", "seededRandom")(1) });
	const generator = evaluate("games/lueckenlos/generator.js", "({ generateLueckenlos, lueckenlosHint })", { Math: seeded });
	let reveals = 0;
	for (const [size, density, givens] of [[5, 0.2, 6], [7, 0.24, 9], [9, 0.34, 9]]) {
		for (let game = 0; game < 10; game++) {
			const puzzle = generator.generateLueckenlos(size, density, givens);
			const values = puzzle.givens.map((value, index) => puzzle.black[index] ? 0 : value);
			reveals += solveByHints(values, puzzle.solution, (index) => !puzzle.black[index], (state) => generator.lueckenlosHint(size, puzzle.black, puzzle.clues, state));
		}
	}
	expect(reveals, "revealing a number without a reason must stay rare; the seed keeps the same 30 puzzles in every run, since some random sets need a fourth reveal").toBeLessThanOrEqual(3);
});

test("sudoku: a hint clears a wrong value first and explains it", async ({ page }) => {
	const puzzle = sudoku.generateSudoku(4, 6);
	const target = puzzle.givens.findIndex((value) => value === 0);
	const values = [...puzzle.givens];
	values[target] = puzzle.solution[target] % 4 + 1;
	await open(page, "/games/sudoku/index.html", "de", {
		"kopfnuss.sudoku.settings": { difficulty: "easy", seenRules: true },
		"kopfnuss.sudoku.game": savedGame("easy", { puzzle, values, notes: values.map(() => 0), history: [], hints: 0 }),
	});
	const cell = page.locator("[data-zone=board] .cell").nth(target);
	await expect(cell).not.toHaveText("");

	await page.locator(".tools .tool", { hasText: "Tipp" }).click();

	await expect(cell, "the wrong value must be cleared first").toHaveText("");
	await expect(cell).toHaveClass(/hinted/);
	await expect(page.locator(".tip")).toContainText("falsch");
});

test("lueckenlos: a hint clears a wrong value first and explains it", async ({ page }) => {
	const puzzle = lueckenlos.generateLueckenlos(5, 0.2, 6);
	const target = puzzle.givens.findIndex((value, index) => !puzzle.black[index] && value === 0);
	const values = puzzle.givens.map((value, index) => puzzle.black[index] ? 0 : value);
	values[target] = puzzle.solution[target] % 5 + 1;
	await open(page, "/games/lueckenlos/index.html", "de", {
		"kopfnuss.lueckenlos.settings": { difficulty: "easy", seenRules: true },
		"kopfnuss.lueckenlos.game": savedGame("easy", { puzzle, values, notes: values.map(() => 0), history: [], hints: 0 }),
	});
	const cell = page.locator("[data-zone=board] .cell").nth(target);

	await page.locator(".tools .tool", { hasText: "Tipp" }).click();

	await expect(cell, "the wrong value must be cleared first").toHaveText("");
	await expect(page.locator(".tip")).toContainText("falsch");

	await page.locator(".tools .tool", { hasText: "Tipp" }).click();
	await expect(page.locator(".tip"), "pressing Tipp while the tip shows only pulses it").toContainText("falsch");
});
