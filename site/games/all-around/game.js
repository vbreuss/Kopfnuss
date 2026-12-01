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
	const EMPTY = 0;
	const FILLED = 1;
	const CROSS = 2;
	const STRINGS = {
		de: {
			picture: "Bild",
			hints: "Tipps",
			mode: "Beim Tippen",
			fill: "Ausmalen",
			empty: "Sicher leer",
			wrong: "Diese Felder waren falsch und sind jetzt wieder leer.",
			wrongOne: "Dieses Feld war falsch und ist jetzt wieder leer.",
			zero: "[Eine 0] heißt: [Alle Felder rundherum] bleiben leer.",
			satisfied: "Um [die {0}] sind schon [{0} Felder ausgemalt]. Also bleibt dieses Feld leer.",
			needsAll: "[Die {0}] braucht noch genau so viele Felder, wie [um sie herum frei] sind. Also wird dieses Feld ausgemalt.",
		},
		en: {
			picture: "Picture",
			hints: "Hints",
			mode: "Tapping",
			fill: "Fill",
			empty: "Surely empty",
			wrong: "These cells were wrong and are empty again.",
			wrongOne: "This cell was wrong and is empty again.",
			zero: "[A 0] means [every cell around it] stays empty.",
			satisfied: "[The {0}] already has [{0} filled cells] around it, so this cell stays empty.",
			needsAll: "[The {0}] still needs exactly as many cells as are [free around it], so this cell gets filled.",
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
				"Tippe ein Feld an, um es auszumalen, und noch einmal, um es zu löschen.",
				"Stellst du den Schalter unten auf das graue Feld, markiert ein Tippen stattdessen als sicher leer. Mit der Maus markiert die rechte Taste immer als sicher leer.",
				"Zieh über Felder, um mehrere auf einmal zu ändern.",
				"Tipp löscht zuerst alle falschen Felder. Ist alles richtig, setzt er ein Feld, das schon aus einer Zahl folgt, und erklärt warum.",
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
				"Tap a cell to fill it and tap again to clear it.",
				"Set the switch at the bottom to the grey cell, and a tap marks the cell as surely empty instead. With a mouse, the right button always marks it as surely empty.",
				"Drag across cells to change several at once.",
				"Hint first clears all wrong cells. If everything is right, it fills in a cell that already follows from one number and explains why.",
			],
		},
	};

	const boardElement = document.getElementById("board");
	const modeElement = document.getElementById("mode");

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
	let crossMode = false;

	function text(key, value) {
		return STRINGS[Kopfnuss.language][key].replaceAll("{0}", value);
	}

	function solutionOf(p) {
		return p.rows.join("").split("").map((c) => c !== ".");
	}

	function newPuzzle() {
		const linked = PICTURES[frame.level].filter((p) => p.id === frame.linked);
		const unseen = frame.daily ? PICTURES[frame.level] : unseenPictures(PICTURES[frame.level]);
		for (const pool of [linked, [...unseen], PICTURES[frame.level].filter((p) => !unseen.includes(p))]) {
			while (pool.length > 0) {
				const candidate = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
				frame.share(candidate.id);
				const generated = generateAllAround(candidate.rows.length, solutionOf(candidate), LEVELS[frame.level]);
				if (generated) {
					picture = candidate;
					clues = generated;
					return;
				}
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
			markPictureSeen(picture.id);
			cells = null;
			history = [];
			hints = 0;
		}
		size = picture.rows.length;
		solution = solutionOf(picture);
		neighborhoods = allAroundNeighborhoods(size);
		cells ??= new Array(size * size).fill(EMPTY);
		solved = false;
		crossMode = false;
		renderMode();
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

	/** The uncovered picture for the start page, one path per color. */
	function pictureSvg() {
		const paths = {};
		picture.rows.forEach((line, r) => [...line].forEach((c, column) => {
			if (c !== ".") {
				paths[c] = (paths[c] || "") + "M" + column + " " + r + "h1v1h-1z";
			}
		}));
		return '<svg viewBox="-0.5 -0.5 ' + (size + 1) + " " + (size + 1) + '" shape-rendering="crispEdges"><rect class="picture" width="' + size + '" height="' + size + '" stroke-width="0.15"/>'
			+ Object.entries(paths).map(([c, d]) => '<path fill="' + PALETTE[c] + '" d="' + d + '"/>').join("") + "</svg>";
	}

	function reveal() {
		gesture = null;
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
			picture: pictureSvg(),
		});
	}

	function giveHint() {
		const before = [...cells];
		const mistakes = cells.map((state, index) => state === FILLED && !solution[index] || state === CROSS && solution[index] ? index : -1).filter((index) => index >= 0);
		let message;
		let refs = [];
		if (mistakes.length > 0) {
			mistakes.forEach((index) => cells[index] = EMPTY);
			message = text(mistakes.length === 1 ? "wrongOne" : "wrong");
		} else {
			const step = allAroundHint(clues, neighborhoods, cells.map((state) => state === FILLED ? true : state === CROSS ? false : null));
			cells[step.index] = step.fill ? FILLED : CROSS;
			message = text(step.reason, clues[step.clue]);
			const around = { zero: () => true, satisfied: (index) => before[index] === FILLED, needsAll: (index) => before[index] === EMPTY }[step.reason];
			refs = [[cellElements[step.clue].querySelector(".clue")], neighborhoods[step.clue].filter(around).map((index) => cellElements[index])];
		}
		history.push(before);
		hints++;
		save();
		update();
		frame.hint(cells.map((state, index) => state !== before[index] ? cellElements[index] : null), message, refs);
	}

	function renderMode() {
		modeElement.setAttribute("aria-label", text("mode"));
		for (const button of modeElement.querySelectorAll("button")) {
			button.setAttribute("aria-label", text(button.dataset.mode));
			button.title = text(button.dataset.mode);
			button.setAttribute("aria-pressed", String((button.dataset.mode === "empty") === crossMode));
		}
	}

	modeElement.addEventListener("click", (event) => {
		const button = event.target.closest("button");
		if (button) {
			crossMode = button.dataset.mode === "empty";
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
		const mark = crossMode || event.button === 2 ? CROSS : FILLED;
		gesture = { from: cells[index], to: cells[index] === mark ? EMPTY : mark, last: index, before: [...cells], visited: new Set() };
		paint(index);
		update();
	});

	boardElement.addEventListener("contextmenu", (event) => event.preventDefault());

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
