// Windows/Mac shell: shows the exported web build (dist/) in a desktop window.
const { app, BrowserWindow, Menu, dialog, nativeTheme, net, protocol } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// The packaged app runs a bundled copy of this file from build/, so dist/ is one level up either way.
const DIST = path.join(__dirname, '..', 'dist');
const UPDATE_CHECK_EVERY = 4 * 60 * 60 * 1000;

// Chores are saved per origin, so changing this address would lose them.
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);
app.setName('Chorelendar');

let win;
function createWindow() {
  win = new BrowserWindow({
    width: 1180, height: 780, minWidth: 420, minHeight: 520,
    title: 'Chorelendar',
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#1c1c1e' : '#ffffff',
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => { if (!e.url.startsWith('app://chorelendar/')) e.preventDefault(); });
  win.loadURL('app://chorelendar/index.html');
}

// New versions come from this repo's GitHub releases. They download in the
// background and install on restart, or the next time the app closes.
function startUpdates() {
  if (!app.isPackaged) return;
  let asked = false;
  autoUpdater.on('update-downloaded', async info => {
    if (asked || !win || win.isDestroyed()) return;
    asked = true;
    const { response } = await dialog.showMessageBox(win, {
      type: 'info',
      title: 'Update ready',
      message: `Chorelendar ${info.version} is ready to install.`,
      detail: 'Restart now to update, or it will install the next time you close Chorelendar.',
      buttons: ['Restart now', 'Later'],
      defaultId: 0,
      cancelId: 1,
    });
    if (response === 0) autoUpdater.quitAndInstall();
  });
  autoUpdater.on('error', err => console.error('Update check failed:', err.message));
  const check = () => autoUpdater.checkForUpdates().catch(() => { /* offline: try again later */ });
  check();
  setInterval(check, UPDATE_CHECK_EVERY);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => {
    if (!win || win.isDestroyed()) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.whenReady().then(() => {
    if (process.platform !== 'darwin') Menu.setApplicationMenu(null);
    protocol.handle('app', req => {
      const file = path.join(DIST, decodeURIComponent(new URL(req.url).pathname));
      if (!file.startsWith(DIST + path.sep)) return new Response('Not found', { status: 404 });
      return net.fetch(pathToFileURL(file).toString());
    });
    createWindow();
    startUpdates();
    app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
