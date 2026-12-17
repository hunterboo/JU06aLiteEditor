'use strict';
/* JU-06A : les 36 parametres d'un patch, dans l'ordre des fichiers JU06A_PATCHn.PRM de la sauvegarde USB (valeurs 0-255 ou petites plages).
   key : nom dans le fichier .PRM ; cc : numero de CC du tableau MIDI Roland (emis et recu) ; lab : libelles (valeurs a partir de 0) ;
   q : 1 = libelles a valider sur le synthe. Libelles et echelle des CC confirmes par le device Max de l'utilisateur (JU06A_1.0.amxd : CC 12, 15, 21, 25, 29, 86, 93 ; valeurs de CC brutes pour les petites plages). */
(function (root) {
  const onoff = ['OFF', 'ON'];
  const P = [
    // ---- LFO
    { id: 'lfo-rate', key: 'LFO RATE', name: 'LFO Rate', sec: 'LFO', hi: 255, cc: 3 },
    { id: 'lfo-delay', key: 'LFO DELAY TIME', name: 'LFO Delay Time', sec: 'LFO', hi: 255, cc: 9 },
    { id: 'lfo-wave', key: 'LFO WAVE', name: 'LFO Waveform', sec: 'LFO', hi: 6, cc: 29, lab: ['Tri', 'Sqr', 'SA1', 'SA2', 'Sin', 'rd1', 'rd2'] },
    { id: 'lfo-trig', key: 'LFO TRIG', name: 'LFO Key Trigger', sec: 'LFO', hi: 1, cc: 30, lab: onoff, toggle: true },
    { id: 'tempo-sync', key: 'TEMPO SYNC', name: 'Tempo Sync', sec: 'LFO', hi: 1, cc: 88, lab: onoff, toggle: true },
    // ---- DCO
    { id: 'osc-range', key: 'OSC RANGE', name: 'Range', sec: 'DCO', hi: 2, cc: 12, lab: ["16'", "8'", "4'"] },
    { id: 'osc-lfo', key: 'OSC LFO MOD', name: 'LFO', sec: 'DCO', hi: 255, cc: 13 },
    { id: 'pwm', key: 'PWM', name: 'PWM', sec: 'DCO', hi: 255, cc: 14 },
    { id: 'pwm-src', key: 'PWM SOURCE', name: 'PWM Source', sec: 'DCO', hi: 2, cc: 15, lab: ['MAN', 'LFO', 'ENV'] },
    { id: 'sqr', key: 'SQR SW', name: 'Square', sec: 'DCO', hi: 1, cc: 16, lab: onoff, toggle: true },
    { id: 'saw', key: 'SAW SW', name: 'Saw', sec: 'DCO', hi: 1, cc: 17, lab: onoff, toggle: true },
    { id: 'sub-sw', key: 'SUB SW', name: 'Sub', sec: 'DCO', hi: 1, cc: 28, lab: onoff, toggle: true },
    { id: 'sub', key: 'SUB LEVEL', name: 'Sub Level', sec: 'DCO', hi: 255, cc: 18 },
    { id: 'noise', key: 'NOISE LEVEL', name: 'Noise Level', sec: 'DCO', hi: 255, cc: 19 },
    // ---- HPF / VCF
    { id: 'hpf', key: 'HPF', name: 'HPF Freq', sec: 'Filter', hi: 255, cc: 20 },
    { id: 'cutoff', key: 'CUTOFF', name: 'VCF Freq', sec: 'Filter', hi: 255, cc: 74 },
    { id: 'reso', key: 'RESONANCE', name: 'VCF Res', sec: 'Filter', hi: 255, cc: 71 },
    { id: 'env-pol', key: 'ENV POLARITY', name: 'Env Polarity', sec: 'Filter', hi: 1, cc: 21, lab: ['-ENV', '+ENV'] },
    { id: 'env-mod', key: 'ENV MOD', name: 'Env Depth', sec: 'Filter', hi: 255, cc: 22 },
    { id: 'flt-lfo', key: 'FLT LFO MOD', name: 'LFO', sec: 'Filter', hi: 255, cc: 23 },
    { id: 'flt-kybd', key: 'FLT KEY FOLLOW', name: 'Key Follow', sec: 'Filter', hi: 255, cc: 24 },
    // ---- VCA / ENV
    { id: 'amp-mode', key: 'AMP MODE', name: 'VCA Mode', sec: 'Env', hi: 1, cc: 25, lab: ['GATE', 'ENV'] },
    { id: 'amp-level', key: 'AMP LEVEL', name: 'VCA Level', sec: 'Env', hi: 255, cc: 26 },
    { id: 'attack', key: 'ATTACK', name: 'Attack', sec: 'Env', hi: 255, cc: 73 },
    { id: 'decay', key: 'DECAY', name: 'Decay', sec: 'Env', hi: 255, cc: 75 },
    { id: 'sustain', key: 'SUSTAIN', name: 'Sustain', sec: 'Env', hi: 255, cc: 27 },
    { id: 'release', key: 'RELEASE', name: 'Release', sec: 'Env', hi: 255, cc: 72 },
    // ---- Effets
    { id: 'chorus', key: 'CHORUS SW', name: 'Chorus', sec: 'FX', hi: 3, cc: 93, lab: ['OFF', 'I', 'II', 'I+II'] },
    { id: 'dly-sw', key: 'DELAY SW', name: 'Delay', sec: 'FX', hi: 1, cc: 89, lab: onoff, toggle: true },
    { id: 'dly-level', key: 'DELAY LEVEL', name: 'Delay Level', sec: 'FX', hi: 15, cc: 91 },
    { id: 'dly-time', key: 'DELAY TIME', name: 'Delay Time', sec: 'FX', hi: 15, cc: 82 },
    { id: 'dly-fb', key: 'DELAY FEEDBACK', name: 'Delay Feedback', sec: 'FX', hi: 15, cc: 83 },
    // ---- Jeu
    { id: 'assign', key: 'ASSIGN MODE', name: 'Assign Mode', sec: 'Play', hi: 3, cc: 86, q: 1, lab: ['POLY', 'POLY 2', 'SOLO', 'UNISON'] },
    { id: 'porta-sw', key: 'PORTA SW', name: 'Portamento', sec: 'Play', hi: 1, cc: 65, lab: onoff, toggle: true },
    { id: 'porta-time', key: 'PORTA TIME', name: 'Portamento Time', sec: 'Play', hi: 255, cc: 5 },
    { id: 'bend', key: 'BEND RANGE', name: 'Bend Range', sec: 'Play', hi: 24, cc: 87, lab: Array.from({ length: 25 }, (_, i) => i === 0 ? 'OFF' : String(i)) }
  ];
  for (const p of P) { p.lo = 0; p.def = 0; }
  // ordre des lignes dans les fichiers .PRM (different de l'ordre d'affichage)
  const ORDER = ['LFO RATE', 'LFO DELAY TIME', 'LFO WAVE', 'LFO TRIG', 'OSC RANGE', 'OSC LFO MOD', 'PWM', 'PWM SOURCE', 'SQR SW', 'SAW SW', 'SUB LEVEL', 'NOISE LEVEL', 'SUB SW', 'HPF', 'CUTOFF', 'RESONANCE', 'ENV POLARITY', 'ENV MOD', 'FLT LFO MOD', 'FLT KEY FOLLOW', 'AMP MODE', 'AMP LEVEL', 'ATTACK', 'DECAY', 'SUSTAIN', 'RELEASE', 'CHORUS SW', 'DELAY LEVEL', 'DELAY TIME', 'DELAY FEEDBACK', 'DELAY SW', 'PORTA SW', 'PORTA TIME', 'ASSIGN MODE', 'BEND RANGE', 'TEMPO SYNC'];
  if (ORDER.length !== P.length || P.some(p => !ORDER.includes(p.key))) throw new Error('ORDER incoherent');
  root.JU = { ORDER, PARAMS: P, byId: Object.fromEntries(P.map(p => [p.id, p])), byKey: Object.fromEntries(P.map(p => [p.key, p])), byCC: Object.fromEntries(P.map(p => [p.cc, p])) };
})(typeof window !== 'undefined' ? window : globalThis);
