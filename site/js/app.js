(function () {
	const LANGUAGES = ["de", "en"];
	const THEMES = ["light", "dark", "auto"];
	const LEVELS = ["easy", "medium", "hard"];
	const CATEGORIES = ["words", "numbers", "logic"];
	const TOOLS = {
		undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
		notes: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
		reset: '<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3 3.5V9h5.5"/>',
		hint: '<path d="M9 18h6M10 21.5h4"/><path d="M12 2.5a6.5 6.5 0 0 0-3.8 11.8c.5.4.8 1 .8 1.7v.5h6V16c0-.7.3-1.3.8-1.7A6.5 6.5 0 0 0 12 2.5z"/>',
	};
	const ICONS = {
		back: '<path d="M15 5l-7 7 7 7"/>',
		forward: '<path d="M9 5l7 7-7 7"/>',
		rules: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6"/><path d="M12 17.3v.2"/>',
		settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
		newGame: '<path d="M20.5 12a8.5 8.5 0 1 1-2.5-6"/><path d="M21 3.5V9h-5.5"/>',
	};
	const STRINGS = {
		de: {
			pageTitle: "Kopfnuss · Rätsel für Kinder",
			greeting: "Hallo! Was knacken wir heute?",
			moreRules: "Mehr Regeln und Bedienung",
			scrollBack: "Zurückblättern",
			scrollForward: "Weiterblättern",
			continue: "Weiterspielen",
			go: "Weiter",
			streak: "{0} Tage in Folge",
			streakOne: "1 Tag in Folge",
			words: "Wörter",
			numbers: "Zahlen",
			logic: "Logik",
			new: "Neu",
			running: "Läuft",
			solvedToday: "Heute gelöst",
			soon: "Bald",
			last: "Zuletzt: {0}",
			footer: "Ohne Werbung, ohne Anmeldung. Dein Spielstand bleibt auf deinem Gerät.",
			allGames: "Alle Spiele",
			language: "Sprache",
			theme: "Darstellung",
			light: "Hell",
			dark: "Dunkel",
			auto: "Auto",
			level: "Schwierigkeit",
			easy: "Leicht",
			medium: "Mittel",
			hard: "Schwer",
			rules: "Spielregeln",
			settings: "Einstellungen",
			newGame: "Neues Spiel",
			howTo: "So spielst du {0}",
			goal: "Ziel",
			steps: "So geht's",
			controls: "Bedienung",
			options: "Optionen",
			start: "Los geht's",
			done: "Fertig",
			general: "Allgemein",
			nextGame: "Gilt ab dem nächsten Spiel.",
			confirm: "Laufendes Spiel aufgeben?",
			keepPlaying: "Weiterspielen",
			won: "Geschafft! 🎉",
			lost: "Knapp daneben",
			solution: "Die Lösung war",
			newBest: "Neue Bestzeit",
			time: "Zeit",
			days: "Tage in Folge",
			undo: "Zurück",
			notes: "Notizen",
			reset: "Von vorne",
			hint: "Tipp",
		},
		en: {
			pageTitle: "Kopfnuss · Puzzles for kids",
			greeting: "Hi! Ready for a brain teaser?",
			moreRules: "More rules and controls",
			scrollBack: "Scroll back",
			scrollForward: "Scroll forward",
			continue: "Keep playing",
			go: "Go",
			streak: "{0} days in a row",
			streakOne: "1 day in a row",
			words: "Words",
			numbers: "Numbers",
			logic: "Logic",
			new: "New",
			running: "In progress",
			solvedToday: "Solved today",
			soon: "Soon",
			last: "Last: {0}",
			footer: "No ads, no sign-up. Your progress stays on your device.",
			allGames: "All games",
			language: "Language",
			theme: "Appearance",
			light: "Light",
			dark: "Dark",
			auto: "Auto",
			level: "Difficulty",
			easy: "Easy",
			medium: "Medium",
			hard: "Hard",
			rules: "Rules",
			settings: "Settings",
			newGame: "New game",
			howTo: "How to play {0}",
			goal: "Goal",
			steps: "How it works",
			controls: "Controls",
			options: "Options",
			start: "Let's go",
			done: "Done",
			general: "General",
			nextGame: "Applies from the next game on.",
			confirm: "Give up the current game?",
			keepPlaying: "Keep playing",
			won: "You did it! 🎉",
			lost: "So close",
			solution: "The solution was",
			newBest: "New best time",
			time: "Time",
			days: "Days in a row",
			undo: "Undo",
			notes: "Notes",
			reset: "Start over",
			hint: "Hint",
		},
	};

	const root = document.body.dataset.root || "";
	const gameInfo = GAMES.find((game) => game.id === document.body.dataset.game);
	const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
	let language = readText("kopfnuss.language", LANGUAGES, navigator.language.toLowerCase().startsWith("de") ? "de" : "en");
	let theme = readText("kopfnuss.theme", THEMES, "light");
	let frame = null;

	function readText(key, allowed, fallback) {
		try {
			const value = localStorage.getItem(key);
			if (allowed.includes(value)) {
				return value;
			}
		} catch {
		}
		return fallback;
	}

	function read(key) {
		try {
			return JSON.parse(localStorage.getItem(key));
		} catch {
			return null;
		}
	}

	function write(key, value) {
		try {
			if (value === null) {
				localStorage.removeItem(key);
			} else {
				localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
			}
		} catch {
		}
	}

	function t(key, ...values) {
		return values.reduce((result, value, i) => result.replace("{" + i + "}", value), STRINGS[language][key]);
	}

	function local(value) {
		return value[language];
	}

	function el(tag, className, text) {
		const element = document.createElement(tag);
		if (className) {
			element.className = className;
		}
		if (text !== undefined) {
			element.textContent = text;
		}
		return element;
	}

	function button(className, text, onClick) {
		const element = el("button", className, text);
		element.type = "button";
		element.addEventListener("click", onClick);
		return element;
	}

	function list(items) {
		const element = el("ul");
		for (const item of items) {
			element.append(el("li", "", item));
		}
		return element;
	}

	function segmented(options, selected, onSelect, label) {
		const group = el("div", "segmented");
		group.setAttribute("role", "group");
		group.setAttribute("aria-label", label);
		for (const [value, text] of options) {
			const item = button("", text, () => onSelect(value));
			item.setAttribute("aria-pressed", String(value === selected));
			group.append(item);
		}
		return group;
	}

	function strokeIcon(paths) {
		const icon = el("span", "stroke-icon");
		icon.setAttribute("aria-hidden", "true");
		icon.innerHTML = '<svg viewBox="0 0 24 24">' + paths + "</svg>";
		return icon;
	}

	function gamePreview(game) {
		const preview = el("span", "game-preview");
		preview.setAttribute("aria-hidden", "true");
		preview.innerHTML = '<svg viewBox="0 0 160 90">' + game.preview + "</svg>";
		return preview;
	}

	function gameIcon(game) {
		const icon = el("span", "game-icon");
		icon.setAttribute("aria-hidden", "true");
		icon.innerHTML = '<svg viewBox="0 0 40 40">' + game.icon + "</svg>";
		return icon;
	}

	function levelIcon(level, showAll) {
		const filled = LEVELS.indexOf(level) + 1;
		const icon = el("span", "level-icon");
		for (let i = 0; i < (showAll ? LEVELS.length : filled); i++) {
			icon.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 16 16"' + (i < filled ? ' class="on"' : "") + '><path d="M8 1.5C11.6 1.5 13.5 4.6 13.5 8.3C13.5 12 11.3 14.5 8 14.5C4.7 14.5 2.5 12 2.5 8.3C2.5 4.6 4.4 1.5 8 1.5Z"/><path class="seam" d="M8 3.5V12.5"/></svg>');
		}
		return icon;
	}

	function setGameColor(element, game) {
		element.style.setProperty("--game", "var(--" + game.color + ")");
	}

	function storageKey(id, part) {
		return "kopfnuss." + id + "." + part;
	}

	function dateString(offset) {
		const date = new Date();
		date.setDate(date.getDate() + offset);
		return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
	}

	function streak() {
		const stored = read("kopfnuss.streak");
		return stored && (stored.last === dateString(0) || stored.last === dateString(-1)) ? stored.days : 0;
	}

	function recordWin() {
		const stored = read("kopfnuss.streak");
		if (stored && stored.last === dateString(0)) {
			return stored.days;
		}
		const days = stored && stored.last === dateString(-1) ? stored.days + 1 : 1;
		write("kopfnuss.streak", { last: dateString(0), days });
		return days;
	}

	function formatTime(seconds) {
		const whole = Math.floor(seconds);
		return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
	}

	function setLanguage(value) {
		language = value;
		write("kopfnuss.language", value);
		render();
	}

	function setTheme(value) {
		theme = value;
		write("kopfnuss.theme", value);
		document.documentElement.dataset.theme = theme;
	}

	function renderHome() {
		const header = document.querySelector(".site-header");
		header.innerHTML = "";
		const logo = el("img", "site-logo");
		logo.src = "favicon.svg";
		logo.alt = "";
		const title = el("h1", "site-title");
		const link = el("a", "", "Kopf");
		link.href = "index.html";
		link.append(el("span", "nut", "nuss"));
		title.append(link);
		const side = el("div", "header-side");
		const days = streak();
		if (days > 0) {
			side.append(el("span", "streak", days === 1 ? t("streakOne") : t("streak", days)));
		}
		side.append(segmented(LANGUAGES.map((code) => [code, code.toUpperCase()]), language, setLanguage, t("language")));
		header.append(logo, title, el("p", "tagline", t("greeting")), side);

		const main = document.getElementById("home");
		main.innerHTML = "";

		const latest = GAMES
			.map((game) => ({ game, saved: read(storageKey(game.id, "game")) }))
			.filter((entry) => entry.saved && LEVELS.includes(entry.saved.level))
			.sort((a, b) => (b.saved.savedAt || 0) - (a.saved.savedAt || 0))[0];
		if (latest) {
			const link = el("a", "continue");
			link.href = "games/" + latest.game.id + "/index.html";
			const icon = gameIcon(latest.game);
			setGameColor(icon, latest.game);
			const label = el("span");
			label.append(el("small", "", t("continue")), el("strong", "", local(latest.game.name)), el("small", "", t(latest.saved.level)));
			link.append(icon, label, el("span", "go", t("go") + " ›"));
			main.append(link);
		}

		const groups = el("div", "groups");
		for (const category of CATEGORIES) {
			const games = GAMES.filter((game) => game.category === category)
				.sort((a, b) => (a.status === "soon") - (b.status === "soon") || lastPlayed(b) - lastPlayed(a));
			if (games.length === 0) {
				continue;
			}
			const section = el("section", "group");
			const items = el("ul", "game-list");
			for (const game of games) {
				const item = el("li");
				item.append(gameTile(game));
				items.append(item);
			}
			section.append(el("h2", "", t(category)), gameRow(items));
			groups.append(section);
		}
		main.append(groups);
		document.querySelector(".site-footer").textContent = t("footer");
	}

	function lastPlayed(game) {
		const stats = read(storageKey(game.id, "stats")) || {};
		const saved = read(storageKey(game.id, "game"));
		return Math.max(stats.lastPlayed || 0, (saved && saved.savedAt) || 0);
	}

	function gameRow(items) {
		const row = el("div", "game-row");
		const scroll = (direction) => items.scrollBy({ left: direction * items.clientWidth * 0.8, behavior: reducedMotion.matches ? "auto" : "smooth" });
		const prev = button("row-arrow prev", undefined, () => scroll(-1));
		const next = button("row-arrow next", undefined, () => scroll(1));
		prev.append(strokeIcon(ICONS.back));
		next.append(strokeIcon(ICONS.forward));
		prev.setAttribute("aria-label", t("scrollBack"));
		next.setAttribute("aria-label", t("scrollForward"));
		const update = () => {
			prev.hidden = items.scrollLeft <= 4;
			next.hidden = items.scrollLeft >= items.scrollWidth - items.clientWidth - 4;
		};
		items.addEventListener("scroll", update, { passive: true });
		new ResizeObserver(update).observe(items);
		row.append(items, prev, next);
		return row;
	}

	function gameTile(game) {
		const soon = game.status === "soon";
		const tile = el(soon ? "div" : "a", soon ? "game-tile soon" : "game-tile");
		if (!soon) {
			tile.href = "games/" + game.id + "/index.html";
		}
		setGameColor(tile, game);
		const settings = read(storageKey(game.id, "settings")) || {};
		const stats = read(storageKey(game.id, "stats")) || {};
		const running = read(storageKey(game.id, "game"));
		const preview = gamePreview(game);
		const head = el("span", "game-head");
		head.append(gameIcon(game), el("span", "game-name", local(game.name)));
		const played = stats.played || stats.lastPlayed || running;
		if (!soon && played && LEVELS.includes(settings.difficulty)) {
			const level = levelIcon(settings.difficulty, true);
			level.setAttribute("role", "img");
			level.setAttribute("aria-label", t("last", t(settings.difficulty)));
			level.title = t("last", t(settings.difficulty));
			head.append(level);
		}
		const body = el("span", "game-body");
		body.append(head, el("span", "game-description", local(game.description)));
		tile.append(preview, body);
		const badge = soon ? "soon"
			: stats.lastWon === dateString(0) ? "solvedToday"
				: running ? "running"
					: played ? null : "new";
		if (badge) {
			const label = el("span", "badge " + badge, badge === "solvedToday" ? "✓" : t(badge));
			if (badge === "solvedToday") {
				label.setAttribute("aria-label", t(badge));
				label.title = t(badge);
			}
			tile.append(label);
		}
		return tile;
	}

	function registerGame(definition) {
		const keys = {
			settings: storageKey(gameInfo.id, "settings"),
			game: storageKey(gameInfo.id, "game"),
			stats: storageKey(gameInfo.id, "stats"),
		};
		const options = definition.options || [];
		const tools = definition.tools || [];
		const settings = loadSettings();
		const main = document.querySelector("main");
		const play = main.querySelector(".play");
		const bar = el("header", "game-bar");
		const levelLine = el("div", "level-line");
		const progressElement = el("span");
		const timerElement = el("span");
		const toolsElement = el("div", "tools");
		const toast = el("p", "toast");
		const rulesDialog = el("dialog");
		const settingsDialog = el("dialog");
		const endDialog = el("dialog", "end-card");
		const levelHint = el("span", "level-hint");
		levelHint.setAttribute("aria-live", "polite");
		const toolButtons = {};
		let levelHintTimeout = null;
		let current = null;
		let runningSince = null;
		let toastTimeout = null;
		let confirming = false;
		let pendingLevel = null;

		setGameColor(document.body, gameInfo);
		document.body.prepend(bar);
		main.prepend(levelLine);
		main.insertBefore(toolsElement, main.querySelector("[data-zone=input]"));
		toolsElement.hidden = tools.length === 0;
		toast.setAttribute("role", "status");
		toast.hidden = true;
		play.append(toast);
		play.classList.toggle("with-side", Boolean(play.querySelector("[data-zone=side]")));
		document.body.append(rulesDialog, settingsDialog, endDialog);

		function loadSettings() {
			const result = { difficulty: "easy" };
			for (const option of options) {
				result[option.id] = option.default;
			}
			Object.assign(result, read(keys.settings));
			if (!LEVELS.includes(result.difficulty)) {
				result.difficulty = "easy";
			}
			return result;
		}

		function saveSettings() {
			write(keys.settings, settings);
		}

		function chosenOptions() {
			const result = {};
			for (const option of options) {
				result[option.id] = settings[option.id];
			}
			return result;
		}

		function elapsed() {
			return current.elapsed + (runningSince === null ? 0 : (performance.now() - runningSince) / 1000);
		}

		function pauseTimer() {
			if (runningSince !== null) {
				current.elapsed = elapsed();
				runningSince = null;
			}
		}

		function resumeTimer() {
			if (runningSince === null && !current.over && document.visibilityState === "visible") {
				runningSince = performance.now();
			}
		}

		function renderTimer() {
			timerElement.textContent = formatTime(elapsed());
		}

		function begin(saved) {
			current = saved
				? { level: saved.level, options: saved.options || chosenOptions(), elapsed: saved.elapsed || 0, started: true, over: false }
				: { level: settings.difficulty, options: chosenOptions(), elapsed: 0, started: false, over: false };
			for (const option of options.filter((option) => option.live)) {
				current.options[option.id] = settings[option.id];
			}
			runningSince = null;
			confirming = false;
			pendingLevel = null;
			if (endDialog.open) {
				endDialog.close();
			}
			for (const name in toolButtons) {
				toolButtons[name].disabled = false;
			}
			renderBar();
			renderLevelLine();
			if (definition.start(saved ? saved.state : null) === false) {
				write(keys.game, null);
				begin(null);
				return;
			}
			resumeTimer();
			renderTimer();
		}

		function requestNew(level) {
			if (current.started && !current.over) {
				confirming = true;
				pendingLevel = level || null;
				renderBar();
				return;
			}
			startNew(level);
		}

		function startNew(level) {
			if (level) {
				settings.difficulty = level;
				saveSettings();
			}
			write(keys.game, null);
			begin(null);
			if (level) {
				clearTimeout(levelHintTimeout);
				levelHint.textContent = t(level);
				levelHint.classList.add("show");
				levelHintTimeout = setTimeout(() => levelHint.classList.remove("show"), 2000);
			}
		}

		function chooseLevel(level) {
			if (level !== current.level) {
				requestNew(level);
			}
		}

		function renderBar() {
			bar.innerHTML = "";
			bar.classList.toggle("confirm", confirming);
			if (confirming) {
				bar.append(
					el("span", "", t("confirm")),
					button("button", t("newGame"), () => startNew(pendingLevel)),
					button("button secondary", t("keepPlaying"), () => {
						confirming = false;
						pendingLevel = null;
						renderBar();
					}));
				return;
			}
			const back = el("a", "back");
			back.href = root + "index.html";
			back.setAttribute("aria-label", t("allGames"));
			back.append(strokeIcon(ICONS.back));
			const rules = button("icon-button", undefined, openRules);
			const settingsButton = button("icon-button", undefined, openSettings);
			const newGame = button("icon-button", undefined, () => requestNew());
			rules.append(strokeIcon(ICONS.rules));
			settingsButton.append(strokeIcon(ICONS.settings));
			newGame.append(strokeIcon(ICONS.newGame));
			rules.setAttribute("aria-label", t("rules"));
			settingsButton.setAttribute("aria-label", t("settings"));
			newGame.setAttribute("aria-label", t("newGame"));
			bar.append(back, el("h1", "", local(gameInfo.name)), rules, settingsButton, newGame);
		}

		function renderLevelLine() {
			levelLine.innerHTML = "";
			const status = el("span", "status");
			status.append(progressElement, timerElement);
			const levels = levelIcon(current.level, true);
			levels.classList.add("level-switch");
			levels.setAttribute("role", "group");
			levels.setAttribute("aria-label", t("level"));
			[...levels.children].forEach((nut, i) => {
				const item = button("", undefined, () => chooseLevel(LEVELS[i]));
				nut.setAttribute("aria-hidden", "true");
				item.append(nut);
				item.setAttribute("aria-label", t(LEVELS[i]));
				item.setAttribute("aria-pressed", String(LEVELS[i] === current.level));
				item.title = t(LEVELS[i]);
				levels.append(item);
			});
			const levelGroup = el("span", "level-group");
			const label = el("span", "level-label");
			label.append(el("span", "level-name", t("level")), levelHint);
			levelGroup.append(label, levels);
			levelLine.append(levelGroup, status);
		}

		function renderTools() {
			toolsElement.innerHTML = "";
			for (const name of Object.keys(TOOLS)) {
				if (!tools.includes(name)) {
					continue;
				}
				const tool = button("tool", undefined, () => definition.onTool(name));
				tool.append(strokeIcon(TOOLS[name]), t(name));
				tool.disabled = toolButtons[name] ? toolButtons[name].disabled : false;
				if (toolButtons[name] && toolButtons[name].hasAttribute("aria-pressed")) {
					tool.setAttribute("aria-pressed", toolButtons[name].getAttribute("aria-pressed"));
				}
				toolButtons[name] = tool;
				toolsElement.append(tool);
			}
		}

		function openRules() {
			fillRules();
			pauseTimer();
			rulesDialog.showModal();
		}

		function fillRules() {
			const rules = local(definition.rules);
			rulesDialog.innerHTML = "";
			const levels = el("ul", "level-list");
			for (const level of LEVELS) {
				const item = el("li");
				item.append(levelIcon(level, false), t(level) + ": " + local(definition.levels[level]));
				levels.append(item);
			}
			const more = el("details");
			more.append(el("summary", "", t("moreRules")));
			if (rules.steps.length > 3) {
				more.append(list(rules.steps.slice(3)));
			}
			more.append(el("h3", "", t("controls")), list(rules.controls), el("h3", "", t("level")), levels);
			const optionHelp = options.filter((option) => option.help).map((option) => local(option.label) + ": " + local(option.help));
			if (optionHelp.length > 0) {
				more.append(el("h3", "", t("options")), list(optionHelp));
			}
			rulesDialog.append(
				el("h2", "", t("howTo", local(gameInfo.name))),
				gamePreview(gameInfo),
				el("h3", "", t("goal")), el("p", "", rules.goal),
				el("h3", "", t("steps")), list(rules.steps.slice(0, 3)),
				more);
			const start = button("button", t("start"), () => rulesDialog.close());
			start.autofocus = true;
			const actions = el("div", "dialog-actions");
			actions.append(start);
			rulesDialog.append(actions);
		}

		function openSettings() {
			fillSettings();
			settingsDialog.showModal();
		}

		function fillSettings() {
			settingsDialog.innerHTML = "";
			settingsDialog.append(el("h2", "", t("settings")));
			if (options.length > 0) {
				settingsDialog.append(el("h3", "", local(gameInfo.name)));
				for (const option of options) {
					const row = el("label", "setting");
					let input;
					if (option.type === "toggle") {
						input = el("input", "switch");
						input.type = "checkbox";
						input.checked = Boolean(settings[option.id]);
						input.addEventListener("change", () => {
							settings[option.id] = input.checked;
							saveSettings();
							if (option.live) {
								current.options[option.id] = input.checked;
							}
						});
					} else {
						input = el("select");
						for (const choice of option.choices()) {
							input.append(new Option(choice.label, choice.value));
						}
						input.value = settings[option.id];
						input.addEventListener("change", () => {
							settings[option.id] = input.value;
							saveSettings();
						});
					}
					row.append(el("span", "", local(option.label)), input);
					settingsDialog.append(row);
				}
				if (options.some((option) => !option.live)) {
					settingsDialog.append(el("p", "note", t("nextGame")));
				}
			}
			const languageRow = el("div", "setting general");
			languageRow.append(el("span", "", t("language")), segmented(LANGUAGES.map((code) => [code, code.toUpperCase()]), language, setLanguage, t("language")));
			const themeRow = el("div", "setting general");
			themeRow.append(el("span", "", t("theme")), segmented(THEMES.map((value) => [value, t(value)]), theme, (value) => {
				setTheme(value);
				fillSettings();
			}, t("theme")));
			const done = button("button", t("done"), () => settingsDialog.close());
			done.autofocus = true;
			const actions = el("div", "dialog-actions");
			actions.append(done);
			settingsDialog.append(el("h3", "", t("general")), languageRow, themeRow, actions);
		}

		function wave(cells, columns) {
			if (reducedMotion.matches || cells.length === 0) {
				return 0;
			}
			const steps = columns ? Math.ceil(cells.length / columns) + columns - 1 : cells.length;
			const step = Math.min(60, 600 / steps);
			cells.forEach((cell, i) => {
				const order = columns ? Math.floor(i / columns) + i % columns : i;
				cell.classList.remove("pop");
				void cell.offsetWidth;
				cell.style.animationDelay = order * step + "ms";
				cell.classList.add("pop");
				cell.addEventListener("animationend", () => {
					cell.classList.remove("pop");
					cell.style.animationDelay = "";
				}, { once: true });
			});
			return (steps - 1) * step + 450;
		}

		function confetti() {
			const canvas = el("canvas", "confetti");
			document.body.append(canvas);
			const width = canvas.width = innerWidth;
			const height = canvas.height = innerHeight;
			const context = canvas.getContext("2d");
			const style = getComputedStyle(document.body);
			const colors = ["--game", "--brand", "--sun", "--game"].map((name) => style.getPropertyValue(name).trim());
			const pieces = Array.from({ length: 150 }, () => ({
				x: width / 2 + (Math.random() - 0.5) * width * 0.4,
				y: height * 0.35,
				vx: (Math.random() - 0.5) * 12,
				vy: -(Math.random() * 10 + 4),
				size: Math.random() * 5 + 6,
				angle: Math.random() * 6,
				spin: (Math.random() - 0.5) * 0.3,
				color: colors[Math.floor(Math.random() * colors.length)],
			}));
			const startTime = performance.now();
			function step(now) {
				const time = now - startTime;
				context.clearRect(0, 0, width, height);
				context.globalAlpha = Math.max(0, Math.min(1, (1800 - time) / 500));
				for (const piece of pieces) {
					piece.vy += 0.3;
					piece.vx *= 0.99;
					piece.x += piece.vx;
					piece.y += piece.vy;
					piece.angle += piece.spin;
					context.save();
					context.translate(piece.x, piece.y);
					context.rotate(piece.angle);
					context.fillStyle = piece.color;
					context.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
					context.restore();
				}
				if (time < 1800) {
					requestAnimationFrame(step);
				} else {
					canvas.remove();
				}
			}
			requestAnimationFrame(step);
		}

		function showEnd(result, seconds, newBest, days) {
			endDialog.innerHTML = "";
			const subtitle = [local(gameInfo.name), t(current.level)];
			if (newBest) {
				subtitle.push(t("newBest"));
			}
			endDialog.append(el("h2", "", result.won ? t("won") : t("lost")), el("p", "note", subtitle.join(" · ")));
			if (result.solution) {
				endDialog.append(el("p", "note", t("solution")), el("p", "solution", result.solution));
			}
			const stats = el("div", "stats");
			for (const [label, value] of [[t("time"), formatTime(seconds)], ...(result.stats || []), [t("days"), days]]) {
				const item = el("div");
				item.append(el("strong", "", String(value)), label);
				stats.append(item);
			}
			const home = el("a", "button secondary", t("allGames"));
			home.href = root + "index.html";
			const again = button("button", t("newGame"), () => startNew());
			again.autofocus = true;
			const actions = el("div", "dialog-actions");
			actions.append(again, home);
			endDialog.append(stats, actions);
			endDialog.showModal();
		}

		const api = {
			get level() {
				return current.level;
			},
			get options() {
				return current.options;
			},
			save(state) {
				if (current.over) {
					return;
				}
				current.started = true;
				write(keys.game, { level: current.level, options: current.options, elapsed: elapsed(), savedAt: Date.now(), state });
				const stats = read(keys.stats) || {};
				stats.lastPlayed = Date.now();
				write(keys.stats, stats);
			},
			progress(text) {
				progressElement.textContent = text;
			},
			tool(name, enabled, pressed) {
				toolButtons[name].disabled = !enabled || current.over;
				if (pressed !== undefined) {
					toolButtons[name].setAttribute("aria-pressed", String(pressed));
				}
			},
			message(text) {
				clearTimeout(toastTimeout);
				toast.textContent = text;
				toast.hidden = false;
				toastTimeout = setTimeout(() => toast.hidden = true, 2000);
			},
			pulse(cells) {
				wave(cells);
			},
			finish(result) {
				if (current.over) {
					return;
				}
				pauseTimer();
				current.over = true;
				renderTimer();
				for (const name in toolButtons) {
					toolButtons[name].disabled = true;
				}
				write(keys.game, null);
				const seconds = Math.round(current.elapsed);
				const stats = read(keys.stats) || {};
				stats.played = (stats.played || 0) + 1;
				stats.lastPlayed = Date.now();
				let newBest = false;
				let days = streak();
				if (result.won) {
					stats.won = (stats.won || 0) + 1;
					stats.lastWon = dateString(0);
					stats.best = stats.best || {};
					const best = stats.best[current.level];
					newBest = best !== undefined && seconds < best;
					if (best === undefined || seconds < best) {
						stats.best[current.level] = seconds;
					}
					days = recordWin();
				}
				write(keys.stats, stats);
				const delay = result.won ? wave(result.cells || [], result.columns) : 0;
				if (result.won && !reducedMotion.matches) {
					setTimeout(confetti, Math.max(0, delay - 200));
				}
				setTimeout(() => showEnd(result, seconds, newBest, days), delay + 300);
			},
			restart() {
				startNew();
			},
		};

		for (const dialog of [rulesDialog, settingsDialog, endDialog]) {
			dialog.addEventListener("click", (event) => {
				const box = dialog.getBoundingClientRect();
				if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) {
					dialog.close();
				}
			});
		}

		rulesDialog.addEventListener("close", () => {
			resumeTimer();
			if (!settings.seenRules) {
				settings.seenRules = true;
				saveSettings();
			}
		});

		document.addEventListener("keydown", (event) => {
			if (event.key === "?" && !document.querySelector("dialog[open]") && !event.target.closest("input, select")) {
				event.preventDefault();
				openRules();
			}
		});

		document.addEventListener("visibilitychange", () => {
			if (document.visibilityState === "visible") {
				resumeTimer();
				return;
			}
			pauseTimer();
			const stored = read(keys.game);
			if (stored && current.started && !current.over) {
				stored.elapsed = current.elapsed;
				write(keys.game, stored);
			}
		});

		frame = {
			refresh() {
				renderBar();
				renderLevelLine();
				renderTools();
				if (rulesDialog.open) {
					fillRules();
				}
				if (settingsDialog.open) {
					fillSettings();
				}
				if (definition.onLanguage) {
					definition.onLanguage();
				}
			},
		};

		queueMicrotask(() => {
			renderTools();
			const saved = read(keys.game);
			begin(saved && LEVELS.includes(saved.level) ? saved : null);
			setInterval(renderTimer, 1000);
			if (!settings.seenRules) {
				openRules();
			}
		});

		return api;
	}

	function render() {
		document.documentElement.lang = language;
		if (!gameInfo) {
			document.title = t("pageTitle");
			renderHome();
			return;
		}
		document.title = local(gameInfo.name) + " · Kopfnuss";
		if (frame) {
			frame.refresh();
		}
	}

	window.Kopfnuss = {
		t,
		registerGame,
		get language() {
			return language;
		},
	};

	document.documentElement.dataset.theme = theme;
	render();

	addEventListener("pageshow", (event) => {
		if (event.persisted && !gameInfo) {
			renderHome();
		}
	});

	if ("serviceWorker" in navigator) {
		navigator.serviceWorker.register(root + "sw.js").catch(() => {
		});
	}
})();
