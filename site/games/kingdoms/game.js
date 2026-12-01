(function () {
	const LEVELS = { easy: { size: 8, advanced: false }, medium: { size: 10, advanced: false }, hard: { size: 12, advanced: true }, expert: { size: 14 } };
	const COLORS = ["#f2c4c0", "#f5d9b8", "#efe7b4", "#d9eac2", "#bfe0c9", "#bfe2e0", "#c8d7f1", "#dccdf0", "#f1d0e0", "#dddcd8", "#bfe0ef", "#ebc6ea", "#e5d0a0", "#d0d0f2"];
	const EMPTY = 0;
	const MARK = 1;
	const CROWN = 2;
	const CROWN_SVG = '<svg class="crown" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 17.5 2.5 8l5.5 4.5L12 5.5l4 7 5.5-4.5-1 9.5z"/><rect x="3.5" y="19" width="17" height="2.5" rx="1.2"/><circle cx="2.5" cy="7.5" r="1.8"/><circle cx="12" cy="4.5" r="1.8"/><circle cx="21.5" cy="7.5" r="1.8"/></svg>';
	const STRINGS = {
		de: {
			crowns: "Kronen",
			crownsTitle: "Kronen",
			hints: "Tipps",
			wrong: "Diese Felder waren falsch und sind jetzt wieder leer.",
			wrongOne: "Dieses Feld war falsch und ist jetzt wieder leer.",
			lastRow: "In [dieser Zeile] ist nur noch dieses Feld frei. Hier muss die Krone hin.",
			lastColumn: "In [dieser Spalte] ist nur noch dieses Feld frei. Hier muss die Krone hin.",
			lastKingdom: "In [diesem Königreich] ist nur noch dieses Feld frei. Hier muss die Krone hin.",
			kingdomInRow: "Alle freien Felder [dieses Königreichs] liegen in [einer Zeile]. Seine Krone steht also in dieser Zeile, und hier kann keine stehen.",
			kingdomInColumn: "Alle freien Felder [dieses Königreichs] liegen in [einer Spalte]. Seine Krone steht also in dieser Spalte, und hier kann keine stehen.",
			rowInKingdom: "Alle freien Felder [dieser Zeile] liegen in [einem Königreich]. Dessen Krone steht also in dieser Zeile, und hier kann keine stehen.",
			columnInKingdom: "Alle freien Felder [dieser Spalte] liegen in [einem Königreich]. Dessen Krone steht also in dieser Spalte, und hier kann keine stehen.",
			kingdomInRowMany: "[Diese {0} Königreiche] haben nur in [{0} Zeilen] freie Felder. Ihre Kronen füllen diese Zeilen, also kann hier keine stehen.",
			kingdomInColumnMany: "[Diese {0} Königreiche] haben nur in [{0} Spalten] freie Felder. Ihre Kronen füllen diese Spalten, also kann hier keine stehen.",
			rowInKingdomMany: "Die freien Felder [dieser {0} Zeilen] liegen in nur [{0} Königreichen]. Deren Kronen stehen also in diesen Zeilen, und hier kann keine stehen.",
			columnInKingdomMany: "Die freien Felder [dieser {0} Spalten] liegen in nur [{0} Königreichen]. Deren Kronen stehen also in diesen Spalten, und hier kann keine stehen.",
			blockRow: "Eine Krone hier würde jedes freie Feld [dieser Zeile] sperren. Hier kann also keine stehen.",
			blockColumn: "Eine Krone hier würde jedes freie Feld [dieser Spalte] sperren. Hier kann also keine stehen.",
			blockKingdom: "Eine Krone hier würde jedes freie Feld [dieses Königreichs] sperren. Hier kann also keine stehen.",
			tryOut: "Probier es aus: Mit einer Krone hier bleibt nach ein paar Kronen, die dann sicher sind, in einer Zeile, Spalte oder einem Königreich kein Feld frei.",
			reveal: "Hier steht eine Krone.",
		},
		en: {
			crowns: "crowns",
			crownsTitle: "Crowns",
			hints: "Hints",
			wrong: "These cells were wrong and are empty again.",
			wrongOne: "This cell was wrong and is empty again.",
			lastRow: "This is the only free cell left in [this row]. The crown goes here.",
			lastColumn: "This is the only free cell left in [this column]. The crown goes here.",
			lastKingdom: "This is the only free cell left in [this kingdom]. The crown goes here.",
			kingdomInRow: "All free cells of [this kingdom] are in [one row]. Its crown is in that row, so none can go here.",
			kingdomInColumn: "All free cells of [this kingdom] are in [one column]. Its crown is in that column, so none can go here.",
			rowInKingdom: "All free cells of [this row] are in [one kingdom]. That kingdom's crown is in this row, so none can go here.",
			columnInKingdom: "All free cells of [this column] are in [one kingdom]. That kingdom's crown is in this column, so none can go here.",
			kingdomInRowMany: "[These {0} kingdoms] only have free cells in [{0} rows]. Their crowns fill those rows, so none can go here.",
			kingdomInColumnMany: "[These {0} kingdoms] only have free cells in [{0} columns]. Their crowns fill those columns, so none can go here.",
			rowInKingdomMany: "The free cells of [these {0} rows] are in just [{0} kingdoms]. Those crowns are in these rows, so none can go here.",
			columnInKingdomMany: "The free cells of [these {0} columns] are in just [{0} kingdoms]. Those crowns are in these columns, so none can go here.",
			blockRow: "A crown here would block every free cell of [this row]. So none can go here.",
			blockColumn: "A crown here would block every free cell of [this column]. So none can go here.",
			blockKingdom: "A crown here would block every free cell of [this kingdom]. So none can go here.",
			tryOut: "Try it: with a crown here, after a few crowns that are then certain, a row, column or kingdom has no free cell left.",
			reveal: "A crown goes here.",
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
				"Tipp macht falsche Felder leer oder setzt ein Feld, das du schon herausfinden kannst, und erklärt warum.",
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
				"Hint clears wrong cells or fills in a cell you can already work out, and explains why.",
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
	let hints = 0;

	function text(key, value) {
		return STRINGS[Kopfnuss.language][key].replaceAll("{0}", value);
	}

	function start(saved) {
		if (saved) {
			({ puzzle, colors, cells, history } = saved);
			auto = saved.auto || cells.map(() => false);
			hints = saved.hints || 0;
		} else {
			puzzle = generateKingdoms(LEVELS[frame.level].size, LEVELS[frame.level].advanced);
			colors = shuffled(COLORS);
			cells = new Array(puzzle.size * puzzle.size).fill(EMPTY);
			auto = cells.map(() => false);
			history = [];
			hints = 0;
		}
		solved = false;
		renderGrid();
		update();
	}

	function save() {
		frame.save({ puzzle, colors, cells, auto, history, hints });
	}

	function giveHint() {
		const { size, regions, crowns } = puzzle;
		const before = snapshot();
		const isCrown = (index) => crowns[Math.floor(index / size)] === index % size;
		const wrong = cells.map((state, index) => (state === CROWN && !isCrown(index)) || (state === MARK && isCrown(index)) ? index : -1).filter((index) => index >= 0);
		let message;
		let refs = [];
		if (wrong.length > 0) {
			for (const index of wrong) {
				const was = cells[index];
				cells[index] = EMPTY;
				auto[index] = false;
				if (was === CROWN) {
					autoMark(index, false);
				}
			}
			message = text(wrong.length === 1 ? "wrongOne" : "wrong");
		} else {
			const hint = kingdomsHint(size, regions, cells) || revealCrown();
			cells[hint.index] = hint.crown ? CROWN : MARK;
			auto[hint.index] = false;
			if (hint.crown && frame.options.autoMarks) {
				autoMark(hint.index, true);
			}
			message = text(hint.reason + (hint.count > 1 ? "Many" : ""), hint.count);
			refs = hint.refs;
		}
		history.push(before);
		hints++;
		save();
		update();
		frame.hint(cells.map((state, index) => state !== before.cells[index] ? cellElements[index] : null), message, refs.map((group) => group.map((index) => cellElements[index])));
	}

	function revealCrown() {
		const row = puzzle.crowns.findIndex((col, r) => cells[r * puzzle.size + col] !== CROWN);
		const index = row * puzzle.size + puzzle.crowns[row];
		return { index, crown: true, reason: "reveal", refs: [] };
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

	/** The solved map for the start page: the kingdoms in their colors with one crown each. */
	function pictureSvg() {
		const { size, regions } = puzzle;
		const width = size * 20;
		const fills = {};
		let lines = "";
		let borders = "";
		regions.forEach((region, index) => {
			const col = index % size;
			const x = col * 20;
			const y = Math.floor(index / size) * 20;
			if (col === 0 || regions[index - 1] !== region) {
				let run = 1;
				while (col + run < size && regions[index + run] === region) {
					run++;
				}
				fills[region] = (fills[region] || "") + "M" + x + " " + y + "h" + run * 20 + "v20h-" + run * 20 + "z";
			}
			if (col < size - 1 && regions[index + 1] !== region) {
				borders += "M" + (x + 20) + " " + y + "v20";
			}
			if (index + size < regions.length && regions[index + size] !== region) {
				borders += "M" + x + " " + (y + 20) + "h20";
			}
		});
		for (let k = 1; k < size; k++) {
			lines += "M0 " + k * 20 + "H" + width + "M" + k * 20 + " 0V" + width;
		}
		const crowns = cells.map((state, index) => state === CROWN ? '<use href="#kingdoms-crown" x="' + (index % size * 20 + 3.8) + '" y="' + (Math.floor(index / size) * 20 + 3.8) + '" width="12.4" height="12.4"/>' : "").join("");
		return '<svg viewBox="-1.5 -1.5 ' + (width + 3) + " " + (width + 3) + '"><defs>' + CROWN_SVG.replace('<svg class="crown"', '<symbol id="kingdoms-crown"').replace("</svg>", "</symbol>") + "</defs>"
			+ Object.entries(fills).map(([region, d]) => '<path fill="' + colors[region] + '" d="' + d + '"/>').join("")
			+ '<g fill="none" stroke="#1d2742"><path d="' + lines + '" stroke-opacity="0.15"/><path d="' + borders + '" stroke-width="2.5" stroke-linecap="square"/><rect width="' + width + '" height="' + width + '" stroke-width="2.5"/></g><g fill="#1d2742">' + crowns + "</g></svg>";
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
		frame.tool("hint", !solved);
		if (solved && !wasSolved) {
			frame.finish({ won: true, cells: cellElements, columns: puzzle.size, stats: [[text("crownsTitle"), puzzle.size], [text("hints"), hints]], picture: pictureSvg() });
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
		tools: ["undo", "reset", "hint"],
		rules: RULES,
		start,
		onTool(name) {
			if (name === "hint") {
				giveHint();
				return;
			}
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
