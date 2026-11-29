(function () {
	const SETTINGS_KEY = "kopfnuss.codeword.settings";
	const MAX_GUESSES = 6;
	const DIFFICULTIES = { easy: 4, medium: 5, hard: 6 };
	const ENTER = "ENTER";
	const BACK = "BACK";
	const KEYBOARDS = {
		de: [[..."QWERTZUIOPÜ"], [..."ASDFGHJKLÖÄ"], [ENTER, ..."YXCVBNM", BACK]],
		en: [[..."QWERTYUIOP"], [..."ASDFGHJKL"], [ENTER, ..."ZXCVBNM", BACK]],
	};
	const RANK = { absent: 1, present: 2, correct: 3 };
	const STRINGS = {
		de: {
			difficulty: "Schwierigkeit",
			easy: "Leicht (4 Buchstaben)",
			medium: "Mittel (5 Buchstaben)",
			hard: "Schwer (6 Buchstaben)",
			strict: "Streng",
			newGame: "Neues Spiel",
			help: "Errate das Wort in 6 Versuchen. Grün: richtig. Gelb: kommt vor, aber an einer anderen Stelle. Grau: kommt nicht vor.",
			strictHelp: "Streng: Jeder Versuch muss alle gefundenen Buchstaben verwenden und darf keine grauen enthalten.",
			enter: "Eingabe",
			back: "Löschen",
			tooShort: "Zu wenig Buchstaben",
			unknownWord: "Dieses Wort kenne ich nicht",
			mustBe: "An Stelle {0} muss ein {1} stehen",
			notHere: "{0} kann nicht an Stelle {1} stehen",
			mustContain: "Das Wort muss ein {0} enthalten",
			mustContainTimes: "Das Wort muss {1}× {0} enthalten",
			notInWord: "{0} kommt nicht im Wort vor",
			won: "Super! Du hast das Wort erraten.",
			lost: "Schade! Das Wort war: ",
		},
		en: {
			difficulty: "Difficulty",
			easy: "Easy (4 letters)",
			medium: "Medium (5 letters)",
			hard: "Hard (6 letters)",
			strict: "Strict",
			newGame: "New game",
			help: "Guess the word in 6 tries. Green: correct. Yellow: in the word, but in another spot. Gray: not in the word.",
			strictHelp: "Strict: every guess must use all letters found so far and no gray ones.",
			enter: "Enter",
			back: "Delete",
			tooShort: "Not enough letters",
			unknownWord: "I don't know this word",
			mustBe: "Spot {0} must be {1}",
			notHere: "{0} can't be in spot {1}",
			mustContain: "The word must contain {0}",
			mustContainTimes: "The word must contain {0} {1} times",
			notInWord: "{0} is not in the word",
			won: "Great! You guessed the word.",
			lost: "Too bad! The word was: ",
		},
	};

	const difficultySelect = document.getElementById("difficulty");
	const strictCheckbox = document.getElementById("strict");
	const boardElement = document.getElementById("board");
	const keyboardElement = document.getElementById("keyboard");
	const messageElement = document.getElementById("message");

	const dictionaries = {};
	let settings = loadSettings();
	let game = null;
	let messageTimeout = null;

	function loadSettings() {
		try {
			const stored = JSON.parse(localStorage.getItem(SETTINGS_KEY));
			if (stored && stored.difficulty in DIFFICULTIES) {
				return stored;
			}
		} catch {
		}
		return { difficulty: "medium", strict: false };
	}

	function saveSettings() {
		try {
			localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
		} catch {
		}
	}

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
		for (const guess of game.guesses) {
			const counts = {};
			for (let i = 0; i < word.length; i++) {
				const letter = guess.word[i];
				if (guess.result[i] === "correct" && word[i] !== letter) {
					return text("mustBe", i + 1, letter);
				}
				if (guess.result[i] === "present" && word[i] === letter) {
					return text("notHere", letter, i + 1);
				}
				if (guess.result[i] !== "absent") {
					counts[letter] = (counts[letter] || 0) + 1;
				}
			}
			for (const letter in counts) {
				required[letter] = Math.max(required[letter] || 0, counts[letter]);
			}
		}
		for (const letter in required) {
			const count = [...word].filter((l) => l === letter).length;
			if (count < required[letter]) {
				return required[letter] === 1 ? text("mustContain", letter) : text("mustContainTimes", letter, required[letter]);
			}
		}
		const excluded = [...word].find((letter) => game.keys[letter] === "absent");
		return excluded ? text("notInWord", excluded) : null;
	}

	function newGame() {
		const language = Kopfnuss.language;
		const length = DIFFICULTIES[settings.difficulty];
		const words = CODEWORDS[language][length];
		game = {
			answer: words[Math.floor(Math.random() * words.length)],
			language,
			length,
			guesses: [],
			current: "",
			keys: {},
			busy: false,
			over: false,
		};
		loadDictionary(language, length);
		showMessage("");
		render();
	}

	function render() {
		renderBoard();
		renderKeyboard();
	}

	function renderBoard() {
		boardElement.style.setProperty("--length", game.length);
		boardElement.innerHTML = "";
		for (let row = 0; row < MAX_GUESSES; row++) {
			const guess = game.guesses[row];
			const word = guess ? guess.word : row === game.guesses.length ? game.current : "";
			for (let i = 0; i < game.length; i++) {
				const tile = document.createElement("div");
				tile.className = "tile";
				tile.textContent = word[i] || "";
				if (guess) {
					tile.classList.add(guess.result[i]);
				} else if (word[i]) {
					tile.classList.add("filled");
				}
				boardElement.append(tile);
			}
		}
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

	function showMessage(message, temporary) {
		clearTimeout(messageTimeout);
		messageElement.textContent = message;
		messageElement.hidden = !message;
		if (temporary) {
			messageTimeout = setTimeout(() => showMessage(""), 2000);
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
		if (key === BACK) {
			game.current = game.current.slice(0, -1);
		} else if (game.current.length < game.length) {
			game.current += key;
		}
		renderBoard();
	}

	async function submit() {
		const word = game.current;
		if (word.length < game.length) {
			showMessage(text("tooShort"), true);
			return;
		}
		const violation = settings.strict ? strictViolation(word) : null;
		if (violation) {
			showMessage(violation, true);
			return;
		}
		const current = game;
		current.busy = true;
		const dictionary = await loadDictionary(current.language, current.length);
		current.busy = false;
		if (current !== game) {
			return;
		}
		if (dictionary && !dictionary.has(word) && !CODEWORDS[game.language][game.length].includes(word)) {
			showMessage(text("unknownWord"), true);
			return;
		}
		const result = score(word, game.answer);
		game.guesses.push({ word, result });
		result.forEach((state, i) => {
			if (RANK[state] > (RANK[game.keys[word[i]]] || 0)) {
				game.keys[word[i]] = state;
			}
		});
		game.current = "";
		if (word === game.answer) {
			game.over = true;
			showMessage(text("won"));
		} else if (game.guesses.length === MAX_GUESSES) {
			game.over = true;
			showMessage(text("lost") + game.answer);
		} else {
			showMessage("");
		}
		render();
	}

	function renderTexts() {
		for (const element of document.querySelectorAll("[data-text]")) {
			element.textContent = text(element.dataset.text);
		}
		difficultySelect.innerHTML = "";
		for (const id of Object.keys(DIFFICULTIES)) {
			difficultySelect.append(new Option(text(id), id));
		}
		difficultySelect.value = settings.difficulty;
		strictCheckbox.checked = Boolean(settings.strict);
	}

	document.addEventListener("keydown", (event) => {
		if (event.ctrlKey || event.metaKey || event.altKey || event.target.closest("select, button, input")) {
			return;
		}
		const letter = event.key.toUpperCase();
		if (event.key === "Enter") {
			press(ENTER);
		} else if (event.key === "Backspace") {
			press(BACK);
		} else if (KEYBOARDS[game.language].flat().includes(letter)) {
			press(letter);
		} else {
			return;
		}
		event.preventDefault();
	});

	difficultySelect.addEventListener("change", () => {
		settings.difficulty = difficultySelect.value;
		saveSettings();
		difficultySelect.blur();
		newGame();
	});

	strictCheckbox.addEventListener("change", () => {
		settings.strict = strictCheckbox.checked;
		saveSettings();
		strictCheckbox.blur();
	});

	document.getElementById("new-game").addEventListener("click", (event) => {
		event.currentTarget.blur();
		newGame();
	});

	document.addEventListener("kopfnuss:language", () => {
		renderTexts();
		newGame();
	});

	renderTexts();
	newGame();
})();
