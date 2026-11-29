(function () {
	const LEVELS = {
		easy: { size: 5, density: 0.2, givens: 6 },
		medium: { size: 6, density: 0.22, givens: 7 },
		hard: { size: 7, density: 0.24, givens: 9 },
	};
	const STRINGS = {
		de: {
			hints: "Tipps",
			erase: "Löschen",
		},
		en: {
			hints: "Hints",
			erase: "Erase",
		},
	};
	const RULES = {
		de: {
			goal: "Füll alle weißen Felder mit Zahlen. Keine Zahl darf in einer Zeile oder Spalte doppelt vorkommen, und jeder weiße Abschnitt bildet eine Reihe ohne Lücke.",
			steps: [
				"Schwarze Felder teilen die Zeilen und Spalten in Abschnitte.",
				"Die Zahlen eines Abschnitts folgen ohne Lücke aufeinander, in beliebiger Reihenfolge, zum Beispiel 4, 2, 3.",
				"Eine Zahl in einem schwarzen Feld darf in ihrer Zeile und Spalte nicht mehr vorkommen.",
				"Doppelte Zahlen und volle Abschnitte mit Lücke werden rot umrandet.",
				"Jedes Rätsel hat genau eine Lösung, du musst also nie raten.",
			],
			controls: [
				"Tippe auf ein weißes Feld und dann auf eine Zahl unter dem Gitter.",
				"Mit Notizen merkst du dir mehrere Möglichkeiten in einem Feld.",
				"Mit der Tastatur: Ziffern, Pfeiltasten, Rücktaste zum Löschen und N für Notizen.",
				"Tipp füllt das gewählte oder ein zufälliges Feld richtig aus.",
			],
		},
		en: {
			goal: "Fill every white cell with a number. No number may appear twice in a row or column, and every white section forms a run without gaps.",
			steps: [
				"Black cells split the rows and columns into sections.",
				"The numbers of a section follow each other without a gap, in any order, for example 4, 2, 3.",
				"A number in a black cell must not appear again in its row and column.",
				"Repeated numbers and full sections with a gap get a red border.",
				"Every puzzle has exactly one solution, so you never have to guess.",
			],
			controls: [
				"Tap a white cell, then a number below the grid.",
				"Use notes to remember several options in one cell.",
				"With a keyboard: digits, arrow keys, Backspace to erase and N for notes.",
				"Hint fills the selected cell or a random one correctly.",
			],
		},
	};

	const boardElement = document.getElementById("board");
	const padElement = document.getElementById("pad");

	let puzzle = null;
	let sections = [];
	let cellSections = [];
	let values = [];
	let notes = [];
	let history = [];
	let hints = 0;
	let selected = null;
	let notesMode = false;
	let solved = false;
	let cellElements = [];
	let padButtons = [];

	function text(key) {
		return STRINGS[Kopfnuss.language][key];
	}

	function start(saved) {
		if (saved) {
			({ puzzle, values, notes, history, hints } = saved);
		} else {
			const { size, density, givens } = LEVELS[frame.level];
			puzzle = generateLueckenlos(size, density, givens);
			values = puzzle.givens.map((value, index) => puzzle.black[index] ? 0 : value);
			notes = new Array(values.length).fill(0);
			history = [];
			hints = 0;
		}
		({ sections, cellSections } = lueckenlosSections(puzzle.size, puzzle.black));
		selected = null;
		notesMode = false;
		solved = false;
		renderBoard();
		renderPad();
		update();
	}

	function save() {
		frame.save({ puzzle, values, notes, history, hints });
	}

	function isGiven(index) {
		return puzzle.black[index] || puzzle.givens[index] !== 0;
	}

	function renderBoard() {
		const size = puzzle.size;
		boardElement.style.setProperty("--size", size);
		boardElement.innerHTML = "";
		cellElements = puzzle.black.map((black, index) => {
			const cell = document.createElement("div");
			cell.className = "cell";
			cell.dataset.index = index;
			cell.classList.toggle("black", black);
			cell.classList.toggle("given", !black && puzzle.givens[index] !== 0);
			cell.classList.toggle("last-col", index % size === size - 1);
			cell.classList.toggle("last-row", Math.floor(index / size) === size - 1);
			if (black && puzzle.clues[index]) {
				cell.textContent = puzzle.clues[index];
			}
			boardElement.append(cell);
			return cell;
		});
	}

	function renderPad() {
		padElement.innerHTML = "";
		padButtons = [];
		for (let value = 1; value <= puzzle.size; value++) {
			const button = document.createElement("button");
			button.type = "button";
			button.textContent = value;
			button.addEventListener("click", () => enter(value));
			padElement.append(button);
			padButtons.push(button);
		}
		const erase = document.createElement("button");
		erase.type = "button";
		erase.className = "erase";
		erase.textContent = "⌫";
		erase.setAttribute("aria-label", text("erase"));
		erase.addEventListener("click", () => enter(0));
		padElement.append(erase);
	}

	function renderNotes(cell, mask) {
		const grid = document.createElement("div");
		grid.className = "notes";
		for (let value = 1; value <= puzzle.size; value++) {
			const span = document.createElement("span");
			span.textContent = mask & (1 << value) ? value : "";
			grid.append(span);
		}
		cell.append(grid);
	}

	function lineValue(index) {
		return puzzle.black[index] ? puzzle.clues[index] : values[index];
	}

	function conflicts() {
		const size = puzzle.size;
		const result = new Set();
		for (let index = 0; index < values.length; index++) {
			if (puzzle.black[index] || values[index] === 0) {
				continue;
			}
			const row = Math.floor(index / size);
			const col = index % size;
			for (let k = 0; k < size; k++) {
				const inRow = row * size + k;
				const inCol = k * size + col;
				if ((inRow !== index && lineValue(inRow) === values[index]) || (inCol !== index && lineValue(inCol) === values[index])) {
					result.add(index);
				}
			}
		}
		for (const section of sections) {
			const sectionValues = section.map((index) => values[index]);
			if (sectionValues.every((value) => value !== 0) && Math.max(...sectionValues) - Math.min(...sectionValues) !== section.length - 1) {
				section.forEach((index) => result.add(index));
			}
		}
		return result;
	}

	function update() {
		const size = puzzle.size;
		const selectedValue = selected === null ? 0 : values[selected];
		const selectedRow = selected === null ? -1 : Math.floor(selected / size);
		const selectedCol = selected === null ? -1 : selected % size;
		const ownSections = selected === null ? new Set() : new Set(cellSections[selected].flatMap((section) => sections[section]));
		const wrong = conflicts();
		cellElements.forEach((cell, index) => {
			if (puzzle.black[index]) {
				return;
			}
			cell.textContent = "";
			if (values[index] !== 0) {
				cell.textContent = values[index];
			} else if (notes[index] !== 0) {
				renderNotes(cell, notes[index]);
			}
			const inLine = Math.floor(index / size) === selectedRow || index % size === selectedCol;
			cell.classList.toggle("selected", index === selected);
			cell.classList.toggle("peer", inLine && !ownSections.has(index));
			cell.classList.toggle("section", ownSections.has(index) && index !== selected);
			cell.classList.toggle("same", selectedValue !== 0 && index !== selected && values[index] === selectedValue);
			cell.classList.toggle("conflict", wrong.has(index));
		});
		padButtons.forEach((button, i) => {
			const count = values.filter((value) => value === i + 1).length + puzzle.clues.filter((value) => value === i + 1).length;
			button.classList.toggle("complete", count >= size);
		});
		const whites = puzzle.black.filter((black) => !black).length;
		const wasSolved = solved;
		solved = values.every((value, index) => puzzle.black[index] || value === puzzle.solution[index]);
		frame.progress(values.filter((value) => value !== 0).length + " / " + whites);
		frame.tool("undo", !solved && history.length > 0);
		frame.tool("notes", !solved, notesMode);
		frame.tool("hint", !solved);
		if (solved && !wasSolved) {
			selected = null;
			cellElements.forEach((cell) => cell.classList.remove("selected", "peer", "section", "same"));
			frame.finish({ won: true, cells: cellElements, columns: size, stats: [[text("hints"), hints]] });
		}
	}

	function snapshot() {
		return { values: [...values], notes: [...notes] };
	}

	function changed(before) {
		return values.some((value, index) => value !== before.values[index]) || notes.some((mask, index) => mask !== before.notes[index]);
	}

	function place(index, value) {
		const size = puzzle.size;
		values[index] = value;
		notes[index] = 0;
		if (value !== 0) {
			const row = Math.floor(index / size);
			const col = index % size;
			for (let k = 0; k < size; k++) {
				notes[row * size + k] &= ~(1 << value);
				notes[k * size + col] &= ~(1 << value);
			}
		}
	}

	function enter(value) {
		if (selected === null || solved || isGiven(selected)) {
			return;
		}
		const before = snapshot();
		if (value === 0) {
			place(selected, 0);
		} else if (notesMode) {
			if (values[selected] === 0) {
				notes[selected] ^= 1 << value;
			}
		} else {
			place(selected, values[selected] === value ? 0 : value);
		}
		if (changed(before)) {
			history.push(before);
			save();
		}
		update();
	}

	function giveHint() {
		const wrong = (index) => !puzzle.black[index] && values[index] !== puzzle.solution[index];
		let target = selected !== null && wrong(selected) ? selected : null;
		if (target === null) {
			const candidates = values.map((_, index) => index).filter(wrong);
			if (candidates.length === 0) {
				return;
			}
			target = candidates[Math.floor(Math.random() * candidates.length)];
		}
		history.push(snapshot());
		place(target, puzzle.solution[target]);
		hints++;
		selected = target;
		save();
		update();
		frame.pulse([cellElements[target]]);
	}

	function select(index) {
		if (!puzzle.black[index]) {
			selected = index;
			update();
		}
	}

	function move(dRow, dCol) {
		const size = puzzle.size;
		let row = selected === null ? 0 : Math.floor(selected / size);
		let col = selected === null ? -1 : selected % size;
		for (let step = 0; step < size * size; step++) {
			if (dCol !== 0 || selected === null) {
				col += dCol || 1;
				if (col < 0 || col >= size) {
					col = (col + size) % size;
					row = (row + (dCol < 0 ? -1 : 1) + size) % size;
				}
			} else {
				row = (row + dRow + size) % size;
			}
			if (!puzzle.black[row * size + col]) {
				select(row * size + col);
				return;
			}
		}
	}

	boardElement.addEventListener("click", (event) => {
		const cell = event.target.closest(".cell");
		if (cell && !solved) {
			select(Number(cell.dataset.index));
		}
	});

	document.addEventListener("keydown", (event) => {
		if (solved || event.ctrlKey || event.metaKey || event.altKey || document.querySelector("dialog[open]") || event.target.closest("input, select")) {
			return;
		}
		const moves = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
		if (event.key in moves) {
			move(...moves[event.key]);
		} else if (/^[1-9]$/.test(event.key) && Number(event.key) <= puzzle.size) {
			enter(Number(event.key));
		} else if (event.key === "Backspace" || event.key === "Delete" || event.key === "0") {
			enter(0);
		} else if (event.key === "n" || event.key === "N") {
			notesMode = !notesMode;
			update();
		} else {
			return;
		}
		event.preventDefault();
	});

	const frame = Kopfnuss.registerGame({
		levels: {
			easy: { de: "5×5, Zahlen 1 bis 5", en: "5×5, numbers 1 to 5" },
			medium: { de: "6×6, Zahlen 1 bis 6", en: "6×6, numbers 1 to 6" },
			hard: { de: "7×7, Zahlen 1 bis 7", en: "7×7, numbers 1 to 7" },
		},
		tools: ["undo", "notes", "hint"],
		rules: RULES,
		start,
		onTool(name) {
			if (name === "notes") {
				notesMode = !notesMode;
			} else if (name === "hint") {
				giveHint();
				return;
			} else {
				({ values, notes } = history.pop());
				save();
			}
			update();
		},
		onLanguage() {
			padElement.querySelector(".erase").setAttribute("aria-label", text("erase"));
		},
	});
})();
