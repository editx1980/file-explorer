(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- Icons (inline SVG) ----------
  const ICON_PATHS = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    forward: '<path d="M9 5l7 7-7 7"/>',
    up: '<path d="M12 19V6M6 12l6-6 6 6"/>',
    open: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h3.2c.6 0 1.2.2 1.6.7l1.2 1.3h6.9A2.6 2.6 0 0 1 21 9.6v1.4"/><path d="M3 9h18l-2.2 8.3A2.5 2.5 0 0 1 16.4 19H5.2A2.2 2.2 0 0 1 3 16.8V9z"/>',
    newFolder: '<path d="M3 6.5A2.5 2.5 0 0 1 5.5 4h3.6c.7 0 1.3.3 1.8.8l1.4 1.4h6.2A2.5 2.5 0 0 1 21 8.7v8.8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-11z"/><path d="M12 10v6M9 13h6"/>',
    rename: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="M13.5 6.5l3 3"/>',
    delete: '<path d="M4 7h16"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M6 7l1 12a2 2 0 0 0 2 1.8h6A2 2 0 0 0 17 19l1-12"/><path d="M10 11v5M14 11v5"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.9-3"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.9 3"/><path d="M20 20v-4h-4"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    folder: '<path fill="currentColor" stroke="none" d="M3 6.5A2.5 2.5 0 0 1 5.5 4h3.6c.7 0 1.3.3 1.8.8l1.4 1.4h6.2A2.5 2.5 0 0 1 21 8.7v8.8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-11z"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z"/><path d="M14 3v5h5"/>',
    home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/><path d="M9.5 21v-6h5v6"/>',
    desktop: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    documents: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    downloads: '<path d="M12 4v11"/><path d="M7.5 11.5L12 16l4.5-4.5"/><path d="M4 19h16"/>',
    pictures: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M4 17l5-5 4 4 2-2 5 5"/>',
    music: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
    videos: '<rect x="3" y="5" width="14" height="14" rx="2"/><path d="M17 10l4-2.5v9L17 14"/>',
    drive: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 15h18"/><circle cx="7.2" cy="17.2" r=".9" fill="currentColor" stroke="none"/><path d="M11 17.2h5"/>',
  };

  const FILLED_ICONS = new Set(['folder']);

  function icon(name, extraClass = '') {
    const fill = FILLED_ICONS.has(name) ? 'currentColor' : 'none';
    return `<svg class="ico ${extraClass}" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ''}</svg>`;
  }

  function injectStaticIcons() {
    document.querySelectorAll('[data-ico]').forEach((el) => {
      el.innerHTML = icon(el.dataset.ico) + (el.classList.contains('btn') && el.id === 'btnSettingsClose' ? '' : '');
    });
  }

  // ---------- Settings ----------
  const SETTINGS_KEY = 'explorerSettings';
  const DEFAULT_SETTINGS = {
    theme: 'auto',
    accent: 'blue',
    density: 'comfortable',
    clickOpen: 'double',
    confirmDelete: true,
  };

  // Saved preferences put into the page by the local server (window.__EXPLORER_PREFS__).
  const bootPrefs = (() => {
    const boot = window.__EXPLORER_PREFS__;
    return boot && boot.saved && boot.preferences ? boot.preferences : null;
  })();

  function loadSettings() {
    if (bootPrefs) return { ...DEFAULT_SETTINGS, ...bootPrefs.settings };
    try {
      const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
      return { ...DEFAULT_SETTINGS, ...raw };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function currentPreferences() {
    return {
      settings: { ...state.settings },
      view: state.view,
      aiEnabled: state.aiEnabled,
      aiModel: state.aiModel,
    };
  }

  // localStorage is only a cache. It gives the page a theme before the settings file
  // is read, and it is a fallback if the local server cannot save.
  function cacheSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
      localStorage.setItem('view', state.view);
      localStorage.setItem('aiEnabled', state.aiEnabled ? '1' : '0');
      if (state.aiModel) localStorage.setItem('aiModel', state.aiModel);
      else localStorage.removeItem('aiModel');
    } catch { /* Storage may be off. */ }
  }

  // Save to the settings file on the computer, so settings stay after a restart.
  // Sends run one at a time, so the last click always wins.
  let prefsSaveSeq = 0;
  let prefsSaveChain = Promise.resolve();
  function saveSettings(options = {}) {
    cacheSettings();
    const seq = ++prefsSaveSeq;
    const preferences = currentPreferences();
    const send = () => callAction('savePreferences', { preferences }).catch((err) => {
      if (seq === prefsSaveSeq && !options.quiet) {
        setStatus('Could not save settings: ' + (err && err.message ? err.message : 'unknown error'), true);
      }
    });
    const next = prefsSaveChain.then(send, send);
    prefsSaveChain = next;
    return next;
  }

  const PLACE_ICONS = {
    Home: 'home', Desktop: 'desktop', Documents: 'documents', Downloads: 'downloads',
    Pictures: 'pictures', Music: 'music', Videos: 'videos',
  };

  const state = {
    cwd: null,
    rel: '.',
    root: null,
    parent: null,
    crumbs: [],
    items: [],
    selection: new Set(),
    lastIndex: -1,
    sortKey: 'name',
    sortDir: 1,
    view: bootPrefs ? (bootPrefs.view === 'grid' ? 'grid' : 'list') : (localStorage.getItem('view') === 'grid' ? 'grid' : 'list'),
    query: '',
    searchItems: null,
    searchTruncated: false,
    aiEnabled: bootPrefs ? bootPrefs.aiEnabled !== false : localStorage.getItem('aiEnabled') !== '0',
    aiStatus: null,
    aiModel: bootPrefs ? (bootPrefs.aiModel || null) : (localStorage.getItem('aiModel') || null),
    aiTarget: null,
    aiTargetPath: null,
    aiMessages: [],
    maxContextChars: 4000,
    places: null,
    isWin: false,
    history: [],
    historyIndex: -1,
    editingPath: false,
    settings: loadSettings(),
  };

  let dragPaths = [];
  let searchTimer = null;
  let searchToken = 0;
  const darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function applySettings() {
    const s = state.settings;
    const dark = s.theme === 'dark' || (s.theme === 'auto' && darkQuery && darkQuery.matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.documentElement.dataset.accent = s.accent;
    document.body.classList.toggle('compact', s.density === 'compact');
    document.querySelectorAll('.seg[data-setting]').forEach((seg) => {
      const value = s[seg.dataset.setting];
      seg.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.value === value));
    });
    document.querySelectorAll('.swatch').forEach((sw) => sw.classList.toggle('active', sw.dataset.accent === s.accent));
    const confirm = $('setConfirmDelete');
    if (confirm) confirm.checked = !!s.confirmDelete;
  }

  function setSetting(key, value) {
    state.settings[key] = value;
    saveSettings();
    applySettings();
  }

  function openSettings() {
    $('settingsPop').hidden = false;
    $('btnSettings').setAttribute('aria-expanded', 'true');
    loadUpdateStatus();
  }

  function closeSettings() {
    $('settingsPop').hidden = true;
    $('btnSettings').setAttribute('aria-expanded', 'false');
  }

  function toggleSettings() {
    if ($('settingsPop').hidden) openSettings();
    else closeSettings();
  }

  // ---------- Updates ----------
  let updateBusy = false;
  let updateInfo = null;

  function showUpdateMsg(text, kind) {
    const el = $('updateMsg');
    if (!text) {
      el.hidden = true;
      el.textContent = '';
      el.className = 'update-msg';
      return;
    }
    el.hidden = false;
    el.textContent = text;
    el.className = 'update-msg' + (kind ? ' ' + kind : '');
  }

  async function loadUpdateStatus() {
    try {
      const st = await callAction('updateStatus', {});
      $('updateVersion').textContent = 'Version ' + st.version + (st.supported ? '' : ' · Updates work only in the desktop app.');
      if (!st.supported) {
        $('btnCheckUpdate').disabled = true;
        $('btnInstallUpdate').hidden = true;
        $('updateNotes').hidden = true;
      }
    } catch {
      $('updateVersion').textContent = 'Version unknown';
      $('btnCheckUpdate').disabled = true;
    }
  }

  async function checkForUpdates() {
    if (updateBusy) return;
    updateBusy = true;
    updateInfo = null;
    const btn = $('btnCheckUpdate');
    btn.disabled = true;
    btn.textContent = 'Checking…';
    $('btnInstallUpdate').hidden = true;
    $('updateNotes').hidden = true;
    showUpdateMsg('');
    try {
      const info = await callAction('checkUpdate', {});
      updateInfo = info;
      if (info.available) {
        $('updateNotes').hidden = false;
        $('updateNotes').textContent = info.notes
          ? 'What is new in ' + info.latestVersion + ':\n' + info.notes
          : 'Version ' + info.latestVersion + ' is ready to install.';
        const install = $('btnInstallUpdate');
        install.hidden = false;
        install.disabled = false;
        install.textContent = 'Update now';
        showUpdateMsg('New version ' + info.latestVersion + ' is available.', 'ok');
      } else {
        showUpdateMsg('You have the latest version (' + info.currentVersion + ').', 'ok');
      }
    } catch (err) {
      showUpdateMsg(err.message || 'The update check failed.', 'error');
    } finally {
      updateBusy = false;
      btn.disabled = false;
      btn.textContent = 'Check for updates';
    }
  }

  async function installUpdate() {
    if (updateBusy || !updateInfo) return;
    updateBusy = true;
    const check = $('btnCheckUpdate');
    const install = $('btnInstallUpdate');
    check.disabled = true;
    install.disabled = true;
    install.textContent = 'Downloading…';
    showUpdateMsg('Downloading version ' + updateInfo.latestVersion + '…');
    try {
      const res = await callAction('installUpdate', {});
      install.textContent = 'Restarting…';
      showUpdateMsg('Update ' + res.version + ' installed. The app will restart now.', 'ok');
      // If the app does not close (for example, the restart was blocked), tell the user what to do.
      setTimeout(() => {
        updateBusy = false;
        updateInfo = null;
        $('updateNotes').hidden = true;
        install.hidden = true;
        check.disabled = false;
        check.textContent = 'Check for updates';
        showUpdateMsg('Version ' + res.version + ' is installed. Close and open File Explorer to use it.', 'ok');
      }, 8000);
    } catch (err) {
      updateBusy = false;
      check.disabled = false;
      install.disabled = false;
      install.textContent = 'Update now';
      showUpdateMsg(err.message || 'The update failed.', 'error');
    }
  }

  // ---------- Thin client layer: one call per action, no file logic here ----------
  async function callAction(action, payload) {
    let res;
    try {
      res = await fetch('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, payload }),
      });
    } catch {
      throw new Error('Cannot reach the local server. Is it still running?');
    }
    let body;
    try {
      body = await res.json();
    } catch {
      throw new Error('Bad response from the local server');
    }
    if (!body.ok) {
      const err = new Error(body.error || 'Action failed');
      err.code = body.code || null;
      throw err;
    }
    return body.data;
  }

  // ---------- Helpers ----------
  function formatSize(bytes) {
    if (bytes == null) return '';
    if (bytes < 1024) return bytes + ' B';
    const units = ['KB', 'MB', 'GB', 'TB'];
    let v = bytes / 1024;
    let i = 0;
    while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
    return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + ' ' + units[i];
  }

  function formatDate(ms) {
    if (!ms) return '';
    const d = new Date(ms);
    const now = new Date();
    const sameDay = d.toDateString() === now.toDateString();
    if (sameDay) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return d.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' }) + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function setStatus(text, isError = false) {
    const el = $('statusText');
    el.textContent = text;
    el.className = isError ? 'error' : '';
  }

  function visibleItems() {
    const source = state.searchItems !== null ? state.searchItems : state.items;
    const dir = state.sortDir;
    const items = [...source];
    items.sort((a, b) => {
      if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
      let r;
      if (state.sortKey === 'name') r = a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
      else if (state.sortKey === 'size') r = (a.size || 0) - (b.size || 0);
      else r = (a.mtime || 0) - (b.mtime || 0);
      if (r === 0) r = a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
      return r * dir;
    });
    return items;
  }

  function selectedItems() {
    if (state.selection.size === 0) return [];
    const map = new Map();
    for (const it of state.items) map.set(it.path, it);
    if (state.searchItems !== null) for (const it of state.searchItems) map.set(it.path, it);
    return [...state.selection].map((p) => map.get(p)).filter(Boolean);
  }

  // Update selection visuals in place, so rows stay in the DOM and double-click keeps working.
  function syncSelectionClasses() {
    $('fileArea').querySelectorAll('.item').forEach((el) => {
      el.classList.toggle('selected', state.selection.has(el.dataset.path));
    });
  }

  function updateSelectionUi() {
    syncSelectionClasses();
    renderToolbar();
    renderStatus();
    renderAiTarget();
    renderAiControls();
  }

  function samePath(a, b) {
    if (!a || !b) return false;
    if (!state.isWin) return a === b;
    const norm = (p) => String(p).replace(/[\\/]+$/, '').replace(/\//g, '\\').toLowerCase() || '\\';
    return norm(a) === norm(b);
  }

  function renderHistoryButtons() {
    $('btnBack').disabled = state.historyIndex <= 0;
    $('btnForward').disabled = state.historyIndex >= state.history.length - 1;
  }

  function renderSidebar() {
    const box = $('sidebar');
    const p = state.places;
    if (!p) { box.innerHTML = ''; return; }
    const section = (title, items, fallbackIcon) => {
      if (!items.length) return '';
      const rows = items.map((it) => `<button class="sidebar-item" data-path="${esc(it.path)}" data-drop-path="${esc(it.path)}" title="${esc(it.path)}">`
        + `<span class="icon">${icon(PLACE_ICONS[it.name] || fallbackIcon)}</span>`
        + `<span class="label">${esc(it.name)}</span></button>`).join('');
      return `<div class="sidebar-title">${esc(title)}</div>${rows}`;
    };
    const note = p.restricted ? '<div class="sidebar-note">Navigation is limited to the start folder.</div>' : '';
    box.innerHTML = section('Quick access', p.quick, 'folder') + section('This PC', p.drives, 'drive') + note;
    renderSidebarCurrent();
  }

  function renderSidebarCurrent() {
    $('sidebar').querySelectorAll('.sidebar-item').forEach((el) => {
      el.classList.toggle('current', samePath(el.dataset.path, state.cwd));
    });
  }

  function folderDisplayName(dirPath) {
    const side = [...document.querySelectorAll('.sidebar-item')].find((el) => samePath(el.dataset.path, dirPath));
    if (side) return side.querySelector('.label').textContent;
    const crumb = [...document.querySelectorAll('.crumb')].find((el) => samePath(el.dataset.path, dirPath));
    if (crumb) return crumb.textContent;
    const parts = String(dirPath).split(/[\\/]/).filter(Boolean);
    return parts.length ? parts[parts.length - 1] : dirPath;
  }

  function enterAddressEdit() {
    if (state.editingPath) return;
    closeSettings();
    state.editingPath = true;
    $('breadcrumbs').hidden = true;
    const inp = $('pathInput');
    inp.hidden = false;
    inp.value = state.cwd || '';
    inp.focus();
    inp.select();
  }

  function exitAddressEdit() {
    if (!state.editingPath) return;
    state.editingPath = false;
    $('pathInput').hidden = true;
    $('breadcrumbs').hidden = false;
  }

  function navigateToAddress(raw) {
    let v = String(raw || '').trim();
    if (!v) return;
    if (v.length >= 2 && v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1).trim();
    if (!v) return;
    const isTilde = v === '~' || v.startsWith('~/') || v.startsWith('~\\');
    const driveOnly = /^[a-zA-Z]:$/.test(v);
    if (driveOnly) v += '\\';
    const isAbs = isTilde || driveOnly || /^[a-zA-Z]:[\\/]/.test(v) || /^[\\/]/.test(v);
    let target = v;
    if (!isAbs) {
      const base = state.cwd || '';
      const sep = base.endsWith('\\') || base.endsWith('/') ? '' : (state.isWin ? '\\' : '/');
      target = base + sep + v;
    }
    navigate(target);
  }

  // ---------- Modals ----------
  function closeModal() {
    $('modalRoot').innerHTML = '';
  }

  function alertModal(title, message) {
    return new Promise((resolve) => {
      $('modalRoot').innerHTML = `<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true">
        <h2>${esc(title)}</h2>
        <div class="modal-message">${esc(message)}</div>
        <div class="modal-actions" style="margin-top:14px"><button class="btn primary" id="modalOk">OK</button></div>
      </div></div>`;
      const ok = $('modalOk');
      ok.focus();
      const onKey = (e) => { if (e.key === 'Escape' || e.key === 'Enter') done(); };
      const done = () => { document.removeEventListener('keydown', onKey); closeModal(); resolve(); };
      ok.onclick = done;
      $('modalRoot').querySelector('.modal-backdrop').onclick = (e) => { if (e.target.classList.contains('modal-backdrop')) done(); };
      document.addEventListener('keydown', onKey);
    });
  }

  function promptModal({ title, label, value = '', confirmText = 'OK' }) {
    return new Promise((resolve) => {
      $('modalRoot').innerHTML = `<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true">
        <h2>${esc(title)}</h2>
        <label class="modal-label" for="modalInput">${esc(label)}</label>
        <input id="modalInput" class="modal-input" type="text" value="${esc(value)}" autocomplete="off">
        <div class="modal-actions" style="margin-top:14px">
          <button class="btn" id="modalCancel">Cancel</button>
          <button class="btn primary" id="modalOk">${esc(confirmText)}</button>
        </div>
      </div></div>`;
      const input = $('modalInput');
      input.focus();
      input.select();
      const done = (v) => { closeModal(); resolve(v); };
      $('modalCancel').onclick = () => done(null);
      $('modalOk').onclick = () => { const v = input.value.trim(); if (v) done(v); };
      input.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); $('modalOk').click(); } if (e.key === 'Escape') done(null); };
      $('modalRoot').querySelector('.modal-backdrop').onclick = (e) => { if (e.target.classList.contains('modal-backdrop')) done(null); };
    });
  }

  function confirmModal({ title, message, confirmText = 'OK', danger = false }) {
    return new Promise((resolve) => {
      $('modalRoot').innerHTML = `<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true">
        <h2>${esc(title)}</h2>
        <div class="modal-message">${esc(message)}</div>
        <div class="modal-actions" style="margin-top:14px">
          <button class="btn" id="modalCancel">Cancel</button>
          <button class="btn ${danger ? 'danger' : 'primary'}" id="modalOk">${esc(confirmText)}</button>
        </div>
      </div></div>`;
      const onKey = (e) => { if (e.key === 'Escape') done(false); };
      const done = (v) => { document.removeEventListener('keydown', onKey); closeModal(); resolve(v); };
      $('modalCancel').onclick = () => done(false);
      $('modalOk').onclick = () => done(true);
      $('modalOk').focus();
      document.addEventListener('keydown', onKey);
      $('modalRoot').querySelector('.modal-backdrop').onclick = (e) => { if (e.target.classList.contains('modal-backdrop')) done(false); };
    });
  }

  // ---------- Rendering ----------
  function render() {
    renderPath();
    renderToolbar();
    renderFiles();
    renderSearchInfo();
    renderStatus();
    renderAiTarget();
    renderAiControls();
  }

  function renderPath() {
    const nav = $('breadcrumbs');
    const parts = [];
    state.crumbs.forEach((c, i) => {
      const isLast = i === state.crumbs.length - 1;
      parts.push(`<button class="crumb${isLast ? ' current' : ''}" data-path="${esc(c.path)}" data-drop-path="${i < state.crumbs.length - 1 ? esc(c.path) : ''}" title="${esc(c.path)}">${esc(c.name)}</button>`);
      if (!isLast) parts.push('<span class="crumb-sep">›</span>');
    });
    nav.innerHTML = parts.join('');
    $('addressBox').title = state.cwd || '';
    const up = $('btnUp');
    up.disabled = !state.parent;
    up.dataset.dropPath = state.parent || '';
    const name = state.crumbs.length ? state.crumbs[state.crumbs.length - 1].name : 'File Explorer';
    document.title = name + ' - File Explorer';
    renderHistoryButtons();
    renderSidebarCurrent();
  }

  function renderToolbar() {
    const sel = selectedItems();
    $('btnOpen').disabled = sel.length !== 1;
    $('btnRename').disabled = sel.length !== 1;
    $('btnDelete').disabled = sel.length === 0;
    $('btnOpenLabel').textContent = sel.length === 1 && sel[0].isDir ? 'Open folder' : 'Open';
    $('sortKey').value = state.sortKey;
    $('btnSortDir').textContent = state.sortDir === 1
      ? (state.sortKey === 'name' ? 'A→Z' : '↑ Asc')
      : (state.sortKey === 'name' ? 'Z→A' : '↓ Desc');
    $('btnView').textContent = state.view === 'list' ? '▦' : '☰';
    $('btnView').title = state.view === 'list' ? 'Switch to icon view' : 'Switch to list view';
  }

  function itemRowHtml(item, index) {
    const sel = state.selection.has(item.path) ? ' selected' : '';
    const ico = item.isDir ? icon('folder', 'ico-folder') : icon('file', 'ico-file');
    if (state.view === 'grid') {
      const rel = state.searchItems !== null ? `<span class="rel" title="${esc(item.rel)}">${esc(item.rel)}</span>` : '';
      return `<div class="item${sel}${item.isDir ? ' is-dir' : ''}" data-path="${esc(item.path)}" data-index="${index}" data-dir="${item.isDir}" draggable="true" title="${esc(item.name)}">
        <span class="icon">${ico}</span>
        <span class="name">${esc(item.name)}</span>${rel}
      </div>`;
    }
    const rel = state.searchItems !== null ? `<span class="rel" title="${esc(item.rel)}">${esc(item.rel)}</span>` : '';
    return `<div class="row item${sel}${item.isDir ? ' is-dir' : ''}" data-path="${esc(item.path)}" data-index="${index}" data-dir="${item.isDir}" draggable="true">
      <div class="c-name"><span class="icon">${ico}</span><span class="name" title="${esc(item.name)}">${esc(item.name)}</span>${rel}</div>
      <div class="c-size">${item.isDir || item.size == null ? '' : esc(formatSize(item.size))}</div>
      <div class="c-date">${esc(formatDate(item.mtime))}</div>
    </div>`;
  }

  function renderFiles() {
    const area = $('fileArea');
    area.className = 'file-area ' + (state.view === 'grid' ? 'grid-view' : 'list-view');
    const items = visibleItems();
    if (items.length === 0) {
      const msg = state.searchItems !== null
        ? 'No files or folders match "' + esc(state.query) + '".'
        : 'This folder is empty.';
      area.innerHTML = `<div class="empty-state">${icon('folder')}<div>${msg}</div></div>`;
      return;
    }
    if (state.view === 'grid') {
      area.innerHTML = items.map(itemRowHtml).join('');
    } else {
      const arrow = (key) => (state.sortKey === key ? (state.sortDir === 1 ? ' ▲' : ' ▼') : '');
      area.innerHTML = `<div class="row head">`
        + `<div class="c-name c-sort" data-sort="name">Name${arrow('name')}</div>`
        + `<div class="c-size c-sort" data-sort="size">Size${arrow('size')}</div>`
        + `<div class="c-date c-sort" data-sort="mtime">Modified${arrow('mtime')}</div></div>`
        + items.map(itemRowHtml).join('');
    }
  }

  function renderSearchInfo() {
    const el = $('searchInfo');
    if (state.searchItems === null) {
      el.hidden = true;
      el.innerHTML = '';
      return;
    }
    el.hidden = false;
    const n = state.searchItems.length;
    el.innerHTML = `<span>Search results for <strong>${esc(state.query)}</strong> in <strong>${esc(state.rel)}</strong>: ${n} found${state.searchTruncated ? ' (showing the first ' + n + ' matches)' : ''}</span>
      <span class="spacer"></span><button class="btn small" id="btnClearSearch">Clear search</button>`;
    $('btnClearSearch').onclick = clearSearch;
  }

  function renderStatus() {
    if (!state.cwd) return;
    const n = state.items.length;
    const sel = state.selection.size;
    const total = visibleItems().length;
    let text = state.searchItems !== null ? total + ' search result(s)' : n + ' item(s)';
    if (sel > 0) text += ' · ' + sel + ' selected';
    setStatus(text);
  }

  // ---------- File actions (each calls one bridge action) ----------
  async function loadFolder(path, { keepSearch = false } = {}) {
    const data = await callAction('list', { path });
    exitAddressEdit();
    state.cwd = data.path;
    state.rel = data.rel;
    state.root = data.root;
    state.parent = data.parent;
    state.crumbs = data.crumbs;
    state.items = data.items;
    state.selection.clear();
    state.lastIndex = -1;
    if (!keepSearch) {
      state.searchItems = null;
      state.query = '';
      state.searchTruncated = false;
      $('searchInput').value = '';
    }
    render();
  }

  async function navigate(path) {
    closeSettings();
    try {
      await loadFolder(path);
    } catch (err) {
      await alertModal('Cannot open folder', err.message);
      return;
    }
    const cur = state.history[state.historyIndex];
    if (!samePath(cur, state.cwd)) {
      state.history = state.history.slice(0, state.historyIndex + 1);
      state.history.push(state.cwd);
      state.historyIndex = state.history.length - 1;
    }
    renderHistoryButtons();
  }

  async function goHistory(delta) {
    const idx = state.historyIndex + delta;
    if (idx < 0 || idx >= state.history.length) return;
    try {
      await loadFolder(state.history[idx]);
      state.historyIndex = idx;
      renderHistoryButtons();
    } catch (err) {
      await alertModal('Cannot open folder', err.message);
    }
  }

  async function refresh() {
    try {
      if (state.searchItems !== null) {
        await loadFolder(state.cwd || state.root, { keepSearch: true });
        await runSearch(state.query);
      } else {
        await loadFolder(state.cwd || state.root);
      }
    } catch (err) {
      await alertModal('Cannot refresh', err.message);
    }
  }

  async function openItem(item) {
    if (item.isDir) { await navigate(item.path); return; }
    try {
      await callAction('open', { path: item.path });
      setStatus('Opened "' + item.name + '" with the default app.');
    } catch (err) {
      await alertModal('Cannot open file', err.message);
    }
  }

  async function openSelected() {
    const sel = selectedItems();
    if (sel.length !== 1) return;
    await openItem(sel[0]);
  }

  async function newFolder() {
    const name = await promptModal({ title: 'New folder', label: 'Folder name', value: '', confirmText: 'Create' });
    if (!name) return;
    try {
      await callAction('mkdir', { path: state.cwd, name });
      await refresh();
      setStatus('Created folder "' + name + '".');
    } catch (err) {
      await alertModal('Cannot create folder', err.message);
    }
  }

  async function renameSelected() {
    const sel = selectedItems();
    if (sel.length !== 1) return;
    const item = sel[0];
    const newName = await promptModal({ title: 'Rename', label: 'New name for "' + item.name + '"', value: item.name, confirmText: 'Rename' });
    if (!newName || newName === item.name) return;
    try {
      const res = await callAction('rename', { path: item.path, newName });
      await refresh();
      setStatus('Renamed to "' + newName + '".');
      if (res && state.items.some((i) => i.path === res.path)) {
        state.selection = new Set([res.path]);
        render();
      }
    } catch (err) {
      await alertModal('Cannot rename', err.message);
    }
  }

  async function deleteSelected() {
    const sel = selectedItems();
    if (sel.length === 0) return;
    if (state.settings.confirmDelete) {
      const names = sel.map((i) => (i.isDir ? i.name + '/' : i.name));
      const ok = await confirmModal({
        title: 'Delete ' + sel.length + ' item(s)?',
        message: 'This cannot be undone.\n\n' + names.join('\n'),
        confirmText: 'Delete',
        danger: true,
      });
      if (!ok) return;
    }
    try {
      await callAction('delete', { paths: sel.map((i) => i.path) });
      await refresh();
      setStatus('Deleted ' + sel.length + ' item(s).');
    } catch (err) {
      await alertModal('Cannot delete', err.message);
    }
  }

  // ---------- Search ----------
  function clearSearch() {
    searchToken++;
    state.searchItems = null;
    state.query = '';
    state.searchTruncated = false;
    $('searchInput').value = '';
    state.selection.clear();
    state.lastIndex = -1;
    render();
  }

  async function runSearch(query) {
    const token = ++searchToken;
    try {
      const res = await callAction('search', { path: state.cwd, query });
      if (token !== searchToken) return;
      state.searchItems = res.items;
      state.searchTruncated = res.truncated;
      state.selection.clear();
      state.lastIndex = -1;
      render();
    } catch (err) {
      if (token === searchToken) setStatus('Search failed: ' + err.message, true);
    }
  }

  function onSearchInput() {
    clearTimeout(searchTimer);
    const q = $('searchInput').value.trim();
    if (!q) {
      clearSearch();
      return;
    }
    state.query = q;
    searchTimer = setTimeout(() => runSearch(q), 180);
  }

  // ---------- Drag and drop (move by default, Ctrl/Cmd/Alt = copy) ----------
  function clearDropHints() {
    document.querySelectorAll('.drop-target').forEach((el) => el.classList.remove('drop-target'));
  }

  async function doTransfer(targetDir, e) {
    e.preventDefault();
    e.stopPropagation();
    const sources = dragPaths.slice();
    dragPaths = [];
    clearDropHints();
    if (!sources.length || !targetDir) return;
    const copy = e.ctrlKey || e.metaKey || e.altKey;
    const mode = copy ? 'copy' : 'move';
    try {
      const res = await callAction('transfer', { sources, targetDir, mode });
      const count = res.results.length;
      if (count === 0) {
        setStatus(mode === 'move' ? 'Items are already in that folder.' : 'Nothing copied.');
        return;
      }
      state.selection.clear();
      await refresh();
      setStatus((mode === 'move' ? 'Moved ' : 'Copied ') + count + ' item(s) to "' + folderDisplayName(targetDir) + '".');
    } catch (err) {
      await alertModal('Cannot ' + mode + ' items', err.message);
    }
  }

  function dropTargetElement(el) {
    if (!el || !el.closest) return null;
    return el.closest('.item[data-dir="true"]')
      || el.closest('.crumb[data-drop-path]')
      || el.closest('.sidebar-item[data-drop-path]')
      || el.closest('#btnUp');
  }

  function dropTargetPath(el) {
    const t = dropTargetElement(el);
    if (!t) return null;
    if (t.classList.contains('item')) return t.dataset.path;
    return t.dataset.dropPath || null;
  }

  // ---------- AI panel ----------
  function setAiAlert(message) {
    const el = $('aiAlert');
    if (!message) {
      el.hidden = true;
      el.textContent = '';
    } else {
      el.hidden = false;
      el.textContent = message;
    }
  }

  function renderAiMessages() {
    const box = $('aiMessages');
    if (state.aiMessages.length === 0) {
      const target = state.aiTarget;
      box.innerHTML = `<div class="ai-empty">${target
        ? 'Ask a question about <strong>' + esc(target.name) + '</strong>. Before any file text is sent, you will see exactly what is sent and can cancel.'
        : 'Select one file or folder, then ask a question about it. Before any file text is sent, you will see exactly what is sent and can cancel.'}</div>`;
      return;
    }
    box.innerHTML = state.aiMessages.map((m) => {
      if (m.role === 'user') {
        return `<div class="msg user">${esc(m.text)}${m.note ? `<div class="msg-meta">${esc(m.note)}</div>` : ''}</div>`;
      }
      if (m.role === 'error') {
        return `<div class="msg error">${esc(m.text)}</div>`;
      }
      return `<div class="msg assistant${m.pending ? ' pending' : ''}">${esc(m.text)}${m.model ? `<div class="msg-meta">Model: ${esc(m.model)}</div>` : ''}</div>`;
    }).join('');
    box.scrollTop = box.scrollHeight;
  }

  function setAiTarget(target) {
    const p = target ? target.path : null;
    if (state.aiTargetPath !== p) {
      state.aiTargetPath = p;
      state.aiTarget = target;
      state.aiMessages = [];
      renderAiMessages();
    } else {
      state.aiTarget = target;
    }
  }

  function renderAiTarget() {
    const line = $('aiTargetLine');
    const sel = selectedItems();
    if (sel.length === 1) {
      line.innerHTML = 'About: <strong>' + esc(sel[0].name) + '</strong> ' + (sel[0].isDir ? '(folder)' : '(file)');
      setAiTarget(sel[0]);
    } else if (sel.length > 1) {
      line.textContent = sel.length + ' items selected. Select one file or folder.';
      setAiTarget(null);
    } else {
      line.textContent = 'Select one file or folder.';
      setAiTarget(null);
    }
  }

  function renderAiControls() {
    const ready = !!(state.aiStatus && state.aiStatus.ok);
    $('aiModel').disabled = !ready;
    $('aiQuestion').disabled = !ready;
    $('btnAiSend').disabled = !ready;
    $('btnAiRecheck').disabled = false;
  }

  async function aiCheck() {
    state.aiStatus = null;
    $('aiModelLine').textContent = 'Checking…';
    setAiAlert(null);
    renderAiControls();
    try {
      const st = await callAction('aiStatus', {});
      state.aiStatus = st;
      if (!st.ok) {
        $('aiModel').innerHTML = '';
        $('aiModelLine').textContent = 'Not ready';
        setAiAlert(st.message || 'Ollama is not ready.');
        renderAiControls();
        return;
      }
      if (!state.aiModel || !st.models.includes(state.aiModel)) {
        state.aiModel = st.models[0];
        saveSettings();
      }
      $('aiModel').innerHTML = st.models.map((m) => `<option value="${esc(m)}"${m === state.aiModel ? ' selected' : ''}>${esc(m)}</option>`).join('');
      $('aiModelLine').textContent = 'Model: ' + state.aiModel;
      setAiAlert(null);
      renderAiControls();
    } catch (err) {
      state.aiStatus = { ok: false };
      $('aiModel').innerHTML = '';
      $('aiModelLine').textContent = 'Not ready';
      setAiAlert(err.message);
      renderAiControls();
    }
  }

  function applyAiEnabled() {
    $('aiToggle').checked = state.aiEnabled;
    $('aiPanel').hidden = !state.aiEnabled;
    if (state.aiEnabled) aiCheck();
  }

  function aiConfirmModal(ctx) {
    return new Promise((resolve) => {
      const facts = [ctx.rel, ctx.kind === 'folder' ? 'folder' : 'file'];
      if (ctx.kind === 'file' && ctx.totalBytes != null) facts.push(formatSize(ctx.totalBytes));
      if (ctx.kind === 'folder' && ctx.totalItems != null) facts.push(ctx.totalItems + ' items');
      let note;
      if (ctx.binary) note = 'This is a binary file. No text content will be sent. Only the file name and your question go to the local model.';
      else if (ctx.truncated) note = 'Only the first part is sent to keep the request small.';
      else note = 'The text below is sent to the local model, together with your question.';
      const body = ctx.binary ? '(no text content)' : (ctx.sentText || '(no text content)');
      const previewLabel = ctx.binary ? 'No file content will be sent' : 'Content that will be sent (' + (ctx.sentText || '').length + ' of ' + state.maxContextChars + ' max characters):';
      $('modalRoot').innerHTML = `<div class="modal-backdrop"><div class="modal wide" role="dialog" aria-modal="true">
        <h2>Send file content to Local AI?</h2>
        <div class="modal-meta">${esc(facts.join(' · '))}</div>
        <p class="modal-note">${esc(note)}</p>
        <div class="modal-sub">${esc(previewLabel)}</div>
        <pre class="sent-preview">${esc(body)}</pre>
        <div class="modal-actions">
          <button class="btn" id="modalCancel">Cancel</button>
          <button class="btn primary" id="modalOk">Send to Ollama</button>
        </div>
      </div></div>`;
      const onKey = (e) => { if (e.key === 'Escape') done(false); };
      const done = (v) => { document.removeEventListener('keydown', onKey); closeModal(); resolve(v); };
      $('modalCancel').onclick = () => done(false);
      $('modalOk').onclick = () => done(true);
      $('modalOk').focus();
      document.addEventListener('keydown', onKey);
      $('modalRoot').querySelector('.modal-backdrop').onclick = (e) => { if (e.target.classList.contains('modal-backdrop')) done(false); };
    });
  }

  async function onAiAsk(e) {
    e.preventDefault();
    const question = $('aiQuestion').value.trim();
    if (!question) return;
    if (!state.aiStatus || !state.aiStatus.ok) {
      await aiCheck();
      if (!state.aiStatus || !state.aiStatus.ok) return;
    }
    const target = state.aiTarget;
    if (!target) {
      setAiAlert('Select one file or folder first.');
      return;
    }
    setAiAlert(null);
    const btn = $('btnAiSend');
    btn.disabled = true;
    try {
      let ctx;
      try {
        ctx = await callAction('aiContext', { path: target.path });
      } catch (err) {
        setAiAlert(err.message);
        return;
      }
      const ok = await aiConfirmModal(ctx);
      if (!ok) return;
      const model = $('aiModel').value || state.aiModel;
      const contextText = ctx.binary ? '' : (ctx.sentText || '');
      const note = ctx.binary
        ? 'Sent: file name only (binary file).'
        : 'Sent: ' + contextText.length + ' characters from ' + ctx.rel + (ctx.truncated ? ' (first part only)' : '');
      state.aiMessages.push({ role: 'user', text: question, note });
      state.aiMessages.push({ role: 'assistant', text: 'Thinking…', pending: true });
      renderAiMessages();
      $('aiQuestion').value = '';
      btn.textContent = 'Thinking…';
      btn.disabled = true;
      try {
        const res = await callAction('aiChat', {
          model,
          question,
          contextText,
          contextLabel: ctx.rel + (ctx.kind === 'folder' ? ' (folder listing)' : ctx.binary ? ' (binary file)' : ''),
        });
        state.aiMessages.pop();
        state.aiMessages.push({ role: 'assistant', text: res.answer, model: res.model });
      } catch (err) {
        state.aiMessages.pop();
        state.aiMessages.push({ role: 'error', text: err.message });
        if (err.code === 'OLLAMA_OFF' || err.code === 'NO_MODEL') aiCheck();
      }
      renderAiMessages();
    } finally {
      btn.textContent = 'Ask';
      renderAiControls();
    }
  }

  // ---------- Event wiring ----------
  function bindEvents() {
    $('btnBack').onclick = () => goHistory(-1);
    $('btnForward').onclick = () => goHistory(1);
    $('btnUp').onclick = () => { if (state.parent) navigate(state.parent); };

    $('addressBox').addEventListener('click', (e) => {
      if (e.target.closest('.crumb')) return;
      enterAddressEdit();
    });
    $('pathInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const value = $('pathInput').value;
        exitAddressEdit();
        $('pathInput').blur();
        navigateToAddress(value);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        exitAddressEdit();
        $('pathInput').blur();
      }
    });
    $('pathInput').addEventListener('blur', () => { exitAddressEdit(); });

    $('sidebar').addEventListener('click', (e) => {
      const item = e.target.closest('.sidebar-item');
      if (item && item.dataset.path) navigate(item.dataset.path);
    });

    $('btnOpen').onclick = openSelected;
    $('btnNewFolder').onclick = newFolder;
    $('btnRename').onclick = renameSelected;
    $('btnDelete').onclick = deleteSelected;
    $('btnRefresh').onclick = refresh;

    $('breadcrumbs').addEventListener('click', (e) => {
      const crumb = e.target.closest('.crumb');
      if (crumb) navigate(crumb.dataset.path);
    });

    $('searchInput').addEventListener('input', onSearchInput);

    $('sortKey').addEventListener('change', () => {
      state.sortKey = $('sortKey').value;
      render();
    });
    $('btnSortDir').onclick = () => {
      state.sortDir = state.sortDir === 1 ? -1 : 1;
      render();
    };
    $('btnView').onclick = () => {
      state.view = state.view === 'list' ? 'grid' : 'list';
      saveSettings();
      render();
    };

    // Settings
    $('btnSettings').onclick = (e) => { e.stopPropagation(); toggleSettings(); };
    $('btnSettingsClose').onclick = () => closeSettings();
    $('settingsPop').addEventListener('click', (e) => {
      const segBtn = e.target.closest('.seg[data-setting] button');
      if (segBtn) {
        setSetting(segBtn.parentElement.dataset.setting, segBtn.dataset.value);
        return;
      }
      const sw = e.target.closest('.swatch');
      if (sw) {
        setSetting('accent', sw.dataset.accent);
      }
    });
    $('setConfirmDelete').addEventListener('change', () => {
      setSetting('confirmDelete', $('setConfirmDelete').checked);
    });
    $('btnCheckUpdate').onclick = checkForUpdates;
    $('btnInstallUpdate').onclick = installUpdate;
    $('setFolderHandler').addEventListener('change', async () => {
      const box = $('setFolderHandler');
      const want = box.checked;
      box.disabled = true;
      try {
        const res = await callAction('setFolderHandler', { enabled: want });
        box.checked = !!res.enabled;
        setStatus(res.enabled ? 'Folders now open in this app.' : 'Folders now open in Windows File Explorer.');
      } catch (err) {
        box.checked = !want;
        await alertModal('Cannot change folder opener', err.message || 'The change failed.');
      } finally {
        box.disabled = false;
      }
    });
    $('btnSettingsReset').onclick = () => {
      state.settings = { ...DEFAULT_SETTINGS };
      saveSettings();
      applySettings();
    };
    document.addEventListener('click', (e) => {
      if ($('settingsPop').hidden) return;
      if (e.target.closest('#settingsPop') || e.target.closest('#btnSettings')) return;
      closeSettings();
    });

    // File area clicks
    $('fileArea').addEventListener('click', (e) => {
      const sortCell = e.target.closest('.c-sort');
      if (sortCell) {
        const key = sortCell.dataset.sort;
        if (state.sortKey === key) state.sortDir = -state.sortDir;
        else { state.sortKey = key; state.sortDir = 1; }
        render();
        return;
      }
      const row = e.target.closest('.item');
      if (!row) {
        if (state.selection.size) {
          state.selection.clear();
          state.lastIndex = -1;
          updateSelectionUi();
        }
        return;
      }
      const items = visibleItems();
      const index = Number(row.dataset.index);
      const item = items[index];
      if (!item) return;
      if (e.shiftKey && state.lastIndex >= 0) {
        const [a, b] = state.lastIndex < index ? [state.lastIndex, index] : [index, state.lastIndex];
        for (let i = a; i <= b; i++) state.selection.add(items[i].path);
      } else if (e.ctrlKey || e.metaKey) {
        if (state.selection.has(item.path)) state.selection.delete(item.path);
        else state.selection.add(item.path);
        state.lastIndex = index;
      } else {
        state.selection = new Set([item.path]);
        state.lastIndex = index;
      }
      updateSelectionUi();
      if (state.settings.clickOpen === 'single' && !e.shiftKey && !(e.ctrlKey || e.metaKey) && !e.altKey) {
        openItem(item);
      }
    });

    $('fileArea').addEventListener('dblclick', (e) => {
      if (state.settings.clickOpen !== 'double') return;
      const row = e.target.closest('.item');
      if (!row) return;
      const items = visibleItems();
      const item = items[Number(row.dataset.index)];
      if (!item) return;
      if (item.isDir) navigate(item.path);
      else openItem(item);
    });

    // Keyboard shortcuts (like the built-in File Explorer)
    document.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ($('modalRoot').innerHTML) return;
      if (e.key === 'Escape' && !$('settingsPop').hidden) { closeSettings(); return; }
      if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); goHistory(-1); return; }
      if (e.altKey && e.key === 'ArrowRight') { e.preventDefault(); goHistory(1); return; }
      if (e.altKey && e.key === 'ArrowUp') { e.preventDefault(); if (state.parent) navigate(state.parent); return; }
      if ((e.altKey && (e.key === 'd' || e.key === 'D')) || (e.ctrlKey && (e.key === 'l' || e.key === 'L'))) { e.preventDefault(); enterAddressEdit(); return; }
      if (e.key === 'F5') { e.preventDefault(); refresh(); return; }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'a' || e.key === 'A')) {
        e.preventDefault();
        const items = visibleItems();
        state.selection = new Set(items.map((i) => i.path));
        state.lastIndex = items.length - 1;
        updateSelectionUi();
        return;
      }
      if (e.key === 'F2' && state.selection.size === 1) { e.preventDefault(); renameSelected(); }
      if (e.key === 'Delete' && state.selection.size > 0) { e.preventDefault(); deleteSelected(); }
      if (e.key === 'Enter' && state.selection.size === 1) { e.preventDefault(); openSelected(); }
      if (e.key === 'Backspace') { e.preventDefault(); goHistory(-1); }
    });

    // Drag and drop: item rows are drag sources, folders / breadcrumbs / sidebar / Up are drop targets
    const area = $('fileArea');
    area.addEventListener('dragstart', (e) => {
      const row = e.target.closest('.item');
      if (!row) return;
      const path = row.dataset.path;
      if (!state.selection.has(path)) {
        state.selection = new Set([path]);
        state.lastIndex = Number(row.dataset.index);
        updateSelectionUi();
      }
      dragPaths = [...state.selection];
      e.dataTransfer.effectAllowed = 'copyMove';
      e.dataTransfer.setData('text/plain', dragPaths.join('\n'));
    });
    area.addEventListener('dragend', () => {
      dragPaths = [];
      clearDropHints();
    });

    const top = document.querySelector('.topbar');
    const onDragOver = (e) => {
      if (!dragPaths.length) return;
      const t = dropTargetPath(e.target);
      if (!t) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = (e.ctrlKey || e.metaKey || e.altKey) ? 'copy' : 'move';
      if (!e.target.closest('.drop-target')) {
        clearDropHints();
        const el = dropTargetElement(e.target);
        if (el) el.classList.add('drop-target');
      }
    };
    const onDrop = (e) => {
      if (!dragPaths.length) return;
      const t = dropTargetPath(e.target);
      if (!t) return;
      doTransfer(t, e);
    };
    area.addEventListener('dragover', onDragOver);
    area.addEventListener('drop', onDrop);
    top.addEventListener('dragover', onDragOver);
    top.addEventListener('drop', onDrop);
    $('sidebar').addEventListener('dragover', onDragOver);
    $('sidebar').addEventListener('drop', onDrop);
    $('sidebar').addEventListener('dragleave', (e) => {
      if (!$('sidebar').contains(e.relatedTarget)) clearDropHints();
    });
    top.addEventListener('dragleave', (e) => {
      if (!top.contains(e.relatedTarget)) clearDropHints();
    });
    area.addEventListener('dragleave', (e) => {
      if (!area.contains(e.relatedTarget)) clearDropHints();
    });

    // AI panel
    $('aiToggle').addEventListener('change', () => {
      state.aiEnabled = $('aiToggle').checked;
      applyAiEnabled();
      saveSettings();
    });
    $('btnAiRecheck').onclick = aiCheck;
    $('aiModel').addEventListener('change', () => {
      state.aiModel = $('aiModel').value;
      saveSettings();
      $('aiModelLine').textContent = 'Model: ' + state.aiModel;
    });
    $('aiForm').addEventListener('submit', onAiAsk);
  }

  // ---------- Start ----------
  async function start() {
    injectStaticIcons();
    applySettings();
    if (darkQuery) darkQuery.addEventListener('change', () => { if (state.settings.theme === 'auto') applySettings(); });
    bindEvents();
    $('aiToggle').checked = state.aiEnabled;
    $('aiPanel').hidden = !state.aiEnabled;
    renderAiMessages();
    // First run with the settings file: save the old localStorage values (browser mode)
    // or write the file with defaults, so later changes have a file to update.
    if (!bootPrefs) await saveSettings({ quiet: true });
    let health;
    try {
      health = await fetch('/api/health').then((r) => r.json());
      if (health && health.maxContextChars) state.maxContextChars = health.maxContextChars;
    } catch (err) {
      await alertModal('Cannot start File Explorer', err.message || 'The local server did not answer.');
      return;
    }
    try {
      const places = await callAction('places', {});
      state.places = places;
      state.isWin = !!places.win32;
      renderSidebar();
    } catch {
      state.places = null;
    }
    try {
      const handler = await callAction('folderHandlerStatus', {});
      if (handler && handler.supported) {
        $('handlerRow').hidden = false;
        $('setFolderHandler').checked = !!handler.enabled;
      }
    } catch {
      // Browser mode or another OS: the option stays hidden.
    }
    // A folder path in the URL comes from Windows opening a folder with this app.
    const launchPath = new URLSearchParams(location.search).get('path');
    if (launchPath) {
      await navigate(launchPath);
      if (!state.cwd) await navigate(health && health.root ? health.root : undefined);
    } else {
      await navigate(health && health.root ? health.root : undefined);
    }
    if (state.aiEnabled) aiCheck();
  }

  start();
})();
