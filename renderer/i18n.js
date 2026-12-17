'use strict';
/* JU-06A Editor Lite - textes d'interface FR/EN */
(function (root) {
  const KEY = 'ju06a.lang';
  let lang = 'fr';
  try { const s = localStorage.getItem(KEY); lang = (s === 'fr' || s === 'en') ? s : ((navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en'); } catch (e) {}
  const T = {
    fr: {
      title: 'JU-06A', sub: 'Editor Lite', langTitle: 'Switch to English',
      midi: 'MIDI', midiIn: 'Entrée MIDI', midiOut: 'Sortie MIDI', channel: 'Canal', midiInit: "MIDI en cours d'initialisation…",
      midiNone: 'Aucun port MIDI trouvé', midiDenied: 'Accès MIDI refusé : ', midiOk: (i, o) => `${i} entrée(s), ${o} sortie(s)`,
      follow: 'Suivre le Program Change du synthé',
      liveSend: 'Édition directe (patch en cours du synthé)', liveSendTitle: "Chaque modification est envoyée au synthé en CC (7 bits : résolution réduite par rapport aux valeurs 0-255 du patch). Rien n'est écrit en mémoire.",
      syncIn: 'Suivre les potards du synthé (CC reçus)', syncInTitle: "Un CC reçu du synthé met à jour le contrôle correspondant (sans renvoi MIDI).",
      engine: 'Moteur du synthé', engineHint: "Le JU-06A n'indique pas son moteur : choisissez celui du bouton [60/106] du synthé.",
      engineMap: 'Fichiers PATCH 1-64 = moteur', engineMapHint: "Hypothèse non validée : indiquez quel moteur correspond aux fichiers PATCH1 à PATCH64 de la sauvegarde.",
      patches: 'Patchs', btnImport: 'Importer le dossier BACKUP…', btnImportTitle: "Lit les fichiers JU06A_PATCHn.PRM d'une sauvegarde USB du synthé (allumer en maintenant BANK [2], copier le dossier BACKUP)",
      btnStore: 'Enregistrer les patchs modifiés', btnStoreTitle: "Écrit les fichiers dans le dossier RESTORE du disque « JU-06A » (synthé allumé en maintenant BANK [2]) ; il reste à éjecter le disque puis appuyer sur ARPEGGIO [ON/OFF] sur le synthé.",
      fullRestore: 'Restauration complète (128 patchs, motifs, accords)', fullRestoreTitle: "Écrit tous les fichiers de la sauvegarde (format validé par Roland). Décoché : seuls les patchs modifiés sont écrits (restauration partielle : non testée).",
      storeCount: n => ` (${n})`, storeNone: 'Aucun patch modifié.', storeBrowser: "Écriture disponible dans l'application Windows uniquement.",
      storeConfirm: (n, full) => full ? `Écrire la sauvegarde complète (dont ${n} patch(s) modifié(s)) dans le dossier RESTORE du synthé ?` : `Écrire ${n} patch(s) modifié(s) dans le dossier RESTORE du synthé ?`,
      storeDone: (n, dir) => `${n} fichier(s) écrit(s) dans ${dir}. Éjectez le disque « JU-06A » puis appuyez sur ARPEGGIO [ON/OFF] sur le synthé ; attendez la fin du clignotement des voyants, puis éteignez et rallumez.`,
      storeFail: e => 'Écriture impossible : ' + e,
      imported: (n, o, dir) => `${n} patch(s) et ${o} autre(s) fichier(s) importés` + (dir ? ` — copie de sécurité : ${dir}` : ''), importNone: 'Aucun fichier JU06A_PATCHn.PRM reconnu dans ce dossier.',
      importConfirm: n => `${n} patch(s) modifié(s) non enregistrés seront perdus par cet import. Continuer ?`,
      importBad: l => 'Fichiers illisibles : ' + l,
      modified: 'modifié', patchNo: (b, p) => `Patch ${b}-${p}`, empty: 'Aucun patch. Importez le dossier BACKUP de la JU-06A (allumer en maintenant BANK [2]).',
      btnRevert: 'Annuler les modifications', btnResend: 'Renvoyer au synthé', btnResendTitle: "Envoie les 36 réglages du patch affiché dans le patch en cours du synthé (CC, non sauvegardé) pour les entendre. Le nom n'est pas envoyé.",
      nameLabel: 'Nom du patch (modifiable)', nameEdit: 'Cliquer pour renommer (16 caractères ASCII)', search: 'Rechercher…',
      secs: { LFO: 'LFO', DCO: 'DCO', Filter: 'HPF / VCF', Env: 'VCA / Enveloppe', FX: 'Chorus / Delay', Play: 'Jeu' },
      sent: n => `Envoyé au synthé : ${n} CC`, noOut: 'Aucune sortie MIDI sélectionnée', msgIn: s => 'Reçu : ' + s, msgOut: s => 'Envoyé : ' + s,
      dblReset: 'Double-clic : valeur 0', unsure: ' (libellés à valider)', stored: (n, p) => `${n} patch(s) enregistrés — ${p}`, saveFail: e => 'Sauvegarde impossible : ' + e, browser: 'Mode navigateur : rien n’est enregistré'
    },
    en: {
      title: 'JU-06A', sub: 'Editor Lite', langTitle: 'Passer en français',
      midi: 'MIDI', midiIn: 'MIDI input', midiOut: 'MIDI output', channel: 'Channel', midiInit: 'MIDI initialising…',
      midiNone: 'No MIDI port found', midiDenied: 'MIDI access denied: ', midiOk: (i, o) => `${i} input(s), ${o} output(s)`,
      follow: "Follow the synth's Program Change",
      liveSend: 'Live edit (synth current patch)', liveSendTitle: 'Every change is sent to the synth as CC (7 bits: lower resolution than the 0-255 patch values). Nothing is written to memory.',
      syncIn: 'Follow the synth knobs (received CC)', syncInTitle: 'A CC received from the synth updates the matching control (no MIDI echo).',
      engine: 'Synth engine', engineHint: 'The JU-06A does not report its engine: pick the one selected with the synth [60/106] button.',
      engineMap: 'PATCH files 1-64 = engine', engineMapHint: 'Unconfirmed assumption: tell which engine the backup files PATCH1 to PATCH64 belong to.',
      patches: 'Patches', btnImport: 'Import BACKUP folder…', btnImportTitle: "Reads the JU06A_PATCHn.PRM files from a USB backup of the synth (power on holding BANK [2], copy the BACKUP folder)",
      btnStore: 'Save modified patches', btnStoreTitle: 'Writes the files to the RESTORE folder of the "JU-06A" disk (synth powered on holding BANK [2]); then eject the disk and press ARPEGGIO [ON/OFF] on the synth.',
      fullRestore: 'Full restore (128 patches, patterns, chords)', fullRestoreTitle: 'Writes every backup file (format validated by Roland). Unchecked: only the modified patches are written (partial restore: untested).',
      storeCount: n => ` (${n})`, storeNone: 'No modified patch.', storeBrowser: 'Writing is available in the Windows app only.',
      storeConfirm: (n, full) => full ? `Write the full backup (including ${n} modified patch(es)) to the synth RESTORE folder?` : `Write ${n} modified patch(es) to the synth RESTORE folder?`,
      storeDone: (n, dir) => `${n} file(s) written to ${dir}. Eject the "JU-06A" disk then press ARPEGGIO [ON/OFF] on the synth; wait until the LEDs stop blinking, then power-cycle.`,
      storeFail: e => 'Write failed: ' + e,
      imported: (n, o, dir) => `${n} patch(es) and ${o} other file(s) imported` + (dir ? ` — safety copy: ${dir}` : ''), importNone: 'No JU06A_PATCHn.PRM file recognised in this folder.',
      importConfirm: n => `${n} unsaved modified patch(es) will be lost by this import. Continue?`,
      importBad: l => 'Unreadable files: ' + l,
      modified: 'modified', patchNo: (b, p) => `Patch ${b}-${p}`, empty: 'No patches. Import the JU-06A BACKUP folder (power on holding BANK [2]).',
      btnRevert: 'Discard changes', btnResend: 'Resend to synth', btnResendTitle: 'Sends the 36 settings of the displayed patch to the synth current patch (CC, not saved) so you can hear them. The name is not sent.',
      nameLabel: 'Patch name (editable)', nameEdit: 'Click to rename (16 ASCII characters)', search: 'Search…',
      secs: { LFO: 'LFO', DCO: 'DCO', Filter: 'HPF / VCF', Env: 'VCA / Envelope', FX: 'Chorus / Delay', Play: 'Play' },
      sent: n => `Sent to the synth: ${n} CC`, noOut: 'No MIDI output selected', msgIn: s => 'Received: ' + s, msgOut: s => 'Sent: ' + s,
      dblReset: 'Double-click: value 0', unsure: ' (labels to be confirmed)', stored: (n, p) => `${n} patch(es) saved — ${p}`, saveFail: e => 'Save failed: ' + e, browser: 'Browser mode: nothing is saved'
    }
  };
  const listeners = [];
  root.I18N = {
    M: () => T[lang], lang: () => lang, onChange: fn => listeners.push(fn),
    setLang(l) { if (l !== 'fr' && l !== 'en') return; lang = l; try { localStorage.setItem(KEY, l); } catch (e) {} document.documentElement.lang = l; listeners.forEach(f => f()); },
    apply() {
      const M = T[lang];
      document.querySelectorAll('[data-i18n]').forEach(e => { const v = M[e.dataset.i18n]; if (typeof v === 'string') e.textContent = v; });
      document.querySelectorAll('[data-i18n-title]').forEach(e => { const v = M[e.dataset.i18nTitle]; if (typeof v === 'string') e.title = v; });
      document.querySelectorAll('[data-i18n-ph]').forEach(e => { const v = M[e.dataset.i18nPh]; if (typeof v === 'string') e.placeholder = v; });
    }
  };
})(window);
