const fs = require("fs");
const path = require("path");
const { test, expect } = require("@playwright/test");
const { SITE, evaluate } = require("./site");

const NOT_CACHED = ["sw.js", "og-image.png"];

function filesIn(directory) {
	return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
		const full = path.join(directory, entry.name);
		return entry.isDirectory() ? filesIn(full) : [path.relative(SITE, full).split(path.sep).join("/")];
	});
}

test("service worker caches exactly the files of the site", ({}, testInfo) => {
	test.skip(testInfo.project.name !== "desktop", "checks files only, once is enough");
	const cached = evaluate("sw.js", "FILES", { self: { addEventListener() {} } }).filter((file) => file !== "./");
	const files = filesIn(SITE).filter((file) => !NOT_CACHED.includes(file));
	expect(cached.filter((file) => !files.includes(file)), "FILES in sw.js lists files that don't exist").toEqual([]);
	expect(files.filter((file) => !cached.includes(file)), "files missing from FILES in sw.js").toEqual([]);
});
