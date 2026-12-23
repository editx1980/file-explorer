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
  },
  view: 'list',
  aiEnabled: true,
  aiModel: null,
};

const THEMES = new Set(['auto', 'light', 'dark']);
const ACCENTS = new Set(['blue', 'teal', 'violet', 'amber', 'rose']);
const DENSITIES = new Set(['comfortable', 'compact']);
const CLICK_OPEN = new Set(['double', 'single']);
const MAX_MODEL_CHARS = 200;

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
    },
    view: src.view === 'grid' ? 'grid' : 'list',
    aiEnabled: typeof src.aiEnabled === 'boolean' ? src.aiEnabled : DEFAULTS.aiEnabled,
    aiModel: model || null,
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
