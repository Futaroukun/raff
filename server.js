#!/usr/bin/env node
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = parseInt(process.env.PORT, 10) || 3000;
const ROOT = __dirname;

const MIME_TYPES = {
  '.html': 'text/html; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.js': 'application/javascript; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};

function getLocalIPs() {
  let nets;
  try { nets = os.networkInterfaces(); } catch { return []; }
  const results = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        results.push(net.address);
      }
    }
  }
  return results;
}

const server = http.createServer((req, res) => {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    res.end();
    return;
  }
  let cleanUrl;
  try { cleanUrl = decodeURIComponent(req.url.split('?')[0]); }
  catch { res.writeHead(400); res.end('Bad Request'); return; }
  if (cleanUrl === '/') cleanUrl = '/index.html';
  const filePath = path.resolve(ROOT, '.' + cleanUrl);
  const relative = path.relative(ROOT, filePath);
  if (relative.startsWith('..') || path.isAbsolute(relative) ||
      relative.split(path.sep).some(part => part.startsWith('.')) ||
      !['.html', '.css', '.js', '.svg', '.png', '.jpg', '.jpeg', '.webp', '.ico'].includes(path.extname(filePath)) ||
      path.basename(filePath) === 'server.js') {
    res.writeHead(404); res.end('404 Not Found'); return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=UTF-8' });
      res.end('404 Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stats.size,
      'Cache-Control': 'no-cache'
    });

    if (req.method === 'HEAD') { res.end(); return; }
    const stream = fs.createReadStream(filePath);
    stream.on('error', () => res.destroy());
    res.on('close', () => stream.destroy());
    stream.pipe(res);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n✦ Raff Landing Page aktif di port ${PORT}:`);
  console.log(`  › Local:   http://localhost:${PORT}`);
  const ips = getLocalIPs();
  ips.forEach(ip => {
    console.log(`  › Jaringan: http://${ip}:${PORT}`);
  });
  console.log(`\nTekan Ctrl+C untuk menghentikan server.\n`);
});
