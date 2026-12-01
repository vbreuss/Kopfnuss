const FRUITS = ["🍎", "🍌", "🍒", "🍇", "🍓", "🍊", "🍍", "🥝", "🍉", "🍋"];

function fruitEvaluate(tokens, values) {
	const terms = [];
	let current = null;
	let pendingOperator = "+";
	for (const token of tokens) {
		if ("op" in token) {
			if (token.op === "×") {
				pendingOperator = "×";
			} else {
				terms.push(current);
				current = null;
				pendingOperator = token.op;
			}
			continue;
		}
		const value = values[token.fruit];
		if (current === null) {
			current = { sign: pendingOperator === "-" ? -1 : 1, value };
		} else {
			current.value *= value;
		}
	}
	terms.push(current);
	return terms.reduce((sum, term) => sum + term.sign * term.value, 0);
}

function fruitEquation(fresh, known, operators, values) {
	const pick = () => known[Math.floor(Math.random() * known.length)];
	if (known.length === 0) {
		const count = 2 + Math.floor(Math.random() * 2);
		const tokens = [];
		for (let i = 0; i < count; i++) {
			if (i > 0) {
				tokens.push({ op: "+" });
			}
			tokens.push({ fruit: fresh });
		}
		return tokens;
	}
	const patterns = [
		() => [{ fruit: fresh }, { op: "+" }, { fruit: pick() }],
		() => [{ fruit: pick() }, { op: "+" }, { fruit: fresh }, { op: "+" }, { fruit: fresh }],
		() => [{ fruit: fresh }, { op: "+" }, { fruit: pick() }, { op: "+" }, { fruit: pick() }],
	];
	if (operators.includes("-")) {
		patterns.push(() => [{ fruit: fresh }, { op: "-" }, { fruit: pick() }]);
		patterns.push(() => [{ fruit: pick() }, { op: "+" }, { fruit: pick() }, { op: "-" }, { fruit: fresh }]);
	}
	if (operators.includes("×")) {
		patterns.push(() => [{ fruit: pick() }, { op: "×" }, { fruit: fresh }]);
		patterns.push(() => [{ fruit: fresh }, { op: "+" }, { fruit: pick() }, { op: "×" }, { fruit: pick() }]);
	}
	for (;;) {
		const tokens = patterns[Math.floor(Math.random() * patterns.length)]();
		const result = fruitEvaluate(tokens, values);
		if (result >= 0 && result <= 150) {
			return tokens;
		}
	}
}

function fruitPair(a, b, values) {
	const [big, small] = values[a] > values[b] ? [a, b] : [b, a];
	const [twice, once] = Math.random() < 0.5 ? [a, b] : [b, a];
	const others = [
		[{ fruit: big }, { op: "-" }, { fruit: small }],
		[{ fruit: twice }, { op: "+" }, { fruit: twice }, { op: "+" }, { fruit: once }],
	];
	const lines = [[{ fruit: a }, { op: "+" }, { fruit: b }], others[Math.floor(Math.random() * others.length)]];
	return Math.random() < 0.5 ? lines : lines.reverse();
}

function fruitCoefficients(tokens, known) {
	const coefficients = {};
	let sign = 1;
	for (const token of tokens) {
		if (token.op === "×" || known[token.fruit]) {
			return null;
		}
		if ("op" in token) {
			sign = token.op === "-" ? -1 : 1;
		} else {
			coefficients[token.fruit] = (coefficients[token.fruit] || 0) + sign;
		}
	}
	return coefficients;
}

function fruitHint(puzzle, known) {
	for (const [equation, { tokens }] of puzzle.equations.entries()) {
		const unknown = new Set(tokens.filter((token) => "fruit" in token && !known[token.fruit]).map((token) => token.fruit));
		if (unknown.size === 1) {
			return { kind: "solve", equations: [equation], fruit: [...unknown][0] };
		}
	}
	const lines = puzzle.equations.map(({ tokens }) => fruitCoefficients(tokens, known));
	for (let i = 0; i < lines.length; i++) {
		for (let j = i + 1; j < lines.length; j++) {
			const [p, q] = [lines[i], lines[j]];
			const fruits = p && Object.keys(p).map(Number);
			if (!fruits || fruits.length !== 2 || Object.keys(q).length !== 2 || !fruits.every((fruit) => fruit in q)) {
				continue;
			}
			for (const [fruit, other] of [fruits, [...fruits].reverse()]) {
				if (p[fruit] === 1 && q[fruit] === 1 && p[other] + q[other] === 0) {
					return { kind: "add", equations: [i, j], fruit, other };
				}
				if (p[other] === q[other] && Math.abs(p[fruit] - q[fruit]) === 1) {
					return { kind: "more", equations: p[fruit] > q[fruit] ? [i, j] : [j, i], fruit, other };
				}
			}
		}
	}
	return null;
}

function generateFruitMath(count, maxValue, operators, pair = false) {
	const fruits = [...FRUITS];
	for (let i = fruits.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[fruits[i], fruits[j]] = [fruits[j], fruits[i]];
	}
	const required = operators[operators.length - 1];
	for (;;) {
		const values = [];
		while (values.length < count) {
			const value = 1 + Math.floor(Math.random() * maxValue);
			if (!values.includes(value)) {
				values.push(value);
			}
		}
		const equations = [];
		const pairAt = pair ? Math.floor(Math.random() * (count - 1)) : -1;
		for (let fresh = 0; fresh < count; fresh++) {
			const lines = fresh === pairAt ? fruitPair(fresh, fresh + 1, values) : [fruitEquation(fresh, [...Array(fresh).keys()], operators, values)];
			fresh += lines.length - 1;
			equations.push(...lines.map((tokens) => ({ tokens, result: fruitEvaluate(tokens, values) })));
		}
		if (equations.some((equation) => equation.tokens.some((token) => token.op === required))) {
			return { fruits: fruits.slice(0, count), values, equations };
		}
	}
}
