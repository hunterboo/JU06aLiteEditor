'use strict';
const APP_VERSION = '0.1.2';
const $ = s => document.querySelector(s);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const { PARAMS } = JU;
const SECS = ['LFO', 'DCO', 'Filter', 'Env', 'FX', 'Play'];

// ---------------------------------------------------------------- donnees
// patches[n] (n = 1..128 = numero du fichier JU06A_PATCHn.PRM de la sauvegarde USB) = { name, v:{CLE:valeur} }
// orig[n] = version connue du synthe (a l'import, puis apres une ecriture) : un patch different de orig est « modifie ».
// Le synthe n'indique pas son moteur (bouton [60/106]) : store.engine le precise ; store.firstHalf = moteur des fichiers 1-64 (CONFIRME par l'utilisateur : fichiers 1-64 = JUNO-60, 65-128 = JUNO-106).
const store = { engine: '106', firstHalf: '60', patches: {}, orig: {}, files: {}, imported: null };
let sel = 1, filter = '', bufSel = null, lastSent = {}, midi = { inp: null, out: null };
const patchOf = n => store.patches[n];
const isMod = n => { const a = store.patches[n], o = store.orig[n]; return !!(a && o && !Codec.same(a, o)); };
const base = () => store.engine === store.firstHalf ? 0 : 64;           // fichier = base + emplacement (0-63) + 1
const fileOf = slot => base() + slot + 1;
const slotOf = n => (n - 1) % 64;
const labelOfSlot = s => `${(s >> 3) + 1}-${(s & 7) + 1}`;
const modifiedList = () => Object.keys(store.patches).map(Number).filter(isMod).sort((a, b) => a - b);

function storeJson() {
  const patches = {}, synth = {};
  for (const [n, p] of Object.entries(store.patches)) { patches[n] = { name: p.name, v: p.v }; if (isMod(+n)) synth[n] = { name: store.orig[n].name, v: store.orig[n].v }; }
  return JSON.stringify({ version: 1, engine: store.engine, firstHalf: store.firstHalf, imported: store.imported, count: Object.keys(patches).length, patches, synth, files: store.files }, null, 1);
}
function loadStoreJson(text) {
  const j = JSON.parse(text); store.engine = j.engine === '60' ? '60' : '106'; store.firstHalf = j.firstHalf === '106' ? '106' : '60'; store.imported = j.imported || null;
  store.patches = {}; store.orig = {}; store.files = j.files || {};
  for (const [n, p] of Object.entries(j.patches || {})) { store.patches[n] = Codec.clone(p); store.orig[n] = j.synth && j.synth[n] ? Codec.clone(j.synth[n]) : Codec.clone(p); }
  return Object.keys(store.patches).length;
}
async function persist() {
  const M = I18N.M();
  if (!window.api) { $('#storeState').textContent = M.browser; return; }
  const r = await window.api.writeStore(storeJson());
  $('#storeState').textContent = r.ok ? M.stored(Object.keys(store.patches).length, r.path) : M.saveFail(r.error);
}
let saveTimer = null; const persistSoon = () => { clearTimeout(saveTimer); saveTimer = setTimeout(persist, 1200); };

// ---------------------------------------------------------------- import / ecriture de la sauvegarde USB
function importFiles(list) {
  const M = I18N.M(), patches = {}, files = {}, bad = [];
  for (const f of list) {
    const m = /^JU06A_PATCH(\d+)\.PRM$/i.exec(f.name);
    if (m && +m[1] >= 1 && +m[1] <= 128) { const pt = Codec.parsePatch(f.text); if (pt) patches[+m[1]] = pt; else bad.push(f.name); }
    else if (/\.PRM$/i.test(f.name)) files[f.name] = f.text;
  }
  const n = Object.keys(patches).length;
  if (!n) { $('#storeState').textContent = M.importNone; return null; }
  if (modifiedList().length && !confirm(M.importConfirm(modifiedList().length))) return null;
  store.patches = {}; store.orig = {}; store.files = files; store.imported = new Date().toISOString();
  for (const [k, pt] of Object.entries(patches)) { store.patches[k] = pt; store.orig[k] = Codec.clone(pt); }
  if (!store.patches[sel]) sel = +Object.keys(store.patches).sort((a, b) => a - b)[0];
  buildList(); render(); persistSoon();
  return { n, o: Object.keys(files).length, bad };
}
async function doImport() {
  const M = I18N.M();
  if (window.api) {
    const r = await window.api.openBackup(I18N.lang()); if (!r.ok) { if (r.error) $('#storeState').textContent = M.saveFail(r.error); return; }
    const res = importFiles(r.files); if (!res) return;
    $('#storeState').textContent = M.imported(res.n, res.o, r.copy) + (res.bad.length ? ' — ' + M.importBad(res.bad.join(', ')) : '');
  } else $('#dirPick').click();
}
async function readPickedDir(fileList) {
  const list = []; for (const f of fileList) if (/\.PRM$/i.test(f.name)) list.push({ name: f.name, text: new TextDecoder('latin1').decode(await f.arrayBuffer()) });
  const res = importFiles(list); if (res) $('#storeState').textContent = I18N.M().imported(res.n, res.o, '');
}
function restoreFiles(full) {
  const files = [];
  const nums = full ? Object.keys(store.patches).map(Number).sort((a, b) => a - b) : modifiedList();
  for (const n of nums) files.push({ name: `JU06A_PATCH${n}.PRM`, text: Codec.serializePatch(store.patches[n]) });
  if (full) for (const [name, text] of Object.entries(store.files)) files.push({ name, text });
  return files;
}
async function storeModified() {
  const M = I18N.M(), mods = modifiedList(), full = $('#fullRestore').checked;
  if (!mods.length) { $('#storeState').textContent = M.storeNone; return; }
  if (!window.api) { $('#storeState').textContent = M.storeBrowser; return; }
  if (!confirm(M.storeConfirm(mods.length, full) + '\n\n' + mods.map(n => `${labelOfSlot(slotOf(n))} (${n}) · ${store.patches[n].name}`).join('\n'))) return;
  const files = restoreFiles(full), r = await window.api.writeRestore(files, I18N.lang());
  if (r.canceled) return;
  if (!r.ok) { $('#storeState').textContent = M.storeFail(r.error); return; }
  for (const n of (full ? Object.keys(store.patches) : mods)) store.orig[n] = Codec.clone(store.patches[n]);
  persist(); buildList(); refreshMeta();
  $('#storeState').textContent = M.storeDone(r.n, r.dir);
}
function updateStoreBtn() { const n = modifiedList().length, b = $('#btnStore'); if (b) { b.textContent = I18N.M().btnStore + (n ? I18N.M().storeCount(n) : ''); b.disabled = !n; } }

// ---------------------------------------------------------------- MIDI (CC uniquement : le JU-06A n'a pas de lecture SysEx)
const chan = () => +$('#midiCh').value - 1;
function sendBytes(b, label) {
  if (!midi.out) { $('#lastOut').textContent = I18N.M().noOut; return false; }
  midi.out.send(b); if (label) $('#lastOut').textContent = I18N.M().msgOut(label); return true;
}
function sendParam(p, v) {
  if (!$('#live').checked) return;
  lastSent[p.id] = Date.now();
  sendBytes(Codec.ccMessage(p, v, chan()), `${p.name} = ${Codec.labelOf(p, v)} (CC ${p.cc})`);
}
function resend() {
  const pt = patchOf(sel); if (!pt) return;
  if (!midi.out) { $('#lastOut').textContent = I18N.M().noOut; return; }
  for (const p of PARAMS) { lastSent[p.id] = Date.now(); midi.out.send(Codec.ccMessage(p, pt.v[p.key], chan())); }
  bufSel = sel; $('#lastOut').textContent = I18N.M().sent(PARAMS.length);
}
function onMidi(ev) {
  const d = ev.data, M = I18N.M(); if (d[0] >= 0xF0) return;
  const st = d[0] & 0xF0; if ((d[0] & 0x0F) !== chan() || st < 0x80 || st > 0xEF) return;
  if (st === 0xC0) {
    $('#lastIn').textContent = M.msgIn('Program Change ' + (d[1] + 1));
    if (d[1] < 64) { bufSel = fileOf(d[1]); if ($('#follow').checked && store.patches[bufSel]) select(bufSel); }
  } else if (st === 0xB0) {
    const p = JU.byCC[d[1]]; if (!p || !$('#syncIn').checked) return;
    if (Date.now() - (lastSent[p.id] || 0) < 300) return;
    const key = bufSel && store.patches[bufSel] ? bufSel : sel, pt = store.patches[key]; if (!pt) return;
    const v = Codec.clamp(p, Codec.fromCC(p, d[2]));
    $('#lastIn').textContent = M.msgIn(`${p.name} = ${Codec.labelOf(p, v)} (CC ${p.cc})`);
    if (pt.v[p.key] !== v) { pt.v[p.key] = v; persistSoon(); if (key === sel) { if (refs[p.id]) refs[p.id].set(v, true); refreshMeta(); } else buildList(); }
  }
}
function bindPorts() {
  const a = bindPorts.access; if (!a) return;
  if (midi.inp) midi.inp.onmidimessage = null;
  midi.inp = a.inputs.get($('#midiIn').value) || null; midi.out = a.outputs.get($('#midiOut').value) || null;
  if (midi.inp) midi.inp.onmidimessage = onMidi;
  try { localStorage.setItem('ju06a.in', $('#midiIn').value); localStorage.setItem('ju06a.out', $('#midiOut').value); localStorage.setItem('ju06a.ch', $('#midiCh').value); } catch (e) {}
  refreshMeta();
}
async function initMidi() {
  const M = I18N.M(), st = $('#midiState');
  if (!navigator.requestMIDIAccess) { st.textContent = M.midiNone; return; }
  try {
    const a = await navigator.requestMIDIAccess({ sysex: false }); bindPorts.access = a;
    const fill = (selEl, ports, key) => {
      selEl.textContent = ''; selEl.append(new Option('—', ''));
      let saved = ''; try { saved = localStorage.getItem(key) || ''; } catch (e) {}
      for (const p of ports.values()) selEl.append(new Option(p.name, p.id));
      const hit = [...ports.values()].find(p => p.id === saved) || [...ports.values()].find(p => /JU-06A/i.test(p.name));
      if (hit) selEl.value = hit.id;
    };
    const refill = () => { fill($('#midiIn'), a.inputs, 'ju06a.in'); fill($('#midiOut'), a.outputs, 'ju06a.out'); st.textContent = M.midiOk(a.inputs.size, a.outputs.size); bindPorts(); };
    a.onstatechange = refill; refill();
  } catch (e) { st.textContent = M.midiDenied + e.message; }
}

// ---------------------------------------------------------------- edition
const refs = {};
function setValue(p, v) {
  const pt = patchOf(sel); if (!pt) return;
  v = Codec.clamp(p, v); if (pt.v[p.key] === v) return;
  if (bufSel !== sel && $('#live').checked && midi.out) { pt.v[p.key] = v; persistSoon(); refreshMeta(); resend(); return; }   // le tampon du synthe contient un autre patch : on le remplace d'abord
  pt.v[p.key] = v; persistSoon(); refreshMeta(); sendParam(p, v);
}
function flash(box) { box.classList.add('rx'); clearTimeout(box._t); box._t = setTimeout(() => box.classList.remove('rx'), 400); }
function control(p) {
  const M = I18N.M(), box = el('div', 'ctl'); box.appendChild(el('div', 'n', p.name + (p.q ? ' ?' : '')));
  if (p.q) box.title = M.unsure.trim();
  if (p.toggle) {
    box.className = 'ctl sw'; const b = el('button', 'tg', '');
    const set = v => { b.classList.toggle('on', v === 1); b.textContent = v === 1 ? 'ON' : 'OFF'; b._v = v; };
    b.onclick = () => { const v = b._v === 1 ? 0 : 1; set(v); setValue(p, v); };
    box.appendChild(b); refs[p.id] = { set, box }; return box;
  }
  if (p.hi - p.lo < 8) {
    box.className = 'ctl sw'; const s = document.createElement('select');
    for (let v = p.lo; v <= p.hi; v++) { const o = el('option', '', Codec.labelOf(p, v)); o.value = v; s.appendChild(o); }
    s.onchange = () => setValue(p, +s.value); box.appendChild(s);
    refs[p.id] = { set: (v, rx) => { s.value = v; if (rx) flash(box); }, box }; return box;
  }
  const r = document.createElement('input'); r.type = 'range'; r.min = p.lo; r.max = p.hi; r.step = 1; r.title = M.dblReset;
  const val = el('div', 'v', '');
  r.oninput = () => { val.textContent = Codec.labelOf(p, +r.value); setValue(p, +r.value); };
  r.ondblclick = () => { r.value = p.def; r.oninput(); };
  box.appendChild(r); box.appendChild(val);
  refs[p.id] = { set: (v, rx) => { r.value = v; val.textContent = Codec.labelOf(p, v); if (rx) flash(box); }, box };
  return box;
}
function render() {
  const M = I18N.M(), panel = $('#panel'); panel.innerHTML = ''; for (const k of Object.keys(refs)) delete refs[k];
  const pt = patchOf(sel);
  if (!pt) { panel.appendChild(el('div', 'hint', M.empty)); refreshMeta(); return; }
  for (const s of SECS) {
    const sec = el('div', 'sec'); sec.appendChild(el('h3', '', M.secs[s]));
    for (const p of PARAMS) if (p.sec === s) { sec.appendChild(control(p)); refs[p.id].set(pt.v[p.key]); }
    panel.appendChild(sec);
  }
  refreshMeta();
}
function refreshMeta() {
  const M = I18N.M(), pt = patchOf(sel);
  $('#pnum').textContent = pt ? M.patchNo(...labelOfSlot(slotOf(sel)).split('-')) + ' · ' + (store.engine === '60' ? 'JUNO-60' : 'JUNO-106') + ` (${sel})` : '';
  const pn = $('#pname'); if (document.activeElement !== pn) pn.value = pt ? pt.name.trimEnd() : '';
  pn.disabled = !pt; $('#pmod').textContent = isMod(sel) ? '● ' + M.modified : '';
  $('#btnRevert').disabled = !isMod(sel); $('#btnResend').disabled = !pt || !midi.out;
  buildList();
}
function select(n) { sel = n; render(); }
function buildList() {
  updateStoreBtn();
  const ul = $('#list'); ul.innerHTML = ''; const f = filter.toLowerCase();
  for (let s = 0; s < 64; s++) {
    const n = fileOf(s), pt = store.patches[n]; if (!pt) continue;
    if (f && !(pt.name.toLowerCase().includes(f) || labelOfSlot(s) === f)) continue;
    const li = el('li', (n === sel ? 'sel ' : '') + (isMod(n) ? 'mod' : ''));
    li.appendChild(el('b', '', labelOfSlot(s))); li.appendChild(el('span', '', pt.name.trimEnd()));
    if (isMod(n)) li.appendChild(el('i', '', ' ●'));
    li.onclick = () => { select(n); if ($('#live').checked && midi.out) resend(); };
    ul.appendChild(li);
  }
}
function wire() {
  $('#btnImport').onclick = doImport; $('#btnStore').onclick = storeModified;
  $('#dirPick').onchange = e => { readPickedDir(e.target.files); e.target.value = ''; };
  $('#btnRevert').onclick = () => { const o = store.orig[sel]; if (o) { store.patches[sel] = Codec.clone(o); persistSoon(); render(); if ($('#live').checked) resend(); } };
  $('#btnResend').onclick = resend;
  $('#pname').oninput = e => { const pt = patchOf(sel); if (pt) { pt.name = e.target.value.replace(/[^\x20-\x7E]/g, '?').slice(0, Codec.NAME_LEN).padEnd(Codec.NAME_LEN); persistSoon(); buildList(); $('#pmod').textContent = isMod(sel) ? '● ' + I18N.M().modified : ''; $('#btnRevert').disabled = !isMod(sel); } };
  $('#search').oninput = e => { filter = e.target.value; buildList(); };
  $('#engine').onchange = e => { const slot = slotOf(sel); store.engine = e.target.value; sel = fileOf(slot); persistSoon(); bufSel = null; render(); };
  $('#firstHalf').onchange = e => { const slot = slotOf(sel); store.firstHalf = e.target.value; sel = fileOf(slot); persistSoon(); bufSel = null; render(); };
  $('#midiIn').onchange = $('#midiOut').onchange = $('#midiCh').onchange = bindPorts;
  $('#langToggle').onclick = () => I18N.setLang(I18N.lang() === 'fr' ? 'en' : 'fr');
  const ch = $('#midiCh'); for (let i = 1; i <= 16; i++) ch.append(new Option(String(i), String(i)));
  try { ch.value = localStorage.getItem('ju06a.ch') || '1'; } catch (e) {}
}
async function init() {
  I18N.onChange(() => { I18N.apply(); $('#langToggle').textContent = I18N.lang() === 'fr' ? 'EN' : 'FR'; render(); });
  wire(); I18N.apply(); $('#langToggle').textContent = I18N.lang() === 'fr' ? 'EN' : 'FR';
  if (window.api) { const r = await window.api.readStore(); if (r.ok) { try { const n = loadStoreJson(r.text); $('#storeState').textContent = I18N.M().stored(n, r.path); } catch (e) { $('#storeState').textContent = I18N.M().saveFail(e.message); } } }
  $('#engine').value = store.engine; $('#firstHalf').value = store.firstHalf;
  const first = fileOf(0); if (store.patches[first]) sel = first;
  buildList(); render(); $('#foot').textContent = 'JU-06A Editor Lite v' + APP_VERSION; initMidi();
}
init();
