# JU-06A Editor Lite

Éditeur de patchs pour le **Roland JU-06A** (Windows, Electron) — *Patch editor for the Roland JU-06A.*

## Principe

Le JU-06A ne permet pas de lire ses patchs en MIDI : il n'envoie qu'un Program Change au changement de patch, ne répond pas aux demandes de lecture SysEx, et n'émet aucun SysEx en USB (vérifié par observation du trafic USB, voir ci-dessous). Les patchs sont donc récupérés par la **sauvegarde USB** du synthé :

1. Éteindre la JU-06A, la brancher en USB, la rallumer en maintenant **BANK [2]** ; le disque « JU-06A » apparaît (≈ 20 s).
2. Copier le dossier `BACKUP` sur le PC, puis éjecter le disque.
3. Dans l'éditeur : **Importer le dossier BACKUP…** (128 patchs `JU06A_PATCHn.PRM`, plus motifs et accords).

Les fichiers sont du texte (`CUTOFF (207);`, valeurs 0–255, nom sur 16 caractères). L'éditeur les relit et les réécrit **à l'identique** (vérifié sur 128 fichiers de sauvegarde).

## Fonctions

- Import du dossier BACKUP ; copie de sécurité intacte dans `%APPDATA%\JU-06A Editor Lite\backups\`.
- **Sélecteur de moteur JUNO-60 / JUNO-106** : le synthé n'indique pas son moteur (bouton [60/106]). Les 128 patchs sont 64 par moteur ; l'éditeur affiche les 64 du moteur choisi. La correspondance fichiers 1-64 / 65-128 ↔ moteur est **confirmée par l'utilisateur** : fichiers 1–64 = JUNO-60, 65–128 = JUNO-106 (réglable).
- Édition des 36 paramètres et du nom ; état « modifié » (●) par rapport à la version connue du synthé ; « Annuler les modifications ».
- **Édition directe** en CC (le tableau MIDI de Roland donne un CC par paramètre, résolution 7 bits) ; **Renvoyer au synthé** envoie les 36 CC du patch affiché dans le patch en cours ; suivi du Program Change et des potards du synthé.
- **Enregistrer les patchs modifiés** : écrit les fichiers dans le dossier `RESTORE` du disque du synthé (synthé en mode disque), puis il faut éjecter le disque et appuyer sur ARPEGGIO [ON/OFF]. Par défaut restauration complète (format de la sauvegarde) ; la restauration partielle est une option non testée.

## Ce qui reste à valider sur le synthé

- Quel moteur correspond aux fichiers 1-64 / 65-128.
- Libellés marqués `?` (forme d'onde LFO, range, source PWM, polarité, mode VCA, chorus, assign) et échelle des CC pour les petites plages.
- Acceptation d'une restauration partielle.

## Développement

```
npm install
npm start
node tools/selftest.js [dossier_BACKUP]   # CC aller-retour ; relecture / réécriture identique si un dossier est donné
python3 tools/test_ui.py                  # simulation Playwright (MIDI et API simulés)
```

Les fichiers de sauvegarde sont des données Roland : ils ne sont pas versionnés.

---

*The JU-06A cannot be read over MIDI (Program Change only, no SysEx readout), so patches are read from the synth's USB backup (power on holding BANK [2], copy `BACKUP`). Files are plain text and are rewritten byte-identically. Live editing uses the CCs of Roland's MIDI implementation chart (7-bit).*
