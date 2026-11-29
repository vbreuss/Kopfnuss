const PIPE_DIRECTIONS = [
	{ bit: 1, dRow: -1, dCol: 0 },
	{ bit: 2, dRow: 0, dCol: 1 },
	{ bit: 4, dRow: 1, dCol: 0 },
	{ bit: 8, dRow: 0, dCol: -1 },
];

function pipeOpposite(bit) {
	return ((bit << 2) | (bit >> 2)) & 15;
}

function pipeRotate(mask, turns) {
	let result = mask;
	for (let i = 0; i < ((turns % 4) + 4) % 4; i++) {
		result = ((result << 1) | (result >> 3)) & 15;
	}
	return result;
}

function pipeNeighbor(size, index, direction) {
	const row = Math.floor(index / size) + direction.dRow;
	const col = index % size + direction.dCol;
	return row < 0 || row >= size || col < 0 || col >= size ? -1 : row * size + col;
}

function pipeFlow(size, masks, source) {
	const reached = new Set([source]);
	const queue = [source];
	let openEnds = 0;
	while (queue.length > 0) {
		const index = queue.pop();
		for (const direction of PIPE_DIRECTIONS) {
			if (!(masks[index] & direction.bit)) {
				continue;
			}
			const neighbor = pipeNeighbor(size, index, direction);
			if (neighbor < 0 || !(masks[neighbor] & pipeOpposite(direction.bit))) {
				openEnds++;
				continue;
			}
			if (!reached.has(neighbor)) {
				reached.add(neighbor);
				queue.push(neighbor);
			}
		}
	}
	return { reached, solved: reached.size === masks.length && openEnds === 0 };
}

function generatePipes(size) {
	const source = Math.floor(size / 2) * size + Math.floor(size / 2);
	const solution = new Array(size * size).fill(0);
	const visited = new Set([source]);
	const frontier = PIPE_DIRECTIONS.map((direction) => [source, direction]);
	while (visited.size < solution.length) {
		const pick = Math.floor(Math.random() * frontier.length);
		const [index, direction] = frontier[pick];
		frontier[pick] = frontier[frontier.length - 1];
		frontier.pop();
		const neighbor = pipeNeighbor(size, index, direction);
		if (neighbor < 0 || visited.has(neighbor)) {
			continue;
		}
		solution[index] |= direction.bit;
		solution[neighbor] |= pipeOpposite(direction.bit);
		visited.add(neighbor);
		PIPE_DIRECTIONS.forEach((next) => frontier.push([neighbor, next]));
	}
	let turns;
	do {
		turns = solution.map(() => Math.floor(Math.random() * 4));
	} while (pipeFlow(size, solution.map((mask, index) => pipeRotate(mask, turns[index])), source).solved);
	return { size, source, solution, turns };
}
