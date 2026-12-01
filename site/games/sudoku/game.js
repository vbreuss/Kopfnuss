(function () {
	const LEVELS = {
		easy: { size: 4, givens: 6 },
		medium: { size: 6, givens: 14 },
		hard: { size: 9, givens: 34 },
		expert: { size: 9, givens: 24 },
	};
	const ANIMALS = ["🐶", "🐱", "🐭", "🐰", "🦊", "🐻", "🐼", "🐸", "🐵"];
	const STRINGS = {
		de: {
			hints: "Tipps",
			erase: "Löschen",
			wrong: "Diese Felder waren falsch und sind jetzt wieder leer.",
			wrongOne: "Dieses Feld war falsch und ist jetzt wieder leer.",
			lastBox: "In [diesem Kasten] ist nur noch dieses Feld frei. Hier fehlt noch {0}.",
			lastRow: "In [dieser Zeile] ist nur noch dieses Feld frei. Hier fehlt noch {0}.",
			lastColumn: "In [dieser Spalte] ist nur noch dieses Feld frei. Hier fehlt noch {0}.",
			onlyBox: "In [diesem Kasten] passt {0} nur hierher. In den anderen freien Feldern steht [{0}] schon in der Zeile oder Spalte.",
			onlyRow: "In [dieser Zeile] passt {0} nur hierher. In den anderen freien Feldern steht [{0}] schon in der Spalte oder im Kasten.",
			onlyColumn: "In [dieser Spalte] passt {0} nur hierher. In den anderen freien Feldern steht [{0}] schon in der Zeile oder im Kasten.",
			single: "Hier passt nur noch {0}. [Alle anderen Zeichen] stehen schon in dieser Zeile, Spalte oder diesem Kasten.",
			tryOut: "Probier es aus: Jedes andere Zeichen führt hier nach ein paar sicheren Zügen zu einem Widerspruch. Also gehört {0} hierher.",
			reveal: "Hier gehört {0} hin.",
		},
		en: {
			hints: "Hints",
			erase: "Erase",
			wrong: "These cells were wrong and are empty again.",
			wrongOne: "This cell was wrong and is empty again.",
			lastBox: "This is the only free cell left in [this box]. {0} is still missing here.",
			lastRow: "This is the only free cell left in [this row]. {0} is still missing here.",
			lastColumn: "This is the only free cell left in [this column]. {0} is still missing here.",
			onlyBox: "In [this box], {0} only fits here. In the other free cells, [{0}] is already in the row or column.",
			onlyRow: "In [this row], {0} only fits here. In the other free cells, [{0}] is already in the column or box.",
			onlyColumn: "In [this column], {0} only fits here. In the other free cells, [{0}] is already in the row or box.",
			single: "Only {0} fits here. [All other symbols] are already in this row, column or box.",
			tryOut: "Try it: every other symbol here leads to a contradiction after a few sure steps. So {0} goes here.",
			reveal: "{0} goes here.",
		},
	};
	const RULES = {
		de: {
			goal: "Füll das Gitter so, dass jedes Zeichen in jeder Zeile, jeder Spalte und jedem Kasten genau einmal vorkommt.",
			steps: [
				"Die dicken Linien teilen das Gitter in Kästen.",
				"Vorgegebene Felder sind fett und lassen sich nicht ändern.",
				"Kommt ein Zeichen doppelt vor, werden beide Felder rot umrandet.",
				"Jedes Rätsel hat genau eine Lösung, du musst also nie raten.",
			],
			controls: [
				"Tippe auf ein Feld und dann auf ein Zeichen unter dem Gitter.",
				"Mit Notizen merkst du dir mehrere Möglichkeiten in einem Feld.",
				"Mit der Tastatur: Ziffern, Pfeiltasten, Rücktaste zum Löschen und N für Notizen.",
				"Tipp macht falsche Felder leer oder füllt ein Feld, das du schon herausfinden kannst, und erklärt warum.",
			],
		},
		en: {
			goal: "Fill the grid so that every symbol appears exactly once in every row, every column and every box.",
			steps: [
				"The thick lines divide the grid into boxes.",
				"Given cells are bold and cannot be changed.",
				"If a symbol appears twice, both cells get a red border.",
				"Every puzzle has exactly one solution, so you never have to guess.",
			],
			controls: [
				"Tap a cell, then a symbol below the grid.",
				"Use notes to remember several options in one cell.",
				"With a keyboard: digits, arrow keys, Backspace to erase and N for notes.",
				"Hint clears wrong cells or fills in a cell you can already work out, and explains why.",
			],
		},
	};

	const boardElement = document.getElementById("board");
	const padElement = document.getElementById("pad");

	let puzzle = null;
	let peers = [];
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

	function symbol(value) {
		return frame.options.animals ? ANIMALS[value - 1] : String(value);
	}

	function start(saved) {
		if (saved) {
			({ puzzle, values, notes, history, hints } = saved);
		} else {
			const { size, givens } = LEVELS[frame.level];
			puzzle = generateSudoku(size, givens);
			values = [...puzzle.givens];
			notes = new Array(values.length).fill(0);
			history = [];
			hints = 0;
		}
		peers = sudokuPeers(puzzle.size);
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

	function renderBoard() {
		const size = puzzle.size;
		const [boxRows, boxCols] = sudokuBox(size);
		boardElement.style.setProperty("--size", size);
		boardElement.style.setProperty("--note-cols", boxCols);
		boardElement.innerHTML = "";
		cellElements = values.map((value, index) => {
			const row = Math.floor(index / size);
			const col = index % size;
			const cell = document.createElement("div");
			cell.className = "cell";
			cell.dataset.index = index;
			cell.classList.toggle("given", puzzle.givens[index] !== 0);
			cell.classList.toggle("box-right", col % boxCols === boxCols - 1 && col < size - 1);
			cell.classList.toggle("box-bottom", row % boxRows === boxRows - 1 && row < size - 1);
			cell.classList.toggle("last-col", col === size - 1);
			cell.classList.toggle("last-row", row === size - 1);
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
			button.textContent = symbol(value);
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
			span.textContent = mask & (1 << value) ? symbol(value) : "";
			grid.append(span);
		}
		cell.append(grid);
	}

	/** The solved grid for the start page, with the given symbols in bold. */
	function pictureSvg() {
		const size = puzzle.size;
		const [boxRows, boxCols] = sudokuBox(size);
		const width = size * 20;
		let thin = "";
		let thick = "";
		for (let k = 1; k < size; k++) {
			const across = "M0 " + k * 20 + "H" + width;
			const down = "M" + k * 20 + " 0V" + width;
			thin += (k % boxRows ? across : "") + (k % boxCols ? down : "");
			thick += (k % boxRows ? "" : across) + (k % boxCols ? "" : down);
		}
		return '<svg viewBox="-1.5 -1.5 ' + (width + 3) + " " + (width + 3) + '"><rect class="cell" width="' + width + '" height="' + width + '"/><path class="cell" d="' + thin + '"/><path class="frame" d="' + thick + '" stroke-width="2"/><rect class="frame" width="' + width + '" height="' + width + '" stroke-width="2.5"/><g font-size="13" font-weight="900" text-anchor="middle">'
			+ values.map((value, index) => '<text class="' + (puzzle.givens[index] ? "ink" : 'pick" font-weight="700') + '" x="' + (index % size * 20 + 10) + '" y="' + (Math.floor(index / size) * 20 + 14.5) + '">' + symbol(value) + "</text>").join("") + "</g></svg>";
	}

	function update() {
		const size = puzzle.size;
		const selectedValue = selected === null ? 0 : values[selected];
		const related = selected === null ? new Set() : new Set(peers[selected]);
		cellElements.forEach((cell, index) => {
			cell.textContent = "";
			if (values[index] !== 0) {
				cell.textContent = symbol(values[index]);
			} else if (notes[index] !== 0) {
				renderNotes(cell, notes[index]);
			}
			cell.classList.toggle("selected", index === selected);
			cell.classList.toggle("peer", related.has(index));
			cell.classList.toggle("same", selectedValue !== 0 && index !== selected && values[index] === selectedValue);
			cell.classList.toggle("conflict", values[index] !== 0 && peers[index].some((peer) => values[peer] === values[index]));
		});
		padButtons.forEach((button, i) => button.classList.toggle("complete", values.filter((value) => value === i + 1).length >= size));
		const wasSolved = solved;
		solved = values.every((value, index) => value === puzzle.solution[index]);
		frame.progress(values.filter((value) => value !== 0).length + " / " + values.length);
		frame.tool("undo", !solved && history.length > 0);
		frame.tool("notes", !solved, notesMode);
		frame.tool("hint", !solved);
		if (solved && !wasSolved) {
			selected = null;
			cellElements.forEach((cell) => cell.classList.remove("selected", "peer", "same"));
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
		values[index] = value;
		notes[index] = 0;
		if (value !== 0) {
			for (const peer of peers[index]) {
				notes[peer] &= ~(1 << value);
			}
		}
	}

	function enter(value) {
		if (selected === null || solved || puzzle.givens[selected] !== 0) {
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
		const wrong = values.map((value, index) => value !== 0 && value !== puzzle.solution[index] ? index : -1).filter((index) => index >= 0);
		let message;
		let refs = [];
		if (wrong.length > 0) {
			wrong.forEach((index) => place(index, 0));
			message = text(wrong.length === 1 ? "wrongOne" : "wrong");
		} else {
			const empty = values.findIndex((value) => value === 0);
			const hint = sudokuHint(puzzle.size, values, peers) || { index: empty, value: puzzle.solution[empty], reason: "reveal", refs: [] };
			place(hint.index, hint.value);
			selected = hint.index;
			message = text(hint.reason, symbol(hint.value));
			refs = hint.refs;
		}
		history.push(before);
		hints++;
		save();
		update();
		frame.hint(values.map((value, index) => value !== before.values[index] ? cellElements[index] : null), message, refs.map((group) => group.map((index) => cellElements[index])));
	}

	function select(index) {
		selected = index;
		update();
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
		const size = puzzle.size;
		const moves = { ArrowUp: -size, ArrowDown: size, ArrowLeft: -1, ArrowRight: 1 };
		if (event.key in moves) {
			const from = selected ?? 0;
			const row = Math.floor(from / size);
			const col = from % size;
			const next = event.key === "ArrowLeft" || event.key === "ArrowRight"
				? row * size + (col + moves[event.key] + size) % size
				: ((row + moves[event.key] / size + size) % size) * size + col;
			select(selected === null ? 0 : next);
		} else if (/^[1-9]$/.test(event.key) && Number(event.key) <= size) {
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
			easy: { de: "4×4", en: "4×4" },
			medium: { de: "6×6", en: "6×6" },
			hard: { de: "9×9", en: "9×9" },
			expert: { de: "9×9 mit sehr wenigen Vorgaben, manchmal musst du etwas ausprobieren", en: "9×9 with very few givens, sometimes you need to try something out" },
		},
		options: [
			{
				id: "animals",
				type: "toggle",
				default: false,
				label: { de: "Tiere statt Zahlen", en: "Animals instead of numbers" },
				help: {
					de: "Zeigt Tiere wie 🐶 und 🐱 statt der Zahlen 1 bis 9.",
					en: "Shows animals like 🐶 and 🐱 instead of the numbers 1 to 9.",
				},
			},
		],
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
