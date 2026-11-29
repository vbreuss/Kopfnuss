(function () {
	const SIZES = { easy: 8, medium: 10, hard: 12 };
	const RECENT_KEY = "kopfnuss.secret-picture.recent";
	const EMPTY = 0;
	const FILLED = 1;
	const CROSS = 2;
	const STRINGS = {
		de: {
			picture: "Bild",
			hints: "Tipps",
			mode: "Beim Tippen",
			fill: "Ausmalen",
			cross: "Kreuz",
		},
		en: {
			picture: "Picture",
			hints: "Hints",
			mode: "Tapping",
			fill: "Fill",
			cross: "Cross",
		},
	};
	const RULES = {
		de: {
			goal: "Male die richtigen Felder aus, dann erscheint ein geheimes Bild.",
			steps: [
				"Die Zahlen am Rand sagen, wie viele Felder in dieser Zeile oder Spalte hintereinander ausgemalt sind.",
				"Mehrere Zahlen bedeuten mehrere Blöcke, mit mindestens einem leeren Feld dazwischen.",
				"Die Blöcke kommen in derselben Reihenfolge wie die Zahlen.",
				"Eine Zahl wird blasser, wenn ihr Block sicher fertig ist: Die ganze Zeile passt, oder er ist vom Rand her lückenlos mit × abgegrenzt.",
			],
			controls: [
				"Tippe ein Feld an, um es auszumalen, und noch einmal, um es zu löschen.",
				"Stellst du den Schalter unten auf ×, setzt ein Tippen stattdessen ein × (sicher leer).",
				"Zieh über Felder, um mehrere auf einmal zu ändern.",
				"Tipp löscht zuerst ein falsches Feld. Ist alles richtig, zeigt er ein Feld, das schon aus einer Zeile oder Spalte folgt, und lässt deren Zahlen aufleuchten.",
			],
		},
		en: {
			goal: "Fill in the right cells and a secret picture appears.",
			steps: [
				"The numbers at the edge tell how many cells in a row or column are filled in one block.",
				"Several numbers mean several blocks, with at least one empty cell between them.",
				"The blocks come in the same order as the numbers.",
				"A number fades when its block is surely done: the whole line matches, or it is closed off with × from the edge without gaps.",
			],
			controls: [
				"Tap a cell to fill it and tap again to clear it.",
				"Set the switch at the bottom to ×, and a tap sets an × (surely empty) instead.",
				"Drag across cells to change several at once.",
				"Hint first clears a wrong cell. If everything is right, it shows a cell that already follows from one row or column and makes its numbers light up.",
			],
		},
	};

	const boardElement = document.getElementById("board");
	const modeElement = document.getElementById("mode");

	let picture = null;
	let size = 0;
	let solution = [];
	let cells = [];
	let history = [];
	let hints = 0;
	let solved = false;
	let cellElements = [];
	let rowClueElements = [];
	let colClueElements = [];
	let gesture = null;
	let crossMode = false;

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

	function remember(id) {
		try {
			localStorage.setItem(RECENT_KEY, JSON.stringify([id, ...readRecent().filter((recent) => recent !== id)].slice(0, 5)));
		} catch {
		}
	}

	function pickPicture() {
		const pictures = PICTURES[frame.level];
		const recent = readRecent();
		const fresh = pictures.filter((p) => !recent.includes(p.id));
		const pool = fresh.length > 0 ? fresh : pictures;
		return pool[Math.floor(Math.random() * pool.length)];
	}

	function runs(line) {
		const result = [];
		let run = 0;
		for (const filled of line) {
			if (filled) {
				run++;
			} else if (run > 0) {
				result.push(run);
				run = 0;
			}
		}
		if (run > 0) {
			result.push(run);
		}
		return result;
	}

	function row(values, r) {
		return values.slice(r * size, r * size + size);
	}

	function column(values, c) {
		return [...Array(size).keys()].map((r) => values[r * size + c]);
	}

	function start(saved) {
		if (saved) {
			picture = PICTURES[frame.level].find((p) => p.id === saved.pictureId);
			if (!picture) {
				return false;
			}
			({ cells, history, hints } = saved);
		} else {
			picture = pickPicture();
			remember(picture.id);
			cells = null;
			history = [];
			hints = 0;
		}
		size = SIZES[frame.level];
		solution = picture.rows.join("").split("").map((c) => c !== ".");
		cells ??= new Array(size * size).fill(EMPTY);
		solved = false;
		crossMode = false;
		renderMode();
		renderBoard();
		update();
	}

	function save() {
		frame.save({ pictureId: picture.id, cells, history, hints });
	}

	function clueElement(className, numbers) {
		const element = document.createElement("div");
		element.className = className;
		for (const number of numbers.length > 0 ? numbers : [0]) {
			const span = document.createElement("span");
			span.textContent = number;
			element.append(span);
		}
		return element;
	}

	function renderBoard() {
		const rowClues = [...Array(size).keys()].map((r) => runs(row(solution, r)));
		const colClues = [...Array(size).keys()].map((c) => runs(column(solution, c)));
		boardElement.style.setProperty("--size", size);
		boardElement.style.setProperty("--row-clue", Math.max(...rowClues.map((clue) => Math.max(clue.length, 1))));
		boardElement.style.setProperty("--col-clue", Math.max(...colClues.map((clue) => Math.max(clue.length, 1))));
		boardElement.classList.remove("revealed");
		boardElement.innerHTML = "";
		boardElement.append(document.createElement("div"));
		colClueElements = colClues.map((clue) => clueElement("clue col-clue", clue));
		boardElement.append(...colClueElements);
		rowClueElements = [];
		cellElements = [];
		const block = size % 5 === 0 ? 5 : 4;
		for (let r = 0; r < size; r++) {
			const rowClue = clueElement("clue row-clue", rowClues[r]);
			rowClueElements.push(rowClue);
			boardElement.append(rowClue);
			for (let c = 0; c < size; c++) {
				const cell = document.createElement("div");
				cell.className = "cell";
				cell.dataset.index = r * size + c;
				cell.classList.toggle("block-right", c % block === block - 1 && c < size - 1);
				cell.classList.toggle("block-bottom", r % block === block - 1 && r < size - 1);
				boardElement.append(cell);
				cellElements.push(cell);
			}
		}
	}

	function update() {
		const filled = cells.map((state) => state === FILLED);
		cellElements.forEach((cell, index) => {
			cell.classList.toggle("filled", cells[index] === FILLED);
			cell.classList.toggle("cross", cells[index] === CROSS);
		});
		rowClueElements.forEach((element, r) => markClue(element, row(cells, r), runs(row(solution, r))));
		colClueElements.forEach((element, c) => markClue(element, column(cells, c), runs(column(solution, c))));
		const wasSolved = solved;
		solved = filled.every((value, index) => value === solution[index]);
		frame.progress(filled.filter(Boolean).length + " / " + solution.filter(Boolean).length);
		frame.tool("undo", !solved && history.length > 0);
		frame.tool("reset", !solved && cells.some((state) => state !== EMPTY));
		frame.tool("hint", !solved);
		if (solved && !wasSolved) {
			reveal();
		}
	}

	function settledFromStart(states, clue) {
		const done = new Array(clue.length).fill(false);
		let block = 0;
		let run = 0;
		for (const state of [...states, CROSS]) {
			if (state === EMPTY) {
				break;
			}
			if (state === FILLED) {
				run++;
			} else if (run > 0) {
				if (clue[block] !== run) {
					break;
				}
				done[block++] = true;
				run = 0;
			}
		}
		return done;
	}

	function markClue(element, states, clue) {
		const complete = runs(states.map((state) => state === FILLED)).join() === clue.join();
		const fromStart = settledFromStart(states, clue);
		const fromEnd = settledFromStart([...states].reverse(), [...clue].reverse()).reverse();
		[...element.children].forEach((number, i) => number.classList.toggle("done", complete || fromStart[i] || fromEnd[i]));
	}

	function reveal() {
		gesture = null;
		const colors = picture.rows.join("");
		cellElements.forEach((cell, index) => {
			cell.classList.remove("cross");
			if (solution[index]) {
				cell.style.setProperty("--color", PALETTE[colors[index]]);
			}
		});
		boardElement.classList.add("revealed");
		frame.finish({
			won: true,
			cells: cellElements,
			columns: size,
			stats: [[text("picture"), picture.name[Kopfnuss.language]], [text("hints"), hints]],
		});
	}

	function lineOptions(clue, known) {
		const length = known.length;
		const canFill = new Array(length).fill(false);
		const canEmpty = new Array(length).fill(false);
		const line = new Array(length).fill(false);
		function place(block, start) {
			if (block === clue.length) {
				if (known.slice(start).includes(true)) {
					return;
				}
				line.forEach((filled, i) => filled ? canFill[i] = true : canEmpty[i] = true);
				return;
			}
			const run = clue[block];
			for (let at = start; at + run <= length; at++) {
				if (at > start && known[at - 1] === true) {
					break;
				}
				if (known.slice(at, at + run).includes(false) || known[at + run] === true) {
					continue;
				}
				line.fill(true, at, at + run);
				place(block + 1, at + run + 1);
				line.fill(false, at, at + run);
			}
		}
		place(0, 0);
		return { canFill, canEmpty };
	}

	function deductions() {
		const known = cells.map((state) => state === FILLED ? true : state === CROSS ? false : null);
		const lines = [
			...rowClueElements.map((element, r) => ({ element, indexes: [...Array(size).keys()].map((c) => r * size + c) })),
			...colClueElements.map((element, c) => ({ element, indexes: [...Array(size).keys()].map((r) => r * size + c) })),
		];
		return lines.flatMap(({ element, indexes }) => {
			const clue = runs(indexes.map((index) => solution[index]));
			const { canFill, canEmpty } = lineOptions(clue, indexes.map((index) => known[index]));
			return indexes
				.map((index, i) => ({ index, element, fix: known[index] !== null ? null : !canEmpty[i] ? FILLED : !canFill[i] ? CROSS : null }))
				.filter((entry) => entry.fix !== null);
		});
	}

	function giveHint() {
		const mistakes = cells
			.map((state, index) => ({ index, fix: state === FILLED && !solution[index] || state === CROSS && solution[index] ? EMPTY : null }))
			.filter((entry) => entry.fix !== null);
		const found = mistakes.length > 0 ? [] : deductions();
		const fills = found.filter((entry) => entry.fix === FILLED);
		const candidates = mistakes.length > 0 ? mistakes : fills.length > 0 ? fills : found;
		if (candidates.length === 0) {
			return;
		}
		const { index, fix, element } = candidates[Math.floor(Math.random() * candidates.length)];
		history.push([...cells]);
		cells[index] = fix;
		hints++;
		save();
		update();
		frame.pulse(element ? [cellElements[index], element] : [cellElements[index]]);
	}

	function renderMode() {
		modeElement.setAttribute("aria-label", text("mode"));
		for (const button of modeElement.querySelectorAll("button")) {
			button.setAttribute("aria-label", text(button.dataset.mode));
			button.title = text(button.dataset.mode);
			button.setAttribute("aria-pressed", String((button.dataset.mode === "cross") === crossMode));
		}
	}

	modeElement.addEventListener("click", (event) => {
		const button = event.target.closest("button");
		if (button) {
			crossMode = button.dataset.mode === "cross";
			renderMode();
		}
	});

	function cellAt(x, y) {
		const element = document.elementFromPoint(x, y);
		const cell = element && element.closest(".cell");
		return cell && boardElement.contains(cell) ? Number(cell.dataset.index) : null;
	}

	function paint(index) {
		if (!gesture.visited.has(index) && cells[index] === gesture.from) {
			cells[index] = gesture.to;
		}
		gesture.visited.add(index);
	}

	boardElement.addEventListener("pointerdown", (event) => {
		const index = cellAt(event.clientX, event.clientY);
		if (index === null || solved) {
			return;
		}
		event.preventDefault();
		boardElement.setPointerCapture(event.pointerId);
		const mark = crossMode ? CROSS : FILLED;
		gesture = { from: cells[index], to: cells[index] === mark ? EMPTY : mark, last: index, before: [...cells], visited: new Set() };
		paint(index);
		update();
	});

	boardElement.addEventListener("pointermove", (event) => {
		if (!gesture) {
			return;
		}
		const index = cellAt(event.clientX, event.clientY);
		if (index === null || index === gesture.last) {
			return;
		}
		const fromRow = Math.floor(gesture.last / size);
		const fromCol = gesture.last % size;
		const rowDiff = Math.floor(index / size) - fromRow;
		const colDiff = index % size - fromCol;
		const steps = Math.max(Math.abs(rowDiff), Math.abs(colDiff));
		for (let step = 1; step <= steps; step++) {
			paint(Math.round(fromRow + rowDiff * step / steps) * size + Math.round(fromCol + colDiff * step / steps));
		}
		gesture.last = index;
		update();
	});

	boardElement.addEventListener("pointerup", () => {
		if (!gesture) {
			return;
		}
		if (cells.some((state, index) => state !== gesture.before[index])) {
			history.push(gesture.before);
			save();
		}
		gesture = null;
		update();
	});

	boardElement.addEventListener("pointercancel", () => {
		if (gesture) {
			cells = gesture.before;
			gesture = null;
			update();
		}
	});

	const frame = Kopfnuss.registerGame({
		levels: {
			easy: { de: "8×8", en: "8×8" },
			medium: { de: "10×10", en: "10×10" },
			hard: { de: "12×12", en: "12×12" },
		},
		tools: ["undo", "reset", "hint"],
		rules: RULES,
		start,
		onLanguage: renderMode,
		onTool(name) {
			if (name === "hint") {
				giveHint();
				return;
			}
			if (name === "undo") {
				cells = history.pop();
			} else {
				history.push(cells);
				cells = new Array(cells.length).fill(EMPTY);
			}
			save();
			update();
		},
	});
})();
