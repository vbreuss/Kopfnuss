(function () {
	const LEVELS = {
		easy: { size: 5, count: 7, unique: false },
		medium: { size: 7, count: 9, unique: true },
		hard: { size: 9, count: 12, unique: true },
		expert: { size: 9, count: 12, unique: true, hidden: 4 },
	};
	const SVG = "http://www.w3.org/2000/svg";
	const STRINGS = {
		de: {
			cells: "Felder",
			cellsTitle: "Felder",
			cleared: "Ab hier war die Linie falsch, sie ist jetzt kürzer.",
		},
		en: {
			cells: "cells",
			cellsTitle: "Cells",
			cleared: "The line went wrong from here, so it is shorter now.",
		},
	};
	const RULES = {
		de: {
			goal: "Zieh eine einzige Linie, die alle Felder füllt und die Zahlen der Reihe nach verbindet.",
			steps: [
				"Die Linie beginnt bei der 1 und endet bei der höchsten Zahl.",
				"Sie läuft waagrecht oder senkrecht von Feld zu Feld, nie schräg.",
				"Dicke Striche sind Mauern, die Linie kommt nicht durch sie hindurch. Mit ihnen gibt es nur eine Lösung.",
				"Jedes Feld wird genau einmal benutzt.",
				"Auf Profi sind manche Zahlen leere Kreise. Die Linie kommt nur hinein, wenn diese Zahl als Nächstes dran ist, und dann erscheint sie.",
			],
			controls: [
				"Zieh die Linie mit dem Finger oder der Maus.",
				"Oder tippe auf ein Feld in gerader Linie vor dem Ende, um bis dorthin zu zeichnen.",
				"Zieh zurück, um die Linie zu kürzen, oder tippe doppelt auf ein Feld der Linie, um sie bis dorthin zu kürzen.",
				"Tipp kürzt zuerst eine falsche Linie und zeigt dann den nächsten Schritt.",
			],
		},
		en: {
			goal: "Draw one line that fills every cell and connects the numbers in order.",
			steps: [
				"The line starts at 1 and ends at the highest number.",
				"It moves across or down from cell to cell, never diagonally.",
				"Thick lines are walls the line can't cross. With them there is only one solution.",
				"Every cell is used exactly once.",
				"On Expert some numbers are empty circles. The line only gets in when that number is next, and then it appears.",
			],
			controls: [
				"Draw the line with your finger or the mouse.",
				"Or tap a cell straight ahead of the line end to draw up to it.",
				"Drag back to shorten the line, or double-tap a cell on the line to shorten it to there.",
				"Hint first cuts a wrong line short, then shows the next step.",
			],
		},
	};

	const boardElement = document.getElementById("board");

	let puzzle = null;
	let path = [];
	let solved = false;
	let cellElements = [];
	let line = null;
	let drawing = false;
	let pathBefore = null;
	let hiddenBefore = 0;
	let lastTap = { index: null, time: 0 };

	function text(key) {
		return STRINGS[Kopfnuss.language][key];
	}

	function start(saved) {
		if (saved) {
			({ puzzle, path } = saved);
		} else {
			const { size, count, unique, hidden } = LEVELS[frame.level];
			puzzle = generateZigzag(size, count, unique, hidden);
			path = [];
		}
		solved = false;
		renderBoard();
		update();
	}

	function renderBoard() {
		const { size, checkpoints } = puzzle;
		boardElement.style.setProperty("--size", size);
		boardElement.innerHTML = "";
		cellElements = [];
		for (let index = 0; index < size * size; index++) {
			const cell = document.createElement("div");
			cell.className = "cell";
			cell.dataset.index = index;
			if (index in checkpoints) {
				const number = document.createElement("span");
				number.className = "number";
				cell.append(number);
			}
			boardElement.append(cell);
			cellElements.push(cell);
		}
		const svg = document.createElementNS(SVG, "svg");
		svg.setAttribute("viewBox", "0 0 " + size + " " + size);
		svg.classList.add("line");
		for (const wall of puzzle.walls || []) {
			const [a, b] = wall.split("-").map(Number);
			const vertical = b - a === 1;
			const x = vertical ? b % size : a % size;
			const y = vertical ? Math.floor(a / size) : Math.floor(b / size);
			const segment = document.createElementNS(SVG, "line");
			segment.classList.add("wall");
			segment.setAttribute("x1", x);
			segment.setAttribute("y1", y);
			segment.setAttribute("x2", vertical ? x : x + 1);
			segment.setAttribute("y2", vertical ? y + 1 : y);
			svg.append(segment);
		}
		line = document.createElementNS(SVG, "polyline");
		svg.append(line);
		boardElement.append(svg);
	}

	function reveal() {
		puzzle.hidden = (puzzle.hidden || []).filter((index) => !path.includes(index));
	}

	function update() {
		const size = puzzle.size;
		const inPath = new Set(path);
		reveal();
		cellElements.forEach((cell, index) => cell.classList.toggle("visited", inPath.has(index)));
		for (const index in puzzle.checkpoints) {
			const hidden = puzzle.hidden.includes(Number(index));
			const number = cellElements[index].firstChild;
			number.textContent = hidden ? "" : puzzle.checkpoints[index];
			number.classList.toggle("hidden", hidden);
		}
		line.setAttribute("points", path.map((index) => (index % size + 0.5) + "," + (Math.floor(index / size) + 0.5)).join(" "));
		const wasSolved = solved;
		solved = path.length === size * size;
		frame.progress(path.length + " / " + size * size + " " + text("cells"));
		frame.tool("reset", !solved && path.length > 0);
		frame.tool("hint", !solved);
		if (solved && !wasSolved) {
			drawing = false;
			frame.finish({ won: true, cells: path.map((index) => cellElements[index]), stats: [[text("cellsTitle"), size * size]], picture: pictureSvg() });
		}
	}

	/** The line through every cell and number with the walls, for the start page; larger boards leave out the digits, which would be too small to read. */
	function pictureSvg() {
		const { size, checkpoints } = puzzle;
		const full = size * 100;
		const center = (index) => [index % size * 100 + 50, Math.floor(index / size) * 100 + 50];
		let grid = "";
		for (let i = 1; i < size; i++) {
			grid += "M0 " + i * 100 + "H" + full + "M" + i * 100 + " 0V" + full;
		}
		const walls = (puzzle.walls || []).map((wall) => {
			const [a, b] = wall.split("-").map(Number);
			const vertical = b - a === 1;
			const x = (vertical ? b % size : a % size) * 100;
			const y = (vertical ? Math.floor(a / size) : Math.floor(b / size)) * 100;
			return "M" + x + " " + y + (vertical ? "v100" : "h100");
		}).join("");
		const numbers = Object.entries(checkpoints).map(([index, number]) => {
			const [x, y] = center(Number(index));
			return '<circle class="dot" cx="' + x + '" cy="' + y + '" r="' + (size <= 5 ? 40 : 30) + '"/>' + (size <= 5 ? '<text class="dot-text" x="' + x + '" y="' + (y + 17) + '">' + number + "</text>" : "");
		}).join("");
		return '<svg viewBox="-4 -4 ' + (full + 8) + " " + (full + 8) + '"><rect class="cell" width="' + full + '" height="' + full + '" rx="12" stroke-width="6"/><rect class="mark" width="' + full + '" height="' + full + '" rx="12"/><path class="cell" d="' + grid + '" stroke-width="3"/>'
			+ '<path class="frame" d="' + walls + '" stroke-width="12" stroke-linecap="round"/>'
			+ '<polyline class="line" points="' + path.map((index) => center(index).join(",")).join(" ") + '" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"/>'
			+ '<g font-size="48" font-weight="900" text-anchor="middle">' + numbers + "</g></svg>";
	}

	function nextNumber() {
		return path.filter((index) => index in puzzle.checkpoints).length + 1;
	}

	function tryExtend(index) {
		const { size, checkpoints, count } = puzzle;
		const end = path[path.length - 1];
		const distance = Math.abs(Math.floor(index / size) - Math.floor(end / size)) + Math.abs(index % size - end % size);
		if (distance !== 1 || path.includes(index) || checkpoints[end] === count || (puzzle.walls || []).includes(zigzagEdge(end, index))) {
			return false;
		}
		if (index in checkpoints && checkpoints[index] !== nextNumber()) {
			return false;
		}
		path.push(index);
		return true;
	}

	function moveTo(target) {
		if (target === path[path.length - 2]) {
			path.pop();
			return;
		}
		if (path.includes(target)) {
			return;
		}
		const size = puzzle.size;
		while (path[path.length - 1] !== target) {
			const end = path[path.length - 1];
			const rowDiff = Math.floor(target / size) - Math.floor(end / size);
			const colDiff = target % size - end % size;
			const step = Math.abs(rowDiff) >= Math.abs(colDiff) ? Math.sign(rowDiff) * size : Math.sign(colDiff);
			if (!tryExtend(end + step)) {
				return;
			}
		}
	}

	function hintRoute() {
		const { size, checkpoints, count, walls } = puzzle;
		const shared = path.findIndex((cell, i) => cell !== puzzle.path[i]);
		if (shared < 0 || LEVELS[frame.level].unique) {
			return puzzle.path;
		}
		for (let keep = path.length; keep > shared; keep--) {
			const route = zigzagSearch(size, checkpoints, count, new Set(walls), path.slice(0, keep), () => true, 100000);
			if (route) {
				return route;
			}
		}
		return puzzle.path;
	}

	function giveHint() {
		const route = hintRoute();
		const wrong = path.findIndex((cell, i) => cell !== route[i]);
		if (wrong >= 0) {
			path.length = wrong;
			frame.message(text("cleared"));
		} else {
			if (path.length === 0) {
				path.push(route[0]);
			}
			path.push(route[path.length]);
		}
		reveal();
		frame.save({ puzzle, path });
		update();
		if (path.length > 0) {
			frame.pulse([cellElements[path[path.length - 1]]]);
		}
	}

	function cellAt(x, y) {
		const element = document.elementFromPoint(x, y);
		const cell = element && element.closest(".cell");
		return cell && boardElement.contains(cell) ? Number(cell.dataset.index) : null;
	}

	function endDrawing() {
		if (!drawing) {
			return;
		}
		drawing = false;
		if (path.length !== pathBefore.length || path.some((index, i) => index !== pathBefore[i]) || puzzle.hidden.length !== hiddenBefore) {
			frame.save({ puzzle, path });
		}
	}

	boardElement.addEventListener("pointerdown", (event) => {
		const index = cellAt(event.clientX, event.clientY);
		if (index === null || solved) {
			return;
		}
		const doubleTap = index === lastTap.index && event.timeStamp - lastTap.time < 400;
		lastTap = { index, time: event.timeStamp };
		pathBefore = [...path];
		hiddenBefore = puzzle.hidden.length;
		if (path.length === 0) {
			if (puzzle.checkpoints[index] !== 1) {
				return;
			}
			path.push(index);
		} else if (path.includes(index)) {
			if (doubleTap) {
				path.length = path.indexOf(index) + 1;
			} else if (index !== path[path.length - 1]) {
				return;
			}
		} else {
			moveTo(index);
			if (path.length === pathBefore.length) {
				return;
			}
		}
		event.preventDefault();
		boardElement.setPointerCapture(event.pointerId);
		drawing = true;
		update();
	});

	boardElement.addEventListener("pointermove", (event) => {
		if (!drawing) {
			return;
		}
		const index = cellAt(event.clientX, event.clientY);
		if (index !== null && index !== path[path.length - 1]) {
			moveTo(index);
			update();
		}
	});

	boardElement.addEventListener("pointerup", endDrawing);
	boardElement.addEventListener("pointercancel", endDrawing);

	const frame = Kopfnuss.registerGame({
		levels: {
			easy: { de: "5×5", en: "5×5" },
			medium: { de: "7×7, mit Mauern", en: "7×7, with walls" },
			hard: { de: "9×9, mit Mauern", en: "9×9, with walls" },
			expert: { de: "9×9, mit Mauern und versteckten Zahlen", en: "9×9, with walls and hidden numbers" },
		},
		tools: ["reset", "hint"],
		rules: RULES,
		start,
		onTool(name) {
			if (name === "hint") {
				giveHint();
				return;
			}
			path = [];
			frame.save({ puzzle, path });
			update();
		},
		onLanguage: update,
	});
})();
