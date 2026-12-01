(function () {
	const LANGUAGES = ["de", "en"];
	const THEMES = ["light", "dark", "auto"];
	const LEVELS = ["easy", "medium", "hard", "expert"];
	const CATEGORIES = ["words", "numbers", "logic"];
	const HUES = ["red", "orange", "lime", "green", "teal", "cyan", "blue", "indigo", "violet", "fuchsia", "pink"];
	const HINT_PAUSE = { easy: 2000, medium: 3000, hard: 5000, expert: 7000 };
	const TOOLS = {
		undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
		notes: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
		reset: '<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3 3.5V9h5.5"/>',
		hint: '<path d="M9 18h6M10 21.5h4"/><path d="M12 2.5a6.5 6.5 0 0 0-3.8 11.8c.5.4.8 1 .8 1.7v.5h6V16c0-.7.3-1.3.8-1.7A6.5 6.5 0 0 0 12 2.5z"/>',
		giveUp: '<path d="M5.5 21.5V3.5"/><path d="M5.5 4h12l-2.5 4.5 2.5 4.5h-12"/>',
	};
	const ICONS = {
		back: '<path d="M15 5l-7 7 7 7"/>',
		forward: '<path d="M9 5l7 7-7 7"/>',
		rules: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6"/><path d="M12 17.3v.2"/>',
		settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
		newGame: '<path d="M20.5 12a8.5 8.5 0 1 1-2.5-6"/><path d="M21 3.5V9h-5.5"/>',
		reply: '<path d="M9 14l-5-5 5-5"/><path d="M4 9h10a6 6 0 0 1 6 6v5"/>',
		share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1"/>',
		close: '<path d="M7 7l10 10M17 7L7 17"/>',
	};
	const WALNUT = '<path d="M8 1.5C11.6 1.5 13.5 4.6 13.5 8.3C13.5 12 11.3 14.5 8 14.5C4.7 14.5 2.5 12 2.5 8.3C2.5 4.6 4.4 1.5 8 1.5Z"/><path class="seam" d="M8 3.5V12.5"/>';
	const RAYS = Array.from({ length: 12 }, (_, i) => {
		const point = (degrees) => (32 + 46 * Math.cos(degrees * Math.PI / 180)).toFixed(1) + " " + (40 + 46 * Math.sin(degrees * Math.PI / 180)).toFixed(1);
		return '<path d="M32 40L' + point(i * 30 - 4) + "L" + point(i * 30 + 4) + 'Z"/>';
	}).join("");
	const NUT = '<svg viewBox="0 0 64 64" aria-hidden="true">'
		+ '<g class="nut-rays"><g>' + RAYS + "</g></g>"
		+ '<path class="nut-kernel" d="M24 50C24 40 28 33 32 33C36 33 40 40 40 50C36 53 28 53 24 50Z" fill="#f3d9a8" stroke="#a8723e" stroke-width="2"/>'
		+ '<g class="nut-half left"><path d="M32 5C18 5 9 17 9 33C9 49 19 60 32 60L30 52L34 44L30 36L34 28L30 20L33 12Z" fill="#d9a066" stroke="#5a3a1e" stroke-width="2.5" stroke-linejoin="round"/>'
		+ '<path d="M19 15Q24 18 21 23M14 29Q19 31 16 36M17 46Q22 47 20 52" fill="none" stroke="#a8723e" stroke-width="2.3" stroke-linecap="round"/>'
		+ '<circle cx="24" cy="37" r="3.4" fill="#1d2742"/><circle cx="25.2" cy="35.8" r="1.1" fill="#fff"/>'
		+ '<path class="happy" d="M25.5 44Q28.5 48 31 48" fill="none" stroke="#1d2742" stroke-width="3" stroke-linecap="round"/>'
		+ '<path class="sad" d="M26 47Q28.5 45.5 31 46" fill="none" stroke="#1d2742" stroke-width="3" stroke-linecap="round"/></g>'
		+ '<g class="nut-half right"><path d="M32 5C46 5 55 17 55 33C55 49 45 60 32 60L30 52L34 44L30 36L34 28L30 20L33 12Z" fill="#d9a066" stroke="#5a3a1e" stroke-width="2.5" stroke-linejoin="round"/>'
		+ '<path d="M45 15Q40 18 43 23M50 29Q45 31 48 36M47 46Q42 47 44 52" fill="none" stroke="#a8723e" stroke-width="2.3" stroke-linecap="round"/>'
		+ '<circle cx="40" cy="37" r="3.4" fill="#1d2742"/><circle cx="41.2" cy="35.8" r="1.1" fill="#fff"/>'
		+ '<path class="happy" d="M33 48Q35.5 48 38.5 44" fill="none" stroke="#1d2742" stroke-width="3" stroke-linecap="round"/>'
		+ '<path class="sad" d="M33 46Q35.5 45.5 38 47" fill="none" stroke="#1d2742" stroke-width="3" stroke-linecap="round"/></g>'
		+ '<g class="nut-cap" transform="scale(1.28) translate(-7 -13)"><path d="M19 15V23C19 26.5 45 26.5 45 23V15L32 20Z" fill="#1d2742" stroke="#1d2742" stroke-width="2" stroke-linejoin="round"/>'
		+ '<path d="M32 3L60 12L32 21L4 12Z" fill="#1d2742" stroke="#1d2742" stroke-width="2" stroke-linejoin="round"/>'
		+ '<path d="M32 12L51 15V25" fill="none" stroke="#ffc93c" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M49 24H53L54 30H48Z" fill="#ffc93c"/></g>'
		+ "</svg>";
	const MEDAL = '<svg class="end-medal" viewBox="0 0 40 56" aria-hidden="true"><path class="strap" d="M12 0h7l-3 22h-6z"/><path class="strap other" d="M21 0h7l2 22h-6z"/><circle class="disc" cx="20" cy="38" r="15"/><circle class="ring" cx="20" cy="38" r="10.5"/><g class="bulb" transform="translate(12 30) scale(0.66)">' + TOOLS.hint + "</g></svg>";
	const DAILY_MEDAL = '<svg viewBox="0 0 64 64" aria-hidden="true"><path class="strap" d="M18 2h11l7 22H25z"/><path class="strap other" d="M46 2H35l-7 22h11z"/><circle class="disc" cx="32" cy="40" r="20"/><circle class="face" cx="32" cy="40" r="13.5"/><path class="star" d="M32 31L34.2 36.9L40.6 37.2L35.6 41.2L37.3 47.3L32 43.8L26.7 47.3L28.4 41.2L23.4 37.2L29.8 36.9Z"/></svg>';
	const FLAME ='<svg viewBox="0 0 24 28" aria-hidden="true"><path class="flame-outer" d="M12 1C14 7 21 10 21 18A9 9 0 0 1 3 18C3 13 6 11 7 7C9 10 10 11 11 11C11 7 10 4 12 1Z"/><path class="flame-inner" d="M12 13C13 16 16 17 16 20A4 4 0 0 1 8 20C8 18 9 17 10 15C11 17 12 17 12 13Z"/></svg>';
	const STRINGS = {
		de: {
			pageTitle: "Kopfnuss · Rätsel für Kinder",
			greeting: "Was knacken wir heute?",
			moreRules: "Mehr Regeln und Bedienung",
			scrollBack: "Zurückblättern",
			scrollForward: "Weiterblättern",
			continue: "Weiterspielen",
			deleteGame: "{0} löschen",
			deleted: "{0} gelöscht",
			restore: "Zurückholen",
			daily: "Tagesrätsel",
			dailySame: "Heute rätseln alle dasselbe",
			streakKeep: "Lös es heute, dann sind es {0} Tage in Folge!",
			streakStart: "Lös es heute und starte deine Serie!",
			solved: "Gelöst",
			solvedClean: "Ohne Tipp gelöst!",
			solvedHint: "Mit 1 Tipp gelöst",
			solvedHints: "Mit {0} Tipps gelöst",
			challengeFriends: "Freunde herausfordern",
			challengeNote: "Sie bekommen dasselbe Rätsel und müssen {0} schlagen.",
			streak: "{0} Tage in Folge",
			streakOne: "1 Tag in Folge",
			words: "Wörter",
			numbers: "Zahlen",
			logic: "Logik",
			new: "Neu",
			solvedToday: "Heute gelöst",
			soon: "Bald",
			last: "Zuletzt: {0}",
			footer: "Ohne Werbung, ohne Anmeldung. Dein Spielstand bleibt auf deinem Gerät.",
			legal: "Impressum & Datenschutz",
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
			expert: "Profi",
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
			share: "Teilen",
			shareTitle: "Spiel teilen",
			shareText: "Wer den Link öffnet oder den Code scannt, bekommt genau dieses Spiel.",
			shareTime: "Meine Zeit mitschicken ({0})",
			copyLink: "Link kopieren",
			copied: "Kopiert!",
			beatTime: "Schaffst du es schneller als {0}?",
			target: "Ziel",
			you: "Du",
			versus: "vs",
			faster: "{0} schneller!",
			slower: "Knapp! Nur {0} langsamer",
			sameTime: "Gleich schnell!",
			sendBack: "Zeit zurückschicken",
			rematch: "Revanche fordern",
			challenge: "Andere herausfordern",
			linkChanged: "Dieses Spiel gibt es nicht mehr. Hier ist ein neues.",
			cheers: ["Geknackt!", "Stark!", "Nussknacker!", "Kopfnuss geknackt!"],
			lost: "Fast! Nochmal?",
			solution: "Die Lösung war",
			newBest: "Bestzeit!",
			noHints: "ohne Tipp",
			sound: "Töne",
			time: "Zeit",
			days: "Tage in Folge",
			day: "Tag in Folge",
			undo: "Zurück",
			notes: "Notizen",
			reset: "Von vorne",
			hint: "Tipp",
			closeTip: "Tipp schließen",
			giveUp: "Aufgeben",
			confirmGiveUp: "Aufgeben und die Lösung sehen?",
		},
		en: {
			pageTitle: "Kopfnuss · Puzzles for kids",
			greeting: "Ready for a brain teaser?",
			moreRules: "More rules and controls",
			scrollBack: "Scroll back",
			scrollForward: "Scroll forward",
			continue: "Keep playing",
			deleteGame: "Delete {0}",
			deleted: "{0} deleted",
			restore: "Bring back",
			daily: "Puzzle of the day",
			dailySame: "Everyone gets the same puzzle today",
			streakKeep: "Solve it today to make it {0} days in a row!",
			streakStart: "Solve it today to start your streak!",
			solved: "Solved",
			solvedClean: "Solved without hints!",
			solvedHint: "Solved with 1 hint",
			solvedHints: "Solved with {0} hints",
			challengeFriends: "Challenge friends",
			challengeNote: "They get the same puzzle and have to beat {0}.",
			streak: "{0} days in a row",
			streakOne: "1 day in a row",
			words: "Words",
			numbers: "Numbers",
			logic: "Logic",
			new: "New",
			solvedToday: "Solved today",
			soon: "Soon",
			last: "Last: {0}",
			footer: "No ads, no sign-up. Your progress stays on your device.",
			legal: "Legal notice & privacy",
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
			expert: "Expert",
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
			share: "Share",
			shareTitle: "Share this game",
			shareText: "Whoever opens the link or scans the code gets exactly this game.",
			shareTime: "Include my time ({0})",
			copyLink: "Copy link",
			copied: "Copied!",
			beatTime: "Can you beat {0}?",
			target: "Target",
			you: "You",
			versus: "vs",
			faster: "{0} faster!",
			slower: "So close! Only {0} slower",
			sameTime: "Exactly the same time!",
			sendBack: "Send your time back",
			rematch: "Ask for a rematch",
			challenge: "Challenge others",
			linkChanged: "This game no longer exists. Here is a new one.",
			cheers: ["Cracked it!", "Awesome!", "Nutcracker!", "Kopfnuss cracked!"],
			lost: "So close! Again?",
			solution: "The solution was",
			newBest: "Best time!",
			noHints: "no hints",
			sound: "Sound",
			time: "Time",
			days: "Days in a row",
			day: "Day in a row",
			undo: "Undo",
			notes: "Notes",
			reset: "Start over",
			hint: "Hint",
			closeTip: "Close tip",
			giveUp: "Give up",
			confirmGiveUp: "Give up and see the solution?",
		},
	};

	const root = document.body.dataset.root || "";
	const gameInfo = GAMES.find((game) => game.id === document.body.dataset.game);
	const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
	let language = readText("kopfnuss.language", LANGUAGES, navigator.language.toLowerCase().startsWith("de") ? "de" : "en");
	let theme = readText("kopfnuss.theme", THEMES, "light");
	let sound = readText("kopfnuss.sound", ["on", "off"], "off");
	let globalLevel = readText("kopfnuss.level", LEVELS.slice(0, 3), "easy");
	let audio = null;
	let frame = null;
	let homeSettings = null;
	let homeShare = null;

	function audioContext() {
		if (sound !== "on") {
			return null;
		}
		try {
			audio = audio || new AudioContext();
			return audio;
		} catch {
			return null;
		}
	}

	function tone(frequency, start, duration, type, volume, endFrequency) {
		const context = audioContext();
		if (!context) {
			return;
		}
		const oscillator = context.createOscillator();
		const gain = context.createGain();
		const at = context.currentTime + start;
		oscillator.type = type;
		oscillator.frequency.setValueAtTime(frequency, at);
		if (endFrequency) {
			oscillator.frequency.exponentialRampToValueAtTime(endFrequency, at + duration);
		}
		gain.gain.setValueAtTime(volume, at);
		gain.gain.exponentialRampToValueAtTime(0.001, at + duration);
		oscillator.connect(gain).connect(context.destination);
		oscillator.start(at);
		oscillator.stop(at + duration);
	}

	function crackSound() {
		const context = audioContext();
		if (!context) {
			return;
		}
		const buffer = context.createBuffer(1, context.sampleRate * 0.09, context.sampleRate);
		const data = buffer.getChannelData(0);
		for (let i = 0; i < data.length; i++) {
			data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
		}
		const source = context.createBufferSource();
		const filter = context.createBiquadFilter();
		filter.type = "bandpass";
		filter.frequency.value = 1800;
		source.buffer = buffer;
		source.connect(filter).connect(context.destination);
		source.start();
	}

	function jingle(notes) {
		notes.forEach((frequency, i) => tone(frequency, i * 0.11, 0.35, "triangle", 0.15));
	}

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
		preview.innerHTML = '<svg viewBox="0 0 160 90">' + (typeof game.preview === "string" ? game.preview : local(game.preview)) + "</svg>";
		return preview;
	}

	function gameIcon(game) {
		const icon = el("span", "game-icon");
		icon.setAttribute("aria-hidden", "true");
		icon.innerHTML = '<svg viewBox="0 0 40 40">' + game.icon + "</svg>";
		return icon;
	}

	function levelIcon(level, total) {
		const filled = LEVELS.indexOf(level) + 1;
		const icon = el("span", "level-icon");
		for (let i = 0; i < (total || filled); i++) {
			icon.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 16 16"' + (i < filled ? ' class="on"' : "") + ">" + WALNUT + "</svg>");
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

	function dailyResults(date) {
		const stored = read("kopfnuss.daily");
		return stored && stored.date === date && stored.levels ? stored.levels : {};
	}

	function roundOrder(round, games) {
		const random = seededRandom(round * 7919 + 17);
		const order = games.map((game) => game.id);
		for (let i = order.length - 1; i > 0; i--) {
			const j = Math.floor(random() * (i + 1));
			[order[i], order[j]] = [order[j], order[i]];
		}
		return order;
	}

	/** Today's puzzle, the same on every device: each playable game once per round in a seeded order, and a seed from the date. */
	function dailyPuzzle() {
		const date = dateString(0);
		const [year, month, day] = date.split("-").map(Number);
		const number = Math.round(Date.UTC(year, month - 1, day) / 86400000);
		const games = GAMES.filter((game) => game.status !== "soon");
		const round = Math.floor(number / games.length);
		const order = roundOrder(round, games);
		if (order[0] === roundOrder(round - 1, games).at(-1)) {
			[order[0], order[1]] = [order[1], order[0]];
		}
		return { date, id: order[number % games.length], seed: Math.floor(seededRandom(number)() * SHARE_SEEDS) };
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

	function generalSettings(refill) {
		const languageRow = el("div", "setting general");
		languageRow.append(el("span", "", t("language")), segmented(LANGUAGES.map((code) => [code, code.toUpperCase()]), language, setLanguage, t("language")));
		const themeRow = el("div", "setting general");
		themeRow.append(el("span", "", t("theme")), segmented(THEMES.map((value) => [value, t(value)]), theme, (value) => {
			setTheme(value);
			refill();
		}, t("theme")));
		const soundRow = el("label", "setting general");
		const soundSwitch = el("input", "switch");
		soundSwitch.type = "checkbox";
		soundSwitch.checked = sound === "on";
		soundSwitch.addEventListener("change", () => {
			sound = soundSwitch.checked ? "on" : "off";
			write("kopfnuss.sound", sound);
		});
		soundRow.append(el("span", "", t("sound")), soundSwitch);
		const levelRow = el("div", "setting general");
		levelRow.append(el("span", "", t("level")), segmented(LEVELS.slice(0, 3).map((level) => [level, t(level)]), globalLevel, (value) => {
			globalLevel = value;
			write("kopfnuss.level", value);
			render();
		}, t("level")));
		return [languageRow, themeRow, soundRow, levelRow];
	}

	function dialogActions(dialog) {
		const done = button("button", t("done"), () => dialog.close());
		done.autofocus = true;
		const actions = el("div", "dialog-actions");
		actions.append(done);
		return actions;
	}

	function closeOnBackdrop(dialog) {
		dialog.addEventListener("click", (event) => {
			const box = dialog.getBoundingClientRect();
			if (event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) {
				dialog.close();
			}
		});
	}

	function openHomeSettings() {
		if (!homeSettings) {
			homeSettings = el("dialog");
			closeOnBackdrop(homeSettings);
			document.body.append(homeSettings);
		}
		fillHomeSettings();
		homeSettings.showModal();
	}

	/** Fills a share dialog with the link, its QR code and the share and copy buttons. Returns a function that shows another link. */
	function fillShareDialog(dialog, name, url, extra = []) {
		dialog.innerHTML = "";
		const code = el("div", "qr");
		const link = el("input", "share-link");
		link.readOnly = true;
		link.setAttribute("aria-label", t("shareTitle"));
		const update = (value) => {
			link.value = value;
			code.innerHTML = qrSvg(value);
		};
		dialog.append(el("h2", "", t("shareTitle")), el("p", "", t("shareText")), code, link, ...extra);
		update(url);
		const actions = el("div", "dialog-actions");
		if (navigator.share) {
			actions.append(button("button", t("share"), () => navigator.share({ title: name, url: link.value }).catch(() => {
			})));
		}
		const copy = button(navigator.share ? "button secondary" : "button", t("copyLink"), () => {
			link.select();
			navigator.clipboard.writeText(link.value).then(() => {
				copy.textContent = t("copied");
			}, () => {
			});
		});
		const done = button("button secondary", t("done"), () => dialog.close());
		actions.append(copy, done);
		dialog.append(actions);
		return update;
	}

	function openHomeShare(game, url) {
		if (!homeShare) {
			homeShare = el("dialog", "share");
			closeOnBackdrop(homeShare);
			document.body.append(homeShare);
		}
		fillShareDialog(homeShare, local(game.name), url);
		homeShare.showModal();
	}

	function fillHomeSettings() {
		homeSettings.replaceChildren(el("h2", "", t("settings")), ...generalSettings(fillHomeSettings), dialogActions(homeSettings));
	}

	function renderHeader() {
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
		const settingsButton = button("icon-button", undefined, openHomeSettings);
		settingsButton.append(strokeIcon(ICONS.settings));
		settingsButton.setAttribute("aria-label", t("settings"));
		settingsButton.title = t("settings");
		side.append(settingsButton);
		if (homeSettings && homeSettings.open) {
			fillHomeSettings();
		}
		header.append(logo, title, el("p", "tagline", t("greeting")), side);
	}

	function renderFooter() {
		const link = el("a", "", t("legal"));
		link.href = "impressum.html";
		document.querySelector(".site-footer").replaceChildren(t("footer"), " ", link);
	}

	function renderHome() {
		renderHeader();
		const main = document.getElementById("home");
		main.innerHTML = "";

		const today = dailyPuzzle();
		const result = dailyResults(today.date)[globalLevel] || null;
		const running = GAMES
			.map((game) => ({ game, saved: read(storageKey(game.id, "game")) }))
			.filter((entry) => entry.saved && LEVELS.includes(entry.saved.level))
			.sort((a, b) => (b.saved.savedAt || 0) - (a.saved.savedAt || 0));
		const daily = running.find((entry) => entry.saved.daily === today.date && entry.saved.level === globalLevel) || null;
		const others = running.filter((entry) => entry !== daily);
		if (others.length > 0) {
			main.append(resumeSection(others));
		}
		main.append(dailyCard(today, result, daily));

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
		renderFooter();
	}

	function resumeSection(entries) {
		const section = el("section", "resume");
		const items = el("div", "chips");
		for (const { game, saved } of entries.slice(0, 4)) {
			const chip = el("div", "chip");
			setGameColor(chip, game);
			const link = el("a");
			link.href = "games/" + game.id + "/index.html";
			const level = levelIcon(saved.level, game.levels || 3);
			level.setAttribute("role", "img");
			level.setAttribute("aria-label", t(saved.level));
			link.append(gameIcon(game), el("span", "", local(game.name)), level);
			const remove = button("chip-delete", undefined, () => deleteGame(game, saved, chip, section));
			remove.append(strokeIcon(ICONS.close));
			remove.setAttribute("aria-label", t("deleteGame", local(game.name)));
			chip.append(link, remove);
			items.append(chip);
		}
		if (entries.length > 4) {
			items.append(el("span", "chip more", "+" + (entries.length - 4)));
		}
		section.append(el("h2", "", t("continue")), gameRow(items));
		return section;
	}

	function deleteGame(game, saved, chip, section) {
		const key = storageKey(game.id, "game");
		write(key, null);
		const leaving = section.querySelectorAll(".chip:not(.more)").length === 1 ? section : chip;
		const size = leaving === section ? "height" : "maxWidth";
		leaving.style[size] = (leaving === section ? leaving.offsetHeight : leaving.offsetWidth) + "px";
		void leaving.offsetWidth;
		leaving.style[size] = "0px";
		leaving.classList.add("leaving");
		setTimeout(() => {
			renderHome();
			showUndo(t("deleted", local(game.name)), () => {
				write(key, saved);
				renderHome();
			});
		}, reducedMotion.matches ? 0 : 250);
	}

	let undoTimeout = null;

	function showUndo(text, undo) {
		document.querySelector(".undo")?.remove();
		clearTimeout(undoTimeout);
		const bar = el("div", "undo");
		bar.setAttribute("role", "status");
		bar.append(el("span", "", text), button("button", t("restore"), () => {
			clearTimeout(undoTimeout);
			bar.remove();
			undo();
		}));
		document.body.append(bar);
		undoTimeout = setTimeout(() => bar.remove(), 8000);
	}

	function dailyCard(today, result, running) {
		const game = GAMES.find((entry) => entry.id === (result ? result.id : today.id));
		const level = result ? result.level : running ? running.saved.level : globalLevel;
		const days = streak();
		const card = el("section", result ? "daily" : "daily plain");
		setGameColor(card, game);
		const eyebrow = el("div", "daily-eyebrow");
		const label = el("span", "daily-label");
		label.append(el("span", "daily-star", "★"), t("daily"));
		eyebrow.append(label);
		if (result) {
			eyebrow.append(el("span", "pill solved", "✓ " + t("solved")));
		} else if (days > 0) {
			const pill = el("span", "pill streak-pill");
			pill.innerHTML = FLAME;
			pill.append(String(days));
			pill.setAttribute("role", "img");
			pill.setAttribute("aria-label", days === 1 ? t("streakOne") : t("streak", days));
			pill.title = pill.getAttribute("aria-label");
			eyebrow.append(pill);
		}
		const title = el("h2", "daily-title");
		title.append(gameIcon(game), el("span", "", local(game.name)));
		const nuts = levelIcon(level, game.levels || 3);
		nuts.setAttribute("role", "img");
		nuts.setAttribute("aria-label", t(level));
		const levelRow = el("div", "daily-level");
		levelRow.append(nuts, el("span", "", t("dailySame")));
		const head = el("div", "daily-head");
		head.append(eyebrow, title, levelRow);
		const foot = el("div", "daily-foot");
		if (result) {
			const picture = el("div", "daily-picture game-preview");
			picture.innerHTML = result.picture || gamePreview(game).innerHTML;
			const medal = el("span", result.hints === 0 ? "daily-medal" : "daily-medal silver");
			medal.innerHTML = DAILY_MEDAL;
			if (result.hints === 0) {
				for (let i = 0; i < 3; i++) {
					medal.append(el("span", "spark", "✦"));
				}
			}
			const time = el("div", "reward-time");
			time.append(el("strong", "", formatTime(result.seconds)), el("span", "", result.hints === 0 ? t("solvedClean") : result.hints === 1 ? t("solvedHint") : t("solvedHints", result.hints)));
			const text = el("div", "reward-text");
			text.append(time);
			if (days > 0) {
				const line = el("span", "reward-streak");
				line.innerHTML = FLAME;
				line.append(days === 1 ? t("streakOne") : t("streak", days));
				text.append(line);
			}
			const reward = el("div", "reward");
			reward.append(medal, text);
			const challenge = button("daily-go challenge", undefined, () => openHomeShare(game, result.link));
			challenge.append(strokeIcon(ICONS.share), t("challengeFriends"));
			foot.append(reward, challenge, el("p", "daily-note quiet", t("challengeNote", formatTime(result.seconds))));
			card.append(picture);
		} else {
			head.append(el("p", "daily-description", local(game.description)));
			const go = el("a", "daily-go");
			go.href = "games/" + game.id + "/index.html#daily";
			go.append(t(running ? "continue" : "start"), strokeIcon(ICONS.forward));
			foot.append(go, el("p", "daily-note", days > 0 ? t("streakKeep", days + 1) : t("streakStart")));
		}
		card.append(head, foot);
		return card;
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
			items.classList.toggle("more-before", !prev.hidden);
			items.classList.toggle("more-after", !next.hidden);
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
		const last = LEVELS.includes(settings.difficulty) ? settings.difficulty : globalLevel;
		if (!soon && played) {
			const level = levelIcon(last, game.levels || 3);
			level.setAttribute("role", "img");
			level.setAttribute("aria-label", t("last", t(last)));
			level.title = t("last", t(last));
			head.append(level);
		}
		const body = el("span", "game-body");
		body.append(head, el("span", "game-description", local(game.description)));
		tile.append(preview, body);
		const recent = game.added && Date.now() - new Date(game.added + "T00:00").getTime() < 28 * 86400000;
		const badge = soon ? "soon"
			: stats.lastWon === dateString(0) ? "solvedToday"
				: recent ? "new" : null;
		if (badge) {
			const label = el("span", "badge " + badge, badge === "solvedToday" ? "✓ " + t("solved") : t(badge));
			if (badge === "solvedToday") {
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
		const gameLevels = LEVELS.filter((level) => definition.levels[level]);
		const settings = loadSettings();
		const main = document.querySelector("main");
		const play = main.querySelector(".play");
		const board = play.querySelector("[data-zone=board]");
		const bar = el("header", "game-bar");
		const levelLine = el("div", "level-line");
		const progressElement = el("span");
		const timerElement = el("span");
		const toolsElement = el("div", "tools");
		const toast = el("p", "toast");
		const tip = el("p", "tip");
		const tipText = el("span");
		const tipClose = button("tip-close", "×", () => {
			hideBanner(tip);
			clearMarks();
		});
		const tipIcon = strokeIcon(TOOLS.hint);
		const rulesDialog = el("dialog");
		const settingsDialog = el("dialog");
		const endDialog = el("dialog", "end-card");
		const shareDialog = el("dialog", "share");
		const levelHint = el("span", "level-hint");
		levelHint.setAttribute("aria-live", "polite");
		const toolButtons = {};
		const toolEnabled = {};
		let hintPause = null;
		let levelHintTimeout = null;
		let current = null;
		let runningSince = null;
		let toastTimeout = null;
		let confirming = false;
		let pendingLevel = null;
		let endTimeouts = [];
		let hinted = [];
		let marked = [];
		const markColors = ["blue", "orange", "fuchsia", "teal", "red"].filter((hue) => {
			const distance = Math.abs(HUES.indexOf(hue) - HUES.indexOf(gameInfo.color));
			return Math.min(distance, HUES.length - distance) > 1;
		}).map((hue) => "var(--" + hue + ")");
		let linkKey = null;
		let generating = false;
		let pendingLink = null;

		setGameColor(document.body, gameInfo);
		document.body.prepend(bar);
		main.prepend(levelLine);
		main.insertBefore(toolsElement, main.querySelector("[data-zone=input]"));
		toolsElement.hidden = tools.length === 0;
		toast.setAttribute("role", "status");
		toast.hidden = true;
		tip.setAttribute("role", "status");
		tip.hidden = true;
		tipIcon.classList.add("tip-icon");
		tip.append(tipIcon, tipText, tipClose);
		document.body.append(toast, tip);
		play.addEventListener("pointerdown", () => hideBanner(toast), { capture: true });
		play.classList.toggle("with-side", Boolean(play.querySelector("[data-zone=side]")));
		document.body.append(rulesDialog, settingsDialog, shareDialog, endDialog);

		function loadSettings() {
			const result = {};
			for (const option of options) {
				result[option.id] = option.default;
			}
			Object.assign(result, read(keys.settings));
			if (!gameLevels.includes(result.difficulty)) {
				delete result.difficulty;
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
			if (runningSince === null && !current.over && !rulesDialog.open && document.visibilityState === "visible") {
				runningSince = performance.now();
			}
		}

		function renderTimer() {
			timerElement.textContent = formatTime(elapsed());
		}

		function begin(saved, link = null) {
			current = saved
				? { level: saved.level, options: saved.options || chosenOptions(), elapsed: saved.elapsed || 0, hints: saved.hints || 0, started: true, over: false, seed: saved.seed ?? null, key: saved.key ?? null, target: saved.target ?? null, daily: saved.daily ?? null }
				: { level: link ? link.level : settings.difficulty || globalLevel, options: link ? link.options : chosenOptions(), elapsed: 0, hints: 0, started: false, over: false, seed: link ? link.seed : Math.floor(Math.random() * SHARE_SEEDS), key: null, target: link ? link.time : null, daily: link?.daily ?? null };
			for (const option of options.filter((option) => option.live)) {
				current.options[option.id] = settings[option.id];
			}
			runningSince = null;
			confirming = false;
			pendingLevel = null;
			endTimeouts.forEach(clearTimeout);
			endTimeouts = [];
			endDialog.classList.remove("up", "jolt");
			if (endDialog.open) {
				endDialog.close();
			}
			board.style.scale = "";
			board.classList.remove("won-lift");
			clearHint();
			clearTimeout(hintPause);
			hintPause = null;
			for (const name in toolButtons) {
				toolButtons[name].disabled = false;
				toolButtons[name].classList.remove("pausing");
			}
			renderBar();
			renderLevelLine();
			linkKey = link ? link.key : null;
			// Games and their generators use Math.random, so seeding it while a new game is made turns the seed into the game.
			const random = Math.random;
			generating = !saved;
			if (generating) {
				Math.random = seededRandom(current.seed);
			}
			let result;
			try {
				result = definition.start(saved ? saved.state : null);
			} finally {
				Math.random = random;
				generating = false;
				linkKey = null;
			}
			if (result === false) {
				write(keys.game, null);
				begin(null);
				return;
			}
			resumeTimer();
			renderTimer();
			showLink();
			if (link && link.key !== null && current.key !== link.key) {
				api.message(t("linkChanged"));
			} else if (!saved && current.target !== null) {
				api.message(t("beatTime", formatTime(current.target)));
			}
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
			const link = pendingLink;
			pendingLink = null;
			if (level) {
				settings.difficulty = level;
				saveSettings();
			}
			write(keys.game, null);
			begin(null, link);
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
			if (confirming === "giveUp") {
				bar.append(
					el("span", "", t("confirmGiveUp")),
					button("button", t("giveUp"), () => {
						confirming = false;
						renderBar();
						definition.onTool("giveUp");
					}),
					button("button secondary", t("keepPlaying"), () => {
						confirming = false;
						renderBar();
					}));
				return;
			}
			if (confirming) {
				bar.append(
					el("span", "", t("confirm")),
					button("button", t("newGame"), () => startNew(pendingLevel)),
					button("button secondary", t("keepPlaying"), () => {
						confirming = false;
						pendingLevel = null;
						pendingLink = null;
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
			const shareButton = button("icon-button", undefined, () => openShare());
			const newGame = button("icon-button", undefined, () => requestNew());
			rules.append(strokeIcon(ICONS.rules));
			settingsButton.append(strokeIcon(ICONS.settings));
			shareButton.append(strokeIcon(ICONS.share));
			newGame.append(strokeIcon(ICONS.newGame));
			rules.setAttribute("aria-label", t("rules"));
			settingsButton.setAttribute("aria-label", t("settings"));
			shareButton.setAttribute("aria-label", t("share"));
			shareButton.hidden = current.seed === null;
			newGame.setAttribute("aria-label", t("newGame"));
			bar.append(back, el("h1", "", local(gameInfo.name)), rules, settingsButton, shareButton, newGame);
		}

		function renderLevelLine() {
			levelLine.innerHTML = "";
			const status = el("span", "status");
			status.append(progressElement, timerElement);
			const levels = levelIcon(current.level, gameLevels.length);
			levels.classList.add("level-switch");
			levels.setAttribute("role", "group");
			levels.setAttribute("aria-label", t("level"));
			[...levels.children].forEach((nut, i) => {
				const item = button("", undefined, () => chooseLevel(gameLevels[i]));
				nut.setAttribute("aria-hidden", "true");
				item.append(nut);
				item.setAttribute("aria-label", t(gameLevels[i]));
				item.setAttribute("aria-pressed", String(gameLevels[i] === current.level));
				item.title = t(gameLevels[i]);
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
				const tool = button("tool", undefined, () => {
					if (name === "giveUp") {
						confirming = "giveUp";
						renderBar();
						return;
					}
					if (name === "hint" && !tip.hidden) {
						wave(marked.flat());
						wave(hinted);
						return;
					}
					if (name === "hint") {
						current.hints += 1;
					}
					definition.onTool(name);
					if (name === "hint") {
						pauseHint();
					}
				});
				tool.append(strokeIcon(TOOLS[name]), t(name));
				tool.disabled = toolButtons[name] ? toolButtons[name].disabled : false;
				if (toolButtons[name] && toolButtons[name].hasAttribute("aria-pressed")) {
					tool.setAttribute("aria-pressed", toolButtons[name].getAttribute("aria-pressed"));
				}
				toolButtons[name] = tool;
				toolsElement.append(tool);
			}
		}

		function pauseHint() {
			const hint = toolButtons.hint;
			const pause = HINT_PAUSE[current.level];
			clearTimeout(hintPause);
			hint.disabled = true;
			hint.style.setProperty("--pause", pause + "ms");
			hint.classList.remove("pausing");
			void hint.offsetWidth;
			hint.classList.add("pausing");
			hintPause = setTimeout(() => {
				hintPause = null;
				toolButtons.hint.classList.remove("pausing");
				toolButtons.hint.disabled = toolEnabled.hint === false || current.over;
			}, pause);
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
			for (const level of gameLevels) {
				const item = el("li");
				item.append(levelIcon(level), t(level) + ": " + local(definition.levels[level]));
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
			settingsDialog.append(el("h3", "", t("general")), ...generalSettings(fillSettings), dialogActions(settingsDialog));
		}

		/** The game's settings in a share link: the language of word games, then one character per option that is fixed for a game. */
		function shareSettings() {
			const fixed = options.filter((option) => !option.live).map((option) => option.type === "toggle"
				? (current.options[option.id] ? "1" : "0")
				: Math.max(0, option.choices().findIndex((choice) => choice.value === current.options[option.id])).toString(36));
			return (gameInfo.category === "words" ? String(LANGUAGES.indexOf(language)) : "") + fixed.join("");
		}

		/** Today's puzzle with the level from ⚙ and the default options, so everyone at that level gets the same one. */
		function dailyLink() {
			const today = dailyPuzzle();
			if (today.id !== gameInfo.id || dailyResults(today.date)[globalLevel]) {
				return null;
			}
			const defaults = {};
			for (const option of options) {
				defaults[option.id] = option.default;
			}
			return { level: globalLevel, seed: today.seed, key: null, time: null, language: null, options: defaults, daily: today.date };
		}

		function readLink() {
			const code = location.hash.slice(1);
			if (code === "daily") {
				return dailyLink();
			}
			if (!code) {
				return null;
			}
			const fixed = options.filter((option) => !option.live);
			const words = gameInfo.category === "words" ? 1 : 0;
			const link = decodeShare(code, words + fixed.length);
			if (!link || !gameLevels.includes(link.level)) {
				return null;
			}
			link.language = words ? LANGUAGES[Number(link.settings[0])] : null;
			link.options = chosenOptions();
			fixed.forEach((option, i) => {
				const value = link.settings[words + i];
				link.options[option.id] = option.type === "toggle" ? value === "1" : (option.choices()[parseInt(value, 36)] || { value: option.default }).value;
			});
			return link;
		}

		function shareLink(withTime) {
			const code = encodeShare({ level: current.level, settings: shareSettings(), seed: current.seed, key: current.key, time: withTime ? current.seconds : null });
			return location.origin + location.pathname + "#" + code;
		}

		/** Keeps the link of the current game in the address bar, so sharing the page shares the game. */
		function showLink() {
			history.replaceState(null, "", current.seed === null ? location.pathname + location.search : shareLink(false));
		}

		function isCurrent(link) {
			if (link.daily) {
				return current.daily === link.daily && current.level === link.level;
			}
			return link.level === current.level && link.seed === current.seed && link.key === current.key && link.settings === shareSettings();
		}

		function openShare(withTime = false) {
			fillShare(withTime);
			shareDialog.showModal();
		}

		function fillShare(withTime) {
			const extra = [];
			if (current.over && current.won) {
				const row = el("label", "setting");
				const input = el("input", "switch");
				input.type = "checkbox";
				input.checked = withTime;
				input.addEventListener("change", () => {
					withTime = input.checked;
					update(shareLink(withTime));
				});
				row.append(el("span", "", t("shareTime", formatTime(current.seconds))), input);
				extra.push(row);
			}
			const update = fillShareDialog(shareDialog, local(gameInfo.name), shareLink(withTime), extra);
		}

		function showHint(cells, text, reasons = []) {
			clearHint();
			if (current.over) {
				wave(cells.filter(Boolean));
				return;
			}
			hinted = cells.filter(Boolean);
			hinted.forEach((cell) => cell.classList.add("hinted"));
			marked = reasons.map((group, i) => {
				const elements = [group].flat().filter(Boolean);
				elements.forEach((element) => {
					element.classList.add("hint-mark");
					element.style.setProperty("--mark", markColors[i % markColors.length]);
				});
				return elements;
			});
			if (text) {
				toast.hidden = true;
				tipText.replaceChildren(...text.split(/\[([^\]]*)\]/).map((part, i) => {
					if (i % 2 === 0) {
						return part;
					}
					const ref = el("span", "hint-ref", part);
					ref.style.setProperty("--mark", markColors[(i - 1) / 2 % markColors.length]);
					return ref;
				}));
				tipClose.setAttribute("aria-label", t("closeTip"));
				showBanner(tip);
			}
			wave(marked.flat());
			wave(hinted);
		}

		function clearMarks() {
			marked.flat().forEach((element) => {
				element.classList.remove("hint-mark");
				element.style.removeProperty("--mark");
			});
			marked = [];
		}

		function clearHint() {
			hinted.forEach((cell) => cell.classList.remove("hinted"));
			hinted = [];
			clearMarks();
			hideBanner(tip);
		}

		/** Fits the banner between the title and the bar buttons when there is room for it, and spans the screen otherwise. */
		function showBanner(element) {
			element.classList.remove("leaving");
			element.hidden = false;
			element.style.maxWidth = "";
			const title = bar.querySelector("h1");
			const buttons = bar.querySelector(".icon-button");
			if (!title || !buttons) {
				return;
			}
			const range = document.createRange();
			range.selectNodeContents(title);
			const middle = document.documentElement.clientWidth / 2;
			const room = 2 * Math.min(middle - range.getBoundingClientRect().right, buttons.getBoundingClientRect().left - middle) - 32;
			if (room >= 320) {
				element.style.maxWidth = Math.min(room, board.offsetWidth) + "px";
			}
		}

		function hideBanner(element) {
			if (element.hidden || element.classList.contains("leaving")) {
				return;
			}
			if (reducedMotion.matches) {
				element.hidden = true;
				return;
			}
			element.classList.add("leaving");
			element.addEventListener("animationend", () => {
				if (element.classList.contains("leaving")) {
					element.classList.remove("leaving");
					element.hidden = true;
				}
			}, { once: true });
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

		function confetti(origin, count) {
			const canvas = el("canvas", "confetti");
			document.body.append(canvas);
			const width = canvas.width = innerWidth;
			const height = canvas.height = innerHeight;
			const context = canvas.getContext("2d");
			const style = getComputedStyle(document.body);
			const colors = ["--game", "--brand", "--sun", "--game"].map((name) => style.getPropertyValue(name).trim());
			const box = origin.getBoundingClientRect();
			const pieces = Array.from({ length: count }, () => {
				const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
				const speed = Math.random() * 9 + 6;
				return {
					x: box.left + box.width / 2,
					y: box.top + box.height / 2,
					vx: Math.cos(angle) * speed,
					vy: Math.sin(angle) * speed,
					size: Math.random() * 5 + 6,
					angle: Math.random() * 6,
					spin: (Math.random() - 0.5) * 0.3,
					nut: Math.random() < 0.15,
					color: colors[Math.floor(Math.random() * colors.length)],
				};
			});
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
					if (piece.nut) {
						context.fillStyle = "#d9a066";
						context.strokeStyle = "#5a3a1e";
						context.lineWidth = 1.5;
						context.beginPath();
						context.ellipse(0, 0, piece.size * 0.5, piece.size * 0.65, 0, 0, Math.PI * 2);
						context.fill();
						context.stroke();
					} else {
						context.fillStyle = piece.color;
						context.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
					}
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

		function countUp(element, seconds) {
			const start = performance.now();
			function step(now) {
				const progress = Math.min(1, (now - start) / 650);
				element.textContent = formatTime(seconds * (1 - (1 - progress) ** 3));
				if (progress < 1) {
					requestAnimationFrame(step);
				}
			}
			requestAnimationFrame(step);
		}

		function verdict(seconds, target) {
			const gap = (difference) => difference < 60 ? difference + " s" : formatTime(difference);
			if (seconds < target) {
				return "🏆 " + t("faster", gap(target - seconds));
			}
			return seconds > target ? t("slower", gap(seconds - target)) : t("sameTime");
		}

		function showEnd(result, seconds, newBest, days, grew) {
			const calm = reducedMotion.matches;
			const later = (ms, action) => endTimeouts.push(setTimeout(action, calm ? 0 : ms));
			endDialog.innerHTML = "";
			const nut = el("div", "end-nut");
			nut.innerHTML = NUT;
			const cheers = STRINGS[language].cheers;
			const heading = el("h2", "", result.won ? cheers[Math.floor(Math.random() * cheers.length)] : t("lost"));
			const subtitle = el("p", "end-subtitle", local(gameInfo.name) + " · " + t(current.level));
			const nuts = [];
			const award = el("div", "end-award");
			const gold = result.won && tools.includes("hint") && current.hints === 0;
			if (result.won) {
				const row = el("span", "end-nuts");
				for (let i = 0; i <= LEVELS.indexOf(current.level); i++) {
					const item = el("span");
					item.innerHTML = '<svg viewBox="0 0 16 16">' + WALNUT + "</svg>";
					nuts.push(item);
					row.append(item);
				}
				subtitle.append(row);
			}
			if (gold) {
				const ribbon = el("div", "end-ribbon");
				ribbon.append(el("span", "", "★ " + t("noHints") + " ★"));
				award.insertAdjacentHTML("beforeend", MEDAL);
				award.append(ribbon);
				endDialog.append(award);
			}
			endDialog.append(nut, heading, subtitle);
			if (result.solution) {
				endDialog.append(el("p", "note", t("solution")), el("p", "solution", result.solution));
			}
			const stats = el("div", "stats");
			const time = el("strong", "", formatTime(calm ? seconds : 0));
			const duel = result.won && current.target !== null;
			const timeItem = el("div", duel ? "duel" : "");
			if (duel) {
				const you = el("span", seconds <= current.target ? "side best" : "side");
				const target = el("span", current.target < seconds ? "side best" : "side");
				you.append(time, t("you"));
				target.append(el("strong", "", formatTime(current.target)), t("target"));
				timeItem.append(you, el("span", "versus", t("versus")), target, el("span", seconds < current.target ? "verdict won" : "verdict", verdict(seconds, current.target)));
			} else {
				timeItem.append(time, t("time"));
			}
			const stamp = el("b", "stamp", t("newBest"));
			if (newBest) {
				timeItem.append(stamp);
			}
			stats.append(timeItem);
			if (!duel && current.target !== null) {
				const item = el("div");
				item.append(el("strong", "", formatTime(current.target)), t("target"));
				stats.append(item);
			}
			for (const [label, value] of result.stats || []) {
				const item = el("div");
				item.append(el("strong", String(value).length > 6 ? "long" : "", String(value)), label);
				stats.append(item);
			}
			const daysValue = el("strong", "", String(grew && !calm ? days - 1 : days));
			const streakValue = el("span", "streak-value");
			streakValue.innerHTML = FLAME;
			streakValue.append(daysValue);
			const streakItem = el("div");
			streakItem.append(streakValue, t(days === 1 ? "day" : "days"));
			if (current.daily) {
				stats.append(streakItem);
			}
			const home = el("a", "button secondary", t("allGames"));
			home.href = root + "index.html";
			const again = button("button", t("newGame"), () => startNew());
			again.autofocus = true;
			const actions = el("div", "dialog-actions");
			const shareable = current.seed !== null;
			if (duel && shareable) {
				const reply = button("button", undefined, () => openShare(true));
				reply.append(strokeIcon(ICONS.reply), t(seconds <= current.target ? "sendBack" : "rematch"));
				reply.autofocus = true;
				again.className = "button secondary";
				again.autofocus = false;
				actions.append(reply, again);
			} else {
				actions.append(again, home);
			}
			if (shareable && result.won && !duel) {
				const challenge = button("link-button", undefined, () => openShare(true));
				challenge.append(strokeIcon(ICONS.share), t("challenge"));
				actions.append(challenge);
			} else if (shareable && !result.won) {
				const shareButton = button("icon-button", undefined, () => openShare());
				shareButton.append(strokeIcon(ICONS.share));
				shareButton.setAttribute("aria-label", t("share"));
				shareButton.title = t("share");
				actions.append(shareButton);
			}
			endDialog.append(stats, actions);
			endDialog.show();

			const box = board.getBoundingClientRect();
			const room = innerHeight - endDialog.offsetHeight - 76 -Math.max(box.top, 0);
			if (box.height > room) {
				board.style.transformOrigin = "50% 0";
				board.style.scale = String(Math.max(0.45, room / box.height));
			}
			if (result.won) {
				board.classList.add("won-lift");
			}
			requestAnimationFrame(() => endDialog.classList.add("up"));
			later(300, () => nut.classList.add("drop"));
			later(800, () => {
				endDialog.classList.add("jolt");
				if (!calm) {
					tone(700, 0, 0.12, "sine", 0.2, 220);
				}
			});
			const reveal = () => {
				heading.classList.add("show");
				subtitle.classList.add("show");
				actions.classList.add("show");
			};
			const items = [...stats.children];
			if (!result.won) {
				later(950, () => {
					nut.classList.add("lost");
					reveal();
					jingle([392, 349, 294]);
				});
				items.forEach((item, i) => later(1500 + i * 150, () => item.classList.add("show")));
				return;
			}
			later(950, () => nut.classList.add("wobble"));
			later(1550, () => {
				nut.classList.add("open");
				reveal();
				if (!calm) {
					crackSound();
					confetti(nut, 110);
					if (navigator.vibrate) {
						navigator.vibrate(30);
					}
				}
				jingle([523, 659, 784, 1047]);
			});
			later(2000, () => {
				timeItem.classList.add("show");
				if (!calm) {
					countUp(time, seconds);
				}
			});
			let at = 2700;
			if (newBest) {
				later(at, () => {
					stamp.classList.add("show");
					endDialog.classList.remove("jolt");
					void endDialog.offsetWidth;
					endDialog.classList.add("jolt");
					if (!calm) {
						tone(160, 0, 0.15, "sine", 0.3, 60);
					}
				});
				at += 450;
			}
			for (const item of items.slice(1, -1)) {
				later(at, () => item.classList.add("show"));
				at += 200;
			}
			nuts.forEach((item, i) => later(at + i * 220, () => {
				item.classList.add("on");
				if (!calm) {
					tone(500 + i * 120, 0, 0.12, "sine", 0.18, 900 + i * 120);
				}
			}));
			at += nuts.length * 220;
			if (gold) {
				later(at, () => {
					award.classList.add("show");
					if (!calm) {
						jingle([784, 1047]);
					}
				});
				at += 600;
			}
			later(at, () => {
				streakItem.classList.add("show");
				if (!grew || calm) {
					return;
				}
				later(250, () => {
					daysValue.textContent = days;
					daysValue.classList.add("flip");
					if (days % 5 === 0) {
						streakValue.classList.add("big");
						confetti(streakValue, 50);
						jingle([659, 784, 1047]);
					}
				});
			});
		}

		const api = {
			get level() {
				return current.level;
			},
			get options() {
				return current.options;
			},
			/** The key of a shared game while it starts from a link, otherwise null. */
			get linked() {
				return linkKey;
			},
			/** True for today's puzzle, which must not depend on what this device has seen before. */
			get daily() {
				return Boolean(current.daily);
			},
			/** Puts what the game picked (a picture id, a word) into its share link. What the game makes afterwards depends only on the seed, not on how the key was picked. */
			share(key) {
				current.key = String(key);
				if (generating) {
					Math.random = seededRandom(current.seed);
				}
			},
			save(state) {
				if (current.over) {
					return;
				}
				current.started = true;
				clearHint();
				write(keys.game, { level: current.level, options: current.options, elapsed: elapsed(), hints: current.hints, savedAt: Date.now(), seed: current.seed, key: current.key, target: current.target, daily: current.daily, state });
				const stats = read(keys.stats) || {};
				stats.lastPlayed = Date.now();
				write(keys.stats, stats);
			},
			progress(text) {
				progressElement.textContent = text;
			},
			tool(name, enabled, pressed) {
				toolEnabled[name] = enabled;
				toolButtons[name].disabled = !enabled || current.over || (name === "hint" && hintPause !== null);
				if (pressed !== undefined) {
					toolButtons[name].setAttribute("aria-pressed", String(pressed));
				}
			},
			message(text) {
				tip.hidden = true;
				clearTimeout(toastTimeout);
				toast.textContent = text;
				showBanner(toast);
				toastTimeout = setTimeout(() => hideBanner(toast), Math.max(2000, text.length * 50));
			},
			pulse(cells) {
				wave(cells);
			},
			hint(cells, text, reasons) {
				showHint(cells, text, reasons);
			},
			finish(result) {
				if (current.over) {
					return;
				}
				clearHint();
				pauseTimer();
				current.over = true;
				renderTimer();
				if (confirming) {
					confirming = false;
					pendingLevel = null;
					renderBar();
				}
				for (const name in toolButtons) {
					toolButtons[name].disabled = true;
				}
				write(keys.game, null);
				const seconds = Math.floor(current.elapsed);
				current.won = result.won;
				current.seconds = seconds;
				const stats = read(keys.stats) || {};
				stats.played = (stats.played || 0) + 1;
				stats.lastPlayed = Date.now();
				let newBest = false;
				const daysBefore = streak();
				let days = daysBefore;
				if (result.won) {
					stats.won = (stats.won || 0) + 1;
					stats.lastWon = dateString(0);
					stats.best = stats.best || {};
					const best = stats.best[current.level];
					newBest = best !== undefined && seconds < best;
					if (best === undefined || seconds < best) {
						stats.best[current.level] = seconds;
					}
					if (current.daily === dateString(0)) {
						days = recordWin();
						const levels = dailyResults(current.daily);
						levels[current.level] = { id: gameInfo.id, level: current.level, seconds, hints: current.hints, link: shareLink(true), picture: result.picture || null };
						write("kopfnuss.daily", { date: current.daily, levels });
					}
				}
				write(keys.stats, stats);
				const delay = result.won ? wave(result.cells || [], result.columns) : 0;
				endTimeouts.push(setTimeout(() => showEnd(result, seconds, newBest, days, days > daysBefore), delay + 150));
			},
			restart() {
				startNew();
			},
		};

		for (const dialog of [rulesDialog, settingsDialog, shareDialog]) {
			closeOnBackdrop(dialog);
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
				tip.hidden = true;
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
			const link = readLink();
			if (link && link.language && link.language !== language) {
				language = link.language;
				write("kopfnuss.language", language);
				document.documentElement.lang = language;
				document.title = local(gameInfo.name) + " · Kopfnuss";
			}
			renderTools();
			const stored = read(keys.game);
			const saved = stored && gameLevels.includes(stored.level) ? stored : null;
			if (link && saved) {
				begin(saved);
				if (!isCurrent(link)) {
					pendingLink = link;
					confirming = true;
					renderBar();
				}
			} else {
				begin(saved, link);
			}
			setInterval(renderTimer, 1000);
			if (!settings.seenRules) {
				openRules();
			}
		});

		return api;
	}

	function render() {
		document.documentElement.lang = language;
		if (document.body.dataset.page === "legal") {
			document.title = t("legal") + " · Kopfnuss";
			renderHeader();
			renderFooter();
			return;
		}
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
			render();
		}
	});

	if ("serviceWorker" in navigator) {
		navigator.serviceWorker.register(root + "sw.js").catch(() => {
		});
	}
})();
