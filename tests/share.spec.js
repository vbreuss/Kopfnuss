const { test, expect } = require("@playwright/test");
const { PLAYABLE, levelsOf, evaluate, open } = require("./site");

const share = evaluate("js/share.js", "({ encodeShare, decodeShare, SHARE_SEEDS })");
const PICTURES = evaluate("games/secret-picture/pictures.js", "PICTURES");
const NONOGRAMS = evaluate("games/secret-picture/nonograms.js", "NONOGRAMS", { PICTURES });
const ALL_PICTURES = [...Object.values(PICTURES), ...Object.values(NONOGRAMS)].flat().map((picture) => picture.id);

function settings(level) {
	return { difficulty: level, seenRules: true };
}

async function shareLink(page) {
	await page.locator(".game-bar").getByRole("button", { name: "Teilen", exact: true }).click();
	const link = await page.locator(".share-link").inputValue();
	await page.getByRole("dialog").getByRole("button", { name: "Fertig", exact: true }).click();
	return link;
}

/** Opens a link like a friend would: on a device that has played every picture already and has no game running. */
async function openAsFriend(page, link, language = "de") {
	await page.evaluate(({ language, seen }) => {
		localStorage.clear();
		localStorage.setItem("kopfnuss.language", JSON.stringify(language));
		localStorage.setItem("kopfnuss.pictures.seen", JSON.stringify(seen));
	}, { language, seen: ALL_PICTURES });
	await page.goto("about:blank");
	await page.goto(link);
}

const boardOf = (page) => page.locator("[data-zone=board]").evaluate((board) => board.innerHTML);

test("share links survive a round trip, and a changed time is dropped", ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	for (const [key, time] of [[null, null], ["owl", null], ["hot-air-balloon.k.3", 252], ["LÖWE", 3599], [null, 0]]) {
		const seed = Math.floor(Math.random() * share.SHARE_SEEDS);
		const code = share.encodeShare({ level: "hard", settings: "01", seed, key, time });
		expect(share.decodeShare(code, 2)).toEqual({ level: "hard", settings: "01", seed, key, time });
		expect(code, "the code must be easy to type on any keyboard").toMatch(/^[a-zA-Z0-9]+$/);
		if (key) {
			expect(code, "the link must not give the solution away").not.toContain(key.toLowerCase());
		}
	}
	const code = share.encodeShare({ level: "easy", settings: "", seed: 12345, time: 75 });
	const changed = code.slice(0, -1) + (code.endsWith("a") ? "b" : "a");
	expect(share.decodeShare(changed, 0).time).toBeNull();
	expect(share.decodeShare("nonsense", 0)).toBeNull();
});

for (const game of PLAYABLE) {
	for (const level of levelsOf(game)) {
		test(`${game.id} ${level}: a share link gives a friend exactly the same game`, async ({ page, isMobile }) => {
			test.skip(isMobile, "the same on every viewport");
			await open(page, `/games/${game.id}/index.html`, "de", { [`kopfnuss.${game.id}.settings`]: settings(level) });
			await expect.poll(() => page.locator("[data-zone=board]").evaluate((board) => board.childElementCount)).toBeGreaterThan(0);
			const board = await boardOf(page);
			const link = await shareLink(page);

			await openAsFriend(page, link);
			await expect.poll(() => page.locator("[data-zone=board]").evaluate((board) => board.childElementCount)).toBeGreaterThan(0);
			expect(await boardOf(page)).toBe(board);
			expect(page.url(), "the address bar shows the game's link, so sharing the page shares the game").toBe(link);
		});
	}
}

test("codeword: a friend gets the word in the sender's language and sees the time to beat", async ({ page }) => {
	const seed = 4242;
	const code = share.encodeShare({ level: "easy", settings: "00", seed, key: "BAUM", time: 75 });
	await open(page, "/games/codeword/index.html#" + code, "en", { "kopfnuss.codeword.settings": settings("hard") });
	await expect(page.locator("html")).toHaveAttribute("lang", "de");
	await expect(page.locator(".toast")).toContainText("1:15");
	await page.keyboard.type("BAUM");
	await page.keyboard.press("Enter");
	const duel = page.locator(".end-card .duel");
	await expect(duel).toContainText("1:15");
	await expect(duel.locator(".verdict")).toContainText("schneller!");

	await page.locator(".end-card").getByRole("button", { name: "Zeit zurückschicken" }).click();
	await expect(page.getByRole("dialog").getByRole("checkbox"), "sending the time back includes the time").toBeChecked();
	const decoded = share.decodeShare((await page.locator(".share-link").inputValue()).split("#")[1], 2);
	expect(decoded.key).toBe("BAUM");
	expect(decoded.time).not.toBeNull();
	await expect(page.locator(".share .qr svg")).toBeVisible();
	await page.getByRole("dialog").getByRole("checkbox").uncheck();
	expect(share.decodeShare((await page.locator(".share-link").inputValue()).split("#")[1], 2).time).toBeNull();
});

test("codeword: a won game without a time to beat offers to challenge others", async ({ page }) => {
	const code = share.encodeShare({ level: "easy", settings: "00", seed: 7, key: "BAUM" });
	await open(page, "/games/codeword/index.html#" + code, "de", { "kopfnuss.codeword.settings": settings("easy") });
	await page.keyboard.type("BAUM");
	await page.keyboard.press("Enter");
	await expect(page.locator(".end-card .duel")).toHaveCount(0);
	await page.locator(".end-card").getByRole("button", { name: "Andere herausfordern" }).click();
	await expect(page.getByRole("dialog").getByRole("checkbox")).toBeChecked();
	expect(share.decodeShare((await page.locator(".share-link").inputValue()).split("#")[1], 2).time).not.toBeNull();
});

test("a share link asks first when a game is running", async ({ page }) => {
	await open(page, "/games/sudoku/index.html", "de", { "kopfnuss.sudoku.settings": settings("easy") });
	const link = await shareLink(page);
	await page.locator("[data-zone=board] .cell:not(.given)").first().click();
	await page.locator("[data-zone=input] button").first().click();
	const board = await page.locator("[data-zone=board]").textContent();

	await page.reload();
	await expect(page.locator(".game-bar.confirm"), "reloading the game's own link resumes it without asking").toHaveCount(0);
	expect(await page.locator("[data-zone=board]").textContent()).toBe(board);

	await page.evaluate(() => localStorage.setItem("kopfnuss.sudoku.settings", JSON.stringify({ difficulty: "hard", seenRules: true })));
	await page.goto("about:blank");
	await page.goto(link.replace(/#e/, "#h"));
	await expect(page.locator(".game-bar.confirm")).toBeVisible();
	expect(await page.locator("[data-zone=board]").textContent(), "the running game stays until the player decides").toBe(board);
	await page.locator(".game-bar").getByRole("button", { name: "Neues Spiel", exact: true }).click();
	await expect(page.getByRole("button", { name: "Schwer", exact: true })).toHaveAttribute("aria-pressed", "true");
});
