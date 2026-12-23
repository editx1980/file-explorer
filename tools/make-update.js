'use strict';
// Builds a small update package (app code only) and the latest.json feed file.
// Usage: node tools/make-update.js <version> "<what changed>"
// The version must be higher than the version in package.json.
// After this, deploy the release-feed folder to the File Explorer Updates site (preview).
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { compareVersions } = require('../src/update');

const version = process.argv[2];
const notes = process.argv[3] || '';
const project = path.join(__dirname, '..');

if (!version || !/^\d+\.\d+\.\d+$/.test(version)) {
  console.error('Give a version like 1.3.1: node tools/make-update.js 1.3.1 "Notes"');
  process.exit(1);
}
const current = JSON.parse(fs.readFileSync(path.join(project, 'package.json'), 'utf8')).version;
if (compareVersions(version, current) <= 0) {
  console.error('Version ' + version + ' must be higher than package.json version ' + current + '.');
  process.exit(1);
}

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'fe-release-'));
try {
  const stage = path.join(work, 'app');
  fs.mkdirSync(stage);
  for (const item of ['electron', 'src', 'public']) {
    fs.cpSync(path.join(project, item), path.join(stage, item), { recursive: true });
  }
  const pkg = JSON.parse(fs.readFileSync(path.join(project, 'package.json'), 'utf8'));
  pkg.version = version;
  fs.writeFileSync(path.join(stage, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');

  // Build in the temp folder first, so a broken build never removes the current package.
  const zipName = 'file-explorer-' + version + '.zip';
  const newZip = path.join(work, zipName);
  execFileSync('powershell.exe', ['-NoProfile', '-Command',
    "Compress-Archive -Path '" + stage + "\\*' -DestinationPath '" + newZip + "' -Force"], { stdio: 'inherit' });

  const zip = fs.readFileSync(newZip);
  const sha256 = crypto.createHash('sha256').update(zip).digest('hex');
  const manifest = { version, notes, file: zipName, sha256, size: zip.length };

  const assets = path.join(project, 'release-feed', 'assets');
  fs.mkdirSync(assets, { recursive: true });
  for (const f of fs.readdirSync(assets)) {
    if (f.endsWith('.zip')) fs.rmSync(path.join(assets, f), { force: true });
  }
  fs.copyFileSync(newZip, path.join(assets, zipName));
  fs.writeFileSync(path.join(assets, 'latest.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log('Built ' + zipName + ' (' + zip.length + ' bytes, sha256 ' + sha256 + ')');
  console.log('Wrote release-feed/assets/latest.json for version ' + version + '.');
} finally {
  fs.rmSync(work, { recursive: true, force: true });
}
