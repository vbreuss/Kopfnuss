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
			newGame: "Neues Spiel",
			help: "Errate das Wort in 6 Versuchen. Grün: richtig. Gelb: kommt vor, aber an einer anderen Stelle. Grau: kommt nicht vor.",
			enter: "Eingabe",
			back: "Löschen",
			tooShort: "Zu wenig Buchstaben",
			won: "Super! Du hast das Wort erraten.",
			lost: "Schade! Das Wort war: ",
		},
		en: {
			difficulty: "Difficulty",
			easy: "Easy (4 letters)",
			medium: "Medium (5 letters)",
			hard: "Hard (6 letters)",
			newGame: "New game",
			help: "Guess the word in 6 tries. Green: correct. Yellow: in the word, but in another spot. Gray: not in the word.",
			enter: "Enter",
			back: "Delete",
			tooShort: "Not enough letters",
			won: "Great! You guessed the word.",
			lost: "Too bad! The word was: ",
		},
	};

	const difficultySelect = document.getElementById("difficulty");
	const boardElement = document.getElementById("board");
	const keyboardElement = document.getElementById("keyboard");
	const messageElement = document.getElementById("message");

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
		return { difficulty: "medium" };
	}

	function saveSettings() {
		try {
			localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
		} catch {
		}
	}

	function text(key) {
		return STRINGS[Kopfnuss.language][key];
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

	function newGame() {
		const length = DIFFICULTIES[settings.difficulty];
		const words = CODEWORDS[Kopfnuss.language][length];
		game = {
			answer: words[Math.floor(Math.random() * words.length)],
			length,
			guesses: [],
			current: "",
			keys: {},
			over: false,
		};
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
		for (const keys of KEYBOARDS[Kopfnuss.language]) {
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
			messageTimeout = setTimeout(() => showMessage(""), 1500);
		}
	}

	function press(key) {
		if (game.over) {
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

	function submit() {
		if (game.current.length < game.length) {
			showMessage(text("tooShort"), true);
			return;
		}
		const word = game.current;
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
	}

	document.addEventListener("keydown", (event) => {
		if (event.ctrlKey || event.metaKey || event.altKey || event.target.closest("select, button")) {
			return;
		}
		const letter = event.key.toUpperCase();
		if (event.key === "Enter") {
			press(ENTER);
		} else if (event.key === "Backspace") {
			press(BACK);
		} else if (KEYBOARDS[Kopfnuss.language].flat().includes(letter)) {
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
