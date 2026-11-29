(function () {
	const LEVELS = { easy: 8, medium: 10, hard: 12, expert: 14 };
	const COLORS = ["#f2c4c0", "#f5d9b8", "#efe7b4", "#d9eac2", "#bfe0c9", "#bfe2e0", "#c8d7f1", "#dccdf0", "#f1d0e0", "#dddcd8", "#bfe0ef", "#ebc6ea", "#e5d0a0", "#d0d0f2"];
	const EMPTY = 0;
	const MARK = 1;
	const CROWN = 2;
	const CROWN_SVG = '<svg class="crown" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 17.5 2.5 8l5.5 4.5L12 5.5l4 7 5.5-4.5-1 9.5z"/><rect x="3.5" y="19" width="17" height="2.5" rx="1.2"/><circle cx="2.5" cy="7.5" r="1.8"/><circle cx="12" cy="4.5" r="1.8"/><circle cx="21.5" cy="7.5" r="1.8"/></svg>';
	const STRINGS = {
		de: {
			crowns: "Kronen",
			crownsTitle: "Kronen",
		},
		en: {
			crowns: "crowns",
			crownsTitle: "Crowns",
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
				"Tippe einmal für ein ×, zweimal für eine Krone und ein drittes Mal zum Löschen.",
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
				"Tap once for an ×, twice for a crown and a third time to clear.",
				"Drag across cells to set or clear several × at once.",
			],
		},
	};

	const gridElement = document.getElementById("grid");

	let puzzle = null;
	let colors = [];
	let cells = [];
	let auto = [];
	let history = [];
	let solved = false;
	let cellElements = [];
	let gesture = null;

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
			cell.style.borderLeft = border(index, col > 0 ? index - 1 : null);
			if (row === size - 1) {
				cell.style.borderBottom = border(index, null);
			}
			if (col === size - 1) {
				cell.style.borderRight = border(index, null);
			}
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
			if (cells[index] === CROWN) {
				cell.innerHTML = CROWN_SVG;
			} else {
				cell.textContent = cells[index] === MARK ? "×" : "";
			}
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
			cells[index] = (before + 1) % 3;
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

	gridElement.addEventListener("touchend", (event) => event.preventDefault());

	gridElement.addEventListener("pointercancel", () => {
		if (gesture) {
			restore(gesture.before);
			gesture = null;
			update();
		}
	});

	const frame = Kopfnuss.registerGame({
		levels: {
			easy: { de: "8×8", en: "8×8" },
			medium: { de: "10×10", en: "10×10" },
			hard: { de: "12×12", en: "12×12" },
			expert: { de: "14×14", en: "14×14" },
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
		onLanguage: update,
	});
})();
