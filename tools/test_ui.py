# Simulation (Playwright, MIDI et API Electron simulees) : import, moteurs, edition, CC, suivi du Program Change, ecriture RESTORE, persistance.
import sys, pathlib, json, re
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
INIT = """
window.__out=[]; window.__w=[]; window.__store=null;
const out={id:'o',name:'Boutique JU-06A',send:d=>window.__out.push(Array.from(d))};
const inp={id:'i',name:'Boutique JU-06A',onmidimessage:null};
window.__inp=inp;
const acc={inputs:new Map([['i',inp]]),outputs:new Map([['o',out]]),onstatechange:null};
navigator.requestMIDIAccess=async()=>acc;
window.api={readStore:async()=>window.__store?{ok:true,text:window.__store,path:'x'}:{ok:false},
 writeStore:async t=>{window.__store=t;return{ok:true,path:'x'}},
 openBackup:async()=>({ok:true,files:window.__files,copy:'bak'}),
 writeRestore:async f=>{window.__w=f;return{ok:true,dir:'R:/RESTORE',n:f.length}}};
"""
KEYS = ['LFO RATE','LFO DELAY TIME','LFO WAVE','LFO TRIG','OSC RANGE','OSC LFO MOD','PWM','PWM SOURCE','SQR SW','SAW SW','SUB LEVEL','NOISE LEVEL','SUB SW','HPF','CUTOFF','RESONANCE','ENV POLARITY','ENV MOD','FLT LFO MOD','FLT KEY FOLLOW','AMP MODE','AMP LEVEL','ATTACK','DECAY','SUSTAIN','RELEASE','CHORUS SW','DELAY LEVEL','DELAY TIME','DELAY FEEDBACK','DELAY SW','PORTA SW','PORTA TIME','ASSIGN MODE','BEND RANGE','TEMPO SYNC']
RNG = {'LFO WAVE':6,'LFO TRIG':1,'OSC RANGE':2,'PWM SOURCE':2,'SQR SW':1,'SAW SW':1,'SUB SW':1,'ENV POLARITY':1,'AMP MODE':1,'CHORUS SW':3,'DELAY LEVEL':15,'DELAY TIME':15,'DELAY FEEDBACK':15,'DELAY SW':1,'PORTA SW':1,'ASSIGN MODE':3,'BEND RANGE':24,'TEMPO SYNC':1}
def prm(n):
    lines = [k.ljust(16) + '(' + str((n * 7 + i * 13) % (RNG.get(k, 255) + 1)) + ');' for i, k in enumerate(KEYS)]
    lines.append('PATCH_NAME(' + f'Patch {n}'.ljust(16) + ');')
    return '\r\n'.join(lines)
files = [{'name': f'JU06A_PATCH{n}.PRM', 'text': prm(n)} for n in range(1, 129)]
files += [{'name': f'JU06A_PTN{i}.PRM', 'text': f'SCALE(1);\r\nPTN_NAME(Seq {i});'} for i in range(1, 17)]
files += [{'name': f'JU06A_CHORD{i}.PRM', 'text': f'NOTE1(48);\r\nCHORD_NAME(Chord {i});'} for i in range(1, 17)]
ok = True
def chk(n, c):
    global ok; ok &= bool(c); print('OK  ' if c else 'FAIL', n)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept()); pg.add_init_script(INIT)
    pg.add_init_script('window.__files=' + json.dumps(files))
    pg.goto((root / 'renderer/index.html').as_uri()); pg.wait_for_timeout(500)
    E = pg.evaluate
    chk('aucun patch : message vide', 'mport' in E("document.querySelector('#panel').textContent"))
    pg.click('#btnImport'); pg.wait_for_timeout(300)
    chk('import : 64 patchs dans la liste', E("document.querySelectorAll('#list li').length") == 64)
    chk('import : 128 patchs en memoire, 32 autres fichiers', E("Object.keys(store.patches).length") == 128 and E("Object.keys(store.files).length") == 32)
    chk('moteur 106 par defaut = fichiers 65-128 : 1-1 = Patch 65', E("document.querySelector('#list li span').textContent") == 'Patch 65')
    E("document.querySelector('#engine').value='60'; document.querySelector('#engine').dispatchEvent(new Event('change'))")
    chk('moteur 60 : 1-1 = fichier 1', E("document.querySelector('#list li span').textContent") == 'Patch 1' and E("sel") == 1)
    E("document.querySelector('#firstHalf').value='60'; document.querySelector('#firstHalf').dispatchEvent(new Event('change'))")
    chk('fichiers 1-64 = JUNO-60 : moteur 60 -> 1-1 = Patch 1', E("document.querySelector('#list li span').textContent") == 'Patch 1')
    E("document.querySelector('#engine').value='106'; document.querySelector('#engine').dispatchEvent(new Event('change'))")
    chk('moteur 106 -> fichiers 65-128', E("document.querySelector('#list li span').textContent") == 'Patch 65')
    E("document.querySelector('#engine').value='60'; document.querySelector('#engine').dispatchEvent(new Event('change'))")
    chk('36 controles affiches', E("document.querySelectorAll('#panel .ctl').length") == 36)
    # edition + CC
    N = E('sel')   # patch edite (moteur 60 = fichiers 1-64 a ce stade)
    E("window.__out.length=0; setValue(JU.byId['cutoff'],200)")
    chk('edition : 1 patch modifie, bouton (1)', E("modifiedList().length") == 1 and '(1)' in E("document.querySelector('#btnStore').textContent"))
    o = E("window.__out"); chk('1re edition : 36 CC (patch complet dans le tampon)', len(o) == 36 and all(m[0] == 0xB0 for m in o))
    E("window.__out.length=0; setValue(JU.byId['cutoff'],255)"); chk('edition suivante : CC 74 = 127', E("window.__out") == [[0xB0, 74, 127]])
    E("window.__out.length=0; setValue(JU.byId['dly-time'],15)"); chk('delay time 15 -> CC 82 = 15 (valeur brute)', E("window.__out") == [[0xB0, 82, 15]])
    E("window.__out.length=0; setValue(JU.byId['sqr'],1-patchOf(sel).v['SQR SW'])"); o = E("window.__out"); chk('switch -> CC 16 = 0 ou 1 (valeur brute)', o[0][1] == 16 and o[0][2] in (0, 1))
    E("window.__out.length=0; document.querySelector('#btnResend').click()"); chk('Renvoyer au synthe : 36 CC', len(E("window.__out")) == 36)
    # reception
    pg.wait_for_timeout(350); E("window.__out.length=0; window.__inp.onmidimessage({data:Uint8Array.of(0xB0,74,64)})")
    chk('CC 74 = 64 recu -> cutoff ~128', abs(E("patchOf(sel).v['CUTOFF']") - 128) <= 2 and E("window.__out") == [])
    E("window.__inp.onmidimessage({data:Uint8Array.of(0xC0,5)})"); chk('Program Change 5 -> patch 1-6 du moteur 60', E("sel") == 6 and E("labelOfSlot(slotOf(sel))") == '1-6')
    E("document.querySelector('#follow').checked=false; window.__inp.onmidimessage({data:Uint8Array.of(0xC0,9)})"); chk('suivi PC desactive', E("slotOf(sel)") == 5)
    E("document.querySelector('#follow').checked=true")
    # annuler
    E('select(%d)' % N); chk('retour au patch edite : modifie', E('isMod(%d)' % N))
    pg.click('#btnRevert'); chk('annuler : plus de modification', not E('isMod(%d)' % N) and E("modifiedList().length") == 0)
    # persistance
    E("setValue(JU.byId['reso'],17); patchOf(sel).name='Renomme'.padEnd(16)")
    js = E("storeJson()"); jj = json.loads(js)
    chk('JSON : champ synth pour le seul patch modifie', list(jj['synth'].keys()) == [str(N)])
    E("(t)=>{loadStoreJson(t);}", js); chk('rechargement : toujours modifie', E('isMod(%d) && modifiedList().length===1' % N))
    # ecriture RESTORE
    E("document.querySelector('#fullRestore').checked=true"); E("storeModified()"); pg.wait_for_timeout(300)
    w = E("window.__w"); names = [f['name'] for f in w]
    chk('ecriture complete : 128 patchs + 32 autres', len(w) == 160 and 'JU06A_PTN1.PRM' in names and 'JU06A_PATCH128.PRM' in names)
    f65 = [f for f in w if f['name'] == 'JU06A_PATCH%d.PRM' % N][0]['text']
    chk('fichier edite : nom et valeur RESONANCE ecrits', 'PATCH_NAME(Renomme         );' in f65 and re.search(r'RESONANCE\s+\(17\);', f65) and not f65.endswith('\r\n'))
    f1 = [f for f in w if f['name'] == 'JU06A_PATCH2.PRM'][0]['text']; chk('fichier non modifie ecrit a l\'identique', f1 == files[1]['text'])
    chk('apres ecriture : plus aucun modifie', E("modifiedList().length") == 0)
    E("setValue(JU.byId['reso'],18)"); E("document.querySelector('#fullRestore').checked=false"); E("storeModified()"); pg.wait_for_timeout(300)
    w = E("window.__w"); chk('ecriture partielle : seul le patch modifie', [f['name'] for f in w] == ['JU06A_PATCH%d.PRM' % N])
    chk("pas d'erreur JS", not errs); print(errs)
    b.close(); sys.exit(0 if ok else 1)
