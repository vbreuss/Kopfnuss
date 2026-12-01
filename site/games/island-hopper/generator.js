function islandEdges(size, islands) {
	const at = new Map(islands.map((island, index) => [island.row * size + island.col, index]));
	const edges = [];
	islands.forEach((island, index) => {
		for (const [dRow, dCol] of [[0, 1], [1, 0]]) {
			let row = island.row + dRow;
			let col = island.col + dCol;
			while (row < size && col < size) {
				const other = at.get(row * size + col);
				if (other !== undefined) {
					if (row - island.row + col - island.col > 1) {
						edges.push({ a: index, b: other, horizontal: dRow === 0 });
					}
					break;
				}
				row += dRow;
				col += dCol;
			}
		}
	});
	return edges;
}

function islandCrossings(islands, edges) {
	return edges.map((edge) => edges.map((other, index) => {
		if (edge.horizontal === other.horizontal) {
			return -1;
		}
		const h = edge.horizontal ? edge : other;
		const v = edge.horizontal ? other : edge;
		const row = islands[h.a].row;
		const col = islands[v.a].col;
		const crosses = row > islands[v.a].row && row < islands[v.b].row && col > islands[h.a].col && col < islands[h.b].col;
		return crosses ? index : -1;
	}).filter((index) => index >= 0));
}

function islandsConnected(count, edges, values) {
	const seen = new Set([0]);
	const queue = [0];
	while (queue.length > 0) {
		const island = queue.pop();
		edges.forEach((edge, index) => {
			if (values[index] > 0 && (edge.a === island || edge.b === island)) {
				const other = edge.a === island ? edge.b : edge.a;
				if (!seen.has(other)) {
					seen.add(other);
					queue.push(other);
				}
			}
		});
	}
	return seen.size === count;
}

function solveIslands(size, islands, clues, limit, nodeLimit) {
	const edges = islandEdges(size, islands);
	const crossings = islandCrossings(islands, edges);
	const incident = islands.map((_, index) => edges.map((edge, e) => edge.a === index || edge.b === index ? e : -1).filter((e) => e >= 0));
	const values = new Array(edges.length).fill(-1);
	const solutions = [];
	let nodes = 0;

	function capacity(edgeIndex) {
		return crossings[edgeIndex].some((other) => values[other] > 0) ? 0 : 2;
	}

	function feasible() {
		for (let island = 0; island < islands.length; island++) {
			let assigned = 0;
			let open = 0;
			for (const e of incident[island]) {
				if (values[e] >= 0) {
					assigned += values[e];
				} else {
					open += capacity(e);
				}
			}
			if (assigned > clues[island] || assigned + open < clues[island]) {
				return false;
			}
		}
		return true;
	}

	function search() {
		if (++nodes > nodeLimit) {
			return true;
		}
		let best = -1;
		let bestOptions = null;
		for (let island = 0; island < islands.length; island++) {
			const open = incident[island].filter((e) => values[e] < 0);
			if (open.length === 0) {
				continue;
			}
			const e = open[0];
			const options = [0, 1, 2].filter((value) => value <= capacity(e));
			if (!bestOptions || open.length < bestOptions.open) {
				best = e;
				bestOptions = { open: open.length, options };
			}
		}
		if (best < 0) {
			if (islandsConnected(islands.length, edges, values)) {
				solutions.push([...values]);
			}
			return solutions.length >= limit;
		}
		for (const value of bestOptions.options) {
			values[best] = value;
			if (feasible() && search()) {
				return true;
			}
		}
		values[best] = -1;
		return false;
	}

	if (feasible()) {
		search();
	}
	return { edges, count: nodes > nodeLimit ? -1 : solutions.length, solution: solutions[0] };
}

/**
 * Finds a bridge that must be added because an island needs more bridges than its other directions can still take.
 * values are the bridges built so far, assumed to contain no mistakes.
 */
function islandsHint(islands, clues, edges, crossings, values) {
	const incident = islands.map((_, island) => edges.map((edge, e) => edge.a === island || edge.b === island ? e : -1).filter((e) => e >= 0));
	const sumOf = (test, island) => incident[island].reduce((sum, e) => sum + test[e], 0);
	const remaining = islands.map((_, island) => clues[island] - sumOf(values, island));
	function cutOff(e, count) {
		const test = [...values];
		test[e] = count;
		const seen = new Set([edges[e].a]);
		const queue = [edges[e].a];
		while (queue.length > 0) {
			for (const f of incident[queue.pop()]) {
				const other = seen.has(edges[f].a) ? edges[f].b : edges[f].a;
				if (test[f] > 0 && !seen.has(other)) {
					seen.add(other);
					queue.push(other);
				}
			}
		}
		return seen.size < islands.length && [...seen].every((island) => sumOf(test, island) === clues[island]) ? [...seen] : null;
	}
	function most(e, withCuts) {
		if (crossings[e].some((other) => values[other] > 0)) {
			return values[e];
		}
		let high = Math.min(2, values[e] + Math.min(remaining[edges[e].a], remaining[edges[e].b]));
		for (let count = values[e] + 1; withCuts && count <= high; count++) {
			if (cutOff(e, count)) {
				high = count - 1;
			}
		}
		return high;
	}
	for (const withCuts of [false, true]) {
		const spare = edges.map((_, e) => most(e, withCuts) - values[e]);
		for (let island = 0; island < islands.length; island++) {
			if (remaining[island] === 0) {
				continue;
			}
			const open = incident[island].filter((e) => spare[e] > 0);
			const total = open.reduce((sum, e) => sum + spare[e], 0);
			const edge = open.find((e) => remaining[island] > total - spare[e]);
			if (edge !== undefined) {
				const reason = withCuts ? "cut" : open.length === 1 ? "onlyOne" : "needs";
				const others = open.filter((e) => e !== edge).map((e) => edges[e].a === island ? edges[e].b : edges[e].a);
				const cut = incident[island].filter((e) => e !== edge && most(e, true) < most(e, false)).map((e) => cutOff(e, most(e, true) + 1)).find(Boolean);
				const refs = { onlyOne: [[island]], needs: [[island], others], cut: [[island], (cut || []).filter((other) => other !== island)] }[reason];
				return { edge, island, reason, count: remaining[island], refs };
			}
		}
	}
	return null;
}

function islandsNeedCut({ islands, clues, edges }) {
	const crossings = islandCrossings(islands, edges);
	const values = new Array(edges.length).fill(0);
	for (let hint; (hint = islandsHint(islands, clues, edges, crossings, values));) {
		if (hint.reason === "cut") {
			return true;
		}
		values[hint.edge]++;
	}
	return false;
}

/**
 * With needsCut it only returns a puzzle whose hints need an isolation step, or after 200 tries the last one it found.
 */
function generateIslands(size, target, needsCut) {
	let tries = 0;
	for (;;) {
		const islands = [{ row: Math.floor(Math.random() * size), col: Math.floor(Math.random() * size) }];
		const bridges = [];
		const taken = new Set([islands[0].row * size + islands[0].col]);
		const blocked = new Set();
		for (let attempt = 0; attempt < target * 60 && islands.length < target; attempt++) {
			const from = Math.floor(Math.random() * islands.length);
			const [dRow, dCol] = [[0, 1], [1, 0], [0, -1], [-1, 0]][Math.floor(Math.random() * 4)];
			const distance = 2 + Math.floor(Math.random() * Math.max(1, size / 2 - 1));
			const row = islands[from].row + dRow * distance;
			const col = islands[from].col + dCol * distance;
			if (row < 0 || row >= size || col < 0 || col >= size) {
				continue;
			}
			const path = [];
			for (let step = 1; step < distance; step++) {
				path.push((islands[from].row + dRow * step) * size + islands[from].col + dCol * step);
			}
			const near = [[0, 1], [1, 0], [0, -1], [-1, 0]].some(([r, c]) => taken.has((row + r) * size + col + c) && row + r >= 0 && row + r < size && col + c >= 0 && col + c < size);
			if (taken.has(row * size + col) || blocked.has(row * size + col) || near || path.some((cell) => taken.has(cell) || blocked.has(cell))) {
				continue;
			}
			islands.push({ row, col });
			taken.add(row * size + col);
			path.forEach((cell) => blocked.add(cell));
			bridges.push({ a: from, b: islands.length - 1, count: 1 + Math.floor(Math.random() * 2) });
		}
		if (islands.length < target) {
			continue;
		}
		const clues = new Array(islands.length).fill(0);
		for (const bridge of bridges) {
			clues[bridge.a] += bridge.count;
			clues[bridge.b] += bridge.count;
		}
		const result = solveIslands(size, islands, clues, 2, 20000);
		if (result.count === 1) {
			const puzzle = { size, islands, clues, edges: result.edges, solution: result.solution };
			if (!needsCut || islandsNeedCut(puzzle) || ++tries >= 200) {
				return puzzle;
			}
		}
	}
}
