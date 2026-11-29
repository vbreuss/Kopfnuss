const GAMES = [
	{
		id: "codeword",
		category: "words",
		color: "coral",
		preview: '<rect class="ok" x="8" y="33" width="24" height="24" rx="5"/><rect class="near" x="38" y="33" width="24" height="24" rx="5"/><rect class="miss" x="68" y="33" width="24" height="24" rx="5"/><rect class="ok" x="98" y="33" width="24" height="24" rx="5"/><rect class="cell" x="129" y="34" width="22" height="22" rx="5" stroke-width="2"/><g font-size="15" font-weight="900" text-anchor="middle" fill="#fff"><text x="20" y="50">K</text><text x="50" y="50" fill="#1d2742">A</text><text x="80" y="50">T</text><text x="110" y="50">Z</text></g>',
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
		preview: '<rect class="mark" x="30" y="35" width="100" height="22" rx="11"/><g class="ink" font-size="14" font-weight="800" text-anchor="middle"><text x="20" y="27">B</text><text x="40" y="27">I</text><text x="60" y="27">G</text><text x="80" y="27">E</text><text x="100" y="27">L</text><text x="120" y="27">R</text><text x="140" y="27">O</text><text x="20" y="51">M</text><text x="40" y="51">K</text><text x="60" y="51">A</text><text x="80" y="51">T</text><text x="100" y="51">Z</text><text x="120" y="51">E</text><text x="140" y="51">P</text><text x="20" y="75">S</text><text x="40" y="75">F</text><text x="60" y="75">U</text><text x="80" y="75">C</text><text x="100" y="75">H</text><text x="120" y="75">S</text><text x="140" y="75">L</text></g>',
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
		preview: '<g class="cell"><rect x="28" y="6" width="26" height="26"/><rect x="54" y="6" width="26" height="26"/><rect x="80" y="6" width="26" height="26"/><rect x="106" y="6" width="26" height="26"/><rect x="28" y="32" width="26" height="26"/><rect x="54" y="32" width="26" height="26"/><rect x="80" y="32" width="26" height="26"/><rect x="106" y="32" width="26" height="26"/><rect x="28" y="58" width="26" height="26"/><rect x="54" y="58" width="26" height="26"/><rect x="80" y="58" width="26" height="26"/><rect x="106" y="58" width="26" height="26"/></g><polyline class="line" points="41,19 67,19 67,45 41,45 41,71 67,71 93,71 93,45 93,19 119,19 119,45" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><g font-size="11" font-weight="900" text-anchor="middle"><circle class="dot" cx="41" cy="19" r="9"/><text class="dot-text" x="41" y="23">1</text><circle class="dot" cx="93" cy="71" r="9"/><text class="dot-text" x="93" y="75">2</text><circle class="dot" cx="119" cy="71" r="9"/><text class="dot-text" x="119" y="75">3</text></g>',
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
		color: "pink",
		preview: '<g class="cell"><rect x="40" y="5" width="20" height="20"/><rect x="60" y="5" width="20" height="20"/><rect x="80" y="5" width="20" height="20"/><rect x="100" y="5" width="20" height="20"/><rect x="40" y="25" width="20" height="20"/><rect x="60" y="25" width="20" height="20"/><rect x="80" y="25" width="20" height="20"/><rect x="100" y="25" width="20" height="20"/><rect x="40" y="45" width="20" height="20"/><rect x="60" y="45" width="20" height="20"/><rect x="80" y="45" width="20" height="20"/><rect x="100" y="45" width="20" height="20"/><rect x="40" y="65" width="20" height="20"/><rect x="60" y="65" width="20" height="20"/><rect x="80" y="65" width="20" height="20"/><rect x="100" y="65" width="20" height="20"/></g><rect class="mark" x="60" y="5" width="20" height="20"/><path class="frame" d="M40 5H120V85H40ZM80 5V85M40 45H120" stroke-width="2.5"/><g class="ink" font-size="13" font-weight="900" text-anchor="middle"><text x="50" y="20">1</text><text x="90" y="20">3</text><text x="70" y="40">4</text><text x="110" y="40">2</text><text x="50" y="60">2</text><text x="90" y="60">4</text><text x="70" y="80">3</text><text x="110" y="80">1</text></g><text class="pick" x="50" y="40" font-size="13" font-weight="900" text-anchor="middle">3</text>',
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
		preview: '<g stroke="#1d2742" stroke-opacity="0.2"><rect x="40" y="5" width="20" height="20" fill="#f28b82"/><rect x="60" y="5" width="20" height="20" fill="#f28b82"/><rect x="80" y="5" width="20" height="20" fill="#aecbfa"/><rect x="100" y="5" width="20" height="20" fill="#aecbfa"/><rect x="40" y="25" width="20" height="20" fill="#f28b82"/><rect x="60" y="25" width="20" height="20" fill="#ccff90"/><rect x="80" y="25" width="20" height="20" fill="#ccff90"/><rect x="100" y="25" width="20" height="20" fill="#aecbfa"/><rect x="40" y="45" width="20" height="20" fill="#fdcfe8"/><rect x="60" y="45" width="20" height="20" fill="#ccff90"/><rect x="80" y="45" width="20" height="20" fill="#ccff90"/><rect x="100" y="45" width="20" height="20" fill="#aecbfa"/><rect x="40" y="65" width="20" height="20" fill="#fdcfe8"/><rect x="60" y="65" width="20" height="20" fill="#fdcfe8"/><rect x="80" y="65" width="20" height="20" fill="#fdcfe8"/><rect x="100" y="65" width="20" height="20" fill="#aecbfa"/></g><rect class="frame" x="40" y="5" width="80" height="80" stroke-width="2.5"/><path d="M63 21V11l4 4 3-6 3 6 4-4v10z M103 61V51l4 4 3-6 3 6 4-4v10z" fill="#1d2742"/><path d="M86 31L94 39M94 31L86 39M46 71L54 79M54 71L46 79" stroke="#1d2742" stroke-opacity="0.5" stroke-width="2" stroke-linecap="round"/>',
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
		preview: '<g class="cell"><rect x="62" y="18" width="14" height="14"/><rect x="90" y="18" width="14" height="14"/><rect x="118" y="18" width="14" height="14"/><rect x="62" y="60" width="14" height="14"/><rect x="118" y="60" width="14" height="14"/><rect x="62" y="74" width="14" height="14"/><rect x="76" y="74" width="14" height="14"/><rect x="104" y="74" width="14" height="14"/><rect x="118" y="74" width="14" height="14"/></g><g class="on"><rect x="76" y="18" width="14" height="14"/><rect x="104" y="18" width="14" height="14"/><rect x="62" y="32" width="14" height="14"/><rect x="76" y="32" width="14" height="14"/><rect x="90" y="32" width="14" height="14"/><rect x="104" y="32" width="14" height="14"/><rect x="118" y="32" width="14" height="14"/><rect x="62" y="46" width="14" height="14"/><rect x="76" y="46" width="14" height="14"/><rect x="90" y="46" width="14" height="14"/><rect x="104" y="46" width="14" height="14"/><rect x="118" y="46" width="14" height="14"/><rect x="76" y="60" width="14" height="14"/><rect x="90" y="60" width="14" height="14"/><rect x="104" y="60" width="14" height="14"/><rect x="90" y="74" width="14" height="14"/></g><g class="ink" font-size="10" font-weight="800" text-anchor="middle"><text x="69" y="13">2</text><text x="83" y="13">4</text><text x="97" y="13">4</text><text x="111" y="13">4</text><text x="125" y="13">2</text></g><g class="ink" font-size="10" font-weight="800" text-anchor="end"><text x="56" y="29">1 1</text><text x="56" y="43">5</text><text x="56" y="57">5</text><text x="56" y="71">3</text><text x="56" y="85">1</text></g>',
		icon: '<g fill="#fff"><rect x="5" y="7" width="8" height="8" rx="1.5"/><rect x="16" y="7" width="8" height="8" rx="1.5" fill-opacity=".35"/><rect x="27" y="7" width="8" height="8" rx="1.5"/><rect x="5" y="18" width="8" height="8" rx="1.5"/><rect x="16" y="18" width="8" height="8" rx="1.5"/><rect x="27" y="18" width="8" height="8" rx="1.5"/><rect x="16" y="29" width="8" height="8" rx="1.5"/></g>',
		name: { de: "Geheimbild", en: "Secret Picture" },
		description: {
			de: "Male nach den Zahlen am Rand aus und entdecke ein verstecktes Bild.",
			en: "Fill in cells by the numbers at the edge and discover a hidden picture.",
		},
	},
];
