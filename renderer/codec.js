'use strict';
/* JU-06A : lecture / ecriture des fichiers .PRM de la sauvegarde USB, et correspondance valeurs <-> CC. */
(function (root) {
  const { PARAMS, ORDER, byKey } = root.JU;
  const NAME_LEN = 16;
  const CRLF = '\r\n';
  // ---- fichiers texte "CLE (valeur);" (cle completee a 16 colonnes, PATCH_NAME sans espaces), lignes separees par CRLF, sans CRLF final
  function parsePatch(text) {
    const v = {}; let name = null;
    for (const ln of text.split(/\r?\n/)) {
      const m = ln.match(/^([A-Z_ ]+?)\s*\((.*)\);\s*$/); if (!m) continue;
      if (m[1] === 'PATCH_NAME') name = m[2]; else if (byKey[m[1]]) v[m[1]] = parseInt(m[2], 10);
    }
    if (name === null || PARAMS.some(p => !(p.key in v) || isNaN(v[p.key]))) return null;
    return { name, v };
  }
  function serializePatch(pt) {
    const out = ORDER.map(k => k.padEnd(16) + '(' + pt.v[k] + ');');
    const nm = String(pt.name).replace(/[^\x20-\x7E]/g, '?').slice(0, NAME_LEN).padEnd(NAME_LEN);
    out.push('PATCH_NAME(' + nm + ');');
    return out.join(CRLF);
  }
  const clone = pt => ({ name: pt.name, v: Object.assign({}, pt.v) });
  const same = (a, b) => a.name === b.name && PARAMS.every(p => a.v[p.key] === b.v[p.key]);
  const clamp = (p, v) => Math.max(p.lo, Math.min(p.hi, Math.round(v)));
  const labelOf = (p, v) => p.lab ? (p.lab[v - p.lo] !== undefined ? p.lab[v - p.lo] : String(v)) : String(v);
  // ---- CC (7 bits). Convention du device Max de l'utilisateur (JU06A_1.0.amxd) : les parametres 0-255 passent en 0-127 ;
  // les petites plages (interrupteurs 0/1, listes, delay 0-15, bend 0-24) sont envoyees telles quelles (valeur brute = valeur du CC).
  function toCC(p, v) { return p.hi === 255 ? Math.min(127, Math.round(v * 127 / 255)) : v; }
  function fromCC(p, cc) { return p.hi === 255 ? Math.round(cc * 255 / 127) : cc; }
  const ccMessage = (p, v, ch) => [0xB0 | ch, p.cc, toCC(p, v)];
  root.Codec = { NAME_LEN, parsePatch, serializePatch, clone, same, clamp, labelOf, toCC, fromCC, ccMessage };
})(typeof window !== 'undefined' ? window : globalThis);
