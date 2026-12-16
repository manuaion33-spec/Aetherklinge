/* Äther ab Ebene 6000 (Patch 4.40, CLAUDE.md §91). Reine Regeln: kein DOM, kein Zeichnen, kein Zufall, keine Uhr.
   Ab Etage CFG.from beginnt im Endlosen Turm der Äther:
   · eine eigene Boss-Riege aus sechs Äther-Bossen, reihum auf den Boss-Etagen (6000 Ilvarys, 6010 Kosmarr, … 6050 Solvarion, 6060 wieder Ilvarys),
   · Äther-Kreise zu je 60 Etagen (Kreis I ab 6000, II ab 6060, … X ab 6540); der Kreis ist der Rang der Bosse und bestimmt ihre Stärke,
   · ein Übergangs-Tor (Dimensionsriss) beim Betreten des Äthers.
   Etagen, Themen, Belohnungen und Checkpoints bleiben die des Turms (tower.js). Auf Etagen ab 6000 ersetzt nur der Boss der Boss-Etage
   den Themen-Boss; Etagenwächter (x5) und reguläre Gegner bleiben. Phasen-Angriffe laufen über bossPhase (game.js): die Phasenwacht
   (u.pw, höchstens 25 %) dämpft sie wie bei jedem Boss, das Ätherturm-Siegel (höchstens +10 %) gilt weiter, weil der Äther Turm bleibt.
   Zeichnen: aetherfx.js (AEFX). Einbindung: meta.js (runTower), game.js (mkFoe, bossPhase, Kampfbeginn), towerview.js (Anzeige).
   Stand: save.twr.ae = {gate, k} (gate 1 = Tor schon gesehen, k = Siege je Äther-Boss). migrate() repariert alte Stände. */
const AETH=(()=>{
  const FZ=Object.freeze;
  const CFG=FZ({
    from:6000,       /* erste Etage des Äthers */
    every:10,        /* Boss-Etage alle 10 Etagen (wie TOWER.CFG.every) */
    ring:60,         /* Etagen je Äther-Kreis: einmal durch die sechs Bosse */
    rankMax:10,      /* höchster Kreis (X); danach wächst nur noch die Gegnerstufe des Turms */
    hp:.04,          /* Leben je Kreis über I (Kreis X: +36 %) */
    atk:.02,         /* Angriff je Kreis über I (Kreis X: +18 %) */
    ph:.015,         /* Wucht des Phasen-Angriffs je Kreis über I, Faktor vor BSKL.CFG.phaseMul (Kreis X: ×1,135) */
    phMax:1.15,      /* Obergrenze dieses Faktors */
    stT:2,           /* Dauer des Phasen-Zustands in Runden */
    stPw:1,          /* mit Phasenwacht eine Runde weniger (mindestens 1) */
    drainMax:.15,    /* höchster zusätzlicher Anteil der Kunstleiste, den eine Äther-Phase nimmt */
    def:38,          /* Mindest-Verteidigung der Äther-Bosse (Grundwert, wächst wie bei allen mit der Stufe) */
    near:10          /* so viele Etagen vor dem Äther kündigt die Turm-Ansicht ihn an */
  });
  /* Die Riege. dr = Körper der Zeichnung (vorhandener Gegner in draw.js), sz = Größe, sig = Zeichen der Äther-Aura (aetherfx.js),
     pal = Farben der Zeichnung (statt ELEM), ph = Zusatz der Phasen-Angriffe (st = Zustand auf alle Helden, drain = Kunstleiste),
     phn = Namen der drei Phasen (75/50/25 %), sk = Kennfähigkeit (BSKL.SK). Zustände nur Schaden über Zeit oder Rüstungsbruch,
     keine Betäubung und kein Aussetzen, damit Phasen fair bleiben. */
  const B=(k,n,tt,el,dr,sz,sig,pal,ph,phn,sk,lore)=>FZ({k,n,tt,el,dr,sz,sig,pal:FZ(pal),ph:FZ(ph),phn:FZ(phn),sk,lore});
  const ROSTER=FZ([
    B('ae_ilvarys','Ilvarys','die Rissweberin','aether','magier',1.38,0,{n:'Äther',c:'#a77bff',d:'#2a1260',l:'#e6dcff'},
      {st:'brk',n:'Fadenbann'},['Fadenbruch','Webersturm','Weltennaht'],'ae_weave',
      'Sie näht die Ränder des Risses mit Fäden aus Sternenlicht. Wer sich darin verfängt, findet den Weg zurück nicht mehr.'),
    B('ae_kosmarr','Kosmarr','der Sternenschmied','licht','golem',1.15,1,{n:'Äther',c:'#ffd36a',d:'#3b2a0c',l:'#fff3c8'},
      {st:'brand',n:'Sternenglut'},['Funkenschlag','Schmiedeglut','Sternenamboss'],'ae_forge',
      'Er schmiedet gefallene Sterne zu Klingen. Jeder Hammerschlag hallt wie eine Glocke durch den Äther.'),
    B('ae_umbrael','Umbrael','Schlund der Leere','schatten','kraken',1,2,{n:'Äther',c:'#6d4cff',d:'#0a0522',l:'#c4b2ff'},
      {st:'gift',n:'Leerengift'},['Sog','Tiefenfraß','Mahlstrom'],'ae_void',
      'Ein Abgrund zwischen den Sternen, der Licht und Hoffnung gleichermaßen verschlingt. Seine Arme greifen aus der Tiefe des Risses.'),
    B('ae_chronyx','Chronyx','der Zeitenbrecher','zeit','ritter',1.28,3,{n:'Äther',c:'#46f4ff',d:'#07283a',l:'#d8fbff'},
      {drain:.1,n:'Zeitbruch'},['Sekundenbruch','Stundenschlag','Zeitenwende'],'ae_time',
      'Ein Ritter aus gefrorenen Augenblicken. Wo seine Klinge trifft, springt die Zeit einen Schlag zurück.'),
    B('ae_zephiraal','Zephiraal','der Himmelsspalter','sturm','drache',1,4,{n:'Äther',c:'#1fd8cc',d:'#06302d',l:'#c8fff6'},
      {st:'blut',n:'Himmelsriss'},['Windschnitt','Sturmriss','Himmelsbruch'],'ae_storm',
      'Seine Schwingen schneiden den Himmel auf. Durch die Wunden pfeift der Wind des Äthers.'),
    B('ae_solvarion','Solvarion','Kaiser des Äthers','aether','titan',1.08,5,{n:'Äther',c:'#c9a6ff',d:'#1a0d3e',l:'#fff1c2'},
      {st:'seuche',drain:.05,n:'Kaiserbann'},['Erstes Gebot','Zweites Gebot','Letztes Gebot'],'ae_edict',
      'Er gebietet über alles, was durch den Riss fällt. Sein Wort ist Gesetz, sein Schweigen das Ende.')
  ]);
  const BY=(()=>{const o={};for(const b of ROSTER)o[b.k]=b;return FZ(o)})();
  const ROM=FZ(['I','II','III','IV','V','VI','VII','VIII','IX','X']);
  const fl=v=>Math.floor(+v)||0;
  /* ---- Etagen ---- */
  const isAe=F=>fl(F)>=CFG.from;
  const ringOf=F=>isAe(F)?Math.floor((fl(F)-CFG.from)/CFG.ring):-1;      /* 0 = Kreis I */
  const rank=F=>isAe(F)?Math.min(CFG.rankMax,ringOf(F)+1):0;              /* 1 … 10 */
  const rom=r=>ROM[Math.max(1,Math.min(CFG.rankMax,r|0))-1];
  const isBossF=F=>isAe(F)&&fl(F)%CFG.every===0;
  /* Boss der Etage (null, wenn keine Äther-Boss-Etage): reihum, ohne Zufall */
  const idxOf=F=>Math.floor((fl(F)-CFG.from)/CFG.every)%ROSTER.length;
  const bossOf=F=>isBossF(F)?ROSTER[idxOf(F)]:null;
  /* nächste Äther-Boss-Etage ab F (für die Vorschau) */
  const nextBossF=F=>{let x=Math.max(CFG.from,fl(F));return Math.ceil(x/CFG.every)*CFG.every};
  /* Tor: beim Betreten des Äthers. from = Etage, von der man kommt (0 = neuer Einstieg aus der Turm-Ansicht) */
  const gateFor=(F,from)=>isAe(F)&&!(fl(from)>=CFG.from);
  /* ---- Stärke je Kreis (nur der Äther-Boss, nie die Helden; kein globaler Deckel wird berührt) ---- */
  const hpMul=r=>1+CFG.hp*(Math.max(1,Math.min(CFG.rankMax,r|0))-1);
  const atkMul=r=>1+CFG.atk*(Math.max(1,Math.min(CFG.rankMax,r|0))-1);
  const phMul=r=>Math.min(CFG.phMax,1+CFG.ph*(Math.max(1,Math.min(CFG.rankMax,r|0))-1));
  /* Gegner (aus mkFoe) zum Äther-Boss machen: einmal bei Kampfbeginn, nie im Bild. Texte entstehen hier einmal. */
  function shape(f,k,F){const b=BY[k];if(!f||!b)return f;const r=Math.max(1,rank(F));
    f.ae=1;f.aeK=k;f.aeR=r;f.aeS=b.sig;f.aeP=phMul(r);f.aeT=b.tt;f.aeN=b.n+', '+b.tt;f.pal=b.pal;
    f.mhp=Math.round(f.mhp*hpMul(r));f.atk*=atkMul(r);if(b.sz!==1)f.sz=(f.sz||1)*b.sz;return f}
  /* Zusatz eines Phasen-Angriffs für einen Helden mit Phasenwacht pw (0 … .25): Zustand, Dauer, Zusatz-Entzug */
  function phaseFx(k,pw){const b=BY[k];if(!b)return null;const w=pw>0;
    return{st:b.ph.st||null,t:w?Math.max(1,CFG.stT-CFG.stPw):CFG.stT,drain:Math.min(CFG.drainMax,(b.ph.drain||0)*(1-(pw>0?Math.min(1,pw):0))),n:b.ph.n}}
  const phName=(k,i)=>{const b=BY[k];return b?b.phn[i]||b.phn[b.phn.length-1]:null};
  /* ---- Spielstand: save.twr.ae ---- */
  const fresh=()=>({gate:0,k:{}});
  function migrate(tw){if(!tw||typeof tw!=='object')return tw;let a=tw.ae;
    if(!a||typeof a!=='object'||Array.isArray(a))a=tw.ae=fresh();
    a.gate=a.gate===1||a.gate===true?1:0;
    if(!a.k||typeof a.k!=='object'||Array.isArray(a.k))a.k={};
    for(const key of Object.keys(a.k)){const v=+a.k[key];if(!BY[key]||!(v>0)||!isFinite(v))delete a.k[key];else a.k[key]=Math.min(1e9,Math.floor(v))}
    return tw}
  /* Tor gesehen; gibt zurück, ob es das erste Mal war (für den Text „Der Äther öffnet sich“) */
  function seen(a){if(!a)return false;const first=a.gate!==1;a.gate=1;return first}
  function win(a,k){if(!a||!BY[k])return 0;if(!a.k||typeof a.k!=='object')a.k={};a.k[k]=(a.k[k]|0)+1;return a.k[k]}
  /* ---- Anzeige-Daten (reine Rechnung): Turm-Ansicht, Tor-Text ---- */
  function info(F,a){F=Math.max(1,fl(F));const on=isAe(F),nb=nextBossF(F),b=ROSTER[idxOf(nb)],r=rank(Math.max(F,CFG.from));
    let done=0;const k=a&&a.k||{};for(const x of ROSTER)if(k[x.k]>0)done++;
    return{on,near:!on&&F>CFG.from-CFG.near-1,left:on?0:CFG.from-F,rank:r,rom:rom(r),ring:'Kreis '+rom(r),
      boss:{F:nb,k:b.k,n:b.n,tt:b.tt,el:b.el,rom:rom(rank(nb))},done,all:ROSTER.length,first:!(a&&a.gate===1)}}
  function gateText(F,first){F=fl(F);return{title:'ÄTHER',sub:first?'Der Äther öffnet sich':'Kreis '+rom(rank(F))+' · Ebene '+F}}
  /* Gegner-Daten und Lexikon (einmal beim Laden): Körperwerte vom Vorbild, Bosse werden in mkFoe ohnehin auf Boss-Maß gebracht */
  function install(FO,FL){for(const b of ROSTER){const base=FO[b.dr]||{hp:900,atk:96,def:CFG.def,r:40};
      if(!FO[b.k])FO[b.k]={n:b.n,nf:b.n,hp:base.hp,atk:base.atk,def:Math.max(base.def,CFG.def),r:base.r};
      if(FL&&!FL[b.k])FL[b.k]=b.tt.charAt(0).toUpperCase()+b.tt.slice(1)+'. '+b.lore}}
  const has=t=>typeof t==='string'&&BY[t]!==undefined;
  const get=t=>has(t)?BY[t]:null;
  return FZ({CFG,ROSTER,BY,ROM,isAe,ringOf,rank,rom,isBossF,bossOf,nextBossF,gateFor,hpMul,atkMul,phMul,shape,phaseFx,phName,
    fresh,migrate,seen,win,info,gateText,install,has,get});
})();
if(typeof FOES!=='undefined')AETH.install(FOES,typeof FLORE!=='undefined'?FLORE:null);
