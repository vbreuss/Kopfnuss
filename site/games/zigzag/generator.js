function generateZigzag(size, count, unique, hiddenCount = 0) {
	const path = [];
	for (let row = 0; row < size; row++) {
		for (let i = 0; i < size; i++) {
			path.push(row * size + (row % 2 === 0 ? i : size - 1 - i));
		}
	}
	for (let step = 0; step < size * size * 50; step++) {
		backbite(size, path);
	}
	const last = path.length - 1;
	const gap = last / (count - 1);
	const indices = [0];
	for (let i = 1; i < count - 1; i++) {
		const jitter = Math.round((Math.random() - 0.5) * gap * 0.6);
		indices.push(Math.max(indices[i - 1] + 1, Math.round(i * gap) + jitter));
	}
	indices.push(last);
	const checkpoints = {};
	indices.forEach((pathIndex, i) => checkpoints[path[pathIndex]] = i + 1);
	const walls = unique ? zigzagWalls(size, path, checkpoints, count) : [];
	const inner = indices.slice(1, -1).map((pathIndex) => path[pathIndex]);
	const hidden = [];
	while (hidden.length < hiddenCount) {
		hidden.push(...inner.splice(Math.floor(Math.random() * inner.length), 1));
	}
	return { size, path, checkpoints, count, walls, hidden };
}

function zigzagEdge(a, b) {
	return Math.min(a, b) + "-" + Math.max(a, b);
}

function zigzagWalls(size, path, checkpoints, count) {
	const used = new Set(path.slice(1).map((cell, i) => zigzagEdge(path[i], cell)));
	const walls = new Set();
	for (;;) {
		const other = zigzagSearch(size, checkpoints, count, walls, [path[0]], (route) => route.some((cell, i) => cell !== path[i]), 30000);
		if (other === null) {
			return [...walls];
		}
		const candidates = other
			? other.slice(1).map((cell, i) => zigzagEdge(other[i], cell)).filter((edge) => !used.has(edge))
			: zigzagAllEdges(size).filter((edge) => !used.has(edge) && !walls.has(edge));
		walls.add(candidates[Math.floor(Math.random() * candidates.length)]);
	}
}

function zigzagAllEdges(size) {
	const edges = [];
	for (let cell = 0; cell < size * size; cell++) {
		if (cell % size < size - 1) {
			edges.push(zigzagEdge(cell, cell + 1));
		}
		if (cell + size < size * size) {
			edges.push(zigzagEdge(cell, cell + size));
		}
	}
	return edges;
}

function zigzagSearch(size, checkpoints, count, walls, prefix, accept, budget) {
	const total = size * size;
	const adjacency = [];
	const free = new Uint8Array(total);
	const clue = new Uint8Array(total);
	const visited = new Uint8Array(total);
	const seen = new Uint32Array(total);
	const stack = new Int32Array(total);
	let stamp = 0;
	for (let cell = 0; cell < total; cell++) {
		const row = Math.floor(cell / size);
		const col = cell % size;
		const near = [];
		if (row > 0) near.push(cell - size);
		if (row < size - 1) near.push(cell + size);
		if (col > 0) near.push(cell - 1);
		if (col < size - 1) near.push(cell + 1);
		adjacency.push(near.filter((next) => !walls.has(zigzagEdge(cell, next))));
		free[cell] = adjacency[cell].length;
		clue[cell] = checkpoints[cell] || 0;
	}
	const finish = Number(Object.keys(checkpoints).find((cell) => checkpoints[cell] === count));
	const route = [];
	const visit = (cell) => {
		visited[cell] = 1;
		route.push(cell);
		for (const next of adjacency[cell]) {
			free[next]--;
		}
	};
	const leave = (cell) => {
		visited[cell] = 0;
		route.pop();
		for (const next of adjacency[cell]) {
			free[next]++;
		}
	};
	const stuck = (cell, extra) => !visited[cell] && free[cell] + extra < (cell === finish ? 1 : 2);
	const connected = (head) => {
		const start = adjacency[head].find((next) => !visited[next]);
		if (start === undefined) {
			return false;
		}
		stamp++;
		seen[start] = stamp;
		stack[0] = start;
		let top = 1;
		let reached = 1;
		while (top > 0) {
			for (const next of adjacency[stack[--top]]) {
				if (!visited[next] && seen[next] !== stamp) {
					seen[next] = stamp;
					stack[top++] = next;
					reached++;
				}
			}
		}
		return reached === total - route.length;
	};
	let result = null;
	const search = (cell, expected) => {
		if (--budget < 0) {
			return true;
		}
		visit(cell);
		let stop = false;
		if (route.length === total) {
			if (accept(route)) {
				result = [...route];
				stop = true;
			}
		} else if (cell !== finish && expand(cell, expected)) {
			stop = true;
		}
		leave(cell);
		return stop;
	};
	const expand = (head, expected) => {
		const previous = route[route.length - 2];
		if (previous !== undefined && adjacency[previous].some((next) => next !== head && stuck(next, 0))) {
			return false;
		}
		let forced = -1;
		for (const next of adjacency[head]) {
			if (visited[next]) {
				continue;
			}
			if (next === finish ? free[next] === 0 : free[next] <= 1) {
				if (forced >= 0 || (next !== finish && free[next] === 0)) {
					return false;
				}
				forced = next;
			}
		}
		if (!connected(head)) {
			return false;
		}
		for (const next of adjacency[head]) {
			if (visited[next] || (forced >= 0 && next !== forced) || (clue[next] && clue[next] !== expected)) {
				continue;
			}
			if (search(next, clue[next] ? expected + 1 : expected)) {
				return true;
			}
		}
		return false;
	};
	prefix.slice(0, -1).forEach(visit);
	const head = prefix[prefix.length - 1];
	visit(head);
	const blocked = adjacency.some((_, cell) => cell !== head && stuck(cell, adjacency[head].includes(cell) ? 1 : 0));
	leave(head);
	if (!blocked) {
		search(head, prefix.filter((cell) => clue[cell]).length + 1);
	}
	return budget < 0 ? false : result;
}

function backbite(size, path) {
	if (Math.random() < 0.5) {
		path.reverse();
	}
	const end = path[path.length - 1];
	const row = Math.floor(end / size);
	const col = end % size;
	const options = [];
	if (row > 0) options.push(end - size);
	if (row < size - 1) options.push(end + size);
	if (col > 0) options.push(end - 1);
	if (col < size - 1) options.push(end + 1);
	const neighbor = options[Math.floor(Math.random() * options.length)];
	const position = path.indexOf(neighbor);
	if (position === path.length - 2) {
		return;
	}
	const tail = path.splice(position + 1);
	path.push(...tail.reverse());
}
