const GAMES = [
	{
		id: "codeword",
		category: "words",
		color: "coral",
		icon: '<rect x="3" y="13" width="10" height="14" rx="2.5" fill="#fff"/><rect x="15" y="13" width="10" height="14" rx="2.5" fill="#fff" fill-opacity=".55"/><rect x="28" y="14" width="9" height="12" rx="2.5" fill="none" stroke="#fff" stroke-width="2"/>',
		name: { de: "Codewort", en: "Codeword" },
		description: {
			de: "Errate das geheime Wort. Die Farben verraten dir, welche Buchstaben stimmen.",
			en: "Guess the secret word. The colors tell you which letters are right.",
		},
	},
	{
		id: "letter-soup",
		category: "words",
		color: "violet",
		icon: '<g fill="#fff"><circle cx="8" cy="8" r="2.6"/><circle cx="20" cy="8" r="2.6"/><circle cx="32" cy="8" r="2.6"/><circle cx="8" cy="20" r="2.6"/><circle cx="20" cy="20" r="2.6"/><circle cx="32" cy="20" r="2.6"/><circle cx="8" cy="32" r="2.6"/><circle cx="20" cy="32" r="2.6"/><circle cx="32" cy="32" r="2.6"/></g><rect x="3" y="16.5" width="34" height="7" rx="3.5" fill="#fff" fill-opacity=".45" transform="rotate(45 20 20)"/>',
		name: { de: "Buchstaben­salat", en: "Letter Soup" },
		description: {
			de: "Finde alle versteckten Wörter im Buchstabengitter.",
			en: "Find all the words hidden in the letter grid.",
		},
	},
	{
		id: "zigzag",
		category: "numbers",
		color: "teal",
		icon: '<polyline points="6,31 13,11 21,27 28,9 34,20" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6" cy="31" r="3.5" fill="#fff"/>',
		name: { de: "Zickzack", en: "Zigzag" },
		description: {
			de: "Zieh eine Linie durch alle Zahlen der Reihe nach und füll dabei jedes Feld.",
			en: "Draw one line through all numbers in order and fill every cell.",
		},
	},
	{
		id: "sudoku",
		category: "numbers",
		color: "brand",
		icon: '<rect x="5" y="5" width="30" height="30" rx="4" fill="none" stroke="#fff" stroke-width="2.5"/><path d="M20 5v30M5 20h30" stroke="#fff" stroke-width="2.5"/><g fill="#fff" font-family="system-ui,sans-serif" font-size="11" font-weight="800" text-anchor="middle"><text x="12.5" y="16.5">1</text><text x="27.5" y="31.5">2</text></g><circle cx="27.5" cy="12.5" r="2.5" fill="#fff" fill-opacity=".5"/><circle cx="12.5" cy="27.5" r="2.5" fill="#fff" fill-opacity=".5"/>',
		name: { de: "Sudoku", en: "Sudoku" },
		description: {
			de: "Jedes Zeichen genau einmal in jeder Zeile, jeder Spalte und jedem Kasten.",
			en: "Every symbol exactly once in every row, column and box.",
		},
	},
	{
		id: "kingdoms",
		category: "logic",
		color: "green",
		icon: '<path d="M7 29V13l7 7 6-10 6 10 7-7v16z" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>',
		name: { de: "Königreiche", en: "Kingdoms" },
		description: {
			de: "Jedes Königreich, jede Zeile und jede Spalte bekommt genau eine Krone.",
			en: "Every kingdom, row and column gets exactly one crown.",
		},
	},
	{
		id: "secret-picture",
		category: "logic",
		color: "blue",
		icon: '<g fill="#fff"><rect x="5" y="7" width="8" height="8" rx="1.5"/><rect x="16" y="7" width="8" height="8" rx="1.5" fill-opacity=".35"/><rect x="27" y="7" width="8" height="8" rx="1.5"/><rect x="5" y="18" width="8" height="8" rx="1.5"/><rect x="16" y="18" width="8" height="8" rx="1.5"/><rect x="27" y="18" width="8" height="8" rx="1.5"/><rect x="16" y="29" width="8" height="8" rx="1.5"/></g>',
		name: { de: "Geheimbild", en: "Secret Picture" },
		description: {
			de: "Male nach den Zahlen am Rand aus und entdecke ein verstecktes Bild.",
			en: "Fill in cells by the numbers at the edge and discover a hidden picture.",
		},
	},
];
