'use strict';
// Desktop shell: starts the local server and shows the Explorer UI in its own window.
const fs = require('node:fs');
const path = require('node:path');
const { app, BrowserWindow, Menu, dialog } = require('electron');
const { startServer } = require('../src/server');
const update = require('../src/update');
const settings = require('../src/settings');

let mainWindow = null;
let serverHandle = null;
let appUrl = null;

// First folder path given on the command line (when Windows opens a folder with this app).
function folderArg(argv) {
  const list = argv || process.argv;
  const start = app.isPackaged ? 1 : 2;
  for (const a of list.slice(start)) {
    if (!a || a.startsWith('-')) continue;
    try {
      if (fs.statSync(a).isDirectory()) return a;
    } catch {
      // Not a path.
    }
  }
  return null;
}

function urlFor(dir) {
  return appUrl + (dir ? '?path=' + encodeURIComponent(dir) : '');
}

function buildMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        // Do not register Ctrl+W here: the page uses it to close a tab.
        { role: 'close', label: 'Close Window', registerAccelerator: false },
        { type: 'separator' },
        { role: 'quit', label: 'Exit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        // These menu items still work with a click, but their keys go to the page,
        // so Ctrl+C/X/V/Z/A act on files inside the File Explorer page.
        { role: 'undo', registerAccelerator: false },
        { role: 'redo', registerAccelerator: false },
        { type: 'separator' },
        { role: 'cut', registerAccelerator: false },
        { role: 'copy', registerAccelerator: false },
        { role: 'paste', registerAccelerator: false },
        { role: 'selectAll', registerAccelerator: false },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload', label: 'Reload Window' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'close', label: 'Close', registerAccelerator: false },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow(dir) {
  if (!appUrl) return;
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 560,
    title: 'File Explorer',
    backgroundColor: '#f5f6f8',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (e, target) => {
    if (!target.startsWith(appUrl)) e.preventDefault();
  });
  mainWindow.on('closed', () => { mainWindow = null; });
  mainWindow.loadURL(urlFor(dir));
}

async function start() {
  buildMenu();
  // Let the file layer build the "open folder with this app" command.
  process.env.FILE_EXPLORER_EXE = process.execPath;
  if (process.defaultApp) process.env.FILE_EXPLORER_APP_DIR = app.getAppPath();
  // Keep UI settings in the app's user data folder, not in browser storage.
  settings.configure({
    file: process.env.FILE_EXPLORER_SETTINGS_FILE || path.join(app.getPath('userData'), 'settings.json'),
  });
  // Tell the update layer where to keep packages and how to restart the app.
  update.configure({
    updatesDir: process.env.FILE_EXPLORER_UPDATES_DIR || path.join(app.getPath('userData'), 'updates'),
    relaunch: () => {
      app.relaunch();
      app.exit(0);
    },
  });
  try {
    serverHandle = await startServer({ port: 0, host: '127.0.0.1' });
  } catch (err) {
    dialog.showErrorBox('File Explorer', 'Cannot start the local server: ' + (err && err.message ? err.message : err));
    app.quit();
    return;
  }
  appUrl = 'http://127.0.0.1:' + serverHandle.port + '/';
  createWindow(folderArg());
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', (_event, argv) => {
    if (mainWindow) {
      const dir = folderArg(argv);
      if (dir && appUrl) mainWindow.loadURL(urlFor(dir));
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
  app.whenReady().then(start);
  app.on('window-all-closed', () => {
    if (serverHandle) serverHandle.server.close();
    app.quit();
  });
}
