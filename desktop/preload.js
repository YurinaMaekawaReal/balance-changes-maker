// The only bridge between the page and the computer: load/save the project file and save exports.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('pfDesktop', {
  load: () => ipcRenderer.invoke('pf:load'),
  save: json => ipcRenderer.invoke('pf:save', json),
  saveAs: (name, data) => ipcRenderer.invoke('pf:saveAs', name, data),
  openFolder: () => ipcRenderer.invoke('pf:openFolder'),
  info: () => ipcRenderer.invoke('pf:info'),
  onFlush: fn => ipcRenderer.on('pf:flush', async () => { try { await fn(); } finally { ipcRenderer.send('pf:flushed'); } })
});
// fonts bundled with the app, so the sheet looks the same offline
window.addEventListener('DOMContentLoaded', () => {
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'app://pf/fonts/fonts.css'; document.head.prepend(l);
});
