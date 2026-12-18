// Focus log — Windows desktop app (Electron main process)
const { app, BrowserWindow, Tray, Menu, globalShortcut, ipcMain, Notification, nativeImage, screen, shell } = require('electron');
const path = require('path');
const fs = require('fs');

if (!app.requestSingleInstanceLock()) { app.quit(); return; }

app.setAppUserModelId('com.focuslog.app'); // needed for Windows notifications

const ICON = path.join(__dirname, 'app', 'icon.png');
const dataFile = () => path.join(app.getPath('userData'), 'focuslog.json');
const prefFile = () => path.join(app.getPath('userData'), 'window.json');

let win = null, tray = null, quitting = false;
let prefs = { mini: false };
try { prefs = { ...prefs, ...JSON.parse(fs.readFileSync(prefFile(), 'utf8')) }; } catch {}
const savePrefs = () => { try { fs.writeFileSync(prefFile(), JSON.stringify(prefs)); } catch {} };

function createWindow() {
  const mini = prefs.mini;
  const size = mini
    ? { width: 300, height: 150, frame: false, resizable: false, alwaysOnTop: true, maximizable: false, ...(prefs.miniPos || {}) }
    : { width: 1100, height: 820, minWidth: 380, minHeight: 320, ...(prefs.fullPos || {}) };
  const w = new BrowserWindow({
    ...size,
    show: false,
    title: 'Focus log',
    icon: ICON,
    backgroundColor: '#ff4a1c',
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true },
  });
  if (mini) {
    w.setAlwaysOnTop(true, 'floating');
    if (!prefs.miniPos) {
      const wa = screen.getPrimaryDisplay().workArea;
      w.setPosition(wa.x + wa.width - 316, wa.y + 16);
    }
  }
  w.loadFile(path.join(__dirname, 'app', 'index.html'), { query: mini ? { mini: '1' } : {} });
  w.once('ready-to-show', () => w.show());
  w.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  const remember = () => {
    if (w.isDestroyed() || w.isMinimized() || w.isMaximized()) return;
    const [x, y] = w.getPosition();
    if (mini) prefs.miniPos = { x, y };
    else { const [width, height] = w.getSize(); prefs.fullPos = { x, y, width, height }; }
    savePrefs();
  };
  w.on('moved', remember);
  w.on('resized', remember);
  // Closing the window keeps the app running in the tray (like Telegram); Quit is in the tray menu.
  w.on('close', (e) => { if (!quitting) { e.preventDefault(); w.hide(); } });
  win = w;
}

function toggleMini() {
  prefs.mini = !prefs.mini;
  savePrefs();
  const old = win;
  createWindow();
  if (old && !old.isDestroyed()) { old.removeAllListeners('close'); old.destroy(); }
  updateTrayMenu();
}

function showWindow() {
  if (!win || win.isDestroyed()) createWindow();
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

let trayInfo = { label: 'Start', tooltip: 'Focus log', cats: [], sel: '' };
function updateTrayMenu() {
  if (!tray) return;
  const send = (c) => win && !win.isDestroyed() && win.webContents.send('cmd', c);
  tray.setToolTip(String(trayInfo.tooltip || 'Focus log').slice(0, 120));
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: trayInfo.label || 'Start / stop timer', click: () => send('toggle') },
    {
      label: 'Switch to',
      submenu: (trayInfo.cats || []).map((c) => ({ label: String(c.name), type: 'radio', checked: c.id === trayInfo.sel, click: () => send('switch:' + c.id) })),
    },
    { type: 'separator' },
    { label: prefs.mini ? 'Full window' : 'Mini timer (floats on top)', click: toggleMini },
    { label: 'Show Focus log', click: showWindow },
    {
      label: 'Start with Windows', type: 'checkbox',
      checked: app.getLoginItemSettings().openAtLogin,
      click: (item) => app.setLoginItemSettings({ openAtLogin: item.checked }),
    },
    { type: 'separator' },
    { label: 'Quit', click: () => { quitting = true; app.quit(); } },
  ]));
}

ipcMain.on('load', (e) => {
  try { e.returnValue = JSON.parse(fs.readFileSync(dataFile(), 'utf8')); } catch { e.returnValue = null; }
});
ipcMain.on('save', (_e, data) => {
  try {
    const tmp = dataFile() + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(data));
    fs.renameSync(tmp, dataFile());
  } catch (err) { console.error('save failed', err); }
});
ipcMain.on('mini', toggleMini);
ipcMain.on('tray', (_e, info) => { trayInfo = info || trayInfo; updateTrayMenu(); });
ipcMain.on('notify', (_e, body) => {
  if (Notification.isSupported()) new Notification({ title: 'Focus log', body: String(body).slice(0, 300), icon: ICON }).show();
});
ipcMain.on('show-data', () => shell.showItemInFolder(dataFile()));

app.on('second-instance', showWindow);
app.on('before-quit', () => { quitting = true; });
app.on('will-quit', () => globalShortcut.unregisterAll());

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createWindow();
  tray = new Tray(nativeImage.createFromPath(ICON).resize({ width: 16, height: 16 }));
  tray.on('click', showWindow);
  updateTrayMenu();
  // Alt+Shift+F starts/stops the timer from any app (Spotify, games, browser…)
  globalShortcut.register('Alt+Shift+F', () => win && !win.isDestroyed() && win.webContents.send('cmd', 'toggle'));
});
