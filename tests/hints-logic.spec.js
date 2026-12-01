const { test, expect } = require("@playwright/test");
const { evaluate, open } = require("./site");

const halves = evaluate("games/fire-and-ice/generator.js", "({ generateHalves, halvesHint })", { Math });

test("fire-and-ice: following only the hints solves every level without a wrong step", ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	for (const [size, tryOut, keep] of [[6, false, 0.4], [6, false], [8, false], [10, true]]) {
		for (let game = 0; game < 10; game++) {
			const puzzle = halves.generateHalves(size, tryOut, keep);
			const cells = [...puzzle.givens];
			while (cells.some((value) => !value)) {
				const hint = halves.halvesHint(size, puzzle.signs, cells, tryOut);
				expect(hint, `${size}×${size} must always find a next step`).not.toBeNull();
				expect(hint.value, `${hint.reason} must match the solution`).toBe(puzzle.solution[hint.index]);
				cells[hint.index] = hint.value;
			}
		}
	}
});

test("fire-and-ice: a hint clears a wrong cell first and explains it", async ({ page }) => {
	const puzzle = halves.generateHalves(6, false);
	const target = puzzle.givens.findIndex((value) => !value);
	const cells = [...puzzle.givens];
	cells[target] = 3 - puzzle.solution[target];
	await open(page, "/games/fire-and-ice/index.html", "de", {
		"kopfnuss.fire-and-ice.settings": { difficulty: "easy", seenRules: true },
		"kopfnuss.fire-and-ice.game": { level: "easy", options: {}, elapsed: 0, savedAt: Date.now(), state: { puzzle, cells, history: [], hints: 0 } },
	});
	const cell = page.locator("[data-zone=board] .cell").nth(target);
	await expect(cell.locator("svg")).toHaveCount(1);

	await page.locator(".tools .tool", { hasText: "Tipp" }).click();

	await expect(cell.locator("svg"), "the wrong cell must be cleared first").toHaveCount(0);
	await expect(cell).toHaveClass(/hinted/);
	await expect(page.locator(".tip")).toContainText("falsch");
});
