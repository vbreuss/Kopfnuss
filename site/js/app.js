(function () {
	const LANGUAGES = ["de", "en"];
	const THEMES = ["light", "dark", "auto"];
	const LEVELS = ["easy", "medium", "hard"];
	const CATEGORIES = ["words", "numbers", "logic"];
	const TOOLS = { undo: "↶", notes: "✎", reset: "⟲", hint: "!" };
	const STRINGS = {
		de: {
			greeting: "Hallo! Was knacken wir heute?",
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
			greeting: "Hi! Ready for a brain teaser?",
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
		const title = el("a", "site-title");
		title.href = "index.html";
		const logo = el("img");
		logo.src = "favicon.svg";
		logo.alt = "";
		const name = el("h1", "", "Kopf");
		name.append(el("span", "nut", "nuss"));
		const text = el("span");
		text.append(name, el("span", "tagline", t("greeting")));
		title.append(logo, text);
		const side = el("div", "header-side");
		const days = streak();
		if (days > 0) {
			side.append(el("span", "streak", days === 1 ? t("streakOne") : t("streak", days)));
		}
		side.append(segmented(LANGUAGES.map((code) => [code, code.toUpperCase()]), language, setLanguage, t("language")));
		header.append(title, side);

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
				.sort((a, b) => (a.status === "soon") - (b.status === "soon"));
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
			section.append(el("h2", "", t(category)), items);
			groups.append(section);
		}
		main.append(groups);
		document.querySelector(".site-footer").textContent = t("footer");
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
		const preview = el("span", "game-preview");
		preview.setAttribute("aria-hidden", "true");
		preview.innerHTML = '<svg viewBox="0 0 160 90">' + game.preview + "</svg>";
		const head = el("span", "game-head");
		head.append(gameIcon(game), el("span", "game-name", local(game.name)));
		if (!soon && (stats.played || running) && LEVELS.includes(settings.difficulty)) {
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
					: stats.played ? null : "new";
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
		const toolButtons = {};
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
			const back = el("a", "back", "‹");
			back.href = root + "index.html";
			back.setAttribute("aria-label", t("allGames"));
			const rules = button("icon-button", "?", openRules);
			const settingsButton = button("icon-button", "⚙", openSettings);
			const newGame = button("icon-button", "↻", () => requestNew());
			rules.setAttribute("aria-label", t("rules"));
			settingsButton.setAttribute("aria-label", t("settings"));
			newGame.setAttribute("aria-label", t("newGame"));
			bar.append(back, el("h1", "", local(gameInfo.name)), rules, settingsButton, newGame);
		}

		function renderLevelLine() {
			levelLine.innerHTML = "";
			const status = el("span", "status");
			status.append(progressElement, timerElement);
			const levels = segmented(LEVELS.map((level) => [level, ""]), current.level, chooseLevel, t("level"));
			levels.querySelectorAll("button").forEach((item, i) => {
				const icon = levelIcon(LEVELS[i], false);
				icon.setAttribute("aria-hidden", "true");
				item.append(icon);
				item.setAttribute("aria-label", t(LEVELS[i]));
				item.title = t(LEVELS[i]);
			});
			levelLine.append(levels, status);
		}

		function renderTools() {
			toolsElement.innerHTML = "";
			for (const name of Object.keys(TOOLS)) {
				if (!tools.includes(name)) {
					continue;
				}
				const tool = button("tool", undefined, () => definition.onTool(name));
				tool.append(el("b", "", TOOLS[name]), t(name));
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
			rulesDialog.append(
				el("h2", "", t("howTo", local(gameInfo.name))),
				el("h3", "", t("goal")), el("p", "", rules.goal),
				el("h3", "", t("steps")), list(rules.steps),
				el("h3", "", t("controls")), list(rules.controls),
				el("h3", "", t("level")), list(LEVELS.map((level) => t(level) + ": " + local(definition.levels[level]))));
			const optionHelp = options.filter((option) => option.help).map((option) => local(option.label) + ": " + local(option.help));
			if (optionHelp.length > 0) {
				rulesDialog.append(el("h3", "", t("options")), list(optionHelp));
			}
			const actions = el("div", "dialog-actions");
			actions.append(button("button", t("start"), () => rulesDialog.close()));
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
				settingsDialog.append(el("p", "note", t("nextGame")));
			}
			const languageRow = el("div", "setting");
			languageRow.append(el("span", "", t("language")), segmented(LANGUAGES.map((code) => [code, code.toUpperCase()]), language, setLanguage, t("language")));
			const themeRow = el("div", "setting");
			themeRow.append(el("span", "", t("theme")), segmented(THEMES.map((value) => [value, t(value)]), theme, (value) => {
				setTheme(value);
				fillSettings();
			}, t("theme")));
			const actions = el("div", "dialog-actions");
			actions.append(button("button", t("done"), () => settingsDialog.close()));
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
			const actions = el("div", "dialog-actions");
			actions.append(button("button", t("newGame"), () => startNew()), home);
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
