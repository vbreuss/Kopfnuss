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
