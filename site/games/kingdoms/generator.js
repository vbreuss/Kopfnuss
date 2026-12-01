/**
 * advanced true asks for a puzzle whose hints need a step over several units, a try-out or a reveal, false for one without; leaving it out accepts both.
 * After 10 puzzles that don't match it returns the last one.
 */
function generateKingdoms(size, advanced) {
	let tries = 0;
	for (;;) {
		const crowns = placeCrowns(size);
		const regions = growRegions(size, crowns);
		for (let step = 0; step < size * size; step++) {
			const others = findSolutions(size, regions, 8).filter((solution) => solution.some((col, row) => col !== crowns[row]));
			if (others.length === 0) {
				if (advanced === undefined || kingdomsNeedAdvanced(size, regions) === advanced || ++tries >= 10) {
					return { size, regions, crowns };
				}
				break;
			}
			let broken = false;
			for (const other of others) {
				if (new Set(other.map((col, row) => regions[row * size + col])).size === size && breakSolution(size, regions, crowns, other)) {
					broken = true;
				}
			}
			if (!broken) {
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

function connectedCells(size, regions, start) {
	const seen = new Set([start]);
	const queue = [start];
	while (queue.length > 0) {
		for (const n of neighbors(size, queue.pop())) {
			if (regions[n] === regions[start] && !seen.has(n)) {
				seen.add(n);
				queue.push(n);
			}
		}
	}
	return seen;
}

function breakSolution(size, regions, crowns, other) {
	const crownCells = new Set(crowns.map((col, row) => row * size + col));
	const cells = other.map((col, row) => row * size + col).filter((index) => !crownCells.has(index));
	for (const index of shuffled(cells)) {
		const region = regions[index];
		const crown = region * size + crowns[region];
		const from = new Map([[index, -1]]);
		const queue = [index];
		let end = -1;
		let target = -1;
		while (queue.length > 0 && end < 0) {
			const cell = queue.shift();
			const outside = shuffled(neighbors(size, cell).filter((n) => regions[n] !== region));
			if (outside.length > 0) {
				end = cell;
				target = regions[outside[0]];
			}
			for (const n of neighbors(size, cell)) {
				if (regions[n] === region && n !== crown && !from.has(n)) {
					from.set(n, cell);
					queue.push(n);
				}
			}
		}
		if (end < 0) {
			continue;
		}
		for (let cell = end; cell !== -1; cell = from.get(cell)) {
			regions[cell] = target;
		}
		const kept = connectedCells(size, regions, crown);
		regions.forEach((r, cell) => {
			if (r === region && !kept.has(cell)) {
				regions[cell] = target;
			}
		});
		return true;
	}
	return false;
}

function findSolutions(size, regions, limit) {
	const area = size * size;
	const unitCount = 3 * size;
	const starts = new Int32Array(unitCount + 1);
	for (let i = 0; i < size; i++) {
		starts[i + 1] = size;
		starts[size + i + 1] = size;
	}
	for (let cell = 0; cell < area; cell++) {
		starts[2 * size + regions[cell] + 1]++;
	}
	for (let unit = 0; unit < unitCount; unit++) {
		starts[unit + 1] += starts[unit];
	}
	const unitCells = new Int32Array(3 * area);
	const unitsOf = new Int32Array(3 * area);
	const next = starts.slice(0, unitCount);
	for (let cell = 0; cell < area; cell++) {
		const row = Math.floor(cell / size);
		unitsOf[3 * cell] = row;
		unitsOf[3 * cell + 1] = size + cell - row * size;
		unitsOf[3 * cell + 2] = 2 * size + regions[cell];
		for (let k = 3 * cell; k < 3 * cell + 3; k++) {
			unitCells[next[unitsOf[k]]++] = cell;
		}
	}
	const blocked = new Uint8Array(area);
	const free = new Int32Array(unitCount);
	for (let unit = 0; unit < unitCount; unit++) {
		free[unit] = starts[unit + 1] - starts[unit];
	}
	const done = new Uint8Array(unitCount);
	const current = new Array(size);
	const solutions = [];
	function change(cell, delta) {
		if (delta > 0 ? blocked[cell]++ === 0 : --blocked[cell] === 0) {
			free[unitsOf[3 * cell]] -= delta;
			free[unitsOf[3 * cell + 1]] -= delta;
			free[unitsOf[3 * cell + 2]] -= delta;
		}
	}
	function blockUnit(unit, delta) {
		for (let k = starts[unit]; k < starts[unit + 1]; k++) {
			change(unitCells[k], delta);
		}
	}
	function block(cell, delta) {
		const row = unitsOf[3 * cell];
		const col = unitsOf[3 * cell + 1] - size;
		blockUnit(row, delta);
		blockUnit(size + col, delta);
		blockUnit(unitsOf[3 * cell + 2], delta);
		for (let r = row > 0 ? row - 1 : 0; r <= row + 1 && r < size; r++) {
			for (let c = col > 0 ? col - 1 : 0; c <= col + 1 && c < size; c++) {
				change(r * size + c, delta);
			}
		}
	}
	function place(placed) {
		if (placed === size) {
			solutions.push([...current]);
			return solutions.length >= limit;
		}
		let best = -1;
		let bestCount = area + 1;
		for (let unit = 0; unit < unitCount && bestCount > 1; unit++) {
			if (done[unit]) {
				continue;
			}
			if (free[unit] === 0) {
				return false;
			}
			if (free[unit] < bestCount) {
				best = unit;
				bestCount = free[unit];
			}
		}
		for (let k = starts[best]; k < starts[best + 1]; k++) {
			const cell = unitCells[k];
			if (blocked[cell]) {
				continue;
			}
			const row = unitsOf[3 * cell];
			block(cell, 1);
			done[row] = done[unitsOf[3 * cell + 1]] = done[unitsOf[3 * cell + 2]] = 1;
			current[row] = unitsOf[3 * cell + 1] - size;
			const stop = place(placed + 1);
			done[row] = done[unitsOf[3 * cell + 1]] = done[unitsOf[3 * cell + 2]] = 0;
			block(cell, -1);
			if (stop) {
				return true;
			}
		}
		return false;
	}
	place(0);
	return solutions;
}

function blocks(size, regions, crown, index) {
	const rowDiff = Math.abs(Math.floor(crown / size) - Math.floor(index / size));
	const colDiff = Math.abs(crown % size - index % size);
	return rowDiff === 0 || colDiff === 0 || regions[crown] === regions[index] || (rowDiff <= 1 && colDiff <= 1);
}

/**
 * Finds the simplest next step that follows from the board, where cells is 0 for empty, 1 for × and 2 for a crown.
 * Cells a placed crown already rules out count as known, so no step is ever just one of those.
 */
function kingdomsHint(size, regions, cells) {
	const units = [];
	for (let i = 0; i < size; i++) {
		units.push({ kind: "Row", cells: [] }, { kind: "Column", cells: [] }, { kind: "Kingdom", cells: [] });
	}
	regions.forEach((region, index) => {
		units[3 * Math.floor(index / size)].cells.push(index);
		units[3 * (index % size) + 1].cells.push(index);
		units[3 * region + 2].cells.push(index);
	});
	function analyze(crowns) {
		const free = cells.map((state, index) => state === 0 && !crowns.some((crown) => crown === index || blocks(size, regions, crown, index)));
		const open = units
			.filter((unit) => !unit.cells.some((index) => crowns.includes(index)))
			.map((unit) => ({ ...unit, free: unit.cells.filter((index) => free[index]) }));
		return { free, open };
	}
	function failsAfterTrying(index) {
		const tried = [...crowns, index];
		for (;;) {
			const { open } = analyze(tried);
			if (open.some((unit) => unit.free.length === 0)) {
				return true;
			}
			const forced = open.find((unit) => unit.free.length === 1);
			if (!forced) {
				return false;
			}
			tried.push(forced.free[0]);
		}
	}
	const crowns = [];
	cells.forEach((state, index) => {
		if (state === 2) {
			crowns.push(index);
		}
	});
	const { free, open } = analyze(crowns);

	for (const unit of open) {
		if (unit.free.length === 1) {
			return { index: unit.free[0], crown: true, reason: "last" + unit.kind, refs: [unit.cells] };
		}
	}

	const keyOf = {
		Row: (index) => Math.floor(index / size),
		Column: (index) => index % size,
		Kingdom: (index) => regions[index],
	};
	function confined(count) {
		for (const [kind, other] of [["Kingdom", "Row"], ["Kingdom", "Column"], ["Row", "Kingdom"], ["Column", "Kingdom"]]) {
			const hint = pickUnits(open.filter((unit) => unit.kind === kind), count, (chosen) => {
				const inside = chosen.flatMap((unit) => unit.free);
				const keys = new Set(inside.map(keyOf[other]));
				if (keys.size !== count) {
					return null;
				}
				const outside = free.findIndex((isFree, index) => isFree && keys.has(keyOf[other](index)) && !chosen.some((unit) => unit.cells.includes(index)));
				if (outside < 0) {
					return null;
				}
				const marked = chosen.flatMap((unit) => unit.cells);
				const around = cells.map((_, index) => index).filter((index) => keys.has(keyOf[other](index)) && !marked.includes(index));
				return { index: outside, crown: false, reason: kind.toLowerCase() + "In" + other, count, refs: [marked, around] };
			});
			if (hint) {
				return hint;
			}
		}
		return null;
	}

	const single = confined(1);
	if (single) {
		return single;
	}

	for (let index = 0; index < cells.length; index++) {
		if (!free[index]) {
			continue;
		}
		const emptied = open.find((unit) => !unit.cells.includes(index) && unit.free.every((other) => blocks(size, regions, index, other)));
		if (emptied) {
			return { index, crown: false, reason: "block" + emptied.kind, refs: [emptied.cells] };
		}
	}

	for (let count = 2; count <= open.length / 6; count++) {
		const hint = confined(count);
		if (hint) {
			return hint;
		}
	}

	const tried = free.findIndex((isFree, index) => isFree && failsAfterTrying(index));
	return tried < 0 ? null : { index: tried, crown: false, reason: "tryOut", refs: [] };
}

/**
 * Applies the basic steps in any order until none is left, which gives the same answer as following kingdomsHint, because a basic step that applies keeps applying until its cell is known.
 */
function kingdomsNeedAdvanced(size, regions) {
	const units = Array.from({ length: 3 * size }, () => []);
	const unitOf = [(index) => Math.floor(index / size), (index) => size + index % size, (index) => 2 * size + regions[index]];
	regions.forEach((_, index) => unitOf.forEach((of) => units[of(index)].push(index)));
	const free = regions.map(() => true);
	const open = units.map(() => true);
	let placed = 0;
	for (let changed = true; changed;) {
		changed = false;
		units.forEach((cells, unit) => {
			const inside = cells.filter((index) => free[index]);
			if (!open[unit] || inside.length === 0) {
				return;
			}
			if (inside.length === 1) {
				const crown = inside[0];
				placed++;
				unitOf.forEach((of) => open[of(crown)] = false);
				free.forEach((isFree, index) => free[index] = isFree && index !== crown && !blocks(size, regions, crown, index));
				changed = true;
				return;
			}
			for (const keyOf of unit < 2 * size ? [unitOf[2]] : [unitOf[0], unitOf[1]]) {
				const other = keyOf(inside[0]);
				if (inside.every((index) => keyOf(index) === other)) {
					for (const index of units[other]) {
						if (free[index] && !cells.includes(index)) {
							free[index] = false;
							changed = true;
						}
					}
				}
			}
		});
		if (changed) {
			continue;
		}
		free.forEach((isFree, index) => {
			if (isFree && units.some((cells, unit) => open[unit] && !cells.includes(index) && cells.every((other) => !free[other] || blocks(size, regions, index, other)))) {
				free[index] = false;
				changed = true;
			}
		});
	}
	return placed < size;
}

function pickUnits(units, count, check, start = 0, chosen = []) {
	if (chosen.length === count) {
		return check(chosen);
	}
	for (let i = start; i <= units.length - (count - chosen.length); i++) {
		chosen.push(units[i]);
		const result = pickUnits(units, count, check, i + 1, chosen);
		chosen.pop();
		if (result) {
			return result;
		}
	}
	return null;
}
