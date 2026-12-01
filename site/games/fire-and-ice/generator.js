const FIRE = 1;
const ICE = 2;

function generateHalves(size, tryOut, keep = 0) {
	const solution = fillHalves(size);
	const givens = [...solution];
	const signs = shuffled(halvesEdges(size)).slice(0, Math.round(size * size / 3)).map(([a, b]) => ({ a, b, same: solution[a] === solution[b] }));
	const clues = [...shuffled([...givens.keys()]), ...signs];
	let shown = givens.length;
	for (const clue of clues) {
		if (typeof clue === "number") {
			if (shown <= Math.round(givens.length * keep)) {
				continue;
			}
			givens[clue] = 0;
			shown--;
			if (!halvesSolve(size, givens, signs.filter((sign) => !sign.removed), tryOut)) {
				givens[clue] = solution[clue];
				shown++;
			}
		} else {
			clue.removed = true;
			if (!halvesSolve(size, givens, signs.filter((sign) => !sign.removed), tryOut)) {
				clue.removed = false;
			}
		}
	}
	return { size, solution, givens, signs: signs.filter((sign) => !sign.removed).map(({ a, b, same }) => ({ a, b, same })) };
}

function shuffled(items) {
	const result = [...items];
	for (let i = result.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[result[i], result[j]] = [result[j], result[i]];
	}
	return result;
}

function halvesEdges(size) {
	const edges = [];
	for (let index = 0; index < size * size; index++) {
		if (index % size < size - 1) {
			edges.push([index, index + 1]);
		}
		if (index + size < size * size) {
			edges.push([index, index + size]);
		}
	}
	return edges;
}

function halvesLines(size) {
	const lines = [];
	for (let i = 0; i < size; i++) {
		const row = [];
		const column = [];
		for (let j = 0; j < size; j++) {
			row.push(i * size + j);
			column.push(j * size + i);
		}
		lines.push({ kind: "Row", cells: row }, { kind: "Column", cells: column });
	}
	return lines;
}

function fillHalves(size) {
	const cells = new Array(size * size).fill(0);
	const lines = halvesLines(size);
	function place(index) {
		if (index === cells.length) {
			return true;
		}
		for (const value of shuffled([FIRE, ICE])) {
			cells[index] = value;
			if (halvesValid(size, cells, [], lines) && place(index + 1)) {
				return true;
			}
		}
		cells[index] = 0;
		return false;
	}
	place(0);
	return cells;
}

function halvesValid(size, cells, signs, lines) {
	for (const { cells: line } of lines) {
		let fire = 0;
		let ice = 0;
		for (let i = 0; i < size; i++) {
			const value = cells[line[i]];
			if (value === FIRE) fire++;
			if (value === ICE) ice++;
			if (i >= 2 && value && value === cells[line[i - 1]] && value === cells[line[i - 2]]) {
				return false;
			}
		}
		if (fire > size / 2 || ice > size / 2) {
			return false;
		}
	}
	return signs.every(({ a, b, same }) => !cells[a] || !cells[b] || (cells[a] === cells[b]) === same);
}

function halvesStep(size, signs, cells, lines) {
	for (const [sign, { a, b, same }] of signs.entries()) {
		for (const [known, open] of [[a, b], [b, a]]) {
			if (cells[known] && !cells[open]) {
				return { index: open, value: same ? cells[known] : 3 - cells[known], reason: same ? "equal" : "opposite", sign, refs: [[a, b]] };
			}
		}
	}
	for (const { cells: line } of lines) {
		for (let i = 0; i + 1 < size; i++) {
			const value = cells[line[i]];
			if (!value || value !== cells[line[i + 1]]) {
				continue;
			}
			for (const next of [i - 1, i + 2]) {
				if (next >= 0 && next < size && !cells[line[next]]) {
					return { index: line[next], value: 3 - value, reason: "pair", refs: [[line[i], line[i + 1]]] };
				}
			}
		}
	}
	for (const { cells: line } of lines) {
		for (let i = 0; i + 2 < size; i++) {
			const value = cells[line[i]];
			if (value && value === cells[line[i + 2]] && !cells[line[i + 1]]) {
				return { index: line[i + 1], value: 3 - value, reason: "gap", refs: [[line[i], line[i + 2]]] };
			}
		}
	}
	for (const { kind, cells: line } of lines) {
		const open = line.find((index) => !cells[index]);
		if (open === undefined) {
			continue;
		}
		for (const value of [FIRE, ICE]) {
			if (line.filter((index) => cells[index] === value).length === size / 2) {
				return { index: open, value: 3 - value, reason: "full" + kind, refs: [line.filter((index) => cells[index] !== value), line.filter((index) => cells[index] === value)] };
			}
		}
	}
	return null;
}

function halvesPropagate(size, signs, cells, lines) {
	for (;;) {
		if (!halvesValid(size, cells, signs, lines)) {
			return false;
		}
		const step = halvesStep(size, signs, cells, lines);
		if (!step) {
			return true;
		}
		cells[step.index] = step.value;
	}
}

function halvesHint(size, signs, cells, tryOut = true) {
	const lines = halvesLines(size);
	const step = halvesStep(size, signs, cells, lines);
	if (step || !tryOut) {
		return step;
	}
	for (let index = 0; index < cells.length; index++) {
		if (cells[index]) {
			continue;
		}
		for (const value of [FIRE, ICE]) {
			const tried = [...cells];
			tried[index] = value;
			if (!halvesPropagate(size, signs, tried, lines)) {
				return { index, value: 3 - value, reason: "tryOut", refs: [] };
			}
		}
	}
	return null;
}

function halvesSolve(size, givens, signs, tryOut) {
	const cells = [...givens];
	const lines = halvesLines(size);
	for (;;) {
		if (!halvesPropagate(size, signs, cells, lines)) {
			return null;
		}
		if (cells.every(Boolean)) {
			return cells;
		}
		const step = tryOut && halvesHint(size, signs, cells, true);
		if (!step) {
			return null;
		}
		cells[step.index] = step.value;
	}
}
