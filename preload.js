// Bridge between the page and the Windows app. Only these functions are exposed.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('focusApp', {
  isMini: new URLSearchParams(location.search).get('mini') === '1',
  load: () => ipcRenderer.sendSync('load'),
  save: (data) => ipcRenderer.send('save', data),
  toggleMini: () => ipcRenderer.send('mini'),
  tray: (info) => ipcRenderer.send('tray', info),
  notify: (text) => ipcRenderer.send('notify', text),
  showData: () => ipcRenderer.send('show-data'),
  onCmd: (cb) => ipcRenderer.on('cmd', (_e, c) => cb(c)),
});
