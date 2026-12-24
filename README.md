# File Explorer

A local desktop File Explorer for Windows, built with Electron and plain Node.js. The file logic lives in one layer, the UI talks to it through a small action bridge, and the optional AI panel works only with a local [Ollama](https://ollama.com) server. No accounts and no telemetry. The only network call is the update check, made when you press **Check for updates** in Settings.

## Features

- Browse folders and drives with tabs (new, close, switch, middle-click folders, drop files on a tab), a Home page with pinned folders and recent files, back/forward/up history, breadcrumbs, an editable address bar, and name search.
- View menu with eight view styles (extra large, large, medium, and small icons, list, details, tiles, content), sorting by name, date modified, type, or size, Ctrl + mouse wheel icon sizes, compact view, and show/hide options for hidden items, file name extensions, item check boxes, the navigation pane, and the preview or details pane.
- File actions: open, new folder, new text document, rename, delete, copy, cut, paste, drag and drop to move (hold Ctrl to copy), copy as path, properties, preview pane, details pane, compress to ZIP, and extract ZIP. Right-click menus cover most of these actions; view styles and panes are in the View menu. Keyboard shortcuts follow Windows File Explorer for tabs, copy/cut/paste, new folder, properties, panes, search, address bar, arrow keys, and view styles.
- Settings: light/dark/auto theme, five accent colors, row density, single- or double-click to open, delete confirmation, and a reset button. The view, panes, sorting, Quick access pins, recent files, and show options are saved too.
- **Local AI (Ollama)** panel: pick a local model, select one file or folder, see exactly what text will be sent, then ask a question. Offline only; text sent is capped at 4000 characters by default.
- **Open folders in this app** (Windows desktop app only): a settings switch that makes double-clicked folders open here instead of Windows File Explorer. It saves your old registry values first and restores them when you turn it off.
- **Updates**: a Check for updates button in Settings downloads a small code package over HTTPS, checks its SHA-256 hash, installs it, and restarts the app.

## Requirements

- Windows 10 or 11 for the desktop app (the folder-opener switch is Windows only).
- To run from source: Node.js 20 or newer and npm.
- Optional AI panel: Ollama running locally at `http://127.0.0.1:11434` with at least one model (for example `ollama pull llama3.2`).

## Run from source

```bash
npm install
npm start
```

You can also double-click `Start File Explorer.vbs` (no terminal window) or `Start File Explorer.bat`. On a fresh copy without `node_modules`, the launcher runs `npm install` once in a console window, then opens the app.

To run the UI in a normal browser instead of an Electron window:

```bash
npm run start:web
```

Then open `http://127.0.0.1:3000`. The folder-opener switch and the update button work only in the desktop app.

## Build the Windows installer

On Windows:

```bash
npx electron-builder --win nsis
```

The installer is written to `dist/File-Explorer-Setup-<version>.exe`. It is not code-signed, so Windows may show an "unknown publisher" warning.

## Updates

When you press **Check for updates**, the app reads a small JSON feed (`latest.json`) hosted on a static site. The feed points to a zip of the app code and its SHA-256 hash.

Current feed URL: `https://file-explorer-updates-mhvz0c-preview.freebuff.site/latest.json` (set in `src/update.js`).

To publish a new version:

1. Make your code changes and keep the app version in `package.json` at the base version.
2. Build the package and feed files. Give a version higher than in `package.json`:

   ```bash
   node tools/make-update.js 1.5.0 "What changed in this version"
   ```

   This writes `release-feed/assets/file-explorer-1.5.0.zip` and `release-feed/assets/latest.json`.
3. Deploy `release-feed/` to a Cloudflare-style static host (`worker.js` uses `env.ASSETS.fetch`), or upload only `release-feed/assets/` to any static host and point `FILE_EXPLORER_UPDATE_URL` (or the default in `src/update.js`) at `https://your-host/latest.json`.

Limits: updates replace the app code that the loader starts (`src/`, `public/`, `electron/app.js`, and `package.json`). The update package also holds a copy of `electron/main.js`, but the installed loader ignores it. Changes to the stable loader (`electron/main.js`), the Electron runtime, or dependencies need a new installer. The update packages are hash-checked, not publisher-signed.

If you fork this project, use your own feed URL in `src/update.js`; the default one points to this project's site.

## Project structure

| Path | Purpose |
| --- | --- |
| `electron/main.js` | Stable launcher: starts the newest installed update, or the built-in code. |
| `electron/app.js` | Electron window shell, menu, local server startup, update wiring. |
| `src/fileLayer.js` | All file system work: list, open, rename, delete, mkdir, new text file, transfer, ZIP compress and extract, item info, preview, search, AI context, places, Windows folder-opener registry. |
| `src/bridge.js` | Thin action whitelist: one action calls one function. |
| `src/ai.js` | Ollama-only client: status, models, chat with clear errors. |
| `src/settings.js` | Saves UI settings and preferences to one JSON file. |
| `src/update.js` | Update check, zip extraction, hash check, install state. |
| `src/server.js` | Local HTTP server: static UI, `/api/health`, `/api/action`. |
| `public/` | UI: `index.html`, `style.css`, `app.js`. |
| `tools/make-update.js` | Builds an update package and `latest.json`. |
| `release-feed/` | Small static site for the update feed (worker, manifest, generated assets). |
| `build/icon.ico` | App icon. |

## Settings and environment variables

| Variable | Default | Effect |
| --- | --- | --- |
| `EXPLORER_ROOT` | home folder | Restricts navigation to this folder. Leave unset for free navigation across drives. |
| `AI_MAX_CONTEXT_CHARS` | `4000` | Maximum characters of file text sent to Ollama (minimum 200). |
| `OLLAMA_URL` | `http://127.0.0.1:11434` | Local Ollama server address. |
| `HOST` | `127.0.0.1` | Web server bind address (browser mode). The desktop app always uses `127.0.0.1` on a random port. |
| `PORT` | `3000` | Web server port (browser mode). |
| `FILE_EXPLORER_UPDATE_URL` | feed URL in `src/update.js` | Use another update feed (also handy for testing). |
| `FILE_EXPLORER_SETTINGS_FILE` | `%APPDATA%\file-explorer\settings.json` (desktop) or `~/.file-explorer-settings.json` (browser mode) | Use another path for the settings JSON file. |

UI settings, view mode, panes, sorting, Quick access pins, recent files, the AI panel switch, and the AI model are saved in a JSON file on your computer: `%APPDATA%\file-explorer\settings.json` in the desktop app, or `~/.file-explorer-settings.json` in browser mode. The UI also keeps a `localStorage` copy for the first paint and as a fallback. The desktop app starts a new local port on each run, so browser storage alone cannot keep settings between restarts.

## Notes and limits

- Delete removes items permanently. They do **not** go to the Recycle Bin. Delete confirmation is on by default. Undo (Ctrl+Z) is not included.
- Windows File Explorer features that this app does **not** include: Recycle Bin, OneDrive and other cloud sync, Gallery and phone photos, network browsing (you can still type a network path in the address bar if Windows can open it), Share, Open with, Send to, drive eject or format, RAR/7z/TAR archives, a separate new window (Ctrl+N), resizable columns, and full security or previous-versions tabs in Properties. The Home page has no cloud recommendations.
- ZIP: compress and extract work on `.zip` files only. Password-protected files, ZIP64 archives, and single archives over 256 MB are refused. Compressing stops at 20,000 items or 200 MB of input, so the app can extract every ZIP file it makes. Extract all creates a new folder next to the archive. If every entry sits in one top folder with the same name as the archive, the inside items go straight into that new folder.
- Preview pane: text shows the first 64 KB, images up to 6 MB, and other file types show a short message instead. Hidden items use the Windows hidden attribute (read with `attrib`); on other systems, names that start with a dot are hidden.
- The folder-opener switch writes per-user registry values under `HKCU\Software\Classes\Directory\shell\open\command` and `HKCU\Software\Classes\Drive\shell\open\command`. Old values are saved to `~/.file-explorer-handler.json` and restored when you turn the switch off.
- The browser download flow and Windows' "Show in folder" are controlled by the browser and `explorer.exe`; this app cannot redirect them.
- The search reads names only and skips folders such as `node_modules`, `.git`, and `$RECYCLE.BIN`. It has depth and result limits. Search works inside an open folder, not from the Home page.
- Paste does not replace items. If the target folder already has an item with the same name, paste stops with a message.
- AI requests go only to your local Ollama server. File text is sent only after you confirm the preview.

## License

No license file is included yet. Add one if you want others to reuse the code.
