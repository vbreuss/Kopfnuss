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

/**
 * The masks each cell can still take in any solution, from the board edge and from matching neighbors,
 * with the round in which a cell was left with one mask (0 means the edge alone settles it). Null if fixed masks can't fit.
 */
function pipeDomains(size, solution, fixed) {
	const ends = solution.map((mask) => PIPE_DIRECTIONS.filter((direction) => mask & direction.bit).length);
	let domains = solution.map((mask, index) => {
		if (fixed.has(index)) {
			return [fixed.get(index)];
		}
		const options = [...new Set([0, 1, 2, 3].map((turn) => pipeRotate(mask, turn)))];
		return options.filter((option) => PIPE_DIRECTIONS.every((direction) => !(option & direction.bit) || pipeNeighbor(size, index, direction) >= 0));
	});
	const round = domains.map((domain) => domain.length === 1 ? 0 : Infinity);
	for (let step = 1; ; step++) {
		const next = domains.map((domain, index) => domain.filter((option) => PIPE_DIRECTIONS.every((direction) => {
			const neighbor = pipeNeighbor(size, index, direction);
			if (neighbor < 0) {
				return true;
			}
			const open = (option & direction.bit) !== 0;
			if (open && ends[index] === 1 && ends[neighbor] === 1) {
				return false;
			}
			return domains[neighbor].some((other) => ((other & pipeOpposite(direction.bit)) !== 0) === open);
		})));
		if (next.some((domain) => domain.length === 0)) {
			return null;
		}
		let changed = false;
		next.forEach((domain, index) => {
			if (domain.length !== domains[index].length) {
				changed = true;
				if (domain.length === 1 && round[index] === Infinity) {
					round[index] = step;
				}
			}
		});
		domains = next;
		if (!changed) {
			return pipeNetworkFits(size, domains) ? { domains, round } : null;
		}
	}
}

function pipeNetworkFits(size, domains) {
	const group = domains.map((_, index) => index);
	const find = (index) => group[index] === index ? index : (group[index] = find(group[index]));
	for (let index = 0; index < domains.length; index++) {
		for (const direction of [PIPE_DIRECTIONS[1], PIPE_DIRECTIONS[2]]) {
			const neighbor = pipeNeighbor(size, index, direction);
			if (neighbor >= 0 && domains[index].every((option) => option & direction.bit)) {
				if (find(index) === find(neighbor)) {
					return false;
				}
				group[find(index)] = find(neighbor);
			}
		}
	}
	const open = new Set();
	domains.forEach((domain, index) => {
		if (domain.length > 1) {
			open.add(find(index));
		}
	});
	const groups = new Set(domains.map((_, index) => find(index)));
	return groups.size === 1 || [...groups].every((root) => open.has(root));
}

/**
 * Finds a pipe whose way can be worked out but that doesn't show it yet, with the simplest reason first.
 */
function pipesHint(size, solution, masks) {
	const known = new Map();
	for (;;) {
		const { domains, round } = pipeDomains(size, solution, known);
		let best = -1;
		domains.forEach((domain, index) => {
			if (domain.length === 1 && masks[index] !== domain[0] && (best < 0 || round[index] < round[best])) {
				best = index;
			}
		});
		if (best >= 0) {
			return { index: best, mask: domains[best][0], reason: round[best] === 0 && known.size === 0 ? "edge" : "neighbor" };
		}
		const settled = domains.findIndex((domain, index) => {
			if (domain.length < 2) {
				return false;
			}
			const left = domain.filter((option) => pipeDomains(size, solution, new Map([...known, [index, option]])));
			if (left.length === 1) {
				known.set(index, left[0]);
				return true;
			}
			return false;
		});
		if (settled < 0) {
			return null;
		}
		if (masks[settled] !== known.get(settled)) {
			return { index: settled, mask: known.get(settled), reason: "tryOut" };
		}
	}
}

/**
 * True if reasoning alone turns every pipe, so the network is the only solution and a hint never has to reveal one.
 */
function pipesSolvable(size, solution) {
	const known = new Map();
	for (;;) {
		const { domains } = pipeDomains(size, solution, known);
		if (domains.every((domain) => domain.length === 1)) {
			return true;
		}
		const settled = domains.findIndex((domain, index) => {
			if (domain.length < 2) {
				return false;
			}
			const left = domain.filter((option) => pipeDomains(size, solution, new Map([...known, [index, option]])));
			if (left.length === 1) {
				known.set(index, left[0]);
				return true;
			}
			return false;
		});
		if (settled < 0) {
			return false;
		}
	}
}

function generatePipes(size) {
	const source = Math.floor(size / 2) * size + Math.floor(size / 2);
	let solution;
	do {
		solution = pipeNetwork(size, source);
	} while (!pipesSolvable(size, solution));
	let turns;
	do {
		turns = solution.map(() => Math.floor(Math.random() * 4));
	} while (pipeFlow(size, solution.map((mask, index) => pipeRotate(mask, turns[index])), source).solved);
	return { size, source, solution, turns };
}

function pipeNetwork(size, source) {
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
	return solution;
}
