#!/usr/bin/env node
// Zero-dependency static server with HTTP Range support. Range matters: without it
// (e.g. `python3 -m http.server`) Chrome can't seek the <audio>, so scrubbing jumps
// the music back to 0.
//
// Usage: node serve.mjs <dir> [port]   (default port 8080, next free one if taken)

import {createServer} from 'node:http';
import {createReadStream, statSync, existsSync} from 'node:fs';
import {resolve, join, extname, normalize, sep, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

// player.js and motion.js are never edited per video, so they aren't copied into the
// video folder: when the folder has no copy, they're served straight from templates/.
const templates = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'templates');
const shared = new Set(['/player.js', '/motion.js']);

const root = resolve(process.argv[2] || '.');
let port = Number(process.argv[3] || 8080);
const types = {
	'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
	'.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
	'.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif',
	'.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.ogg': 'audio/ogg', '.flac': 'audio/flac',
	'.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime',
	'.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf',
};

const server = createServer((req, res) => {
	let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
	if (path.endsWith('/')) path += 'index.html';
	let file = normalize(join(root, path));
	if (file !== root && !file.startsWith(root + sep)) return res.writeHead(403).end();
	if (shared.has(path) && !existsSync(file)) file = join(templates, path);
	if (!existsSync(file) || !statSync(file).isFile()) return res.writeHead(404).end('not found: ' + path);
	const size = statSync(file).size;
	const headers = {'Content-Type': types[extname(file).toLowerCase()] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store'};
	const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
	if (m) {
		const start = m[1] ? Number(m[1]) : size - Number(m[2]);
		const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
		if (start >= size || start > end) return res.writeHead(416, {'Content-Range': `bytes */${size}`}).end();
		res.writeHead(206, {...headers, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1});
		return req.method === 'HEAD' ? res.end() : createReadStream(file, {start, end}).pipe(res);
	}
	res.writeHead(200, {...headers, 'Content-Length': size});
	return req.method === 'HEAD' ? res.end() : createReadStream(file).pipe(res);
});

server.on('error', (e) => {
	if (e.code === 'EADDRINUSE') {
		port += 1;
		server.listen(port, '127.0.0.1');
	} else throw e;
});
server.on('listening', () => console.log(`Serving ${root} at http://localhost:${port}/`));
server.listen(port, '127.0.0.1');
