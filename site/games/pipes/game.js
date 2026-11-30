(function () {
	const LEVELS = { easy: 5, medium: 7, hard: 9 };
	const SVG = "http://www.w3.org/2000/svg";
	const ENDS = { 1: [50, 0], 2: [100, 50], 4: [50, 100], 8: [0, 50] };
	const STRINGS = {
		de: {
			houses: "Häuser",
			moves: "Züge",
			hints: "Tipps",
			wrong: "Diese Rohre konnten so nicht passen und sind jetzt richtig gedreht.",
			wrongOne: "Dieses Rohr konnte so nicht passen und ist jetzt richtig gedreht.",
			edge: "Am Rand darf kein Rohr ins Leere zeigen. Dieses Rohr passt nur auf eine Art.",
			neighbor: "Nur so passt dieses Rohr zu [den Rohren daneben], ohne dass ein Ende ins Leere führt.",
			tryOut: "Probier es aus: In jeder anderen Richtung passen bald ein paar Rohre nicht mehr zusammen oder bilden einen Kreis.",
			reveal: "Hier hilft nur Ausprobieren. So passt dieses Rohr zur Lösung.",
		},
		en: {
			houses: "houses",
			moves: "Moves",
			hints: "Hints",
			wrong: "These pipes could not fit like that and are turned the right way now.",
			wrongOne: "This pipe could not fit like that and is turned the right way now.",
			edge: "No pipe may point off the edge. This pipe only fits one way.",
			neighbor: "Only this way does the pipe fit [the pipes next to it] without an end leading nowhere.",
			tryOut: "Try it: any other way, some pipes nearby soon stop fitting together or form a loop.",
			reveal: "Only trying helps here. This is how this pipe fits the solution.",
		},
	};
	const RULES = {
		de: {
			goal: "Dreh die Rohre so, dass Wasser von der Quelle in der Mitte zu jedem Haus fließt.",
			steps: [
				"Tippe auf ein Feld, um sein Rohr zu drehen.",
				"Wasser fließt nur durch Rohre, deren Enden genau aufeinandertreffen.",
				"Geschafft ist es, wenn jedes Haus Wasser hat und kein Rohr ins Leere führt.",
				"Rohre und Häuser mit Wasser färben sich ein.",
			],
			controls: [
				"Jeder Tipp dreht ein Feld um eine Vierteldrehung im Uhrzeigersinn.",
				"Zurück nimmt die letzte Drehung zurück, Von vorne stellt den Anfang wieder her.",
				"Tipp dreht falsch gedrehte Rohre richtig oder dreht ein Rohr, dessen Richtung du schon herausfinden kannst, und erklärt warum.",
			],
		},
		en: {
			goal: "Turn the pipes so water flows from the source in the middle to every house.",
			steps: [
				"Tap a cell to turn its pipe.",
				"Water only flows through pipes whose ends meet exactly.",
				"You're done when every house has water and no pipe leads nowhere.",
				"Pipes and houses with water light up.",
			],
			controls: [
				"Each tap turns a cell a quarter turn clockwise.",
				"Undo takes back the last turn, Start over restores the beginning.",
				"Hint turns wrongly turned pipes the right way or turns a pipe whose way you can already work out, and explains why.",
			],
		},
	};

	const boardElement = document.getElementById("board");

	let puzzle = null;
	let turns = [];
	let history = [];
	let moves = 0;
	let hints = 0;
	let solved = false;
	let cellElements = [];
	let houses = [];

	function text(key) {
		return STRINGS[Kopfnuss.language][key];
	}

	function element(tag, attributes) {
		const node = document.createElementNS(SVG, tag);
		for (const [name, value] of Object.entries(attributes)) {
			node.setAttribute(name, value);
		}
		return node;
	}

	function bitCount(mask) {
		return [1, 2, 4, 8].filter((bit) => mask & bit).length;
	}

	function masks() {
		return puzzle.solution.map((mask, index) => pipeRotate(mask, turns[index]));
	}

	function closestTurns(target) {
		return target.map((turn, index) => {
			const step = (((turn - turns[index]) % 4) + 4) % 4;
			return turns[index] + (step === 3 ? -1 : step);
		});
	}

	function start(saved) {
		if (saved) {
			({ puzzle, turns, history, moves, hints } = saved);
		} else {
			puzzle = generatePipes(LEVELS[frame.level]);
			turns = [...puzzle.turns];
			history = [];
			moves = 0;
			hints = 0;
		}
		houses = puzzle.solution.map((mask, index) => index !== puzzle.source && bitCount(mask) === 1 ? index : -1).filter((index) => index >= 0);
		solved = false;
		renderBoard();
		update();
	}

	function save() {
		frame.save({ puzzle, turns, history, moves, hints });
	}

	function renderBoard() {
		const size = puzzle.size;
		boardElement.style.setProperty("--size", size);
		boardElement.innerHTML = "";
		cellElements = puzzle.solution.map((mask, index) => {
			const cell = document.createElement("button");
			cell.type = "button";
			cell.className = "cell";
			cell.dataset.index = index;
			const svg = element("svg", { viewBox: "0 0 100 100", "aria-hidden": "true" });
			const pipe = element("g", { class: "pipe" });
			for (const [bit, [x, y]] of Object.entries(ENDS)) {
				if (mask & Number(bit)) {
					pipe.append(element("line", { x1: 50, y1: 50, x2: x, y2: y }));
				}
			}
			pipe.append(element("circle", { cx: 50, cy: 50, r: 12 }));
			svg.append(pipe);
			if (index === puzzle.source) {
				svg.append(element("circle", { class: "source", cx: 50, cy: 50, r: 26 }));
				svg.append(element("path", { class: "drop", d: "M50 32c7 9 11 15 11 21a11 11 0 0 1-22 0c0-6 4-12 11-21z" }));
			} else if (bitCount(mask) === 1) {
				svg.append(element("path", { class: "house", d: "M50 24 76 46V76H24V46Z" }));
				svg.append(element("rect", { class: "window", x: 42, y: 52, width: 16, height: 16, rx: 2 }));
			}
			cell.append(svg);
			boardElement.append(cell);
			return cell;
		});
	}

	function update() {
		const { reached, solved: done } = pipeFlow(puzzle.size, masks(), puzzle.source);
		cellElements.forEach((cell, index) => {
			cell.querySelector(".pipe").style.transform = "rotate(" + turns[index] * 90 + "deg)";
			cell.classList.toggle("wet", reached.has(index));
		});
		const supplied = houses.filter((index) => reached.has(index)).length;
		frame.progress(supplied + " / " + houses.length + " " + text("houses"));
		frame.tool("undo", !done && history.length > 0);
		frame.tool("reset", !done && masks().some((mask, index) => mask !== pipeRotate(puzzle.solution[index], puzzle.turns[index])));
		frame.tool("hint", !done);
		const wasSolved = solved;
		solved = done;
		if (solved && !wasSolved) {
			frame.finish({ won: true, cells: cellElements, columns: puzzle.size, stats: [[text("moves"), moves], [text("hints"), hints]] });
		}
	}

	function turnTo(index, target) {
		for (let extra = 1; extra <= 3; extra++) {
			if (pipeRotate(puzzle.solution[index], turns[index] + extra) === target) {
				turns[index] += extra;
				return;
			}
		}
	}

	function giveHint() {
		const current = masks();
		const before = [...turns];
		const { domains } = pipeDomains(puzzle.size, puzzle.solution, new Map());
		const wrong = current.map((mask, index) => mask !== pipeRotate(puzzle.solution[index], puzzle.turns[index]) && !domains[index].includes(mask) ? index : -1).filter((index) => index >= 0);
		let message;
		let refs = [];
		if (wrong.length > 0) {
			wrong.forEach((index) => turnTo(index, puzzle.solution[index]));
			message = text(wrong.length === 1 ? "wrongOne" : "wrong");
		} else {
			const index = current.findIndex((mask, i) => mask !== puzzle.solution[i]);
			const hint = pipesHint(puzzle.size, puzzle.solution, current) || { index, mask: puzzle.solution[index], reason: "reveal" };
			turnTo(hint.index, hint.mask);
			message = text(hint.reason);
			if (hint.reason === "neighbor") {
				refs = [PIPE_DIRECTIONS.map((direction) => cellElements[pipeNeighbor(puzzle.size, hint.index, direction)]).filter(Boolean)];
			}
		}
		history.push(before);
		hints++;
		save();
		update();
		frame.hint(cellElements.filter((_, index) => turns[index] !== before[index]), message, refs);
	}

	boardElement.addEventListener("click", (event) => {
		const cell = event.target.closest(".cell");
		if (!cell || solved) {
			return;
		}
		const index = Number(cell.dataset.index);
		if (bitCount(puzzle.solution[index]) === 4) {
			return;
		}
		history.push([...turns]);
		turns[index]++;
		moves++;
		save();
		update();
	});

	const frame = Kopfnuss.registerGame({
		levels: {
			easy: { de: "5×5", en: "5×5" },
			medium: { de: "7×7", en: "7×7" },
			hard: { de: "9×9", en: "9×9" },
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
				turns = closestTurns(history.pop());
			} else {
				history.push([...turns]);
				turns = closestTurns(puzzle.turns);
			}
			save();
			update();
		},
		onLanguage: update,
	});
})();
