'use strict';
/* Construit max-device/JU06A_LiteControler_<version>.amxd a partir du device de l'utilisateur (max-device/base/JU06A_base.amxd) :
   mise en forme et cablage existants conserves ; on ajoute un module v8 qui, sur Program Change (0-63), lit le patch dans le JSON de l'editeur
   (moteur = selecteur [60/106] du device, sinon moteur du JSON) et envoie « set <valeur> » aux controles existants, + un commentaire.
   Usage : node tools/build_device.js [version]   (defaut : v1) */
const fs = require('fs'), path = require('path');
global.window = global; const R = p => path.join(__dirname, '..', 'renderer', p);
require(R('params.js')); const JU = global.JU;
const VERSION = process.argv[2] || 'v1';
const BASE = path.join(__dirname, '..', 'max-device', 'base', 'JU06A_base.amxd');
const OUT = path.join(__dirname, '..', 'max-device', `JU06A_LiteControler_${VERSION}.amxd`);

// cc -> [varname du controle existant, type] ; type s = 0-255 -> 0-127, r = brut, m = index de menu / de texte (table valeur du fichier -> index)
const MAP = {
  3: ['LFO[2]', 's'], 9: ['LFODelay', 's'], 13: ['LFO', 's'], 14: ['PWM', 's'], 18: ['Sub', 's'], 19: ['Noise', 's'], 20: ['HPF', 's'], 22: ['ENV', 's'], 23: ['VCFLFO', 's'], 24: ['KYBD', 's'],
  71: ['Res', 's'], 74: ['Cutoff', 's'], 26: ['Level', 's'], 73: ['Attack', 's'], 75: ['Decay', 's'], 27: ['Sustain', 's'], 72: ['Release', 's'],
  82: ['Time', 'r'], 83: ['Feedback', 'r'], 91: ['Delay[1]', 'r'], 87: ['Bend', 'r'], 5: ['Portamento[1]', 'r'],
  16: ['SQUARE', 'm', [0, 1]], 17: ['SAW', 'm', [0, 1]], 28: ['SUB', 'm', [0, 1]], 89: ['Delay ON', 'm', [0, 1]], 88: ['CLOCK', 'm', [0, 1]], 65: ['PortamentoON', 'm', [0, 1]],
  21: ['ENVMode', 'm', [0, 1]], 25: ['EnvGate', 'm', [0, 1]], 30: ['LFOTrigger', 'm', [0, 1]],
  93: ['Chorus Mode', 'm', [0, 1, 2, 3]], 29: ['LFO Waveform', 'm', [0, 1, 2, 3, 4, 5, 6]], 12: ['Range', 'm', [0, 1, 2]],
  15: ['PWMMod', 'm', [1, 0, 2]],           // menu ['LFO','MAN','ENV'] ; CC15 : 0 = MAN, 1 = LFO, 2 = ENV
  86: ['MonoPolyUnison', 'm', [1, 1, 0, 2]] // menu ['Solo','Poly','Unison'] ; CC86 : 0 = Poly, 2 = Solo, 3 = Unison (1 : Poly 2, non gere par le device -> Poly)
};
const MAPJ = {};
for (const [cc, [o, t, x]] of Object.entries(MAP)) {
  const p = JU.byCC[cc]; if (!p) throw new Error('CC sans parametre : ' + cc);
  if (t === 's' && p.hi !== 255) throw new Error('echelle ' + cc);
  if (t === 'm' && x.length !== p.hi + 1) throw new Error('table ' + cc);
  MAPJ[cc] = t === 'm' ? { o, k: p.key, t, x } : { o, k: p.key, t };
}
if (Object.keys(MAPJ).length !== 36) throw new Error('36 parametres attendus : ' + Object.keys(MAPJ).length);

const buf = fs.readFileSync(BASE);
if (buf.toString('latin1', 0, 4) !== 'ampf' || buf.toString('latin1', 8, 12) !== 'mmmm') throw new Error('en-tete');
let pos = 12, pre = null, ptch = null;
while (pos < buf.length) { const t = buf.toString('latin1', pos, pos + 4), n = buf.readUInt32LE(pos + 4); if (t === 'ptch') { ptch = buf.slice(pos + 8, pos + 8 + n); pre = buf.slice(0, pos); break; } pos += 8 + n; }
const root = JSON.parse(ptch.toString('utf-8').replace(/\0+$/, '')), P = root.patcher;
const byVar = {}; for (const b of P.boxes) if (b.box.varname) { if (byVar[b.box.varname]) throw new Error('varname en double : ' + b.box.varname); byVar[b.box.varname] = b.box; }
for (const [cc, m] of Object.entries(MAPJ)) if (!byVar[m.o]) throw new Error(`CC ${cc} : objet ${m.o} introuvable`);
const mid = P.boxes.find(b => b.box.maxclass === 'newobj' && b.box.text === 'midiin').box, eng = byVar['live.menu[3]'];
if (!eng || JSON.stringify(eng.saved_attribute_attributes.valueof.parameter_enum) !== '["60","106"]') throw new Error('selecteur 60/106 introuvable');
const ids = P.boxes.map(b => +b.box.id.replace('obj-', '')).filter(Number.isFinite); let nid = Math.max(...ids) + 1; const newId = () => 'obj-' + (nid++);

// ---- mise en page : le groupe LFO Waveform / Assign / LFO Trigger / Chorus descend (DY) pour laisser une zone libre en haut a droite (numero + nom du patch)
const DY = 24, MOVED = [];
for (const b of P.boxes) { const x = b.box; if (!x.presentation || !x.presentation_rect || x.maxclass === 'panel' || x === eng) continue; const r = x.presentation_rect;
  if (r[0] >= 1279 && r[0] < 1432 && r[1] >= 20 && r[1] < 130) { r[1] += DY; MOVED.push(x.id); } }
if (MOVED.length !== 7) throw new Error('objets deplaces : ' + MOVED.length + ' (7 attendus)');
const code = fs.readFileSync(path.join(__dirname, 'max_device.tpl.js'), 'utf-8').replace('__MAP__', JSON.stringify(MAPJ)).replace('__BUILD__', 'build ' + new Date().toISOString().slice(5, 16).replace('T', ' '));
new Function('inlets', 'outlets', 'outlet', 'Dict', 'Task', code.replace(/^inlets = 1;\noutlets = 1;/m, ''));
const vm = newId(), lb = newId(), cm = newId(), pp = newId();
P.boxes.push({ box: { id: vm, maxclass: 'v8.codebox', filename: '', numinlets: 1, numoutlets: 1, outlettype: [''], fontname: 'Arial Bold', fontsize: 10, patching_rect: [1000, 600, 420, 130], code } });
P.boxes.push({ box: { id: lb, maxclass: 'newobj', text: 'loadbang', numinlets: 1, numoutlets: 1, outlettype: ['bang'], fontname: 'Arial Bold', fontsize: 10, patching_rect: [1000, 560, 60, 20] } });
P.boxes.push({ box: { id: pp, maxclass: 'newobj', text: 'prepend engine', numinlets: 1, numoutlets: 1, outlettype: [''], fontname: 'Arial Bold', fontsize: 10, patching_rect: [1100, 560, 90, 20] } });
P.boxes.push({ box: { id: cm, maxclass: 'comment', varname: 'dumpinfo', numinlets: 1, numoutlets: 0, fontname: 'Arial', fontsize: 10, text: 'JSON : —', textcolor: [1, 1, 1, 1], patching_rect: [1000, 740, 120, 30], presentation: 1, presentation_rect: [1282, 3, 150, 43] } });
const link = (s, so, d, di) => P.lines.push({ patchline: { destination: [d, di], source: [s, so] } });
link(mid.id, 0, vm, 0); link(lb, 0, vm, 0); link(eng.id, 0, pp, 0); link(pp, 0, vm, 0); link(vm, 0, cm, 0);

const json = Buffer.from(JSON.stringify(root, null, '\t').replace(/\n/g, '\r\n') + '\0', 'utf-8');
const len = Buffer.alloc(4); len.writeUInt32LE(json.length); fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, Buffer.concat([pre, Buffer.from('ptch', 'latin1'), len, json]));
console.log(`${Object.keys(MAPJ).length} controles initialises -> ${OUT} (${Math.round(fs.statSync(OUT).size / 1024)} Ko)`);
