const { test, expect } = require("@playwright/test");
const { PLAYABLE, levelsOf, evaluate, open } = require("./site");

const PICTURES = evaluate("games/secret-picture/pictures.js", "PICTURES");
const NONOGRAMS = evaluate("games/secret-picture/nonograms.js", "NONOGRAMS", { PICTURES });
const CODEWORDS = evaluate("games/codeword/words.js", "CODEWORDS");
const ANSWER = CODEWORDS.de[4].find((word) => /^[A-Z]+$/.test(word));

function savedGame(level, options, state) {
	return { level, options, elapsed: 0, savedAt: Date.now(), state };
}

function settings(level) {
	return { difficulty: level, seenRules: true };
}

function today() {
	const date = new Date();
	return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
}

async function dayOfDaily(page, id) {
	for (let day = 0; day < 2 * PLAYABLE.length; day++) {
		await page.clock.setFixedTime(new Date(2027, 0, 1 + day, 12));
		await page.goto("/index.html");
		if ((await page.locator(".daily-go").getAttribute("href")).startsWith(`games/${id}/`)) {
			return;
		}
	}
	throw new Error(`${id} is never the daily puzzle`);
}

function almostSolvedPicture(pictures) {
	for (const picture of pictures) {
		const size = picture.rows.length;
		const solution = picture.rows.join("").split("").map((c) => c !== ".");
		const target = solution.findIndex((filled, index) => filled && index % size < size - 1 && !solution[index + 1]);
		if (target >= 0) {
			return { picture, solution, target, cells: solution.map((filled, index) => filled && index !== target ? 1 : 0) };
		}
	}
	throw new Error("no picture with a filled cell before an empty one");
}

async function openAlmostSolvedPicture(page, id, daily = null) {
	const { picture, solution, target, cells } = almostSolvedPicture(id === "secret-picture" ? NONOGRAMS.easy : PICTURES.easy);
	const state = id === "secret-picture"
		? { pictureId: picture.id, cells, history: [], hints: 0 }
		: { pictureId: picture.id, clues: cells.map(() => null), cells, history: [], hints: 0 };
	await open(page, `/games/${id}/index.html`, "de", {
		[`kopfnuss.${id}.settings`]: settings("easy"),
		[`kopfnuss.${id}.game`]: { ...savedGame("easy", {}, state), daily, seed: daily ? 1234 : undefined, key: daily ? picture.id : undefined },
	});
	return { solution, target };
}

async function centerOf(locator) {
	const box = await locator.boundingBox();
	return [box.x + box.width / 2, box.y + box.height / 2];
}

async function drag(page, from, to) {
	const [fromX, fromY] = await centerOf(from);
	const [toX, toY] = await centerOf(to);
	await page.mouse.move(fromX, fromY);
	await page.mouse.down();
	await page.mouse.move(toX, toY, { steps: 8 });
	await page.mouse.up();
}

async function useDarkTheme(page) {
	await page.evaluate(() => localStorage.setItem("kopfnuss.theme", "dark"));
	await page.reload();
}

async function winCodeword(page) {
	await page.keyboard.type(ANSWER);
	await page.keyboard.press("Enter");
}

test.describe("pointer and timing", () => {
	test.skip(({ isMobile }) => isMobile, "uses the mouse");

	for (const id of ["secret-picture", "all-around"]) {
		test(`${id}: a drag past the winning cell doesn't change the solved board`, async ({ page }) => {
			const { solution, target } = await openAlmostSolvedPicture(page, id);
			const boardCells = page.locator("[data-zone=board] .cell");

			await drag(page, boardCells.nth(target), boardCells.nth(target + 1));

			await expect(page.locator(".end-card")).toBeVisible();
			await expect(page.locator("[data-zone=board] .cell.filled")).toHaveCount(solution.filter(Boolean).length);
			await expect(boardCells.nth(target + 1)).not.toHaveClass(/filled/);
		});
	}

	test("daily puzzle: winning it records the time, the picture and the streak", async ({ page }) => {
		const { target } = await openAlmostSolvedPicture(page, "secret-picture", today());
		await page.locator("[data-zone=board] .cell").nth(target).click();
		await expect(page.locator(".end-card")).toBeVisible();

		const stored = await page.evaluate(() => ({ daily: JSON.parse(localStorage.getItem("kopfnuss.daily")), streak: JSON.parse(localStorage.getItem("kopfnuss.streak")) }));
		expect(stored.daily.levels.easy.picture, "the start page shows the uncovered picture").toContain("<path");
		expect(stored.daily.levels.easy.link).toContain("/games/secret-picture/index.html#");
		expect(stored.streak.days).toBe(1);
	});

	test("daily puzzle: other wins don't grow the streak", async ({ page }) => {
		const { target } = await openAlmostSolvedPicture(page, "secret-picture");
		await page.locator("[data-zone=board] .cell").nth(target).click();
		await expect(page.locator(".end-card")).toBeVisible();

		const stored = await page.evaluate(() => [localStorage.getItem("kopfnuss.daily"), localStorage.getItem("kopfnuss.streak")]);
		expect(stored, "only the daily puzzle keeps the streak alive").toEqual([null, null]);
		await expect(page.locator(".end-card"), "the streak belongs to the daily puzzle only").not.toContainText("in Folge");
	});

	test("end card shows the same time as the game bar", async ({ page }) => {
		const { picture, target, cells } = almostSolvedPicture(NONOGRAMS.easy);
		await open(page, "/games/secret-picture/index.html", "de", {
			"kopfnuss.secret-picture.settings": settings("easy"),
			"kopfnuss.secret-picture.game": { ...savedGame("easy", {}, { pictureId: picture.id, cells, history: [], hints: 0 }), elapsed: 32.7 },
		});
		await page.locator("[data-zone=board] .cell").nth(target).click();

		const barTime = await page.locator(".level-line").getByText(/^\d+:\d\d$/).textContent();
		await expect(page.locator(".end-card .stats strong").first(), "a time past the half second must not round up only on the end card").toHaveText(barTime);
	});

	for (const id of ["secret-picture", "all-around"]) {
		test(`${id}: a right click marks a cell as empty without the switch`, async ({ page }) => {
			await open(page, `/games/${id}/index.html`, "de", { [`kopfnuss.${id}.settings`]: settings("easy") });
			const cell = page.locator("[data-zone=board] .cell").first();

			await cell.click({ button: "right" });
			await expect(cell, "a right click must set the mark for empty").toHaveClass(/cross/);
			await expect(cell).not.toHaveClass(/filled/);

			await cell.click({ button: "right" });
			await expect(cell, "a second right click must clear the mark").not.toHaveClass(/cross/);

			await cell.click();
			await expect(cell, "a left click must still fill the cell").toHaveClass(/filled/);
		});
	}

	test("bead-string: a message about a wrong string goes away with the next touch on the board", async ({ page }) => {
		await open(page, "/games/bead-string/index.html", "de", { "kopfnuss.bead-string.settings": settings("easy") });
		const clue = page.locator("[data-zone=board] .cell:has(.number)").filter({ hasNot: page.locator(".number", { hasText: /^1$/ }) }).first();
		await clue.click();
		await expect(page.locator(".toast")).toBeVisible();

		const [x, y] = await centerOf(clue);
		await page.mouse.move(x, y);
		await page.mouse.down();
		await expect(page.locator(".toast"), "the message must not cover the board while the next move starts").toBeHidden({ timeout: 500 });
		await page.mouse.up();
	});

	test("bead-string: the progress counts the beads while dragging and a short string says how long it was", async ({ page }) => {
		await open(page, "/games/bead-string/index.html", "de", { "kopfnuss.bead-string.settings": settings("easy") });
		const { from, to, value } = await page.evaluate(() => {
			const cells = [...document.querySelectorAll("[data-zone=board] .cell")];
			const size = Math.sqrt(cells.length);
			const free = (index) => cells[index] && !cells[index].matches(".wall, :has(.number)");
			for (const [index, cell] of cells.entries()) {
				const value = Number(cell.querySelector(".number")?.textContent);
				const next = [index + 1, index - 1, index + size, index - size].find((n) => Math.abs(n % size - index % size) <= 1 && free(n));
				if (value >= 3 && next !== undefined) {
					return { from: index, to: next, value };
				}
			}
			return {};
		});
		expect(value, "an easy board has a number of at least 3 next to a free cell").toBeGreaterThanOrEqual(3);
		const boardCells = page.locator("[data-zone=board] .cell");
		const progress = page.locator(".level-line .status");
		const [fromX, fromY] = await centerOf(boardCells.nth(from));
		const [toX, toY] = await centerOf(boardCells.nth(to));

		await page.mouse.move(fromX, fromY);
		await page.mouse.down();
		await expect(progress, "pressing a number starts the count at its own bead").toContainText(`1 / ${value} Perlen`);
		await page.mouse.move(toX, toY, { steps: 4 });
		await expect(progress, "the count follows the string while dragging").toContainText(`2 / ${value} Perlen`);
		await page.mouse.up();

		await expect(page.locator(".toast"), "a string that stops early says how many beads it had").toHaveText(`Diese Schnur hat 2 Perlen, die ${value} braucht aber ${value} Perlen.`);
		await expect(progress, "after the drag the progress counts the strings again").toContainText("Schnüre");
	});

	test("fire-and-ice: a right click puts ice and clears it again", async ({ page }) => {
		await open(page, "/games/fire-and-ice/index.html", "de", { "kopfnuss.fire-and-ice.settings": settings("easy") });
		const cell = page.locator("[data-zone=board] .cell:not(.given)").first();

		await cell.click({ button: "right" });
		await expect(cell.locator("svg.ice"), "a right click must put ice").toHaveCount(1);

		await cell.click({ button: "right" });
		await expect(cell.locator("svg"), "a second right click must clear the ice").toHaveCount(0);

		await cell.click();
		await expect(cell.locator("svg.fire"), "a left click must still put fire").toHaveCount(1);
	});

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
		expect(pulsed, "the hint must pulse the two islands of the bridge and the islands its text names").toBeGreaterThanOrEqual(2);
		expect(shift, "an island must stay within half its size of its place").toBeLessThan(0.5);
	});

	test("island-hopper: arrows on a hovered island build bridges and each click on a bridge removes one", async ({ page }) => {
		await open(page, "/games/island-hopper/index.html", "de", { "kopfnuss.island-hopper.settings": settings("easy") });
		await page.locator(".island").first().hover();
		await expect(page.locator(".arrow").first(), "a hovered island must show its possible directions").toBeVisible();

		await page.locator(".arrow").first().click();
		await page.locator(".arrow").first().click();
		await expect(page.locator(".bridges .bridge")).toHaveCount(2);

		const [x, y] = await centerOf(page.locator(".bridge-hit"));
		await page.mouse.click(x, y);
		await expect(page.locator(".bridges .bridge"), "a click on a double bridge must remove only one").toHaveCount(1);
		await page.mouse.click(x, y);
		await expect(page.locator(".bridges .bridge"), "a click on a single bridge must remove it").toHaveCount(0);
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
		await expect(page.locator(".level-line .status")).toContainText("Versuch 1/7");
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

	test("codeword: Enter submits after a key was clicked with the mouse", async ({ page }) => {
		await open(page, "/games/codeword/index.html", "de", {
			"kopfnuss.codeword.settings": settings("easy"),
			"kopfnuss.codeword.game": savedGame("easy", { strict: false }, { answer: ANSWER, language: "de", length: 4, guesses: [], keys: {} }),
		});
		await page.locator(".key", { hasText: new RegExp("^" + ANSWER[0] + "$") }).click();
		await page.keyboard.type(ANSWER.slice(1));
		await page.keyboard.press("Enter");

		await expect(page.locator(".end-card")).toBeVisible();
	});

	test("codeword: letters can be typed at any position", async ({ page }) => {
		await open(page, "/games/codeword/index.html", "de", {
			"kopfnuss.codeword.settings": settings("easy"),
			"kopfnuss.codeword.game": savedGame("easy", { strict: false }, { answer: ANSWER, language: "de", length: 4, guesses: [], keys: {} }),
		});
		const tiles = page.locator("[data-zone=board] .tile");
		await tiles.nth(2).click();
		await page.keyboard.type(ANSWER.slice(2));
		await expect(tiles.nth(0), "the letters before the tapped cell stay empty").toHaveText("");
		await page.keyboard.press("ArrowLeft");
		await page.keyboard.press("ArrowLeft");
		await page.keyboard.press("ArrowLeft");
		await page.keyboard.type("Q");
		await page.keyboard.press("Backspace");
		await page.keyboard.type(ANSWER.slice(0, 2));
		await page.keyboard.press("Enter");

		await expect(page.locator(".end-card")).toBeVisible();
	});

	test("codeword: easy gives 7 tries and ends only after the seventh", async ({ page }) => {
		const wrong = CODEWORDS.de[4].find((word) => word !== ANSWER && /^[A-Z]+$/.test(word));
		const guesses = Array.from({ length: 6 }, () => ({ word: wrong, result: Array(4).fill("absent") }));
		await open(page, "/games/codeword/index.html", "de", {
			"kopfnuss.codeword.settings": settings("easy"),
			"kopfnuss.codeword.game": savedGame("easy", { strict: false }, { answer: ANSWER, language: "de", length: 4, guesses, keys: {} }),
		});
		await expect(page.locator("[data-zone=board] .tile"), "4-letter words have many one-letter neighbours, so easy needs a seventh row").toHaveCount(28);
		await expect(page.locator(".level-line .status")).toContainText("Versuch 7/7");
		await expect(page.locator(".end-card")).toBeHidden();

		await page.keyboard.type(wrong);
		await page.keyboard.press("Enter");
		await expect(page.locator(".end-card")).toBeVisible();
	});

	for (const tap of [false, true]) {
		test(`letter-soup: ${tap ? "a tap on the start and the end" : "a drag after a stray tap"} finds the word`, async ({ page }) => {
			await open(page, "/games/letter-soup/index.html", "de", { "kopfnuss.letter-soup.settings": settings("easy") });
			const cells = page.locator("[data-zone=board] > *");
			const { start, end, last } = await cells.evaluateAll((elements, words) => {
				const letters = elements.map((element) => element.textContent.trim());
				const size = Math.round(Math.sqrt(letters.length));
				for (const word of words) {
					for (let index = 0; index < letters.length; index++) {
						for (const [dr, dc] of [[0, 1], [1, 0]]) {
							const row = Math.floor(index / size) + dr * (word.length - 1);
							const col = index % size + dc * (word.length - 1);
							if (row < size && col < size && [...word].every((letter, i) => letters[index + (dr * size + dc) * i] === letter)) {
								return { start: index, end: row * size + col, last: letters.length - 1 };
							}
						}
					}
				}
				return {};
			}, await page.locator("[data-zone=side] button, [data-zone=side] li").allTextContents().then((texts) => texts.map((text) => text.trim().toUpperCase())));
			expect(start, "a word across or down must be in the grid").toBeDefined();

			if (tap) {
				await cells.nth(start).click();
				await cells.nth(end).click();
			} else {
				await cells.nth(start === 0 ? last : 0).click();
				await drag(page, cells.nth(start), cells.nth(end));
			}

			await expect(page.locator(".level-line .status")).toContainText(" 1 /");
		});
	}

	for (const hints of [0, 1]) {
		test(`frame: the end card shows one walnut per level and ${hints ? "no" : "a"} no-hints ribbon after ${hints} hints`, async ({ page }) => {
			const snake = [0, 1, 2, 3, 4, 9, 8, 7, 6, 5, 10, 11, 12, 13, 14, 19, 18, 17, 16, 15, 20, 21, 22, 23, 24];
			await open(page, "/games/zigzag/index.html", "de", {
				"kopfnuss.zigzag.settings": settings("hard"),
				"kopfnuss.zigzag.game": { ...savedGame("hard", {}, { puzzle: { size: 5, path: snake, checkpoints: { 0: 1, 24: 2 }, count: 2, walls: [] }, path: snake.slice(0, 24) }), hints },
			});
			await page.locator("[data-zone=board] .cell").nth(24).click();

			await expect(page.locator(".end-card")).toBeVisible();
			await expect(page.locator(".end-nuts > span"), "the walnuts show only the level, not the no-hints award").toHaveCount(3);
			await expect(page.locator(".end-ribbon")).toHaveCount(hints ? 0 : 1);
		});
	}

	test("zigzag: a tap two cells ahead of the line end draws up to it", async ({ page }) => {
		const snake = [0, 1, 2, 3, 4, 9, 8, 7, 6, 5, 10, 11, 12, 13, 14, 19, 18, 17, 16, 15, 20, 21, 22, 23, 24];
		await open(page, "/games/zigzag/index.html", "de", {
			"kopfnuss.zigzag.settings": settings("easy"),
			"kopfnuss.zigzag.game": savedGame("easy", {}, { puzzle: { size: 5, path: snake, checkpoints: { 0: 1, 24: 2 }, count: 2 }, path: [] }),
		});
		const cells = page.locator("[data-zone=board] .cell");
		await cells.nth(0).click();
		await cells.nth(2).click();

		await expect(page.locator(".level-line .status")).toContainText("3 / 25");
	});

	test("zigzag: crossing the line keeps it, dragging back or a double tap shortens it", async ({ page }) => {
		const snake = [0, 1, 2, 3, 4, 9, 8, 7, 6, 5, 10, 11, 12, 13, 14, 19, 18, 17, 16, 15, 20, 21, 22, 23, 24];
		await open(page, "/games/zigzag/index.html", "de", {
			"kopfnuss.zigzag.settings": settings("easy"),
			"kopfnuss.zigzag.game": savedGame("easy", {}, { puzzle: { size: 5, path: snake, checkpoints: { 0: 1, 24: 2 }, count: 2 }, path: [0, 1, 2, 3, 4, 9, 8, 7] }),
		});
		const cells = page.locator("[data-zone=board] .cell");
		const status = page.locator(".level-line .status");

		await drag(page, cells.nth(7), cells.nth(2));
		await cells.nth(1).click();
		await expect(status).toContainText("8 / 25");

		await drag(page, cells.nth(7), cells.nth(9));
		await expect(status).toContainText("6 / 25");

		await cells.nth(2).dblclick();
		await expect(status).toContainText("3 / 25");
	});

	test("zigzag: a hint first cuts a wrong line, then adds the next cell", async ({ page }) => {
		const snake = [0, 1, 2, 3, 4, 9, 8, 7, 6, 5, 10, 11, 12, 13, 14, 19, 18, 17, 16, 15, 20, 21, 22, 23, 24];
		await open(page, "/games/zigzag/index.html", "de", {
			"kopfnuss.zigzag.settings": settings("medium"),
			"kopfnuss.zigzag.game": savedGame("medium", {}, { puzzle: { size: 5, path: snake, checkpoints: { 0: 1, 24: 2 }, count: 2, walls: [] }, path: [0, 1, 2, 7, 6] }),
		});
		const cells = page.locator("[data-zone=board] .cell");
		const status = page.locator(".level-line .status");
		const hint = page.getByRole("button", { name: "Tipp", exact: true });

		await hint.click();
		await expect(status).toContainText("3 / 25");

		await expect(hint).toBeEnabled({ timeout: 10000 });
		await hint.click();
		await expect(status).toContainText("4 / 25");
		await expect(cells.nth(3)).toHaveClass(/visited/);
	});

	test("zigzag: on easy a hint keeps a line that differs from the stored one but can still be finished", async ({ page }) => {
		const snake = [0, 1, 2, 3, 4, 9, 8, 7, 6, 5, 10, 11, 12, 13, 14, 19, 18, 17, 16, 15, 20, 21, 22, 23, 24];
		await open(page, "/games/zigzag/index.html", "de", {
			"kopfnuss.zigzag.settings": settings("easy"),
			"kopfnuss.zigzag.game": savedGame("easy", {}, { puzzle: { size: 5, path: snake, checkpoints: { 0: 1, 24: 2 }, count: 2, walls: [] }, path: [0, 1, 2, 3, 4, 9, 14] }),
		});

		await page.getByRole("button", { name: "Tipp", exact: true }).click();

		await expect(page.locator(".level-line .status")).toContainText("8 / 25");
	});

	test("pipes: reset turns pipes the short way and is off when the pipes look like the start", async ({ page }) => {
		await open(page, "/games/pipes/index.html", "de", { "kopfnuss.pipes.settings": settings("easy") });
		const reset = page.getByRole("button", { name: "Von vorne", exact: true });
		const index = await page.locator("[data-zone=board] .cell").evaluateAll((cells) => cells.findIndex((cell) => cell.querySelectorAll(".pipe line").length < 4));
		const cell = page.locator("[data-zone=board] .cell").nth(index);
		const angle = () => cell.locator(".pipe").evaluate((pipe) => parseFloat(pipe.style.transform.match(/-?[\d.]+/)[0]));

		for (let i = 0; i < 4; i++) {
			await cell.click();
		}
		await expect(reset, "four turns bring the pipe back to the start").toBeDisabled();

		for (let i = 0; i < 3; i++) {
			await cell.click();
		}
		const before = await angle();
		await reset.click();
		expect(Math.abs(await angle() - before), "reset must not spin a pipe more than half a turn").toBeLessThanOrEqual(180);
	});
});

test("codeword: the progress and the end card count a win correctly", async ({ page }) => {
	await open(page, "/games/codeword/index.html", "de", {
		"kopfnuss.codeword.settings": settings("easy"),
		"kopfnuss.codeword.game": { ...savedGame("easy", { strict: false }, { answer: ANSWER, language: "de", length: 4, guesses: [], keys: {} }), daily: today(), seed: 1234 },
	});
	await winCodeword(page);

	await expect(page.locator(".level-line .status")).toContainText("Versuch 1/7");
	await expect(page.locator(".end-card")).toContainText("1Tag in Folge");
});

test("codeword: strict mode refuses a gray letter that is green elsewhere in the row", async ({ page }) => {
	const guesses = [{ word: "WELL", result: ["absent", "correct", "correct", "absent"] }];
	await open(page, "/games/codeword/index.html", "de", {
		"kopfnuss.codeword.settings": settings("easy"),
		"kopfnuss.codeword.game": savedGame("easy", { strict: true }, { answer: "HELD", language: "de", length: 4, guesses, keys: { W: "absent", E: "correct", L: "correct" } }),
	});

	await page.keyboard.type("HELL");
	await page.keyboard.press("Enter");
	await expect(page.locator(".toast"), "the gray L ruled out spot 4").toHaveText("L kann nicht an Stelle 4 stehen");

	for (let i = 0; i < 4; i++) {
		await page.keyboard.press("Backspace");
	}
	await page.keyboard.type("LELA");
	await page.keyboard.press("Enter");
	await expect(page.locator(".toast"), "the gray L says the word has only one L").toHaveText("L kommt nur einmal im Wort vor");
});

test("codeword: giving up asks first and then shows the solution", async ({ page }) => {
	await open(page, "/games/codeword/index.html", "de", {
		"kopfnuss.codeword.settings": settings("easy"),
		"kopfnuss.codeword.game": savedGame("easy", { strict: true }, { answer: ANSWER, language: "de", length: 4, guesses: [], keys: {} }),
	});
	await page.locator(".tools .tool", { hasText: "Aufgeben" }).click();
	await expect(page.locator(".end-card"), "giving up must ask first").toBeHidden();

	await page.locator(".game-bar button", { hasText: "Aufgeben" }).click();

	await expect(page.locator(".end-card")).toContainText(ANSWER);
});

test("secret-picture: a number fades once its block is settled from the edge", async ({ page }) => {
	const blocks = (line) => line.join("").split(/0+/).filter(Boolean).map((run) => run.length);
	const { picture, r } = NONOGRAMS.easy.flatMap((picture) => picture.rows.map((rowText, r) => ({ picture, r, line: [...rowText].map((c) => c === "." ? 0 : 1) })))
		.find(({ line }) => blocks(line).length >= 3);
	const size = picture.rows.length;
	const line = [...picture.rows[r]].map((c) => c !== ".");
	const firstEnd = line.indexOf(true) + blocks(line.map(Number))[0];
	const lastStart = line.lastIndexOf(true) + 1 - blocks(line.map(Number)).at(-1);
	const cells = new Array(size * size).fill(0);
	line.forEach((filled, c) => {
		if (c <= firstEnd || c >= lastStart - 1) {
			cells[r * size + c] = filled ? 1 : 2;
		}
	});
	await open(page, "/games/secret-picture/index.html", "de", {
		"kopfnuss.secret-picture.settings": settings("easy"),
		"kopfnuss.secret-picture.game": savedGame("easy", {}, { pictureId: picture.id, cells, history: [], hints: 0 }),
	});
	const numbers = page.locator(".row-clue").nth(r).locator("span");
	const count = await numbers.count();

	await expect(numbers.first(), "the first block is closed off with × from the start").toHaveClass("done");
	await expect(numbers.last(), "the last block is closed off with × from the end").toHaveClass("done");
	for (let i = 1; i < count - 1; i++) {
		await expect(numbers.nth(i), "blocks behind empty cells are not settled yet").not.toHaveClass("done");
	}
});

test("secret-picture: a number fades once its block can only be in one place", ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	const { nonogramSettledBlocks } = evaluate("games/secret-picture/nonograms.js", "({ nonogramSettledBlocks })", { PICTURES: {} });
	const line = (marks) => [...marks].map((c) => c === "#" ? true : c === "x" ? false : null);

	expect(nonogramSettledBlocks([1, 5, 2], line("........##")), "a 2 at the end has no room to be part of the 5").toEqual([false, false, true]);
	expect(nonogramSettledBlocks([1, 5, 2], line("........##xx")), "× behind the 2 closes it off just like the edge").toEqual([false, false, true]);
	expect(nonogramSettledBlocks([1, 5, 2], line("....##....")), "a 2 in the middle could still be part of the 5").toEqual([false, false, false]);
	expect(nonogramSettledBlocks([1, 5, 2], line("#x........")), "a block settled from the edge still fades").toEqual([true, false, false]);
	expect(nonogramSettledBlocks([1, 5, 2], line("........#.")), "a block that is only partly filled doesn't fade").toEqual([false, false, false]);
});

test.describe("secret-picture on a scaled desktop screen", () => {
	test.use({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.25 });

	test("secret-picture: a board that fits never shows scrollbars", async ({ page, isMobile }) => {
		test.skip(isMobile, "desktop layout");
		await open(page, "/games/secret-picture/index.html", "de", { "kopfnuss.secret-picture.settings": settings("hard") });
		const board = page.locator(".nonogram");
		await board.locator(".cell").last().click();

		expect(await board.evaluate((element) => getComputedStyle(element).overflow), "rounding left the content a pixel too big, and scrollbars then hid the last row and column").toBe("hidden");
		expect(await board.evaluate((element) => element.offsetWidth - element.clientWidth)).toBe(0);
	});
});

test("kingdoms: lines between kingdoms are as thick as the outer border", async ({ page }) => {
	await open(page, "/games/kingdoms/index.html", "de", { "kopfnuss.kingdoms.settings": settings("easy") });
	const lines = await page.locator("[data-zone=board] .cell").evaluateAll((cells) => {
		const size = Math.sqrt(cells.length);
		const width = (cell, side) => parseFloat(getComputedStyle(cell)[`border${side}Width`]);
		const result = new Set();
		cells.forEach((cell, index) => {
			const row = Math.floor(index / size);
			const col = index % size;
			result.add(col < size - 1 ? width(cell, "Right") + width(cells[index + 1], "Left") : width(cell, "Right"));
			result.add(row < size - 1 ? width(cell, "Bottom") + width(cells[index + size], "Top") : width(cell, "Bottom"));
			if (row === 0) {
				result.add(width(cell, "Top"));
			}
			if (col === 0) {
				result.add(width(cell, "Left"));
			}
		});
		return [...result].sort();
	});

	expect(lines, "every line is either the thin line inside a kingdom or the thick line of the outer border").toEqual([1, 3]);
});

test("levels: a game that opts in shows the fourth level", async ({ page }) => {
	await open(page, "/games/kingdoms/index.html", "de", { "kopfnuss.kingdoms.settings": settings("expert") });

	await expect(page.locator(".level-switch button")).toHaveCount(4);
	await expect(page.getByRole("button", { name: "Profi", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("sudoku: Profi is a 9×9 board with far fewer givens than Schwer", async ({ page }) => {
	await open(page, "/games/sudoku/index.html", "de", { "kopfnuss.sudoku.settings": settings("expert") });

	await expect(page.locator(".level-switch button")).toHaveCount(4);
	await expect(page.getByRole("button", { name: "Profi", exact: true })).toHaveAttribute("aria-pressed", "true");
	await expect(page.locator("[data-zone=board] .cell")).toHaveCount(81);
	expect(await page.locator("[data-zone=board] .cell.given").count(), "the generator stops at about 24 to 28 givens on Profi").toBeLessThanOrEqual(28);

	await page.evaluate(() => {
		localStorage.setItem("kopfnuss.sudoku.settings", JSON.stringify({ difficulty: "hard", seenRules: true }));
		localStorage.removeItem("kopfnuss.sudoku.game");
	});
	await page.goto("/games/sudoku/index.html");
	await expect(page.locator("[data-zone=board] .cell.given"), "Schwer keeps more givens, so the step up from Mittel stays small").toHaveCount(34);
});

test("zigzag: Profi hides four inner numbers until the line reaches them", async ({ page }) => {
	const { generateZigzag } = evaluate("games/zigzag/generator.js", "({ generateZigzag })", { Math });
	const puzzle = generateZigzag(9, 12, true, 4);
	expect(puzzle.hidden, "four numbers are hidden").toHaveLength(4);
	for (const cell of puzzle.hidden) {
		expect([2, 3, 4, 5, 6, 7, 8, 9, 10, 11], "1 and the last number stay visible so the line has a start and an end").toContain(puzzle.checkpoints[cell]);
	}

	await open(page, "/games/zigzag/index.html", "de", { "kopfnuss.zigzag.settings": settings("expert") });
	await expect(page.locator(".level-switch button")).toHaveCount(4);
	await expect(page.locator("[data-zone=board] .number")).toHaveCount(12);
	await expect(page.locator("[data-zone=board] .number.hidden")).toHaveCount(4);
	await expect(page.locator("[data-zone=board] .number.hidden").first()).toHaveText("");
});

test("zigzag: a hidden number appears once the line reaches it", async ({ page }) => {
	const { generateZigzag } = evaluate("games/zigzag/generator.js", "({ generateZigzag })", { Math });
	const puzzle = generateZigzag(9, 12, true, 4);
	const first = puzzle.path.findIndex((cell) => puzzle.hidden.includes(cell));
	await open(page, "/games/zigzag/index.html", "de", {
		"kopfnuss.zigzag.settings": settings("expert"),
		"kopfnuss.zigzag.game": savedGame("expert", {}, { puzzle, path: puzzle.path.slice(0, first + 1) }),
	});
	const revealed = page.locator("[data-zone=board] .cell").nth(puzzle.path[first]).locator(".number");
	await expect(page.locator("[data-zone=board] .number.hidden")).toHaveCount(3);
	await expect(revealed).not.toHaveClass(/hidden/);
	await expect(revealed).toHaveText(String(puzzle.checkpoints[puzzle.path[first]]));
});

test("levels: a game without the fourth level keeps three", async ({ page }) => {
	await open(page, "/games/lueckenlos/index.html", "de", { "kopfnuss.lueckenlos.settings": settings("expert") });

	await expect(page.locator(".level-switch button")).toHaveCount(3);
	await expect(page.getByRole("button", { name: "Leicht", exact: true }), "a stored expert level falls back to easy where the game has none").toHaveAttribute("aria-pressed", "true");
});

test("kingdoms: the generator makes one solution with connected kingdoms up to 14×14", () => {
	const kingdoms = evaluate("games/kingdoms/generator.js", "({ generateKingdoms, findSolutions, connectedCells })", { Math });
	for (const size of [8, 10, 12, 14]) {
		const { regions, crowns } = kingdoms.generateKingdoms(size);
		expect(kingdoms.findSolutions(size, regions, 2), `${size}×${size} must have exactly one solution`).toEqual([crowns]);
		for (let region = 0; region < size; region++) {
			const crown = region * size + crowns[region];
			expect(regions[crown], `kingdom ${region} must hold its crown`).toBe(region);
			expect(kingdoms.connectedCells(size, regions, crown).size, `kingdom ${region} must be one piece`).toBe(regions.filter((r) => r === region).length);
		}
	}
});

test("kingdoms: tapping a cell twice does not zoom on tablets", async ({ page }) => {
	await open(page, "/games/kingdoms/index.html", "de", { "kopfnuss.kingdoms.settings": settings("easy") });
	const prevented = await page.locator("[data-zone=board] .cell").first().evaluate((cell) => {
		const event = new Event("touchend", { bubbles: true, cancelable: true });
		cell.dispatchEvent(event);
		return event.defaultPrevented;
	});

	expect(prevented, "touch-action: none alone did not stop a tablet from zooming on a double tap, cancelling touchend does").toBe(true);
});

test("start page: word previews switch to English words", async ({ page }) => {
	await open(page, "/index.html", "de");
	const preview = (id) => page.locator(`a.game-tile[href="games/${id}/index.html"] .game-preview`);
	await expect(preview("letter-wheel")).toContainText("BLUME");

	await page.locator(".site-header").getByRole("button", { name: "Einstellungen", exact: true }).click();
	await page.getByRole("dialog").getByRole("button", { name: "EN", exact: true }).click();

	await expect(page.getByRole("dialog").getByRole("heading", { name: "Settings" })).toBeVisible();
	await expect(preview("codeword")).toHaveText("BEAR");
	await expect(preview("letter-soup")).toContainText("MTIGERP");
	await expect(preview("letter-wheel")).toContainText("PLANE");
	await expect(preview("word-grid")).toHaveText("FTIGERSHAT");
});

test("start page: the theme can be switched in the settings", async ({ page }) => {
	await open(page, "/index.html", "de");
	await page.locator(".site-header").getByRole("button", { name: "Einstellungen", exact: true }).click();
	await page.getByRole("dialog").getByRole("button", { name: "Dunkel", exact: true }).click();

	await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
	await expect(page.getByRole("dialog").getByRole("button", { name: "Dunkel", exact: true })).toHaveAttribute("aria-pressed", "true");
	expect(await page.evaluate(() => localStorage.getItem("kopfnuss.theme"))).toContain("dark");
});

for (const [id, pictures] of [["secret-picture", NONOGRAMS.easy], ["all-around", PICTURES.easy], ["bead-string", PICTURES.easy]]) {
	test(`daily puzzle: ${id} doesn't depend on the pictures this device has seen`, async ({ page }) => {
		const links = [];
		await open(page, "/index.html", "de");
		for (const seen of [[], pictures.slice(1).map((picture) => picture.id)]) {
			await page.evaluate((seen) => {
				localStorage.clear();
				localStorage.setItem("kopfnuss.language", "de");
				localStorage.setItem("kopfnuss.pictures.seen", JSON.stringify(seen));
			}, seen);
			await dayOfDaily(page, id);
			await page.locator(".daily-go").click();
			await expect(page).toHaveURL(/#(?!daily)\w+$/);
			links.push(new URL(page.url()).hash);
		}
		expect(links[1], "everyone must get the same puzzle").toBe(links[0]);
	});
}

test("settings: a game without a chosen level starts at the level from ⚙, a chosen level wins", async ({ page }) => {
	await open(page, "/index.html", "de", { "kopfnuss.lights-off.settings": settings("easy") });
	await page.locator(".site-header").getByRole("button", { name: "Einstellungen", exact: true }).click();
	await page.getByRole("dialog").getByRole("button", { name: "Mittel", exact: true }).click();
	expect(await page.evaluate(() => localStorage.getItem("kopfnuss.level"))).toBe("medium");

	await page.goto("/games/sudoku/index.html");
	await expect(page.locator(".level-switch [aria-pressed=true]")).toHaveAttribute("aria-label", "Mittel");
	await page.goto("/games/lights-off/index.html");
	await expect(page.locator(".level-switch [aria-pressed=true]")).toHaveAttribute("aria-label", "Leicht");
});

test("start page: a started daily puzzle continues on its card and not as a chip", async ({ page }) => {
	await open(page, "/index.html", "de");
	const id = (await page.locator(".daily-go").getAttribute("href")).split("/")[1];
	await page.evaluate(({ id, saved }) => localStorage.setItem(`kopfnuss.${id}.game`, JSON.stringify(saved)), { id, saved: { ...savedGame("easy", {}, {}), daily: today() } });
	await page.reload();

	await expect(page.locator(".daily-go")).toHaveText("Weiterspielen");
	await expect(page.locator(".resume")).toHaveCount(0);
});

test("start page: a solved daily puzzle shows the medal and challenges friends with the time", async ({ page }) => {
	const link = "http://127.0.0.1/games/sudoku/index.html#m0abc";
	await open(page, "/index.html", "de", {
		"kopfnuss.daily": { date: today(), levels: { easy: { id: "sudoku", level: "easy", seconds: 221, hints: 0, link, picture: null } } },
		"kopfnuss.streak": { last: today(), days: 4 },
	});
	const card = page.locator(".daily");
	await expect(card.locator(".pill.solved")).toHaveText("✓ Gelöst");
	await expect(card.locator(".reward-time")).toHaveText("3:41Ohne Tipp gelöst!");
	await expect(card.locator(".daily-medal")).not.toHaveClass(/silver/);
	await expect(card).toContainText("4 Tage in Folge");

	await card.getByRole("button", { name: "Freunde herausfordern" }).click();
	await expect(page.locator("dialog.share .share-link")).toHaveValue(link);
});

test("start page: every level has its own daily puzzle", async ({ page }) => {
	await open(page, "/index.html", "de", {
		"kopfnuss.daily": { date: today(), levels: { easy: { id: "sudoku", level: "easy", seconds: 221, hints: 0, link: "", picture: null } } },
	});
	await expect(page.locator(".daily .pill.solved")).toHaveCount(1);

	await page.evaluate(() => localStorage.setItem("kopfnuss.level", "hard"));
	await page.reload();
	await expect(page.locator(".daily .pill.solved"), "solving it on easy leaves the hard one open").toHaveCount(0);
	const href = await page.locator(".daily-go").getAttribute("href");
	await page.goto("/" + href);
	await expect(page.locator(".level-switch [aria-pressed=true]")).toHaveAttribute("aria-label", "Schwer");
	expect(await page.evaluate(() => location.hash), "the hard daily puzzle starts, not a random game").not.toBe("");
});

test("start page: × deletes a running game, and Zurückholen brings it back", async ({ page }) => {
	await open(page, "/index.html", "de", { "kopfnuss.sudoku.game": savedGame("easy", {}, {}), "kopfnuss.codeword.game": savedGame("easy", {}, {}) });
	const chips = page.locator(".resume .chip");
	await expect(chips).toHaveCount(2);

	await page.getByRole("button", { name: "Sudoku löschen" }).click();
	await expect(chips).toHaveCount(1);
	expect(await page.evaluate(() => localStorage.getItem("kopfnuss.sudoku.game"))).toBeNull();

	await page.getByRole("button", { name: "Zurückholen" }).click();
	await expect(chips).toHaveCount(2);
	expect(await page.evaluate(() => localStorage.getItem("kopfnuss.sudoku.game"))).not.toBeNull();
});

test("start page: only games added in the last four weeks are marked new", async ({ page }) => {
	await page.clock.setFixedTime(new Date(2026, 11, 1, 12));
	await open(page, "/index.html", "de");
	await expect(page.locator(".badge.new")).toHaveCount(1);
	await expect(page.locator('a.game-tile[href="games/fire-and-ice/index.html"] .badge.new')).toBeVisible();

	await page.clock.setFixedTime(new Date(2027, 1, 1, 12));
	await page.reload();
	await expect(page.locator(".badge.new")).toHaveCount(0);
});

test("start page: the last level shows as many walnuts as the game has levels", async ({ page }) => {
	const storage = {};
	for (const game of PLAYABLE) {
		storage[`kopfnuss.${game.id}.settings`] = settings("hard");
		storage[`kopfnuss.${game.id}.stats`] = { played: 1 };
	}
	await open(page, "/index.html", "de", storage);
	for (const game of PLAYABLE) {
		const nuts = page.locator(`a.game-tile[href="games/${game.id}/index.html"] .level-icon svg`);
		await expect(nuts, `${game.id} has ${levelsOf(game).length} levels`).toHaveCount(levelsOf(game).length);
		await expect(nuts.locator("xpath=self::*[contains(@class, 'on')]")).toHaveCount(3);
	}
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

test("letter-wheel: any word that uses all letters counts as the long word", async ({ page }) => {
	await open(page, "/games/letter-wheel/index.html", "en", {
		"kopfnuss.letter-wheel.settings": settings("easy"),
		"kopfnuss.letter-wheel.game": savedGame("easy", {}, { language: "en", base: "ANCHOR", letters: [..."HCNAOR"], found: [], revealed: 0, hints: 0 }),
	});
	await page.keyboard.type("RANCHO");
	await page.keyboard.press("Enter");

	await expect(page.locator("#found li.long")).toHaveText(["RANCHO"]);
	await expect(page.locator("#slots")).toHaveClass(/hinting/);
});

test("letter-wheel: no puzzle accepts an offensive word", ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	const puzzles = evaluate("games/letter-wheel/puzzles.js", "WHEEL_PUZZLES");
	const blocked = require("./letter-wheel-blocked");
	for (const language of ["de", "en"]) {
		const words = new Set(Object.values(puzzles[language]).flat().flatMap((entry) => entry.split(":")[1].split(" ")));

		expect(blocked[language].filter((word) => words.has(word)), language).toEqual([]);
	}
});

test("letter-wheel: a puzzle with few words asks for fewer words", async ({ page }) => {
	await open(page, "/games/letter-wheel/index.html", "de", {
		"kopfnuss.letter-wheel.settings": settings("easy"),
		"kopfnuss.letter-wheel.game": savedGame("easy", {}, { language: "de", base: "HIRSCH", letters: [..."SCHIRH"], found: ["HIRSCH", "ICH", "SICH"], revealed: 0, hints: 0 }),
	});

	await expect(page.locator(".level-line .status"), "HIRSCH has only 13 words, so 30 % of them is the goal").toContainText("3 / 4 Wörter");
	await page.keyboard.type("IHR");
	await page.keyboard.press("Enter");

	await expect(page.locator(".end-card")).toBeVisible();
});

for (const id of ["letter-wheel", "codeword"]) {
	test(`${id}: Enter on a focused game bar button presses it`, async ({ page }) => {
		await open(page, `/games/${id}/index.html`, "de", { [`kopfnuss.${id}.settings`]: settings("easy") });
		await page.locator(".game-bar").getByRole("button", { name: "Regeln" }).focus();
		await page.keyboard.press("Enter");

		await expect(page.getByRole("dialog")).toBeVisible();
	});
}

test("frame: the timer stays paused behind the rules when the page becomes visible again", async ({ page }) => {
	await open(page, "/games/sudoku/index.html", "de", { "kopfnuss.sudoku.settings": { difficulty: "easy" } });
	await expect(page.getByRole("dialog")).toBeVisible();
	await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
	await page.waitForTimeout(2200);

	await expect(page.locator(".level-line .status")).toContainText("0:00");
});

test("frame: a switch pressed with the keyboard keeps the settings open", async ({ page }) => {
	await open(page, "/games/sudoku/index.html", "de", { "kopfnuss.sudoku.settings": settings("easy") });
	await page.locator(".game-bar").getByRole("button", { name: "Einstellungen", exact: true }).click();
	await page.getByRole("dialog").getByRole("button", { name: "Dunkel", exact: true }).focus();
	await page.keyboard.press("Space");

	await expect(page.getByRole("dialog")).toBeVisible();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("secret-picture: every picture has the level's size and can be solved by logic alone", async ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	const { undecidedCells } = require("./nonogram");
	const sizes = { easy: 10, medium: 15, hard: 20 };
	for (const [level, size] of Object.entries(sizes)) {
		const ids = NONOGRAMS[level].map((picture) => picture.id);
		expect(new Set(ids).size, `${level} picture ids must be unique`).toBe(ids.length);
		for (const picture of NONOGRAMS[level]) {
			expect(picture.rows.map((row) => row.length), `${level} ${picture.id} must be ${size}×${size}`).toEqual(new Array(size).fill(size));
			expect(undecidedCells(picture.rows), `${level} ${picture.id} must have one solution that needs no guessing`).toBe(0);
		}
	}
});

test("picture games: every picture has a German and an English name", ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	for (const pictures of [...Object.values(PICTURES), ...Object.values(NONOGRAMS)]) {
		for (const picture of pictures) {
			expect(picture.name.de, `${picture.id} needs a German name`).toMatch(/^[A-ZÄÖÜ]./);
			expect(picture.name.en, `${picture.id} needs an English name`).toMatch(/^[A-Z]./);
		}
	}
});

test("secret-picture: big boards on a phone zoom in and back out", async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 640 });
	await open(page, "/games/secret-picture/index.html", "de", { "kopfnuss.secret-picture.settings": settings("hard") });
	const zoom = page.locator("#zoom");
	const cellWidth = () => page.locator("[data-zone=board] .cell").first().evaluate((cell) => cell.getBoundingClientRect().width);
	const before = await cellWidth();

	await zoom.click();
	await expect(zoom).toHaveAttribute("aria-pressed", "true");
	expect(await cellWidth(), "zoomed cells must be big enough to tap").toBeGreaterThanOrEqual(30);

	await zoom.click();
	expect(await cellWidth()).toBeCloseTo(before, 0);
});

for (const id of ["secret-picture", "all-around"]) {
	test(`${id}: black pixels of the finished picture stay visible in dark theme`, async ({ page }) => {
		const { target } = await openAlmostSolvedPicture(page, id);
		await useDarkTheme(page);
		await page.locator("[data-zone=board] .cell").nth(target).click();
		await expect(page.locator("[data-zone=board]")).toHaveClass(/revealed/);

		const contrast = () => page.locator("[data-zone=board] .cell:not(.filled)").first().evaluate((cell) => {
			const luminance = (color) => {
				const [r, g, b] = color.match(/\d+/g).map(Number).map((value) => {
					value /= 255;
					return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
				});
				return 0.2126 * r + 0.7152 * g + 0.0722 * b;
			};
			const [light, dark] = [luminance(getComputedStyle(cell).backgroundColor), luminance("rgb(31, 41, 55)")].sort((a, b) => b - a);
			return (light + 0.05) / (dark + 0.05);
		});
		await expect.poll(contrast, { message: "black pixels need contrast against the picture background" }).toBeGreaterThan(4.5);
	});
}

test("word-grid: every hard game has all twelve words", async ({ page }) => {
	await open(page, "/games/word-grid/index.html", "de", { "kopfnuss.word-grid.settings": settings("hard") });
	for (let game = 0; game < 10; game++) {
		await expect(page.locator("[data-zone=side] button")).toHaveCount(12);
		await page.locator(".game-bar").getByRole("button", { name: "Neues Spiel", exact: true }).click();
	}
});

test("word-grid: the generator fits twelve words into 12×12 at the first try", async ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	let seed = 1;
	const context = { Math: Object.assign(Object.create(Math), { random: () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296 }) };
	evaluate("games/letter-soup/words.js", "", context);
	const { WORDS, pickWordForms, generateWordGrid } = evaluate("games/word-grid/generator.js", "({ WORDS, pickWordForms, generateWordGrid })", context);
	for (const language of ["de", "en"]) {
		const themes = Object.values(WORDS[language]);
		let found = 0;
		for (let run = 0; run < 50; run++) {
			if (generateWordGrid(pickWordForms(themes[run % themes.length].words, 12), 12, 12)) {
				found++;
			}
		}
		expect(found, `${language}: a layout that grows past the board must not throw away the whole attempt`).toBeGreaterThanOrEqual(45);
	}
});

test("word-grid: on medium and hard, length alone settles at most one word, and the hints explain every word", async ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	const context = { Math: Object.assign(Object.create(Math), { random: evaluate("js/share.js", "seededRandom")(1) }) };
	evaluate("games/letter-soup/words.js", "", context);
	const { WORDS, pickWordForms, generateWordGrid, wordGridHint } = evaluate("games/word-grid/generator.js", "({ WORDS, pickWordForms, generateWordGrid, wordGridHint })", context);
	for (const language of ["de", "en"]) {
		const themes = Object.values(WORDS[language]);
		for (const [level, count, maxSize, unique] of [["medium", 8, 11, 1], ["hard", 12, 12, 0]]) {
			for (let game = 0; game < 10; game++) {
				let puzzle = null;
				for (let attempt = 0; !puzzle; attempt++) {
					puzzle = generateWordGrid(pickWordForms(themes[(game + attempt) % themes.length].words, maxSize), count, maxSize, 4, unique);
				}
				const words = puzzle.slots.map((slot) => slot.word).sort();
				const sizes = words.map((word) => word.length);
				expect(sizes.filter((size) => sizes.indexOf(size) === sizes.lastIndexOf(size)).length, `${language} ${level}: ${words.join(" ")}`).toBeLessThanOrEqual(unique);
				const placed = new Array(words.length).fill(-1);
				while (placed.includes(-1)) {
					const hint = wordGridHint(puzzle, words, placed);
					expect(hint.reason, `${language} ${level}: every hint must say why`).not.toBe("reveal");
					placed[hint.slot] = hint.word;
				}
			}
		}
	}
});

for (const [level, red] of [["easy", 1], ["medium", 0], ["hard", 0]]) {
	test(`word-grid: ${level} ${red ? "marks" : "doesn't mark"} a wrong crossing in red, and a full grid that doesn't match says so`, async ({ page }) => {
		const puzzle = { width: 3, height: 3, slots: [{ word: "CAT", across: true, cells: [0, 1, 2] }, { word: "ANT", across: false, cells: [1, 4, 7] }], revealed: [] };
		await open(page, "/games/word-grid/index.html", "de", {
			"kopfnuss.word-grid.settings": { difficulty: level, seenRules: true },
			"kopfnuss.word-grid.game": { level, options: {}, elapsed: 0, savedAt: Date.now(), state: { language: "de", puzzle, placed: [0, -1], history: [], hints: 0 } },
		});
		await page.locator("[data-zone=side] button", { hasText: "CAT" }).click();
		await expect(page.getByText("Noch passt nicht jede Kreuzung zusammen.")).toBeVisible();
		await expect(page.locator(".cell.conflict"), "ANT across and CAT down clash in the middle of the top row").toHaveCount(red);
	});
}

test("bead-string: every picture of every level gets a puzzle with exactly one solution", async ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	test.setTimeout(240000);
	let tick = 0;
	// The generator stops after a time budget. A clock that counts calls makes that budget a number of steps, so a busy CPU can't shorten the strings.
	const chains = { Date: { now: () => tick++ } };
	const generateChains = evaluate("games/bead-string/generator.js", "generateChains", chains);
	const maxLengths = { easy: 8, medium: 10, hard: 12 };
	for (const [level, maxLength] of Object.entries(maxLengths)) {
		let beads = 0;
		let strings = 0;
		for (const picture of PICTURES[level]) {
			const size = picture.rows.length;
			const colors = picture.rows.join("").split("").map((c) => c === "." ? null : c);
			if (colors.filter((color, index) => color && chains.chainNeighbors(size, index).every((n) => colors[n] !== color)).length > 1) {
				continue;
			}
			const puzzle = generateChains(size, colors, maxLength, 300);
			expect(chains.solveChains(size, puzzle.clues, puzzle.walls, 2, 100000).count, `${level} ${picture.id} must have one solution`).toBe(1);
			expect(puzzle.chains.flat().sort((a, b) => a - b), `${level} ${picture.id} must cover the picture`).toEqual(colors.flatMap((color, index) => color ? [index] : []));
			expect(puzzle.walls.every((cell) => !colors[cell]), `${level} ${picture.id} must only mark background cells`).toBe(true);
			expect(Math.max(...puzzle.chains.map((chain) => chain.length))).toBeLessThanOrEqual(maxLength);
			beads += puzzle.chains.flat().length;
			strings += puzzle.chains.length;
		}
		expect(beads / strings, `${level} strings must be long enough to be a challenge`).toBeGreaterThanOrEqual(4.5);
	}
});

test("island-hopper: every hard puzzle needs at least one isolation step", ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	const seeded = Object.assign(Object.create(Math), { random: evaluate("js/share.js", "seededRandom")(1) });
	const islands = evaluate("games/island-hopper/generator.js", "({ generateIslands, islandsHint, islandCrossings })", { Math: seeded });
	for (let game = 0; game < 30; game++) {
		const puzzle = islands.generateIslands(11, 20, true);
		const crossings = islands.islandCrossings(puzzle.islands, puzzle.edges);
		const values = puzzle.edges.map(() => 0);
		const reasons = [];
		for (let hint; (hint = islands.islandsHint(puzzle.islands, puzzle.clues, puzzle.edges, crossings, values));) {
			reasons.push(hint.reason);
			values[hint.edge]++;
		}
		expect(reasons, "hard was only longer than medium, not harder, until it asked for a cut").toContain("cut");
	}
});

test("lights-off: following only the hints switches every light off", async ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	const lights = {};
	const generateLights = evaluate("games/lights-off/generator.js", "generateLights", lights);
	for (const [size, presses] of [[4, 5], [5, 8], [6, 12]]) {
		for (let game = 0; game < 50; game++) {
			const state = generateLights(size, presses).lights;
			let hints = 0;
			while (state.some(Boolean)) {
				const { index, reason } = lights.lightsHint(size, state);
				if (reason === "chase") {
					expect(state[index - size], "a chase hint must switch off the light above it").toBe(true);
				}
				lights.lightsToggle(size, state, index);
				hints++;
				expect(hints, `${size}×${size} must be solved by hints`).toBeLessThan(size * size * (size + 1));
			}
		}
	}
});

test("lights-off: chasing the lights down solves every medium puzzle without the top-row trick", ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	const seeded = Object.assign(Object.create(Math), { random: evaluate("js/share.js", "seededRandom")(1) });
	const lights = { Math: seeded };
	const generateLights = evaluate("games/lights-off/generator.js", "generateLights", lights);
	for (let game = 0; game < 30; game++) {
		const state = generateLights(5, 8, true).lights;
		while (state.some(Boolean)) {
			const { index, reason } = lights.lightsHint(5, state);
			expect(reason, "kids don't know the top-row trick, so medium must not need it").toBe("chase");
			lights.lightsToggle(5, state, index);
		}
	}
});

test("kingdoms: following only the hints solves the puzzle without a wrong step", async ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	const kingdoms = evaluate("games/kingdoms/generator.js", "({ generateKingdoms, kingdomsHint })", { Math });
	for (const size of [8, 10, 12, 14]) {
		for (let game = 0; game < 10; game++) {
			const { regions, crowns } = kingdoms.generateKingdoms(size);
			const cells = new Array(size * size).fill(0);
			while (cells.filter((state) => state === 2).length < size) {
				const hint = kingdoms.kingdomsHint(size, regions, cells);
				expect(hint, `${size}×${size} must always find a next step`).not.toBeNull();
				const isCrown = crowns[Math.floor(hint.index / size)] === hint.index % size;
				expect(isCrown, `${hint.reason} must match the solution`).toBe(hint.crown);
				cells[hint.index] = hint.crown ? 2 : 1;
			}
		}
	}
});

test("kingdoms: easy and medium need no step over several units or try-out, hard needs one", ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	const seeded = Object.assign(Object.create(Math), { random: evaluate("js/share.js", "seededRandom")(1) });
	const kingdoms = evaluate("games/kingdoms/generator.js", "({ generateKingdoms, kingdomsHint })", { Math: seeded });
	for (const [size, advanced, games] of [[8, false, 15], [10, false, 15], [12, true, 10]]) {
		for (let game = 0; game < games; game++) {
			const { regions } = kingdoms.generateKingdoms(size, advanced);
			const cells = new Array(size * size).fill(0);
			let needed = false;
			while (cells.filter((state) => state === 2).length < size) {
				const hint = kingdoms.kingdomsHint(size, regions, cells);
				needed ||= hint.count > 1 || hint.reason === "tryOut";
				cells[hint.index] = hint.crown ? 2 : 1;
			}
			expect(needed, `easy took up to 38 hint steps and medium asked for the same reasoning as easy, so ${size}×${size} must fit its level`).toBe(advanced);
		}
	}
});

async function openKingdomsWithWrongCrown(page) {
	const kingdoms = evaluate("games/kingdoms/generator.js", "({ generateKingdoms })", { Math });
	const puzzle = kingdoms.generateKingdoms(8);
	const wrong = puzzle.crowns[0] === 0 ? 1 : 0;
	const cells = new Array(64).fill(0);
	cells[wrong] = 2;
	await open(page, "/games/kingdoms/index.html", "de", {
		"kopfnuss.kingdoms.settings": settings("easy"),
		"kopfnuss.kingdoms.game": savedGame("easy", { autoMarks: false }, { puzzle, colors: [], cells, auto: cells.map(() => false), history: [], hints: 0 }),
	});
	return page.locator("[data-zone=board] .cell").nth(wrong);
}

test("kingdoms: a hint clears a wrong crown first and the tip stays until the next move", async ({ page }) => {
	const wrongCell = await openKingdomsWithWrongCrown(page);
	await page.locator(".tools .tool", { hasText: "Tipp" }).click();

	await expect(wrongCell.locator(".crown"), "the wrong crown must be cleared first").toHaveCount(0);
	await expect(wrongCell, "the cleared cell must stay marked").toHaveClass(/hinted/);
	await expect(page.locator(".tip")).toContainText("falsch");
	const tipBox = await page.locator(".tip").boundingBox();
	const cellBox = await wrongCell.boundingBox();
	expect(tipBox.y >= cellBox.y + cellBox.height || tipBox.y + tipBox.height <= cellBox.y, "the tip must not cover the cell it explains").toBe(true);
	await page.waitForTimeout(3000);
	await expect(page.locator(".tip"), "the tip must stay so it can be read again").toBeVisible();

	await page.locator("[data-zone=board] .cell").nth(36).click();

	await expect(page.locator(".tip"), "the next move must close the tip").toBeHidden();
	await expect(page.locator(".hinted"), "the next move must clear the marks").toHaveCount(0);
});

test("kingdoms: a hint marks what its words name in their colors, until the tip closes", async ({ page }) => {
	const kingdoms = evaluate("games/kingdoms/generator.js", "({ generateKingdoms, kingdomsHint })", { Math });
	let puzzle;
	let cells;
	let hint;
	do {
		puzzle = kingdoms.generateKingdoms(8);
		cells = new Array(64).fill(0);
		puzzle.crowns.slice(2).forEach((col, row) => cells[(row + 2) * 8 + col] = 2);
		hint = kingdoms.kingdomsHint(8, puzzle.regions, cells);
	} while (hint.refs.length === 0);
	await open(page, "/games/kingdoms/index.html", "de", {
		"kopfnuss.kingdoms.settings": settings("easy"),
		"kopfnuss.kingdoms.game": savedGame("easy", { autoMarks: false }, { puzzle, colors: [], cells, auto: cells.map(() => false), history: [], hints: 0 }),
	});
	await page.locator(".tools .tool", { hasText: "Tipp" }).click();

	const refs = page.locator(".tip .hint-ref");
	await expect(refs).toHaveCount(hint.refs.length);
	for (const [i, group] of hint.refs.entries()) {
		const color = await refs.nth(i).evaluate((element) => element.style.getPropertyValue("--mark"));
		const marked = await page.locator("[data-zone=board] .cell").evaluateAll((elements, color) => elements
			.map((element, index) => element.classList.contains("hint-mark") && element.style.getPropertyValue("--mark") === color ? index : -1)
			.filter((index) => index >= 0), color);
		expect(marked, `${hint.reason}: the cells of words ${i + 1} must be marked in their color`).toEqual([...group].sort((a, b) => a - b));
	}

	await page.getByRole("button", { name: "Tipp schließen" }).click();
	await expect(page.locator(".hint-mark"), "closing the tip must clear the marks").toHaveCount(0);
});

for (const game of PLAYABLE) {
	test(`${game.id}: every marked part of a hint text has its marks on the board, and the other way round`, async ({ page, isMobile }) => {
		test.skip(isMobile, "the marks don't depend on the screen");
		await open(page, `/games/${game.id}/index.html`, "de", { [`kopfnuss.${game.id}.settings`]: settings("easy") });
		const hint = page.locator(".tools .tool", { hasText: "Tipp" });
		test.skip(await hint.count() === 0, "the game has no hint");
		await hint.click();
		await page.waitForTimeout(100);

		const { refs, marks } = await page.evaluate(() => ({
			refs: [...document.querySelectorAll(".tip .hint-ref")].map((element) => element.style.getPropertyValue("--mark")),
			marks: [...new Set([...document.querySelectorAll(".hint-mark")].map((element) => element.style.getPropertyValue("--mark")))],
		}));
		expect(new Set(marks), `${await page.locator(".tip").textContent()} must mark what its words name`).toEqual(new Set(refs));
	});
}

test("hints: the tip hangs from the top edge with a lightbulb and leaves the board free", async ({ page, isMobile }) => {
	await openKingdomsWithWrongCrown(page);
	await page.locator(".tools .tool", { hasText: "Tipp" }).click();
	const tip = page.locator(".tip");
	await expect(tip.locator(".tip-icon svg"), "the tip must show the hint lightbulb").toBeVisible();
	await expect.poll(async () => (await tip.boundingBox()).y, { message: "the tip must slide down to the top edge" }).toBeCloseTo(0, 0);

	const overlaps = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
	const box = await tip.boundingBox();
	expect(overlaps(box, await page.locator("[data-zone=board]").boundingBox()), "the tip must not cover the board").toBe(false);
	if (!isMobile) {
		const title = await page.locator(".game-bar h1").evaluate((h1) => {
			const range = document.createRange();
			range.selectNodeContents(h1);
			const rect = range.getBoundingClientRect();
			return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
		});
		expect(overlaps(box, title), "on a desktop the tip must leave the game name free").toBe(false);
		for (const button of await page.locator(".game-bar .icon-button").all()) {
			expect(overlaps(box, await button.boundingBox()), "on a desktop the tip must leave the bar buttons free").toBe(false);
		}
	}
});

test("hints: the tip closes with its × button", async ({ page }) => {
	await openKingdomsWithWrongCrown(page);
	await page.locator(".tools .tool", { hasText: "Tipp" }).click();
	await expect(page.locator(".tip")).toBeVisible();

	await page.getByRole("button", { name: "Tipp schließen" }).click();

	await expect(page.locator(".tip")).toBeHidden();
	await expect(page.locator(".hinted"), "closing the tip keeps the marks until the next move").not.toHaveCount(0);
});

for (const [level, size] of [["easy", 5], ["medium", 7], ["hard", 9]]) {
	test(`lueckenlos ${level}: draws a ${size}×${size} board with numbers 1 to ${size}`, async ({ page }) => {
		await open(page, "/games/lueckenlos/index.html", "de", { "kopfnuss.lueckenlos.settings": settings(level) });
		await expect(page.locator("[data-zone=board] .cell")).toHaveCount(size * size);
		await expect(page.locator(".pad button:not(.erase)")).toHaveCount(size);
	});
}

test("lueckenlos hard: gives as few numbers as medium, so the bigger board also needs harder reasoning", async ({ page }) => {
	await open(page, "/games/lueckenlos/index.html#h0abc", "de", { "kopfnuss.lueckenlos.settings": settings("hard") });

	await expect(page.locator("[data-zone=board] .cell")).toHaveCount(81);
	expect(await page.locator("[data-zone=board] .cell.given").count(), "with 13 or more givens only one hard puzzle in seven needed trying something out, fewer than on medium").toBeLessThan(13);
});

test.describe("390 × 640 phone", () => {
	test.skip(({ isMobile }) => !isMobile, "phone layout");
	test.use({ viewport: { width: 390, height: 640 } });

	for (const game of PLAYABLE) {
		for (const level of levelsOf(game)) {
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

test("picture games show every picture once before repeating one, across all three games", async ({ page }) => {
	const readSeen = () => page.evaluate(() => JSON.parse(localStorage.getItem("kopfnuss.pictures.seen")));
	const last = PICTURES.medium.find((picture) => picture.id !== "ghost").id;
	const seen = PICTURES.medium.map((picture) => picture.id).filter((id) => id !== last);
	await open(page, "/games/secret-picture/index.html", "de", { "kopfnuss.secret-picture.settings": settings("easy"), "kopfnuss.pictures.seen": seen });
	await expect.poll(readSeen).toEqual([...seen, last]);

	await page.evaluate(() => localStorage.setItem("kopfnuss.all-around.settings", JSON.stringify({ difficulty: "medium", seenRules: true })));
	await page.goto("/games/all-around/index.html");
	await expect.poll(async () => (await readSeen()).length).toBe(2);
	const [kept, next] = await readSeen();
	expect(kept).toBe(last);
	expect(next, "after the last unseen picture, the next game starts over without repeating it").not.toBe(last);
});

test("all-around: 0s and full numbers alone settle at most half of a puzzle, and most pictures stay", ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	const { allAroundNeighborhoods, generateAllAround } = evaluate("games/all-around/generator.js", "({ allAroundNeighborhoods, generateAllAround })", { Math });
	const keep = { easy: 0.6, medium: 0.45, hard: 0 };
	for (const [level, pictures] of Object.entries(PICTURES)) {
		let kept = 0;
		for (const picture of pictures) {
			const size = picture.rows.length;
			const clues = generateAllAround(size, picture.rows.join("").split("").map((c) => c !== "."), keep[level]);
			if (!clues) {
				continue;
			}
			kept++;
			const neighborhoods = allAroundNeighborhoods(size);
			const settled = new Set(clues.flatMap((clue, index) => clue === 0 || clue === neighborhoods[index].length ? neighborhoods[index] : []));
			expect(settled.size, `${level} ${picture.id}: a puzzle of 9s and 0s is just colouring in`).toBeLessThanOrEqual(clues.length / 2);
		}
		expect(kept, `${level}: Rundherum needs enough pictures`).toBeGreaterThan(pictures.length / 2);
	}
});

test("sudoku: new players see numbers, not animals", async ({ page }) => {
	await open(page, "/games/sudoku/index.html", "de", { "kopfnuss.sudoku.settings": settings("easy") });
	const given = page.locator("[data-zone=board] .given").first();
	await expect(given, "numbers are the default, animals stay an option").toHaveText(/^[1-9]$/);
});

test("fire-and-ice: the easy level keeps many cells, the others stay as sparse as before", ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	const { generateHalves } = evaluate("games/fire-and-ice/generator.js", "({ generateHalves })", { Math });
	for (let game = 0; game < 10; game++) {
		const easy = generateHalves(6, false, 0.4).givens.filter(Boolean).length;
		const medium = generateHalves(6, false).givens.filter(Boolean).length;
		expect(easy, "the old easy level was too hard, so the new one starts with 40% of the cells filled").toBeGreaterThanOrEqual(14);
		expect(medium, "medium is the old easy level, with as few givens as the puzzle allows").toBeLessThan(easy);
	}
});
