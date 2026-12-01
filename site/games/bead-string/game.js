(function () {
	const MAX_LENGTHS = { easy: 8, medium: 10, hard: 12 };
	const SVG = "http://www.w3.org/2000/svg";
	const STRINGS = {
		de: {
			strings: "Schnüre",
			beads: "Perlen",
			picture: "Bild",
			hints: "Tipps",
			mismatch: "Eine Schnur mit {0} Perlen endet bei einer gleichen {0} in derselben Farbe.",
			short: "Diese Schnur hat {1} Perlen, die {0} braucht aber {0} Perlen.",
			drag: "Zieh von dieser {0} über die Felder zur anderen {0} in derselben Farbe.",
			wrong: "Diese Schnüre waren falsch und sind jetzt weg.",
			wrongOne: "Diese Schnur war falsch und ist jetzt weg.",
			onlyPath: "[Diese {0}] kann nur noch auf einem Weg mit [der anderen {0}] verbunden werden.",
			blocks: "Jeder andere Weg [dieser {0}] würde [einer anderen Zahl] den letzten Weg versperren.",
			single: "Eine 1 ist eine Schnur aus einer einzigen Perle.",
			reveal: "Diese Schnur gehört zur Lösung.",
		},
		en: {
			strings: "strings",
			beads: "beads",
			picture: "Picture",
			hints: "Hints",
			mismatch: "A string of {0} beads ends at a matching {0} in the same color.",
			short: "This string has {1} beads, but the {0} needs {0} beads.",
			drag: "Drag from this {0} across the cells to the other {0} of the same color.",
			wrong: "These strings were wrong and are gone now.",
			wrongOne: "This string was wrong and is gone now.",
			onlyPath: "[This {0}] can only be connected to [the other {0}] in one way now.",
			blocks: "Any other way for [this {0}] would block the last way for [another number].",
			single: "A 1 is a string of a single bead.",
			reveal: "This string is part of the solution.",
		},
	};
	const RULES = {
		de: {
			goal: "Verbinde gleiche Zahlen mit Perlenschnüren, dann erscheint ein Bild.",
			steps: [
				"Eine Schnur verbindet zwei gleiche Zahlen in derselben Farbe.",
				"Die Zahl sagt, wie viele Felder die Schnur lang ist, beide Zahlen mitgezählt.",
				"Schnüre laufen waagrecht und senkrecht und kreuzen sich nicht.",
				"Felder mit Punkt gehören nicht zum Bild, dort läuft keine Schnur durch.",
				"Eine 1 ist eine einzelne Perle.",
				"Jedes Rätsel hat genau eine Lösung.",
			],
			controls: [
				"Zieh von einer Zahl über die Felder zur passenden Zahl.",
				"Tippe auf eine 1, um sie zu setzen, und auf eine Schnur, um sie zu entfernen.",
				"Tipp entfernt falsche Schnüre oder legt eine Schnur, die du schon herausfinden kannst, und erklärt warum.",
			],
		},
		en: {
			goal: "Connect matching numbers with strings of beads, and a picture appears.",
			steps: [
				"A string connects two equal numbers of the same color.",
				"The number tells how many cells long the string is, both numbers included.",
				"Strings run across and down and never cross.",
				"Cells with a dot are not part of the picture, and no string runs through them.",
				"A 1 is a single bead.",
				"Every puzzle has exactly one solution.",
			],
			controls: [
				"Drag from a number across the cells to its matching number.",
				"Tap a 1 to place it, and tap a string to remove it.",
				"Hint removes wrong strings or places a string you can already work out, and explains why.",
			],
		},
	};

	const boardElement = document.getElementById("board");

	let picture = null;
	let size = 0;
	let colors = [];
	let clues = [];
	let solution = [];
	let walls = [];
	let strings = [];
	let history = [];
	let hints = 0;
	let solved = false;
	let draft = null;
	let removedOnTap = false;
	let cellElements = [];
	let clueAt = new Map();
	let lineLayer = null;

	function text(key, value) {
		return STRINGS[Kopfnuss.language][key].replaceAll("{0}", value);
	}

	function colorsOf(p) {
		return p.rows.join("").split("").map((c) => c === "." ? null : c);
	}

	function singlePixels(p) {
		const cells = colorsOf(p);
		return cells.filter((color, index) => color && chainNeighbors(p.rows.length, index).every((n) => cells[n] !== color)).length;
	}

	function newPuzzle() {
		const fitting = PICTURES[frame.level].filter((p) => singlePixels(p) <= 1);
		const [id, ...steps] = (frame.linked || "").split(".");
		const linked = fitting.find((p) => p.id === id);
		if (linked) {
			picture = linked;
		} else {
			const pool = frame.daily ? fitting : unseenPictures(fitting);
			picture = pool[Math.floor(Math.random() * pool.length)];
		}
		frame.share(picture.id);
		const generated = generateChains(picture.rows.length, colorsOf(picture), MAX_LENGTHS[frame.level], 1000, linked && steps.length === 2 ? steps.map((step) => parseInt(step, 36)) : null);
		({ clues, chains: solution, walls } = generated);
		frame.share([picture.id, ...generated.steps.map((step) => step.toString(36))].join("."));
	}

	function start(saved) {
		if (saved) {
			picture = PICTURES[frame.level].find((p) => p.id === saved.pictureId);
			if (!picture) {
				return false;
			}
			({ clues, solution, walls = [], strings, history, hints } = saved);
		} else {
			newPuzzle();
			markPictureSeen(picture.id);
			strings = [];
			history = [];
			hints = 0;
		}
		size = picture.rows.length;
		colors = colorsOf(picture);
		clueAt = new Map(clues.map((clue, index) => [clue.cell, index]));
		draft = null;
		solved = false;
		renderBoard();
		update();
	}

	function save() {
		frame.save({ pictureId: picture.id, clues, solution, walls, strings, history, hints });
	}

	function textColor(hex) {
		const value = parseInt(hex.slice(1), 16);
		const luminance = (0.299 * (value >> 16) + 0.587 * ((value >> 8) & 255) + 0.114 * (value & 255)) / 255;
		return luminance > 0.6 ? "#1f2937" : "#ffffff";
	}

	function renderBoard() {
		boardElement.style.setProperty("--size", size);
		boardElement.classList.remove("revealed");
		boardElement.innerHTML = "";
		cellElements = colors.map((_, index) => {
			const cell = document.createElement("div");
			cell.className = walls.includes(index) ? "cell wall" : "cell";
			cell.dataset.index = index;
			if (clueAt.has(index)) {
				const clue = clues[clueAt.get(index)];
				const number = document.createElement("span");
				number.className = "number";
				number.textContent = clue.value;
				number.style.background = PALETTE[clue.color];
				number.style.color = textColor(PALETTE[clue.color]);
				cell.append(number);
			}
			boardElement.append(cell);
			return cell;
		});
		const svg = document.createElementNS(SVG, "svg");
		svg.setAttribute("viewBox", "0 0 " + size + " " + size);
		svg.classList.add("lines");
		lineLayer = svg;
		boardElement.append(svg);
	}

	function point(index) {
		return (index % size + 0.5) + "," + (Math.floor(index / size) + 0.5);
	}

	/** The picture the strings uncover, for the start page, one path per color. */
	function pictureSvg() {
		const paths = {};
		colors.forEach((c, index) => {
			if (c) {
				paths[c] = (paths[c] || "") + "M" + index % size + " " + Math.floor(index / size) + "h1v1h-1z";
			}
		});
		return '<svg viewBox="-0.5 -0.5 ' + (size + 1) + " " + (size + 1) + '" shape-rendering="crispEdges"><rect class="picture" width="' + size + '" height="' + size + '" stroke-width="0.15"/>'
			+ Object.entries(paths).map(([c, d]) => '<path fill="' + PALETTE[c] + '" d="' + d + '"/>').join("") + "</svg>";
	}

	function update() {
		const owner = new Map();
		strings.forEach((string, s) => string.forEach((cell) => owner.set(cell, s)));
		cellElements.forEach((cell, index) => {
			const s = owner.get(index);
			cell.style.background = s === undefined ? "" : PALETTE[colors[strings[s][0]]];
			cell.classList.toggle("drafted", Boolean(draft && draft.includes(index)));
		});
		lineLayer.innerHTML = "";
		for (const string of strings) {
			if (string.length > 1) {
				const line = document.createElementNS(SVG, "polyline");
				line.setAttribute("points", string.map(point).join(" "));
				lineLayer.append(line);
			}
		}
		if (draft && draft.length > 1) {
			const line = document.createElementNS(SVG, "polyline");
			line.setAttribute("class", "draft");
			line.setAttribute("points", draft.map(point).join(" "));
			lineLayer.append(line);
		}
		const covered = clues.filter((clue) => owner.has(clue.cell)).length;
		const wasSolved = solved;
		solved = covered === clues.length;
		frame.progress(draft ? draft.length + " / " + clues[clueAt.get(draft[0])].value + " " + text("beads") : strings.length + " / " + solution.length + " " + text("strings"));
		frame.tool("undo", !solved && history.length > 0);
		frame.tool("reset", !solved && strings.length > 0);
		frame.tool("hint", !solved);
		if (solved && !wasSolved) {
			boardElement.classList.add("revealed");
			frame.finish({
				won: true,
				cells: cellElements,
				columns: size,
				stats: [[text("picture"), picture.name[Kopfnuss.language]], [text("hints"), hints]],
				picture: pictureSvg(),
			});
		}
	}

	function stringAt(cell) {
		return strings.findIndex((string) => string.includes(cell));
	}

	function commit(next) {
		history.push(strings.map((string) => [...string]));
		strings = next;
		save();
	}

	function adjacent(a, b) {
		return Math.abs(Math.floor(a / size) - Math.floor(b / size)) + Math.abs(a % size - b % size) === 1;
	}

	function canExtend(cell) {
		const start = clues[clueAt.get(draft[0])];
		const last = draft[draft.length - 1];
		if (draft.length >= start.value || (draft.length > 1 && clueAt.has(last)) || !adjacent(last, cell) || draft.includes(cell) || stringAt(cell) >= 0 || walls.includes(cell)) {
			return false;
		}
		if (!clueAt.has(cell)) {
			return draft.length + 1 < start.value;
		}
		return true;
	}

	function moveTo(target) {
		const position = draft.indexOf(target);
		if (position >= 0) {
			draft.length = position + 1;
			return;
		}
		while (draft[draft.length - 1] !== target) {
			const last = draft[draft.length - 1];
			const rowDiff = Math.floor(target / size) - Math.floor(last / size);
			const colDiff = target % size - last % size;
			const step = Math.abs(rowDiff) >= Math.abs(colDiff) ? Math.sign(rowDiff) * size : Math.sign(colDiff);
			if (!canExtend(last + step)) {
				return;
			}
			draft.push(last + step);
		}
	}

	function finishDraft() {
		const start = clues[clueAt.get(draft[0])];
		const end = draft[draft.length - 1];
		const endClue = clueAt.has(end) ? clues[clueAt.get(end)] : null;
		if (draft.length === start.value && end !== draft[0] && endClue && endClue.value === start.value && endClue.color === start.color) {
			commit([...strings, [...draft]]);
		} else if (draft.length > 1 && draft.length < start.value && (!endClue || (endClue.value === start.value && endClue.color === start.color))) {
			frame.message(text("short", start.value).replace("{1}", draft.length));
		} else if (draft.length > 1) {
			frame.message(text("mismatch", start.value));
		} else if (!removedOnTap) {
			frame.message(text("drag", start.value));
		}
		draft = null;
		update();
	}

	function giveHint() {
		const correct = new Set(solution.map(chainKey));
		const wrong = strings.filter((string) => !correct.has(chainKey(string)));
		let changed;
		let message;
		let refs = [];
		if (wrong.length > 0) {
			commit(strings.filter((string) => correct.has(chainKey(string))));
			changed = wrong.flat();
			message = text(wrong.length === 1 ? "wrongOne" : "wrong");
		} else {
			const placed = new Set(strings.map(chainKey));
			const hint = chainsHint(size, clues, walls, strings) || { path: solution.find((chain) => !placed.has(chainKey(chain))), reason: "reveal", refs: [] };
			commit([...strings, [...hint.path]]);
			changed = hint.path;
			message = text(hint.reason, hint.value);
			refs = hint.refs.map((group) => group.map((cell) => cellElements[cell].querySelector(".number")));
		}
		hints++;
		save();
		update();
		frame.hint(changed.map((cell) => cellElements[cell]), message, refs);
	}

	function cellAt(x, y) {
		const element = document.elementFromPoint(x, y);
		const cell = element && element.closest(".cell");
		return cell && boardElement.contains(cell) ? Number(cell.dataset.index) : null;
	}

	boardElement.addEventListener("pointerdown", (event) => {
		const cell = cellAt(event.clientX, event.clientY);
		if (cell === null || solved) {
			return;
		}
		event.preventDefault();
		const existing = stringAt(cell);
		removedOnTap = existing >= 0;
		if (existing >= 0) {
			commit(strings.filter((_, s) => s !== existing));
			if (!clueAt.has(cell) || clues[clueAt.get(cell)].value === 1) {
				update();
				return;
			}
		}
		if (!clueAt.has(cell)) {
			return;
		}
		if (clues[clueAt.get(cell)].value === 1) {
			commit([...strings, [cell]]);
			update();
			return;
		}
		boardElement.setPointerCapture(event.pointerId);
		draft = [cell];
		update();
	});

	boardElement.addEventListener("pointermove", (event) => {
		if (!draft) {
			return;
		}
		const cell = cellAt(event.clientX, event.clientY);
		if (cell !== null && cell !== draft[draft.length - 1]) {
			moveTo(cell);
			update();
		}
	});

	boardElement.addEventListener("pointerup", () => {
		if (draft) {
			finishDraft();
		}
	});

	boardElement.addEventListener("pointercancel", () => {
		draft = null;
		update();
	});

	const frame = Kopfnuss.registerGame({
		levels: {
			easy: { de: "8×8, Schnüre bis 8 Perlen", en: "8×8, strings up to 8 beads" },
			medium: { de: "10×10, Schnüre bis 10 Perlen", en: "10×10, strings up to 10 beads" },
			hard: { de: "12×12, Schnüre bis 12 Perlen", en: "12×12, strings up to 12 beads" },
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
				strings = history.pop();
			} else {
				history.push(strings.map((string) => [...string]));
				strings = [];
			}
			save();
			update();
		},
		onLanguage: update,
	});
})();
