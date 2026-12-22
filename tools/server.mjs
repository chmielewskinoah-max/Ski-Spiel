// Kleiner Webserver zum Ausprobieren am PC: npm start → http://localhost:8000
import http from 'node:http'; import fs from 'node:fs/promises'; import path from 'node:path';
const wurzel = path.resolve(process.argv[3] || new URL('..', import.meta.url).pathname), port = +process.argv[2] || 8000;
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.bin': 'application/octet-stream' };
http.createServer(async (q, r) => {
  let p = path.normalize(path.join(wurzel, decodeURIComponent(q.url.split('?')[0]))); if (p.endsWith('/')) p += 'index.html';
  try { if (!p.startsWith(wurzel)) throw 0; const b = await fs.readFile(p); r.writeHead(200, { 'content-type': T[path.extname(p)] || 'text/plain', 'cache-control': 'max-age=600' }); r.end(b); } catch { r.writeHead(404); r.end('nicht gefunden'); }
}).listen(port, '127.0.0.1', () => console.log('http://localhost:' + port));
