// Patch Forge desktop app: runs index.html in its own window and saves the project as a real file on disk.
const { app, BrowserWindow, protocol, net, ipcMain, dialog, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const ROOT = path.join(__dirname, '..');
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }
]);

const dataDir = () => path.join(app.getPath('documents'), 'Patch Forge');
const projectFile = () => path.join(dataDir(), 'project.json');
const backupDir = () => path.join(dataDir(), 'backups');
const BACKUP_EVERY_MS = 10 * 60 * 1000, KEEP_BACKUPS = 50;
let lastBackup = 0;

function stamp(d = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`;
}
function backupNow() {
  if (!fs.existsSync(projectFile())) return;
  fs.mkdirSync(backupDir(), { recursive: true });
  fs.copyFileSync(projectFile(), path.join(backupDir(), `project-${stamp()}.json`));
  const old = fs.readdirSync(backupDir()).filter(f => /^project-.*\.json$/.test(f)).sort();
  old.slice(0, Math.max(0, old.length - KEEP_BACKUPS)).forEach(f => fs.rmSync(path.join(backupDir(), f)));
  lastBackup = Date.now();
}

ipcMain.handle('pf:load', () => (fs.existsSync(projectFile()) ? fs.readFileSync(projectFile(), 'utf8') : null));
ipcMain.handle('pf:save', (_e, json) => {
  if (typeof json !== 'string' || !json.startsWith('{')) throw new Error('bad project');
  fs.mkdirSync(dataDir(), { recursive: true });
  if (Date.now() - lastBackup > BACKUP_EVERY_MS) backupNow();
  const tmp = projectFile() + '.tmp';
  fs.writeFileSync(tmp, json, 'utf8');
  fs.renameSync(tmp, projectFile()); // never leaves a half-written project.json behind
  return { path: projectFile() };
});
ipcMain.handle('pf:saveAs', async (e, name, data) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const ext = path.extname(String(name)).slice(1).toLowerCase();
  const filters = ext === 'png' ? [{ name: 'PNG image', extensions: ['png'] }] : ext === 'json' ? [{ name: 'Patch Forge project', extensions: ['json'] }] : [];
  const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath(ext === 'png' ? 'pictures' : 'documents'), path.basename(String(name))), filters });
  if (r.canceled || !r.filePath) return { canceled: true };
  fs.writeFileSync(r.filePath, typeof data === 'string' ? data : Buffer.from(data));
  return { path: r.filePath };
});
ipcMain.handle('pf:openFolder', () => { fs.mkdirSync(dataDir(), { recursive: true }); return shell.openPath(dataDir()); });
ipcMain.handle('pf:info', () => ({ dataDir: dataDir(), projectFile: projectFile() }));

function createWindow() {
  const win = new BrowserWindow({
    width: 1500, height: 940, minWidth: 900, minHeight: 600, backgroundColor: '#0a0c12', title: 'Patch Forge',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://pf/')) e.preventDefault(); });
  // let the page write any pending changes before the window closes
  let flushed = false;
  win.on('close', e => {
    if (flushed) return;
    e.preventDefault();
    const done = () => { flushed = true; win.close(); };
    ipcMain.once('pf:flushed', done);
    setTimeout(done, 3000);
    win.webContents.send('pf:flush');
  });
  win.loadURL('app://pf/index.html');
  return win;
}

if (!app.requestSingleInstanceLock()) app.quit(); // two windows would overwrite each other's saves
else {
  app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
  app.whenReady().then(() => {
    protocol.handle('app', req => {
      const u = new URL(req.url);
      const rel = decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname);
      const file = path.normalize(path.join(ROOT, rel));
      if (!file.startsWith(ROOT + path.sep)) return new Response('Not found', { status: 404 });
      return net.fetch(pathToFileURL(file).toString());
    });
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
      { label: 'File', submenu: [
        { label: 'Open Save Folder', click: () => { fs.mkdirSync(dataDir(), { recursive: true }); shell.openPath(dataDir()); } },
        { label: 'Back Up Now', click: () => { backupNow(); shell.openPath(backupDir()); } },
        { type: 'separator' }, process.platform === 'darwin' ? { role: 'close' } : { role: 'quit' }
      ] },
      { role: 'editMenu' },
      { label: 'View', submenu: [{ role: 'reload' }, { role: 'toggleDevTools' }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }] }
    ]));
    createWindow();
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
