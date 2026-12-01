(function () {
	const LEVELS = { easy: [6, false, 0.4], medium: [6, false], hard: [8, false], expert: [10, true] };
	const SYMBOLS = [
		"",
		'<svg class="fire" viewBox="0 0 24 24" aria-hidden="true"><path class="outer" d="M12 1.8c.6 3.6 3.4 5.4 5 8.2 2 3.4 1.6 7.6-1.2 10.1-2.1 1.9-5.5 2.2-7.9.7C4.6 18.5 3.9 14.4 6 11c.6 1.7 1.6 2.8 3 3.2-.9-4.6.4-9.5 3-12.4z"/><path class="inner" d="M12.4 11.5c.4 2 2.6 2.9 2.6 5.4a3 3 0 0 1-6 0c0-1.4.7-2.4 1.6-3.2.1.8.5 1.3 1 1.5-.2-1.4.2-2.7.8-3.7z"/></svg>',
		'<svg class="ice" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5v19M9.2 4.2 12 7l2.8-2.8M9.2 19.8 12 17l2.8 2.8"/><path d="M12 2.5v19M9.2 4.2 12 7l2.8-2.8M9.2 19.8 12 17l2.8 2.8" transform="rotate(60 12 12)"/><path d="M12 2.5v19M9.2 4.2 12 7l2.8-2.8M9.2 19.8 12 17l2.8 2.8" transform="rotate(120 12 12)"/></svg>',
	];
	const SIGNS = {
		same: '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.8 3.7h4.4M2.8 6.3h4.4"/></svg>',
		different: '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M3.2 3.2l3.6 3.6M6.8 3.2l-3.6 3.6"/></svg>',
	};
	const STRINGS = {
		de: {
			cells: "Felder",
			cellsTitle: "Felder",
			hints: "Tipps",
			values: ["", "Feuer", "Eis"],
			wrong: "Diese Felder waren falsch und sind jetzt wieder leer.",
			wrongOne: "Dieses Feld war falsch und ist jetzt wieder leer.",
			equal: "[Das =] verlangt auf [beiden Seiten] dasselbe. Hier kommt also {0} hin.",
			opposite: "[Das ×] verlangt [zwei verschiedene]. Hier kommt also {0} hin.",
			pair: "Mehr als zwei gleiche nebeneinander sind nicht erlaubt. Neben [diese zwei] kommt also {0}.",
			gap: "Zwischen [zwei gleichen] muss das andere stehen, sonst wären es drei nebeneinander. Hier kommt also {0} hin.",
			fullRow: "[Diese Zeile] ist schon zur Hälfte [{1}]. Hier kommt also {0} hin.",
			fullColumn: "[Diese Spalte] ist schon zur Hälfte [{1}]. Hier kommt also {0} hin.",
			tryOut: "Probier es aus: Mit {1} hier stünden bald drei gleiche nebeneinander oder zu viel von einem in einer Reihe. Hier kommt also {0} hin.",
			reveal: "Dieses Feld bekommt {0}.",
		},
		en: {
			cells: "cells",
			cellsTitle: "Cells",
			hints: "Hints",
			values: ["", "fire", "ice"],
			wrong: "These cells were wrong and are empty again.",
			wrongOne: "This cell was wrong and is empty again.",
			equal: "[The =] needs the same on [both sides], so {0} goes here.",
			opposite: "[The ×] needs [two different ones], so {0} goes here.",
			pair: "No more than two of a kind may sit side by side, so {0} goes next to [these two].",
			gap: "Between [two of a kind] goes the other one, or there would be three in a row. So {0} goes here.",
			fullRow: "[This row] is already half [{1}], so {0} goes here.",
			fullColumn: "[This column] is already half [{1}], so {0} goes here.",
			tryOut: "Try it: with {1} here, you'd soon get three in a row or too much of one in a line. So {0} goes here.",
			reveal: "This cell gets {0}.",
		},
	};
	const RULES = {
		de: {
			goal: "Fülle das Brett mit Feuer und Eis, halbe-halbe in jeder Zeile und Spalte.",
			steps: [
				"Jede Zeile und jede Spalte hat gleich viel Feuer wie Eis.",
				"Höchstens zwei gleiche dürfen nebeneinander stehen, waagrecht oder senkrecht.",
				"= zwischen zwei Feldern heißt gleich, × heißt verschieden.",
				"Was nicht zusammenpasst, wird rot umrandet.",
			],
			controls: [
				"Tippe einmal für Feuer, zweimal für Eis und ein drittes Mal zum Löschen. Mit der Maus setzt die rechte Taste gleich Eis und löscht es wieder.",
				"Die grauen Felder sind vorgegeben und bleiben, wie sie sind.",
				"Tipp macht falsche Felder leer oder setzt ein Feld, das du schon herausfinden kannst, und erklärt warum.",
			],
		},
		en: {
			goal: "Fill the board with fire and ice, half and half in every row and column.",
			steps: [
				"Every row and every column has as much fire as ice.",
				"No more than two of a kind may sit side by side, across or down.",
				"= between two cells means the same, × means different.",
				"Whatever doesn't fit gets a red border.",
			],
			controls: [
				"Tap once for fire, twice for ice and a third time to clear. With a mouse, the right button puts ice straight away and clears it again.",
				"The gray cells are given and stay as they are.",
				"Hint clears wrong cells or fills in a cell you can already work out, and explains why.",
			],
		},
	};

	const boardElement = document.getElementById("board");

	let puzzle = null;
	let cells = [];
	let history = [];
	let hints = 0;
	let solved = false;
	let cellElements = [];
	let signElements = [];

	function text(key, value) {
		const values = STRINGS[Kopfnuss.language].values;
		return STRINGS[Kopfnuss.language][key].replaceAll("{0}", values[value]).replaceAll("{1}", values[3 - value]);
	}

	function start(saved) {
		if (saved) {
			({ puzzle, cells, history, hints } = saved);
		} else {
			const [size, tryOut, keep] = LEVELS[frame.level];
			puzzle = generateHalves(size, tryOut, keep);
			cells = [...puzzle.givens];
			history = [];
			hints = 0;
		}
		solved = false;
		renderBoard();
		update();
	}

	function save() {
		frame.save({ puzzle, cells, history, hints });
	}

	function renderBoard() {
		const { size, givens, signs } = puzzle;
		boardElement.style.setProperty("--size", size);
		boardElement.innerHTML = "";
		cellElements = givens.map((given, index) => {
			const cell = document.createElement("div");
			cell.className = "cell";
			cell.classList.toggle("given", given > 0);
			cell.dataset.index = index;
			boardElement.append(cell);
			return cell;
		});
		signElements = signs.map(({ a, b, same }) => {
			const sign = document.createElement("span");
			sign.className = "sign";
			sign.innerHTML = same ? SIGNS.same : SIGNS.different;
			const across = b === a + 1;
			sign.style.left = ((a % size + (across ? 1 : 0.5)) / size * 100) + "%";
			sign.style.top = ((Math.floor(a / size) + (across ? 0.5 : 1)) / size * 100) + "%";
			boardElement.append(sign);
			return sign;
		});
	}

	/** The solved board for the start page, with the given cells shaded and the = and × signs. */
	function pictureSvg() {
		const { size, givens, signs } = puzzle;
		const width = size * 20;
		const define = (value, look) => SYMBOLS[value].replace(/<svg class="(\w+)"/, '<symbol id="fire-and-ice-$1"' + look).replace('class="inner"', 'style="fill:var(--orange)"').replace("</svg>", "</symbol>");
		const square = (index) => "M" + index % size * 20 + " " + Math.floor(index / size) * 20 + "h20v20h-20z";
		let lines = "";
		for (let k = 1; k < size; k++) {
			lines += "M0 " + k * 20 + "H" + width + "M" + k * 20 + " 0V" + width;
		}
		let marks = "";
		const circles = signs.map(({ a, b, same }) => {
			const across = b === a + 1;
			const x = (a % size + (across ? 1 : 0.5)) * 20;
			const y = (Math.floor(a / size) + (across ? 0.5 : 1)) * 20;
			marks += same ? "M" + (x - 2.2) + " " + (y - 1.3) + "h4.4m-4.4 2.6h4.4" : "M" + (x - 1.8) + " " + (y - 1.8) + "l3.6 3.6m0-3.6l-3.6 3.6";
			return '<circle cx="' + x + '" cy="' + y + '" r="4.5"/>';
		}).join("");
		return '<svg viewBox="-1.5 -1.5 ' + (width + 3) + " " + (width + 3) + '"><defs>' + define(FIRE, ' style="fill:var(--red)"') + define(ICE, ' fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--cyan)"') + "</defs>"
			+ '<rect class="cell" width="' + width + '" height="' + width + '"/><path class="ink" fill-opacity="0.08" d="' + givens.map((given, index) => given ? square(index) : "").join("") + '"/><path class="cell" d="' + lines + '"/><rect class="frame" width="' + width + '" height="' + width + '" stroke-width="2.5"/>'
			+ cells.map((value, index) => '<use href="#fire-and-ice-' + (value === FIRE ? "fire" : "ice") + '" x="' + (index % size * 20 + 4) + '" y="' + (Math.floor(index / size) * 20 + 4) + '" width="12" height="12"/>').join("")
			+ '<g class="cell" stroke-width="1.5">' + circles + '</g><path class="frame" stroke-width="1.3" stroke-linecap="round" d="' + marks + '"/></svg>';
	}

	function conflicts() {
		const { size, signs } = puzzle;
		const cellSet = new Set();
		const signSet = new Set();
		for (const { cells: line } of halvesLines(size)) {
			for (const value of [FIRE, ICE]) {
				const matching = line.filter((index) => cells[index] === value);
				if (matching.length > size / 2) {
					matching.forEach((index) => cellSet.add(index));
				}
			}
			for (let i = 2; i < size; i++) {
				const value = cells[line[i]];
				if (value && value === cells[line[i - 1]] && value === cells[line[i - 2]]) {
					[line[i - 2], line[i - 1], line[i]].forEach((index) => cellSet.add(index));
				}
			}
		}
		signs.forEach(({ a, b, same }, i) => {
			if (cells[a] && cells[b] && (cells[a] === cells[b]) !== same) {
				signSet.add(i);
				cellSet.add(a);
				cellSet.add(b);
			}
		});
		return { cellSet, signSet };
	}

	function update() {
		const { cellSet, signSet } = conflicts();
		cellElements.forEach((cell, index) => {
			cell.innerHTML = SYMBOLS[cells[index]];
			cell.classList.toggle("conflict", cellSet.has(index));
		});
		signElements.forEach((sign, i) => sign.classList.toggle("conflict", signSet.has(i)));
		const filled = cells.filter(Boolean).length;
		const wasSolved = solved;
		solved = filled === cells.length && cellSet.size === 0;
		frame.progress(filled + " / " + cells.length + " " + STRINGS[Kopfnuss.language].cells);
		frame.tool("undo", !solved && history.length > 0);
		frame.tool("reset", !solved && cells.some((value, index) => value !== puzzle.givens[index]));
		frame.tool("hint", !solved);
		if (solved && !wasSolved) {
			frame.finish({ won: true, cells: cellElements, columns: puzzle.size, stats: [[STRINGS[Kopfnuss.language].cellsTitle, cells.length], [STRINGS[Kopfnuss.language].hints, hints]], picture: pictureSvg() });
		}
	}

	function completedLines(before) {
		const { size } = puzzle;
		const { cellSet } = conflicts();
		return halvesLines(size)
			.map(({ cells: line }) => line)
			.filter((line) => line.every((index) => cells[index]) && !line.every((index) => before[index]) && !line.some((index) => cellSet.has(index)))
			.flat();
	}

	function giveHint() {
		const { size, solution, signs } = puzzle;
		const before = [...cells];
		const wrong = cells.map((value, index) => value && value !== solution[index] ? index : -1).filter((index) => index >= 0);
		let message;
		let refs = [];
		if (wrong.length > 0) {
			wrong.forEach((index) => {
				cells[index] = 0;
			});
			message = STRINGS[Kopfnuss.language][wrong.length === 1 ? "wrongOne" : "wrong"];
		} else {
			const hint = halvesHint(size, signs, cells) || reveal();
			cells[hint.index] = hint.value;
			message = text(hint.reason, hint.value);
			refs = hint.refs.map((group) => group.map((index) => cellElements[index]));
			if (hint.sign !== undefined) {
				refs.unshift([signElements[hint.sign]]);
			}
		}
		history.push(before);
		hints++;
		save();
		update();
		frame.hint(cells.map((value, index) => value !== before[index] ? cellElements[index] : null), message, refs);
	}

	function reveal() {
		const index = cells.findIndex((value) => !value);
		return { index, value: puzzle.solution[index], reason: "reveal", refs: [] };
	}

	function play(event, next) {
		const cell = event.target.closest(".cell");
		if (!cell || solved) {
			return;
		}
		const index = Number(cell.dataset.index);
		if (puzzle.givens[index]) {
			return;
		}
		const before = [...cells];
		history.push(before);
		cells[index] = next(cells[index]);
		save();
		update();
		const lines = completedLines(before);
		if (lines.length > 0 && !solved) {
			frame.pulse(lines.map((i) => cellElements[i]));
		}
	}

	boardElement.addEventListener("click", (event) => play(event, (value) => (value + 1) % 3));

	boardElement.addEventListener("contextmenu", (event) => {
		event.preventDefault();
		play(event, (value) => value === ICE ? 0 : ICE);
	});

	const frame = Kopfnuss.registerGame({
		levels: {
			easy: { de: "6×6, viele Felder sind schon da", en: "6×6, many cells are already there" },
			medium: { de: "6×6", en: "6×6" },
			hard: { de: "8×8", en: "8×8" },
			expert: { de: "10×10, manchmal musst du etwas ausprobieren", en: "10×10, sometimes you need to try something out" },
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
				history.push([...cells]);
				cells = [...puzzle.givens];
			}
			save();
			update();
		},
		onLanguage: update,
	});
})();
