function allAroundNeighborhoods(size) {
	return [...Array(size * size).keys()].map((index) => {
		const row = Math.floor(index / size);
		const col = index % size;
		const cells = [];
		for (let r = Math.max(0, row - 1); r <= Math.min(size - 1, row + 1); r++) {
			for (let c = Math.max(0, col - 1); c <= Math.min(size - 1, col + 1); c++) {
				cells.push(r * size + c);
			}
		}
		return cells;
	});
}

function allAroundDeduce(size, clues, neighborhoods) {
	const grid = new Array(size * size).fill(null);
	let changed = true;
	while (changed) {
		changed = false;
		clues.forEach((clue, index) => {
			if (clue === null) {
				return;
			}
			const cells = neighborhoods[index];
			const filled = cells.filter((cell) => grid[cell] === true).length;
			const open = cells.filter((cell) => grid[cell] === null);
			if (open.length === 0) {
				return;
			}
			if (filled === clue) {
				open.forEach((cell) => grid[cell] = false);
				changed = true;
			} else if (filled + open.length === clue) {
				open.forEach((cell) => grid[cell] = true);
				changed = true;
			}
		});
	}
	return grid;
}

/**
 * Finds one cell that follows from a single number, where known is true for filled, false for surely empty and null for open.
 * A 0 comes first, then a number whose cells are all there, then a number that needs every open cell around it.
 */
function allAroundHint(clues, neighborhoods, known) {
	const found = { zero: [], satisfied: [], needsAll: [] };
	clues.forEach((clue, index) => {
		if (clue === null) {
			return;
		}
		const cells = neighborhoods[index];
		const open = cells.filter((cell) => known[cell] === null);
		const filled = cells.filter((cell) => known[cell] === true).length;
		if (open.length === 0) {
			return;
		}
		const reason = clue === 0 ? "zero" : filled === clue ? "satisfied" : filled + open.length === clue ? "needsAll" : null;
		if (reason) {
			found[reason].push({ index: open[0], fill: reason === "needsAll", reason, clue: index });
		}
	});
	const best = Object.values(found).find((steps) => steps.length > 0);
	return best ? best[Math.floor(Math.random() * best.length)] : null;
}

/**
 * The share of cells a 0 or a full number settles alone, without combining numbers; puzzles above half are boring.
 */
function allAroundTrivialShare(clues, neighborhoods) {
	const settled = new Set();
	clues.forEach((clue, index) => {
		if (clue === 0 || clue === neighborhoods[index].length) {
			neighborhoods[index].forEach((cell) => settled.add(cell));
		}
	});
	return settled.size / clues.length;
}

function generateAllAround(size, solution, keep) {
	const neighborhoods = allAroundNeighborhoods(size);
	const clues = neighborhoods.map((cells) => cells.filter((cell) => solution[cell]).length);
	const solvable = () => allAroundDeduce(size, clues, neighborhoods).every((value, index) => value === solution[index]);
	if (!solvable()) {
		return null;
	}
	const shuffled = [...clues.keys()];
	for (let i = shuffled.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
	}
	const trivial = (index) => clues[index] === 0 || clues[index] === neighborhoods[index].length;
	const order = [...shuffled.filter(trivial), ...shuffled.filter((index) => !trivial(index))];
	let shown = clues.length;
	const target = Math.round(clues.length * keep);
	for (const index of order) {
		if (shown <= target) {
			break;
		}
		const clue = clues[index];
		clues[index] = null;
		if (solvable()) {
			shown--;
		} else {
			clues[index] = clue;
		}
	}
	return allAroundTrivialShare(clues, neighborhoods) > 0.5 ? null : clues;
}
