'use strict';
// Stable launcher. It opens the newest installed update, or the built-in code.
// Keep this file small: it does not change when the app updates itself.
const fs = require('node:fs');
const path = require('node:path');
const { app } = require('electron');
const { selectActiveUpdate, compareVersions } = require('../src/update');

function readVersion(root) {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
    return typeof pkg.version === 'string' ? pkg.version : '0.0.0';
  } catch {
    return '0.0.0';
  }
}

function boot(root) {
  require(path.join(root, 'electron', 'app.js'));
}

const bundledRoot = app.getAppPath();
const updatesDir = process.env.FILE_EXPLORER_UPDATES_DIR || path.join(app.getPath('userData'), 'updates');
const updateRoot = selectActiveUpdate(updatesDir);
// Use an update only when it is newer than the built-in code (for example, after a new install).
const usableUpdate = updateRoot && compareVersions(readVersion(updateRoot), readVersion(bundledRoot)) > 0
  ? updateRoot
  : null;

if (usableUpdate) {
  try {
    boot(usableUpdate);
  } catch (err) {
    // A broken update must not stop the app. Mark it bad and use the built-in code.
    console.error('Update failed to load. Using the built-in version.', err);
    try {
      fs.writeFileSync(path.join(usableUpdate, '.bad'), String((err && err.stack) || err));
    } catch {
      // Ignore: the built-in code still starts.
    }
    boot(bundledRoot);
  }
} else {
  boot(bundledRoot);
}
