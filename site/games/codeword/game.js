(function () {
	const GUESSES = { easy: 7, medium: 6, hard: 6 };
	const LENGTHS = { easy: 4, medium: 5, hard: 6 };
	const ENTER = "ENTER";
	const BACK = "BACK";
	const LEFT = "LEFT";
	const RIGHT = "RIGHT";
	const KEYBOARDS = {
		de: [[..."QWERTZUIOPÜ"], [..."ASDFGHJKLÖÄ"], [ENTER, ..."YXCVBNM", BACK]],
		en: [[..."QWERTYUIOP"], [..."ASDFGHJKL"], [ENTER, ..."ZXCVBNM", BACK]],
	};
	const RANK = { absent: 1, present: 2, correct: 3 };
	const STRINGS = {
		de: {
			enter: "Eingabe",
			back: "Löschen",
			tooShort: "Zu wenig Buchstaben",
			unknownWord: "Dieses Wort kenne ich nicht",
			mustBe: "An Stelle {0} muss ein {1} stehen",
			notHere: "{0} kann nicht an Stelle {1} stehen",
			mustContain: "Das Wort muss ein {0} enthalten",
			mustContainTimes: "Das Wort muss {1}× {0} enthalten",
			notInWord: "{0} kommt nicht im Wort vor",
			onlyOnce: "{0} kommt nur einmal im Wort vor",
			onlyTimes: "{0} kommt nur {1}× im Wort vor",
			attempt: "Versuch {0}/{1}",
			tries: "Versuche",
		},
		en: {
			enter: "Enter",
			back: "Delete",
			tooShort: "Not enough letters",
			unknownWord: "I don't know this word",
			mustBe: "Spot {0} must be {1}",
			notHere: "{0} can't be in spot {1}",
			mustContain: "The word must contain {0}",
			mustContainTimes: "The word must contain {0} {1} times",
			notInWord: "{0} is not in the word",
			onlyOnce: "{0} is in the word only once",
			onlyTimes: "{0} is in the word only {1} times",
			attempt: "Try {0}/{1}",
			tries: "Tries",
		},
	};
	const RULES = {
		de: {
			goal: "Errate das geheime Wort, bevor alle Zeilen voll sind.",
			steps: [
				"Tippe ein Wort mit der richtigen Länge und prüfe es mit ↵.",
				"Grün: Der Buchstabe steht an der richtigen Stelle.",
				"Gelb: Der Buchstabe kommt vor, aber an einer anderen Stelle.",
				"Grau: Der Buchstabe kommt im Wort nicht vor.",
			],
			controls: [
				"Tippe auf die Tasten unten oder nutze deine Tastatur.",
				"Tippe auf ein Feld der Zeile oder nutze ← →, um dort einen Buchstaben einzusetzen.",
				"⌫ löscht den markierten Buchstaben oder den davor.",
				"Weißt du kein Wort mehr, zeigt dir „Aufgeben“ die Lösung.",
			],
		},
		en: {
			goal: "Guess the secret word before all rows are full.",
			steps: [
				"Type a word of the right length and check it with ↵.",
				"Green: the letter is in the right spot.",
				"Yellow: the letter is in the word, but in another spot.",
				"Gray: the letter is not in the word.",
			],
			controls: [
				"Tap the keys below or use your keyboard.",
				"Tap a cell in the row or use ← → to put a letter there.",
				"⌫ deletes the marked letter or the one before it.",
				"If you can't think of a word, “Give up” shows you the solution.",
			],
		},
	};

	const boardElement = document.getElementById("board");
	const keyboardElement = document.getElementById("keyboard");

	const dictionaries = {};
	let game = null;

	function text(key, ...values) {
		return values.reduce((result, value, i) => result.replace("{" + i + "}", value), STRINGS[Kopfnuss.language][key]);
	}

	function loadDictionary(language, length) {
		const key = language + "-" + length;
		dictionaries[key] ??= fetch("dictionary/" + key + ".txt")
			.then((response) => response.ok ? response.text() : Promise.reject())
			.then((content) => new Set(content.split(/\r?\n/)))
			.catch(() => null);
		return dictionaries[key];
	}

	function score(guess, answer) {
		const result = new Array(guess.length).fill("absent");
		const remaining = {};
		for (let i = 0; i < guess.length; i++) {
			if (guess[i] === answer[i]) {
				result[i] = "correct";
			} else {
				remaining[answer[i]] = (remaining[answer[i]] || 0) + 1;
			}
		}
		for (let i = 0; i < guess.length; i++) {
			if (result[i] !== "correct" && remaining[guess[i]] > 0) {
				result[i] = "present";
				remaining[guess[i]]--;
			}
		}
		return result;
	}

	function strictViolation(word) {
		const required = {};
		const limit = {};
		for (const guess of game.guesses) {
			const counts = {};
			for (let i = 0; i < word.length; i++) {
				const letter = guess.word[i];
				if (guess.result[i] === "correct" && word[i] !== letter) {
					return text("mustBe", i + 1, letter);
				}
				if (guess.result[i] !== "correct" && word[i] === letter) {
					return text("notHere", letter, i + 1);
				}
				if (guess.result[i] !== "absent") {
					counts[letter] = (counts[letter] || 0) + 1;
				}
			}
			for (const letter in counts) {
				required[letter] = Math.max(required[letter] || 0, counts[letter]);
			}
			for (let i = 0; i < word.length; i++) {
				if (guess.result[i] === "absent") {
					limit[guess.word[i]] = counts[guess.word[i]] || 0;
				}
			}
		}
		for (const letter in required) {
			const count = [...word].filter((l) => l === letter).length;
			if (count < required[letter]) {
				return required[letter] === 1 ? text("mustContain", letter) : text("mustContainTimes", letter, required[letter]);
			}
		}
		for (const letter in limit) {
			const count = [...word].filter((l) => l === letter).length;
			if (count > limit[letter]) {
				return limit[letter] === 0 ? text("notInWord", letter) : limit[letter] === 1 ? text("onlyOnce", letter) : text("onlyTimes", letter, limit[letter]);
			}
		}
		return null;
	}

	function start(saved) {
		const language = Kopfnuss.language;
		if (saved) {
			if (saved.language !== language) {
				return false;
			}
			game = { ...saved, current: new Array(saved.length).fill(""), cursor: 0, busy: false, over: false };
		} else {
			const length = LENGTHS[frame.level];
			const words = CODEWORDS[language][length];
			const linked = frame.linked;
			game = {
				answer: /^[A-ZÄÖÜ]+$/.test(linked) && linked.length === length ? linked : words[Math.floor(Math.random() * words.length)],
				language,
				length,
				guesses: [],
				keys: {},
				current: new Array(length).fill(""),
				cursor: 0,
				busy: false,
				over: false,
			};
		}
		game.rows = GUESSES[frame.level];
		frame.share(game.answer);
		loadDictionary(language, game.length);
		render();
	}

	function save() {
		frame.save({ answer: game.answer, language: game.language, length: game.length, guesses: game.guesses, keys: game.keys });
	}

	function render() {
		renderBoard();
		renderKeyboard();
		const won = game.guesses.some((guess) => guess.word === game.answer);
		frame.progress(text("attempt", Math.min(game.guesses.length + (won ? 0 : 1), game.rows), game.rows));
	}

	function renderBoard() {
		boardElement.style.setProperty("--length", game.length);
		boardElement.style.setProperty("--rows", game.rows);
		boardElement.innerHTML = "";
		for (let row = 0; row < game.rows; row++) {
			const guess = game.guesses[row];
			const editing = row === game.guesses.length && !game.over;
			const word = guess ? guess.word : editing ? game.current : "";
			for (let i = 0; i < game.length; i++) {
				const tile = document.createElement("div");
				tile.className = "tile";
				tile.textContent = word[i] || "";
				if (guess) {
					tile.classList.add(guess.result[i]);
				} else if (word[i]) {
					tile.classList.add("filled");
				}
				if (editing) {
					tile.classList.add("editable");
					tile.classList.toggle("cursor", i === game.cursor);
					tile.addEventListener("click", () => {
						game.cursor = i;
						renderBoard();
					});
				}
				boardElement.append(tile);
			}
		}
	}

	/** The board with the colored guesses up to the solved word, for the start page. */
	function pictureSvg() {
		const classes = { correct: "ok", present: "near", absent: "miss" };
		const safe = (value) => value.replace(/[&<>"]/g, (c) => "&#" + c.charCodeAt(0) + ";");
		let tiles = "";
		for (let row = 0; row < game.rows; row++) {
			const guess = game.guesses[row];
			for (let i = 0; i < game.length; i++) {
				tiles += guess
					? '<rect class="' + classes[guess.result[i]] + '" x="' + i * 26 + '" y="' + row * 26 + '" width="22" height="22" rx="5"/><text x="' + (i * 26 + 11) + '" y="' + (row * 26 + 16.5) + '"' + (guess.result[i] === "present" ? ' fill="#1d2742"' : "") + ">" + safe(guess.word[i]) + "</text>"
					: '<rect class="cell" x="' + (i * 26 + 1) + '" y="' + (row * 26 + 1) + '" width="20" height="20" rx="5" stroke-width="2"/>';
			}
		}
		return '<svg viewBox="-1 -1 ' + (game.length * 26 - 2) + " " + (game.rows * 26 - 2) + '"><g font-size="14" font-weight="900" text-anchor="middle" fill="#fff">' + tiles + "</g></svg>";
	}

	function renderKeyboard() {
		keyboardElement.innerHTML = "";
		for (const keys of KEYBOARDS[game.language]) {
			const row = document.createElement("div");
			row.className = "keyboard-row";
			for (const key of keys) {
				const button = document.createElement("button");
				button.type = "button";
				button.className = "key";
				if (key === ENTER || key === BACK) {
					button.classList.add("wide");
					button.textContent = key === ENTER ? "↵" : "⌫";
					button.setAttribute("aria-label", text(key === ENTER ? "enter" : "back"));
				} else {
					button.textContent = key;
					if (game.keys[key]) {
						button.classList.add(game.keys[key]);
					}
				}
				button.addEventListener("click", () => press(key));
				row.append(button);
			}
			keyboardElement.append(row);
		}
	}

	function press(key) {
		if (game.over || game.busy) {
			return;
		}
		if (key === ENTER) {
			submit();
			return;
		}
		if (key === LEFT || key === RIGHT) {
			game.cursor = Math.min(Math.max(game.cursor + (key === LEFT ? -1 : 1), 0), game.length - 1);
		} else if (key === BACK) {
			if (!game.current[game.cursor] && game.cursor > 0) {
				game.cursor--;
			}
			game.current[game.cursor] = "";
		} else {
			game.current[game.cursor] = key;
			game.cursor = Math.min(game.cursor + 1, game.length - 1);
		}
		renderBoard();
	}

	async function submit() {
		const word = game.current.join("");
		if (word.length < game.length) {
			frame.message(text("tooShort"));
			return;
		}
		const violation = frame.options.strict ? strictViolation(word) : null;
		if (violation) {
			frame.message(violation);
			return;
		}
		const current = game;
		current.busy = true;
		const dictionary = await loadDictionary(current.language, current.length);
		current.busy = false;
		if (current !== game || game.over) {
			return;
		}
		if (dictionary && !dictionary.has(word) && !CODEWORDS[game.language][game.length].includes(word)) {
			frame.message(text("unknownWord"));
			return;
		}
		const result = score(word, game.answer);
		game.guesses.push({ word, result });
		result.forEach((state, i) => {
			if (RANK[state] > (RANK[game.keys[word[i]]] || 0)) {
				game.keys[word[i]] = state;
			}
		});
		game.current = new Array(game.length).fill("");
		game.cursor = 0;
		if (word === game.answer || game.guesses.length === game.rows) {
			game.over = true;
		}
		render();
		const stats = [[text("tries"), game.guesses.length + "/" + game.rows]];
		if (word === game.answer) {
			const row = [...boardElement.children].slice((game.guesses.length - 1) * game.length, game.guesses.length * game.length);
			frame.finish({ won: true, cells: row, stats, picture: pictureSvg() });
		} else if (game.guesses.length === game.rows) {
			frame.finish({ won: false, solution: game.answer, stats });
		} else {
			save();
		}
	}

	document.addEventListener("keydown", (event) => {
		if (!game || event.ctrlKey || event.metaKey || event.altKey || document.querySelector("dialog[open]") || event.target.closest("select, input") || (event.key === "Enter" && event.target.closest("button, a") && !keyboardElement.contains(event.target))) {
			return;
		}
		const letter = event.key.toUpperCase();
		if (event.key === "Enter") {
			press(ENTER);
		} else if (event.key === "Backspace") {
			press(BACK);
		} else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
			press(event.key === "ArrowLeft" ? LEFT : RIGHT);
		} else if (KEYBOARDS[game.language].flat().includes(letter)) {
			press(letter);
		} else {
			return;
		}
		event.preventDefault();
	});

	const frame = Kopfnuss.registerGame({
		levels: {
			easy: { de: "4 Buchstaben, 7 Versuche", en: "4 letters, 7 tries" },
			medium: { de: "5 Buchstaben, 6 Versuche", en: "5 letters, 6 tries" },
			hard: { de: "6 Buchstaben, 6 Versuche", en: "6 letters, 6 tries" },
		},
		options: [
			{
				id: "strict",
				type: "toggle",
				default: false,
				label: { de: "Streng", en: "Strict" },
				help: {
					de: "Jeder Versuch muss alle gefundenen Buchstaben verwenden und darf keine grauen enthalten.",
					en: "Every guess must use all letters found so far and no gray ones.",
				},
			},
		],
		tools: ["giveUp"],
		rules: RULES,
		start,
		onTool() {
			game.over = true;
			renderBoard();
			frame.finish({ won: false, solution: game.answer, stats: [[text("tries"), game.guesses.length + "/" + game.rows]] });
		},
		onLanguage() {
			frame.restart();
		},
	});
})();
