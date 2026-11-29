function lueckenlosSections(size, black) {
	const sections = [];
	const cellSections = Array.from({ length: size * size }, () => []);
	for (const horizontal of [true, false]) {
		for (let line = 0; line < size; line++) {
			let current = [];
			for (let k = 0; k <= size; k++) {
				const index = k < size ? (horizontal ? line * size + k : k * size + line) : -1;
				if (k < size && !black[index]) {
					current.push(index);
				} else if (current.length > 0) {
					current.forEach((cell) => cellSections[cell].push(sections.length));
					sections.push(current);
					current = [];
				}
			}
		}
	}
	return { sections, cellSections };
}

function solveLueckenlos(size, black, clues, givens, limit, randomize, nodeLimit) {
	const { sections, cellSections } = lueckenlosSections(size, black);
	const values = givens.map((value, index) => black[index] ? 0 : value);
	const rowUsed = new Array(size).fill(0);
	const colUsed = new Array(size).fill(0);
	for (let index = 0; index < values.length; index++) {
		const value = black[index] ? clues[index] : values[index];
		if (value) {
			rowUsed[Math.floor(index / size)] |= 1 << value;
			colUsed[index % size] |= 1 << value;
		}
	}
	const open = values.map((value, index) => !black[index] && value === 0 ? index : -1).filter((index) => index >= 0);
	let count = 0;
	let nodes = 0;
	let first = null;

	function fits(index, value) {
		for (const section of cellSections[index]) {
			let min = value;
			let max = value;
			for (const cell of sections[section]) {
				if (values[cell]) {
					min = Math.min(min, values[cell]);
					max = Math.max(max, values[cell]);
				}
			}
			if (max - min > sections[section].length - 1) {
				return false;
			}
		}
		return true;
	}

	function candidates(index) {
		const used = rowUsed[Math.floor(index / size)] | colUsed[index % size];
		const result = [];
		for (let value = 1; value <= size; value++) {
			if (!(used & (1 << value)) && fits(index, value)) {
				result.push(value);
			}
		}
		return result;
	}

	function search() {
		if (++nodes > nodeLimit) {
			return true;
		}
		let best = -1;
		let bestCandidates = null;
		for (const index of open) {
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
		const row = Math.floor(best / size);
		const col = best % size;
		for (const value of bestCandidates) {
			values[best] = value;
			rowUsed[row] |= 1 << value;
			colUsed[col] |= 1 << value;
			const stop = search();
			rowUsed[row] &= ~(1 << value);
			colUsed[col] &= ~(1 << value);
			values[best] = 0;
			if (stop) {
				return true;
			}
		}
		return false;
	}

	search();
	return { count: nodes > nodeLimit ? -1 : count, solution: first };
}

function lueckenlosPattern(size, density) {
	const black = new Array(size * size).fill(false);
	const target = Math.round(size * size * density);
	let placed = 0;
	while (placed < target) {
		const index = Math.floor(Math.random() * black.length);
		const mirror = black.length - 1 - index;
		if (!black[index]) {
			black[index] = true;
			black[mirror] = true;
			placed += index === mirror ? 1 : 2;
		}
	}
	return black;
}

function generateLueckenlos(size, density, givensTarget) {
	for (;;) {
		const black = lueckenlosPattern(size, density);
		const empty = new Array(size * size).fill(0);
		const fill = solveLueckenlos(size, black, empty, empty, 1, true, 2000);
		if (!fill.solution) {
			continue;
		}
		const solution = fill.solution;
		const clues = new Array(size * size).fill(0);
		const rowUsed = new Array(size).fill(0);
		const colUsed = new Array(size).fill(0);
		solution.forEach((value, index) => {
			rowUsed[Math.floor(index / size)] |= 1 << value;
			colUsed[index % size] |= 1 << value;
		});
		black.forEach((isBlack, index) => {
			if (!isBlack || Math.random() < 0.5) {
				return;
			}
			const row = Math.floor(index / size);
			const col = index % size;
			const free = [];
			for (let value = 1; value <= size; value++) {
				if (!((rowUsed[row] | colUsed[col]) & (1 << value))) {
					free.push(value);
				}
			}
			if (free.length > 0) {
				const value = free[Math.floor(Math.random() * free.length)];
				clues[index] = value;
				rowUsed[row] |= 1 << value;
				colUsed[col] |= 1 << value;
			}
		});
		const givens = [...solution];
		const order = givens.map((_, index) => index).filter((index) => !black[index]);
		for (let i = order.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[order[i], order[j]] = [order[j], order[i]];
		}
		let remaining = order.length;
		for (const index of order) {
			if (remaining <= givensTarget) {
				break;
			}
			const value = givens[index];
			givens[index] = 0;
			if (solveLueckenlos(size, black, clues, givens, 2, false, 3000).count === 1) {
				remaining--;
			} else {
				givens[index] = value;
			}
		}
		return { size, black, clues, givens, solution };
	}
}
