(function () {
	const LEVELS = { easy: { size: 4, presses: 5 }, medium: { size: 5, presses: 8, chaseOnly: true }, hard: { size: 6, presses: 12 } };
	const STRINGS = {
		de: {
			lightsOn: "Lichter an",
			moves: "Züge",
			hints: "Tipps",
			chase: "Über dem getippten Feld war [ein Licht] an. Ein Tipp direkt darunter schaltet es aus, ohne [die Reihen darüber] zu ändern.",
			chaseTop: "Über dem getippten Feld war [ein Licht] an. Ein Tipp direkt darunter schaltet es aus.",
			top: "Nur [in der untersten Reihe] leuchtet es noch. Das löst ein Tipp in der obersten Reihe; danach wieder von oben nach unten ausschalten.",
		},
		en: {
			lightsOn: "lights on",
			moves: "Moves",
			hints: "Hints",
			chase: "[A light] above the tapped cell was on. A tap right below it switches it off without changing [the rows above].",
			chaseTop: "[A light] above the tapped cell was on. A tap right below it switches it off.",
			top: "Only [the bottom row] is lit. A tap in the top row solves that; then switch off from top to bottom again.",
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
				"Tipp macht den nächsten Zug von oben nach unten vor und erklärt ihn.",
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
				"Hint makes the next move, working from top to bottom, and explains it.",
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
			const { size, presses, chaseOnly } = LEVELS[frame.level];
			puzzle = generateLights(size, presses, chaseOnly);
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
			frame.finish({ won: true, cells: cellElements, columns: puzzle.size, stats: [[text("moves"), moves], [text("hints"), hints]], picture: pictureSvg() });
		}
	}

	/** The dark board with every light off and a dot where a tap was needed, for the start page. */
	function pictureSvg() {
		const size = puzzle.size;
		const full = size * 100 + 20;
		const cells = lights.map((_, index) => {
			const x = index % size * 100 + 20;
			const y = Math.floor(index / size) * 100 + 20;
			return '<rect class="miss" x="' + x + '" y="' + y + '" width="80" height="80" rx="18"/>'
				+ (pressed[index] ? '<circle class="pick" cx="' + (x + 40) + '" cy="' + (y + 40) + '" r="18"/>' : "");
		}).join("");
		return '<svg viewBox="0 0 ' + full + " " + full + '"><rect class="cell" x="3" y="3" width="' + (full - 6) + '" height="' + (full - 6) + '" rx="30" stroke-width="6"/>' + cells + "</svg>";
	}

	function press(index) {
		history.push({ lights: [...lights], pressed: [...pressed] });
		pressed[index] = !pressed[index];
		return lightsToggle(puzzle.size, lights, index);
	}

	function giveHint() {
		const { size } = puzzle;
		const { index, reason } = lightsHint(size, lights);
		const changed = press(index);
		const light = index - size;
		const above = cellElements.slice(0, light - light % size);
		const refs = reason === "chase"
			? [[cellElements[light]], above]
			: [cellElements.slice(size * (size - 1)).filter((_, col) => lights[size * (size - 1) + col])];
		hints++;
		save();
		update();
		frame.hint(changed.map((cell) => cellElements[cell]), text(reason === "chase" && above.length === 0 ? "chaseTop" : reason), refs.filter((group) => group.length > 0));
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
