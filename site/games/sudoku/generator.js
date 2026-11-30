function sudokuBox(size) {
	return size === 4 ? [2, 2] : size === 6 ? [2, 3] : [3, 3];
}

function sudokuPeers(size) {
	const [boxRows, boxCols] = sudokuBox(size);
	return [...Array(size * size).keys()].map((index) => {
		const row = Math.floor(index / size);
		const col = index % size;
		const boxRow = row - row % boxRows;
		const boxCol = col - col % boxCols;
		const peers = new Set();
		for (let i = 0; i < size; i++) {
			peers.add(row * size + i);
			peers.add(i * size + col);
			peers.add((boxRow + Math.floor(i / boxCols)) * size + boxCol + i % boxCols);
		}
		peers.delete(index);
		return [...peers];
	});
}

function solveSudoku(size, grid, peers, limit, randomize) {
	const values = [...grid];
	let count = 0;
	let first = null;
	function candidates(index) {
		const used = new Set(peers[index].map((peer) => values[peer]));
		const result = [];
		for (let value = 1; value <= size; value++) {
			if (!used.has(value)) {
				result.push(value);
			}
		}
		return result;
	}
	function search() {
		let best = -1;
		let bestCandidates = null;
		for (let index = 0; index < values.length; index++) {
			if (values[index] === 0) {
				const options = candidates(index);
				if (options.length === 0) {
					return false;
				}
				if (!bestCandidates || options.length < bestCandidates.length) {
					best = index;
					bestCandidates = options;
				}
			}
		}
		if (best === -1) {
			count++;
			first ??= [...values];
			return count >= limit;
		}
		if (randomize) {
			for (let i = bestCandidates.length - 1; i > 0; i--) {
				const j = Math.floor(Math.random() * (i + 1));
				[bestCandidates[i], bestCandidates[j]] = [bestCandidates[j], bestCandidates[i]];
			}
		}
		for (const value of bestCandidates) {
			values[best] = value;
			if (search()) {
				return true;
			}
		}
		values[best] = 0;
		return false;
	}
	search();
	return { count, solution: first };
}

function generateSudoku(size, givens) {
	const peers = sudokuPeers(size);
	const solution = solveSudoku(size, new Array(size * size).fill(0), peers, 1, true).solution;
	const grid = [...solution];
	const order = [...grid.keys()];
	for (let i = order.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[order[i], order[j]] = [order[j], order[i]];
	}
	let filled = grid.length;
	for (const index of order) {
		if (filled <= givens) {
			break;
		}
		const value = grid[index];
		grid[index] = 0;
		if (solveSudoku(size, grid, peers, 2, false).count === 1) {
			filled--;
		} else {
			grid[index] = value;
		}
	}
	return { size, solution, givens: grid };
}

/**
 * Finds the simplest next step from the filled values (0 for empty): a box, row or column with one empty cell,
 * a symbol with only one place in a box, row or column, a cell with only one symbol left, or a cell where every
 * other symbol leads to a contradiction after a few forced steps.
 */
function sudokuHint(size, values, peers) {
	const simple = sudokuSimpleHint(size, values, peers);
	if (simple) {
		return simple.contradiction ? null : simple;
	}
	const symbols = [...Array(size).keys()].map((k) => k + 1);
	const fits = (index, value) => values[index] === 0 && !peers[index].some((peer) => values[peer] === value);
	const fails = (index, value) => {
		const state = [...values];
		state[index] = value;
		for (;;) {
			const step = sudokuSimpleHint(size, state, peers);
			if (!step) {
				return false;
			}
			if (step.contradiction) {
				return true;
			}
			state[step.index] = step.value;
		}
	};
	const order = values.map((_, index) => index).filter((index) => values[index] === 0);
	const options = order.map((index) => symbols.filter((value) => fits(index, value)));
	const byCount = order.map((index, i) => i).sort((a, b) => options[a].length - options[b].length);
	for (const i of byCount) {
		const left = options[i].filter((value) => !fails(order[i], value));
		if (left.length === 1) {
			return { index: order[i], value: left[0], reason: "tryOut", refs: [] };
		}
	}
	return null;
}

function sudokuSimpleHint(size, values, peers) {
	const [boxRows, boxCols] = sudokuBox(size);
	const symbols = [...Array(size).keys()].map((k) => k + 1);
	const units = [];
	for (let i = 0; i < size; i++) {
		const boxRow = Math.floor(i / (size / boxCols)) * boxRows;
		const boxCol = (i % (size / boxCols)) * boxCols;
		units.push(
			{ kind: "Box", cells: symbols.map((k) => (boxRow + Math.floor((k - 1) / boxCols)) * size + boxCol + (k - 1) % boxCols) },
			{ kind: "Row", cells: symbols.map((k) => i * size + k - 1) },
			{ kind: "Column", cells: symbols.map((k) => (k - 1) * size + i) },
		);
	}
	const fits = (index, value) => values[index] === 0 && !peers[index].some((peer) => values[peer] === value);

	for (const unit of units) {
		const empty = unit.cells.filter((index) => values[index] === 0);
		if (empty.length === 1) {
			const value = symbols.find((v) => !unit.cells.some((index) => values[index] === v));
			return { index: empty[0], value, reason: "last" + unit.kind, refs: [unit.cells] };
		}
	}
	for (const unit of units) {
		for (const value of symbols) {
			if (unit.cells.some((index) => values[index] === value)) {
				continue;
			}
			const places = unit.cells.filter((index) => fits(index, value));
			if (places.length === 0) {
				return { contradiction: true };
			}
			if (places.length === 1) {
				const blockers = unit.cells
					.filter((index) => values[index] === 0 && index !== places[0])
					.flatMap((index) => peers[index].filter((peer) => values[peer] === value));
				return { index: places[0], value, reason: "only" + unit.kind, refs: [unit.cells, [...new Set(blockers)]] };
			}
		}
	}
	for (let index = 0; index < values.length; index++) {
		const options = symbols.filter((value) => fits(index, value));
		if (values[index] === 0 && options.length === 0) {
			return { contradiction: true };
		}
		if (options.length === 1) {
			return { index, value: options[0], reason: "single", refs: [peers[index].filter((peer) => values[peer] !== 0)] };
		}
	}
	return null;
}
