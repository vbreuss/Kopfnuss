const http = require("http");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..", "site");
const port = Number(process.argv[2]);
const TYPES = {
	".html": "text/html; charset=utf-8",
	".js": "text/javascript; charset=utf-8",
	".css": "text/css; charset=utf-8",
	".svg": "image/svg+xml",
	".png": "image/png",
	".txt": "text/plain; charset=utf-8",
	".webmanifest": "application/manifest+json",
};

http.createServer((request, response) => {
	let file = path.join(root, decodeURIComponent(new URL(request.url, "http://localhost").pathname));
	if (!file.startsWith(root)) {
		response.writeHead(403).end();
		return;
	}
	if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
		file = path.join(file, "index.html");
	}
	fs.readFile(file, (error, data) => {
		if (error) {
			response.writeHead(404).end();
			return;
		}
		response.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
		response.end(data);
	});
}).listen(port, "127.0.0.1");
