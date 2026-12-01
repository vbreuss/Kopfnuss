const fs = require("fs");
const path = require("path");
const { test, expect } = require("@playwright/test");
const { SITE, GAMES, PLAYABLE, levelsOf, open } = require("./site");

const LEVELS = { easy: { de: "Leicht", en: "Easy" }, medium: { de: "Mittel", en: "Medium" }, hard: { de: "Schwer", en: "Hard" }, expert: { de: "Profi", en: "Expert" } };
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

async function expectNoHorizontalScroll(page) {
	const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
	expect(overflow, "the page must not scroll sideways").toBeLessThanOrEqual(0);
}

test("every game hands the start page a picture of its solved board", ({ isMobile }) => {
	test.skip(isMobile, "checks the source once");
	for (const game of PLAYABLE) {
		const source = fs.readFileSync(path.join(SITE, "games", game.id, "game.js"), "utf8");
		expect(source, `${game.id} must pass picture to frame.finish, the reward after the daily puzzle`).toMatch(/picture: pictureSvg\(\)/);
	}
});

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

for (const language of ["de", "en"]) {
	test(`legal notice opens from the start page (${language})`, async ({ page }) => {
		const errors = watchErrors(page);
		await open(page, "/index.html", language);
		await page.locator(".site-footer a").click();
		await expect(page).toHaveURL(/impressum\.html$/);
		await expect(page.locator(`.legal article[lang=${language}]`)).toContainText("6800 Feldkirch");
		await expect(page.locator(`.legal article[lang=${OTHER[language]}]`)).toBeHidden();

		await page.locator(".site-header").getByRole("button", { name: SETTINGS[language], exact: true }).click();
		await page.getByRole("dialog").getByRole("button", { name: OTHER[language].toUpperCase(), exact: true }).click();
		await expect(page.locator(`.legal article[lang=${OTHER[language]}]`)).toBeVisible();
		await expect(page.locator(`.legal article[lang=${language}]`)).toBeHidden();
		await expectNoHorizontalScroll(page);
		expect(errors).toEqual([]);
	});
}

for (const game of PLAYABLE) {
	for (const level of levelsOf(game)) {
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
