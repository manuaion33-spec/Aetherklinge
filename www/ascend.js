/* Aufstieg über Stufe 14 (ab Patch 0.19): Regeln und Zahlen, ohne DOM, ohne Zeichnen, ohne Math.random.
   Ränge I–V für jeden Helden, der Entwicklungsstufe 14 erreicht hat. Spielstand: save.owned[id].asc (0–5), save.akern (Aufstiegskerne).
   Das Spiel ruft die Funktionen auf und speichert; ascend.js verändert nie save. */
const ASC=(()=>{
  const MAX=5,NEED_ER=14;
  const NAMES=['','Erwacht','Entfesselt','Erhaben','Unsterblich','Apex'];
  /* Kosten für den Schritt auf Rang r (Index r-1): Kerne, Gold, Essenz des eigenen Elements */
  const COST={kern:[2,4,7,11,16],gold:[300000,600000,1000000,1500000,2500000],ess:[40,60,90,130,180]};
  /* Boni je Rang (Index = Rang). Alles additiv zum Grundwert, Grenzen aus ABIL.POW gelten weiter. */
  const B={
    stat:[0,.05,.10,.15,.20,.25],        /* HP/ANG/VER +x */
    kl:[0,1,2,3,4,5],                    /* Kunstkraft: wirkt wie +n Kunststufen (Schaden, Heilung, Debuffs, Schilde über ABIL.pwr) */
    gauge:[0,0,20,30,40,50],             /* Startleiste */
    syn:[0,0,0,.05,.05,.06],             /* ANG je weiterem Teamhelden gleichen Elements */
    synMax:.20,
    vfx:[0,0,0,1,1,1],                   /* Effekt-Stufe der Künste +n (höchstens 5) */
    ov:[0,0,0,0,25,34],                  /* Überladung: Ladung je Runde (ab Rang IV) */
    ovDur:[0,0,0,0,2,3],                 /* Runden in Überladung */
    ovDmg:[1,1,1,1,1.25,1.35],           /* Schaden in Überladung */
    ovGauge:[0,0,0,0,0,20]               /* Leiste beim Eintritt (Rang V) */
  };
  /* Aufstiegskerne aus Endgame-Inhalten */
  const SRC={towerFrom:100,towerPer:100,wb:{leicht:[0,0],normal:[0,0],schwer:[1,2],albtraum:[2,4],ultra:[3,6],aether:[4,8]},wbMinShare:.05,hunt:1,giantTier:3};
  const clamp=n=>Math.max(0,Math.min(MAX,n|0));
  /* wirksamer Rang: nur auf Stufe 14 (sonst 0, gespeicherter Wert bleibt erhalten) */
  const rankOf=(o,er)=>o&&er>=NEED_ER?clamp(o.asc||0):0;
  const name=r=>NAMES[clamp(r)];
  const label=r=>r>0?`Aufstieg ${['','I','II','III','IV','V'][clamp(r)]} · ${NAMES[clamp(r)]}`:'';
  const cost=r=>r<1||r>MAX?null:{kern:COST.kern[r-1],gold:COST.gold[r-1],ess:COST.ess[r-1]};
  /* Prüfen: s = {kern,gold,ess} vorhanden, o = Heldeneintrag, er = Stufe, max = Max. Level */
  function check(o,er,maxLv,s){const r=rankOf(o,er),nx=r+1,c=cost(nx);
    if(er<NEED_ER)return{ok:false,why:'stufe',nx,c};if(r>=MAX)return{ok:false,why:'max',nx:null,c:null};
    if((o.lv||1)<maxLv)return{ok:false,why:'level',nx,c};
    const have={kern:(s.kern||0)>=c.kern,gold:(s.gold||0)>=c.gold,ess:(s.ess||0)>=c.ess};
    return{ok:have.kern&&have.gold&&have.ess,why:have.kern&&have.gold&&have.ess?'':'mittel',nx,c,have}}
  /* Ergebnis eines Aufstiegs als Daten: neuer Rang und Abzüge. Level bleibt (keine Abwertung). */
  function apply(o,er,maxLv,s){const k=check(o,er,maxLv,s);if(!k.ok)return null;return{asc:k.nx,kern:k.c.kern,gold:k.c.gold,ess:k.c.ess}}
  const statMul=r=>1+B.stat[clamp(r)];
  const klBonus=r=>B.kl[clamp(r)];
  const startGauge=r=>B.gauge[clamp(r)];
  const vfxBonus=r=>B.vfx[clamp(r)];
  /* Element-Synergie: Anzahl weiterer Teamhelden gleichen Elements */
  const synMul=(r,sameN)=>1+Math.min(B.synMax,B.syn[clamp(r)]*Math.max(0,sameN|0));
  /* Kampf-Zustand eines Helden setzen (einmal bei Kampfbeginn) */
  function initUnit(u,r){u.asc=clamp(r);u.ov=0;u.ovT=0;return u}
  /* Rundenende: Überladung laden/abbauen. Rückgabe 'start' beim Eintritt, 'end' beim Ende, sonst ''. Reine Rechnung auf u. */
  function tick(u){const r=u.asc|0;if(!B.ov[r]||u.dead)return'';
    if(u.ovT>0){u.ovT--;if(u.ovT===0){u.ov=0;return'end'}return''}
    u.ov=Math.min(100,u.ov+B.ov[r]);if(u.ov>=100){u.ovT=B.ovDur[r];return'start'}return''}
  const ovMul=u=>u&&u.ovT>0?B.ovDmg[u.asc|0]:1;
  const ovGauge=r=>B.ovGauge[clamp(r)];
  /* Aufstiegskerne */
  const coreTower=(F,first,boss)=>first&&boss&&F>=SRC.towerFrom?1+Math.floor((F-SRC.towerFrom)/SRC.towerPer):0;
  const coreWB=(dk,killed,dmg,mhp)=>{const t=SRC.wb[dk]||[0,0];if(killed)return t[1];return mhp>0&&dmg>=mhp*SRC.wbMinShare?t[0]:0};
  const coreHunt=killed=>killed?SRC.hunt:0;
  const coreGiant=tier=>tier>=SRC.giantTier?1:0;
  /* Anzeige: Zeilen für den Rang r (was dieser Rang gibt, kumuliert) */
  function rows(r){r=clamp(r);const o=[];if(!r)return o;
    o.push(`HP, ANG und VER +${Math.round(B.stat[r]*100)} %`);
    o.push(`Kunstkraft wie +${B.kl[r]} Kunststufen (Schaden, Heilung, Debuffs, Schilde)`);
    if(B.gauge[r])o.push(`Startet mit ${B.gauge[r]} % Leiste`);
    if(B.syn[r])o.push(`ANG +${Math.round(B.syn[r]*100)} % je weiterem Teamhelden gleichen Elements (bis +${Math.round(B.synMax*100)} %)`);
    if(B.vfx[r])o.push('Künste mit stärkeren Effekten');
    if(B.ov[r])o.push(`Überladung nach ${Math.ceil(100/B.ov[r])} Runden: ${B.ovDur[r]} Runden lang +${Math.round((B.ovDmg[r]-1)*100)} % Schaden${B.ovGauge[r]?` und +${B.ovGauge[r]} % Leiste`:''}`);
    return o}
  /* Spielstand-Reparatur: ungültige Werte entfernen, Kerne nicht negativ */
  function migrate(sv){let n=0;if(!sv||!sv.owned)return 0;
    for(const id in sv.owned){const o=sv.owned[id];if(o&&o.asc!=null){const v=clamp(o.asc);if(v!==o.asc){o.asc=v;n++}if(!o.asc){delete o.asc}}}
    if(!(sv.akern>=0)){sv.akern=0;n++}else sv.akern=Math.floor(sv.akern);return n}
  return Object.freeze({MAX,NEED_ER,NAMES,COST,B,SRC,rankOf,name,label,cost,check,apply,statMul,klBonus,startGauge,vfxBonus,synMul,initUnit,tick,ovMul,ovGauge,coreTower,coreWB,coreHunt,coreGiant,rows,migrate})})();
if(typeof module!=='undefined')module.exports=ASC;
