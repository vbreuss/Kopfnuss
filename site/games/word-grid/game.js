(function () {
	const LEVELS = { easy: { count: 6, maxSize: 9, conflicts: true }, medium: { count: 8, maxSize: 11, lengths: 4, unique: 1 }, hard: { count: 12, maxSize: 12, lengths: 4, unique: 0 } };
	const STRINGS = {
		de: {
			random: "Zufall",
			words: "Wörter",
			hints: "Tipps",
			selectFirst: "Tippe zuerst auf eine Lücke im Gitter.",
			length: "Das Wort hat {0} Buchstaben, die Lücke {1}.",
			wrong: "Diese Wörter lagen falsch und sind wieder in der Liste.",
			wrongOne: "Dieses Wort lag falsch und ist wieder in der Liste.",
			mismatch: "Noch passt nicht jede Kreuzung zusammen.",
			onlyLength: "Nur [{0}] hat {1} Buchstaben. Es gehört in diese Lücke.",
			onlyPattern: "Nur [{0}] hat {1} Buchstaben und passt zu [{2}].",
			onlySlot: "[{0}] passt nur in diese Lücke: {1} Buchstaben und [{2}].",
			reveal: "[{0}] gehört in diese Lücke.",
		},
		en: {
			random: "Random",
			words: "words",
			hints: "Hints",
			selectFirst: "Tap a gap in the grid first.",
			length: "The word has {0} letters, the gap {1}.",
			wrong: "These words were in the wrong place and are back in the list.",
			wrongOne: "This word was in the wrong place and is back in the list.",
			mismatch: "Not every crossing matches yet.",
			onlyLength: "Only [{0}] has {1} letters. It goes in this gap.",
			onlyPattern: "Only [{0}] has {1} letters and matches [{2}].",
			onlySlot: "[{0}] only fits this gap: {1} letters and [{2}].",
			reveal: "[{0}] goes in this gap.",
		},
	};
	const RULES = {
		de: {
			goal: "Setze alle Wörter aus der Liste so ins Gitter, dass sie an den Kreuzungen zusammenpassen.",
			steps: [
				"Tippe auf eine Lücke im Gitter und dann auf ein Wort aus der Liste.",
				"Wo sich zwei Wörter kreuzen, teilen sie sich einen Buchstaben.",
				"Die Länge der Lücke und die Kreuzungen verraten, welches Wort wohin gehört.",
				"Jedes Wort kommt genau einmal vor, und vorgegebene Buchstaben helfen beim Start.",
				"Ist das Gitter voll und passt eine Kreuzung nicht, sagt dir das Spiel Bescheid. Auf Leicht wird das Feld gleich rot.",
			],
			controls: [
				"Tippst du noch einmal auf eine Kreuzung, wechselt die Richtung.",
				"Tippe auf ein gelegtes Wort in der Liste, um es wieder herauszunehmen.",
				"Tipp nimmt falsch gelegte Wörter heraus oder legt ein Wort, das nur in eine Lücke passt, und sagt warum.",
			],
		},
		en: {
			goal: "Put all words from the list into the grid so they match where they cross.",
			steps: [
				"Tap a gap in the grid, then a word from the list.",
				"Where two words cross, they share a letter.",
				"The length of a gap and the crossings tell which word goes where.",
				"Every word is used exactly once, and given letters help you start.",
				"When the grid is full and a crossing doesn't match, the game tells you. On Easy the cell turns red right away.",
			],
			controls: [
				"Tap a crossing again to switch direction.",
				"Tap a placed word in the list to take it out again.",
				"Hint takes out wrongly placed words or places a word that fits only one gap, and says why.",
			],
		},
	};

	const boardElement = document.getElementById("board");
	const listElement = document.getElementById("word-list");

	let puzzle = null;
	let words = [];
	let placed = [];
	let history = [];
	let hints = 0;
	let selected = null;
	let solved = false;
	let cellElements = [];
	let fixed = new Map();

	function text(key, ...values) {
		return values.reduce((result, value, i) => result.replace("{" + i + "}", value), STRINGS[Kopfnuss.language][key]);
	}

	function themes() {
		return WORDS[Kopfnuss.language];
	}

	function start(saved) {
		if (saved) {
			if (saved.language !== Kopfnuss.language) {
				return false;
			}
			({ puzzle, placed, history, hints } = saved);
		} else {
			const ids = Object.keys(themes());
			let theme = frame.options.theme in themes() ? frame.options.theme : ids[Math.floor(Math.random() * ids.length)];
			const { count, maxSize, lengths, unique } = LEVELS[frame.level];
			puzzle = null;
			for (let attempt = 0; !puzzle; attempt++) {
				const wanted = Math.max(4, count - Math.floor(attempt / 40));
				puzzle = generateWordGrid(pickWordForms(themes()[theme].words, maxSize), wanted, maxSize, lengths, unique);
				if (!puzzle && (frame.options.theme === "random" || wanted === 4)) {
					theme = ids[Math.floor(Math.random() * ids.length)];
				}
			}
			placed = new Array(puzzle.slots.length).fill(-1);
			history = [];
			hints = 0;
		}
		words = puzzle.slots.map((slot) => slot.word).sort((a, b) => a.length - b.length || a.localeCompare(b));
		fixed = new Map(puzzle.revealed);
		selected = placed.findIndex((word) => word < 0);
		selected = selected < 0 ? null : selected;
		solved = false;
		renderBoard();
		update();
	}

	function save() {
		frame.save({ language: Kopfnuss.language, puzzle, placed, history, hints });
	}

	function renderBoard() {
		boardElement.style.setProperty("--columns", puzzle.width);
		boardElement.style.setProperty("--rows", puzzle.height);
		boardElement.innerHTML = "";
		const used = new Set(puzzle.slots.flatMap((slot) => slot.cells));
		cellElements = [];
		for (let index = 0; index < puzzle.width * puzzle.height; index++) {
			const cell = document.createElement("div");
			cell.className = used.has(index) ? "cell" : "cell gap";
			cell.dataset.index = index;
			boardElement.append(cell);
			cellElements.push(cell);
		}
	}

	function letters() {
		const result = new Map();
		puzzle.slots.forEach((slot, s) => {
			if (placed[s] < 0) {
				return;
			}
			slot.cells.forEach((cell, i) => {
				const list = result.get(cell) || [];
				list.push(words[placed[s]][i]);
				result.set(cell, list);
			});
		});
		return result;
	}

	/** The filled grid with the given letters in plain ink, for the start page. */
	function pictureSvg() {
		const safe = (value) => value.replace(/[&<>"]/g, (c) => "&#" + c.charCodeAt(0) + ";");
		const cells = [...letters()].map(([index, list]) => {
			const x = index % puzzle.width * 20;
			const y = Math.floor(index / puzzle.width) * 20;
			return '<rect class="cell" x="' + (x + 1) + '" y="' + (y + 1) + '" width="18" height="18" rx="3" stroke-width="1.5"/><text class="' + (fixed.has(index) ? "ink" : "pick") + '" x="' + (x + 10) + '" y="' + (y + 14.5) + '">' + safe(fixed.get(index) || list[0]) + "</text>";
		}).join("");
		return '<svg viewBox="0 0 ' + puzzle.width * 20 + " " + puzzle.height * 20 + '"><g font-size="12" font-weight="900" text-anchor="middle">' + cells + "</g></svg>";
	}

	function update() {
		const current = letters();
		let conflicts = 0;
		const selectedCells = selected === null ? [] : puzzle.slots[selected].cells;
		cellElements.forEach((cell, index) => {
			if (cell.classList.contains("gap")) {
				return;
			}
			const list = current.get(index) || [];
			const given = fixed.get(index);
			const shown = given || list[0] || "";
			const conflict = list.some((letter) => letter !== shown);
			if (conflict) {
				conflicts++;
			}
			cell.textContent = shown;
			cell.classList.toggle("given", Boolean(given));
			cell.classList.toggle("conflict", conflict && Boolean(LEVELS[frame.level].conflicts));
			cell.classList.toggle("selected", selectedCells.includes(index));
		});
		listElement.innerHTML = "";
		words.forEach((word, w) => {
			const item = document.createElement("li");
			const button = document.createElement("button");
			button.type = "button";
			button.textContent = word;
			button.classList.toggle("used", placed.includes(w));
			button.addEventListener("click", () => choose(w));
			item.append(button);
			listElement.append(item);
		});
		const count = placed.filter((word) => word >= 0).length;
		const wasSolved = solved;
		solved = count === puzzle.slots.length && conflicts === 0;
		frame.progress(count + " / " + puzzle.slots.length + " " + text("words"));
		frame.tool("undo", !solved && history.length > 0);
		frame.tool("reset", !solved && count > 0);
		frame.tool("hint", !solved);
		if (solved && !wasSolved) {
			selected = null;
			cellElements.forEach((cell) => cell.classList.remove("selected"));
			frame.finish({ won: true, cells: cellElements.filter((cell) => !cell.classList.contains("gap")), stats: [[text("hints"), hints]], picture: pictureSvg() });
		}
	}

	function change(next) {
		history.push([...placed]);
		placed = next;
		save();
	}

	function choose(w) {
		if (solved) {
			return;
		}
		const at = placed.indexOf(w);
		if (at >= 0) {
			const next = [...placed];
			next[at] = -1;
			change(next);
			selected = at;
			update();
			return;
		}
		if (selected === null) {
			frame.message(text("selectFirst"));
			return;
		}
		const slot = puzzle.slots[selected];
		if (words[w].length !== slot.cells.length) {
			frame.message(text("length", words[w].length, slot.cells.length));
			return;
		}
		const next = [...placed];
		next[selected] = w;
		change(next);
		const free = next.findIndex((word) => word < 0);
		selected = free < 0 ? null : free;
		update();
		if (!solved && free < 0) {
			frame.message(text("mismatch"));
		}
	}

	function giveHint() {
		const wrong = puzzle.slots.map((slot, s) => placed[s] >= 0 && words[placed[s]] !== slot.word ? s : -1).filter((s) => s >= 0);
		let next;
		let message;
		let hint = null;
		if (wrong.length > 0) {
			next = placed.map((word, s) => wrong.includes(s) ? -1 : word);
			message = text(wrong.length === 1 ? "wrongOne" : "wrong");
		} else {
			hint = wordGridHint(puzzle, words, placed);
			next = [...placed];
			next[hint.slot] = hint.word;
			const word = words[hint.word];
			message = text(hint.reason, word, word.length, hint.pattern.replaceAll("_", "·"));
		}
		const moved = placed.map((word, slot) => word !== next[slot] ? slot : -1).filter((slot) => slot >= 0);
		change(next);
		hints++;
		save();
		const free = next.findIndex((word) => word < 0);
		selected = free < 0 ? null : free;
		update();
		const refs = hint ? [
			[listElement.children[hint.word].firstChild],
			hint.reason === "onlyPattern" || hint.reason === "onlySlot" ? puzzle.slots[hint.slot].cells.filter((_, i) => hint.pattern[i] !== "_").map((cell) => cellElements[cell]) : [],
		] : [];
		frame.hint([...new Set(moved.flatMap((slot) => puzzle.slots[slot].cells))].map((cell) => cellElements[cell]), message, refs);
	}

	boardElement.addEventListener("click", (event) => {
		const cell = event.target.closest(".cell");
		if (!cell || cell.classList.contains("gap") || solved) {
			return;
		}
		const index = Number(cell.dataset.index);
		const slots = puzzle.slots.map((slot, s) => slot.cells.includes(index) ? s : -1).filter((s) => s >= 0);
		if (selected !== null && slots.includes(selected) && slots.length > 1) {
			selected = slots.find((s) => s !== selected);
		} else if (!slots.includes(selected)) {
			selected = slots.find((s) => puzzle.slots[s].across) ?? slots[0];
		}
		update();
	});

	const frame = Kopfnuss.registerGame({
		levels: {
			easy: { de: "6 Wörter, Fehler an Kreuzungen werden gleich rot", en: "6 words, mistakes at crossings turn red right away" },
			medium: { de: "8 Wörter, kaum eine Länge kommt nur einmal vor", en: "8 words, hardly any length comes up only once" },
			hard: { de: "12 Wörter, jede Länge kommt mehrmals vor", en: "12 words, every length comes up more than once" },
		},
		options: [
			{
				id: "theme",
				type: "select",
				default: "random",
				label: { de: "Thema", en: "Theme" },
				choices: () => [
					{ value: "random", label: text("random") },
					...Object.entries(themes()).map(([id, theme]) => ({ value: id, label: theme.name })),
				],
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
				placed = history.pop();
			} else {
				history.push([...placed]);
				placed = new Array(placed.length).fill(-1);
			}
			save();
			const free = placed.findIndex((word) => word < 0);
			selected = free < 0 ? null : free;
			update();
		},
		onLanguage() {
			frame.restart();
		},
	});
})();
