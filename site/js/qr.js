const { qrCode, qrSvg } = (() => {
	const BLOCKS = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
	const ECC_PER_BLOCK = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
	const CODEWORDS = [26, 44, 70, 100, 134, 172, 196, 242, 292, 346];
	const MASKS = [
		(x, y) => (x + y) % 2 === 0,
		(x, y) => y % 2 === 0,
		(x) => x % 3 === 0,
		(x, y) => (x + y) % 3 === 0,
		(x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
		(x, y) => x * y % 2 + x * y % 3 === 0,
		(x, y) => (x * y % 2 + x * y % 3) % 2 === 0,
		(x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0,
	];

	function multiply(x, y) {
		let z = 0;
		for (let i = 7; i >= 0; i--) {
			z = (z << 1) ^ ((z >>> 7) * 0x11d);
			z ^= ((y >>> i) & 1) * x;
		}
		return z;
	}

	function divisor(degree) {
		const result = new Array(degree).fill(0);
		result[degree - 1] = 1;
		let root = 1;
		for (let i = 0; i < degree; i++) {
			for (let j = 0; j < degree; j++) {
				result[j] = multiply(result[j], root);
				if (j + 1 < degree) {
					result[j] ^= result[j + 1];
				}
			}
			root = multiply(root, 2);
		}
		return result;
	}

	function remainder(data, generator) {
		const result = generator.map(() => 0);
		for (const byte of data) {
			const factor = byte ^ result.shift();
			result.push(0);
			generator.forEach((coefficient, i) => {
				result[i] ^= multiply(coefficient, factor);
			});
		}
		return result;
	}

	function dataCodewords(version) {
		return CODEWORDS[version - 1] - BLOCKS[version - 1] * ECC_PER_BLOCK[version - 1];
	}

	function encodeData(bytes) {
		for (let version = 1; version <= 10; version++) {
			const countBits = version < 10 ? 8 : 16;
			const capacity = dataCodewords(version) * 8;
			if (4 + countBits + bytes.length * 8 > capacity) {
				continue;
			}
			const bits = [];
			const push = (value, length) => {
				for (let i = length - 1; i >= 0; i--) {
					bits.push((value >>> i) & 1);
				}
			};
			push(4, 4);
			push(bytes.length, countBits);
			bytes.forEach((byte) => push(byte, 8));
			push(0, Math.min(4, capacity - bits.length));
			push(0, (8 - bits.length % 8) % 8);
			const data = [];
			for (let i = 0; i < bits.length; i += 8) {
				data.push(bits.slice(i, i + 8).reduce((byte, bit) => (byte << 1) | bit, 0));
			}
			for (let pad = 0xec; data.length < capacity / 8; pad ^= 0xec ^ 0x11) {
				data.push(pad);
			}
			return { version, data };
		}
		throw new Error("Text too long for a QR code");
	}

	function addErrorCorrection(version, data) {
		const blockCount = BLOCKS[version - 1];
		const eccLength = ECC_PER_BLOCK[version - 1];
		const total = CODEWORDS[version - 1];
		const shortBlocks = blockCount - total % blockCount;
		const shortLength = Math.floor(total / blockCount) - eccLength;
		const generator = divisor(eccLength);
		const blocks = [];
		for (let i = 0, start = 0; i < blockCount; i++) {
			const block = data.slice(start, start + shortLength + (i < shortBlocks ? 0 : 1));
			start += block.length;
			blocks.push({ data: block, ecc: remainder(block, generator) });
		}
		const result = [];
		for (let i = 0; i <= shortLength; i++) {
			blocks.forEach((block) => i < block.data.length && result.push(block.data[i]));
		}
		for (let i = 0; i < eccLength; i++) {
			blocks.forEach((block) => result.push(block.ecc[i]));
		}
		return result;
	}

	function alignmentPositions(version, size) {
		if (version === 1) {
			return [];
		}
		const count = Math.floor(version / 7) + 2;
		const step = Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2;
		const result = [6];
		for (let position = size - 7; result.length < count; position -= step) {
			result.splice(1, 0, position);
		}
		return result;
	}

	function penalty(modules) {
		const size = modules.length;
		const lines = [];
		for (let i = 0; i < size; i++) {
			lines.push(modules[i].map(Number).join(""));
			lines.push(modules.map((row) => Number(row[i])).join(""));
		}
		let score = 0;
		for (const line of lines) {
			for (const run of line.match(/0{5,}|1{5,}/g) || []) {
				score += run.length - 2;
			}
			for (const pattern of ["10111010000", "00001011101"]) {
				for (let at = line.indexOf(pattern); at >= 0; at = line.indexOf(pattern, at + 1)) {
					score += 40;
				}
			}
		}
		let dark = 0;
		for (let y = 0; y < size; y++) {
			for (let x = 0; x < size; x++) {
				dark += modules[y][x];
				const color = modules[y][x];
				if (x < size - 1 && y < size - 1 && modules[y][x + 1] === color && modules[y + 1][x] === color && modules[y + 1][x + 1] === color) {
					score += 3;
				}
			}
		}
		return score + Math.floor(Math.abs(dark * 100 / (size * size) - 50) / 5) * 10;
	}

	function qrCode(text) {
		const { version, data } = encodeData(Array.from(new TextEncoder().encode(text)));
		const codewords = addErrorCorrection(version, data);
		const size = version * 4 + 17;
		const modules = Array.from({ length: size }, () => new Array(size).fill(false));
		const reserved = Array.from({ length: size }, () => new Array(size).fill(false));
		const set = (x, y, dark) => {
			modules[y][x] = dark;
			reserved[y][x] = true;
		};

		for (let i = 0; i < size; i++) {
			set(6, i, i % 2 === 0);
			set(i, 6, i % 2 === 0);
		}
		for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
			for (let dy = -4; dy <= 4; dy++) {
				for (let dx = -4; dx <= 4; dx++) {
					const distance = Math.max(Math.abs(dx), Math.abs(dy));
					if (cx + dx >= 0 && cx + dx < size && cy + dy >= 0 && cy + dy < size) {
						set(cx + dx, cy + dy, distance !== 2 && distance !== 4);
					}
				}
			}
		}
		const positions = alignmentPositions(version, size);
		const last = positions.length - 1;
		positions.forEach((cx, i) => positions.forEach((cy, j) => {
			if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) {
				return;
			}
			for (let dy = -2; dy <= 2; dy++) {
				for (let dx = -2; dx <= 2; dx++) {
					set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
				}
			}
		}));
		if (version >= 7) {
			let rem = version;
			for (let i = 0; i < 12; i++) {
				rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
			}
			const bits = (version << 12) | rem;
			for (let i = 0; i < 18; i++) {
				const dark = ((bits >>> i) & 1) === 1;
				set(size - 11 + i % 3, Math.floor(i / 3), dark);
				set(Math.floor(i / 3), size - 11 + i % 3, dark);
			}
		}

		const drawFormat = (mask) => {
			let rem = mask;
			for (let i = 0; i < 10; i++) {
				rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
			}
			const bits = ((mask << 10) | rem) ^ 0x5412;
			const bit = (i) => ((bits >>> i) & 1) === 1;
			for (let i = 0; i <= 5; i++) {
				set(8, i, bit(i));
			}
			set(8, 7, bit(6));
			set(8, 8, bit(7));
			set(7, 8, bit(8));
			for (let i = 9; i < 15; i++) {
				set(14 - i, 8, bit(i));
			}
			for (let i = 0; i < 8; i++) {
				set(size - 1 - i, 8, bit(i));
			}
			for (let i = 8; i < 15; i++) {
				set(8, size - 15 + i, bit(i));
			}
			set(8, size - 8, true);
		};
		drawFormat(0);

		let index = 0;
		for (let right = size - 1; right >= 1; right -= 2) {
			if (right === 6) {
				right = 5;
			}
			const upward = ((right + 1) & 2) === 0;
			for (let vertical = 0; vertical < size; vertical++) {
				const y = upward ? size - 1 - vertical : vertical;
				for (const x of [right, right - 1]) {
					if (!reserved[y][x] && index < codewords.length * 8) {
						modules[y][x] = ((codewords[index >>> 3] >>> (7 - (index & 7))) & 1) === 1;
						index++;
					}
				}
			}
		}

		const applyMask = (mask) => {
			for (let y = 0; y < size; y++) {
				for (let x = 0; x < size; x++) {
					if (!reserved[y][x] && MASKS[mask](x, y)) {
						modules[y][x] = !modules[y][x];
					}
				}
			}
		};
		let best = 0;
		let bestScore = Infinity;
		for (let mask = 0; mask < 8; mask++) {
			applyMask(mask);
			drawFormat(mask);
			const score = penalty(modules);
			if (score < bestScore) {
				best = mask;
				bestScore = score;
			}
			applyMask(mask);
		}
		applyMask(best);
		drawFormat(best);
		return modules;
	}

	function qrSvg(text) {
		const modules = qrCode(text);
		const size = modules.length + 8;
		let path = "";
		modules.forEach((row, y) => row.forEach((dark, x) => {
			if (dark) {
				path += `M${x + 4} ${y + 4}h1v1h-1z`;
			}
		}));
		return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
	}

	return { qrCode, qrSvg };
})();
