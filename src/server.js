'use strict';
const http = require('node:http');
const fs = require('node:fs');
const fsp = fs.promises;
const path = require('node:path');
const os = require('node:os');
const bridge = require('./bridge');
const settings = require('./settings');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const MAX_BODY_BYTES = 2 * 1024 * 1024;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
};

function sendJson(res, status, body) {
  const text = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(text),
    'Cache-Control': 'no-store',
  });
  res.end(text);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('Request is too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {});
      } catch {
        reject(new Error('Bad JSON body'));
      }
    });
    req.on('error', reject);
  });
}

async function serveStatic(res, urlPath) {
  const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const file = path.resolve(PUBLIC_DIR, rel);
  const check = path.relative(PUBLIC_DIR, file);
  if (check.startsWith('..') || path.isAbsolute(check)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  let data;
  try {
    data = await fsp.readFile(file);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }
  const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
  if (rel === 'index.html') {
    // Put saved preferences in the page, so the first paint already has the right theme.
    try {
      const boot = await settings.load();
      const json = JSON.stringify(boot)
        .replace(/</g, '\\u003c')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029');
      data = Buffer.from(data.toString('utf8').replace('/*__EXPLORER_PREFS__*/null', () => json), 'utf8');
    } catch {
      // Keep the plain page. The UI then uses its localStorage values.
    }
  }
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(data);
}

function createServer() {
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      if (req.method === 'GET' && url.pathname === '/api/health') {
        sendJson(res, 200, { ok: true, root: bridge.root, maxContextChars: bridge.maxContextChars });
        return;
      }
      if (req.method === 'POST' && url.pathname === '/api/action') {
        let body;
        try {
          body = await readJsonBody(req);
        } catch (err) {
          sendJson(res, 400, { ok: false, error: err.message });
          return;
        }
        try {
          const data = await bridge.execute(body.action, body.payload);
          sendJson(res, 200, { ok: true, data });
        } catch (err) {
          sendJson(res, 200, { ok: false, error: err.message || 'Action failed', code: err.code || null });
        }
        return;
      }
      if (req.method === 'GET' || req.method === 'HEAD') {
        await serveStatic(res, url.pathname);
        return;
      }
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method not allowed');
    } catch (err) {
      sendJson(res, 500, { ok: false, error: 'Server error: ' + (err && err.message ? err.message : 'unknown') });
    }
  });
}

function startServer({ port = PORT, host = HOST } = {}) {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(port, host, () => {
      const addr = server.address();
      const actualPort = addr && typeof addr === 'object' ? addr.port : port;
      console.log('File Explorer running at http://' + (host === '0.0.0.0' ? 'localhost' : host) + ':' + actualPort);
      console.log('Root folder: ' + bridge.root);
      console.log('Local AI: Ollama at ' + require('./ai').OLLAMA_URL);
      if (host === '0.0.0.0') {
        const addrs = [];
        for (const list of Object.values(os.networkInterfaces())) {
          for (const a of list || []) {
            if (a.family === 'IPv4' && !a.internal) addrs.push(a.address);
          }
        }
        if (addrs.length) console.log('Listening on all interfaces: ' + addrs.map((a) => 'http://' + a + ':' + actualPort).join(', '));
      }
      resolve({ server, port: actualPort, host });
    });
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('File Explorer failed to start: ' + (err && err.message ? err.message : err));
    process.exit(1);
  });
}

module.exports = { createServer, startServer };
