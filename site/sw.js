const CACHE = "kopfnuss-v31";
const FILES = [
	"./",
	"index.html",
	"impressum.html",
	"favicon.svg",
	"manifest.webmanifest",
	"icon-192.png",
	"icon-512.png",
	"apple-touch-icon.png",
	"css/style.css",
	"js/app.js",
	"js/games.js",
	"js/qr.js",
	"js/share.js",
	"games/codeword/index.html",
	"games/codeword/style.css",
	"games/codeword/game.js",
	"games/codeword/words.js",
	"games/codeword/dictionary/de-4.txt",
	"games/codeword/dictionary/de-5.txt",
	"games/codeword/dictionary/de-6.txt",
	"games/codeword/dictionary/en-4.txt",
	"games/codeword/dictionary/en-5.txt",
	"games/codeword/dictionary/en-6.txt",
	"games/zigzag/index.html",
	"games/zigzag/style.css",
	"games/zigzag/generator.js",
	"games/zigzag/game.js",
	"games/kingdoms/index.html",
	"games/kingdoms/style.css",
	"games/kingdoms/generator.js",
	"games/kingdoms/game.js",
	"games/letter-soup/index.html",
	"games/letter-soup/style.css",
	"games/letter-soup/game.js",
	"games/letter-soup/words.js",
	"games/secret-picture/index.html",
	"games/secret-picture/style.css",
	"games/secret-picture/pictures.js",
	"games/secret-picture/nonograms.js",
	"games/secret-picture/game.js",
	"games/sudoku/index.html",
	"games/sudoku/style.css",
	"games/sudoku/generator.js",
	"games/sudoku/game.js",
	"games/lueckenlos/index.html",
	"games/lueckenlos/style.css",
	"games/lueckenlos/generator.js",
	"games/lueckenlos/game.js",
	"games/all-around/index.html",
	"games/all-around/style.css",
	"games/all-around/generator.js",
	"games/all-around/game.js",
	"games/letter-wheel/index.html",
	"games/letter-wheel/style.css",
	"games/letter-wheel/puzzles.js",
	"games/letter-wheel/game.js",
	"games/pipes/index.html",
	"games/pipes/style.css",
	"games/pipes/generator.js",
	"games/pipes/game.js",
	"games/lights-off/index.html",
	"games/lights-off/style.css",
	"games/lights-off/generator.js",
	"games/lights-off/game.js",
	"games/island-hopper/index.html",
	"games/island-hopper/style.css",
	"games/island-hopper/generator.js",
	"games/island-hopper/game.js",
	"games/bead-string/index.html",
	"games/bead-string/style.css",
	"games/bead-string/generator.js",
	"games/bead-string/game.js",
	"games/word-grid/index.html",
	"games/word-grid/style.css",
	"games/word-grid/generator.js",
	"games/word-grid/game.js",
	"games/fruit-math/index.html",
	"games/fruit-math/style.css",
	"games/fruit-math/generator.js",
	"games/fruit-math/game.js",
	"games/fire-and-ice/index.html",
	"games/fire-and-ice/style.css",
	"games/fire-and-ice/generator.js",
	"games/fire-and-ice/game.js",
];

self.addEventListener("install", (event) => {
	event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
	self.skipWaiting();
});

self.addEventListener("activate", (event) => {
	event.waitUntil(caches.keys()
		.then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
		.then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
	if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) {
		return;
	}
	event.respondWith(fetch(event.request)
		.then((response) => {
			if (response.ok) {
				const copy = response.clone();
				caches.open(CACHE).then((cache) => cache.put(event.request, copy));
			}
			return response;
		})
		.catch(() => caches.match(event.request, { ignoreSearch: true })
			.then((cached) => cached || Promise.reject(new Error("offline")))));
});
