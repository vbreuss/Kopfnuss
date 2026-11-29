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
		if (result >= 0 && result <= 99) {
			return tokens;
		}
	}
}

function fruitHint(puzzle, known) {
	for (const [equation, { tokens }] of puzzle.equations.entries()) {
		const unknown = new Set(tokens.filter((token) => "fruit" in token && !known[token.fruit]).map((token) => token.fruit));
		if (unknown.size === 1) {
			return { equation, fruit: [...unknown][0] };
		}
	}
	return null;
}

function generateFruitMath(count, maxValue, operators) {
	const fruits = [...FRUITS];
	for (let i = fruits.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[fruits[i], fruits[j]] = [fruits[j], fruits[i]];
	}
	const values = [];
	while (values.length < count) {
		const value = 1 + Math.floor(Math.random() * maxValue);
		if (!values.includes(value)) {
			values.push(value);
		}
	}
	const required = operators[operators.length - 1];
	for (;;) {
		const equations = [];
		for (let fresh = 0; fresh < count; fresh++) {
			const known = [...Array(fresh).keys()];
			const tokens = fruitEquation(fresh, known, operators, values);
			equations.push({ tokens, result: fruitEvaluate(tokens, values) });
		}
		if (equations.some((equation) => equation.tokens.some((token) => token.op === required))) {
			return { fruits: fruits.slice(0, count), values, equations };
		}
	}
}
