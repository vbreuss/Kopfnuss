const fs = require("fs");
const path = require("path");
const vm = require("vm");

const SITE = path.join(__dirname, "..", "site");

function evaluate(file, name, context = {}) {
	return vm.runInNewContext(fs.readFileSync(path.join(SITE, file), "utf8") + "\n" + name, context);
}

const GAMES = evaluate("js/games.js", "GAMES");
const PLAYABLE = GAMES.filter((game) => game.status !== "soon");

module.exports = { SITE, GAMES, PLAYABLE, evaluate };
