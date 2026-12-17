'use strict';
/* Verification hors Max : device genere = device de base + module v8 (rien d'autre n'est modifie) ; le module initialise les controles existants
   depuis le JSON de l'editeur, selon la semantique de CC du device. Usage : node tools/test_max_device.js max-device/JU06A_LiteControler_v1.amxd */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
global.window = global; require(path.join(__dirname, '..', 'renderer', 'params.js')); const JU = global.JU;
let bad = 0; const ko = m => { bad++; console.log('KO  ' + m); }, ok = m => console.log('ok  ' + m);
const readPatcher = f => { const b = fs.readFileSync(f); let pos = 12; while (pos < b.length) { const t = b.toString('latin1', pos, pos + 4), n = b.readUInt32LE(pos + 4); if (t === 'ptch') { if (pos + 8 + n !== b.length) throw new Error('ptch pas en fin de fichier'); return JSON.parse(b.toString('utf-8', pos + 8, pos + 8 + n).replace(/\0+$/, '')).patcher; } pos += 8 + n; } throw new Error('ptch'); };
const base = readPatcher(path.join(__dirname, '..', 'max-device', 'base', 'JU06A_base.amxd')), out = readPatcher(process.argv[2]);
const added = out.boxes.length - base.boxes.length; added === 4 ? ok('4 objets ajoutes (v8, loadbang, prepend, commentaire)') : ko('objets ajoutes : ' + added);
let moved = 0;
try { base.boxes.forEach((b, i) => { const o = JSON.parse(JSON.stringify(out.boxes[i])); const r0 = b.box.presentation_rect, r1 = o.box.presentation_rect;
  if (r0 && JSON.stringify(r0) !== JSON.stringify(r1)) { moved++; assert.strictEqual(r1[1], r0[1] + 24); assert.deepStrictEqual([r1[0], r1[2], r1[3]], [r0[0], r0[2], r0[3]]); o.box.presentation_rect = r0; }
  assert.deepStrictEqual(o, b); }); ok(`${base.boxes.length} objets d'origine inchanges, sauf ${moved} deplaces de 24 px vers le bas (presentation_rect uniquement)`); if (moved !== 7) ko('7 deplacements attendus'); } catch (e) { ko('objet d\'origine modifie : ' + e.message.slice(0, 120)); }
try { base.lines.forEach((l, i) => assert.deepStrictEqual(out.lines[i], l)); ok(`${base.lines.length} liaisons d'origine inchangees (+${out.lines.length - base.lines.length})`); } catch (e) { ko('liaison modifiee'); }
const box = out.boxes.map(b => b.box), v8 = box.find(b => b.maxclass === 'v8.codebox'), byVar = Object.fromEntries(box.filter(b => b.varname).map(b => [b.varname, b]));
// le commentaire ajoute ne chevauche aucun objet de la presentation d'origine
const cm = box.find(b => b.varname === 'dumpinfo').presentation_rect;
const clash = out.boxes.map(b => b.box).filter(b => b.varname !== 'dumpinfo').filter(b => b.presentation && b.presentation_rect && b.maxclass !== 'panel').filter(b => { const r = b.presentation_rect; return !(cm[0] + cm[2] <= r[0] || r[0] + r[2] <= cm[0] || cm[1] + cm[3] <= r[1] || r[1] + r[3] <= cm[1]); });
clash.length === 0 ? ok('commentaire sans chevauchement') : ko('chevauchement : ' + clash.map(b => b.varname || b.id).join(','));
const ctx = { out: [], sets: {} };
const sandbox = {
  outlet: (n, ...a) => ctx.out.push([n, ...a]),
  Dict: function () { this.root = null; this.import_json = () => { if (!sandbox.__json) throw new Error('absent'); this.root = sandbox.__json; };
    const nav = k => k.split('::').reduce((o, x) => (o === undefined || o === null ? undefined : o[x]), this.root);
    this.get = k => { const v = nav(k); if (v === undefined) throw new Error('cle'); return v; }; this.getkeys = k => { const v = nav(k); return v === undefined ? null : Object.keys(v); }; },
  Task: function (f, s) { this.schedule = () => f.call(s); }, Math, Array, String, Number, isNaN, parseInt, Object, Date,
  patcher: { getnamed: n => byVar[n] ? { message: (m, v) => { if (m !== 'set') ko('message autre que set : ' + m); ctx.sets[n] = v; } } : null }
};
vm.createContext(sandbox); sandbox.this = sandbox; vm.runInContext(v8.code, sandbox); vm.runInContext('this.patcher = patcher;', sandbox);
const MAP = vm.runInContext('MAP', sandbox), call = (f, ...a) => vm.runInContext(f, sandbox)(...a);
// JSON fictif : fichiers 5 et 69 differents (valeurs variees)
let seed = 4; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const mk = nm => { const v = {}; for (const p of JU.PARAMS) v[p.key] = p.hi === 255 ? Math.floor(rnd() * 256) : Math.floor(rnd() * (p.hi + 1)); return { name: nm, v }; };
const P5 = mk('Patch cinq'), P69 = mk('Patch soixante-neuf');
sandbox.__json = { engine: '106', firstHalf: '106', imported: '2026-12-02T17:49:28.000Z', patches: { 5: P5, 69: P69 } };
const names = () => Object.keys(MAP).length;
const check = (pt, label) => {
  let n = 0;
  for (const [cc, m] of Object.entries(MAP)) {
    const p = JU.byCC[cc], raw = pt.v[p.key]; let exp = raw;
    if (m.t === 's') exp = Math.round(raw * 127 / 255);
    if (m.t === 'm') exp = m.x[raw];
    const got = ctx.sets[m.o]; if (got !== exp) ko(`${label} CC ${cc} ${p.id} (${m.o}) : ${got} != ${exp}`); else n++;
    const cl = byVar[m.o].maxclass; if (!cl.startsWith('live.')) ko('classe ' + m.o);
  }
  n === names() ? ok(`${label} : ${n} controles initialises`) : ko(label);
};
call('loadbang'); ctx.sets = {};
call('msg_int', 0xC0); call('msg_int', 4);                                    // PC 4 -> moteur du JSON (106) + firstHalf 106 -> fichier 5
check(P5, 'moteur JSON 106, PC 4');
let lab = ctx.out.filter(o => o[0] === 0).map(o => o[2]).pop(); /^JUNO-106 {2}#5\nPatch cinq\nBackup importé le 0?2\/12\/26$/.test(lab) ? ok('commentaire : ' + JSON.stringify(lab)) : ko('commentaire : ' + JSON.stringify(lab));
ctx.sets = {}; call('engine', 0);                                              // selecteur 60 -> fichier 69 (2e moitie), re-affiche le patch courant
check(P69, 'selecteur 60 (re-affichage automatique)');
ctx.sets = {}; call('engine', 1); check(P5, 'selecteur 106');
ctx.sets = {}; call('msg_int', 0xC0); call('msg_int', 64); Object.keys(ctx.sets).length === 0 ? ok('PC > 63 ignore') : ko('PC 64 traite');
// donnees de controle ignorees
ctx.sets = {}; [0xB0, 74, 100].forEach(b => call('msg_int', b)); Object.keys(ctx.sets).length === 0 ? ok('CC ignore') : ko('CC traite');
// patch absent
call('engine', 1); ctx.out = []; call('msg_int', 0xC0); call('msg_int', 10); /absent du JSON/.test(ctx.out.pop()[2]) ? ok('patch absent signale') : ko('patch absent');
// JSON absent
sandbox.__json = null; call('msg_int', 0xC0); call('msg_int', 4);
// firstHalf = 60 : moteur 60 -> fichiers 1-64
sandbox.__json = { engine: '60', imported: null, patches: { 5: P5, 69: P69 } };
call('load'); call('engine', 0); ctx.sets = {}; call('msg_int', 0xC0); call('msg_int', 4); check(P5, 'firstHalf 60, moteur 60 -> fichier 5');
console.log(bad ? `${bad} ECHEC(S)` : 'TOUT OK'); process.exit(bad ? 1 : 0);
