'use strict';
// Self-update layer: checks a small update feed, downloads a small code package,
// checks its hash, unpacks it and marks it as the active version.
// The desktop shell restarts the app, and the stable loader in electron/main.js
// starts the newest active version.
const fs = require('node:fs');
const fsp = fs.promises;
const path = require('node:path');
const zlib = require('node:zlib');
const crypto = require('node:crypto');

const DEFAULT_FEED_URL = 'https://file-explorer-updates-mhvz0c-preview.freebuff.site/latest.json';
const MAX_MANIFEST_BYTES = 256 * 1024;
const MAX_PACKAGE_BYTES = 20 * 1024 * 1024;
const MAX_EXTRACTED_BYTES = 64 * 1024 * 1024;
const ALLOWED_TOP = new Set(['electron', 'src', 'public', 'package.json']);
const REQUIRED_FILES = ['electron/app.js', 'src/server.js', 'src/settings.js', 'public/index.html', 'package.json'];
const VERSION_RE = /^\d+\.\d+\.\d+$/;

let config = null; // { updatesDir, relaunch }
let lastCheck = null; // { manifest, downloadUrl, available }

// Called by electron/app.js after Electron is ready.
function configure(options) {
  if (options && typeof options.updatesDir === 'string' && typeof options.relaunch === 'function') {
    config = { updatesDir: options.updatesDir, relaunch: options.relaunch };
  } else {
    config = null;
  }
}

function feedUrl() {
  return process.env.FILE_EXPLORER_UPDATE_URL || DEFAULT_FEED_URL;
}

function currentVersion() {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
    return typeof pkg.version === 'string' ? pkg.version : '0.0.0';
  } catch {
    return '0.0.0';
  }
}

function compareVersions(a, b) {
  const pa = String(a).split('-')[0].split('.').map((n) => Number(n) || 0);
  const pb = String(b).split('-')[0].split('.').map((n) => Number(n) || 0);
  for (let i = 0; i < 3; i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d !== 0) return d > 0 ? 1 : -1;
  }
  return 0;
}

function isAllowedUrl(url) {
  if (url.protocol === 'https:') return true;
  return url.protocol === 'http:' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1');
}

async function fetchLimited(url, maxBytes, timeoutMs) {
  let res;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), cache: 'no-store' });
  } catch {
    throw new Error('Cannot reach the update server. Check your internet connection and try again.');
  }
  if (!res.ok) throw new Error('The update server answered with error ' + res.status + '.');
  const length = Number(res.headers.get('content-length') || 0);
  if (length > maxBytes) throw new Error('The update file is too large.');
  let buf;
  try {
    buf = Buffer.from(await res.arrayBuffer());
  } catch {
    throw new Error('The download stopped before it finished. Try again.');
  }
  if (buf.length > maxBytes) throw new Error('The update file is too large.');
  return buf;
}

function parseManifest(raw, baseUrl) {
  let manifest;
  try {
    manifest = JSON.parse(raw.toString('utf8'));
  } catch {
    throw new Error('The update server sent a bad answer.');
  }
  if (!manifest || typeof manifest.version !== 'string' || !VERSION_RE.test(manifest.version)) {
    throw new Error('The update server sent a bad answer.');
  }
  if (typeof manifest.sha256 !== 'string' || !/^[0-9a-f]{64}$/i.test(manifest.sha256)) {
    throw new Error('The update server sent a bad answer.');
  }
  const file = manifest.url || manifest.file;
  if (typeof file !== 'string' || !file) throw new Error('The update server sent a bad answer.');
  let downloadUrl;
  try {
    downloadUrl = new URL(file, baseUrl);
  } catch {
    throw new Error('The update server sent a bad answer.');
  }
  if (!isAllowedUrl(downloadUrl)) throw new Error('The update server sent a bad answer.');
  return {
    manifest,
    downloadUrl: downloadUrl.toString(),
    notes: typeof manifest.notes === 'string' ? manifest.notes : '',
  };
}

async function checkUpdate() {
  if (!config) throw new Error('Updates work only in the desktop app.');
  const url = feedUrl();
  const raw = await fetchLimited(url, MAX_MANIFEST_BYTES, 15000);
  const { manifest, downloadUrl, notes } = parseManifest(raw, url);
  const current = currentVersion();
  const available = compareVersions(manifest.version, current) > 0;
  lastCheck = { manifest, downloadUrl, available };
  return {
    currentVersion: current,
    latestVersion: manifest.version,
    available,
    notes,
  };
}

// Read the active update folder from updates/current.json, if it is valid and not rejected.
function selectActiveUpdate(updatesDir) {
  try {
    const cur = JSON.parse(fs.readFileSync(path.join(updatesDir, 'current.json'), 'utf8'));
    const dir = cur && typeof cur.dir === 'string' ? cur.dir : '';
    if (!dir || dir.includes('/') || dir.includes('\\') || dir.includes('..') || path.isAbsolute(dir)) return null;
    const root = path.join(updatesDir, dir);
    if (!fs.existsSync(path.join(root, 'electron', 'app.js'))) return null;
    if (fs.existsSync(path.join(root, '.bad'))) return null;
    return root;
  } catch {
    return null;
  }
}

function findEndOfCentralDir(buf) {
  const min = Math.max(0, buf.length - 22 - 0xffff);
  for (let i = buf.length - 22; i >= min; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      const count = buf.readUInt16LE(i + 10);
      const cdSize = buf.readUInt32LE(i + 12);
      const cdOffset = buf.readUInt32LE(i + 16);
      if (count === 0xffff || cdOffset === 0xffffffff || cdSize === 0xffffffff) {
        throw new Error('The update package is not supported.');
      }
      return { count, cdOffset };
    }
  }
  throw new Error('The update package is not a valid zip file.');
}

// Small zip reader for update packages: stored and deflate entries, safe paths only.
async function extractZip(buffer, destDir) {
  const { count, cdOffset } = findEndOfCentralDir(buffer);
  const root = path.resolve(destDir);
  await fsp.mkdir(root, { recursive: true });
  let pos = cdOffset;
  let files = 0;
  let total = 0;
  for (let n = 0; n < count; n++) {
    if (pos + 46 > buffer.length || buffer.readUInt32LE(pos) !== 0x02014b50) {
      throw new Error('The update package is damaged.');
    }
    const flags = buffer.readUInt16LE(pos + 8);
    const method = buffer.readUInt16LE(pos + 10);
    const compSize = buffer.readUInt32LE(pos + 20);
    const uncompSize = buffer.readUInt32LE(pos + 24);
    const nameLen = buffer.readUInt16LE(pos + 28);
    const extraLen = buffer.readUInt16LE(pos + 30);
    const commentLen = buffer.readUInt16LE(pos + 32);
    const localOffset = buffer.readUInt32LE(pos + 42);
    if (pos + 46 + nameLen > buffer.length) throw new Error('The update package is damaged.');
    const rawName = buffer.subarray(pos + 46, pos + 46 + nameLen).toString('utf8');
    pos += 46 + nameLen + extraLen + commentLen;
    if (flags & 0x1) throw new Error('The update package is encrypted.');
    const name = rawName.replace(/\\/g, '/');
    const isDir = name.endsWith('/');
    const clean = isDir ? name.slice(0, -1) : name;
    if (!clean || clean.startsWith('/') || /^[A-Za-z]:/.test(clean)) {
      throw new Error('The update package has an unsafe path.');
    }
    const parts = clean.split('/');
    if (parts.some((p) => !p || p === '.' || p === '..')) {
      throw new Error('The update package has an unsafe path.');
    }
    if (!ALLOWED_TOP.has(parts[0])) throw new Error('The update package has an unsafe path.');
    if (parts.length === 1 && parts[0] !== 'package.json') {
      throw new Error('The update package has an unsafe path.');
    }
    const outPath = path.resolve(root, clean);
    const rel = path.relative(root, outPath);
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
      throw new Error('The update package has an unsafe path.');
    }
    if (isDir) {
      await fsp.mkdir(outPath, { recursive: true });
      continue;
    }
    if (localOffset + 30 > buffer.length || buffer.readUInt32LE(localOffset) !== 0x04034b50) {
      throw new Error('The update package is damaged.');
    }
    const lNameLen = buffer.readUInt16LE(localOffset + 26);
    const lExtraLen = buffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + lNameLen + lExtraLen;
    const dataEnd = dataStart + compSize;
    if (dataEnd > buffer.length) throw new Error('The update package is damaged.');
    const compressed = buffer.subarray(dataStart, dataEnd);
    let data;
    if (method === 0) {
      data = compressed;
    } else if (method === 8) {
      try {
        data = zlib.inflateRawSync(compressed, { maxOutputLength: MAX_EXTRACTED_BYTES });
      } catch {
        throw new Error('The update package is damaged or too large.');
      }
    } else {
      throw new Error('The update package uses an unsupported format.');
    }
    if (uncompSize && data.length !== uncompSize) throw new Error('The update package is damaged.');
    total += data.length;
    if (total > MAX_EXTRACTED_BYTES) throw new Error('The update package is too large.');
    await fsp.mkdir(path.dirname(outPath), { recursive: true });
    await fsp.writeFile(outPath, data);
    files++;
  }
  if (files === 0) throw new Error('The update package is empty.');
}

function writeJsonAtomic(file, data) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  try {
    fs.renameSync(tmp, file);
  } catch {
    fs.rmSync(file, { force: true });
    fs.renameSync(tmp, file);
  }
}

async function installUpdate() {
  if (!config) throw new Error('Updates work only in the desktop app.');
  const info = await checkUpdate();
  if (!info.available) throw new Error('File Explorer is already up to date.');
  const { manifest, downloadUrl } = lastCheck;
  const version = manifest.version;
  const updatesDir = config.updatesDir;
  await fsp.mkdir(updatesDir, { recursive: true });
  const stamp = process.pid + '-' + Date.now();
  const incoming = path.join(updatesDir, '.incoming-' + stamp);
  const target = path.join(updatesDir, 'v' + version);
  const zip = await fetchLimited(downloadUrl, MAX_PACKAGE_BYTES, 60000);
  const hash = crypto.createHash('sha256').update(zip).digest('hex');
  if (hash !== manifest.sha256.toLowerCase()) {
    throw new Error('The update file is damaged or not genuine. Try again.');
  }
  try {
    await extractZip(zip, incoming);
    for (const rel of REQUIRED_FILES) {
      if (!fs.existsSync(path.join(incoming, rel))) throw new Error('The update package is not complete.');
    }
    await fsp.rm(target, { recursive: true, force: true });
    await fsp.rename(incoming, target);
    writeJsonAtomic(path.join(updatesDir, 'current.json'), {
      dir: 'v' + version,
      version,
      installedAt: new Date().toISOString(),
    });
  } catch (err) {
    await fsp.rm(incoming, { recursive: true, force: true }).catch(() => {});
    throw err;
  }
  const relaunch = config.relaunch;
  setTimeout(() => {
    try {
      relaunch();
    } catch {
      // The next manual start will use the new version.
    }
  }, 700);
  return { ok: true, version, restarting: true };
}

function status() {
  return {
    supported: !!(config && config.relaunch),
    version: currentVersion(),
  };
}

module.exports = {
  DEFAULT_FEED_URL,
  configure,
  status,
  currentVersion,
  compareVersions,
  checkUpdate,
  installUpdate,
  selectActiveUpdate,
  extractZip,
};
