(function () {
	const LEVELS = { easy: 6, medium: 8, hard: 9 };
	const COLORS = ["#f28b82", "#fcc96b", "#fff475", "#ccff90", "#8fd9a8", "#9be7e4", "#aecbfa", "#d7aefb", "#fdcfe8"];
	const EMPTY = 0;
	const MARK = 1;
	const CROWN = 2;
	const STRINGS = {
		de: {
			crowns: "Kronen",
			crownsTitle: "Kronen",
			mode: "Beim Tippen",
			crown: "Krone",
			mark: "Kreuz",
		},
		en: {
			crowns: "crowns",
			crownsTitle: "Crowns",
			mode: "Tapping",
			crown: "Crown",
			mark: "Cross",
		},
	};
	const RULES = {
		de: {
			goal: "Setze genau eine Krone in jede Zeile, jede Spalte und jedes Königreich.",
			steps: [
				"Ein Königreich ist ein Bereich mit derselben Farbe.",
				"Kronen dürfen sich nicht berühren, auch nicht schräg.",
				"Mit × merkst du dir Felder, auf denen keine Krone stehen kann.",
				"Kronen, die sich im Weg stehen, werden rot umrandet.",
			],
			controls: [
				"Tippe ein Feld an, um eine Krone zu setzen, und noch einmal, um sie zu löschen.",
				"Stellst du den Schalter unten auf ×, setzt ein Tippen stattdessen ein ×.",
				"Zieh über Felder, um mehrere × zu setzen oder zu löschen.",
			],
		},
		en: {
			goal: "Place exactly one crown in every row, every column and every kingdom.",
			steps: [
				"A kingdom is an area of one color.",
				"Crowns must not touch, not even diagonally.",
				"Use × to remember cells where no crown can go.",
				"Crowns that get in each other's way get a red border.",
			],
			controls: [
				"Tap a cell to place a crown and tap again to remove it.",
				"Set the switch at the bottom to ×, and a tap sets an × instead.",
				"Drag across cells to set or clear several × at once.",
			],
		},
	};

	const gridElement = document.getElementById("grid");
	const modeElement = document.getElementById("mode");

	let puzzle = null;
	let colors = [];
	let cells = [];
	let auto = [];
	let history = [];
	let solved = false;
	let cellElements = [];
	let gesture = null;
	let markMode = false;

	function text(key) {
		return STRINGS[Kopfnuss.language][key];
	}

	function start(saved) {
		if (saved) {
			({ puzzle, colors, cells, history } = saved);
			auto = saved.auto || cells.map(() => false);
		} else {
			puzzle = generateKingdoms(LEVELS[frame.level]);
			colors = shuffled(COLORS);
			cells = new Array(puzzle.size * puzzle.size).fill(EMPTY);
			auto = cells.map(() => false);
			history = [];
		}
		solved = false;
		markMode = false;
		renderMode();
		renderGrid();
		update();
	}

	function save() {
		frame.save({ puzzle, colors, cells, auto, history });
	}

	function snapshot() {
		return { cells: [...cells], auto: [...auto] };
	}

	function restore(entry) {
		cells = Array.isArray(entry) ? entry : entry.cells;
		auto = Array.isArray(entry) ? cells.map(() => false) : entry.auto;
	}

	function blockedBy(crown) {
		const { size, regions } = puzzle;
		const row = Math.floor(crown / size);
		const col = crown % size;
		return cells.map((_, index) => index).filter((index) => {
			const r = Math.floor(index / size);
			const c = index % size;
			return index !== crown && (r === row || c === col || regions[index] === regions[crown] || (Math.abs(r - row) <= 1 && Math.abs(c - col) <= 1));
		});
	}

	function autoMark(crown, placed) {
		if (placed) {
			for (const index of blockedBy(crown)) {
				if (cells[index] === EMPTY) {
					cells[index] = MARK;
					auto[index] = true;
				}
			}
			return;
		}
		const others = cells.map((state, index) => state === CROWN ? index : -1).filter((index) => index >= 0);
		const stillBlocked = new Set(others.flatMap(blockedBy));
		for (const index of blockedBy(crown)) {
			if (auto[index] && cells[index] === MARK && !stillBlocked.has(index)) {
				cells[index] = EMPTY;
				auto[index] = false;
			}
		}
	}

	function renderGrid() {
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
		frame.progress(count + " / " + puzzle.size + " " + text("crowns"));
		frame.tool("undo", !solved && history.length > 0);
		frame.tool("reset", !solved && cells.some((state) => state !== EMPTY));
		if (solved && !wasSolved) {
			frame.finish({ won: true, cells: cellElements, columns: puzzle.size, stats: [[text("crownsTitle"), puzzle.size]] });
		}
	}

	function renderMode() {
		modeElement.setAttribute("aria-label", text("mode"));
		for (const button of modeElement.querySelectorAll("button")) {
			button.setAttribute("aria-label", text(button.dataset.mode));
			button.title = text(button.dataset.mode);
			button.setAttribute("aria-pressed", String((button.dataset.mode === "mark") === markMode));
		}
	}

	modeElement.addEventListener("click", (event) => {
		const button = event.target.closest("button");
		if (button) {
			markMode = button.dataset.mode === "mark";
			renderMode();
		}
	});

	function cellAt(x, y) {
		const element = document.elementFromPoint(x, y);
		const cell = element && element.closest(".cell");
		return cell && gridElement.contains(cell) ? Number(cell.dataset.index) : null;
	}

	function applyDrag(index) {
		if (gesture.erase && cells[index] === MARK) {
			cells[index] = EMPTY;
			auto[index] = false;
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
		gesture = { start: index, last: index, before: snapshot(), visited: new Set([index]), dragged: false, erase: cells[index] === MARK };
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
			const index = gesture.start;
			const before = cells[index];
			const mark = markMode ? MARK : CROWN;
			cells[index] = before === mark ? EMPTY : mark;
			auto[index] = false;
			if (frame.options.autoMarks && (cells[index] === CROWN || before === CROWN)) {
				autoMark(index, cells[index] === CROWN);
			}
		}
		if (cells.some((state, index) => state !== gesture.before.cells[index])) {
			history.push(gesture.before);
			save();
		}
		gesture = null;
		update();
	});

	gridElement.addEventListener("pointercancel", () => {
		if (gesture) {
			restore(gesture.before);
			gesture = null;
			update();
		}
	});

	const frame = Kopfnuss.registerGame({
		levels: {
			easy: { de: "6×6", en: "6×6" },
			medium: { de: "8×8", en: "8×8" },
			hard: { de: "9×9", en: "9×9" },
		},
		options: [
			{
				id: "autoMarks",
				type: "toggle",
				default: false,
				live: true,
				label: { de: "× automatisch setzen", en: "Auto-mark ×" },
				help: {
					de: "Setzt beim Platzieren einer Krone ein × in ihre Zeile, ihre Spalte, ihr Königreich und alle Nachbarfelder. Wird die Krone entfernt, verschwinden diese × wieder.",
					en: "Placing a crown puts an × in its row, its column, its kingdom and all neighboring cells. Removing the crown takes these × away again.",
				},
			},
		],
		tools: ["undo", "reset"],
		rules: RULES,
		start,
		onTool(name) {
			if (name === "undo") {
				restore(history.pop());
			} else {
				history.push(snapshot());
				cells = new Array(cells.length).fill(EMPTY);
				auto = cells.map(() => false);
			}
			save();
			update();
		},
		onLanguage() {
			renderMode();
			update();
		},
	});
})();
