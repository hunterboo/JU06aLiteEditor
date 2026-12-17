const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  readStore: () => ipcRenderer.invoke('store:read'),
  writeStore: text => ipcRenderer.invoke('store:write', text),
  openBackup: lang => ipcRenderer.invoke('backup:open', lang),
  writeRestore: (files, lang) => ipcRenderer.invoke('restore:write', files, lang)
});
