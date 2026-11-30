const { test, expect } = require("@playwright/test");
const jsQR = require("jsqr");
const { evaluate } = require("./site");

const { qrCode, qrSvg } = evaluate("js/qr.js", "({ qrCode, qrSvg })", { TextEncoder });

const LINK = "https://kopfnuss.example/games/secret-picture/#";
const CAPACITY = [14, 26, 42, 62, 84, 106, 122, 152, 180, 213];

function decode(modules) {
	const scale = 4;
	const width = (modules.length + 8) * scale;
	const pixels = new Uint8ClampedArray(width * width * 4).fill(255);
	modules.forEach((row, y) => row.forEach((dark, x) => {
		if (!dark) {
			return;
		}
		for (let dy = 0; dy < scale; dy++) {
			for (let dx = 0; dx < scale; dx++) {
				const offset = (((y + 4) * scale + dy) * width + (x + 4) * scale + dx) * 4;
				pixels.fill(0, offset, offset + 3);
			}
		}
	}));
	const result = jsQR(pixels, width, width, { inversionAttempts: "dontInvert" });
	return result && result.data;
}

function text(length) {
	return (LINK + "mk7q2xm-3fz8".repeat(20)).slice(0, length);
}

test("qr: short, medium and long links decode back to the text", ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	for (const value of ["a", "https://k.de", LINK + "mk7q2xm-3fz8", text(40), text(70), text(120), "Größe ä", LINK + "ü€😀"]) {
		expect(decode(qrCode(value)), value).toBe(value);
	}
});

test("qr: the version changes exactly at the capacity of level M", ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	CAPACITY.forEach((capacity, index) => {
		const version = index + 1;
		const fits = text(capacity);
		expect(qrCode(fits).length, `${capacity} bytes`).toBe(version * 4 + 17);
		expect(decode(qrCode(fits)), `${capacity} bytes`).toBe(fits);
		if (version < 10) {
			const over = text(capacity + 1);
			expect(qrCode(over).length, `${capacity + 1} bytes`).toBe(version * 4 + 21);
			expect(decode(qrCode(over)), `${capacity + 1} bytes`).toBe(over);
		}
	});
	expect(() => qrCode(text(214))).toThrow();
});

test("qr: the SVG is black on white with a quiet zone", ({ isMobile }) => {
	test.skip(isMobile, "runs without a browser");
	const svg = qrSvg("abc");
	expect(svg).toContain("viewBox=\"0 0 29 29\"");
	expect(svg).toContain("fill=\"#fff\"");
	expect(svg).toContain("fill=\"#000\"");
});
