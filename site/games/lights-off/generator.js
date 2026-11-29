function lightsToggle(size, lights, index) {
	const row = Math.floor(index / size);
	const col = index % size;
	const cells = [index];
	if (row > 0) cells.push(index - size);
	if (row < size - 1) cells.push(index + size);
	if (col > 0) cells.push(index - 1);
	if (col < size - 1) cells.push(index + 1);
	for (const cell of cells) {
		lights[cell] = !lights[cell];
	}
	return cells;
}

function generateLights(size, presses) {
	for (;;) {
		const order = [...Array(size * size).keys()];
		for (let i = order.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[order[i], order[j]] = [order[j], order[i]];
		}
		const solution = new Array(size * size).fill(false);
		const lights = new Array(size * size).fill(false);
		for (const index of order.slice(0, presses)) {
			solution[index] = true;
			lightsToggle(size, lights, index);
		}
		if (lights.some(Boolean)) {
			return { size, solution, lights };
		}
	}
}
