(function () {
	const LEVELS = {
		easy: { count: 3, maxValue: 10, operators: ["+"] },
		medium: { count: 4, maxValue: 15, operators: ["+", "-"] },
		hard: { count: 5, maxValue: 15, operators: ["+", "-", "×"], pair: true },
	};
	const STRINGS = {
		de: {
			fruits: "Früchte",
			tries: "Versuche",
			hints: "Tipps",
			fillAll: "Trag erst für jede Frucht eine Zahl ein.",
			check: "Prüfen",
			erase: "Löschen",
			wrong: "Diese Zahlen stimmen nicht und sind jetzt gelöscht.",
			wrongOne: "Diese Zahl stimmt nicht und ist jetzt gelöscht.",
			solve: "In [dieser Rechnung] ist nur noch {0} unbekannt: {1}. Also ist {0} = {2}.",
			add: "[Diese Rechnung] plus [diese]: {1} fällt weg, {0} + {0} = {2} + {3} = {4}, also ist {0} = {5}.",
			more: "[Diese Rechnung] hat ein {0} mehr als [diese] und ist um {1} − {2} = {3} größer. Also ist {0} = {3}.",
		},
		en: {
			fruits: "fruits",
			tries: "Tries",
			hints: "Hints",
			fillAll: "Enter a number for every fruit first.",
			check: "Check",
			erase: "Delete",
			wrong: "These numbers are wrong and have been deleted.",
			wrongOne: "This number is wrong and has been deleted.",
			solve: "Only {0} is still unknown in [this sum]: {1}. So {0} = {2}.",
			add: "[This sum] plus [that one]: {1} drops out, {0} + {0} = {2} + {3} = {4}, so {0} = {5}.",
			more: "[This sum] has one more {0} than [that one] and is {1} − {2} = {3} bigger. So {0} = {3}.",
		},
	};
	const RULES = {
		de: {
			goal: "Finde heraus, wie viel jede Frucht wert ist.",
			steps: [
				"Gleiche Früchte haben überall denselben Wert.",
				"Fang oben an: Meist verrät jede Zeile eine neue Frucht, in Schwer manchmal erst zwei Zeilen zusammen.",
				"Trag für jede Frucht eine Zahl ein und tippe auf ✓.",
				"Bei Mal gilt Punkt vor Strich: erst malnehmen, dann plus und minus.",
				"Richtige Zahlen werden grün und bleiben stehen, falsche werden rot.",
			],
			controls: [
				"Tippe auf das Feld einer Frucht und dann auf die Zahlen.",
				"Mit der Tastatur: Ziffern, Rücktaste, Pfeiltasten und Eingabe zum Prüfen.",
				"Tipp löscht falsche Zahlen oder rechnet dir eine Frucht aus einer Zeile vor, in der nur sie noch unbekannt ist, oder aus zwei Zeilen mit denselben zwei unbekannten Früchten.",
			],
		},
		en: {
			goal: "Find out how much each fruit is worth.",
			steps: [
				"The same fruit has the same value everywhere.",
				"Start at the top: most lines reveal one new fruit, in Hard sometimes only two lines together.",
				"Enter a number for every fruit and tap ✓.",
				"With times, multiply first, then add and subtract.",
				"Right numbers turn green and stay, wrong ones turn red.",
			],
			controls: [
				"Tap a fruit's box, then the numbers.",
				"With a keyboard: digits, Backspace, arrow keys and Enter to check.",
				"Hint deletes wrong numbers or works out a fruit from a line where only it is still unknown, or from two lines with the same two unknown fruits.",
			],
		},
	};

	const equationsElement = document.getElementById("equations");
	const answersElement = document.getElementById("answers");
	const padElement = document.getElementById("pad");

	let puzzle = null;
	let answers = [];
	let correct = [];
	let wrong = [];
	let selected = 0;
	let tries = 0;
	let hints = 0;
	let solved = false;
	let answerElements = [];

	function text(key, ...values) {
		return values.reduce((result, value, i) => result.replaceAll("{" + i + "}", value), STRINGS[Kopfnuss.language][key]);
	}

	function start(saved) {
		if (saved) {
			({ puzzle, answers, correct, wrong, tries, hints } = saved);
		} else {
			const { count, maxValue, operators, pair } = LEVELS[frame.level];
			puzzle = generateFruitMath(count, maxValue, operators, pair);
			answers = puzzle.fruits.map(() => "");
			correct = puzzle.fruits.map(() => false);
			wrong = puzzle.fruits.map(() => false);
			tries = 0;
			hints = 0;
		}
		selected = Math.max(0, correct.indexOf(false));
		solved = false;
		renderEquations();
		renderAnswers();
		renderPad();
		update();
	}

	function save() {
		frame.save({ puzzle, answers, correct, wrong, tries, hints });
	}

	function span(className, content) {
		const element = document.createElement("span");
		element.className = className;
		element.textContent = content;
		return element;
	}

	function renderEquations() {
		equationsElement.innerHTML = "";
		for (const equation of puzzle.equations) {
			const row = document.createElement("div");
			row.className = "equation";
			for (const token of equation.tokens) {
				row.append("fruit" in token ? span("fruit", puzzle.fruits[token.fruit]) : span("operator", token.op === "-" ? "−" : token.op));
			}
			row.append(span("operator", "="), span("result", equation.result));
			equationsElement.append(row);
		}
	}

	function renderAnswers() {
		answersElement.innerHTML = "";
		answerElements = puzzle.fruits.map((fruit, index) => {
			const button = document.createElement("button");
			button.type = "button";
			button.className = "answer";
			button.append(span("fruit", fruit), span("operator", "="), span("value", ""));
			button.addEventListener("click", () => {
				if (!solved && !correct[index]) {
					selected = index;
					update();
				}
			});
			answersElement.append(button);
			return button;
		});
	}

	function renderPad() {
		padElement.innerHTML = "";
		const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "⌫", "✓"];
		for (const key of keys) {
			const button = document.createElement("button");
			button.type = "button";
			button.textContent = key;
			button.dataset.key = key;
			if (key === "⌫") {
				button.setAttribute("aria-label", text("erase"));
			} else if (key === "✓") {
				button.className = "check";
				button.setAttribute("aria-label", text("check"));
			}
			button.addEventListener("click", () => press(key));
			padElement.append(button);
		}
	}

	/** Every fruit with its value on a solved answer tile, for the start page. */
	function pictureSvg() {
		const safe = (value) => String(value).replace(/[&<>"]/g, (c) => "&#" + c.charCodeAt(0) + ";");
		const count = puzzle.fruits.length;
		const columns = count > 2 ? 2 : 1;
		const rows = Math.ceil(count / columns);
		const tiles = puzzle.fruits.map((fruit, index) => {
			const row = Math.floor(index / columns);
			const x = (index % columns) * 108 + (index === count - 1 && count % columns ? (columns - 1) * 54 : 0);
			const y = row * 48;
			return '<rect class="ok" x="' + x + '" y="' + y + '" width="100" height="40" rx="12"/><text x="' + (x + 22) + '" y="' + (y + 29) + '" font-size="24">' + safe(fruit) + '</text><text x="' + (x + 50) + '" y="' + (y + 27) + '" fill="#fff">=</text><text x="' + (x + 77) + '" y="' + (y + 28) + '" fill="#fff">' + safe(puzzle.values[index]) + "</text>";
		}).join("");
		return '<svg viewBox="0 0 ' + (columns * 108 - 8) + " " + (rows * 48 - 8) + '"><g font-size="20" font-weight="900" text-anchor="middle">' + tiles + "</g></svg>";
	}

	function update() {
		answerElements.forEach((button, index) => {
			button.querySelector(".value").textContent = correct[index] ? puzzle.values[index] : answers[index];
			button.classList.toggle("selected", !solved && index === selected && !correct[index]);
			button.classList.toggle("correct", correct[index]);
			button.classList.toggle("wrong", wrong[index]);
		});
		const done = correct.filter(Boolean).length;
		const wasSolved = solved;
		solved = done === puzzle.fruits.length;
		frame.progress(done + " / " + puzzle.fruits.length + " " + text("fruits"));
		frame.tool("hint", !solved);
		if (solved && !wasSolved) {
			frame.finish({ won: true, cells: answerElements, stats: [[text("tries"), tries], [text("hints"), hints]], picture: pictureSvg() });
		}
	}

	function nextOpen(from, step) {
		for (let i = 1; i <= puzzle.fruits.length; i++) {
			const index = (from + step * i + puzzle.fruits.length * i) % puzzle.fruits.length;
			if (!correct[index]) {
				return index;
			}
		}
		return from;
	}

	function check() {
		if (answers.some((answer, index) => !correct[index] && answer === "")) {
			frame.message(text("fillAll"));
			return;
		}
		tries++;
		const newlyCorrect = [];
		answers.forEach((answer, index) => {
			if (correct[index]) {
				return;
			}
			if (Number(answer) === puzzle.values[index]) {
				correct[index] = true;
				wrong[index] = false;
				newlyCorrect.push(answerElements[index]);
			} else {
				wrong[index] = true;
			}
		});
		if (!correct[selected]) {
			selected = correct.indexOf(false) < 0 ? selected : (wrong.indexOf(true) >= 0 ? wrong.indexOf(true) : correct.indexOf(false));
		} else {
			selected = nextOpen(selected, 1);
		}
		save();
		update();
		if (!solved && newlyCorrect.length > 0) {
			frame.pulse(newlyCorrect);
		}
	}

	function press(key) {
		if (solved) {
			return;
		}
		if (key === "✓") {
			check();
			return;
		}
		if (correct[selected]) {
			return;
		}
		if (key === "⌫") {
			answers[selected] = answers[selected].slice(0, -1);
		} else if (answers[selected].length < 2) {
			answers[selected] = (answers[selected] + key).replace(/^0(\d)/, "$1");
		}
		wrong[selected] = false;
		save();
		update();
	}

	function giveHint() {
		const mistakes = answers.map((answer, index) => !correct[index] && answer !== "" && Number(answer) !== puzzle.values[index] ? index : -1).filter((index) => index >= 0);
		hints++;
		if (mistakes.length > 0) {
			for (const index of mistakes) {
				answers[index] = "";
				wrong[index] = false;
			}
			save();
			update();
			frame.hint(mistakes.map((index) => answerElements[index]), text(mistakes.length === 1 ? "wrongOne" : "wrong"));
			return;
		}
		const { kind, equations, fruit, other } = fruitHint(puzzle, correct);
		correct[fruit] = true;
		wrong[fruit] = false;
		answers[fruit] = String(puzzle.values[fruit]);
		if (selected === fruit) {
			selected = nextOpen(fruit, 1);
		}
		save();
		update();
		const [first, second] = equations.map((index) => puzzle.equations[index].result);
		const reasons = equations.map((index) => [equationsElement.children[index]]);
		const name = puzzle.fruits[fruit];
		if (kind === "add") {
			frame.hint([answerElements[fruit]], text("add", name, puzzle.fruits[other], first, second, first + second, puzzle.values[fruit]), reasons);
		} else if (kind === "more") {
			frame.hint([answerElements[fruit]], text("more", name, first, second, first - second), reasons);
		} else {
			const shown = puzzle.equations[equations[0]].tokens
				.map((token) => "fruit" in token ? (token.fruit === fruit ? name : puzzle.values[token.fruit]) : token.op === "-" ? "−" : token.op)
				.join(" ") + " = " + first;
			frame.hint([answerElements[fruit]], text("solve", name, shown, puzzle.values[fruit]), reasons);
		}
	}

	document.addEventListener("keydown", (event) => {
		if (solved || event.ctrlKey || event.metaKey || event.altKey || document.querySelector("dialog[open]") || event.target.closest("input, select")) {
			return;
		}
		if (/^\d$/.test(event.key)) {
			press(event.key);
		} else if (event.key === "Backspace" || event.key === "Delete") {
			press("⌫");
		} else if (event.key === "Enter") {
			press("✓");
		} else if (event.key === "ArrowRight" || event.key === "ArrowDown") {
			selected = nextOpen(selected, 1);
			update();
		} else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
			selected = nextOpen(selected, -1);
			update();
		} else {
			return;
		}
		event.preventDefault();
	});

	const frame = Kopfnuss.registerGame({
		levels: {
			easy: { de: "3 Früchte, nur Plus", en: "3 fruits, plus only" },
			medium: { de: "4 Früchte, Plus und Minus", en: "4 fruits, plus and minus" },
			hard: { de: "5 Früchte, auch Mal und Zeilenpaare", en: "5 fruits, also times and line pairs" },
		},
		tools: ["hint"],
		rules: RULES,
		start,
		onTool: giveHint,
		onLanguage() {
			renderPad();
			update();
		},
	});
})();
