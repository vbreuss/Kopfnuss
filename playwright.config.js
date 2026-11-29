const { defineConfig } = require("@playwright/test");

const PORT = 4173;

module.exports = defineConfig({
	testDir: "tests",
	fullyParallel: true,
	forbidOnly: Boolean(process.env.CI),
	reporter: process.env.CI ? [["github"], ["list"]] : "list",
	use: {
		baseURL: "http://127.0.0.1:" + PORT,
		serviceWorkers: "block",
	},
	projects: [
		{ name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
		{ name: "phone", use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
	],
	webServer: {
		command: "node tests/server.js " + PORT,
		url: "http://127.0.0.1:" + PORT,
		reuseExistingServer: !process.env.CI,
	},
});
