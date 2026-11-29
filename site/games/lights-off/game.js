(function () {
	const LEVELS = { easy: { size: 4, presses: 5 }, medium: { size: 5, presses: 8 }, hard: { size: 6, presses: 12 } };
	const STRINGS = {
		de: {
			lightsOn: "Lichter an",
			moves: "Züge",
			hints: "Tipps",
		},
		en: {
			lightsOn: "lights on",
			moves: "Moves",
			hints: "Hints",
		},
	};
	const RULES = {
		de: {
			goal: "Schalte alle Lichter aus.",
			steps: [
				"Ein Tipp schaltet das Licht und seine Nachbarn oben, unten, links und rechts um.",
				"Was an ist, geht aus, und was aus ist, geht an.",
				"Jedes Rätsel ist lösbar, und die Reihenfolge der Tipps ist egal.",
				"Tippst du zweimal auf dasselbe Licht, hebt sich das auf.",
			],
			controls: [
				"Tippe auf ein Licht, um es und seine Nachbarn umzuschalten.",
				"Zurück nimmt den letzten Zug zurück, Von vorne stellt den Anfang wieder her.",
				"Tipp schaltet ein Licht, das zur Lösung gehört.",
			],
		},
		en: {
			goal: "Switch off all the lights.",
			steps: [
				"A tap switches a light and its neighbors above, below, left and right.",
				"What is on goes off, and what is off goes on.",
				"Every puzzle can be solved, and the order of the taps doesn't matter.",
				"Tapping the same light twice cancels out.",
			],
			controls: [
				"Tap a light to switch it and its neighbors.",
				"Undo takes back the last move, Start over restores the beginning.",
				"Hint switches a light that is part of the solution.",
			],
		},
	};

	const boardElement = document.getElementById("board");

	let puzzle = null;
	let lights = [];
	let pressed = [];
	let history = [];
	let moves = 0;
	let hints = 0;
	let solved = false;
	let cellElements = [];

	function text(key) {
		return STRINGS[Kopfnuss.language][key];
	}

	function start(saved) {
		if (saved) {
			({ puzzle, lights, pressed, history, moves, hints } = saved);
		} else {
			const { size, presses } = LEVELS[frame.level];
			puzzle = generateLights(size, presses);
			lights = [...puzzle.lights];
			pressed = new Array(lights.length).fill(false);
			history = [];
			moves = 0;
			hints = 0;
		}
		solved = false;
		renderBoard();
		update();
	}

	function save() {
		frame.save({ puzzle, lights, pressed, history, moves, hints });
	}

	function renderBoard() {
		boardElement.style.setProperty("--size", puzzle.size);
		boardElement.innerHTML = "";
		cellElements = lights.map((_, index) => {
			const cell = document.createElement("button");
			cell.type = "button";
			cell.className = "light";
			cell.dataset.index = index;
			boardElement.append(cell);
			return cell;
		});
	}

	function update() {
		cellElements.forEach((cell, index) => cell.classList.toggle("on", lights[index]));
		const count = lights.filter(Boolean).length;
		const wasSolved = solved;
		solved = count === 0;
		frame.progress(count + " " + text("lightsOn"));
		frame.tool("undo", !solved && history.length > 0);
		frame.tool("reset", !solved && pressed.some(Boolean));
		frame.tool("hint", !solved);
		if (solved && !wasSolved) {
			frame.finish({ won: true, cells: cellElements, columns: puzzle.size, stats: [[text("moves"), moves], [text("hints"), hints]] });
		}
	}

	function press(index) {
		history.push({ lights: [...lights], pressed: [...pressed] });
		pressed[index] = !pressed[index];
		return lightsToggle(puzzle.size, lights, index);
	}

	function giveHint() {
		const needed = puzzle.solution.map((value, index) => value !== pressed[index] ? index : -1).filter((index) => index >= 0);
		if (needed.length === 0) {
			return;
		}
		const index = needed[Math.floor(Math.random() * needed.length)];
		const changed = press(index);
		hints++;
		save();
		update();
		frame.pulse(changed.map((cell) => cellElements[cell]));
	}

	boardElement.addEventListener("click", (event) => {
		const cell = event.target.closest(".light");
		if (!cell || solved) {
			return;
		}
		press(Number(cell.dataset.index));
		moves++;
		save();
		update();
	});

	const frame = Kopfnuss.registerGame({
		levels: {
			easy: { de: "4×4", en: "4×4" },
			medium: { de: "5×5", en: "5×5" },
			hard: { de: "6×6", en: "6×6" },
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
				({ lights, pressed } = history.pop());
			} else {
				history.push({ lights: [...lights], pressed: [...pressed] });
				lights = [...puzzle.lights];
				pressed = new Array(lights.length).fill(false);
			}
			save();
			update();
		},
		onLanguage: update,
	});
})();
