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
    cut: '<circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8.1 15.9L18 6M15.9 15.9L6 6"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    paste: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4.5h6a1 1 0 0 1 1 1V7H8V5.5a1 1 0 0 1 1-1z"/><path d="M9 12h6M9 16h6"/>',
    view: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/>',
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
    chevronDown: '<path d="M6 9l6 6 6-6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    sparkles: '<path d="M11 3.5l1.7 4.4 4.4 1.7-4.4 1.7L11 15.7 9.3 11.3 4.9 9.6l4.4-1.7z"/><path d="M18 14l.9 2.2 2.2.9-2.2.9L18 20.2l-.9-2.2-2.2-.9 2.2-.9z"/>',
    send: '<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    archive: '<path d="M4 8.5L12 4l8 4.5v7L12 20l-8-4.5v-7z"/><path d="M4 8.5l8 4.5 8-4.5"/><path d="M12 13v7"/>',
    code: '<path d="M8.5 8L4.5 12l4 4"/><path d="M15.5 8l4 4-4 4"/><path d="M13.5 6l-3 12"/>',
    app: '<rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><rect x="13" y="13" width="7" height="7" rx="1.6"/>',
    pdf: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z"/><path d="M14 3v5h5"/><path d="M8.5 13h7M8.5 16.5h5"/>',
    sheet: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M3.5 10h17M3.5 14.5h17M9.5 5v14"/>',
  };

  const FILLED_ICONS = new Set(['folder']);

  function icon(name, extraClass = '') {
    const fill = FILLED_ICONS.has(name) ? 'currentColor' : 'none';
    return `<svg class="ico ${extraClass}" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ''}</svg>`;
  }

  function injectStaticIcons() {
    document.querySelectorAll('[data-ico]').forEach((el) => {
      el.innerHTML = icon(el.dataset.ico);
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
    showHidden: false,
    showExtensions: true,
    checkBoxes: false,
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
      pane: state.pane,
      aiEnabled: state.aiEnabled,
      aiModel: state.aiModel,
      pins: state.pins.slice(0, 40),
      recent: state.recent.slice(0, 12),
      sortKey: state.sortKey,
      sortDir: state.sortDir,
      navPane: state.navPane,
    };
  }

  // localStorage is only a cache. It gives the page a theme before the settings file
  // is read, and it is a fallback if the local server cannot save.
  function cacheSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
      localStorage.setItem('view', state.view);
      localStorage.setItem('pane', state.pane);
      localStorage.setItem('sortKey', state.sortKey);
      localStorage.setItem('sortDir', String(state.sortDir));
      localStorage.setItem('navPane', state.navPane ? '1' : '0');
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
  const PLACE_TONES = {
    Home: 'accent', Desktop: 'blue', Documents: 'indigo', Downloads: 'emerald',
    Pictures: 'rose', Music: 'purple', Videos: 'orange', folder: 'amber', drive: 'slate',
  };

  // File type groups. Each group gets its own icon and color tile.
  const CAT_ICON = {
    folder: 'folder', image: 'pictures', doc: 'documents', pdf: 'pdf', archive: 'archive',
    audio: 'music', video: 'videos', code: 'code', app: 'app', sheet: 'sheet', file: 'file',
  };
  const EXT_CATS = {
    image: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'ico', 'avif', 'tif', 'tiff'],
    pdf: ['pdf'],
    archive: ['zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz'],
    audio: ['mp3', 'wav', 'flac', 'ogg', 'm4a', 'aac', 'wma'],
    video: ['mp4', 'mkv', 'mov', 'avi', 'webm', 'wmv', 'm4v'],
    code: ['js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'json', 'html', 'htm', 'css', 'scss', 'xml', 'py', 'java', 'c', 'cpp', 'h', 'cs', 'go', 'rs', 'rb', 'php', 'sh', 'ps1', 'bat', 'cmd', 'yml', 'yaml', 'toml'],
    sheet: ['xls', 'xlsx', 'csv', 'ods'],
    doc: ['txt', 'md', 'rtf', 'log', 'ini', 'cfg', 'doc', 'docx', 'odt', 'ppt', 'pptx'],
    app: ['exe', 'dll', 'msi', 'com', 'lnk'],
  };
  const EXT_TO_CAT = {};
  for (const [cat, list] of Object.entries(EXT_CATS)) for (const ext of list) EXT_TO_CAT[ext] = cat;

  function extOfName(name) {
    const i = String(name || '').lastIndexOf('.');
    return i > 0 ? String(name).slice(i + 1).toLowerCase() : '';
  }
  function categoryOf(name, isDir, ext) {
    if (isDir) return 'folder';
    return EXT_TO_CAT[(ext || extOfName(name)).toLowerCase()] || 'file';
  }
  function typeIconHtml(name, isDir, ext) {
    const cat = categoryOf(name, isDir, ext);
    return `<span class="icon tone-${cat}">${icon(CAT_ICON[cat])}</span>`;
  }
  function fileIconHtml(item) {
    return typeIconHtml(item.name, item.isDir, item.ext);
  }
  function recentIconHtml(r) {
    return typeIconHtml(r.name, !!r.isDir);
  }

  const HOME = '::home::';
  const VIEW_KEYS = ['xlarge', 'large', 'medium', 'small', 'listview', 'details', 'tiles', 'content'];
  const VIEW_LABELS = {
    xlarge: 'Extra large icons', large: 'Large icons', medium: 'Medium icons', small: 'Small icons',
    listview: 'List', details: 'Details', tiles: 'Tiles', content: 'Content',
  };

  function validView(v) {
    if (v === 'grid') return 'medium';
    if (v === 'list') return 'details';
    return VIEW_KEYS.includes(v) ? v : 'details';
  }
  function lsGet(key, fallback) {
    try { const v = localStorage.getItem(key); return v == null ? fallback : v; } catch { return fallback; }
  }
  const SORT_KEYS = ['name', 'mtime', 'type', 'size'];
  const initialView = bootPrefs ? validView(bootPrefs.view) : validView(lsGet('view', 'details'));
  const initialPaneRaw = bootPrefs ? (bootPrefs.pane || 'none') : lsGet('pane', 'none');
  const initialPane = ['preview', 'details'].includes(initialPaneRaw) ? initialPaneRaw : 'none';
  const initialSortRaw = bootPrefs ? (bootPrefs.sortKey || 'name') : lsGet('sortKey', 'name');
  const initialSortKey = SORT_KEYS.includes(initialSortRaw) ? initialSortRaw : 'name';
  const initialSortDir = bootPrefs ? (bootPrefs.sortDir === -1 ? -1 : 1) : (lsGet('sortDir', '1') === '-1' ? -1 : 1);
  const initialPins = bootPrefs && Array.isArray(bootPrefs.pins) ? bootPrefs.pins.filter((p) => typeof p === 'string' && p) : [];
  const initialRecent = bootPrefs && Array.isArray(bootPrefs.recent) ? bootPrefs.recent : [];

  const state = {
    cwd: null,
    atHome: false,
    rel: '.',
    root: null,
    parent: null,
    crumbs: [],
    items: [],
    selection: new Set(),
    lastIndex: -1,
    sortKey: initialSortKey,
    sortDir: initialSortDir,
    view: initialView,
    pane: initialPane,
    pins: initialPins,
    recent: initialRecent,
    navPane: bootPrefs ? bootPrefs.navPane !== false : lsGet('navPane', '1') !== '0',
    tabs: [],
    activeTabId: 0,
    nextTabId: 1,
    clipboard: null,
    query: '',
    searchItems: null,
    searchTruncated: false,
    aiEnabled: bootPrefs ? bootPrefs.aiEnabled !== false : lsGet('aiEnabled', '1') !== '0',
    aiStatus: null,
    aiModel: bootPrefs ? (bootPrefs.aiModel || null) : (lsGet('aiModel', '') || null),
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
    const pop = $('settingsPop');
    pop.hidden = false;
    const r = $('btnSettings').getBoundingClientRect();
    const top = Math.round(r.bottom + 8);
    pop.style.top = top + 'px';
    pop.style.right = Math.max(10, Math.round(window.innerWidth - r.right)) + 'px';
    pop.style.maxHeight = Math.max(200, window.innerHeight - top - 12) + 'px';
    pop.focus({ preventScroll: true });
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

  function displayName(item) {
    if (item.isDir || state.settings.showExtensions) return item.name;
    const i = item.name.lastIndexOf('.');
    if (i <= 0) return item.name;
    return item.name.slice(0, i);
  }

  function formatFullDate(ms) {
    if (!ms) return '';
    try { return new Date(ms).toLocaleString(); } catch { return ''; }
  }

  function pathBase(p) {
    const parts = String(p || '').split(/[\\/]/).filter(Boolean);
    return parts.length ? parts[parts.length - 1] : String(p || '');
  }

  function normPathKey(p) {
    if (!state.isWin) return String(p).replace(/\/+$/, '');
    return String(p).replace(/[\\/]+$/, '').replace(/\//g, '\\').toLowerCase();
  }

  function quickLabel(p) {
    const s = String(p).replace(/[\\/]+$/, '');
    if (/^[A-Za-z]:$/.test(s)) return s;
    return pathBase(p) || String(p);
  }

  function visibleItems() {
    const source = state.searchItems !== null ? state.searchItems : state.items;
    const dir = state.sortDir;
    const items = source.filter((it) => state.settings.showHidden || !it.hidden);
    items.sort((a, b) => {
      if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
      let r;
      if (state.sortKey === 'name') r = a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
      else if (state.sortKey === 'size') r = (a.size || 0) - (b.size || 0);
      else if (state.sortKey === 'type') r = (a.type || '').localeCompare(b.type || '', undefined, { sensitivity: 'base' });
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
  function isCutPath(p) {
    return !!(state.clipboard && state.clipboard.mode === 'cut' && state.clipboard.paths.some((x) => samePath(x, p)));
  }

  function syncSelectionClasses() {
    $('fileArea').querySelectorAll('.item').forEach((el) => {
      el.classList.toggle('selected', state.selection.has(el.dataset.path));
      el.classList.toggle('cut', isCutPath(el.dataset.path));
    });
  }

  function updateSelectionUi() {
    syncSelectionClasses();
    renderToolbar();
    renderStatus();
    renderAiTarget();
    renderAiControls();
    renderSidePane();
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

  // One list of Quick access places for the sidebar and the Home page.
  function quickPlaces(p) {
    const out = [];
    const seen = new Set();
    for (const pin of state.pins) {
      const key = normPathKey(pin);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ path: pin, name: quickLabel(pin), pinned: true, icon: 'folder', tone: 'amber', sub: 'Pinned' });
    }
    for (const q of (p ? p.quick : [])) {
      if (q.name === 'Home') continue;
      const key = normPathKey(q.path);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ path: q.path, name: q.name, pinned: false, icon: PLACE_ICONS[q.name] || 'folder', tone: PLACE_TONES[q.name] || 'amber', sub: 'Folder' });
    }
    return out;
  }

  function renderSidebar() {
    const box = $('sidebar');
    const p = state.places;
    if (!p) { box.innerHTML = ''; return; }
    const homeRow = `<button class="sidebar-item" data-home="1" title="Home"><span class="icon tone-accent">${icon('home')}</span><span class="label-wrap"><span class="label">Home</span></span></button>`;
    const quick = quickPlaces(p);
    const rowHtml = (it, extra) => {
      const pct = it.usedPct != null ? Math.max(3, Math.min(100, Math.round(it.usedPct))) : null;
      const meter = pct != null ? `<span class="meter" aria-hidden="true"><span style="width:${pct}%"></span></span>` : '';
      return `<button class="sidebar-item" data-path="${esc(it.path)}" data-drop-path="${esc(it.path)}"${extra || ''} title="${esc(it.path)}">`
        + `<span class="icon tone-${esc(it.tone || 'amber')}">${icon(it.icon || 'folder')}</span>`
        + `<span class="label-wrap"><span class="label">${esc(it.name)}</span>${it.sub ? `<span class="sub">${esc(it.sub)}</span>` : ''}${meter}</span></button>`;
    };
    const quickHtml = quick.map((it) => rowHtml(it, it.pinned ? ' data-pin="1"' : '')).join('');
    const driveHtml = p.drives.map((d) => rowHtml({
      path: d.path, name: d.name, icon: 'drive', tone: 'slate',
      sub: d.free != null ? formatSize(d.free) + ' free' : '',
      usedPct: d.free != null && d.total ? ((d.total - d.free) / d.total) * 100 : null,
    })).join('');
    const note = p.restricted ? '<div class="sidebar-note">Navigation is limited to the start folder.</div>' : '';
    box.innerHTML = homeRow
      + (quickHtml ? `<div class="sidebar-title">Quick access</div>${quickHtml}` : '')
      + (driveHtml ? `<div class="sidebar-title">This PC</div>${driveHtml}` : '')
      + note;
    renderSidebarCurrent();
  }

  function renderSidebarCurrent() {
    $('sidebar').querySelectorAll('.sidebar-item').forEach((el) => {
      const isHome = el.dataset.home === '1';
      el.classList.toggle('current', isHome ? state.atHome : (!state.atHome && samePath(el.dataset.path, state.cwd)));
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
    inp.value = state.atHome ? '' : (state.cwd || '');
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
      const base = state.atHome ? ((state.places && state.places.home) || '') : (state.cwd || '');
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
    document.body.classList.toggle('checkboxes-on', !!state.settings.checkBoxes);
    renderTabs();
    renderPath();
    renderToolbar();
    renderFiles();
    renderSearchInfo();
    renderStatus();
    renderAiTarget();
    renderAiControls();
    renderSidePane();
  }

  function tabTitle(tab) {
    if (tab.id === state.activeTabId) {
      if (state.atHome) return 'Home';
      if (state.crumbs.length) return state.crumbs[state.crumbs.length - 1].name;
    }
    if (!tab.path || tab.path === HOME) return 'Home';
    return pathBase(tab.path);
  }

  function renderTabs() {
    const strip = $('tabStrip');
    if (!strip) return;
    strip.innerHTML = state.tabs.map((t) => {
      const isHome = t.path === HOME || !t.path;
      return `<div class="tab${t.id === state.activeTabId ? ' active' : ''}" role="tab" aria-selected="${t.id === state.activeTabId}" data-tab="${t.id}" title="${esc(tabTitle(t))}">`
        + `<span class="tab-ico${isHome ? ' is-home' : ''}">${icon(isHome ? 'home' : 'folder')}</span>`
        + `<span class="tab-title">${esc(tabTitle(t))}</span>`
        + `<button class="tab-close" type="button" data-close-tab="${t.id}" title="Close tab (Ctrl+W)" aria-label="Close tab">${icon('close')}</button></div>`;
    }).join('')
      + `<button id="btnNewTab" class="tab-new" type="button" title="New tab (Ctrl+T)" aria-label="New tab">${icon('plus')}</button>`;
  }

  function renderPath() {
    const nav = $('breadcrumbs');
    const parts = [];
    state.crumbs.forEach((c, i) => {
      const isLast = i === state.crumbs.length - 1;
      const canDrop = i < state.crumbs.length - 1 && c.path !== HOME;
      parts.push(`<button class="crumb${isLast ? ' current' : ''}" data-path="${esc(c.path)}" data-drop-path="${canDrop ? esc(c.path) : ''}" title="${esc(c.path === HOME ? 'Home' : c.path)}">${esc(c.name)}</button>`);
      if (!isLast) parts.push('<span class="crumb-sep">›</span>');
    });
    nav.innerHTML = parts.join('');
    $('addressBox').title = state.atHome ? 'Home. Click to type a path (Alt+D).' : (state.cwd || '');
    const up = $('btnUp');
    up.disabled = !state.parent;
    up.dataset.dropPath = state.parent || '';
    const name = state.atHome ? 'Home' : (state.crumbs.length ? state.crumbs[state.crumbs.length - 1].name : 'File Explorer');
    document.title = name + ' - File Explorer';
    renderHistoryButtons();
    renderSidebarCurrent();
  }

  function renderToolbar() {
    const sel = selectedItems();
    const atHome = state.atHome;
    $('btnNew').disabled = atHome;
    $('btnOpen').disabled = sel.length !== 1;
    $('btnRename').disabled = sel.length !== 1;
    $('btnDelete').disabled = sel.length === 0;
    $('btnCut').disabled = sel.length === 0;
    $('btnCopy').disabled = sel.length === 0;
    $('btnPaste').disabled = atHome || !state.clipboard || state.clipboard.paths.length === 0;
    const openLabel = sel.length === 1 && sel[0].isDir ? 'Open folder' : 'Open';
    $('btnOpenLabel').textContent = openLabel;
    $('btnOpen').setAttribute('aria-label', openLabel);
    $('sortKey').value = state.sortKey;
    $('btnSortDir').textContent = state.sortDir === 1
      ? (state.sortKey === 'name' ? 'A→Z' : '↑ Asc')
      : (state.sortKey === 'name' ? 'Z→A' : '↓ Desc');
    $('btnViewMenu').title = 'View: ' + VIEW_LABELS[state.view];
    $('btnStatusDetails').classList.toggle('active', state.view === 'details');
    $('btnStatusIcons').classList.toggle('active', state.view === 'large');
  }

  function checkboxHtml(item) {
    if (!state.settings.checkBoxes) return '';
    return `<span class="check" role="checkbox" aria-checked="${state.selection.has(item.path)}" aria-label="Select ${esc(item.name)}"></span>`;
  }

  function metaText(item) {
    const bits = [item.type || (item.isDir ? 'File folder' : 'File')];
    if (!item.isDir && item.size != null) bits.push(formatSize(item.size));
    if (item.mtime) bits.push(formatDate(item.mtime));
    return bits.join(' · ');
  }

  function itemRowHtml(item, index) {
    const sel = state.selection.has(item.path) ? ' selected' : '';
    const hidden = item.hidden ? ' is-hidden' : '';
    const cut = isCutPath(item.path) ? ' cut' : '';
    const ico = fileIconHtml(item);
    const shown = esc(displayName(item));
    const rel = state.searchItems !== null ? `<span class="rel" title="${esc(item.rel)}">${esc(item.rel)}</span>` : '';
    const cls = `item${sel}${hidden}${cut}${item.isDir ? ' is-dir' : ''}`;
    const common = `data-path="${esc(item.path)}" data-index="${index}" data-dir="${item.isDir}" draggable="true" title="${esc(item.path)}"`;
    const chk = checkboxHtml(item);
    const view = state.view;
    if (view === 'details') {
      return `<div class="row ${cls}" ${common}>
        <div class="c-name">${chk}${ico}<span class="name" title="${esc(item.name)}">${shown}</span>${rel}</div>
        <div class="c-date">${esc(formatDate(item.mtime))}</div>
        <div class="c-type">${esc(item.type || (item.isDir ? 'File folder' : 'File'))}</div>
        <div class="c-size">${item.isDir || item.size == null ? '' : esc(formatSize(item.size))}</div>
      </div>`;
    }
    if (view === 'listview') {
      return `<div class="row ${cls}" ${common}>${chk}${ico}<span class="name" title="${esc(item.name)}">${shown}</span>${rel}</div>`;
    }
    if (view === 'content') {
      return `<div class="row ${cls}" ${common}>${chk}${ico}<div class="c-body"><span class="name" title="${esc(item.name)}">${shown}</span><span class="c-meta">${esc(metaText(item))}</span>${rel}</div></div>`;
    }
    if (view === 'tiles') {
      return `<div class="${cls}" ${common}>${chk}${ico}<div class="tile-text"><span class="name" title="${esc(item.name)}">${shown}</span><span class="c-meta">${esc(metaText(item))}</span>${rel}</div></div>`;
    }
    // small, medium, large and extra large icon views
    return `<div class="${cls}" ${common}>${chk}${ico}<span class="name" title="${esc(item.name)}">${shown}</span>${rel}</div>`;
  }

  function renderFiles() {
    const area = $('fileArea');
    if (state.atHome) {
      area.className = 'file-area home-view';
      area.innerHTML = homeHtml();
      return;
    }
    area.className = 'file-area view-' + state.view;
    const items = visibleItems();
    if (items.length === 0) {
      const msg = state.searchItems !== null
        ? 'No files or folders match "' + esc(state.query) + '".'
        : (state.items.length > 0 && !state.settings.showHidden
          ? 'This folder has only hidden items. Turn on View → Hidden items to see them.'
          : 'This folder is empty.');
      area.innerHTML = `<div class="empty-state">${icon('folder')}<div>${msg}</div></div>`;
      return;
    }
    if (state.view === 'details') {
      const arrow = (key) => (state.sortKey === key ? `<span class="sort-ind">${state.sortDir === 1 ? '▲' : '▼'}</span>` : '');
      const sorted = (key) => (state.sortKey === key ? ' sorted' : '');
      area.innerHTML = `<div class="row head">`
        + `<div class="c-name c-sort${sorted('name')}" data-sort="name"><span>Name</span>${arrow('name')}</div>`
        + `<div class="c-date c-sort${sorted('mtime')}" data-sort="mtime"><span>Date modified</span>${arrow('mtime')}</div>`
        + `<div class="c-type c-sort${sorted('type')}" data-sort="type"><span>Type</span>${arrow('type')}</div>`
        + `<div class="c-size c-sort${sorted('size')}" data-sort="size"><span>Size</span>${arrow('size')}</div></div>`
        + items.map(itemRowHtml).join('');
      return;
    }
    area.innerHTML = items.map(itemRowHtml).join('');
  }

  function homeHtml() {
    const quick = quickPlaces(state.places);
    const pinCount = quick.filter((q) => q.pinned).length;
    const cards = quick.map((q) => `<button class="home-card" type="button" data-path="${esc(q.path)}" title="${esc(q.path)}">`
      + `<span class="icon tone-${esc(q.tone || 'amber')}">${icon(q.icon)}</span><span class="label-wrap"><span class="label">${esc(q.name)}</span><span class="sub">${esc(q.sub)}</span></span>`
      + `<span class="home-card-go">${icon('forward')}</span></button>`).join('');
    const recent = state.recent.map((r) => `<button class="recent-row" type="button" data-recent-path="${esc(r.path)}" title="${esc(r.path)}">`
      + recentIconHtml(r)
      + `<span class="rtext"><span class="name">${esc(r.name)}</span><span class="rpath">${esc(r.path)}</span></span>`
      + `<span class="rtime">${esc(r.time ? formatDate(r.time) : '')}</span></button>`).join('');
    const hero = `<section class="home-hero">
        <div class="home-hero-main"><span class="home-hero-ico">${icon('home')}</span>
          <div><h1>Home</h1><p class="home-sub">Your pinned folders, common places, and recent files in one spot.</p></div>
        </div>
        <div class="home-stats">
          <div class="home-stat"><span class="home-stat-num">${quick.length}</span><span class="home-stat-label">Places</span></div>
          <div class="home-stat"><span class="home-stat-num">${pinCount}</span><span class="home-stat-label">Pinned</span></div>
          <div class="home-stat"><span class="home-stat-num">${state.recent.length}</span><span class="home-stat-label">Recent</span></div>
        </div>
      </section>`;
    const quickSection = `<div class="home-section"><div class="home-section-head"><h2>Quick access</h2><span class="home-count">${quick.length}</span></div>`
      + (cards ? `<div class="home-grid">${cards}</div>` : '<div class="home-empty">No folders yet.</div>') + '</div>';
    const recentSection = `<div class="home-section"><div class="home-section-head"><h2>Recent files</h2><span class="home-count">${state.recent.length}</span></div>`
      + (recent ? `<div class="home-recent">${recent}</div>` : '<div class="home-empty">No recent files yet. Open a file and it will show here. Right-click a folder and choose "Pin to Quick access" to add it above.</div>') + '</div>';
    return `<div class="home">${hero}${quickSection}${recentSection}</div>`;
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
    if (state.atHome) {
      setStatus('Home' + (state.recent.length ? ' · ' + state.recent.length + ' recent file(s)' : ''));
      return;
    }
    if (!state.cwd) return;
    const n = state.items.length;
    const sel = state.selection.size;
    const total = visibleItems().length;
    let text = state.searchItems !== null ? total + ' search result(s)' : n + ' item(s)';
    if (sel > 0) text += ' · ' + sel + ' selected';
    setStatus(text);
  }

  // ---------- Side pane (preview and details) ----------
  let paneRequest = 0;
  function paneShell(title, body) {
    return `<div class="pane-head"><span class="pane-title">${esc(title)}</span><button class="pane-close" type="button" title="Close pane" aria-label="Close pane">${icon('close')}</button></div><div class="pane-body">${body}</div>`;
  }
  function paneInfoRows(rows) {
    return '<div class="pane-rows">' + rows.map((r) => `<div class="pane-row"><span class="k">${esc(r[0])}</span><span class="v">${esc(r[1])}</span></div>`).join('') + '</div>';
  }
  function renderSidePane() {
    const pane = $('sidePane');
    if (!pane) return;
    if (state.pane === 'none') {
      pane.hidden = true;
      pane.innerHTML = '';
      paneRequest++;
      return;
    }
    pane.hidden = false;
    const title = state.pane === 'preview' ? 'Preview' : 'Details';
    if (state.atHome) {
      pane.innerHTML = paneShell(title, '<div class="pane-empty">Select a file or folder to see its details here.</div>');
      return;
    }
    const sel = selectedItems();
    const what = state.pane === 'preview' ? 'a preview' : 'its details';
    if (sel.length === 0) {
      pane.innerHTML = paneShell(title, '<div class="pane-empty">Select one file or folder to see ' + what + ' here.</div>');
      return;
    }
    if (sel.length > 1) {
      pane.innerHTML = paneShell(title, '<div class="pane-empty">' + sel.length + ' items selected. Select one item to see ' + what + '.</div>');
      return;
    }
    const item = sel[0];
    const token = ++paneRequest;
    pane.innerHTML = paneShell(title, '<div class="pane-empty">Loading…</div>');
    if (state.pane === 'preview') {
      callAction('preview', { path: item.path }).then((pv) => {
        if (token !== paneRequest) return;
        const cur = selectedItems();
        if (cur.length !== 1 || !samePath(cur[0].path, item.path) || state.pane !== 'preview') return;
        let body;
        if (pv.kind === 'image') {
          body = `<div class="pane-img-wrap"><img class="pane-img" src="${esc(pv.dataUrl)}" alt="${esc(item.name)}"></div>`
            + `<div class="pane-meta">${esc(item.type || 'Image')}${pv.size != null ? ' · ' + esc(formatSize(pv.size)) : ''}</div>`;
        } else if (pv.kind === 'text') {
          body = `<pre class="pane-text">${esc(pv.text)}</pre>`
            + `<div class="pane-meta">${pv.truncated ? 'Showing the first part of the file.' : 'End of file.'}${pv.size != null ? ' Size: ' + esc(formatSize(pv.size)) : ''}</div>`;
        } else {
          body = `<div class="pane-empty">${esc(pv.message || 'No preview for this file.')}</div>`;
        }
        pane.innerHTML = paneShell(title, `<div class="pane-name">${esc(displayName(item))}</div><div class="pane-type">${esc(item.type || (item.isDir ? 'File folder' : 'File'))}</div>` + body);
      }).catch((err) => {
        if (token !== paneRequest) return;
        pane.innerHTML = paneShell(title, '<div class="pane-empty">' + esc(err.message || 'Cannot show the preview.') + '</div>');
      });
      return;
    }
    callAction('info', { path: item.path }).then((info) => {
      if (token !== paneRequest) return;
      const cur = selectedItems();
      if (cur.length !== 1 || !samePath(cur[0].path, item.path) || state.pane !== 'details') return;
      const rows = [['Type', info.type]];
      if (info.drive) rows.push(['Free space', formatSize(info.drive.free) + ' of ' + formatSize(info.drive.total)]);
      else if (!info.isDir && info.size != null) rows.push(['Size', formatSize(info.size)]);
      else if (info.isDir && info.itemsCount != null) rows.push(['Contains', info.itemsCount + ' item(s)']);
      rows.push(['Modified', formatFullDate(info.modified)]);
      rows.push(['Location', info.parent || info.path]);
      pane.innerHTML = paneShell(title, `<div class="pane-name">${esc(info.name)}</div><div class="pane-type">${esc(info.type)}</div>` + paneInfoRows(rows));
    }).catch((err) => {
      if (token !== paneRequest) return;
      pane.innerHTML = paneShell(title, '<div class="pane-empty">' + esc(err.message || 'Cannot show details.') + '</div>');
    });
  }

  // ---------- File actions (each calls one bridge action) ----------
  function setSearchEnabled(enabled) {
    const input = $('searchInput');
    input.disabled = !enabled;
    input.placeholder = enabled ? 'Search this folder…' : 'Open a folder to search';
  }

  async function loadLocation(path, { keepSearch = false } = {}) {
    if (path === HOME) {
      exitAddressEdit();
      state.atHome = true;
      state.cwd = null;
      state.rel = '.';
      state.root = state.places ? state.places.root : null;
      state.parent = null;
      state.crumbs = [{ name: 'Home', path: HOME }];
      state.items = [];
      state.selection.clear();
      state.lastIndex = -1;
      state.searchItems = null;
      state.query = '';
      state.searchTruncated = false;
      $('searchInput').value = '';
      setSearchEnabled(false);
      state.aiTargetPath = null;
      state.aiTarget = null;
      state.aiMessages = [];
      renderAiMessages();
      render();
      return;
    }
    const data = await callAction('list', { path });
    exitAddressEdit();
    state.atHome = false;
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
    setSearchEnabled(true);
    render();
  }

  function syncActiveTab() {
    const tab = state.tabs.find((t) => t.id === state.activeTabId);
    if (!tab) return;
    tab.path = state.atHome ? HOME : state.cwd;
    tab.history = state.history.slice();
    tab.historyIndex = state.historyIndex;
  }

  async function navigate(path, { recordHistory = true } = {}) {
    closeSettings();
    closeMenu();
    try {
      await loadLocation(path);
    } catch (err) {
      await alertModal('Cannot open folder', err.message);
      return;
    }
    if (recordHistory) {
      const cur = state.history[state.historyIndex];
      const now = state.atHome ? HOME : state.cwd;
      if (!samePath(cur, now)) {
        state.history = state.history.slice(0, state.historyIndex + 1);
        state.history.push(now);
        state.historyIndex = state.history.length - 1;
      }
    }
    renderHistoryButtons();
    syncActiveTab();
    renderTabs();
  }

  async function goHistory(delta) {
    const idx = state.historyIndex + delta;
    if (idx < 0 || idx >= state.history.length) return;
    try {
      await loadLocation(state.history[idx]);
      state.historyIndex = idx;
      renderHistoryButtons();
      syncActiveTab();
      renderTabs();
    } catch (err) {
      await alertModal('Cannot open folder', err.message);
    }
  }

  async function refresh() {
    if (state.atHome) { render(); return; }
    try {
      if (state.searchItems !== null) {
        await loadLocation(state.cwd || state.root, { keepSearch: true });
        await runSearch(state.query);
      } else {
        await loadLocation(state.cwd || state.root);
      }
    } catch (err) {
      await alertModal('Cannot refresh', err.message);
    }
  }

  // ---------- Tabs ----------
  async function newTab(path = HOME) {
    syncActiveTab();
    const tab = { id: state.nextTabId++, path: null, history: [], historyIndex: -1 };
    state.tabs.push(tab);
    state.activeTabId = tab.id;
    state.history = [];
    state.historyIndex = -1;
    closeSettings();
    closeMenu();
    await navigate(path);
    renderTabs();
  }

  async function switchTab(id) {
    if (id === state.activeTabId) return;
    const target = state.tabs.find((t) => t.id === id);
    if (!target) return;
    syncActiveTab();
    state.activeTabId = id;
    closeSettings();
    closeMenu();
    state.history = Array.isArray(target.history) ? target.history.slice() : [];
    state.historyIndex = target.historyIndex;
    try {
      await loadLocation(target.path || HOME);
    } catch (err) {
      await alertModal('Cannot open folder', err.message);
    }
    renderHistoryButtons();
    syncActiveTab();
    renderTabs();
  }

  function cycleTab(delta) {
    if (state.tabs.length < 2) return;
    const i = state.tabs.findIndex((t) => t.id === state.activeTabId);
    const next = (i + delta + state.tabs.length) % state.tabs.length;
    switchTab(state.tabs[next].id);
  }

  function switchTabByIndex(index) {
    if (index < 0 || index >= state.tabs.length) return;
    switchTab(state.tabs[index].id);
  }

  function tabFolderPath(tabId) {
    const tab = state.tabs.find((t) => t.id === tabId);
    if (!tab) return null;
    if (tab.id === state.activeTabId) return state.atHome ? null : state.cwd;
    return tab.path && tab.path !== HOME ? tab.path : null;
  }

  async function closeTab(id) {
    const idx = state.tabs.findIndex((t) => t.id === id);
    if (idx < 0) return;
    if (state.tabs.length === 1) {
      const tab = { id: state.nextTabId++, path: null, history: [], historyIndex: -1 };
      state.tabs = [tab];
      state.activeTabId = tab.id;
      state.history = [];
      state.historyIndex = -1;
      closeSettings();
      closeMenu();
      await navigate(HOME);
      renderTabs();
      return;
    }
    const wasActive = state.activeTabId === id;
    state.tabs.splice(idx, 1);
    if (wasActive) {
      const next = state.tabs[Math.min(idx, state.tabs.length - 1)];
      state.activeTabId = next.id;
      state.history = next.history.slice();
      state.historyIndex = next.historyIndex;
      try {
        await loadLocation(next.path || HOME);
      } catch (err) {
        await alertModal('Cannot open folder', err.message);
      }
      renderHistoryButtons();
      syncActiveTab();
    }
    renderTabs();
  }

  async function openItem(item) {
    if (item.isDir) { await navigate(item.path); return; }
    try {
      await callAction('open', { path: item.path });
      addRecent(item);
      setStatus('Opened "' + item.name + '" with the default app.');
    } catch (err) {
      await alertModal('Cannot open file', err.message);
    }
  }

  function addRecent(item) {
    if (!item || !item.path || item.isDir) return;
    const entry = { path: item.path, name: item.name, isDir: false, time: Date.now() };
    state.recent = [entry, ...state.recent.filter((r) => !samePath(r.path, item.path))].slice(0, 12);
    saveSettings();
    if (state.atHome) renderFiles();
  }

  async function openRecent(path) {
    const entry = state.recent.find((r) => samePath(r.path, path));
    if (!entry) return;
    try {
      await callAction('open', { path: entry.path });
      addRecent({ path: entry.path, name: entry.name, isDir: false });
      setStatus('Opened "' + entry.name + '" with the default app.');
    } catch (err) {
      await alertModal('Cannot open file', err.message);
    }
  }

  async function openSelected() {
    const sel = selectedItems();
    if (sel.length !== 1) return;
    await openItem(sel[0]);
  }

  function selectPath(path) {
    if (!state.items.some((i) => i.path === path)) return;
    state.selection = new Set([path]);
    state.lastIndex = visibleItems().findIndex((i) => i.path === path);
    updateSelectionUi();
  }

  async function newFolder() {
    if (!state.cwd) return;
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

  async function newTextFile() {
    if (!state.cwd) return;
    try {
      const res = await callAction('newTextFile', { path: state.cwd });
      await refresh();
      selectPath(res.path);
      setStatus('Created "' + res.name + '".');
    } catch (err) {
      await alertModal('Cannot create text document', err.message);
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

  // ---------- Clipboard (copy, cut, paste, copy as path) ----------
  function copySelection() {
    const sel = selectedItems();
    if (!sel.length) return;
    state.clipboard = { mode: 'copy', paths: sel.map((i) => i.path) };
    syncSelectionClasses();
    renderToolbar();
    setStatus(sel.length + ' item(s) copied. Open a folder and press Ctrl+V to paste.');
  }

  function cutSelection() {
    const sel = selectedItems();
    if (!sel.length) return;
    state.clipboard = { mode: 'cut', paths: sel.map((i) => i.path) };
    syncSelectionClasses();
    renderToolbar();
    setStatus(sel.length + ' item(s) cut. Open a folder and press Ctrl+V to paste.');
  }

  async function pasteClipboard() {
    if (!state.clipboard || !state.cwd) return;
    const { mode, paths } = state.clipboard;
    try {
      const res = await callAction('transfer', { sources: paths, targetDir: state.cwd, mode: mode === 'cut' ? 'move' : 'copy' });
      const count = res.results.length;
      if (mode === 'cut') state.clipboard = null;
      await refresh();
      setStatus((mode === 'cut' ? 'Moved ' : 'Copied ') + count + ' item(s) here.');
    } catch (err) {
      await alertModal('Cannot paste', err.message);
    }
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch { /* Try the older method below. */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }

  async function copySelectedPaths() {
    const sel = selectedItems();
    if (!sel.length) return;
    const text = sel.map((i) => i.path).join('\r\n');
    const ok = await copyText(text);
    if (ok) setStatus('Copied path' + (sel.length > 1 ? 's' : '') + ' to the clipboard.');
    else setStatus('Could not copy the path to the clipboard.', true);
  }

  // ---------- ZIP ----------
  async function compressSelected() {
    const sel = selectedItems();
    if (!sel.length || !state.cwd) return;
    setStatus('Compressing…');
    try {
      const res = await callAction('zip', { paths: sel.map((i) => i.path), targetDir: state.cwd });
      await refresh();
      selectPath(res.path);
      setStatus('Created "' + res.name + '".');
    } catch (err) {
      await alertModal('Cannot compress items', err.message);
    }
  }

  async function extractZip(item) {
    if (!item) return;
    setStatus('Extracting…');
    try {
      const res = await callAction('extract', { path: item.path });
      await refresh();
      selectPath(res.path);
      setStatus('Extracted ' + res.files + ' file(s) to "' + res.name + '".');
    } catch (err) {
      await alertModal('Cannot extract ZIP file', err.message);
    }
  }

  // ---------- Quick access pins ----------
  function isPinned(p) {
    return state.pins.some((x) => samePath(x, p));
  }

  function togglePin(p) {
    const label = quickLabel(p);
    if (isPinned(p)) {
      state.pins = state.pins.filter((x) => !samePath(x, p));
      setStatus('Removed "' + label + '" from Quick access.');
    } else {
      state.pins = state.pins.concat([p]).slice(0, 40);
      setStatus('Pinned "' + label + '" to Quick access.');
    }
    saveSettings();
    renderSidebar();
    if (state.atHome) renderFiles();
  }

  // ---------- Properties ----------
  async function showProperties(item) {
    if (!item) return;
    try {
      const info = await callAction('info', { path: item.path });
      const rows = [];
      rows.push(['Name', info.name]);
      rows.push(['Type', info.type]);
      rows.push(['Location', info.parent || info.path]);
      if (info.drive) {
        rows.push(['Total size', formatSize(info.drive.total)]);
        rows.push(['Free space', formatSize(info.drive.free)]);
      } else if (!info.isDir) {
        rows.push(['Size', formatSize(info.size) + ' (' + Number(info.size).toLocaleString() + ' bytes)']);
      } else if (info.itemsCount != null) {
        rows.push(['Contains', info.itemsCount + ' item(s)']);
      }
      rows.push(['Modified', formatFullDate(info.modified)]);
      rows.push(['Created', formatFullDate(info.created)]);
      rows.push(['Accessed', formatFullDate(info.accessed)]);
      if (!info.isDrive) {
        rows.push(['Hidden', info.hidden ? 'Yes' : 'No']);
        rows.push(['Read-only', info.readOnly ? 'Yes' : 'No']);
      }
      rows.push(['Full path', info.path]);
      const table = rows.map((r) => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`).join('');
      $('modalRoot').innerHTML = `<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true">
        <h2>Properties: ${esc(info.name)}</h2>
        <table class="props-table">${table}</table>
        <div class="modal-actions"><button class="btn primary" id="modalOk">OK</button></div>
      </div></div>`;
      const ok = $('modalOk');
      ok.focus();
      const onKey = (e) => { if (e.key === 'Escape' || e.key === 'Enter') done(); };
      const done = () => { document.removeEventListener('keydown', onKey); closeModal(); };
      ok.onclick = done;
      $('modalRoot').querySelector('.modal-backdrop').onclick = (e) => { if (e.target.classList.contains('modal-backdrop')) done(); };
      document.addEventListener('keydown', onKey);
    } catch (err) {
      await alertModal('Cannot show properties', err.message);
    }
  }

  // ---------- View and pane controls ----------
  function setView(view) {
    state.view = validView(view);
    saveSettings();
    render();
  }

  function togglePane(kind) {
    const next = state.pane === kind ? 'none' : kind;
    state.pane = next;
    saveSettings();
    renderSidePane();
    setStatus(next === 'preview' ? 'Preview pane on (Alt+P to close).' : next === 'details' ? 'Details pane on (Alt+Shift+P to close).' : 'Side pane closed.');
  }

  function setNavPane(on) {
    state.navPane = !!on;
    $('sidebar').hidden = !state.navPane;
    saveSettings();
  }

  function setSettingFlag(key, value) {
    state.settings[key] = value;
    saveSettings();
    render();
  }

  // ---------- Popup menus (right-click, New, View) ----------
  function closeMenu() {
    const pop = $('menuPop');
    if (!pop) return;
    pop.hidden = true;
    pop.innerHTML = '';
    const bn = $('btnNew');
    if (bn) bn.setAttribute('aria-expanded', 'false');
    const bv = $('btnViewMenu');
    if (bv) bv.setAttribute('aria-expanded', 'false');
  }

  function moveMenuFocus(key) {
    const pop = $('menuPop');
    const items = [...pop.querySelectorAll('.menu-item:not([disabled])')];
    if (!items.length) return;
    let i = items.indexOf(document.activeElement);
    if (key === 'ArrowDown') i = i < 0 ? 0 : (i + 1) % items.length;
    else if (key === 'ArrowUp') i = i <= 0 ? items.length - 1 : i - 1;
    else if (key === 'Home') i = 0;
    else i = items.length - 1;
    items[i].focus();
  }

  function openMenu(items, x, y) {
    const pop = $('menuPop');
    pop.innerHTML = items.map((it, i) => {
      if (it.separator) return '<div class="menu-sep"></div>';
      return `<button class="menu-item${it.danger ? ' danger' : ''}${it.checked ? ' checked' : ''}" type="button" role="menuitem" data-mi="${i}"${it.disabled ? ' disabled' : ''}>`
        + `<span class="mi-check">${it.checked ? '✓' : ''}</span><span class="mi-label">${esc(it.label)}</span>${it.hint ? `<span class="mi-hint">${esc(it.hint)}</span>` : ''}</button>`;
    }).join('');
    pop.hidden = false;
    const rect = pop.getBoundingClientRect();
    const left = Math.max(8, Math.min(x, window.innerWidth - rect.width - 8));
    let top = y;
    if (top + rect.height > window.innerHeight - 8) top = Math.max(8, window.innerHeight - rect.height - 8);
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
    pop.querySelectorAll('.menu-item').forEach((btn) => {
      btn.onclick = () => {
        const it = items[Number(btn.dataset.mi)];
        if (!it || it.disabled) return;
        closeMenu();
        if (it.onClick) it.onClick();
      };
    });
    const first = pop.querySelector('.menu-item:not([disabled])');
    if (first) first.focus({ preventScroll: true });
  }

  function openNewMenu() {
    const items = [
      { label: 'Folder', hint: 'Ctrl+Shift+N', disabled: state.atHome, onClick: newFolder },
      { label: 'Text document', disabled: state.atHome, onClick: newTextFile },
    ];
    const r = $('btnNew').getBoundingClientRect();
    $('btnNew').setAttribute('aria-expanded', 'true');
    openMenu(items, r.left, r.bottom + 4);
  }

  function openViewMenu() {
    const toggleFlag = (key) => () => setSettingFlag(key, !state.settings[key]);
    const items = VIEW_KEYS.map((k) => ({ label: VIEW_LABELS[k], checked: state.view === k, onClick: () => setView(k) }));
    items.push({ separator: true });
    items.push({ label: 'Navigation pane', checked: state.navPane, onClick: () => setNavPane(!state.navPane) });
    items.push({ label: 'Preview pane', hint: 'Alt+P', checked: state.pane === 'preview', onClick: () => togglePane('preview') });
    items.push({ label: 'Details pane', hint: 'Alt+Shift+P', checked: state.pane === 'details', onClick: () => togglePane('details') });
    items.push({ separator: true });
    items.push({ label: 'File name extensions', checked: state.settings.showExtensions, onClick: toggleFlag('showExtensions') });
    items.push({ label: 'Hidden items', checked: state.settings.showHidden, onClick: toggleFlag('showHidden') });
    items.push({ label: 'Item check boxes', checked: state.settings.checkBoxes, onClick: toggleFlag('checkBoxes') });
    items.push({ separator: true });
    items.push({ label: 'Compact view', checked: state.settings.density === 'compact', onClick: () => setSetting('density', state.settings.density === 'compact' ? 'comfortable' : 'compact') });
    const r = $('btnViewMenu').getBoundingClientRect();
    $('btnViewMenu').setAttribute('aria-expanded', 'true');
    openMenu(items, r.left, r.bottom + 4);
  }

  function openSelectionMenu(x, y) {
    const sel = selectedItems();
    const one = sel.length === 1 ? sel[0] : null;
    const items = [];
    if (one) items.push({ label: 'Open', hint: 'Enter', onClick: () => openItem(one) });
    if (one && one.isDir) items.push({ label: 'Open in new tab', onClick: () => newTab(one.path) });
    if (sel.length) {
      items.push({ separator: true });
      items.push({ label: 'Copy', hint: 'Ctrl+C', onClick: copySelection });
      items.push({ label: 'Cut', hint: 'Ctrl+X', onClick: cutSelection });
      items.push({ label: 'Copy as path', onClick: copySelectedPaths });
    }
    if (one) {
      items.push({ separator: true });
      items.push({ label: 'Rename', hint: 'F2', onClick: renameSelected });
    }
    if (sel.length) {
      items.push({ label: 'Delete', hint: 'Delete', danger: true, onClick: deleteSelected });
      items.push({ separator: true });
      items.push({ label: 'Compress to ZIP file', onClick: compressSelected });
      if (one && !one.isDir && /\.zip$/i.test(one.name)) items.push({ label: 'Extract all…', onClick: () => extractZip(one) });
    }
    if (one && one.isDir) {
      items.push({ separator: true });
      items.push({ label: isPinned(one.path) ? 'Unpin from Quick access' : 'Pin to Quick access', onClick: () => togglePin(one.path) });
    }
    if (one) {
      items.push({ separator: true });
      items.push({ label: 'Properties', hint: 'Alt+Enter', onClick: () => showProperties(one) });
    }
    if (items.length) openMenu(items, x, y);
  }

  function openEmptyMenu(x, y) {
    const items = [
      { label: 'New folder', hint: 'Ctrl+Shift+N', disabled: state.atHome, onClick: newFolder },
      { label: 'New text document', disabled: state.atHome, onClick: newTextFile },
      { separator: true },
      { label: 'Paste', hint: 'Ctrl+V', disabled: state.atHome || !state.clipboard, onClick: pasteClipboard },
      { separator: true },
      { label: 'Refresh', hint: 'F5', onClick: refresh },
    ];
    if (state.cwd && !state.atHome) {
      items.push({ separator: true });
      items.push({ label: 'Copy folder path', onClick: async () => {
        const ok = await copyText(state.cwd);
        if (ok) setStatus('Copied folder path to the clipboard.');
        else setStatus('Could not copy the path to the clipboard.', true);
      } });
      items.push({ label: 'Properties', onClick: () => showProperties({ path: state.cwd }) });
    }
    openMenu(items, x, y);
  }

  function openSidebarMenu(x, y, el) {
    const items = [];
    if (el.dataset.home === '1') {
      items.push({ label: 'Open Home', onClick: () => navigate(HOME) });
      items.push({ label: 'Open in new tab', onClick: () => newTab(HOME) });
    } else {
      const p = el.dataset.path;
      items.push({ label: 'Open', onClick: () => navigate(p) });
      items.push({ label: 'Open in new tab', onClick: () => newTab(p) });
      if (isPinned(p)) items.push({ label: 'Remove from Quick access', onClick: () => togglePin(p) });
      else items.push({ label: 'Pin to Quick access', onClick: () => togglePin(p) });
      items.push({ separator: true });
      items.push({ label: 'Copy path', onClick: async () => {
        const ok = await copyText(p);
        if (ok) setStatus('Copied path to the clipboard.');
        else setStatus('Could not copy the path to the clipboard.', true);
      } });
    }
    openMenu(items, x, y);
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
    if (state.atHome) return;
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
      box.innerHTML = `<div class="ai-empty"><span class="ai-empty-ico">${icon('sparkles')}</span><div>${target
        ? 'Ask a question about <strong>' + esc(target.name) + '</strong>. Before any file text is sent, you will see exactly what is sent and can cancel.'
        : 'Select one file or folder, then ask a question about it. Before any file text is sent, you will see exactly what is sent and can cancel.'}</div></div>`;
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
      if (!item) return;
      if (item.dataset.home === '1') navigate(HOME);
      else if (item.dataset.path) navigate(item.dataset.path);
    });
    $('sidebar').addEventListener('auxclick', (e) => {
      if (e.button !== 1) return;
      const item = e.target.closest('.sidebar-item');
      if (!item) return;
      e.preventDefault();
      if (item.dataset.home === '1') newTab(HOME);
      else if (item.dataset.path) newTab(item.dataset.path);
    });
    $('sidebar').addEventListener('contextmenu', (e) => {
      const item = e.target.closest('.sidebar-item');
      if (!item) return;
      e.preventDefault();
      openSidebarMenu(e.clientX, e.clientY, item);
    });

    $('tabStrip').addEventListener('click', (e) => {
      const closeBtn = e.target.closest('[data-close-tab]');
      if (closeBtn) { e.stopPropagation(); closeTab(Number(closeBtn.dataset.closeTab)); return; }
      if (e.target.closest('#btnNewTab')) { newTab(); return; }
      const tabEl = e.target.closest('.tab');
      if (tabEl) switchTab(Number(tabEl.dataset.tab));
    });
    $('tabStrip').addEventListener('auxclick', (e) => {
      if (e.button !== 1) return;
      const tabEl = e.target.closest('.tab');
      if (tabEl) { e.preventDefault(); closeTab(Number(tabEl.dataset.tab)); }
    });
    $('tabStrip').addEventListener('dragover', (e) => {
      if (!dragPaths.length) return;
      const tabEl = e.target.closest('.tab');
      if (!tabEl) return;
      if (!tabFolderPath(Number(tabEl.dataset.tab))) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = (e.ctrlKey || e.metaKey || e.altKey) ? 'copy' : 'move';
      document.querySelectorAll('.tab.drop-target').forEach((x) => x.classList.remove('drop-target'));
      tabEl.classList.add('drop-target');
    });
    $('tabStrip').addEventListener('dragleave', () => {
      document.querySelectorAll('.tab.drop-target').forEach((x) => x.classList.remove('drop-target'));
    });
    $('tabStrip').addEventListener('drop', (e) => {
      if (!dragPaths.length) return;
      const tabEl = e.target.closest('.tab');
      if (!tabEl) return;
      const target = tabFolderPath(Number(tabEl.dataset.tab));
      if (!target) return;
      doTransfer(target, e);
    });

    $('btnNew').onclick = (e) => {
      e.stopPropagation();
      if ($('menuPop').hidden) openNewMenu();
      else closeMenu();
    };
    $('btnViewMenu').onclick = (e) => {
      e.stopPropagation();
      if ($('menuPop').hidden) openViewMenu();
      else closeMenu();
    };
    $('btnOpen').onclick = openSelected;
    $('btnCut').onclick = cutSelection;
    $('btnCopy').onclick = copySelection;
    $('btnPaste').onclick = pasteClipboard;
    $('btnRename').onclick = renameSelected;
    $('btnDelete').onclick = deleteSelected;
    $('btnRefresh').onclick = refresh;
    $('btnStatusDetails').onclick = () => setView('details');
    $('btnStatusIcons').onclick = () => setView('large');

    $('sidePane').addEventListener('click', (e) => {
      if (e.target.closest('.pane-close')) {
        state.pane = 'none';
        saveSettings();
        renderSidePane();
        setStatus('Side pane closed.');
      }
    });

    $('breadcrumbs').addEventListener('click', (e) => {
      const crumb = e.target.closest('.crumb');
      if (crumb) navigate(crumb.dataset.path);
    });
    $('breadcrumbs').addEventListener('auxclick', (e) => {
      if (e.button !== 1) return;
      const crumb = e.target.closest('.crumb');
      if (!crumb) return;
      e.preventDefault();
      newTab(crumb.dataset.path);
    });

    $('searchInput').addEventListener('input', onSearchInput);

    $('sortKey').addEventListener('change', () => {
      state.sortKey = $('sortKey').value;
      saveSettings();
      render();
    });
    $('btnSortDir').onclick = () => {
      state.sortDir = state.sortDir === 1 ? -1 : 1;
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
      render();
    };
    document.addEventListener('click', (e) => {
      if ($('settingsPop').hidden) return;
      if (e.target.closest('#settingsPop') || e.target.closest('#btnSettings')) return;
      closeSettings();
    });
    document.addEventListener('click', (e) => {
      if ($('menuPop').hidden) return;
      if (e.target.closest('#menuPop') || e.target.closest('#btnNew') || e.target.closest('#btnViewMenu')) return;
      closeMenu();
    });
    window.addEventListener('blur', () => closeMenu());
    window.addEventListener('resize', () => { closeMenu(); closeSettings(); });

    // File area clicks
    $('fileArea').addEventListener('click', (e) => {
      if (state.atHome) {
        const card = e.target.closest('.home-card');
        if (card && card.dataset.path) { navigate(card.dataset.path); return; }
        const rec = e.target.closest('.recent-row');
        if (rec && rec.dataset.recentPath) { openRecent(rec.dataset.recentPath); return; }
        return;
      }
      const sortCell = e.target.closest('.c-sort');
      if (sortCell) {
        const key = sortCell.dataset.sort;
        if (state.sortKey === key) state.sortDir = -state.sortDir;
        else { state.sortKey = key; state.sortDir = 1; }
        saveSettings();
        render();
        return;
      }
      const checkEl = e.target.closest('.check');
      if (checkEl) {
        const chkRow = e.target.closest('.item');
        if (!chkRow) return;
        const chkItems = visibleItems();
        const chkIndex = Number(chkRow.dataset.index);
        const chkItem = chkItems[chkIndex];
        if (!chkItem) return;
        if (state.selection.has(chkItem.path)) state.selection.delete(chkItem.path);
        else state.selection.add(chkItem.path);
        state.lastIndex = chkIndex;
        updateSelectionUi();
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
      if (state.atHome) return;
      if (state.settings.clickOpen !== 'double') return;
      const row = e.target.closest('.item');
      if (!row) return;
      const items = visibleItems();
      const item = items[Number(row.dataset.index)];
      if (!item) return;
      if (item.isDir) navigate(item.path);
      else openItem(item);
    });

    $('fileArea').addEventListener('auxclick', (e) => {
      if (e.button !== 1 || state.atHome) return;
      const row = e.target.closest('.item');
      if (!row || row.dataset.dir !== 'true') return;
      e.preventDefault();
      const item = visibleItems()[Number(row.dataset.index)];
      if (item) newTab(item.path);
    });

    $('fileArea').addEventListener('contextmenu', (e) => {
      e.preventDefault();
      closeMenu();
      if (state.atHome) { openEmptyMenu(e.clientX, e.clientY); return; }
      const row = e.target.closest('.item');
      if (!row) { openEmptyMenu(e.clientX, e.clientY); return; }
      const item = visibleItems()[Number(row.dataset.index)];
      if (!item) return;
      if (!state.selection.has(item.path)) {
        state.selection = new Set([item.path]);
        state.lastIndex = Number(row.dataset.index);
        updateSelectionUi();
      }
      openSelectionMenu(e.clientX, e.clientY);
    });

    // Keyboard shortcuts (like the built-in File Explorer)
    document.addEventListener('keydown', (e) => {
      if ($('modalRoot').innerHTML) return;
      if (e.key === 'Escape' && !$('settingsPop').hidden) { closeSettings(); return; }
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const ctrl = e.ctrlKey || e.metaKey;
      if (!$('menuPop').hidden) {
        if (e.key === 'Escape') { e.preventDefault(); closeMenu(); return; }
        if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) { e.preventDefault(); moveMenuFocus(e.key); return; }
        if (e.target && e.target.closest && e.target.closest('#menuPop')) {
          if (e.key === 'Enter' || e.key === ' ') return;
          if (e.key === 'Tab') { closeMenu(); return; }
          closeMenu();
        }
      }
      if (e.key === 'Escape') return;
      if (ctrl && !e.shiftKey && e.code === 'KeyT') { e.preventDefault(); newTab(); return; }
      if (ctrl && !e.shiftKey && e.code === 'KeyW') { e.preventDefault(); closeTab(state.activeTabId); return; }
      if (ctrl && e.code === 'Tab') { e.preventDefault(); cycleTab(e.shiftKey ? -1 : 1); return; }
      if (ctrl && !e.shiftKey && /^Digit[1-9]$/.test(e.code)) {
        e.preventDefault();
        switchTabByIndex(Number(e.code.slice(5)) - 1);
        return;
      }
      if (ctrl && e.shiftKey && /^Digit[1-8]$/.test(e.code)) {
        e.preventDefault();
        setView(VIEW_KEYS[Number(e.code.slice(5)) - 1]);
        return;
      }
      if (ctrl && e.shiftKey && e.code === 'KeyN') { e.preventDefault(); newFolder(); return; }
      if (ctrl && !e.shiftKey && e.code === 'KeyC') {
        if (state.selection.size) { e.preventDefault(); copySelection(); }
        return;
      }
      if (ctrl && !e.shiftKey && e.code === 'KeyX') {
        if (state.selection.size) { e.preventDefault(); cutSelection(); }
        return;
      }
      if (ctrl && !e.shiftKey && e.code === 'KeyV') {
        if (state.clipboard && state.cwd) { e.preventDefault(); pasteClipboard(); }
        return;
      }
      if (ctrl && !e.shiftKey && e.code === 'KeyA') {
        if (state.atHome) return;
        e.preventDefault();
        const items = visibleItems();
        state.selection = new Set(items.map((i) => i.path));
        state.lastIndex = items.length - 1;
        updateSelectionUi();
        return;
      }
      if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); goHistory(-1); return; }
      if (e.altKey && e.key === 'ArrowRight') { e.preventDefault(); goHistory(1); return; }
      if (e.altKey && e.key === 'ArrowUp') { e.preventDefault(); if (state.parent) navigate(state.parent); return; }
      if (e.altKey && e.key === 'Enter') {
        e.preventDefault();
        const selP = selectedItems();
        if (selP.length === 1) showProperties(selP[0]);
        return;
      }
      if (e.altKey && (e.key === 'p' || e.key === 'P')) { e.preventDefault(); togglePane(e.shiftKey ? 'details' : 'preview'); return; }
      if ((e.altKey && (e.key === 'd' || e.key === 'D')) || (ctrl && !e.shiftKey && e.code === 'KeyL') || e.key === 'F4') {
        e.preventDefault(); enterAddressEdit(); return;
      }
      if ((ctrl && !e.shiftKey && e.code === 'KeyE') || (ctrl && !e.shiftKey && e.code === 'KeyF') || e.key === 'F3') {
        e.preventDefault();
        if (!$('searchInput').disabled) { $('searchInput').focus(); $('searchInput').select(); }
        return;
      }
      if (e.key === 'F5') { e.preventDefault(); refresh(); return; }
      if (e.key === 'F2' && state.selection.size === 1) { e.preventDefault(); renameSelected(); return; }
      if (e.key === 'Delete' && state.selection.size > 0) { e.preventDefault(); deleteSelected(); return; }
      if (e.key === 'Enter' && state.selection.size === 1) { e.preventDefault(); openSelected(); return; }
      if (e.key === 'Backspace') { e.preventDefault(); goHistory(-1); return; }
      if (e.shiftKey && e.key === 'F10') {
        e.preventDefault();
        const selK = selectedItems();
        const anchor = selK.length === 1 ? document.querySelector('.item.selected') : null;
        if (anchor) {
          const r = anchor.getBoundingClientRect();
          openSelectionMenu(r.left + 8, r.bottom + 4);
        } else {
          const r = $('fileArea').getBoundingClientRect();
          openEmptyMenu(r.left + 24, r.top + 24);
        }
        return;
      }
      if (state.atHome) return;
      if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
        const items = visibleItems();
        if (!items.length) return;
        e.preventDefault();
        let idx = -1;
        if (state.selection.size === 1) {
          const p0 = [...state.selection][0];
          idx = items.findIndex((i) => i.path === p0);
        }
        let next;
        if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = items.length - 1;
        else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = idx < 0 ? 0 : Math.min(items.length - 1, idx + 1);
        else next = idx < 0 ? items.length - 1 : Math.max(0, idx - 1);
        state.selection = new Set([items[next].path]);
        state.lastIndex = next;
        updateSelectionUi();
        const row = $('fileArea').querySelector('.item[data-index="' + next + '"]');
        if (row) row.scrollIntoView({ block: 'nearest' });
        return;
      }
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

    // Ctrl + mouse wheel changes the icon size in the icon views.
    area.addEventListener('wheel', (e) => {
      if (!e.ctrlKey || state.atHome) return;
      const sizes = ['small', 'medium', 'large', 'xlarge'];
      const i = sizes.indexOf(state.view);
      if (i < 0) return;
      e.preventDefault();
      const next = Math.min(sizes.length - 1, Math.max(0, i + (e.deltaY < 0 ? 1 : -1)));
      if (next !== i) setView(sizes[next]);
    }, { passive: false });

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
    // Start with one tab. The Home page is the first page, like Windows File Explorer.
    state.tabs = [{ id: state.nextTabId++, path: null, history: [], historyIndex: -1 }];
    state.activeTabId = state.tabs[0].id;
    $('sidebar').hidden = !state.navPane;
    renderTabs();
    // A folder path in the URL comes from Windows opening a folder with this app.
    const launchPath = new URLSearchParams(location.search).get('path');
    if (launchPath) {
      await navigate(launchPath);
      if (!state.cwd && !state.atHome) await navigate(health && health.root ? health.root : undefined);
    } else if (state.places && !state.places.restricted) {
      await navigate(HOME);
    } else {
      await navigate(health && health.root ? health.root : undefined);
    }
    if (state.aiEnabled) aiCheck();
  }

  start();
})();
