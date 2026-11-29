const { test, expect } = require("@playwright/test");
const { evaluate, open } = require("./site");

const PICTURES = evaluate("games/secret-picture/pictures.js", "PICTURES");

test.describe("hints without a browser", () => {
	test.skip(({ isMobile }) => isMobile, "runs without a browser");

	test("island-hopper: following only the hints builds the solution without a wrong bridge", () => {
		const islands = evaluate("games/island-hopper/generator.js", "({ generateIslands, islandsHint, islandCrossings })", { Math });
		for (const [size, count] of [[7, 8], [9, 14], [11, 20]]) {
			for (let game = 0; game < 10; game++) {
				const puzzle = islands.generateIslands(size, count);
				const crossings = islands.islandCrossings(puzzle.islands, puzzle.edges);
				const values = puzzle.edges.map(() => 0);
				while (values.some((value, edge) => value !== puzzle.solution[edge])) {
					const hint = islands.islandsHint(puzzle.islands, puzzle.clues, puzzle.edges, crossings, values);
					const edge = hint ? hint.edge : values.findIndex((value, e) => value < puzzle.solution[e]);
					values[edge]++;
					expect(values[edge], `${hint && hint.reason} must not build more bridges than the solution`).toBeLessThanOrEqual(puzzle.solution[edge]);
				}
			}
		}
	});

	test("pipes: following only the hints turns every pipe the way the solution needs", () => {
		const pipes = evaluate("games/pipes/generator.js", "({ generatePipes, pipesHint, pipeRotate, pipeFlow })", { Math });
		for (const size of [5, 7, 9]) {
			for (let game = 0; game < 10; game++) {
				const puzzle = pipes.generatePipes(size);
				const masks = puzzle.solution.map((mask, index) => pipes.pipeRotate(mask, puzzle.turns[index]));
				for (let step = 0; !pipes.pipeFlow(size, masks, puzzle.source).solved; step++) {
					expect(step, `${size}×${size} must be solved by hints`).toBeLessThan(size * size);
					const hint = pipes.pipesHint(size, puzzle.solution, masks);
					const index = hint ? hint.index : masks.findIndex((mask, i) => mask !== puzzle.solution[i]);
					const mask = hint ? hint.mask : puzzle.solution[index];
					expect(mask, `${hint && hint.reason} must match the solution`).toBe(puzzle.solution[index]);
					masks[index] = mask;
				}
			}
		}
	});

	test("bead-string: following only the hints places every string of the solution", () => {
		const chains = evaluate("games/bead-string/generator.js", "({ generateChains, chainsHint, chainKey, chainNeighbors })", { Math, Date });
		for (const [level, maxLength] of [["easy", 8], ["medium", 10], ["hard", 12]]) {
			for (const picture of PICTURES[level].slice(0, 10)) {
				const size = picture.rows.length;
				const colors = picture.rows.join("").split("").map((c) => c === "." ? null : c);
				if (colors.filter((color, index) => color && chains.chainNeighbors(size, index).every((n) => colors[n] !== color)).length > 1) {
					continue;
				}
				const puzzle = chains.generateChains(size, colors, maxLength, 200);
				const solution = new Set(puzzle.chains.map(chains.chainKey));
				const strings = [];
				while (strings.length < puzzle.chains.length) {
					const hint = chains.chainsHint(size, puzzle.clues, puzzle.walls, strings);
					const placed = new Set(strings.map(chains.chainKey));
					const path = hint ? hint.path : puzzle.chains.find((chain) => !placed.has(chains.chainKey(chain)));
					expect(solution.has(chains.chainKey(path)), `${hint && hint.reason} must place a string of the solution`).toBe(true);
					strings.push(path);
				}
			}
		}
	});
});

test("island-hopper: a hint removes a wrong bridge first and explains it", async ({ page }) => {
	const islands = evaluate("games/island-hopper/generator.js", "({ generateIslands })", { Math });
	let puzzle;
	let wrong = -1;
	while (wrong < 0) {
		puzzle = islands.generateIslands(7, 8);
		wrong = puzzle.solution.findIndex((value) => value === 0);
	}
	const values = puzzle.edges.map((_, edge) => edge === wrong ? 1 : 0);
	await open(page, "/games/island-hopper/index.html", "de", {
		"kopfnuss.island-hopper.settings": { difficulty: "easy", seenRules: true },
		"kopfnuss.island-hopper.game": { level: "easy", options: {}, elapsed: 0, savedAt: Date.now(), state: { puzzle, values, history: [], hints: 0 } },
	});
	await expect(page.locator(".bridges line")).toHaveCount(1);

	await page.locator(".tools .tool", { hasText: "Tipp" }).click();

	await expect(page.locator(".bridges line"), "the wrong bridge must go before anything is built").toHaveCount(0);
	await expect(page.locator(".tip")).toContainText("falsch");
	await expect(page.locator(".island.hinted"), "both ends of the removed bridge must be marked").toHaveCount(2);
});
