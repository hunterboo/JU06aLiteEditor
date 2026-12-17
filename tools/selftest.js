// Autotest : correspondance CC aller-retour et, si un dossier BACKUP est donne en argument, relecture / reecriture identique des .PRM.
// Usage : node tools/selftest.js [dossier_BACKUP]   (les fichiers de la sauvegarde sont des donnees Roland : ils ne sont pas dans le depot)
const fs = require('fs'), path = require('path');
global.window = undefined;
require('../renderer/params.js'); require('../renderer/codec.js');
const { PARAMS } = globalThis.JU, C = globalThis.Codec;
let bad = 0; const fail = m => { bad++; console.log('KO  ' + m); };
for (const p of PARAMS) for (let v = p.lo; v <= p.hi; v++) { const cc = C.toCC(p, v), r = C.fromCC(p, cc); if (cc < 0 || cc > 127 || (p.hi === 255 ? Math.abs(r - v) > 2 : r !== v)) fail(`CC ${p.id} ${v} -> ${cc} -> ${r}`); }
const dir = process.argv[2];
if (dir) {
  let n = 0;
  for (const f of fs.readdirSync(dir).filter(f => /^JU06A_PATCH\d+\.PRM$/.test(f))) {
    const raw = fs.readFileSync(path.join(dir, f)).toString('latin1'), pt = C.parsePatch(raw);
    if (!pt) { fail('lecture ' + f); continue; }
    if (C.serializePatch(pt) !== raw) fail('reecriture differente ' + f); else n++;
  }
  console.log(n + ' fichier(s) relus et reecrits a l\'identique');
}
console.log(PARAMS.length + ' parametres, ' + bad + ' anomalie(s)'); process.exit(bad ? 1 : 0);
