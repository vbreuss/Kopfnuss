const { test, expect } = require("@playwright/test");
const { GAMES, PLAYABLE } = require("./site");

const LEVELS = { easy: { de: "Leicht", en: "Easy" }, medium: { de: "Mittel", en: "Medium" }, hard: { de: "Schwer", en: "Hard" } };
const OTHER = { de: "en", en: "de" };
const NEW_GAME = { de: "Neues Spiel", en: "New game" };
const SETTINGS = { de: "Einstellungen", en: "Settings" };

function watchErrors(page) {
	const errors = [];
	page.on("pageerror", (error) => errors.push(error.message));
	page.on("console", (message) => {
		if (message.type() === "error") {
			errors.push(message.text());
		}
	});
	return errors;
}

async function open(page, url, language, storage = {}) {
	await page.addInitScript(({ language, storage }) => {
		if (!sessionStorage.getItem("prepared")) {
			localStorage.clear();
			localStorage.setItem("kopfnuss.language", language);
			for (const [key, value] of Object.entries(storage)) {
				localStorage.setItem(key, JSON.stringify(value));
			}
			sessionStorage.setItem("prepared", "1");
		}
	}, { language, storage });
	await page.goto(url);
}

async function expectNoHorizontalScroll(page) {
	const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
	expect(overflow, "the page must not scroll sideways").toBeLessThanOrEqual(0);
}

for (const language of ["de", "en"]) {
	test(`start page lists every game (${language})`, async ({ page }) => {
		const errors = watchErrors(page);
		await open(page, "/index.html", language);
		await expect(page.locator(".game-tile")).toHaveCount(GAMES.length);
		for (const game of PLAYABLE) {
			await expect(page.locator(`a.game-tile[href="games/${game.id}/index.html"]`)).toContainText(game.name[language]);
		}
		await expectNoHorizontalScroll(page);
		expect(errors).toEqual([]);
	});
}

for (const game of PLAYABLE) {
	for (const level of Object.keys(LEVELS)) {
		for (const language of ["de", "en"]) {
			test(`${game.id} ${level} (${language})`, async ({ page }) => {
				const errors = watchErrors(page);
				await open(page, `/games/${game.id}/index.html`, language, {
					[`kopfnuss.${game.id}.settings`]: { difficulty: level, seenRules: true },
				});
				const board = page.locator("[data-zone=board]");

				await expect(page.locator(".game-bar h1")).toHaveText(game.name[language]);
				await expect(page.getByRole("button", { name: LEVELS[level][language], exact: true })).toHaveAttribute("aria-pressed", "true");
				await expect(board).toBeVisible();
				expect(await board.evaluate((element) => element.childElementCount), "the board must be drawn").toBeGreaterThan(0);
				await expectNoHorizontalScroll(page);

				await page.getByRole("button", { name: NEW_GAME[language], exact: true }).click();
				await expect(board).toBeVisible();

				await page.getByRole("button", { name: SETTINGS[language], exact: true }).click();
				await page.getByRole("dialog").getByRole("button", { name: OTHER[language].toUpperCase(), exact: true }).click();
				await expect(page.locator(".game-bar h1")).toHaveText(game.name[OTHER[language]]);
				await expect(board).toBeVisible();

				expect(errors).toEqual([]);
			});
		}
	}
}
