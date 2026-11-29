const fs = require("fs");
const path = require("path");
const vm = require("vm");

const SITE = path.join(__dirname, "..", "site");

function evaluate(file, name, context = {}) {
	return vm.runInNewContext(fs.readFileSync(path.join(SITE, file), "utf8") + "\n" + name, context);
}

const GAMES = evaluate("js/games.js", "GAMES");
const PLAYABLE = GAMES.filter((game) => game.status !== "soon");

function levelsOf(game) {
	const source = fs.readFileSync(path.join(SITE, "games", game.id, "game.js"), "utf8");
	return ["easy", "medium", "hard", "expert"].filter((level) => new RegExp(`^\\t+${level}: \\{ de:`, "m").test(source));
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

module.exports = { SITE, GAMES, PLAYABLE, levelsOf, evaluate, open };
