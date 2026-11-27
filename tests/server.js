// Liten statisk server för tester och lokal körning.
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROT = path.join(__dirname, '..');
const PORT = process.env.PORT || 4173;
const TYPER = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2'
};

http.createServer((req, res) => {
  let fil = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (fil.endsWith('/')) fil += 'index.html';
  const full = path.join(ROT, path.normalize(fil));
  if (!full.startsWith(ROT)) { res.writeHead(403); return res.end(); }
  fs.readFile(full, (fel, data) => {
    if (fel) { res.writeHead(404); return res.end('Saknas'); }
    res.writeHead(200, { 'Content-Type': TYPER[path.extname(full)] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(PORT, () => console.log('http://localhost:' + PORT));
