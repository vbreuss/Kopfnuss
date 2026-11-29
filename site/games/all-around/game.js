(function () {
	for (const part of ["settings", "game", "stats", "recent"]) {
		try {
			const old = localStorage.getItem("kopfnuss.mosaic." + part);
			if (old !== null) {
				if (localStorage.getItem("kopfnuss.all-around." + part) === null) {
					localStorage.setItem("kopfnuss.all-around." + part, old);
				}
				localStorage.removeItem("kopfnuss.mosaic." + part);
			}
		} catch {
		}
	}

	const LEVELS = { easy: 0.6, medium: 0.45, hard: 0 };
	const RECENT_KEY = "kopfnuss.all-around.recent";
	const EMPTY = 0;
	const FILLED = 1;
	const CROSS = 2;
	const STRINGS = {
		de: {
			picture: "Bild",
			hints: "Tipps",
		},
		en: {
			picture: "Picture",
			hints: "Hints",
		},
	};
	const RULES = {
		de: {
			goal: "Male die richtigen Felder aus, dann erscheint ein Bild.",
			steps: [
				"Jede Zahl sagt, wie viele Felder im 3×3-Block um sie herum ausgemalt sind. Das Feld mit der Zahl zählt mit.",
				"Eine 0 heißt: alle Felder rundherum bleiben leer. Eine 9 heißt: alle neun werden ausgemalt.",
				"Ist der Block um eine Zahl fertig und richtig, wird die Zahl blasser. Passt er nicht mehr, wird sie rot.",
				"Du musst nie raten: jedes Feld lässt sich aus den Zahlen ableiten.",
			],
			controls: [
				"Tippe einmal zum Ausmalen, zweimal zum Markieren als sicher leer und ein drittes Mal zum Löschen.",
				"Zieh über Felder, um mehrere auf einmal zu ändern.",
				"Tipp korrigiert ein falsches Feld.",
			],
		},
		en: {
			goal: "Fill in the right cells and a picture appears.",
			steps: [
				"Each number tells how many cells in the 3×3 block around it are filled. The cell with the number counts too.",
				"A 0 means all cells around it stay empty. A 9 means all nine are filled.",
				"When the block around a number is finished and right, the number fades. When it can no longer fit, it turns red.",
				"You never have to guess: every cell follows from the numbers.",
			],
			controls: [
				"Tap once to fill, twice to mark as surely empty and a third time to clear.",
				"Drag across cells to change several at once.",
				"Hint fixes one wrong cell.",
			],
		},
	};

	const boardElement = document.getElementById("board");

	let picture = null;
	let size = 0;
	let solution = [];
	let clues = [];
	let neighborhoods = [];
	let cells = [];
	let history = [];
	let hints = 0;
	let solved = false;
	let cellElements = [];
	let gesture = null;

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

	function solutionOf(p) {
		return p.rows.join("").split("").map((c) => c !== ".");
	}

	function newPuzzle() {
		const recent = readRecent();
		let pool = PICTURES[frame.level].filter((p) => !recent.includes(p.id));
		if (pool.length === 0) {
			pool = [...PICTURES[frame.level]];
		}
		while (pool.length > 0) {
			const candidate = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
			const generated = generateAllAround(candidate.rows.length, solutionOf(candidate), LEVELS[frame.level]);
			if (generated) {
				picture = candidate;
				clues = generated;
				return;
			}
		}
	}

	function start(saved) {
		if (saved) {
			picture = PICTURES[frame.level].find((p) => p.id === saved.pictureId);
			if (!picture) {
				return false;
			}
			({ clues, cells, history, hints } = saved);
		} else {
			newPuzzle();
			remember(picture.id);
			cells = null;
			history = [];
			hints = 0;
		}
		size = picture.rows.length;
		solution = solutionOf(picture);
		neighborhoods = allAroundNeighborhoods(size);
		cells ??= new Array(size * size).fill(EMPTY);
		solved = false;
		renderBoard();
		update();
	}

	function save() {
		frame.save({ pictureId: picture.id, clues, cells, history, hints });
	}

	function renderBoard() {
		boardElement.style.setProperty("--size", size);
		boardElement.classList.remove("revealed");
		boardElement.innerHTML = "";
		cellElements = clues.map((clue, index) => {
			const cell = document.createElement("div");
			cell.className = "cell";
			cell.dataset.index = index;
			if (clue !== null) {
				const number = document.createElement("span");
				number.className = "clue";
				number.textContent = clue;
				cell.append(number);
			}
			boardElement.append(cell);
			return cell;
		});
	}

	function update() {
		cellElements.forEach((cell, index) => {
			cell.classList.toggle("filled", cells[index] === FILLED);
			cell.classList.toggle("cross", cells[index] === CROSS);
			if (clues[index] === null) {
				return;
			}
			const around = neighborhoods[index].map((neighbor) => cells[neighbor]);
			const filled = around.filter((state) => state === FILLED).length;
			const open = around.filter((state) => state === EMPTY).length;
			cell.classList.toggle("done", open === 0 && filled === clues[index]);
			cell.classList.toggle("wrong", filled > clues[index] || filled + open < clues[index]);
		});
		const wasSolved = solved;
		solved = cells.every((state, index) => (state === FILLED) === solution[index]);
		frame.progress(cells.filter((state) => state === FILLED).length + " / " + solution.filter(Boolean).length);
		frame.tool("undo", !solved && history.length > 0);
		frame.tool("reset", !solved && cells.some((state) => state !== EMPTY));
		frame.tool("hint", !solved);
		if (solved && !wasSolved) {
			reveal();
		}
	}

	function reveal() {
		const colors = picture.rows.join("");
		cellElements.forEach((cell, index) => {
			cell.classList.remove("cross", "wrong");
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

	function giveHint() {
		const wrong = cells
			.map((state, index) => ({ index, fix: solution[index] ? (state === FILLED ? null : FILLED) : (state === FILLED ? CROSS : null) }))
			.filter((entry) => entry.fix !== null);
		if (wrong.length === 0) {
			return;
		}
		const { index, fix } = wrong[Math.floor(Math.random() * wrong.length)];
		history.push([...cells]);
		cells[index] = fix;
		hints++;
		save();
		update();
		frame.pulse([cellElements[index]]);
	}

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
		gesture = { from: cells[index], to: (cells[index] + 1) % 3, last: index, before: [...cells], visited: new Set() };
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
			easy: { de: "8×8, viele Zahlen", en: "8×8, many numbers" },
			medium: { de: "10×10", en: "10×10" },
			hard: { de: "12×12, wenige Zahlen", en: "12×12, few numbers" },
		},
		tools: ["undo", "reset", "hint"],
		rules: RULES,
		start,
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
