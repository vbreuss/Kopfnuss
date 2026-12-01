(function () {
	const STRAIGHT = [[0, 1], [1, 0]];
	const DIAGONAL = [[1, 1], [-1, 1]];
	const BACKWARDS = [[0, -1], [-1, 0], [-1, -1], [1, -1]];
	const LEVELS = {
		easy: { size: 10, count: 12, directions: STRAIGHT },
		medium: { size: 12, count: 16, directions: [...STRAIGHT, ...DIAGONAL] },
		hard: { size: 14, count: 20, directions: [...STRAIGHT, ...DIAGONAL, ...BACKWARDS] },
	};
	const FILLER = {
		de: "ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ",
		en: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
	};
	const COLORS = ["#f6c453", "#8fd18a", "#7cc4f0", "#f19ab6", "#c3a4f2", "#f4a46b"];
	const STRINGS = {
		de: {
			random: "Zufall",
			words: "Wörter",
			wordsTitle: "Wörter",
		},
		en: {
			random: "Random",
			words: "words",
			wordsTitle: "Words",
		},
	};
	const RULES = {
		de: {
			goal: "Finde alle Wörter aus der Liste im Buchstabengitter.",
			steps: [
				"Die Wörter stehen in geraden Linien im Gitter.",
				"Je nach Schwierigkeit waagrecht und senkrecht, auch schräg oder sogar rückwärts.",
				"Gefundene Wörter werden in der Liste durchgestrichen.",
			],
			controls: [
				"Zieh mit dem Finger oder der Maus über ein Wort.",
				"Oder tippe zuerst den ersten und dann den letzten Buchstaben an.",
			],
		},
		en: {
			goal: "Find all the words from the list in the letter grid.",
			steps: [
				"The words run in straight lines through the grid.",
				"Depending on the difficulty across and down, also diagonal or even backwards.",
				"Found words are crossed out in the list.",
			],
			controls: [
				"Drag your finger or the mouse across a word.",
				"Or tap its first and then its last letter.",
			],
		},
	};

	const gridElement = document.getElementById("grid");
	const wordListElement = document.getElementById("word-list");

	let game = null;
	let cellElements = [];
	let dragStart = null;
	let dragEnd = null;
	let tapStart = null;

	function text(key) {
		return STRINGS[Kopfnuss.language][key];
	}

	function randomInt(max) {
		return Math.floor(Math.random() * max);
	}

	function shuffle(items) {
		const result = [...items];
		for (let i = result.length - 1; i > 0; i--) {
			const j = randomInt(i + 1);
			[result[i], result[j]] = [result[j], result[i]];
		}
		return result;
	}

	function tryPlace(letters, size, word, directions) {
		for (let attempt = 0; attempt < 200; attempt++) {
			const [dRow, dCol] = directions[randomInt(directions.length)];
			const row = randomInt(size);
			const col = randomInt(size);
			const endRow = row + dRow * (word.length - 1);
			const endCol = col + dCol * (word.length - 1);
			if (endRow < 0 || endRow >= size || endCol < 0 || endCol >= size) {
				continue;
			}
			const cells = [];
			for (let i = 0; i < word.length; i++) {
				const index = (row + dRow * i) * size + col + dCol * i;
				if (letters[index] !== null && letters[index] !== word[i]) {
					break;
				}
				cells.push(index);
			}
			if (cells.length === word.length) {
				cells.forEach((index, i) => letters[index] = word[i]);
				return cells;
			}
		}
		return null;
	}

	function generate(words, { size, count, directions }, filler) {
		let best = null;
		for (let attempt = 0; attempt < 20 && (!best || best.words.length < count); attempt++) {
			const letters = new Array(size * size).fill(null);
			const placed = [];
			for (const word of shuffle(words.map((w) => w.toUpperCase()))) {
				if (placed.length === count) {
					break;
				}
				if (word.length > size || placed.some((p) => p.text.includes(word) || word.includes(p.text))) {
					continue;
				}
				const cells = tryPlace(letters, size, word, directions);
				if (cells) {
					placed.push({ text: word, cells, found: false });
				}
			}
			if (!best || placed.length > best.words.length) {
				best = { size, letters, words: placed };
			}
		}
		best.letters = best.letters.map((letter) => letter ?? filler[randomInt(filler.length)]);
		best.words.sort((a, b) => a.text.localeCompare(b.text));
		return best;
	}

	function start(saved) {
		const language = Kopfnuss.language;
		const themes = WORDS[language];
		if (saved) {
			if (saved.language !== language) {
				return false;
			}
			game = saved.game;
		} else {
			const themeIds = Object.keys(themes);
			const theme = frame.options.theme in themes ? frame.options.theme : themeIds[randomInt(themeIds.length)];
			game = { ...generate(pickWordForms(themes[theme].words, LEVELS[frame.level].size), LEVELS[frame.level], FILLER[language]), theme };
		}
		dragStart = null;
		tapStart = null;
		renderGrid();
		renderWords();
	}

	function solved() {
		return game.words.every((word) => word.found);
	}

	function renderGrid() {
		gridElement.style.setProperty("--size", game.size);
		gridElement.innerHTML = "";
		cellElements = game.letters.map((letter, index) => {
			const cell = document.createElement("div");
			cell.className = "cell";
			cell.dataset.index = index;
			cell.textContent = letter;
			gridElement.append(cell);
			return cell;
		});
		for (const word of game.words.filter((w) => w.found)) {
			markFound(word);
		}
	}

	function markFound(word) {
		for (const index of word.cells) {
			cellElements[index].classList.add("found");
			cellElements[index].style.setProperty("--found-color", word.color);
		}
	}

	/** The letter grid with every found word marked in its color, for the start page. */
	function pictureSvg() {
		const size = game.size;
		const safe = (value) => value.replace(/[&<>"]/g, (c) => "&#" + c.charCodeAt(0) + ";");
		const center = (index) => [index % size * 10 + 5, Math.floor(index / size) * 10 + 5];
		const inWord = new Set(game.words.flatMap((word) => word.cells));
		const marks = game.words.map((word) => {
			const [x1, y1] = center(word.cells[0]);
			const [x2, y2] = center(word.cells.at(-1));
			return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + word.color + '"/>';
		}).join("");
		let letters = "";
		for (let row = 0; row < size; row++) {
			for (const found of [false, true]) {
				const columns = [...Array(size).keys()].filter((column) => inWord.has(row * size + column) === found);
				letters += columns.length === 0 ? "" : (found ? "<text" : '<text class="ink"') + ' x="' + columns.map((column) => column * 10 + 5).join(" ") + '" y="' + (row * 10 + 7.4) + '">' + columns.map((column) => safe(game.letters[row * size + column])).join("") + "</text>";
			}
		}
		return '<svg viewBox="-3 -3 ' + (size * 10 + 6) + " " + (size * 10 + 6) + '"><rect class="cell" x="-2" y="-2" width="' + (size * 10 + 4) + '" height="' + (size * 10 + 4) + '" rx="4" stroke-width="1"/>'
			+ '<g stroke-width="8.4" stroke-linecap="round">' + marks + '</g><g font-size="6.6" font-weight="800" text-anchor="middle" fill="#1d2742">' + letters + "</g></svg>";
	}

	function renderWords() {
		wordListElement.innerHTML = "";
		for (const word of game.words) {
			const item = document.createElement("li");
			item.textContent = word.text;
			if (word.found) {
				item.className = "found";
				item.style.setProperty("--found-color", word.color);
			}
			wordListElement.append(item);
		}
		const foundCount = game.words.filter((w) => w.found).length;
		frame.progress(WORDS[Kopfnuss.language][game.theme].name + " · " + foundCount + " / " + game.words.length + " " + text("words"));
	}

	function cellAt(x, y) {
		const element = document.elementFromPoint(x, y);
		const cell = element && element.closest(".cell");
		return cell && gridElement.contains(cell) ? Number(cell.dataset.index) : null;
	}

	function line(from, to) {
		const size = game.size;
		const fromRow = Math.floor(from / size);
		const fromCol = from % size;
		const dRow = Math.floor(to / size) - fromRow;
		const dCol = to % size - fromCol;
		const length = Math.max(Math.abs(dRow), Math.abs(dCol));
		if (length === 0) {
			return [from];
		}
		const angle = Math.round(Math.atan2(dRow, dCol) / (Math.PI / 4)) * (Math.PI / 4);
		const stepRow = Math.round(Math.sin(angle));
		const stepCol = Math.round(Math.cos(angle));
		const cells = [];
		for (let i = 0; i <= length; i++) {
			const row = fromRow + stepRow * i;
			const col = fromCol + stepCol * i;
			if (row < 0 || row >= size || col < 0 || col >= size) {
				break;
			}
			cells.push(row * size + col);
		}
		return cells;
	}

	function showSelection(cells) {
		cellElements.forEach((cell, index) => cell.classList.toggle("selected", cells.includes(index)));
	}

	function submit(cells) {
		showSelection([]);
		const selected = cells.map((index) => game.letters[index]).join("");
		const reversed = [...selected].reverse().join("");
		const word = game.words.find((w) => !w.found && (w.text === selected || w.text === reversed));
		if (!word) {
			return;
		}
		word.found = true;
		word.color = COLORS[game.words.filter((w) => w.found).length % COLORS.length];
		markFound(word);
		renderWords();
		if (solved()) {
			frame.finish({ won: true, cells: cellElements, columns: game.size, stats: [[text("wordsTitle"), game.words.length]], picture: pictureSvg() });
			return;
		}
		frame.pulse(word.cells.map((index) => cellElements[index]));
		frame.save({ language: Kopfnuss.language, game });
	}

	gridElement.addEventListener("pointerdown", (event) => {
		const cell = cellAt(event.clientX, event.clientY);
		if (cell === null || solved()) {
			return;
		}
		event.preventDefault();
		gridElement.setPointerCapture(event.pointerId);
		dragStart = cell;
		dragEnd = cell;
		showSelection(tapStart !== null ? line(tapStart, cell) : [cell]);
	});

	gridElement.addEventListener("pointermove", (event) => {
		if (dragStart === null) {
			return;
		}
		const cell = cellAt(event.clientX, event.clientY);
		if (cell !== null && cell !== dragEnd) {
			dragEnd = cell;
			showSelection(line(dragStart, dragEnd));
		}
	});

	gridElement.addEventListener("pointerup", () => {
		if (dragStart === null) {
			return;
		}
		const start = tapStart;
		tapStart = null;
		if (dragStart !== dragEnd) {
			submit(line(dragStart, dragEnd));
		} else if (start !== null) {
			submit(line(start, dragStart));
		} else {
			tapStart = dragStart;
		}
		dragStart = null;
	});

	gridElement.addEventListener("pointercancel", () => {
		dragStart = null;
		tapStart = null;
		showSelection([]);
	});

	const frame = Kopfnuss.registerGame({
		levels: {
			easy: { de: "10×10, waagrecht und senkrecht", en: "10×10, across and down" },
			medium: { de: "12×12, auch schräg", en: "12×12, also diagonal" },
			hard: { de: "14×14, auch rückwärts", en: "14×14, also backwards" },
		},
		options: [
			{
				id: "theme",
				type: "select",
				default: "random",
				label: { de: "Thema", en: "Theme" },
				choices: () => [
					{ value: "random", label: text("random") },
					...Object.entries(WORDS[Kopfnuss.language]).map(([id, theme]) => ({ value: id, label: theme.name })),
				],
			},
		],
		rules: RULES,
		start,
		onLanguage() {
			frame.restart();
		},
	});
})();
