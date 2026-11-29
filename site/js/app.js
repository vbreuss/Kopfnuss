(function () {
	const STORAGE_KEY = "kopfnuss.language";
	const LANGUAGES = ["de", "en"];
	const STRINGS = {
		de: {
			tagline: "Rätsel ohne Werbung",
			back: "Alle Spiele",
			comingSoon: "Dieses Spiel kommt bald!",
			language: "Sprache",
		},
		en: {
			tagline: "Puzzles without ads",
			back: "All games",
			comingSoon: "This game is coming soon!",
			language: "Language",
		},
	};

	const root = document.body.dataset.root || "";
	const gameId = document.body.dataset.game;
	let language = loadLanguage();

	function loadLanguage() {
		try {
			const stored = localStorage.getItem(STORAGE_KEY);
			if (LANGUAGES.includes(stored)) {
				return stored;
			}
		} catch {
		}
		return navigator.language.toLowerCase().startsWith("de") ? "de" : "en";
	}

	function setLanguage(value) {
		language = value;
		try {
			localStorage.setItem(STORAGE_KEY, value);
		} catch {
		}
		render();
	}

	function t(key) {
		return STRINGS[language][key];
	}

	function renderHeader() {
		const header = document.querySelector(".site-header");
		header.innerHTML = "";

		const home = document.createElement("a");
		home.className = "site-title";
		home.href = root + "index.html";
		home.textContent = "Kopfnuss";
		header.append(home);

		const toggle = document.createElement("div");
		toggle.className = "language-toggle";
		toggle.setAttribute("role", "group");
		toggle.setAttribute("aria-label", t("language"));
		for (const code of LANGUAGES) {
			const button = document.createElement("button");
			button.type = "button";
			button.textContent = code.toUpperCase();
			button.setAttribute("aria-pressed", String(code === language));
			button.addEventListener("click", () => setLanguage(code));
			toggle.append(button);
		}
		header.append(toggle);
	}

	function renderGameList() {
		const list = document.getElementById("game-list");
		if (!list) {
			return;
		}
		list.innerHTML = "";
		for (const game of GAMES) {
			const item = document.createElement("li");
			const link = document.createElement("a");
			link.className = "game-tile";
			link.href = "games/" + game.id + "/index.html";

			const icon = document.createElement("span");
			icon.className = "game-icon";
			icon.setAttribute("aria-hidden", "true");
			icon.textContent = game.icon;

			const name = document.createElement("span");
			name.className = "game-name";
			name.textContent = game.name[language];

			const description = document.createElement("span");
			description.className = "game-description";
			description.textContent = game.description[language];

			link.append(icon, name, description);
			item.append(link);
			list.append(item);
		}
	}

	function render() {
		document.documentElement.lang = language;
		renderHeader();
		renderGameList();
		for (const element of document.querySelectorAll("[data-i18n]")) {
			element.textContent = t(element.dataset.i18n);
		}
		const game = GAMES.find((g) => g.id === gameId);
		if (game) {
			document.title = game.name[language] + " · Kopfnuss";
			for (const element of document.querySelectorAll("[data-game-name]")) {
				element.textContent = game.name[language];
			}
		}
		document.dispatchEvent(new CustomEvent("kopfnuss:language", { detail: language }));
	}

	window.Kopfnuss = {
		t,
		get language() {
			return language;
		},
	};

	render();

	if ("serviceWorker" in navigator) {
		navigator.serviceWorker.register(root + "sw.js").catch(() => {
		});
	}
})();
