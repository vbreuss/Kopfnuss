(function () {
	const LEVELS = {
		easy: { size: 5, density: 0.2, givens: 6 },
		medium: { size: 7, density: 0.24, givens: 9 },
		hard: { size: 9, density: 0.34, givens: 13 },
	};
	const STRINGS = {
		de: {
			hints: "Tipps",
			erase: "Löschen",
			wrong: "Diese Felder waren falsch und sind jetzt wieder leer.",
			wrongOne: "Dieses Feld war falsch und ist jetzt wieder leer.",
			single: "Hier passt nur noch die {0}. [Alle anderen Zahlen] stehen schon in dieser Zeile oder Spalte.",
			sure: "[Dieser Abschnitt] braucht sicher die {0}, egal wo seine Reihe anfängt. Und die {0} passt nur in dieses Feld.",
			run: "Hier passt nur noch die {0}. Andere Zahlen stehen schon in Zeile oder Spalte, würden eine Lücke in [seine Abschnitte] reißen oder werden von einem anderen Abschnitt gebraucht.",
			tryOut: "Probier es aus: Jede andere Zahl führt hier nach ein paar sicheren Zügen zu einem Widerspruch. Also gehört die {0} hierher.",
			reveal: "Hier gehört die {0} hin.",
		},
		en: {
			hints: "Hints",
			erase: "Erase",
			wrong: "These cells were wrong and are empty again.",
			wrongOne: "This cell was wrong and is empty again.",
			single: "Only {0} fits here. [All other numbers] are already in this row or column.",
			sure: "[This section] surely needs a {0}, wherever its run starts. And {0} only fits in this cell.",
			run: "Only {0} fits here. Other numbers are already in the row or column, would leave a gap in [its sections], or are needed by another section.",
			tryOut: "Try it: every other number here leads to a contradiction after a few sure steps. So {0} goes here.",
			reveal: "{0} goes here.",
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
				"Tipp macht falsche Felder leer oder füllt ein Feld, das du schon herausfinden kannst, und erklärt warum.",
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
				"Hint clears wrong cells or fills in a cell you can already work out, and explains why.",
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

	function text(key, value) {
		return STRINGS[Kopfnuss.language][key].replaceAll("{0}", value);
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

	/** The solved grid for the start page, with the black cells and their clues. */
	function pictureSvg() {
		const size = puzzle.size;
		const width = size * 20;
		let lines = "";
		for (let k = 1; k < size; k++) {
			lines += "M0 " + k * 20 + "H" + width + "M" + k * 20 + " 0V" + width;
		}
		const at = (index) => ' x="' + (index % size * 20 + 10) + '" y="' + (Math.floor(index / size) * 20 + 14.5) + '"';
		const black = puzzle.black.map((isBlack, index) => isBlack ? "M" + index % size * 20 + " " + Math.floor(index / size) * 20 + "h20v20h-20z" : "").join("");
		const numbers = puzzle.black.map((isBlack, index) => isBlack
			? puzzle.clues[index] ? '<text class="block-text"' + at(index) + ">" + puzzle.clues[index] + "</text>" : ""
			: '<text class="' + (puzzle.givens[index] ? "ink" : 'pick" font-weight="700') + '"' + at(index) + ">" + values[index] + "</text>").join("");
		return '<svg viewBox="-1.5 -1.5 ' + (width + 3) + " " + (width + 3) + '"><rect class="cell" width="' + width + '" height="' + width + '"/><path class="cell" d="' + lines + '"/><path class="block" d="' + black + '"/><rect class="frame" width="' + width + '" height="' + width + '" stroke-width="2.5"/><g font-size="13" font-weight="900" text-anchor="middle">' + numbers + "</g></svg>";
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
			frame.finish({ won: true, cells: cellElements, columns: size, stats: [[text("hints"), hints]], picture: pictureSvg() });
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
		const before = snapshot();
		const wrong = values.map((value, index) => !puzzle.black[index] && value !== 0 && value !== puzzle.solution[index] ? index : -1).filter((index) => index >= 0);
		let message;
		let refs = [];
		if (wrong.length > 0) {
			wrong.forEach((index) => place(index, 0));
			message = text(wrong.length === 1 ? "wrongOne" : "wrong");
		} else {
			const empty = values.findIndex((value, index) => !puzzle.black[index] && value === 0);
			const hint = lueckenlosHint(puzzle.size, puzzle.black, puzzle.clues, values) || { index: empty, value: puzzle.solution[empty], reason: "reveal", refs: [] };
			place(hint.index, hint.value);
			selected = hint.index;
			message = text(hint.reason, hint.value);
			refs = hint.refs;
		}
		history.push(before);
		hints++;
		save();
		update();
		frame.hint(values.map((value, index) => value !== before.values[index] ? cellElements[index] : null), message, refs.map((group) => group.map((index) => cellElements[index])));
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
			medium: { de: "7×7, Zahlen 1 bis 7", en: "7×7, numbers 1 to 7" },
			hard: { de: "9×9, Zahlen 1 bis 9", en: "9×9, numbers 1 to 9" },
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
