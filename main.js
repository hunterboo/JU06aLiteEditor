const { app, BrowserWindow, ipcMain, dialog, session, Menu } = require('electron');
const fs = require('fs');
const path = require('path');

// Un seul dossier pour tout : %APPDATA%/JU-06A Editor Lite (patchs JSON, copies de securite et donnees Chromium)
const DATA_DIR = path.join(app.getPath('appData'), 'JU-06A Editor Lite');
const JSON_FILE = path.join(DATA_DIR, 'JU06APatchs.json');
app.setPath('userData', DATA_DIR);
try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch (e) { /* sans gravite */ }
let wroteOnce = false;

function createWindow() {
  const win = new BrowserWindow({
    width: 1400, height: 900, minWidth: 1000, minHeight: 650, backgroundColor: '#1b1f27',
    title: 'JU-06A Editor Lite',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false }
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

app.whenReady().then(() => {
  // Web MIDI autorise sans fenetre de confirmation
  const ok = p => p === 'midi' || p === 'midiSysex';
  session.defaultSession.setPermissionRequestHandler((_wc, perm, cb) => cb(ok(perm)));
  session.defaultSession.setPermissionCheckHandler((_wc, perm) => ok(perm));

  ipcMain.handle('store:read', () => {
    try { return { ok: true, text: fs.readFileSync(JSON_FILE, 'utf8'), path: JSON_FILE }; }
    catch (e) { return { ok: false, path: JSON_FILE }; }
  });
  ipcMain.handle('store:write', (_e, text) => {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      if (fs.existsSync(JSON_FILE) && !wroteOnce) fs.copyFileSync(JSON_FILE, path.join(DATA_DIR, 'JU06APatchs.bak.json'));
      wroteOnce = true; fs.writeFileSync(JSON_FILE, text, 'utf8'); return { ok: true, path: JSON_FILE };
    } catch (e) { return { ok: false, error: String(e), path: JSON_FILE }; }
  });
  const DLG = {
    fr: { open: 'Choisir le dossier BACKUP copié depuis le disque « JU-06A »', restore: 'Choisir le dossier RESTORE du disque « JU-06A »' },
    en: { open: 'Choose the BACKUP folder copied from the "JU-06A" disk', restore: 'Choose the RESTORE folder of the "JU-06A" disk' }
  };
  const dlg = lang => DLG[lang === 'en' ? 'en' : 'fr'];
  // Import : lit les .PRM du dossier choisi et en garde une copie intacte dans %APPDATA%/JU-06A Editor Lite/backups/<date>
  ipcMain.handle('backup:open', async (_e, lang) => {
    const r = await dialog.showOpenDialog({ title: dlg(lang).open, properties: ['openDirectory'] });
    if (r.canceled || !r.filePaths.length) return { ok: false };
    const dir = r.filePaths[0], files = [];
    try {
      for (const n of fs.readdirSync(dir)) if (/\.PRM$/i.test(n)) files.push({ name: n, text: fs.readFileSync(path.join(dir, n)).toString('latin1') });
      let copy = '';
      if (files.length) {
        const d = new Date(), p2 = x => String(x).padStart(2, '0');
        copy = path.join(DATA_DIR, 'backups', `BACKUP_${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`);
        fs.mkdirSync(copy, { recursive: true });
        for (const f of files) fs.writeFileSync(path.join(copy, path.basename(f.name)), Buffer.from(f.text, 'latin1'));
      }
      return { ok: true, dir, files, copy };
    } catch (e) { return { ok: false, error: String(e) }; }
  });
  // Ecriture : demande le dossier RESTORE du disque du synthe puis y ecrit les fichiers (octets identiques au texte, latin1)
  ipcMain.handle('restore:write', async (_e, files, lang) => {
    const r = await dialog.showOpenDialog({ title: dlg(lang).restore, properties: ['openDirectory'] });
    if (r.canceled || !r.filePaths.length) return { ok: false, canceled: true };
    try {
      for (const f of files) fs.writeFileSync(path.join(r.filePaths[0], path.basename(f.name)), Buffer.from(f.text, 'latin1'));
      return { ok: true, dir: r.filePaths[0], n: files.length };
    } catch (e) { return { ok: false, error: String(e) }; }
  });
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
