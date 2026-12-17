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
  // ---- CC (7 bits) : l'echelle 0-255 -> 0-127 perd 1 bit ; les petites plages sont envoyees par zones (a valider sur le synthe : q)
  function toCC(p, v) {
    const R = p.hi - p.lo;
    if (R === 1) return v ? 127 : 0;
    if (R >= 15) return Math.round((v - p.lo) * 127 / R);
    return Math.min(127, Math.round((v - p.lo + 0.5) * 128 / (R + 1)));
  }
  function fromCC(p, cc) {
    const R = p.hi - p.lo;
    if (R === 1) return cc >= 64 ? 1 : 0;
    if (R >= 15) return p.lo + Math.round(cc * R / 127);
    return p.lo + Math.min(R, Math.floor(cc * (R + 1) / 128));
  }
  const ccMessage = (p, v, ch) => [0xB0 | ch, p.cc, toCC(p, v)];
  root.Codec = { NAME_LEN, parsePatch, serializePatch, clone, same, clamp, labelOf, toCC, fromCC, ccMessage };
})(typeof window !== 'undefined' ? window : globalThis);
