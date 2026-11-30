const SHARE_LEVELS = { easy: "e", medium: "m", hard: "h", expert: "x" };
const SHARE_ALPHABET = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-.äöüÄÖÜß";
const SHARE_SEEDS = 36 ** 5;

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

/** Hides a text like a picture id or a word, so the link doesn't give the solution away. */
function scrambleShare(text, seed, stream) {
	const random = seededRandom(seed + stream * 7919);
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
	return value.toString(36);
}

function unscrambleShare(code, seed, stream) {
	const random = seededRandom(seed + stream * 7919);
	const size = SHARE_ALPHABET.length;
	let value = [...code].reduce((sum, digit) => sum * 36n + BigInt(parseInt(digit, 36)), 0n);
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

/** Builds the part of a share link after "#": level, the game's settings, the seed, and optionally a scrambled key and time. */
function encodeShare({ level, settings, seed, key = null, time = null }) {
	let code = SHARE_LEVELS[level] + settings + seed.toString(36).padStart(5, "0");
	if (key !== null) {
		code += "-" + scrambleShare(key, seed, 1);
	}
	if (time !== null) {
		code += "_" + scrambleShare(time + "." + shareCheck(time, seed), seed, 2);
	}
	return code;
}

/** Reads a share code, or returns null when it isn't one. A time that was changed by hand is dropped. */
function decodeShare(code, settingsLength) {
	const match = new RegExp("^([emhx])([0-9a-z]{" + settingsLength + "})([0-9a-z]{5})(?:-([0-9a-z]+))?(?:_([0-9a-z]+))?$").exec(code);
	if (!match) {
		return null;
	}
	const seed = parseInt(match[3], 36);
	const level = Object.keys(SHARE_LEVELS).find((name) => SHARE_LEVELS[name] === match[1]);
	const key = match[4] ? unscrambleShare(match[4], seed, 1) : null;
	const time = match[5] ? /^(\d+)\.(\d+)$/.exec(unscrambleShare(match[5], seed, 2) || "") : null;
	const seconds = time && shareCheck(Number(time[1]), seed) === Number(time[2]) ? Number(time[1]) : null;
	return { level, settings: match[2], seed, key, time: seconds };
}
