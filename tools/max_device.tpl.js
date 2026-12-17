// JU-06A LiteControler - module d'initialisation des controles depuis le JSON de l'editeur (injecte par tools/build_device.js).
// Entrees : octets bruts de [midiin], bang de [loadbang], « engine <0|1> » du selecteur [60/106] du device (0 = 60, 1 = 106).
// Sortie 0 : texte du commentaire (patch / moteur / date). Les controles existants ne sont PAS modifies : on leur envoie « set <valeur> » (aucune sortie, donc aucun MIDI renvoye).
inlets = 1;
outlets = 1;

var MAP = __MAP__;          // cc -> {o: nom d'objet (varname), k: cle du parametre dans le fichier .PRM, t: 's' (0-255 -> 0-127) | 'r' (valeur brute) | 'm' (index de menu : tableau x)}
var DEFAULT_PATHS = ["~/AppData/Roaming/JU-06A Editor Lite/JU06APatchs.json"];
var BUILD = "__BUILD__";
var dict = null, lastLoad = 0, inited = false, menuEngine = -1, lastPC = -1;
var rs = 0, d1 = 0, cnt = 0, need = 2, inSysex = false;

function pad2(n) { n = String(n); return n.length < 2 ? "0" + n : n; }
function label(l1, l2) { outlet(0, "set", l1 + (l2 ? "\n" + l2 : "")); }

function msg_int(b) {
    if (b >= 0xF8) return;
    if (b >= 0x80) {
        if (b === 0xF0) { inSysex = true; rs = 0; return; }
        if (b === 0xF7) { inSysex = false; return; }
        if (b >= 0xF0) { rs = 0; return; }
        rs = b; need = ((b & 0xF0) === 0xC0 || (b & 0xF0) === 0xD0) ? 1 : 2; cnt = 0; inSysex = false; return;
    }
    if (inSysex || !rs) return;
    if (cnt === 0) { d1 = b; if (need === 1) handle(rs, d1); else cnt = 1; return; }
    cnt = 0; handle(rs, d1);
}
function handle(st, a) {
    if ((st & 0xF0) !== 0xC0 || a > 63) return;     // le JU-06A n'adresse que 64 patchs (PC 0-63) du moteur actif
    if (new Date().getTime() - lastLoad > 10000) load();     // l'editeur a pu mettre le JSON a jour
    lastPC = a; show(a);
}
function engine(i) { menuEngine = (i ? 1 : 0); if (!dict) load(); if (lastPC >= 0) show(lastPC); else if (dict) label("Moteur " + (menuEngine ? "106" : "60"), dumpLabel()); }
function currentEngine() {
    if (menuEngine >= 0) return menuEngine ? "106" : "60";
    var e = null; try { e = dict.get("engine"); } catch (x) { e = null; }
    return String(e) === "60" ? "60" : "106";
}
function dumpLabel() {
    var t = null;
    try { t = dict.get("imported"); } catch (e) { t = null; }
    if (typeof t !== "string" || t.length < 10) return "Backup importé : date inconnue";
    var d = null;
    try { d = new Date(t); } catch (e) { d = null; }
    var dd, mm, yy;
    if (d && !isNaN(d.getTime())) { dd = pad2(d.getDate()); mm = pad2(d.getMonth() + 1); yy = pad2(d.getFullYear() % 100); }
    else { dd = t.substr(8, 2); mm = t.substr(5, 2); yy = t.substr(2, 2); }
    return "Backup importé le " + dd + "/" + mm + "/" + yy;
}
function load() {
    var ok = false;
    for (var i = 0; i < DEFAULT_PATHS.length && !ok; i++) {
        try { var d = new Dict(); d.import_json(DEFAULT_PATHS[i]); var ks = d.getkeys("patches"); if (ks !== null && ks !== undefined) { dict = d; ok = true; } } catch (e) { }
    }
    lastLoad = new Date().getTime();
    if (!ok) { dict = null; label("JSON introuvable", "Backup importé : aucun"); }
    return ok;
}
function setCtl(name, v) {
    var o = this.patcher.getnamed(name);
    if (o) o.message("set", v);       // « set » : aucune sortie, donc aucun CC renvoye au synthe
}
function show(slot) {
    if (!dict) { return; }
    var eng = currentEngine(), first = "60", t = null;
    try { t = dict.get("firstHalf"); } catch (e) { t = null; }
    if (String(t) === "106") first = "106";
    var file = (eng === first ? 0 : 64) + slot + 1, key = String(file), nm = null;
    try { nm = dict.get("patches::" + key + "::name"); } catch (e) { nm = null; }
    var head = "JUNO-" + eng + "  #" + (slot + 1);
    if (nm === null || nm === undefined) { label(head + " (absent du JSON)", dumpLabel()); return; }
    for (var cc in MAP) {
        var m = MAP[cc], v = null;
        try { v = dict.get("patches::" + key + "::v::" + m.k); } catch (e) { v = null; }
        if (typeof v !== "number") continue;
        if (m.t === "s") v = Math.min(127, Math.round(v * 127 / 255));
        else if (m.t === "m") v = m.x[Math.max(0, Math.min(m.x.length - 1, v))];
        setCtl(m.o, v);
    }
    label(head + "\n" + nm, dumpLabel());
}
function init() { if (inited) return; inited = true; if (load()) label("JSON chargé", dumpLabel()); }
function loadbang() { var t = new Task(init, this); t.schedule(800); }
