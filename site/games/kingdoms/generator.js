function generateKingdoms(size) {
	for (;;) {
		const crowns = placeCrowns(size);
		const regions = growRegions(size, crowns);
		for (let step = 0; step < size * size; step++) {
			const other = findSolutions(size, regions, 2).find((solution) => solution.some((col, row) => col !== crowns[row]));
			if (!other) {
				return { size, regions, crowns };
			}
			if (!breakSolution(size, regions, crowns, other)) {
				break;
			}
		}
	}
}

function shuffled(items) {
	const result = [...items];
	for (let i = result.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[result[i], result[j]] = [result[j], result[i]];
	}
	return result;
}

function neighbors(size, index) {
	const row = Math.floor(index / size);
	const col = index % size;
	const result = [];
	if (row > 0) result.push(index - size);
	if (row < size - 1) result.push(index + size);
	if (col > 0) result.push(index - 1);
	if (col < size - 1) result.push(index + 1);
	return result;
}

function placeCrowns(size) {
	const crowns = [];
	const used = new Array(size).fill(false);
	const columns = [...Array(size).keys()];
	function place(row) {
		if (row === size) {
			return true;
		}
		for (const col of shuffled(columns)) {
			if (used[col] || (row > 0 && Math.abs(col - crowns[row - 1]) <= 1)) {
				continue;
			}
			used[col] = true;
			crowns.push(col);
			if (place(row + 1)) {
				return true;
			}
			crowns.pop();
			used[col] = false;
		}
		return false;
	}
	place(0);
	return crowns;
}

function growRegions(size, crowns) {
	const regions = new Array(size * size).fill(-1);
	const candidates = [];
	crowns.forEach((col, row) => {
		const index = row * size + col;
		regions[index] = row;
		neighbors(size, index).forEach((n) => candidates.push([n, row]));
	});
	while (candidates.length > 0) {
		const pick = Math.floor(Math.random() * candidates.length);
		const [index, region] = candidates[pick];
		candidates[pick] = candidates[candidates.length - 1];
		candidates.pop();
		if (regions[index] === -1) {
			regions[index] = region;
			neighbors(size, index).forEach((n) => candidates.push([n, region]));
		}
	}
	return regions;
}

function staysConnected(size, regions, removed) {
	const region = regions[removed];
	const cells = [];
	regions.forEach((r, index) => {
		if (r === region && index !== removed) {
			cells.push(index);
		}
	});
	if (cells.length === 0) {
		return false;
	}
	const seen = new Set([cells[0]]);
	const queue = [cells[0]];
	while (queue.length > 0) {
		for (const n of neighbors(size, queue.pop())) {
			if (n !== removed && regions[n] === region && !seen.has(n)) {
				seen.add(n);
				queue.push(n);
			}
		}
	}
	return seen.size === cells.length;
}

function breakSolution(size, regions, crowns, other) {
	const crownCells = new Set(crowns.map((col, row) => row * size + col));
	const cells = other.map((col, row) => row * size + col).filter((index) => !crownCells.has(index));
	for (const index of shuffled(cells)) {
		const targets = shuffled(neighbors(size, index).map((n) => regions[n]).filter((r) => r !== regions[index]));
		if (targets.length > 0 && staysConnected(size, regions, index)) {
			regions[index] = targets[0];
			return true;
		}
	}
	return false;
}

function findSolutions(size, regions, limit) {
	const usedColumns = new Array(size).fill(false);
	const usedRegions = new Array(size).fill(false);
	const current = [];
	const solutions = [];
	function place(row) {
		if (row === size) {
			solutions.push([...current]);
			return solutions.length >= limit;
		}
		for (let col = 0; col < size; col++) {
			const region = regions[row * size + col];
			if (usedColumns[col] || usedRegions[region] || (row > 0 && Math.abs(col - current[row - 1]) <= 1)) {
				continue;
			}
			usedColumns[col] = usedRegions[region] = true;
			current.push(col);
			const stop = place(row + 1);
			current.pop();
			usedColumns[col] = usedRegions[region] = false;
			if (stop) {
				return true;
			}
		}
		return false;
	}
	place(0);
	return solutions;
}
