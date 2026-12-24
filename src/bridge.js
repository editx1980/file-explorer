'use strict';
// Thin bridge between the new UI and the file layer / AI layer.
// Each action here calls one existing function. No file logic lives in this file.
const fileLayer = require('./fileLayer');
const ai = require('./ai');
const update = require('./update');
const settings = require('./settings');

const actions = {
  places: () => fileLayer.places(),
  list: (p) => fileLayer.listDir(p.path),
  open: (p) => fileLayer.openFile(p.path),
  rename: (p) => fileLayer.renameEntry(p.path, p.newName),
  delete: (p) => fileLayer.deleteEntries(p.paths),
  mkdir: (p) => fileLayer.makeFolder(p.path, p.name),
  newTextFile: (p) => fileLayer.createTextFile(p.path),
  transfer: (p) => fileLayer.transfer({ sources: p.sources, targetDir: p.targetDir, mode: p.mode }),
  info: (p) => fileLayer.itemInfo(p.path),
  preview: (p) => fileLayer.preview(p.path),
  zip: (p) => fileLayer.zipItems(p.paths, p.targetDir),
  extract: (p) => fileLayer.extractZipArchive(p.path),
  search: (p) => fileLayer.search({ dir: p.path, query: p.query }),
  folderHandlerStatus: () => fileLayer.folderHandlerStatus(),
  setFolderHandler: (p) => fileLayer.setFolderHandler({ enabled: p.enabled }),
  loadPreferences: () => settings.load(),
  savePreferences: (p) => settings.save(p.preferences),
  updateStatus: () => update.status(),
  checkUpdate: () => update.checkUpdate(),
  installUpdate: () => update.installUpdate(),
  aiStatus: () => ai.status(),
  aiContext: (p) => fileLayer.readContext(p.path),
  aiChat: (p) => ai.chat({
    model: p.model,
    question: p.question,
    contextText: p.contextText,
    contextLabel: p.contextLabel,
  }),
};

async function execute(action, payload) {
  const fn = Object.prototype.hasOwnProperty.call(actions, action) ? actions[action] : null;
  if (!fn) throw new Error('Unknown action: ' + action);
  const data = await fn(payload || {});
  return data;
}

module.exports = { execute, actions, root: fileLayer.ROOT, maxContextChars: fileLayer.MAX_CONTEXT_CHARS };
