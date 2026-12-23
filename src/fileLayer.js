'use strict';
// File layer: all file system work lives here. The UI never touches the disk directly.
const fs = require('node:fs');
const fsp = fs.promises;
const path = require('node:path');
const os = require('node:os');
const { spawn, execFile } = require('node:child_process');
const { promisify } = require('node:util');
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
    return { name: e.name, path: full, rel: relPath(full), isDir, size, mtime };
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
        items.push({ name: e.name, path: full, rel: relPath(full), isDir, size, mtime, parent: cur.dir });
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
    { name: 'Home', path: HOME },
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
        if (fs.statSync(p).isDirectory()) drives.push({ name: p.slice(0, 2), path: p });
      } catch {
        // Drive letter is not in use.
      }
    }
  } else {
    drives.push({ name: '/', path: '/' });
  }
  return { home: HOME, quick, drives, restricted: RESTRICT_TO_ROOT, win32: process.platform === 'win32', root: ROOT };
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
  transfer,
  search,
  readContext,
  folderHandlerStatus,
  setFolderHandler,
};
