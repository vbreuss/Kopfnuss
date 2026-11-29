const { test, expect } = require("@playwright/test");
const { PLAYABLE, evaluate, open } = require("./site");

const PICTURES = evaluate("games/secret-picture/pictures.js", "PICTURES");
const CODEWORDS = evaluate("games/codeword/words.js", "CODEWORDS");
const ANSWER = CODEWORDS.de[4].find((word) => /^[A-Z]+$/.test(word));

function savedGame(level, options, state) {
	return { level, options, elapsed: 0, savedAt: Date.now(), state };
}

function settings(level) {
	return { difficulty: level, seenRules: true };
}

function almostSolvedPicture() {
	for (const picture of PICTURES.easy) {
		const size = picture.rows.length;
		const solution = picture.rows.join("").split("").map((c) => c !== ".");
		const target = solution.findIndex((filled, index) => filled && index % size < size - 1 && !solution[index + 1]);
		if (target >= 0) {
			return { picture, solution, target, cells: solution.map((filled, index) => filled && index !== target ? 1 : 0) };
		}
	}
	throw new Error("no picture with a filled cell before an empty one");
}

async function centerOf(locator) {
	const box = await locator.boundingBox();
	return [box.x + box.width / 2, box.y + box.height / 2];
}

async function winCodeword(page) {
	await page.keyboard.type(ANSWER);
	await page.keyboard.press("Enter");
}

test.describe("pointer and timing", () => {
	test.skip(({ isMobile }) => isMobile, "uses the mouse");

	for (const id of ["secret-picture", "all-around"]) {
		test(`${id}: a drag past the winning cell doesn't change the solved board`, async ({ page }) => {
			const { picture, solution, target, cells } = almostSolvedPicture();
			const state = id === "secret-picture"
				? { pictureId: picture.id, cells, history: [], hints: 0 }
				: { pictureId: picture.id, clues: cells.map(() => null), cells, history: [], hints: 0 };
			await open(page, `/games/${id}/index.html`, "de", {
				[`kopfnuss.${id}.settings`]: settings("easy"),
				[`kopfnuss.${id}.game`]: savedGame("easy", {}, state),
			});
			const boardCells = page.locator("[data-zone=board] .cell");
			const [fromX, fromY] = await centerOf(boardCells.nth(target));
			const [toX, toY] = await centerOf(boardCells.nth(target + 1));

			await page.mouse.move(fromX, fromY);
			await page.mouse.down();
			await page.mouse.move(toX, toY, { steps: 5 });
			await page.mouse.up();

			await expect(page.locator(".end-card")).toBeVisible();
			await expect(page.locator("[data-zone=board] .cell.filled")).toHaveCount(solution.filter(Boolean).length);
			await expect(boardCells.nth(target + 1)).not.toHaveClass(/filled/);
		});
	}

	test("island-hopper: hinted islands pulse in place", async ({ page }) => {
		await open(page, "/games/island-hopper/index.html", "de", { "kopfnuss.island-hopper.settings": settings("easy") });
		await expect(page.locator(".island").first()).toBeVisible();
		const start = await page.locator(".island").evaluateAll((islands) => islands.map((island) => {
			const box = island.getBoundingClientRect();
			return { x: box.x + box.width / 2, y: box.y + box.height / 2, size: box.width };
		}));

		await page.getByRole("button", { name: "Tipp", exact: true }).click();
		const { pulsed, shift } = await page.evaluate((start) => new Promise((resolve) => {
			const islands = [...document.querySelectorAll(".island")];
			const begin = performance.now();
			let pulsed = 0;
			let shift = 0;
			function sample() {
				islands.forEach((island, index) => {
					if (island.classList.contains("pop")) {
						const box = island.getBoundingClientRect();
						shift = Math.max(shift, Math.hypot(box.x + box.width / 2 - start[index].x, box.y + box.height / 2 - start[index].y) / start[index].size);
					}
				});
				pulsed = Math.max(pulsed, islands.filter((island) => island.classList.contains("pop")).length);
				if (performance.now() - begin < 600) {
					requestAnimationFrame(sample);
				} else {
					resolve({ pulsed, shift });
				}
			}
			sample();
		}), start);
		expect(pulsed, "the hint must pulse two islands").toBe(2);
		expect(shift, "an island must stay within half its size of its place").toBeLessThan(0.5);
	});

	test("codeword: a new game right after a win doesn't get the old end card", async ({ page }) => {
		await open(page, "/games/codeword/index.html", "de", {
			"kopfnuss.codeword.settings": settings("easy"),
			"kopfnuss.codeword.game": savedGame("easy", { strict: false }, { answer: ANSWER, language: "de", length: 4, guesses: [], keys: {} }),
		});
		await winCodeword(page);
		await page.locator(".game-bar").getByRole("button", { name: "Neues Spiel", exact: true }).click();

		await page.waitForTimeout(2500);
		await expect(page.locator(".end-card")).toBeHidden();
		await expect(page.locator(".level-line .status")).toContainText("Versuch 1/6");
	});

	test("codeword: winning while the new-game question is shown closes the question", async ({ page }) => {
		await open(page, "/games/codeword/index.html", "de", {
			"kopfnuss.codeword.settings": settings("easy"),
			"kopfnuss.codeword.game": savedGame("easy", { strict: false }, { answer: ANSWER, language: "de", length: 4, guesses: [], keys: {} }),
		});
		await page.locator(".game-bar").getByRole("button", { name: "Neues Spiel", exact: true }).click();
		await expect(page.locator(".game-bar")).toHaveClass(/confirm/);

		for (const letter of ANSWER) {
			await page.locator(".key", { hasText: new RegExp("^" + letter + "$") }).click();
		}
		await page.locator(".key", { hasText: "↵" }).click();

		await expect(page.locator(".end-card")).toBeVisible();
		await expect(page.locator(".game-bar")).not.toHaveClass(/confirm/);
	});
});

test("codeword: the progress and the end card count a win correctly", async ({ page }) => {
	await open(page, "/games/codeword/index.html", "de", {
		"kopfnuss.codeword.settings": settings("easy"),
		"kopfnuss.codeword.game": savedGame("easy", { strict: false }, { answer: ANSWER, language: "de", length: 4, guesses: [], keys: {} }),
	});
	await winCodeword(page);

	await expect(page.locator(".level-line .status")).toContainText("Versuch 1/6");
	await expect(page.locator(".end-card")).toContainText("1Tag in Folge");
});

test("fruit-math: the message doesn't cover the equations or the answers", async ({ page }) => {
	await open(page, "/games/fruit-math/index.html", "de", { "kopfnuss.fruit-math.settings": settings("easy") });
	await page.getByRole("button", { name: "Prüfen", exact: true }).click();
	const toast = page.locator(".toast");
	await expect(toast).toBeVisible();

	const box = await toast.boundingBox();
	for (const selector of [".equations", ".answers"]) {
		const other = await page.locator(selector).boundingBox();
		const overlaps = box.x < other.x + other.width && other.x < box.x + box.width && box.y < other.y + other.height && other.y < box.y + box.height;
		expect(overlaps, `the message must not cover ${selector}`).toBe(false);
	}
});

test.describe("390 × 640 phone", () => {
	test.skip(({ isMobile }) => !isMobile, "phone layout");
	test.use({ viewport: { width: 390, height: 640 } });

	for (const game of PLAYABLE) {
		for (const level of ["easy", "medium", "hard"]) {
			test(`${game.id} ${level}: board, tools and input fit without scrolling`, async ({ page }) => {
				await open(page, `/games/${game.id}/index.html`, "de", { [`kopfnuss.${game.id}.settings`]: settings(level) });
				await expect(page.locator("[data-zone=board]")).toBeVisible();
				const bottom = await page.evaluate(() => {
					const zones = [...document.querySelectorAll("[data-zone=board], [data-zone=input], .tools:not([hidden])")];
					if (!document.querySelector("[data-zone=side]")) {
						return document.documentElement.scrollHeight;
					}
					return Math.max(...zones.map((zone) => zone.getBoundingClientRect().bottom));
				});
				expect(bottom).toBeLessThanOrEqual(640);
			});
		}
	}
});
