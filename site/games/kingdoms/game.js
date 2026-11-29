(function () {
	const SETTINGS_KEY = "kopfnuss.kingdoms.settings";
	const DIFFICULTIES = { easy: 6, medium: 8, hard: 9 };
	const COLORS = ["#f28b82", "#fcc96b", "#fff475", "#ccff90", "#8fd9a8", "#9be7e4", "#aecbfa", "#d7aefb", "#fdcfe8"];
	const EMPTY = 0;
	const MARK = 1;
	const CROWN = 2;
	const STRINGS = {
		de: {
			difficulty: "Schwierigkeit",
			easy: "Leicht (6×6)",
			medium: "Mittel (8×8)",
			hard: "Schwer (9×9)",
			newGame: "Neues Spiel",
			undo: "Rückgängig",
			reset: "Von vorne",
			help: "Setze eine Krone in jede Zeile, jede Spalte und jedes Königreich (Farbe). Kronen dürfen sich nicht berühren, auch nicht schräg. Tippe einmal für ein ×, zweimal für eine Krone. Zieh über Felder, um mehrere × zu setzen oder zu löschen.",
			won: "Super! Jedes Königreich hat seine Krone.",
		},
		en: {
			difficulty: "Difficulty",
			easy: "Easy (6×6)",
			medium: "Medium (8×8)",
			hard: "Hard (9×9)",
			newGame: "New game",
			undo: "Undo",
			reset: "Start over",
			help: "Place one crown in every row, every column and every kingdom (color). Crowns must not touch, not even diagonally. Tap once for an ×, twice for a crown. Drag across cells to set or clear several × at once.",
			won: "Great! Every kingdom has its crown.",
		},
	};

	const difficultySelect = document.getElementById("difficulty");
	const gridElement = document.getElementById("grid");
	const statusElement = document.getElementById("status");
	const undoButton = document.getElementById("undo");
	const resetButton = document.getElementById("reset");

	let settings = loadSettings();
	let puzzle = null;
	let cells = [];
	let history = [];
	let solved = false;
	let cellElements = [];
	let gesture = null;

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
		puzzle = generateKingdoms(DIFFICULTIES[settings.difficulty]);
		const colors = shuffled(COLORS);
		cells = new Array(puzzle.size * puzzle.size).fill(EMPTY);
		history = [];
		solved = false;
		renderGrid(colors);
		update();
	}

	function renderGrid(colors) {
		const { size, regions } = puzzle;
		gridElement.style.setProperty("--size", size);
		gridElement.innerHTML = "";
		const border = (index, other) => other === null || regions[other] !== regions[index] ? "3px solid var(--region-border)" : "1px solid rgba(0, 0, 0, 0.15)";
		cellElements = regions.map((region, index) => {
			const row = Math.floor(index / size);
			const col = index % size;
			const cell = document.createElement("div");
			cell.className = "cell";
			cell.dataset.index = index;
			cell.style.background = colors[region];
			cell.style.borderTop = border(index, row > 0 ? index - size : null);
			cell.style.borderBottom = border(index, row < size - 1 ? index + size : null);
			cell.style.borderLeft = border(index, col > 0 ? index - 1 : null);
			cell.style.borderRight = border(index, col < size - 1 ? index + 1 : null);
			gridElement.append(cell);
			return cell;
		});
	}

	function conflicts() {
		const { size, regions } = puzzle;
		const crowns = [];
		cells.forEach((state, index) => {
			if (state === CROWN) {
				crowns.push(index);
			}
		});
		const result = new Set();
		for (let i = 0; i < crowns.length; i++) {
			for (let j = i + 1; j < crowns.length; j++) {
				const a = crowns[i];
				const b = crowns[j];
				const rowA = Math.floor(a / size);
				const rowB = Math.floor(b / size);
				const colA = a % size;
				const colB = b % size;
				const touching = Math.abs(rowA - rowB) <= 1 && Math.abs(colA - colB) <= 1;
				if (rowA === rowB || colA === colB || regions[a] === regions[b] || touching) {
					result.add(a);
					result.add(b);
				}
			}
		}
		return { count: crowns.length, conflicting: result };
	}

	function update() {
		const { count, conflicting } = conflicts();
		cellElements.forEach((cell, index) => {
			cell.textContent = cells[index] === CROWN ? "👑" : cells[index] === MARK ? "×" : "";
			cell.classList.toggle("mark", cells[index] === MARK);
			cell.classList.toggle("conflict", conflicting.has(index));
		});
		const wasSolved = solved;
		solved = count === puzzle.size && conflicting.size === 0;
		statusElement.hidden = !solved;
		if (solved && !wasSolved) {
			statusElement.scrollIntoView({ block: "nearest", behavior: "smooth" });
		}
		undoButton.disabled = solved || history.length === 0;
		resetButton.disabled = solved || cells.every((state) => state === EMPTY);
	}

	function cellAt(x, y) {
		const element = document.elementFromPoint(x, y);
		const cell = element && element.closest(".cell");
		return cell && gridElement.contains(cell) ? Number(cell.dataset.index) : null;
	}

	function applyDrag(index) {
		if (gesture.erase && cells[index] === MARK) {
			cells[index] = EMPTY;
		} else if (!gesture.erase && cells[index] === EMPTY) {
			cells[index] = MARK;
		}
	}

	gridElement.addEventListener("pointerdown", (event) => {
		const index = cellAt(event.clientX, event.clientY);
		if (index === null || solved) {
			return;
		}
		event.preventDefault();
		gridElement.setPointerCapture(event.pointerId);
		gesture = { start: index, last: index, before: [...cells], visited: new Set([index]), dragged: false, erase: cells[index] === MARK };
	});

	gridElement.addEventListener("pointermove", (event) => {
		if (!gesture) {
			return;
		}
		const index = cellAt(event.clientX, event.clientY);
		if (index === null || index === gesture.last) {
			return;
		}
		if (!gesture.dragged) {
			gesture.dragged = true;
			applyDrag(gesture.start);
		}
		const size = puzzle.size;
		const fromRow = Math.floor(gesture.last / size);
		const fromCol = gesture.last % size;
		const rowDiff = Math.floor(index / size) - fromRow;
		const colDiff = index % size - fromCol;
		const steps = Math.max(Math.abs(rowDiff), Math.abs(colDiff));
		for (let step = 1; step <= steps; step++) {
			const passed = Math.round(fromRow + rowDiff * step / steps) * size + Math.round(fromCol + colDiff * step / steps);
			if (!gesture.visited.has(passed)) {
				gesture.visited.add(passed);
				applyDrag(passed);
			}
		}
		gesture.last = index;
		update();
	});

	gridElement.addEventListener("pointerup", () => {
		if (!gesture) {
			return;
		}
		if (!gesture.dragged) {
			cells[gesture.start] = (cells[gesture.start] + 1) % 3;
		}
		if (cells.some((state, index) => state !== gesture.before[index])) {
			history.push(gesture.before);
		}
		gesture = null;
		update();
	});

	gridElement.addEventListener("pointercancel", () => {
		if (gesture) {
			cells = gesture.before;
			gesture = null;
			update();
		}
	});

	undoButton.addEventListener("click", () => {
		cells = history.pop();
		update();
	});

	resetButton.addEventListener("click", () => {
		history.push(cells);
		cells = new Array(cells.length).fill(EMPTY);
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
