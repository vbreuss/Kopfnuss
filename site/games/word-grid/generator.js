function wordGridLayout(words, count, maxSize) {
	const canvas = 40;
	const grid = new Map();
	const placed = [];
	const key = (row, col) => row * canvas + col;

	function fits(word, row, col, across) {
		const dRow = across ? 0 : 1;
		const dCol = across ? 1 : 0;
		const before = key(row - dRow, col - dCol);
		const after = key(row + dRow * word.length, col + dCol * word.length);
		if (grid.has(before) || grid.has(after)) {
			return -1;
		}
		let crossings = 0;
		for (let i = 0; i < word.length; i++) {
			const r = row + dRow * i;
			const c = col + dCol * i;
			if (r < 1 || c < 1 || r >= canvas - 1 || c >= canvas - 1) {
				return -1;
			}
			const cell = grid.get(key(r, c));
			if (cell) {
				if (cell.letter !== word[i] || cell.across === across || cell.crossing) {
					return -1;
				}
				crossings++;
				continue;
			}
			const side1 = key(r + dCol, c + dRow);
			const side2 = key(r - dCol, c - dRow);
			if (grid.has(side1) || grid.has(side2)) {
				return -1;
			}
		}
		return crossings;
	}

	function put(word, row, col, across) {
		const cells = [];
		for (let i = 0; i < word.length; i++) {
			const r = row + (across ? 0 : i);
			const c = col + (across ? i : 0);
			const existing = grid.get(key(r, c));
			if (existing) {
				existing.crossing = true;
			} else {
				grid.set(key(r, c), { letter: word[i], across, crossing: false });
			}
			cells.push([r, c]);
		}
		placed.push({ word, cells, across });
	}

	const [first, ...rest] = words;
	put(first, Math.floor(canvas / 2), Math.floor((canvas - first.length) / 2), true);
	for (const word of rest) {
		if (placed.length >= count) {
			break;
		}
		const options = [];
		for (const other of placed) {
			other.cells.forEach(([r, c], j) => {
				for (let i = 0; i < word.length; i++) {
					if (word[i] !== other.word[j]) {
						continue;
					}
					const across = !other.across;
					const row = across ? r : r - i;
					const col = across ? c - i : c;
					const crossings = fits(word, row, col, across);
					if (crossings > 0) {
						options.push({ row, col, across, crossings });
					}
				}
			});
		}
		const cells = placed.flatMap((p) => p.cells);
		const spread = (option) => {
			const ends = [[option.row, option.col], [option.row + (option.across ? 0 : word.length - 1), option.col + (option.across ? word.length - 1 : 0)]];
			const rows = [...cells, ...ends].map(([r]) => r);
			const cols = [...cells, ...ends].map(([, c]) => c);
			return Math.max(Math.max(...rows) - Math.min(...rows), Math.max(...cols) - Math.min(...cols));
		};
		const fitting = options.filter((option) => spread(option) < maxSize);
		if (fitting.length === 0) {
			continue;
		}
		const score = (option) => option.crossings * 4 - spread(option);
		const best = Math.max(...fitting.map(score));
		const choices = fitting.filter((option) => score(option) === best);
		const choice = choices[Math.floor(Math.random() * choices.length)];
		put(word, choice.row, choice.col, choice.across);
	}
	if (placed.length < count) {
		return null;
	}
	const rows = placed.flatMap((p) => p.cells.map(([r]) => r));
	const cols = placed.flatMap((p) => p.cells.map(([, c]) => c));
	const top = Math.min(...rows);
	const left = Math.min(...cols);
	const height = Math.max(...rows) - top + 1;
	const width = Math.max(...cols) - left + 1;
	return {
		width,
		height,
		slots: placed.map((p) => ({ word: p.word, across: p.across, cells: p.cells.map(([r, c]) => (r - top) * width + (c - left)) })),
	};
}

function wordGridSolve(layout, words, revealed, limit) {
	const letters = new Map(revealed);
	const used = new Array(words.length).fill(false);
	const assignment = new Array(layout.slots.length).fill(-1);
	const solutions = [];
	function candidates(slot) {
		const result = [];
		words.forEach((word, w) => {
			if (used[w] || word.length !== slot.cells.length) {
				return;
			}
			if (slot.cells.every((cell, i) => !letters.has(cell) || letters.get(cell) === word[i])) {
				result.push(w);
			}
		});
		return result;
	}
	function search() {
		let best = -1;
		let bestOptions = null;
		layout.slots.forEach((slot, s) => {
			if (assignment[s] >= 0) {
				return;
			}
			const options = candidates(slot);
			if (!bestOptions || options.length < bestOptions.length) {
				best = s;
				bestOptions = options;
			}
		});
		if (best < 0) {
			solutions.push([...assignment]);
			return solutions.length >= limit;
		}
		const slot = layout.slots[best];
		for (const w of bestOptions) {
			const added = [];
			slot.cells.forEach((cell, i) => {
				if (!letters.has(cell)) {
					letters.set(cell, words[w][i]);
					added.push(cell);
				}
			});
			used[w] = true;
			assignment[best] = w;
			const stop = search();
			assignment[best] = -1;
			used[w] = false;
			added.forEach((cell) => letters.delete(cell));
			if (stop) {
				return true;
			}
		}
		return false;
	}
	search();
	return solutions;
}

function wordGridHint(puzzle, words, placed) {
	const letters = new Map(puzzle.revealed);
	puzzle.slots.forEach((slot, s) => {
		if (placed[s] >= 0) {
			slot.cells.forEach((cell, i) => letters.set(cell, words[placed[s]][i]));
		}
	});
	const open = puzzle.slots.map((slot, s) => s).filter((s) => placed[s] < 0);
	const fits = (s, w) => !placed.includes(w) && words[w].length === puzzle.slots[s].cells.length
		&& puzzle.slots[s].cells.every((cell, i) => !letters.has(cell) || letters.get(cell) === words[w][i]);
	const pattern = (s) => puzzle.slots[s].cells.map((cell) => letters.get(cell) || "_").join("");
	for (const s of open) {
		const options = words.map((_, w) => w).filter((w) => fits(s, w));
		if (options.length === 1) {
			const byLength = words.filter((word, w) => !placed.includes(w) && word.length === words[options[0]].length).length === 1;
			return { slot: s, word: options[0], reason: byLength ? "onlyLength" : "onlyPattern", pattern: pattern(s) };
		}
	}
	for (let w = 0; w < words.length; w++) {
		const slots = placed.includes(w) ? [] : open.filter((s) => fits(s, w));
		if (slots.length === 1) {
			return { slot: slots[0], word: w, reason: "onlySlot", pattern: pattern(slots[0]) };
		}
	}
	const s = open[0];
	return { slot: s, word: words.indexOf(puzzle.slots[s].word), reason: "reveal", pattern: pattern(s) };
}

/** With lengths set, uses words of that many lengths only and allows at most unique words whose length no other word has, so length alone settles few words. */
function generateWordGrid(pool, count, maxSize, lengths, unique) {
	for (let attempt = 0; attempt < 60; attempt++) {
		let words = [...new Set(pool.map((word) => word.toUpperCase()))].filter((word) => word.length >= 3 && word.length <= maxSize);
		for (let i = words.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[words[i], words[j]] = [words[j], words[i]];
		}
		if (lengths) {
			const kept = [...new Set(words.map((word) => word.length))].slice(0, lengths);
			words = words.filter((word) => kept.includes(word.length));
		}
		const start = words.findIndex((word) => word.length >= 5);
		if (start > 0) {
			[words[0], words[start]] = [words[start], words[0]];
		}
		const layout = wordGridLayout(words, count, maxSize);
		if (!layout) {
			continue;
		}
		const sizes = layout.slots.map((slot) => slot.word.length);
		if (lengths && sizes.filter((size) => sizes.indexOf(size) === sizes.lastIndexOf(size)).length > unique) {
			continue;
		}
		const solution = new Map();
		layout.slots.forEach((slot) => slot.cells.forEach((cell, i) => solution.set(cell, slot.word[i])));
		const list = layout.slots.map((slot) => slot.word);
		const revealed = [];
		for (;;) {
			const solutions = wordGridSolve(layout, list, revealed, 2);
			if (solutions.length === 1) {
				break;
			}
			const [a, b] = solutions;
			const differing = layout.slots.flatMap((slot, s) => list[a[s]] !== list[b[s]] ? slot.cells : []);
			const cell = differing[Math.floor(Math.random() * differing.length)];
			revealed.push([cell, solution.get(cell)]);
		}
		const puzzle = { width: layout.width, height: layout.height, slots: layout.slots, revealed };
		if (lengths) {
			const sorted = [...list].sort();
			const placed = new Array(list.length).fill(-1);
			let explained = true;
			while (explained && placed.includes(-1)) {
				const hint = wordGridHint(puzzle, sorted, placed);
				placed[hint.slot] = hint.word;
				explained = hint.reason !== "reveal";
			}
			if (!explained) {
				continue;
			}
		}
		return puzzle;
	}
	return null;
}
