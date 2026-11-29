function generateZigzag(size, count, unique) {
	for (;;) {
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
		if (walls) {
			return { size, path, checkpoints, count, walls };
		}
	}
}

function zigzagEdge(a, b) {
	return Math.min(a, b) + "-" + Math.max(a, b);
}

function zigzagWalls(size, path, checkpoints, count) {
	const used = new Set(path.slice(1).map((cell, i) => zigzagEdge(path[i], cell)));
	const walls = new Set();
	for (;;) {
		const other = zigzagOtherSolution(size, checkpoints, count, walls, path);
		if (other === null) {
			return [...walls];
		}
		if (other === false) {
			return null;
		}
		const candidates = other.slice(1).map((cell, i) => zigzagEdge(other[i], cell)).filter((edge) => !used.has(edge));
		walls.add(candidates[Math.floor(Math.random() * candidates.length)]);
	}
}

function zigzagOtherSolution(size, checkpoints, count, walls, target) {
	const total = size * size;
	const visited = new Array(total).fill(false);
	const route = [];
	const finish = Number(Object.keys(checkpoints).find((cell) => checkpoints[cell] === count));
	let budget = 200000;
	const neighbors = (cell) => {
		const row = Math.floor(cell / size);
		const col = cell % size;
		const result = [];
		if (row > 0) result.push(cell - size);
		if (row < size - 1) result.push(cell + size);
		if (col > 0) result.push(cell - 1);
		if (col < size - 1) result.push(cell + 1);
		return result.filter((next) => !walls.has(zigzagEdge(cell, next)));
	};
	const open = (head) => {
		for (let cell = 0; cell < total; cell++) {
			if (visited[cell] || cell === finish) {
				continue;
			}
			let degree = 0;
			for (const next of neighbors(cell)) {
				if (!visited[next] || next === head) {
					degree++;
				}
			}
			if (degree < 2) {
				return false;
			}
		}
		const start = neighbors(head).find((next) => !visited[next]);
		if (start === undefined) {
			return route.length === total;
		}
		const seen = new Set([start]);
		const stack = [start];
		while (stack.length > 0) {
			for (const next of neighbors(stack.pop())) {
				if (!visited[next] && !seen.has(next)) {
					seen.add(next);
					stack.push(next);
				}
			}
		}
		return seen.size === total - route.length;
	};
	const search = (cell, expected) => {
		if (--budget < 0) {
			return false;
		}
		visited[cell] = true;
		route.push(cell);
		if (route.length === total) {
			const different = route.some((step, i) => step !== target[i]);
			visited[cell] = false;
			route.pop();
			return different ? [...route, cell] : null;
		}
		if (cell !== finish && open(cell)) {
			for (const next of neighbors(cell)) {
				if (visited[next] || (next in checkpoints && checkpoints[next] !== expected)) {
					continue;
				}
				const result = search(next, next in checkpoints ? expected + 1 : expected);
				if (result !== null) {
					visited[cell] = false;
					route.pop();
					return result;
				}
			}
		}
		visited[cell] = false;
		route.pop();
		return null;
	};
	const first = Number(Object.keys(checkpoints).find((cell) => checkpoints[cell] === 1));
	return search(first, 2);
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
