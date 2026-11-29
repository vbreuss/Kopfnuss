function generateZigzag(size, count) {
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
	return { size, path, checkpoints, count };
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
