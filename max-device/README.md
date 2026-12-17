# JU06A_LiteControler (Max for Live)

Device = ton `JU06A_1.0.amxd` (mise en forme et câblage inchangés) + un module v8 d'initialisation.
Sur **Program Change 0–63**, il lit le patch dans `%APPDATA%\JU-06A Editor Lite\JU06APatchs.json` (rempli par l'import du backup USB dans l'éditeur) et envoie `set <valeur>` aux contrôles existants (aucun CC renvoyé au synthé).

- Moteur : le sélecteur **60 / 106** déjà présent dans le device (menu en bas à gauche de la zone Chorus) choisit la moitié des 128 patchs. Tant qu'il n'a pas été touché, le moteur enregistré dans l'éditeur est utilisé. Changer le sélecteur ré-affiche le patch courant.
- Fichiers : `fichier = (moteur == firstHalf ? 0 : 64) + PC + 1` (`firstHalf` = moteur des fichiers 1–64, réglé dans l'éditeur ; confirmé par l'utilisateur : fichiers 1–64 = JUNO-60, 65–128 = JUNO-106, valeur par défaut).
- Commentaire (haut à droite) : moteur + numéro, nom du patch, date de l'import du backup.
- Reconstruction : `node tools/build_device.js v1` puis `node tools/test_max_device.js max-device/JU06A_LiteControler_v1.amxd`.
