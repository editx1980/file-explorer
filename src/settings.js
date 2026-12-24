'use strict';
// Settings layer: saves UI preferences in one JSON file on the computer.
// The desktop app changes its local server port on each start, so browser
// storage alone cannot keep settings between runs.
const fs = require('node:fs');
const fsp = fs.promises;
const path = require('node:path');
const os = require('node:os');

const DEFAULTS = {
  settings: {
    theme: 'auto',
    accent: 'blue',
    density: 'comfortable',
    clickOpen: 'double',
    confirmDelete: true,
    showHidden: false,
    showExtensions: true,
    checkBoxes: false,
  },
  view: 'details',
  pane: 'none',
  aiEnabled: true,
  aiModel: null,
  pins: [],
  recent: [],
  sortKey: 'name',
  sortDir: 1,
  navPane: true,
};

const THEMES = new Set(['auto', 'light', 'dark']);
const ACCENTS = new Set(['blue', 'teal', 'violet', 'amber', 'rose']);
const DENSITIES = new Set(['comfortable', 'compact']);
const CLICK_OPEN = new Set(['double', 'single']);
const VIEWS = new Set(['xlarge', 'large', 'medium', 'small', 'listview', 'details', 'tiles', 'content']);
const PANES = new Set(['none', 'preview', 'details']);
const SORT_KEYS = new Set(['name', 'mtime', 'type', 'size']);
const MAX_MODEL_CHARS = 200;
const MAX_PINS = 40;
const MAX_RECENT = 20;

// Version 1.3 used "list" and "grid" for its two views. Map them to the new names.
function cleanView(value) {
  if (value === 'grid') return 'medium';
  if (value === 'list') return 'details';
  return VIEWS.has(value) ? value : DEFAULTS.view;
}

function cleanPins(raw) {
  const out = [];
  if (!Array.isArray(raw)) return out;
  for (const p of raw) {
    if (typeof p !== 'string') continue;
    const t = p.trim();
    if (!t || t.length > 1000) continue;
    if (!out.includes(t)) out.push(t);
    if (out.length >= MAX_PINS) break;
  }
  return out;
}

function cleanRecent(raw) {
  const out = [];
  if (!Array.isArray(raw)) return out;
  for (const r of raw) {
    if (!r || typeof r !== 'object') continue;
    if (typeof r.path !== 'string' || !r.path || r.path.length > 1000) continue;
    if (out.some((x) => x.path === r.path)) continue;
    out.push({
      path: r.path,
      name: typeof r.name === 'string' && r.name ? r.name.slice(0, 300) : r.path.split(/[\\/]/).filter(Boolean).pop() || r.path,
      isDir: !!r.isDir,
      time: Number.isFinite(r.time) ? r.time : 0,
    });
    if (out.length >= MAX_RECENT) break;
  }
  return out;
}

let filePath = process.env.FILE_EXPLORER_SETTINGS_FILE || path.join(os.homedir(), '.file-explorer-settings.json');

// Called by electron/app.js to keep settings in the app's user data folder.
function configure(options) {
  if (options && typeof options.file === 'string' && options.file) {
    filePath = options.file;
  }
  return filePath;
}

function getPath() {
  return filePath;
}

// Keep only known keys with valid values. Unknown or bad values fall back to defaults.
function clean(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const s = src.settings && typeof src.settings === 'object' ? src.settings : {};
  const model = typeof src.aiModel === 'string' ? src.aiModel.trim().slice(0, MAX_MODEL_CHARS) : '';
  return {
    settings: {
      theme: THEMES.has(s.theme) ? s.theme : DEFAULTS.settings.theme,
      accent: ACCENTS.has(s.accent) ? s.accent : DEFAULTS.settings.accent,
      density: DENSITIES.has(s.density) ? s.density : DEFAULTS.settings.density,
      clickOpen: CLICK_OPEN.has(s.clickOpen) ? s.clickOpen : DEFAULTS.settings.clickOpen,
      confirmDelete: typeof s.confirmDelete === 'boolean' ? s.confirmDelete : DEFAULTS.settings.confirmDelete,
      showHidden: typeof s.showHidden === 'boolean' ? s.showHidden : DEFAULTS.settings.showHidden,
      showExtensions: typeof s.showExtensions === 'boolean' ? s.showExtensions : DEFAULTS.settings.showExtensions,
      checkBoxes: typeof s.checkBoxes === 'boolean' ? s.checkBoxes : DEFAULTS.settings.checkBoxes,
    },
    view: cleanView(src.view),
    pane: PANES.has(src.pane) ? src.pane : DEFAULTS.pane,
    aiEnabled: typeof src.aiEnabled === 'boolean' ? src.aiEnabled : DEFAULTS.aiEnabled,
    aiModel: model || null,
    pins: cleanPins(src.pins),
    recent: cleanRecent(src.recent),
    sortKey: SORT_KEYS.has(src.sortKey) ? src.sortKey : DEFAULTS.sortKey,
    sortDir: src.sortDir === -1 ? -1 : 1,
    navPane: typeof src.navPane === 'boolean' ? src.navPane : DEFAULTS.navPane,
  };
}

// Read the saved preferences. "saved" is false when no valid file exists yet.
async function load() {
  let text;
  try {
    text = await fsp.readFile(filePath, 'utf8');
  } catch {
    return { saved: false, preferences: clean(null) };
  }
  try {
    return { saved: true, preferences: clean(JSON.parse(text)) };
  } catch {
    return { saved: false, preferences: clean(null) };
  }
}

// Writes run one at a time, so fast clicks cannot overwrite a newer choice with an older one.
let queue = Promise.resolve();

function save(input) {
  const preferences = clean(input);
  const write = async () => {
    const dir = path.dirname(filePath);
    await fsp.mkdir(dir, { recursive: true });
    const tmp = filePath + '.' + process.pid + '.' + Date.now() + '.' + Math.random().toString(36).slice(2) + '.tmp';
    try {
      await fsp.writeFile(tmp, JSON.stringify(preferences, null, 2) + '\n', 'utf8');
      await fsp.rename(tmp, filePath);
    } catch (err) {
      await fsp.unlink(tmp).catch(() => {});
      throw err;
    }
    return preferences;
  };
  const next = queue.then(write, write);
  queue = next.catch(() => {});
  return next;
}

module.exports = { DEFAULTS, configure, getPath, clean, load, save };
