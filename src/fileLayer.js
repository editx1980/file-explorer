'use strict';
// File layer: all file system work lives here. The UI never touches the disk directly.
const fs = require('node:fs');
const fsp = fs.promises;
const path = require('node:path');
const os = require('node:os');
const { spawn, execFile } = require('node:child_process');
const { promisify } = require('node:util');
const zlib = require('node:zlib');
const execFileAsync = promisify(execFile);

const HOME = os.homedir();
const ROOT = path.resolve(process.env.EXPLORER_ROOT || HOME);
// When EXPLORER_ROOT is set, stay inside that folder. Otherwise navigation is free (desktop mode).
const RESTRICT_TO_ROOT = !!process.env.EXPLORER_ROOT;
const MAX_SEARCH_RESULTS = 200;
const MAX_SEARCH_DEPTH = 10;
const MAX_SEARCH_DIRS = 3000;
const MAX_CONTEXT_CHARS = Math.max(200, Number(process.env.AI_MAX_CONTEXT_CHARS) || 4000);
const SEARCH_SKIP = new Set(['node_modules', '.git', '$RECYCLE.BIN', 'System Volume Information']);

// Friendly type names, like the Type column in Windows File Explorer.
const TYPE_BY_EXT = {
  txt: 'Text document', md: 'Markdown document', log: 'Log file', json: 'JSON file',
  js: 'JavaScript file', mjs: 'JavaScript file', cjs: 'JavaScript file', ts: 'TypeScript file',
  css: 'Style sheet', html: 'HTML document', htm: 'HTML document', xml: 'XML document',
  csv: 'CSV file', pdf: 'PDF document', zip: 'ZIP archive', rar: 'RAR archive', '7z': '7Z archive',
  tar: 'TAR archive', gz: 'GZ archive', png: 'PNG image', jpg: 'JPEG image', jpeg: 'JPEG image',
  gif: 'GIF image', webp: 'WEBP image', bmp: 'BMP image', svg: 'SVG image', ico: 'Icon',
  mp3: 'MP3 audio', wav: 'WAV audio', flac: 'FLAC audio', ogg: 'OGG audio', m4a: 'M4A audio',
  mp4: 'MP4 video', mkv: 'MKV video', mov: 'MOV video', avi: 'AVI video', webm: 'WEBM video',
  exe: 'Application', dll: 'Application extension', bat: 'Windows batch file', cmd: 'Windows command script',
  ps1: 'PowerShell script', lnk: 'Shortcut', doc: 'Word document', docx: 'Word document',
  xls: 'Excel sheet', xlsx: 'Excel sheet', ppt: 'PowerPoint presentation', pptx: 'PowerPoint presentation',
  ini: 'Configuration file', cfg: 'Configuration file',
};
const IMAGE_PREVIEW_MIME = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
  webp: 'image/webp', bmp: 'image/bmp', ico: 'image/x-icon', svg: 'image/svg+xml',
};
const BINARY_PREVIEW_SKIP = new Set([
  'exe', 'dll', 'msi', 'sys', 'com', 'bin', 'iso', 'img', 'zip', 'rar', '7z', 'tar', 'gz',
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'mp3', 'mp4', 'wav', 'flac', 'ogg',
  'm4a', 'avi', 'mov', 'mkv', 'webm', 'ttf', 'otf', 'woff', 'woff2', 'db', 'sqlite', 'class', 'jar',
]);
const TEXT_PREVIEW_MAX = 64 * 1024;
const IMAGE_PREVIEW_MAX = 6 * 1024 * 1024;
const ZIP_MAX_INPUT_BYTES = 200 * 1024 * 1024; // Below ZIP_MAX_READ_BYTES, so the app can extract its own ZIP files.
const ZIP_MAX_ENTRIES = 20000;
const ZIP_MAX_READ_BYTES = 256 * 1024 * 1024;
const ZIP_MAX_OUTPUT_BYTES = 1024 * 1024 * 1024;

function extOf(name) {
  const s = String(name);
  const i = s.lastIndexOf('.');
  if (i <= 0) return '';
  return s.slice(i + 1).toLowerCase();
}

function typeLabel(isDir, name, isDrive) {
  if (isDrive) return process.platform === 'win32' ? 'Local disk' : 'Drive';
  if (isDir) return 'File folder';
  const ext = extOf(name);
  if (!ext) return 'File';
  return TYPE_BY_EXT[ext] || (ext.toUpperCase() + ' file');
}

// Windows keeps the hidden flag outside the name. "attrib" reports it for one folder at a time.
async function hiddenFilesWin(dir) {
  if (process.platform !== 'win32') return new Set();
  try {
    const { stdout } = await execFileAsync('attrib', [path.join(dir, '*')], { windowsHide: true, timeout: 5000, maxBuffer: 8 * 1024 * 1024 });
    const set = new Set();
    for (const line of stdout.split(/\r?\n/)) {
      if (line.length <= 21) continue;
      if (!line.slice(0, 21).includes('H')) continue;
      const full = line.slice(21).trim();
      if (full) set.add(full.toLowerCase());
    }
    return set;
  } catch {
    return null;
  }
}

async function attribOf(full) {
  if (process.platform !== 'win32') return null;
  try {
    const { stdout } = await execFileAsync('attrib', [full], { windowsHide: true, timeout: 5000 });
    const line = stdout.split(/\r?\n/).find((l) => l.length > 21);
    return line ? line.slice(0, 21) : null;
  } catch {
    return null;
  }
}

function expandTilde(input) {
  const s = input.trim();
  if (s === '~') return HOME;
  if (s.startsWith('~/') || s.startsWith('~\\')) return path.join(HOME, s.slice(2));
  return input;
}

function isFsRoot(p) {
  const full = path.resolve(p);
  return full === path.parse(full).root;
}

function resolveInRoot(input) {
  if (typeof input !== 'string' || input.length === 0) throw new Error('Missing path');
  if (input.includes('\0')) throw new Error('Bad path');
  const full = path.resolve(ROOT, expandTilde(input));
  if (RESTRICT_TO_ROOT) {
    const rel = path.relative(ROOT, full);
    if (rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel)) {
      throw new Error('Path is outside the explorer root');
    }
  }
  return full;
}

function relPath(full) {
  const r = path.relative(ROOT, full);
  if (!r) return '.';
  if (r === '..' || r.startsWith('..' + path.sep) || path.isAbsolute(r)) return full.split(path.sep).join('/');
  return r.split(path.sep).join('/');
}

function rootLabel(root) {
  if (root === '/') return '/';
  return root.replace(/[\\/]+$/, '');
}

function buildCrumbs(dir) {
  const fsRoot = path.parse(dir).root;
  const crumbs = [{ name: rootLabel(fsRoot), path: fsRoot }];
  const r = path.relative(fsRoot, dir);
  const parts = r ? r.split(path.sep).filter(Boolean) : [];
  let cur = fsRoot;
  for (const part of parts) {
    cur = path.join(cur, part);
    crumbs.push({ name: part, path: cur });
  }
  return crumbs;
}

const WINDOWS_RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;

function validateName(name) {
  if (typeof name !== 'string') throw new Error('Missing name');
  const n = name.trim();
  if (!n || n === '.' || n === '..' || /[\\/]/.test(n) || n.includes('\0')) {
    throw new Error('Invalid name: it must not be empty or contain / or \\');
  }
  if (/[<>:"|?*\x00-\x1f]/.test(n)) {
    throw new Error('Invalid name: it must not contain < > : " | ? * or control characters');
  }
  if (process.platform === 'win32') {
    if (/\.$/.test(n)) throw new Error('Invalid name: it must not end with a dot');
    if (WINDOWS_RESERVED.test(n)) throw new Error('Invalid name: "' + n + '" is a reserved name on Windows');
  }
  return n;
}

async function exists(p) {
  try {
    await fsp.lstat(p);
    return true;
  } catch {
    return false;
  }
}

// List files and folders in one folder, with path info for the UI.
async function listDir(input) {
  const dir = resolveInRoot(input);
  let st;
  try {
    st = await fsp.stat(dir);
  } catch (e) {
    throw new Error('Cannot open folder: ' + e.message);
  }
  if (!st.isDirectory()) throw new Error('Not a folder');

  const entries = await fsp.readdir(dir, { withFileTypes: true });
  const hiddenWin = await hiddenFilesWin(dir);
  const items = await Promise.all(entries.map(async (e) => {
    const full = path.join(dir, e.name);
    let isDir = e.isDirectory();
    let size = null;
    let mtime = 0;
    try {
      const s = await fsp.stat(full);
      isDir = s.isDirectory();
      size = isDir ? null : s.size;
      mtime = s.mtimeMs;
    } catch {
      // Unreadable entry: keep what the directory entry tells us.
    }
    let hidden;
    if (process.platform === 'win32') hidden = hiddenWin ? hiddenWin.has(full.toLowerCase()) : e.name.startsWith('.');
    else hidden = e.name.startsWith('.');
    return { name: e.name, path: full, rel: relPath(full), isDir, size, mtime, hidden, ext: isDir ? '' : extOf(e.name), type: typeLabel(isDir, e.name) };
  }));

  return {
    root: ROOT,
    path: dir,
    rel: relPath(dir),
    parent: dir === ROOT || isFsRoot(dir) ? null : path.dirname(dir),
    crumbs: buildCrumbs(dir),
    items,
  };
}

// Open a file with the operating system's default app.
async function openFile(input) {
  const file = resolveInRoot(input);
  let s;
  try {
    s = await fsp.stat(file);
  } catch (e) {
    throw new Error('File not found: ' + e.message);
  }
  if (s.isDirectory()) throw new Error('Not a file');

  let cmd;
  let args;
  const opts = { detached: true, stdio: 'ignore' };
  if (process.platform === 'win32') {
    cmd = 'explorer.exe';
    args = [file];
    opts.windowsHide = true;
  } else if (process.platform === 'darwin') {
    cmd = 'open';
    args = [file];
  } else {
    cmd = 'xdg-open';
    args = [file];
  }
  const child = spawn(cmd, args, opts);
  child.on('error', () => {});
  child.unref();
  return { opened: file, rel: relPath(file) };
}

// Rename one entry in place.
async function renameEntry(input, newName) {
  const src = resolveInRoot(input);
  if (src === ROOT || isFsRoot(src)) throw new Error('Cannot rename a drive root');
  const name = validateName(newName);
  const dest = path.join(path.dirname(src), name);
  // On Windows, a rename that changes only upper/lower case points to the same file.
  const same = process.platform === 'win32' ? dest.toLowerCase() === src.toLowerCase() : dest === src;
  if (same) {
    if (dest !== src) await fsp.rename(src, dest);
    return { path: dest, rel: relPath(dest) };
  }
  if (await exists(dest)) throw new Error('An item named "' + name + '" already exists');
  await fsp.rename(src, dest);
  return { path: dest, rel: relPath(dest) };
}

// Delete one or more files or folders.
async function deleteEntries(inputs) {
  if (!Array.isArray(inputs) || inputs.length === 0) throw new Error('No items to delete');
  const targets = inputs.map((input) => {
    const p = resolveInRoot(input);
    if (p === ROOT || isFsRoot(p)) throw new Error('Cannot delete a drive root');
    return p;
  });
  for (const p of targets) {
    if (!(await exists(p))) throw new Error('Item not found: ' + relPath(p));
  }
  for (const p of targets) {
    await fsp.rm(p, { recursive: true, force: false });
  }
  return { deleted: targets.length };
}

// Create a new folder inside the given folder.
async function makeFolder(input, name) {
  const dir = resolveInRoot(input);
  const st = await fsp.stat(dir);
  if (!st.isDirectory()) throw new Error('Not a folder');
  const n = validateName(name);
  const target = path.join(dir, n);
  if (await exists(target)) throw new Error('An item named "' + n + '" already exists');
  await fsp.mkdir(target);
  return { path: target, rel: relPath(target), name: n, isDir: true };
}

// Move or copy items into a target folder. mode is "move" or "copy".
async function transfer({ sources, targetDir, mode }) {
  if (!Array.isArray(sources) || sources.length === 0) throw new Error('No items to ' + mode);
  if (mode !== 'move' && mode !== 'copy') throw new Error('Unknown transfer mode');
  const destDir = resolveInRoot(targetDir);
  let dst;
  try {
    dst = await fsp.stat(destDir);
  } catch (e) {
    throw new Error('Target folder not found: ' + e.message);
  }
  if (!dst.isDirectory()) throw new Error('Drop target is not a folder');

  const unique = [...new Set(sources)];
  const results = [];
  for (const input of unique) {
    const src = resolveInRoot(input);
    if (src === ROOT || isFsRoot(src)) throw new Error('Cannot move a drive root');
    const name = path.basename(src);
    const dest = path.join(destDir, name);
    if (dest === src) continue;
    if (mode === 'move' && path.dirname(src) === destDir) continue;

    // Refuse to put a folder inside itself or one of its subfolders.
    const relCheck = path.relative(src, destDir);
    if (relCheck === '' || (!relCheck.startsWith('..') && !path.isAbsolute(relCheck))) {
      throw new Error('Cannot ' + mode + ' "' + name + '" into itself');
    }
    if (await exists(dest)) throw new Error('"' + name + '" already exists in the target folder');

    if (mode === 'move') {
      try {
        await fsp.rename(src, dest);
      } catch (e) {
        if (e.code !== 'EXDEV') throw e;
        await fsp.cp(src, dest, { recursive: true, errorOnExist: true, force: false });
        await fsp.rm(src, { recursive: true, force: false });
      }
    } else {
      await fsp.cp(src, dest, { recursive: true, errorOnExist: true, force: false });
    }
    results.push({ path: dest, rel: relPath(dest) });
  }
  return { mode, targetDir: destDir, results };
}

// Fast search by name under the given folder (breadth first, capped).
async function search({ dir, query }) {
  const start = resolveInRoot(dir);
  const q = String(query || '').trim().toLowerCase();
  if (!q) return { items: [], truncated: false };

  const items = [];
  let truncated = false;
  let visitedDirs = 0;
  const hiddenCache = new Map();
  const queue = [{ dir: start, depth: 0 }];
  while (queue.length && !truncated) {
    if (++visitedDirs > MAX_SEARCH_DIRS) {
      truncated = true;
      break;
    }
    const cur = queue.shift();
    let entries;
    try {
      entries = await fsp.readdir(cur.dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of entries) {
      if (items.length >= MAX_SEARCH_RESULTS) {
        truncated = true;
        break;
      }
      const full = path.join(cur.dir, e.name);
      let isDir = e.isDirectory();
      if (e.isSymbolicLink()) {
        try {
          isDir = (await fsp.stat(full)).isDirectory();
        } catch {
          continue;
        }
      }
      if (e.name.toLowerCase().includes(q)) {
        let size = null;
        let mtime = 0;
        try {
          const s = await fsp.stat(full);
          isDir = s.isDirectory();
          size = isDir ? null : s.size;
          mtime = s.mtimeMs;
        } catch {
          // Keep directory-entry info.
        }
        let hidden;
        if (process.platform === 'win32') {
          // Only ask Windows for attributes in folders that have a match.
          if (!hiddenCache.has(cur.dir)) hiddenCache.set(cur.dir, await hiddenFilesWin(cur.dir));
          const hset = hiddenCache.get(cur.dir);
          hidden = hset ? hset.has(full.toLowerCase()) : e.name.startsWith('.');
        } else {
          hidden = e.name.startsWith('.');
        }
        items.push({ name: e.name, path: full, rel: relPath(full), isDir, size, mtime, parent: cur.dir, hidden, ext: isDir ? '' : extOf(e.name), type: typeLabel(isDir, e.name) });
      }
      if (isDir && !e.isSymbolicLink() && cur.depth < MAX_SEARCH_DEPTH && !SEARCH_SKIP.has(e.name)) {
        queue.push({ dir: full, depth: cur.depth + 1 });
      }
    }
  }
  return { items, truncated };
}

// Build the limited text that can be sent to the local AI model.
// Reads only the first MAX_CONTEXT_CHARS characters (and never more than MAX_CONTEXT_CHARS*4 bytes).
async function readContext(input) {
  const full = resolveInRoot(input);
  let s;
  try {
    s = await fsp.stat(full);
  } catch (e) {
    throw new Error('Cannot read item: ' + e.message);
  }
  const name = path.basename(full);
  const base = { path: full, rel: relPath(full), name, kind: s.isDirectory() ? 'folder' : 'file' };

  if (s.isDirectory()) {
    let entries = [];
    try {
      entries = await fsp.readdir(full, { withFileTypes: true });
    } catch (e) {
      throw new Error('Cannot read folder: ' + e.message);
    }
    const shown = entries.slice(0, 200);
    const lines = shown.map((e) => (e.isDirectory() ? '[folder] ' : '[file] ') + e.name);
    let text = 'Folder: ' + relPath(full) + '\nItems (' + entries.length + '):\n' + lines.join('\n');
    if (lines.length < entries.length) text += '\n… ' + (entries.length - lines.length) + ' more items not shown';
    const truncated = text.length > MAX_CONTEXT_CHARS;
    if (truncated) text = text.slice(0, MAX_CONTEXT_CHARS);
    return { ...base, totalBytes: null, totalItems: entries.length, sentText: text, truncated, binary: false };
  }

  let handle;
  try {
    handle = await fsp.open(full, 'r');
    const maxBytes = Math.min(s.size, MAX_CONTEXT_CHARS * 4);
    const buf = Buffer.alloc(maxBytes);
    const { bytesRead } = await handle.read(buf, 0, maxBytes, 0);
    const raw = buf.subarray(0, bytesRead);
    if (raw.includes(0)) {
      return { ...base, totalBytes: s.size, sentText: '', truncated: false, binary: true };
    }
    let text = raw.toString('utf8');
    const truncated = bytesRead < s.size || text.length > MAX_CONTEXT_CHARS;
    if (text.length > MAX_CONTEXT_CHARS) text = text.slice(0, MAX_CONTEXT_CHARS);
    return {
      ...base,
      totalBytes: s.size,
      charsRead: text.length,
      sentText: text,
      truncated,
      binary: false,
    };
  } finally {
    if (handle) await handle.close();
  }
}

// Sidebar shortcuts: common folders in the user profile, and local drives.
function places() {
  const defs = [
    { name: 'Desktop', path: path.join(HOME, 'Desktop') },
    { name: 'Documents', path: path.join(HOME, 'Documents') },
    { name: 'Downloads', path: path.join(HOME, 'Downloads') },
    { name: 'Pictures', path: path.join(HOME, 'Pictures') },
    { name: 'Music', path: path.join(HOME, 'Music') },
    { name: 'Videos', path: path.join(HOME, 'Videos') },
  ];
  const quick = [];
  for (const d of defs) {
    try {
      if (!fs.statSync(d.path).isDirectory()) continue;
      if (RESTRICT_TO_ROOT) {
        const rel = path.relative(ROOT, d.path);
        if (rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel)) continue;
      }
      quick.push(d);
    } catch {
      // Folder does not exist in this profile.
    }
  }
  const drives = [];
  if (RESTRICT_TO_ROOT) {
    // Restricted mode: no other places to show.
  } else if (process.platform === 'win32') {
    for (let c = 67; c <= 90; c++) {
      const p = String.fromCharCode(c) + ':\\';
      try {
        if (fs.statSync(p).isDirectory()) {
          const d = { name: p.slice(0, 2), path: p };
          try {
            const sf = fs.statfsSync(p);
            if (sf && sf.bsize) { d.total = sf.blocks * sf.bsize; d.free = sf.bfree * sf.bsize; }
          } catch { /* No space information for this drive. */ }
          drives.push(d);
        }
      } catch {
        // Drive letter is not in use.
      }
    }
  } else {
    const d = { name: '/', path: '/' };
    try {
      const sf = fs.statfsSync('/');
      if (sf && sf.bsize) { d.total = sf.blocks * sf.bsize; d.free = sf.bfree * sf.bsize; }
    } catch { /* No space information. */ }
    drives.push(d);
  }
  return { home: HOME, quick, drives, restricted: RESTRICT_TO_ROOT, win32: process.platform === 'win32', root: ROOT };
}

// Create a new empty text document with a unique name, like Windows "New text document".
async function createTextFile(input) {
  const dir = resolveInRoot(input);
  const st = await fsp.stat(dir);
  if (!st.isDirectory()) throw new Error('Not a folder');
  const base = 'New text document';
  for (let i = 1; i < 1000; i++) {
    const name = base + (i === 1 ? '' : ' (' + i + ')') + '.txt';
    const target = path.join(dir, name);
    try {
      await fsp.writeFile(target, '', { flag: 'wx' });
      return { path: target, rel: relPath(target), name, isDir: false };
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
    }
  }
  throw new Error('Cannot create a text document here');
}

// One item's properties for the Properties dialog and the details pane.
async function itemInfo(input) {
  const full = resolveInRoot(input);
  let s;
  try {
    s = await fsp.stat(full);
  } catch (e) {
    throw new Error('Cannot read item: ' + e.message);
  }
  const isDir = s.isDirectory();
  const isDrive = isDir && isFsRoot(full);
  const name = path.basename(full) || full;
  let hidden = name.startsWith('.');
  let readOnly = false;
  let attrs = null;
  if (process.platform === 'win32') {
    attrs = await attribOf(full);
    if (attrs != null) {
      hidden = attrs.includes('H');
      readOnly = attrs.includes('R');
      if (isDrive) hidden = false;
    }
  } else {
    try { await fsp.access(full, fs.constants.W_OK); } catch { readOnly = true; }
  }
  let itemsCount = null;
  if (isDir && !isDrive) {
    try { itemsCount = (await fsp.readdir(full)).length; } catch { /* Not readable. */ }
  }
  let drive = null;
  if (isDrive) {
    try {
      const sf = fs.statfsSync(full);
      if (sf && sf.bsize) drive = { total: sf.blocks * sf.bsize, free: sf.bfree * sf.bsize };
    } catch { /* No space information. */ }
  }
  return {
    name,
    path: full,
    rel: relPath(full),
    parent: isFsRoot(full) ? null : path.dirname(full),
    isDir,
    isDrive,
    size: isDir ? null : s.size,
    created: s.birthtimeMs || s.mtimeMs,
    modified: s.mtimeMs,
    accessed: s.atimeMs || s.mtimeMs,
    ext: isDir ? '' : extOf(name),
    type: typeLabel(isDir, name, isDrive),
    hidden,
    readOnly,
    itemsCount,
    drive,
  };
}

// Small text or image preview for the preview pane. Never reads the whole file for text.
async function preview(input) {
  const full = resolveInRoot(input);
  let s;
  try {
    s = await fsp.stat(full);
  } catch (e) {
    throw new Error('Cannot preview: ' + e.message);
  }
  if (s.isDirectory()) return { kind: 'none', message: 'No preview for folders.' };
  const ext = extOf(full);
  const mime = IMAGE_PREVIEW_MIME[ext];
  if (mime) {
    if (s.size > IMAGE_PREVIEW_MAX) return { kind: 'none', message: 'This image is too large to preview here.' };
    const buf = await fsp.readFile(full);
    return { kind: 'image', dataUrl: 'data:' + mime + ';base64,' + buf.toString('base64'), size: s.size };
  }
  if (BINARY_PREVIEW_SKIP.has(ext)) return { kind: 'none', message: 'No preview for this file type.' };
  let handle;
  try {
    handle = await fsp.open(full, 'r');
    const maxBytes = Math.min(s.size, TEXT_PREVIEW_MAX * 4);
    const buf = Buffer.alloc(maxBytes);
    const { bytesRead } = await handle.read(buf, 0, maxBytes, 0);
    const raw = buf.subarray(0, bytesRead);
    if (raw.includes(0)) return { kind: 'none', message: 'No preview for this file type.' };
    let text = raw.toString('utf8');
    const truncated = bytesRead < s.size || text.length > TEXT_PREVIEW_MAX;
    if (text.length > TEXT_PREVIEW_MAX) text = text.slice(0, TEXT_PREVIEW_MAX);
    return { kind: 'text', text, truncated, size: s.size };
  } finally {
    if (handle) await handle.close();
  }
}

// ---------- ZIP compress and extract (no outside tools) ----------
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function dosDateTime(ms) {
  const d = ms ? new Date(ms) : new Date();
  const year = Math.max(1980, d.getFullYear());
  const date = (((year - 1980) & 0x7f) << 9) | (((d.getMonth() + 1) & 0x0f) << 5) | (d.getDate() & 0x1f);
  const time = ((d.getHours() & 0x1f) << 11) | ((d.getMinutes() & 0x3f) << 5) | (Math.floor(d.getSeconds() / 2) & 0x1f);
  return { date, time };
}

async function uniqueEntryName(dir, base, ext) {
  for (let i = 1; i < 1000; i++) {
    const name = base + (i === 1 ? '' : ' (' + i + ')') + ext;
    const full = path.join(dir, name);
    if (!(await exists(full))) return { name, path: full };
  }
  throw new Error('Could not find a free name');
}

async function collectZipEntries(srcPath, zipName, out, counter) {
  if (out.length >= ZIP_MAX_ENTRIES) throw new Error('The selection has too many items to compress into a ZIP file here.');
  const st = await fsp.lstat(srcPath);
  if (st.isSymbolicLink()) return;
  if (st.isDirectory()) {
    out.push({ name: zipName + '/', isDir: true, mtime: st.mtimeMs });
    const entries = await fsp.readdir(srcPath, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const e of entries) await collectZipEntries(path.join(srcPath, e.name), zipName + '/' + e.name, out, counter);
    return;
  }
  if (!st.isFile()) return;
  counter.bytes += st.size;
  if (counter.bytes > ZIP_MAX_INPUT_BYTES) throw new Error('The selection is too large to compress into a ZIP file here.');
  out.push({ name: zipName, isDir: false, mtime: st.mtimeMs, data: await fsp.readFile(srcPath) });
}

function buildZipBuffer(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  for (const e of entries) {
    const nameBuf = Buffer.from(e.name, 'utf8');
    if (nameBuf.length > 0xffff) throw new Error('An item name is too long for a ZIP file.');
    const { date, time } = dosDateTime(e.mtime);
    let method = 0;
    let dataBuf = Buffer.alloc(0);
    if (!e.isDir) {
      const raw = e.data;
      const deflated = zlib.deflateRawSync(raw, { level: 6 });
      if (deflated.length < raw.length) { method = 8; dataBuf = deflated; } else { dataBuf = raw; }
    }
    const size = e.isDir ? 0 : e.data.length;
    if (size > 0xfffffffe || dataBuf.length > 0xfffffffe) throw new Error('The selection is too large to compress into a ZIP file here.');
    const crc = e.isDir ? 0 : crc32(e.data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // names are UTF-8
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(dataBuf.length, 18);
    local.writeUInt32LE(size, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    localParts.push(local, nameBuf, dataBuf);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(method, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(date, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(dataBuf.length, 20);
    central.writeUInt32LE(size, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(e.isDir ? 0x10 : 0, 38);
    central.writeUInt32LE(offset, 42);
    centralParts.push(central, nameBuf);
    offset += local.length + nameBuf.length + dataBuf.length;
    if (offset > 0xfffffffe) throw new Error('The selection is too large to compress into a ZIP file here.');
  }
  if (entries.length > 0xffff) throw new Error('The selection has too many items to compress into a ZIP file here.');
  const centralSize = centralParts.reduce((n, b) => n + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);
  return Buffer.concat([...localParts, ...centralParts, end]);
}

// Compress files and folders into a new ZIP file in targetDir.
async function zipItems(inputs, targetDir) {
  if (!Array.isArray(inputs) || inputs.length === 0) throw new Error('No items to compress');
  const srcs = inputs.map((p) => resolveInRoot(p));
  for (const src of srcs) {
    if (src === ROOT || isFsRoot(src)) throw new Error('Cannot compress a drive root');
    if (!(await exists(src))) throw new Error('Item not found: ' + relPath(src));
  }
  const destDir = resolveInRoot(targetDir || path.dirname(srcs[0]));
  let dst;
  try {
    dst = await fsp.stat(destDir);
  } catch (e) {
    throw new Error('Target folder not found: ' + e.message);
  }
  if (!dst.isDirectory()) throw new Error('Target is not a folder');
  let base;
  if (srcs.length === 1) {
    const st = await fsp.lstat(srcs[0]);
    base = path.basename(srcs[0]);
    if (st.isFile()) base = base.replace(/\.[^.]+$/, '') || base;
  } else {
    base = 'Archive';
  }
  const dest = await uniqueEntryName(destDir, base, '.zip');
  const entries = [];
  const counter = { bytes: 0 };
  for (const src of srcs) await collectZipEntries(src, path.basename(src), entries, counter);
  const buf = buildZipBuffer(entries);
  await fsp.writeFile(dest.path, buf, { flag: 'wx' });
  return { path: dest.path, rel: relPath(dest.path), name: dest.name, size: buf.length };
}

function findZipEnd(buf) {
  if (buf.length < 22) throw new Error('The file is not a valid ZIP archive.');
  const min = Math.max(0, buf.length - 22 - 0xffff);
  for (let i = buf.length - 22; i >= min; i--) {
    if (buf.readUInt32LE(i) !== 0x06054b50) continue;
    const disk = buf.readUInt16LE(i + 4);
    const cdDisk = buf.readUInt16LE(i + 6);
    const countDisk = buf.readUInt16LE(i + 8);
    const count = buf.readUInt16LE(i + 10);
    const cdSize = buf.readUInt32LE(i + 12);
    const cdOffset = buf.readUInt32LE(i + 16);
    if (count === 0xffff || countDisk === 0xffff || cdOffset === 0xffffffff || cdSize === 0xffffffff) {
      throw new Error('This ZIP file uses ZIP64. It cannot be extracted here.');
    }
    if (disk !== 0 || cdDisk !== 0 || countDisk !== count) throw new Error('This ZIP file spans several disks.');
    return { count, cdOffset };
  }
  throw new Error('The file is not a valid ZIP archive.');
}

// Extract a ZIP file into a new folder next to it. Blocks paths that try to leave that folder.
async function extractZipArchive(input) {
  const zipPath = resolveInRoot(input);
  let st;
  try {
    st = await fsp.stat(zipPath);
  } catch (e) {
    throw new Error('ZIP file not found: ' + e.message);
  }
  if (st.isDirectory()) throw new Error('Select a ZIP file to extract.');
  if (!/\.zip$/i.test(zipPath)) throw new Error('Only .zip archives can be extracted here.');
  if (st.size > ZIP_MAX_READ_BYTES) throw new Error('This ZIP file is too large to extract here.');
  const buf = await fsp.readFile(zipPath);
  const { count, cdOffset } = findZipEnd(buf);
  const parent = path.dirname(zipPath);
  const base = path.basename(zipPath).replace(/\.zip$/i, '') || 'Extracted';
  // If every entry sits in one top folder with the same name as the archive,
  // extract its contents straight into the new folder (no "docs (2)/docs" nesting).
  let stripTop = false;
  {
    let p = cdOffset;
    let ok = count > 0;
    let hasChild = false;
    const want = base.toLowerCase();
    for (let n = 0; n < count && ok; n++) {
      if (p + 46 > buf.length || buf.readUInt32LE(p) !== 0x02014b50) { ok = false; break; }
      const nl = buf.readUInt16LE(p + 28);
      const el = buf.readUInt16LE(p + 30);
      const cl = buf.readUInt16LE(p + 32);
      if (p + 46 + nl > buf.length) { ok = false; break; }
      const raw = buf.subarray(p + 46, p + 46 + nl).toString('utf8').replace(/\\/g, '/');
      p += 46 + nl + el + cl;
      const trimmed = raw.endsWith('/') ? raw.replace(/\/+$/, '') : raw;
      const parts = trimmed.split('/').filter((x) => x && x !== '.');
      if (!parts.length || parts[0].toLowerCase() !== want) { ok = false; break; }
      if (parts.length > 1) hasChild = true;
    }
    stripTop = ok && hasChild;
  }
  const dest = await uniqueEntryName(parent, base, '');
  await fsp.mkdir(dest.path);
  let files = 0;
  let dirs = 0;
  let total = 0;
  try {
    let pos = cdOffset;
    for (let n = 0; n < count; n++) {
      if (pos + 46 > buf.length || buf.readUInt32LE(pos) !== 0x02014b50) throw new Error('The ZIP file is damaged.');
      const flags = buf.readUInt16LE(pos + 8);
      const method = buf.readUInt16LE(pos + 10);
      const compSize = buf.readUInt32LE(pos + 20);
      const uncompSize = buf.readUInt32LE(pos + 24);
      const nameLen = buf.readUInt16LE(pos + 28);
      const extraLen = buf.readUInt16LE(pos + 30);
      const commentLen = buf.readUInt16LE(pos + 32);
      const localOffset = buf.readUInt32LE(pos + 42);
      if (pos + 46 + nameLen > buf.length) throw new Error('The ZIP file is damaged.');
      const rawName = buf.subarray(pos + 46, pos + 46 + nameLen).toString('utf8');
      pos += 46 + nameLen + extraLen + commentLen;
      if (flags & 0x1) throw new Error('This ZIP file is password-protected. It cannot be extracted here.');
      if (compSize === 0xffffffff || uncompSize === 0xffffffff || localOffset === 0xffffffff) {
        throw new Error('This ZIP file uses ZIP64. It cannot be extracted here.');
      }
      const name = rawName.replace(/\\/g, '/');
      const isDir = name.endsWith('/');
      const clean = isDir ? name.replace(/\/+$/, '') : name;
      if (!clean || clean.includes('\0') || clean.startsWith('/') || /^[A-Za-z]:/.test(clean)) {
        throw new Error('The ZIP file has an unsafe path.');
      }
      const parts = clean.split('/');
      if (parts.some((p) => p === '..')) throw new Error('The ZIP file has an unsafe path.');
      let safeParts = parts.filter((p) => p && p !== '.');
      if (stripTop && safeParts.length && safeParts[0].toLowerCase() === base.toLowerCase()) {
        safeParts = safeParts.slice(1);
      }
      if (!safeParts.length) { if (isDir) continue; throw new Error('The ZIP file has an unsafe path.'); }
      const outPath = path.resolve(dest.path, ...safeParts);
      const relCheck = path.relative(dest.path, outPath);
      if (!relCheck || relCheck.startsWith('..') || path.isAbsolute(relCheck)) throw new Error('The ZIP file has an unsafe path.');
      if (isDir) {
        await fsp.mkdir(outPath, { recursive: true });
        dirs++;
        continue;
      }
      if (method !== 0 && method !== 8) throw new Error('This ZIP file uses a compression type that is not supported here.');
      if (localOffset + 30 > buf.length || buf.readUInt32LE(localOffset) !== 0x04034b50) throw new Error('The ZIP file is damaged.');
      const lNameLen = buf.readUInt16LE(localOffset + 26);
      const lExtraLen = buf.readUInt16LE(localOffset + 28);
      const dataStart = localOffset + 30 + lNameLen + lExtraLen;
      const dataEnd = dataStart + compSize;
      if (dataEnd > buf.length) throw new Error('The ZIP file is damaged.');
      const compressed = buf.subarray(dataStart, dataEnd);
      let data;
      if (method === 0) {
        data = compressed;
      } else {
        try {
          data = zlib.inflateRawSync(compressed, { maxOutputLength: ZIP_MAX_OUTPUT_BYTES });
        } catch {
          throw new Error('The ZIP file is damaged or too large to extract here.');
        }
      }
      if (data.length !== uncompSize) throw new Error('The ZIP file is damaged.');
      total += data.length;
      if (total > ZIP_MAX_OUTPUT_BYTES) throw new Error('The ZIP file is too large to extract here.');
      await fsp.mkdir(path.dirname(outPath), { recursive: true });
      await fsp.writeFile(outPath, data);
      files++;
    }
  } catch (err) {
    await fsp.rm(dest.path, { recursive: true, force: true }).catch(() => {});
    throw err;
  }
  if (files === 0 && dirs === 0) {
    await fsp.rm(dest.path, { recursive: true, force: true }).catch(() => {});
    throw new Error('The ZIP file is empty.');
  }
  return { path: dest.path, rel: relPath(dest.path), name: dest.name, files };
}

// ---------- Windows folder opener (per-user registry, no admin needed) ----------
// When enabled, double-clicked folders and drives open in this app instead of Windows Explorer.
// The old values are saved first, so turning it off puts Windows back exactly as it was.
const HANDLER_KEYS = {
  Directory: 'HKCU\\Software\\Classes\\Directory\\shell\\open\\command',
  Drive: 'HKCU\\Software\\Classes\\Drive\\shell\\open\\command',
};
const HANDLER_BACKUP = path.join(HOME, '.file-explorer-handler.json');

function folderHandlerCommand() {
  if (process.platform !== 'win32') return null;
  const exe = process.env.FILE_EXPLORER_EXE;
  if (!exe) return null;
  const q = (s) => '"' + s + '"';
  let cmd = q(exe);
  if (process.env.FILE_EXPLORER_APP_DIR) cmd += ' ' + q(process.env.FILE_EXPLORER_APP_DIR);
  return cmd + ' "%1"';
}

async function regReadDefault(key) {
  try {
    const { stdout } = await execFileAsync('reg.exe', ['query', key, '/ve'], { windowsHide: true });
    for (const line of stdout.split(/\r?\n/)) {
      const m = line.match(/^\s+\(Default\)\s+REG_SZ(?:\s+(.*))?$/i);
      if (m) return { exists: true, value: (m[1] || '').trim() };
    }
    return { exists: false, value: null };
  } catch {
    return { exists: false, value: null };
  }
}

async function folderHandlerStatus() {
  const cmd = folderHandlerCommand();
  if (!cmd) return { supported: false, enabled: false };
  for (const key of Object.values(HANDLER_KEYS)) {
    const cur = await regReadDefault(key);
    if (!cur.exists || cur.value !== cmd) return { supported: true, enabled: false };
  }
  return { supported: true, enabled: true };
}

async function setFolderHandler(input) {
  const cmd = folderHandlerCommand();
  if (!cmd) throw new Error('This option works only in the Windows desktop app');
  const enabled = !!(input && input.enabled);
  let backup = {};
  try {
    backup = JSON.parse(await fsp.readFile(HANDLER_BACKUP, 'utf8')) || {};
  } catch {
    backup = {};
  }

  if (enabled) {
    for (const [name, key] of Object.entries(HANDLER_KEYS)) {
      if (!Object.prototype.hasOwnProperty.call(backup, name)) {
        backup[name] = await regReadDefault(key);
      }
      await execFileAsync('reg.exe', ['add', key, '/ve', '/t', 'REG_SZ', '/d', cmd, '/f'], { windowsHide: true });
    }
    await fsp.writeFile(HANDLER_BACKUP, JSON.stringify(backup, null, 2));
    return { supported: true, enabled: true };
  }

  for (const [name, key] of Object.entries(HANDLER_KEYS)) {
    const old = backup[name];
    if (old && old.exists && old.value) {
      await execFileAsync('reg.exe', ['add', key, '/ve', '/t', 'REG_SZ', '/d', old.value, '/f'], { windowsHide: true });
    } else {
      try {
        await execFileAsync('reg.exe', ['delete', key, '/f'], { windowsHide: true });
      } catch {
        // The key was already gone.
      }
    }
  }
  try { await fsp.unlink(HANDLER_BACKUP); } catch { /* No backup file. */ }
  return { supported: true, enabled: false };
}

module.exports = {
  ROOT,
  HOME,
  MAX_CONTEXT_CHARS,
  resolveInRoot,
  relPath,
  places,
  listDir,
  openFile,
  renameEntry,
  deleteEntries,
  makeFolder,
  createTextFile,
  itemInfo,
  preview,
  zipItems,
  extractZipArchive,
  transfer,
  search,
  readContext,
  folderHandlerStatus,
  setFolderHandler,
};
