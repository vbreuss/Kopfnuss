(function () {
	const LEVELS = { easy: { size: 7, islands: 8 }, medium: { size: 9, islands: 14 }, hard: { size: 11, islands: 20, needsCut: true } };
	const SVG = "http://www.w3.org/2000/svg";
	const STRINGS = {
		de: {
			islands: "Inseln",
			hints: "Tipps",
			crossing: "Brücken dürfen sich nicht kreuzen",
			wrong: "Diese Brücken waren falsch und sind jetzt weg.",
			wrongOne: "Diese Brücke war falsch und ist jetzt weg.",
			onlyOne: "[Diese Insel] kann nur noch in eine Richtung Brücken bauen. Also kommt dort eine hin.",
			needs: "[Diese Insel] braucht noch {0} Brücken. [Die anderen Richtungen] schaffen zusammen nicht so viele, also muss hier eine hin.",
			cut: "Brücken [dieser Insel] in die anderen Richtungen würden [ein paar Inseln] vom Rest abschneiden. Also muss hier eine hin.",
			reveal: "Diese Brücke gehört zur Lösung.",
		},
		en: {
			islands: "islands",
			hints: "Hints",
			crossing: "Bridges must not cross",
			wrong: "These bridges were wrong and are gone now.",
			wrongOne: "This bridge was wrong and is gone now.",
			onlyOne: "[This island] can only build bridges in one direction now, so one goes there.",
			needs: "[This island] still needs {0} bridges. [The other directions] can't take that many together, so one must go here.",
			cut: "Bridges from [this island] in the other directions would cut [a few islands] off from the rest. So one must go here.",
			reveal: "This bridge is part of the solution.",
		},
	};
	const RULES = {
		de: {
			goal: "Verbinde alle Inseln mit Brücken, so dass jede Insel so viele Brücken hat, wie ihre Zahl sagt.",
			steps: [
				"Brücken verlaufen gerade, waagrecht oder senkrecht, von Insel zu Insel.",
				"Zwischen zwei Inseln gibt es höchstens zwei Brücken, und Brücken kreuzen sich nicht.",
				"Am Ende müssen alle Inseln zusammenhängen.",
				"Inseln mit der richtigen Zahl an Brücken färben sich ein, bei zu vielen werden sie rot.",
			],
			controls: [
				"Zieh von einer Insel in eine Richtung, um dort eine Brücke zu bauen. Noch einmal ziehen baut eine zweite, ein drittes Mal entfernt beide.",
				"Oder tippe zwei Inseln nacheinander an. Eine angetippte Insel zeigt ihre möglichen Brücken gestrichelt.",
				"Mit der Maus zeigt eine Insel Pfeile in alle möglichen Richtungen. Klick einen Pfeil, um dort eine Brücke zu bauen.",
				"Tippe auf eine Brücke, um sie zu entfernen. Von einer doppelten verschwindet eine.",
				"Tipp entfernt falsche Brücken oder baut eine Brücke, die du schon herausfinden kannst, und erklärt warum.",
			],
		},
		en: {
			goal: "Connect all islands with bridges so that every island has as many bridges as its number says.",
			steps: [
				"Bridges run straight, across or down, from island to island.",
				"There are at most two bridges between two islands, and bridges never cross.",
				"In the end, all islands must be connected.",
				"Islands with the right number of bridges light up, with too many they turn red.",
			],
			controls: [
				"Drag from an island in a direction to build a bridge there. Drag again for a second one, a third time removes both.",
				"Or tap two islands one after the other. A tapped island shows its possible bridges as dashed lines.",
				"With a mouse, an island shows arrows in every possible direction. Click an arrow to build a bridge there.",
				"Tap a bridge to remove it. A double bridge loses one.",
				"Hint removes wrong bridges or builds a bridge you can already work out, and explains why.",
			],
		},
	};

	const boardElement = document.getElementById("board");

	let puzzle = null;
	let crossings = [];
	let values = [];
	let history = [];
	let hints = 0;
	let selected = null;
	let gesture = null;
	let solved = false;
	let hovered = null;
	let bridgeLayer = null;
	let optionLayer = null;
	let arrowLayer = null;
	let islandElements = [];

	function text(key, value) {
		return STRINGS[Kopfnuss.language][key].replaceAll("{0}", value);
	}

	function element(tag, attributes) {
		const node = document.createElementNS(SVG, tag);
		for (const [name, value] of Object.entries(attributes)) {
			node.setAttribute(name, value);
		}
		return node;
	}

	function start(saved) {
		if (saved) {
			({ puzzle, values, history, hints } = saved);
		} else {
			const { size, islands, needsCut } = LEVELS[frame.level];
			puzzle = generateIslands(size, islands, needsCut);
			values = new Array(puzzle.edges.length).fill(0);
			history = [];
			hints = 0;
		}
		crossings = islandCrossings(puzzle.islands, puzzle.edges);
		selected = null;
		hovered = null;
		solved = false;
		renderBoard();
		update();
	}

	function save() {
		frame.save({ puzzle, values, history, hints });
	}

	function center(index) {
		const island = puzzle.islands[index];
		return [island.col + 0.5, island.row + 0.5];
	}

	function renderBoard() {
		const size = puzzle.size;
		boardElement.innerHTML = "";
		const svg = element("svg", { viewBox: "0 0 " + size + " " + size });
		optionLayer = element("g", { class: "options" });
		bridgeLayer = element("g", { class: "bridges" });
		svg.append(optionLayer, bridgeLayer);
		islandElements = puzzle.islands.map((_, index) => {
			const [x, y] = center(index);
			const group = element("g", { class: "island" });
			group.dataset.index = index;
			group.append(element("circle", { class: "hit", cx: x, cy: y, r: 0.5 }));
			group.append(element("circle", { class: "disc", cx: x, cy: y, r: 0.38 }));
			const label = element("text", { x, y: y + 0.16 });
			label.textContent = puzzle.clues[index];
			group.append(label);
			svg.append(group);
			return group;
		});
		arrowLayer = element("g", { class: "arrows" });
		svg.append(arrowLayer);
		boardElement.append(svg);
	}

	function sums() {
		const result = new Array(puzzle.islands.length).fill(0);
		puzzle.edges.forEach((edge, index) => {
			result[edge.a] += values[index];
			result[edge.b] += values[index];
		});
		return result;
	}

	function drawLine(layer, edge, offset, className) {
		const [x1, y1] = center(edge.a);
		const [x2, y2] = center(edge.b);
		const dx = edge.horizontal ? 0 : offset;
		const dy = edge.horizontal ? offset : 0;
		layer.append(element("line", { class: className, x1: x1 + dx, y1: y1 + dy, x2: x2 + dx, y2: y2 + dy }));
	}

	function drawArrows() {
		arrowLayer.innerHTML = "";
		if (hovered === null || solved) {
			return;
		}
		const [x, y] = center(hovered);
		puzzle.edges.forEach((edge, index) => {
			if ((edge.a !== hovered && edge.b !== hovered) || values[index] === 2 || crossings[index].some((other) => values[other] > 0)) {
				return;
			}
			const [ox, oy] = center(edge.a === hovered ? edge.b : edge.a);
			const angle = Math.atan2(oy - y, ox - x) * 180 / Math.PI;
			const arrow = element("g", { class: "arrow", transform: "translate(" + x + " " + y + ") rotate(" + angle + ") translate(0.56 0)" });
			arrow.dataset.edge = index;
			arrow.append(element("circle", { class: "hit", r: 0.24 }));
			arrow.append(element("polygon", { points: "0.14,0 -0.08,-0.14 -0.08,0.14" }));
			arrowLayer.append(arrow);
		});
	}

	function update() {
		bridgeLayer.innerHTML = "";
		optionLayer.innerHTML = "";
		puzzle.edges.forEach((edge, index) => {
			if (values[index] > 0) {
				drawLine(bridgeLayer, edge, 0, "bridge-hit");
				bridgeLayer.lastChild.dataset.edge = index;
			}
			if (values[index] === 1) {
				drawLine(bridgeLayer, edge, 0, "bridge");
			} else if (values[index] === 2) {
				drawLine(bridgeLayer, edge, -0.11, "bridge");
				drawLine(bridgeLayer, edge, 0.11, "bridge");
			}
			if (selected !== null && values[index] === 0 && (edge.a === selected || edge.b === selected)) {
				drawLine(optionLayer, edge, 0, "option");
			}
		});
		const current = sums();
		islandElements.forEach((group, index) => {
			group.classList.toggle("done", current[index] === puzzle.clues[index]);
			group.classList.toggle("over", current[index] > puzzle.clues[index]);
			group.classList.toggle("selected", index === selected);
		});
		const done = current.filter((sum, index) => sum === puzzle.clues[index]).length;
		const wasSolved = solved;
		solved = done === puzzle.islands.length && islandsConnected(puzzle.islands.length, puzzle.edges, values);
		frame.progress(done + " / " + puzzle.islands.length + " " + text("islands"));
		frame.tool("undo", !solved && history.length > 0);
		frame.tool("reset", !solved && values.some((value) => value > 0));
		frame.tool("hint", !solved);
		drawArrows();
		if (solved && !wasSolved) {
			selected = null;
			islandElements.forEach((group) => group.classList.remove("selected"));
			optionLayer.innerHTML = "";
			frame.finish({ won: true, cells: islandElements, stats: [[text("hints"), hints]], picture: pictureSvg() });
		}
	}

	/** The islands with all their bridges, cropped to where the islands are, for the start page; larger boards leave out the numbers, which would be too small to read. */
	function pictureSvg() {
		const points = puzzle.islands.map((_, index) => center(index).map((value) => value * 100));
		const xs = points.map(([x]) => x);
		const ys = points.map(([, y]) => y);
		const left = Math.min(...xs) - 54;
		const top = Math.min(...ys) - 54;
		const bridges = puzzle.edges.map((edge, index) => {
			const [x1, y1] = points[edge.a];
			const [x2, y2] = points[edge.b];
			return (values[index] === 2 ? [-15, 15] : values[index] === 1 ? [0] : []).map((offset) => {
				const dx = edge.horizontal ? 0 : offset;
				const dy = edge.horizontal ? offset : 0;
				return "M" + (x1 + dx) + " " + (y1 + dy) + "L" + (x2 + dx) + " " + (y2 + dy);
			}).join("");
		}).join("");
		const islands = points.map(([x, y], index) => '<circle class="on" cx="' + x + '" cy="' + y + '" r="46" stroke-width="7"/>' + (puzzle.size <= 7 ? '<text class="dot-text" x="' + x + '" y="' + (y + 21) + '">' + puzzle.clues[index] + "</text>" : "")).join("");
		return '<svg viewBox="' + left + " " + top + " " + (Math.max(...xs) + 54 - left) + " " + (Math.max(...ys) + 54 - top) + '"><path class="frame" d="' + bridges + '" stroke-width="11"/>'
			+ '<g font-size="60" font-weight="900" text-anchor="middle">' + islands + "</g></svg>";
	}

	function cycle(edgeIndex) {
		const next = (values[edgeIndex] + 1) % 3;
		if (next > 0 && crossings[edgeIndex].some((other) => values[other] > 0)) {
			frame.message(text("crossing"));
			return;
		}
		history.push([...values]);
		values[edgeIndex] = next;
		save();
	}

	function edgeBetween(a, b) {
		return puzzle.edges.findIndex((edge) => (edge.a === a && edge.b === b) || (edge.a === b && edge.b === a));
	}

	function edgeInDirection(island, dRow, dCol) {
		return puzzle.edges.findIndex((edge) => {
			if (edge.a !== island && edge.b !== island) {
				return false;
			}
			const other = puzzle.islands[edge.a === island ? edge.b : edge.a];
			const from = puzzle.islands[island];
			return Math.sign(other.row - from.row) === dRow && Math.sign(other.col - from.col) === dCol;
		});
	}

	function giveHint() {
		const before = [...values];
		const wrong = values.map((value, index) => value > puzzle.solution[index] ? index : -1).filter((index) => index >= 0);
		let message;
		let refs = [];
		if (wrong.length > 0) {
			wrong.forEach((index) => values[index] = 0);
			message = text(wrong.length === 1 ? "wrongOne" : "wrong");
		} else {
			const hint = islandsHint(puzzle.islands, puzzle.clues, puzzle.edges, crossings, values)
				|| { edge: values.findIndex((value, index) => value < puzzle.solution[index]), reason: "reveal", refs: [] };
			values[hint.edge]++;
			message = text(hint.reason, hint.count);
			refs = hint.refs.map((group) => group.map((island) => islandElements[island]));
		}
		history.push(before);
		hints++;
		save();
		update();
		const islands = values.flatMap((value, edge) => value !== before[edge] ? [puzzle.edges[edge].a, puzzle.edges[edge].b] : []);
		frame.hint([...new Set(islands)].map((island) => islandElements[island]), message, refs);
	}

	function islandAt(event) {
		const group = event.target.closest(".island");
		return group ? Number(group.dataset.index) : null;
	}

	boardElement.addEventListener("pointerdown", (event) => {
		const island = islandAt(event);
		if (island === null || solved) {
			return;
		}
		event.preventDefault();
		boardElement.setPointerCapture(event.pointerId);
		gesture = { island, x: event.clientX, y: event.clientY };
	});

	boardElement.addEventListener("pointermove", (event) => {
		if (event.pointerType !== "mouse" || !puzzle) {
			return;
		}
		const rect = boardElement.querySelector("svg").getBoundingClientRect();
		const x = (event.clientX - rect.left) / rect.width * puzzle.size;
		const y = (event.clientY - rect.top) / rect.height * puzzle.size;
		let nearest = null;
		let best = 0.95;
		puzzle.islands.forEach((_, index) => {
			const [cx, cy] = center(index);
			const distance = Math.hypot(cx - x, cy - y);
			if (distance < best) {
				best = distance;
				nearest = index;
			}
		});
		if (nearest !== hovered) {
			hovered = nearest;
			drawArrows();
		}
	});

	boardElement.addEventListener("pointerleave", () => {
		if (hovered !== null) {
			hovered = null;
			drawArrows();
		}
	});

	boardElement.addEventListener("pointerup", (event) => {
		const target = !gesture && !solved && event.target.closest(".arrow, .bridge-hit");
		if (target) {
			const edge = Number(target.dataset.edge);
			if (target.classList.contains("arrow")) {
				cycle(edge);
			} else {
				history.push([...values]);
				values[edge]--;
				save();
			}
			selected = null;
			update();
			return;
		}
		if (!gesture) {
			if (islandAt(event) === null && selected !== null) {
				selected = null;
				update();
			}
			return;
		}
		const { island, x, y } = gesture;
		gesture = null;
		const cell = boardElement.getBoundingClientRect().width / puzzle.size;
		const dx = event.clientX - x;
		const dy = event.clientY - y;
		if (Math.max(Math.abs(dx), Math.abs(dy)) > cell * 0.4) {
			const horizontal = Math.abs(dx) > Math.abs(dy);
			const edge = edgeInDirection(island, horizontal ? 0 : Math.sign(dy), horizontal ? Math.sign(dx) : 0);
			if (edge >= 0) {
				cycle(edge);
			}
			selected = null;
		} else if (selected !== null && selected !== island && edgeBetween(selected, island) >= 0) {
			cycle(edgeBetween(selected, island));
			selected = null;
		} else {
			selected = selected === island ? null : island;
		}
		update();
	});

	boardElement.addEventListener("pointercancel", () => {
		gesture = null;
	});

	const frame = Kopfnuss.registerGame({
		levels: {
			easy: { de: "7×7, 8 Inseln", en: "7×7, 8 islands" },
			medium: { de: "9×9, 14 Inseln", en: "9×9, 14 islands" },
			hard: { de: "11×11, 20 Inseln", en: "11×11, 20 islands" },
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
				values = history.pop();
			} else {
				history.push([...values]);
				values = new Array(values.length).fill(0);
			}
			selected = null;
			save();
			update();
		},
		onLanguage: update,
	});
})();
