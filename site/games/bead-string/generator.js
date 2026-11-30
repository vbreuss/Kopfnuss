function chainNeighbors(size, index) {
	const row = Math.floor(index / size);
	const col = index % size;
	const result = [];
	if (row > 0) result.push(index - size);
	if (row < size - 1) result.push(index + size);
	if (col > 0) result.push(index - 1);
	if (col < size - 1) result.push(index + 1);
	return result;
}

function chainDistance(size, a, b) {
	return Math.abs(Math.floor(a / size) - Math.floor(b / size)) + Math.abs(a % size - b % size);
}

function chainClues(chains, colors) {
	const clues = [];
	for (const chain of chains) {
		const color = colors[chain[0]];
		clues.push({ cell: chain[0], value: chain.length, color });
		if (chain.length > 1) {
			clues.push({ cell: chain[chain.length - 1], value: chain.length, color });
		}
	}
	return clues;
}

function chainPaths(size, from, to, length, blocked, cap) {
	const paths = [];
	const path = [from];
	const used = new Set([from]);
	function walk(current) {
		if (paths.length > cap) {
			return;
		}
		const remaining = length - path.length;
		if (remaining === 0) {
			if (current === to) {
				paths.push([...path]);
			}
			return;
		}
		const distance = chainDistance(size, current, to);
		if (distance > remaining || (remaining - distance) % 2 !== 0) {
			return;
		}
		for (const next of chainNeighbors(size, current)) {
			if (used.has(next) || (next !== to && blocked.has(next)) || (next === to && remaining !== 1)) {
				continue;
			}
			used.add(next);
			path.push(next);
			walk(next);
			path.pop();
			used.delete(next);
		}
	}
	walk(from);
	return paths.length > cap ? null : paths;
}

function solveChains(size, clues, walls, limit, nodeLimit) {
	const blocked = new Set([...walls, ...clues.map((clue) => clue.cell)]);
	const options = clues.map(() => []);
	let tooMany = false;
	clues.forEach((clue, i) => {
		if (clue.value === 1) {
			options[i].push({ partner: i, path: [clue.cell] });
			return;
		}
		clues.forEach((other, j) => {
			if (tooMany || j <= i || other.value !== clue.value || other.color !== clue.color) {
				return;
			}
			const distance = chainDistance(size, clue.cell, other.cell);
			if (distance > clue.value - 1 || (clue.value - 1 - distance) % 2 !== 0) {
				return;
			}
			const paths = chainPaths(size, clue.cell, other.cell, clue.value, blocked, 1000);
			if (!paths) {
				tooMany = true;
				return;
			}
			for (const path of paths) {
				options[i].push({ partner: j, path });
				options[j].push({ partner: i, path });
			}
		});
	});
	if (tooMany) {
		return { count: -1, solution: null };
	}
	const paired = new Array(clues.length).fill(false);
	const used = new Set();
	const chosen = [];
	let solution = null;
	let count = 0;
	let nodes = 0;
	function fits(option) {
		return !paired[option.partner] && option.path.every((cell) => !used.has(cell));
	}
	function search() {
		if (++nodes > nodeLimit) {
			return true;
		}
		let best = -1;
		let bestOptions = null;
		for (let i = 0; i < clues.length; i++) {
			if (paired[i]) {
				continue;
			}
			const valid = options[i].filter(fits);
			if (valid.length === 0) {
				return false;
			}
			if (!bestOptions || valid.length < bestOptions.length) {
				best = i;
				bestOptions = valid;
			}
		}
		if (best < 0) {
			count++;
			solution = solution || chosen.map((option) => option.path);
			return count >= limit;
		}
		for (const option of bestOptions) {
			paired[best] = true;
			paired[option.partner] = true;
			option.path.forEach((cell) => used.add(cell));
			chosen.push(option);
			const stop = search();
			chosen.pop();
			option.path.forEach((cell) => used.delete(cell));
			paired[best] = false;
			paired[option.partner] = false;
			if (stop) {
				return true;
			}
		}
		return false;
	}
	search();
	return { count: nodes > nodeLimit ? -1 : count, solution };
}

function chainUnique(size, chains, colors, walls) {
	return solveChains(size, chainClues(chains, colors), walls, 2, 3000).count === 1;
}

/**
 * Finds a string that must be placed next, given the strings placed so far contain no mistakes.
 * A number with too many paths to list counts as able to fit anywhere, so it never rules out another string.
 */
function chainsHint(size, clues, walls, strings) {
	const used = new Set(strings.flat());
	const blocked = new Set([...walls, ...used, ...clues.map((clue) => clue.cell)]);
	const open = clues.map((_, i) => i).filter((i) => !used.has(clues[i].cell));
	const options = new Map(open.map((i) => [i, []]));
	for (const i of open) {
		const clue = clues[i];
		if (clue.value === 1) {
			options.get(i).push({ partner: i, path: [clue.cell] });
			continue;
		}
		for (const j of open) {
			const other = clues[j];
			if (j <= i || other.value !== clue.value || other.color !== clue.color) {
				continue;
			}
			const paths = chainPaths(size, clue.cell, other.cell, clue.value, blocked, 200);
			if (!paths || (paths.length > 0 && (!options.get(i) || !options.get(j)))) {
				options.set(i, null);
				options.set(j, null);
				continue;
			}
			for (const path of paths) {
				options.get(i).push({ partner: j, path });
				options.get(j).push({ partner: i, path });
			}
		}
	}
	const longer = open.filter((i) => clues[i].value > 1 && options.get(i));
	const only = longer.find((i) => options.get(i).length === 1);
	if (only !== undefined) {
		const { path, partner } = options.get(only)[0];
		return { path, reason: "onlyPath", value: clues[only].value, refs: [[clues[only].cell], [clues[partner].cell]] };
	}
	for (const i of longer) {
		const blockedBy = (option) => {
			const cells = new Set(option.path);
			return open.find((k) => k !== i && k !== option.partner && options.get(k)
				&& !options.get(k).some((other) => other.partner !== i && other.partner !== option.partner && other.path.every((cell) => !cells.has(cell))));
		};
		const fitting = options.get(i).filter((option) => blockedBy(option) === undefined);
		if (fitting.length === 1) {
			const other = options.get(i).find((option) => option !== fitting[0]);
			return { path: fitting[0].path, reason: "blocks", value: clues[i].value, refs: [[clues[i].cell], [clues[blockedBy(other)].cell]] };
		}
	}
	const single = open.find((i) => clues[i].value === 1);
	return single === undefined ? null : { path: [clues[single].cell], reason: "single", value: 1, refs: [] };
}

function chainKey(chain) {
	const forward = chain.join(",");
	const backward = [...chain].reverse().join(",");
	return forward < backward ? forward : backward;
}

function chainScore(chains) {
	return chains.reduce((sum, chain) => sum + ([0, 12, 6, 2][chain.length] || 1), 0);
}

function chainMoves(size, colors, chains, maxLength) {
	const ends = new Map();
	chains.forEach((chain, c) => {
		ends.set(chain[0], c);
		ends.set(chain[chain.length - 1], c);
	});
	const moves = [];
	for (const [cell, a] of ends) {
		for (const next of chainNeighbors(size, cell)) {
			const b = ends.get(next);
			if (b === undefined || b === a || colors[next] !== colors[cell]) {
				continue;
			}
			const first = chains[a][0] === cell ? [...chains[a]].reverse() : chains[a];
			const second = chains[b][0] === next ? chains[b] : [...chains[b]].reverse();
			if (b > a && first.length + second.length <= maxLength) {
				moves.push([first.concat(second)]);
			}
			if (second.length > 1 && first.length < maxLength) {
				moves.push([first.concat(second[0]), second.slice(1)]);
			}
		}
	}
	return moves;
}

/** Improves the strings until the time budget runs out. Passing the steps a call returned makes the same strings again, however fast the device is. */
function generateChains(size, colors, maxLength, budget, steps = null) {
	const start = Date.now();
	const done = [0, 0];
	const background = colors.flatMap((color, index) => color ? [] : [index]);
	const walls = new Set(background);
	let chains = colors.flatMap((color, index) => color ? [[index]] : []);
	let score = chainScore(chains);
	let stale = 0;
	while (stale < 100 && (steps ? done[0] < steps[0] : Date.now() < start + budget * 0.7)) {
		done[0]++;
		const moves = chainMoves(size, colors, chains, maxLength);
		if (moves.length === 0) {
			break;
		}
		const move = moves[Math.floor(Math.random() * moves.length)];
		const cells = new Set(move.flat());
		const next = chains.filter((chain) => !cells.has(chain[0])).concat(move);
		const nextScore = chainScore(next);
		if (nextScore <= score && chainUnique(size, next, colors, walls)) {
			stale = nextScore < score ? 0 : stale + 1;
			chains = next;
			score = nextScore;
		} else {
			stale++;
		}
	}
	for (const cell of background.sort(() => Math.random() - 0.5)) {
		if (steps ? done[1] >= steps[1] : Date.now() > start + budget) {
			break;
		}
		done[1]++;
		walls.delete(cell);
		if (!chainUnique(size, chains, colors, walls)) {
			walls.add(cell);
		}
	}
	return { chains, clues: chainClues(chains, colors), walls: [...walls], steps: done };
}
