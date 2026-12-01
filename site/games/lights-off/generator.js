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

function lightsChase(size, lights) {
	const index = lights.findIndex((on, cell) => on && cell < size * (size - 1));
	return index < 0 ? -1 : index + size;
}

/**
 * Chases lit lights down row by row; once only the bottom row is lit, it presses the top-row light
 * from the smallest set of top-row presses after which chasing again clears the board.
 */
function lightsHint(size, lights) {
	const index = lightsChase(size, lights);
	if (index >= 0) {
		return { index, reason: "chase" };
	}
	let best = null;
	for (let mask = 1; mask < 1 << size; mask++) {
		const test = [...lights];
		const presses = [];
		for (let col = 0; col < size; col++) {
			if (mask & 1 << col) {
				presses.push(col);
				lightsToggle(size, test, col);
			}
		}
		for (let cell; (cell = lightsChase(size, test)) >= 0;) {
			lightsToggle(size, test, cell);
		}
		if (!test.some(Boolean) && (!best || presses.length < best.length)) {
			best = presses;
		}
	}
	return { index: best[0], reason: "top" };
}

/**
 * With chaseOnly it never presses the top row, so chasing the lights down row by row solves the puzzle without a top-row trick.
 */
function generateLights(size, presses, chaseOnly) {
	for (;;) {
		const order = [...Array(size * size).keys()].slice(chaseOnly ? size : 0);
		for (let i = order.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[order[i], order[j]] = [order[j], order[i]];
		}
		const lights = new Array(size * size).fill(false);
		for (const index of order.slice(0, presses)) {
			lightsToggle(size, lights, index);
		}
		if (lights.some(Boolean)) {
			return { size, lights };
		}
	}
}
