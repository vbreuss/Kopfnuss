function runs(line) {
	return line.join("").split(/0+/).filter(Boolean).map((run) => run.length);
}

function lineOptions(clue, known) {
	const length = known.length;
	const canFill = new Array(length).fill(false);
	const canEmpty = new Array(length).fill(false);
	const line = new Array(length).fill(false);
	const dead = new Set();
	function place(block, start) {
		const key = block * (length + 2) + start;
		if (dead.has(key)) {
			return false;
		}
		if (block === clue.length) {
			if (known.slice(start).includes(true)) {
				dead.add(key);
				return false;
			}
			line.forEach((filled, i) => filled ? canFill[i] = true : canEmpty[i] = true);
			return true;
		}
		const run = clue[block];
		let found = false;
		for (let at = start; at + run <= length; at++) {
			if (at > start && known[at - 1] === true) {
				break;
			}
			if (known.slice(at, at + run).includes(false) || known[at + run] === true) {
				continue;
			}
			line.fill(true, at, at + run);
			found = place(block + 1, at + run + 1) || found;
			line.fill(false, at, at + run);
		}
		if (!found) {
			dead.add(key);
		}
		return found;
	}
	place(0, 0);
	return { canFill, canEmpty };
}

/**
 * Solves a picture with row and column logic only, the way a child would without guessing.
 * Returns the number of cells that stay undecided; 0 means the picture has exactly one solution and needs no guessing.
 */
function undecidedCells(rows) {
	const height = rows.length;
	const width = rows[0].length;
	const solution = rows.map((row) => [...row].map((c) => c === "." ? 0 : 1));
	const lines = [
		...solution.map((_, r) => [...Array(width).keys()].map((c) => [r, c])),
		...[...Array(width).keys()].map((c) => [...Array(height).keys()].map((r) => [r, c])),
	].map((cells) => ({ cells, clue: runs(cells.map(([r, c]) => solution[r][c])) }));
	const known = solution.map((row) => row.map(() => null));
	let changed = true;
	while (changed) {
		changed = false;
		for (const { clue, cells } of lines) {
			const { canFill, canEmpty } = lineOptions(clue, cells.map(([r, c]) => known[r][c]));
			cells.forEach(([r, c], i) => {
				if (known[r][c] === null && canFill[i] !== canEmpty[i]) {
					known[r][c] = canFill[i];
					changed = true;
				}
			});
		}
	}
	return known.flat().filter((value) => value === null).length;
}

module.exports = { undecidedCells };
