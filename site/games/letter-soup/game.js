(function () {
	const SETTINGS_KEY = "kopfnuss.letter-soup.settings";
	const STRAIGHT = [[0, 1], [1, 0]];
	const DIAGONAL = [[1, 1], [-1, 1]];
	const BACKWARDS = [[0, -1], [-1, 0], [-1, -1], [1, -1]];
	const DIFFICULTIES = {
		easy: { size: 10, count: 8, directions: STRAIGHT },
		medium: { size: 12, count: 10, directions: [...STRAIGHT, ...DIAGONAL] },
		hard: { size: 14, count: 12, directions: [...STRAIGHT, ...DIAGONAL, ...BACKWARDS] },
	};
	const FILLER = {
		de: "ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ",
		en: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
	};
	const COLORS = ["#f6c453", "#8fd18a", "#7cc4f0", "#f19ab6", "#c3a4f2", "#f4a46b"];
	const STRINGS = {
		de: {
			theme: "Thema",
			random: "Zufall",
			difficulty: "Schwierigkeit",
			easy: "Leicht",
			medium: "Mittel",
			hard: "Schwer",
			newGame: "Neues Spiel",
			help: "Zieh über ein Wort oder tippe den ersten und den letzten Buchstaben an.",
			found: "gefunden",
			solved: "Super! Du hast alle Wörter gefunden.",
		},
		en: {
			theme: "Theme",
			random: "Random",
			difficulty: "Difficulty",
			easy: "Easy",
			medium: "Medium",
			hard: "Hard",
			newGame: "New game",
			help: "Drag across a word or tap its first and last letter.",
			found: "found",
			solved: "Great! You found all the words.",
		},
	};

	const themeSelect = document.getElementById("theme");
	const difficultySelect = document.getElementById("difficulty");
	const gridElement = document.getElementById("grid");
	const wordListElement = document.getElementById("word-list");
	const progressElement = document.getElementById("progress");
	const statusElement = document.getElementById("status");

	let settings = loadSettings();
	let game = null;
	let cellElements = [];
	let dragStart = null;
	let dragEnd = null;
	let tapStart = null;

	function loadSettings() {
		const defaults = { theme: "random", difficulty: "easy" };
		try {
			const stored = JSON.parse(localStorage.getItem(SETTINGS_KEY));
			if (stored && stored.difficulty in DIFFICULTIES) {
				return { ...defaults, ...stored };
			}
		} catch {
		}
		return defaults;
	}

	function saveSettings() {
		try {
			localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
		} catch {
		}
	}

	function text(key) {
		return STRINGS[Kopfnuss.language][key];
	}

	function randomInt(max) {
		return Math.floor(Math.random() * max);
	}

	function shuffle(items) {
		const result = [...items];
		for (let i = result.length - 1; i > 0; i--) {
			const j = randomInt(i + 1);
			[result[i], result[j]] = [result[j], result[i]];
		}
		return result;
	}

	function tryPlace(letters, size, word, directions) {
		for (let attempt = 0; attempt < 200; attempt++) {
			const [dRow, dCol] = directions[randomInt(directions.length)];
			const row = randomInt(size);
			const col = randomInt(size);
			const endRow = row + dRow * (word.length - 1);
			const endCol = col + dCol * (word.length - 1);
			if (endRow < 0 || endRow >= size || endCol < 0 || endCol >= size) {
				continue;
			}
			const cells = [];
			for (let i = 0; i < word.length; i++) {
				const index = (row + dRow * i) * size + col + dCol * i;
				if (letters[index] !== null && letters[index] !== word[i]) {
					break;
				}
				cells.push(index);
			}
			if (cells.length === word.length) {
				cells.forEach((index, i) => letters[index] = word[i]);
				return cells;
			}
		}
		return null;
	}

	function generate(words, { size, count, directions }, filler) {
		let best = null;
		for (let attempt = 0; attempt < 20 && (!best || best.words.length < count); attempt++) {
			const letters = new Array(size * size).fill(null);
			const placed = [];
			for (const word of shuffle(words.map((w) => w.toUpperCase()))) {
				if (placed.length === count) {
					break;
				}
				if (word.length > size || placed.some((p) => p.text.includes(word) || word.includes(p.text))) {
					continue;
				}
				const cells = tryPlace(letters, size, word, directions);
				if (cells) {
					placed.push({ text: word, cells, found: false });
				}
			}
			if (!best || placed.length > best.words.length) {
				best = { size, letters, words: placed };
			}
		}
		best.letters = best.letters.map((letter) => letter ?? filler[randomInt(filler.length)]);
		best.words.sort((a, b) => a.text.localeCompare(b.text));
		return best;
	}

	function newGame() {
		const themes = WORDS[Kopfnuss.language];
		const themeIds = Object.keys(themes);
		const themeId = settings.theme in themes ? settings.theme : themeIds[randomInt(themeIds.length)];
		game = generate(themes[themeId].words, DIFFICULTIES[settings.difficulty], FILLER[Kopfnuss.language]);
		dragStart = null;
		tapStart = null;
		renderGrid();
		renderWords();
	}

	function renderGrid() {
		gridElement.style.setProperty("--size", game.size);
		gridElement.innerHTML = "";
		cellElements = game.letters.map((letter, index) => {
			const cell = document.createElement("div");
			cell.className = "cell";
			cell.dataset.index = index;
			cell.textContent = letter;
			gridElement.append(cell);
			return cell;
		});
	}

	function renderWords() {
		wordListElement.innerHTML = "";
		for (const word of game.words) {
			const item = document.createElement("li");
			item.textContent = word.text;
			if (word.found) {
				item.className = "found";
				item.style.setProperty("--found-color", word.color);
			}
			wordListElement.append(item);
		}
		const foundCount = game.words.filter((w) => w.found).length;
		progressElement.textContent = foundCount + " / " + game.words.length + " " + text("found");
		statusElement.hidden = foundCount < game.words.length;
	}

	function renderTexts() {
		for (const element of document.querySelectorAll("[data-text]")) {
			element.textContent = text(element.dataset.text);
		}
		themeSelect.innerHTML = "";
		const themes = WORDS[Kopfnuss.language];
		themeSelect.append(new Option(text("random"), "random"));
		for (const id of Object.keys(themes)) {
			themeSelect.append(new Option(themes[id].name, id));
		}
		themeSelect.value = settings.theme in themes ? settings.theme : "random";
		difficultySelect.innerHTML = "";
		for (const id of Object.keys(DIFFICULTIES)) {
			difficultySelect.append(new Option(text(id), id));
		}
		difficultySelect.value = settings.difficulty;
	}

	function cellAt(x, y) {
		const element = document.elementFromPoint(x, y);
		const cell = element && element.closest(".cell");
		return cell && gridElement.contains(cell) ? Number(cell.dataset.index) : null;
	}

	function line(from, to) {
		const size = game.size;
		const fromRow = Math.floor(from / size);
		const fromCol = from % size;
		const dRow = Math.floor(to / size) - fromRow;
		const dCol = to % size - fromCol;
		const length = Math.max(Math.abs(dRow), Math.abs(dCol));
		if (length === 0) {
			return [from];
		}
		const angle = Math.round(Math.atan2(dRow, dCol) / (Math.PI / 4)) * (Math.PI / 4);
		const stepRow = Math.round(Math.sin(angle));
		const stepCol = Math.round(Math.cos(angle));
		const cells = [];
		for (let i = 0; i <= length; i++) {
			const row = fromRow + stepRow * i;
			const col = fromCol + stepCol * i;
			if (row < 0 || row >= size || col < 0 || col >= size) {
				break;
			}
			cells.push(row * size + col);
		}
		return cells;
	}

	function showSelection(cells) {
		cellElements.forEach((cell, index) => cell.classList.toggle("selected", cells.includes(index)));
	}

	function submit(cells) {
		showSelection([]);
		const selected = cells.map((index) => game.letters[index]).join("");
		const reversed = [...selected].reverse().join("");
		const word = game.words.find((w) => !w.found && (w.text === selected || w.text === reversed));
		if (!word) {
			return;
		}
		word.found = true;
		word.color = COLORS[game.words.filter((w) => w.found).length % COLORS.length];
		for (const index of cells) {
			cellElements[index].classList.add("found");
			cellElements[index].style.setProperty("--found-color", word.color);
		}
		renderWords();
	}

	gridElement.addEventListener("pointerdown", (event) => {
		const cell = cellAt(event.clientX, event.clientY);
		if (cell === null) {
			return;
		}
		event.preventDefault();
		if (tapStart !== null) {
			const start = tapStart;
			tapStart = null;
			submit(line(start, cell));
			return;
		}
		gridElement.setPointerCapture(event.pointerId);
		dragStart = cell;
		dragEnd = cell;
		showSelection([cell]);
	});

	gridElement.addEventListener("pointermove", (event) => {
		if (dragStart === null) {
			return;
		}
		const cell = cellAt(event.clientX, event.clientY);
		if (cell !== null && cell !== dragEnd) {
			dragEnd = cell;
			showSelection(line(dragStart, dragEnd));
		}
	});

	gridElement.addEventListener("pointerup", () => {
		if (dragStart === null) {
			return;
		}
		if (dragStart === dragEnd) {
			tapStart = dragStart;
		} else {
			submit(line(dragStart, dragEnd));
		}
		dragStart = null;
	});

	gridElement.addEventListener("pointercancel", () => {
		dragStart = null;
		tapStart = null;
		showSelection([]);
	});

	themeSelect.addEventListener("change", () => {
		settings.theme = themeSelect.value;
		saveSettings();
		newGame();
	});

	difficultySelect.addEventListener("change", () => {
		settings.difficulty = difficultySelect.value;
		saveSettings();
		newGame();
	});

	document.getElementById("new-game").addEventListener("click", newGame);

	document.addEventListener("kopfnuss:language", () => {
		renderTexts();
		newGame();
	});

	renderTexts();
	newGame();
})();
