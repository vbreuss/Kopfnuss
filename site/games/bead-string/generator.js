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

function chainSplit(size, colors, maxLength) {
	const uncovered = new Set(colors.map((color, index) => color ? index : -1).filter((index) => index >= 0));
	const free = (index, color) => chainNeighbors(size, index).filter((n) => uncovered.has(n) && colors[n] === color);
	const chains = [];
	while (uncovered.size > 0) {
		let start = -1;
		let fewest = Infinity;
		for (const index of uncovered) {
			const count = free(index, colors[index]).length + Math.random() * 0.5;
			if (count < fewest) {
				fewest = count;
				start = index;
			}
		}
		const color = colors[start];
		const target = 1 + Math.floor(Math.random() * maxLength);
		const path = [start];
		uncovered.delete(start);
		while (path.length < target) {
			const options = free(path[path.length - 1], color);
			if (options.length === 0) {
				break;
			}
			options.sort((a, b) => free(a, color).length - free(b, color).length + (Math.random() - 0.5));
			path.push(options[0]);
			uncovered.delete(options[0]);
		}
		chains.push(path);
	}
	return chains;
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

function chainPaths(size, from, to, length, blocked) {
	const paths = [];
	const path = [from];
	const used = new Set([from]);
	function walk(current) {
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
	return paths;
}

function solveChains(size, clues, limit, nodeLimit) {
	const numbered = new Set(clues.map((clue) => clue.cell));
	const options = clues.map(() => []);
	clues.forEach((clue, i) => {
		if (clue.value === 1) {
			options[i].push({ partner: i, path: [clue.cell] });
			return;
		}
		clues.forEach((other, j) => {
			if (j <= i || other.value !== clue.value || other.color !== clue.color) {
				return;
			}
			const distance = chainDistance(size, clue.cell, other.cell);
			if (distance > clue.value - 1 || (clue.value - 1 - distance) % 2 !== 0) {
				return;
			}
			for (const path of chainPaths(size, clue.cell, other.cell, clue.value, numbered)) {
				options[i].push({ partner: j, path });
				options[j].push({ partner: i, path });
			}
		});
	});
	const paired = new Array(clues.length).fill(false);
	const used = new Set();
	const chosen = [];
	const solutions = [];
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
			solutions.push(chosen.map((option) => option.path));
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
	return { count: nodes > nodeLimit ? -1 : count, solution: solutions[0] || null, solutions };
}

function chainKey(chain) {
	const forward = chain.join(",");
	const backward = [...chain].reverse().join(",");
	return forward < backward ? forward : backward;
}

function generateChains(size, colors, maxLength, attempts) {
	for (let attempt = 0; attempt < attempts; attempt++) {
		let chains = chainSplit(size, colors, maxLength);
		for (let repair = 0; repair < chains.length + size * size; repair++) {
			const clues = chainClues(chains, colors);
			const result = solveChains(size, clues, 2, 20000);
			if (result.count === 1) {
				return { chains, clues };
			}
			if (result.count < 1) {
				break;
			}
			const intended = new Set(chains.map(chainKey));
			const other = result.solutions.find((solution) => solution.some((path) => !intended.has(chainKey(path))));
			const routes = new Set(other.map(chainKey));
			const ambiguous = chains.filter((chain) => !routes.has(chainKey(chain)));
			const chain = ambiguous[Math.floor(Math.random() * ambiguous.length)];
			const cut = 1 + Math.floor(Math.random() * (chain.length - 1));
			chains = chains.filter((c) => c !== chain).concat([chain.slice(0, cut), chain.slice(cut)]);
		}
	}
	return null;
}
