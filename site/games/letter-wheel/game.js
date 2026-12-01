(function () {
	const LEVELS = { easy: { length: 6, goal: 8 }, medium: { length: 7, goal: 12 }, hard: { length: 8, goal: 16 } };
	const RECENT_KEY = "kopfnuss.letter-wheel.recent";
	const MIN_LENGTH = 3;
	const STRINGS = {
		de: {
			words: "Wörter",
			hints: "Tipps",
			tooShort: "Mindestens 3 Buchstaben",
			already: "Schon gefunden",
			unknown: "Dieses Wort kenne ich nicht",
			shuffle: "Mischen",
			check: "Prüfen",
			longWord: "Langes Wort",
			hintWord: "Gesuchtes Wort",
		},
		en: {
			words: "words",
			hints: "Hints",
			tooShort: "At least 3 letters",
			already: "Already found",
			unknown: "I don't know this word",
			shuffle: "Shuffle",
			check: "Check",
			longWord: "Long word",
			hintWord: "Word to find",
		},
	};
	const RULES = {
		de: {
			goal: "Bilde Wörter aus den Buchstaben im Rad und finde das lange Wort, das alle Buchstaben verwendet.",
			steps: [
				"Zieh über die Buchstaben oder tippe sie nacheinander an.",
				"Jedes Wort hat mindestens 3 Buchstaben, jeder Buchstabe zählt pro Wort nur einmal.",
				"Du gewinnst mit dem langen Wort und genug weiteren Wörtern.",
				"Die Kästchen über dem Rad stehen für das lange Wort.",
				"Gefundene Wörter erscheinen in der Liste.",
			],
			controls: [
				"Zieh von Buchstabe zu Buchstabe und lass los, um ein Wort zu prüfen.",
				"Oder tippe die Buchstaben nacheinander an und dann auf ✓ in der Mitte.",
				"Solange kein Wort angefangen ist, mischt die Mitte die Buchstaben neu.",
				"Mit der Tastatur: Buchstaben tippen, Eingabe zum Prüfen, Rücktaste zum Löschen.",
				"Tipp verrät den nächsten Buchstaben des langen Wortes. Ist es gefunden, zeigen die Kästchen bei einem Tipp den Anfang eines weiteren Wortes.",
			],
		},
		en: {
			goal: "Make words from the letters in the wheel and find the long word that uses all of them.",
			steps: [
				"Drag across the letters or tap them one after another.",
				"Every word has at least 3 letters, and each letter counts only once per word.",
				"You win with the long word and enough other words.",
				"The boxes above the wheel stand for the long word.",
				"Found words appear in the list.",
			],
			controls: [
				"Drag from letter to letter and let go to check a word.",
				"Or tap the letters one after another, then ✓ in the middle.",
				"As long as no word is started, the middle shuffles the letters.",
				"With a keyboard: type letters, Enter to check, Backspace to delete.",
				"Hint reveals the next letter of the long word. Once it is found, a hint shows the start of another word in the boxes.",
			],
		},
	};

	const slotsElement = document.getElementById("slots");
	const attemptElement = document.getElementById("attempt");
	const wheelElement = document.getElementById("wheel");
	const centerButton = document.getElementById("center");
	const lineElement = document.getElementById("line");
	const listElement = document.getElementById("found");

	let puzzle = null;
	let letters = [];
	let found = [];
	let revealed = 0;
	let hintWord = null;
	let hintShown = 0;
	let hints = 0;
	let current = [];
	let dragging = false;
	let moved = false;
	let solved = false;
	let letterElements = [];

	function text(key) {
		return STRINGS[Kopfnuss.language][key];
	}

	function readRecent() {
		try {
			return JSON.parse(localStorage.getItem(RECENT_KEY)) || [];
		} catch {
			return [];
		}
	}

	function remember(word) {
		try {
			localStorage.setItem(RECENT_KEY, JSON.stringify([word, ...readRecent().filter((recent) => recent !== word)].slice(0, 20)));
		} catch {
		}
	}

	function parse(entry) {
		const [base, words] = entry.split(":");
		return { base, words: new Set(words.split(" ")) };
	}

	function shuffled(items) {
		const result = [...items];
		for (let i = result.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[result[i], result[j]] = [result[j], result[i]];
		}
		return result;
	}

	function scramble(base) {
		for (let attempt = 0; attempt < 10; attempt++) {
			const result = shuffled([...base]);
			if (result.join("") !== base) {
				return result;
			}
		}
		return [...base];
	}

	function goal() {
		return Math.max(3, Math.min(LEVELS[frame.level].goal, Math.round(0.3 * puzzle.words.size)));
	}

	function start(saved) {
		const entries = WHEEL_PUZZLES[Kopfnuss.language][LEVELS[frame.level].length];
		if (saved) {
			if (saved.language !== Kopfnuss.language) {
				return false;
			}
			const entry = entries.find((e) => e.startsWith(saved.base + ":"));
			if (!entry) {
				return false;
			}
			puzzle = parse(entry);
			({ letters, found, revealed, hints } = saved);
			hintWord = saved.hintWord || null;
			hintShown = saved.hintShown || 0;
		} else {
			const recent = readRecent();
			const fresh = entries.filter((entry) => !recent.includes(entry.split(":")[0]));
			const pool = fresh.length > 0 && !frame.daily ? fresh : entries;
			puzzle = parse(entries.find((entry) => entry.startsWith(frame.linked + ":")) || pool[Math.floor(Math.random() * pool.length)]);
			remember(puzzle.base);
			frame.share(puzzle.base);
			letters = scramble(puzzle.base);
			found = [];
			revealed = 0;
			hintWord = null;
			hintShown = 0;
			hints = 0;
		}
		current = [];
		solved = false;
		renderWheel();
		update();
	}

	function save() {
		frame.save({ language: Kopfnuss.language, base: puzzle.base, letters, found, revealed, hintWord, hintShown, hints });
	}

	function isLong(word) {
		return word.length === puzzle.base.length;
	}

	function longFound() {
		return found.some(isLong);
	}

	function knownWords() {
		const language = Kopfnuss.language;
		const themed = Object.values(WORDS[language]).flatMap((theme) => theme.words.flatMap((word) => word.split("/")));
		const answers = Object.values(CODEWORDS[language]).flat();
		return new Set([...themed, ...answers].map((word) => word.toUpperCase()));
	}

	function pickHintWord() {
		const missing = [...puzzle.words].filter((word) => !isLong(word) && !found.includes(word));
		if (missing.length === 0) {
			return null;
		}
		const known = knownWords();
		const familiar = missing.filter((word) => known.has(word));
		const shortest = Math.min(...missing.map((word) => word.length));
		const pool = familiar.length > 0 ? familiar : missing.filter((word) => word.length === shortest);
		return pool[Math.floor(Math.random() * pool.length)];
	}

	function giveHint() {
		if (!longFound() && revealed < puzzle.base.length - 1) {
			revealed++;
			hints++;
			save();
			update();
			frame.hint([slotsElement.children[revealed - 1]]);
			return;
		}
		if (!hintWord || found.includes(hintWord) || hintShown >= hintWord.length - 1) {
			hintWord = pickHintWord();
			hintShown = 0;
		}
		if (!hintWord) {
			return;
		}
		hintShown++;
		hints++;
		save();
		update();
		frame.hint([slotsElement.children[hintShown - 1]]);
	}

	function renderWheel() {
		wheelElement.querySelectorAll(".letter").forEach((element) => element.remove());
		letterElements = letters.map((letter, index) => {
			const angle = (index / letters.length) * 2 * Math.PI - Math.PI / 2;
			const button = document.createElement("button");
			button.type = "button";
			button.className = "letter";
			button.dataset.index = index;
			button.textContent = letter;
			button.style.left = 50 + 36 * Math.cos(angle) + "%";
			button.style.top = 50 + 36 * Math.sin(angle) + "%";
			wheelElement.append(button);
			return button;
		});
	}

	/** The wheel with the long word traced through it, for the start page. */
	function pictureSvg() {
		const points = letters.map((letter, index) => {
			const angle = (index / letters.length) * 2 * Math.PI - Math.PI / 2;
			return [50 + 36 * Math.cos(angle), 50 + 36 * Math.sin(angle)].map((value) => value.toFixed(1));
		});
		const used = new Set();
		const path = [...puzzle.base].map((letter) => {
			const index = letters.findIndex((candidate, i) => candidate === letter && !used.has(i));
			used.add(index);
			return points[index].join(",");
		}).join(" ");
		return '<svg viewBox="0 0 100 122"><circle class="mark" cx="50" cy="50" r="48"/><polyline class="line" points="' + path + '" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
			+ letters.map((letter, i) => '<circle class="cell" cx="' + points[i][0] + '" cy="' + points[i][1] + '" r="11"/><text class="ink" x="' + points[i][0] + '" y="' + (Number(points[i][1]) + 4.5) + '" font-size="13" font-weight="900" text-anchor="middle">' + letter + "</text>").join("")
			+ '<text class="pick" x="50" y="118" font-size="15" font-weight="900" text-anchor="middle" letter-spacing="2">' + puzzle.base + "</text></svg>";
	}

	function renderSlots() {
		slotsElement.innerHTML = "";
		const hinting = longFound();
		const word = !hinting ? puzzle.base : hintWord && !found.includes(hintWord) ? hintWord : "";
		const shown = !hinting ? revealed : hintShown;
		slotsElement.classList.toggle("hinting", hinting);
		slotsElement.setAttribute("aria-label", hinting ? text("hintWord") : text("longWord"));
		[...word].forEach((letter, index) => {
			const slot = document.createElement("span");
			slot.textContent = index < shown ? letter : "";
			slotsElement.append(slot);
		});
	}

	function renderList() {
		listElement.innerHTML = "";
		for (const word of [...found].reverse()) {
			const item = document.createElement("li");
			item.textContent = word;
			item.dataset.word = word;
			item.classList.toggle("long", isLong(word));
			listElement.append(item);
		}
	}

	function renderCurrent() {
		attemptElement.textContent = current.map((index) => letters[index]).join("");
		letterElements.forEach((element, index) => element.classList.toggle("active", current.includes(index)));
		centerButton.textContent = current.length > 0 ? "✓" : "⤨";
		centerButton.setAttribute("aria-label", text(current.length > 0 ? "check" : "shuffle"));
		const points = current.map((index) => {
			const element = letterElements[index];
			return parseFloat(element.style.left) + "," + parseFloat(element.style.top);
		});
		lineElement.setAttribute("points", points.join(" "));
	}

	function update() {
		renderSlots();
		renderList();
		renderCurrent();
		const count = found.length;
		frame.progress(count + " / " + goal() + " " + text("words"));
		frame.tool("hint", !solved);
		const wasSolved = solved;
		solved = longFound() && count >= goal();
		if (solved && !wasSolved) {
			frame.finish({
				won: true,
				cells: [...listElement.children],
				stats: [[text("words"), count + " / " + puzzle.words.size], [text("hints"), hints]],
				picture: pictureSvg(),
			});
		}
	}

	function submit() {
		const word = current.map((index) => letters[index]).join("");
		current = [];
		if (word.length < MIN_LENGTH) {
			if (word.length > 0) {
				frame.message(text("tooShort"));
			}
			update();
			return;
		}
		if (found.includes(word)) {
			frame.message(text("already"));
			update();
			const item = listElement.querySelector('[data-word="' + word + '"]');
			if (item) {
				frame.pulse([item]);
			}
			return;
		}
		if (!puzzle.words.has(word)) {
			frame.message(text("unknown"));
			update();
			return;
		}
		found.push(word);
		save();
		update();
		if (isLong(word)) {
			frame.pulse([...slotsElement.children]);
		}
		const item = listElement.querySelector('[data-word="' + word + '"]');
		if (item && !solved) {
			frame.pulse([item]);
		}
	}

	function shuffleLetters() {
		letters = scramble(letters.join(""));
		save();
		renderWheel();
		renderCurrent();
	}

	function letterAt(x, y) {
		const element = document.elementFromPoint(x, y);
		const letter = element && element.closest(".letter");
		return letter && wheelElement.contains(letter) ? Number(letter.dataset.index) : null;
	}

	wheelElement.addEventListener("pointerdown", (event) => {
		if (solved || event.target.closest("#center")) {
			return;
		}
		const index = letterAt(event.clientX, event.clientY);
		if (index === null) {
			return;
		}
		event.preventDefault();
		const position = current.indexOf(index);
		if (position >= 0) {
			current = current.slice(0, position);
			renderCurrent();
			return;
		}
		wheelElement.setPointerCapture(event.pointerId);
		current.push(index);
		dragging = true;
		moved = false;
		renderCurrent();
	});

	wheelElement.addEventListener("pointermove", (event) => {
		if (!dragging) {
			return;
		}
		const index = letterAt(event.clientX, event.clientY);
		if (index === null || index === current[current.length - 1]) {
			return;
		}
		if (index === current[current.length - 2]) {
			current.pop();
			moved = true;
		} else if (!current.includes(index)) {
			current.push(index);
			moved = true;
		}
		renderCurrent();
	});

	wheelElement.addEventListener("pointerup", () => {
		if (!dragging) {
			return;
		}
		dragging = false;
		if (moved) {
			submit();
		}
	});

	wheelElement.addEventListener("pointercancel", () => {
		dragging = false;
	});

	centerButton.addEventListener("click", () => {
		if (solved) {
			return;
		}
		if (current.length > 0) {
			submit();
		} else {
			shuffleLetters();
		}
	});

	document.addEventListener("keydown", (event) => {
		if (solved || event.ctrlKey || event.metaKey || event.altKey || document.querySelector("dialog[open]") || event.target.closest("input, select") || (event.key === "Enter" && event.target.closest("button, a") && !wheelElement.contains(event.target))) {
			return;
		}
		const key = event.key.toUpperCase();
		if (event.key === "Enter") {
			submit();
		} else if (event.key === "Backspace") {
			current.pop();
			renderCurrent();
		} else if (event.key === "Escape") {
			current = [];
			renderCurrent();
		} else if (key.length === 1) {
			const index = letters.findIndex((letter, i) => letter === key && !current.includes(i));
			if (index < 0) {
				return;
			}
			current.push(index);
			renderCurrent();
		} else {
			return;
		}
		event.preventDefault();
	});

	const frame = Kopfnuss.registerGame({
		levels: {
			easy: { de: "6 Buchstaben, bis zu 8 Wörter", en: "6 letters, up to 8 words" },
			medium: { de: "7 Buchstaben, bis zu 12 Wörter", en: "7 letters, up to 12 words" },
			hard: { de: "8 Buchstaben, bis zu 16 Wörter", en: "8 letters, up to 16 words" },
		},
		tools: ["hint"],
		rules: RULES,
		start,
		onTool: giveHint,
		onLanguage() {
			frame.restart();
		},
	});
})();
