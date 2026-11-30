const SHARE_LEVELS = { easy: "e", medium: "m", hard: "h", expert: "x" };
const SHARE_DIGITS = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
const SHARE_ALPHABET = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-.äöüÄÖÜß_";
const SHARE_SEEDS = 62 ** 4;

/** Returns a function like Math.random that gives the same numbers for the same seed (mulberry32). */
function seededRandom(seed) {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = Math.imul(state ^ (state >>> 15), state | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function toDigits(value, length = 0) {
	let text = "";
	for (let rest = BigInt(value); rest > 0n; rest /= 62n) {
		text = SHARE_DIGITS[Number(rest % 62n)] + text;
	}
	return text.padStart(length, "0");
}

function fromDigits(text) {
	return [...text].reduce((sum, digit) => sum * 62n + BigInt(SHARE_DIGITS.indexOf(digit)), 0n);
}

/** Hides a text like a picture id or a word, so the link doesn't give the solution away. */
function scrambleShare(text, seed) {
	const random = seededRandom(seed + 7919);
	const size = SHARE_ALPHABET.length;
	let value = 0n;
	let place = 1n;
	for (const char of text) {
		const index = SHARE_ALPHABET.indexOf(char);
		if (index < 0) {
			throw new Error("Cannot share " + text);
		}
		value += BigInt((index + Math.floor(random() * size)) % size + 1) * place;
		place *= BigInt(size + 1);
	}
	return toDigits(value);
}

function unscrambleShare(code, seed) {
	const random = seededRandom(seed + 7919);
	const size = SHARE_ALPHABET.length;
	let value = fromDigits(code);
	let text = "";
	while (value > 0n) {
		const digit = Number(value % BigInt(size + 1));
		if (digit === 0) {
			return null;
		}
		text += SHARE_ALPHABET[((digit - 1 - Math.floor(random() * size)) % size + size) % size];
		value /= BigInt(size + 1);
	}
	return text;
}

function shareCheck(seconds, seed) {
	return (seconds * 7919 + seed) % 997;
}

/** Builds the part of a share link after "#" from letters and digits only: level, the game's settings, the seed, then the key and time, scrambled. */
function encodeShare({ level, settings, seed, key = null, time = null }) {
	const code = SHARE_LEVELS[level] + settings + toDigits(seed, 4);
	if (key === null && time === null) {
		return code;
	}
	return code + scrambleShare((key ?? "") + "_" + (time === null ? "" : time + "_" + shareCheck(time, seed)), seed);
}

/** Reads a share code, or returns null when it isn't one. A time that was changed by hand is dropped. */
function decodeShare(code, settingsLength) {
	const match = new RegExp("^([emhx])([0-9a-z]{" + settingsLength + "})([0-9a-zA-Z]{4})([0-9a-zA-Z]*)$").exec(code);
	if (!match) {
		return null;
	}
	const seed = Number(fromDigits(match[3]));
	const level = Object.keys(SHARE_LEVELS).find((name) => SHARE_LEVELS[name] === match[1]);
	const extra = match[4] ? /^([^_]*)_(?:(\d+)_(\d+))?$/.exec(unscrambleShare(match[4], seed) || "") : null;
	const key = extra && extra[1] ? extra[1] : null;
	const time = extra && extra[2] && shareCheck(Number(extra[2]), seed) === Number(extra[3]) ? Number(extra[2]) : null;
	return { level, settings: match[2], seed, key, time };
}
