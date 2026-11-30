const { test, expect } = require("@playwright/test");
const { evaluate, open } = require("./site");

const PICTURES = evaluate("games/secret-picture/pictures.js", "PICTURES");
const nonograms = evaluate("games/secret-picture/nonograms.js", "({ NONOGRAMS, nonogramHint })", { PICTURES, Math });
const allAround = evaluate("games/all-around/generator.js", "({ allAroundNeighborhoods, allAroundHint, generateAllAround })", { Math });

function solutionOf(picture) {
	return picture.rows.join("").split("").map((c) => c !== ".");
}

function followHints(solution, hint) {
	const known = solution.map(() => null);
	while (solution.some((filled, index) => filled && known[index] !== true)) {
		const step = hint(known);
		if (!step) {
			return "no next step";
		}
		if (known[step.index] !== null || step.fill !== solution[step.index]) {
			return `${step.reason} picked a wrong cell`;
		}
		known[step.index] = step.fill;
	}
	return null;
}

test("secret-picture: following only the hints solves every picture without a wrong step", ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	test.setTimeout(240000);
	for (const [level, pictures] of Object.entries(nonograms.NONOGRAMS)) {
		for (const picture of pictures) {
			const solution = solutionOf(picture);
			const size = picture.rows.length;
			expect(followHints(solution, (known) => nonograms.nonogramHint(size, solution, known)), `${level} ${picture.id}`).toBeNull();
		}
	}
});

test("all-around: following only the hints solves every puzzle without a wrong step", ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	const keep = { easy: 0.6, medium: 0.45, hard: 0 };
	for (const [level, pictures] of Object.entries(PICTURES)) {
		for (const picture of pictures) {
			const solution = solutionOf(picture);
			const size = picture.rows.length;
			const clues = allAround.generateAllAround(size, solution, keep[level]);
			if (!clues) {
				continue;
			}
			const neighborhoods = allAround.allAroundNeighborhoods(size);
			expect(followHints(solution, (known) => allAround.allAroundHint(clues, neighborhoods, known)), `${level} ${picture.id}`).toBeNull();
		}
	}
});

for (const id of ["secret-picture", "all-around"]) {
	test(`${id}: a hint clears wrong input first and explains it`, async ({ page }) => {
		const picture = (id === "secret-picture" ? nonograms.NONOGRAMS : PICTURES).easy[0];
		const solution = solutionOf(picture);
		const wrong = solution.findIndex((filled) => !filled);
		const cells = solution.map((filled, index) => index === wrong ? 1 : 0);
		const state = id === "secret-picture"
			? { pictureId: picture.id, cells, history: [], hints: 0 }
			: { pictureId: picture.id, clues: cells.map(() => null), cells, history: [], hints: 0 };
		await open(page, `/games/${id}/index.html`, "de", {
			[`kopfnuss.${id}.settings`]: { difficulty: "easy", seenRules: true },
			[`kopfnuss.${id}.game`]: { level: "easy", options: {}, elapsed: 0, savedAt: Date.now(), state },
		});
		const wrongCell = page.locator("[data-zone=board] .cell").nth(wrong);
		await expect(wrongCell).toHaveClass(/filled/);

		await page.locator(".tools .tool", { hasText: "Tipp" }).click();

		await expect(wrongCell, "the wrong cell must be cleared").not.toHaveClass(/filled/);
		await expect(wrongCell, "the cleared cell must stay marked").toHaveClass(/hinted/);
		await expect(page.locator(".tip")).toContainText("falsch");
	});
}
