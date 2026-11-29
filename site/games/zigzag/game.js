(function () {
	const SETTINGS_KEY = "kopfnuss.zigzag.settings";
	const DIFFICULTIES = {
		easy: { size: 5, count: 7 },
		medium: { size: 6, count: 8 },
		hard: { size: 7, count: 9 },
	};
	const SVG = "http://www.w3.org/2000/svg";
	const STRINGS = {
		de: {
			difficulty: "Schwierigkeit",
			easy: "Leicht (5×5)",
			medium: "Mittel (6×6)",
			hard: "Schwer (7×7)",
			newGame: "Neues Spiel",
			reset: "Von vorne",
			help: "Zieh eine Linie von 1 aus durch alle Zahlen der Reihe nach und füll dabei jedes Feld. Zieh zurück oder tippe auf die Linie, um sie zu kürzen.",
			won: "Super! Die Linie ist komplett.",
		},
		en: {
			difficulty: "Difficulty",
			easy: "Easy (5×5)",
			medium: "Medium (6×6)",
			hard: "Hard (7×7)",
			newGame: "New game",
			reset: "Start over",
			help: "Draw a line from 1 through all numbers in order and fill every cell. Drag back or tap the line to shorten it.",
			won: "Great! The line is complete.",
		},
	};

	const difficultySelect = document.getElementById("difficulty");
	const boardElement = document.getElementById("board");
	const statusElement = document.getElementById("status");
	const resetButton = document.getElementById("reset");

	let settings = loadSettings();
	let puzzle = null;
	let path = [];
	let solved = false;
	let cellElements = [];
	let line = null;
	let drawing = false;

	function loadSettings() {
		try {
			const stored = JSON.parse(localStorage.getItem(SETTINGS_KEY));
			if (stored && stored.difficulty in DIFFICULTIES) {
				return stored;
			}
		} catch {
		}
		return { difficulty: "easy" };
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

	function newGame() {
		const { size, count } = DIFFICULTIES[settings.difficulty];
		puzzle = generateZigzag(size, count);
		path = [];
		solved = false;
		renderBoard();
		update();
	}

	function renderBoard() {
		const { size, checkpoints } = puzzle;
		boardElement.style.setProperty("--size", size);
		boardElement.innerHTML = "";
		cellElements = [];
		for (let index = 0; index < size * size; index++) {
			const cell = document.createElement("div");
			cell.className = "cell";
			cell.dataset.index = index;
			if (index in checkpoints) {
				const number = document.createElement("span");
				number.className = "number";
				number.textContent = checkpoints[index];
				cell.append(number);
			}
			boardElement.append(cell);
			cellElements.push(cell);
		}
		const svg = document.createElementNS(SVG, "svg");
		svg.setAttribute("viewBox", "0 0 " + size + " " + size);
		svg.classList.add("line");
		line = document.createElementNS(SVG, "polyline");
		svg.append(line);
		boardElement.append(svg);
	}

	function update() {
		const size = puzzle.size;
		const inPath = new Set(path);
		cellElements.forEach((cell, index) => cell.classList.toggle("visited", inPath.has(index)));
		line.setAttribute("points", path.map((index) => (index % size + 0.5) + "," + (Math.floor(index / size) + 0.5)).join(" "));
		const wasSolved = solved;
		solved = path.length === size * size;
		statusElement.hidden = !solved;
		resetButton.disabled = solved || path.length === 0;
		if (solved && !wasSolved) {
			statusElement.scrollIntoView({ block: "nearest", behavior: "smooth" });
		}
	}

	function nextNumber() {
		return path.filter((index) => index in puzzle.checkpoints).length + 1;
	}

	function tryExtend(index) {
		const { size, checkpoints, count } = puzzle;
		const end = path[path.length - 1];
		const distance = Math.abs(Math.floor(index / size) - Math.floor(end / size)) + Math.abs(index % size - end % size);
		if (distance !== 1 || path.includes(index) || checkpoints[end] === count) {
			return false;
		}
		if (index in checkpoints && checkpoints[index] !== nextNumber()) {
			return false;
		}
		path.push(index);
		return true;
	}

	function moveTo(target) {
		const position = path.indexOf(target);
		if (position >= 0) {
			path.length = position + 1;
			return;
		}
		const size = puzzle.size;
		while (path[path.length - 1] !== target) {
			const end = path[path.length - 1];
			const rowDiff = Math.floor(target / size) - Math.floor(end / size);
			const colDiff = target % size - end % size;
			const step = Math.abs(rowDiff) >= Math.abs(colDiff) ? Math.sign(rowDiff) * size : Math.sign(colDiff);
			if (!tryExtend(end + step)) {
				return;
			}
		}
	}

	function cellAt(x, y) {
		const element = document.elementFromPoint(x, y);
		const cell = element && element.closest(".cell");
		return cell && boardElement.contains(cell) ? Number(cell.dataset.index) : null;
	}

	boardElement.addEventListener("pointerdown", (event) => {
		const index = cellAt(event.clientX, event.clientY);
		if (index === null || solved) {
			return;
		}
		if (path.length === 0) {
			if (puzzle.checkpoints[index] !== 1) {
				return;
			}
			path.push(index);
		} else if (path.includes(index)) {
			moveTo(index);
		} else if (!tryExtend(index)) {
			return;
		}
		event.preventDefault();
		boardElement.setPointerCapture(event.pointerId);
		drawing = true;
		update();
	});

	boardElement.addEventListener("pointermove", (event) => {
		if (!drawing) {
			return;
		}
		const index = cellAt(event.clientX, event.clientY);
		if (index !== null && index !== path[path.length - 1]) {
			moveTo(index);
			update();
		}
	});

	boardElement.addEventListener("pointerup", () => drawing = false);
	boardElement.addEventListener("pointercancel", () => drawing = false);

	resetButton.addEventListener("click", () => {
		path = [];
		update();
	});

	difficultySelect.addEventListener("change", () => {
		settings.difficulty = difficultySelect.value;
		saveSettings();
		newGame();
	});

	document.getElementById("new-game").addEventListener("click", newGame);

	function renderTexts() {
		for (const element of document.querySelectorAll("[data-text]")) {
			element.textContent = text(element.dataset.text);
		}
		difficultySelect.innerHTML = "";
		for (const id of Object.keys(DIFFICULTIES)) {
			difficultySelect.append(new Option(text(id), id));
		}
		difficultySelect.value = settings.difficulty;
	}

	document.addEventListener("kopfnuss:language", renderTexts);

	renderTexts();
	newGame();
})();
