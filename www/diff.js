/* diff.js · Schwierigkeitsgrade (Patch 4.47, CLAUDE.md §98): eine Leiter für alle Modi, die Wirkung je Grad auf Beute und
   Zugewinn (als Ebene für LOOT, sd.lootMods) und die Voraussetzung der Äther-Schwierigkeit.
   Reine Daten und Rechnung: kein DOM, kein Spielstand, kein Zufall, keine Uhr. Lädt direkt nach loot.js.

   Aufteilung:
   - Gegnerstufe, Freischaltung und die Modus-eigene Belohnung je Grad stehen in den Modus-Tabellen
     (modes.js: WB_DIFF, ESS_DIFF, VX_DIFF; festdiff.js: FESTD). Jede Zeile nennt ihren Grad über t (Schlüssel aus TIERS).
   - Hier steht, was für alle Modi gleich ist: Namen und Farben (TIERS), die Beute-Ebene je Grad (MOD, Form wie LOOT.SRC:
     gain in ganzen Prozent, dp in Prozent auf Zusatz-Chancen, rb Seltenheits-Bonus, drops in ganzen Teilen von 1.000.000),
     der Anteil der Zusatz-Chancen je Modus (MODE_DP, häufige Modi bekommen weniger) und die Äther-Voraussetzung (AE).
   - mods(t,modus) liefert die fertige, eingefrorene Liste für sd.lootMods (null für Leicht/Mittel/Schwer: dort bleibt alles wie bisher).
   Ändern: nur die Zahlen. check() muss leer sein (prüft auch jede Ebene mit LOOT.checkMod). */
const DIFF=(()=>{
  const fz=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);for(const k in o)fz(o[k])}return o};
  /* 1) Die Leiter: Reihenfolge, Name, Farbe (#rrggbb). ae = Äther-Grad mit Helden-Voraussetzung. */
  const TIERS=fz([
    {k:'leicht',n:'Leicht',c:'#8fe39a',o:0},
    {k:'mittel',n:'Mittel',c:'#9cc8ff',o:1},
    {k:'schwer',n:'Schwer',c:'#ffc15a',o:2},
    {k:'extrem',n:'Extrem',c:'#ff7a5a',o:3},
    {k:'ultra',n:'Ultra',c:'#ff6ad5',o:4},
    {k:'aether',n:'Äther',c:'#7cf3ff',o:5,ae:1}]);
  const BYK=fz(Object.fromEntries(TIERS.map(t=>[t.k,t])));
  /* 2) Beute-Ebene je Grad (wird an LOOT übergeben). Leicht bis Schwer: keine Ebene, ihre Beute steckt wie bisher in den Modi. */
  const MOD=fz({
    extrem:{gain:{gold:110,xp:110,star:110,ess:110},rb:2,drops:[
      {k:'item',p:200000,r:{5:700000,6:250000,7:50000}},
      {k:'tal',p:100000,r:{4:800000,5:200000}},
      {k:'star',p:250000,n:40}]},
    ultra:{gain:{gold:120,xp:120,gems:110,star:120,ess:120},rb:4,drops:[
      {k:'item',p:300000,r:{6:550000,7:300000,8:120000,9:30000}},
      {k:'tal',p:150000,r:{4:500000,5:500000}},
      {k:'gems',p:150000,n:10},
      {k:'star',p:300000,n:80}]},
    aether:{gain:{gold:130,xp:125,gems:120,star:130,ess:125,book:120},rb:6,drops:[
      {k:'item',p:450000,r:{9:400000,10:300000,11:180000,12:80000,13:30000,14:10000}},
      {k:'tal',p:250000,r:{5:1000000}},
      {k:'mat',p:120000,n:1,r:{15:400000,16:260000,17:165000,18:85000,19:55000,20:35000}},   /* Balance 4.55 (§106): gleichmäßig fallend (Faktor 0,63–0,65, Grenze Lichtbruch → Riss-Zug 0,52), vorher 19★ → 20★ ein Sprung auf ein Drittel */
      {k:'akern',p:80000,n:1},
      {k:'gems',p:200000,n:20},
      {k:'star',p:350000,n:150}]}});
  /* 3) Anteil der Zusatz-Chancen je Modus in Prozent (wird als eigene Ebene {dp} angehängt) */
  const MODE_DP=fz({ess:60,glim:50,gold:50,vortex:50,fest:20,wb:100,funke:50,seele:50,relikt:50});   /* funke/seele/relikt: Tages-Dungeons Slice 2 (dungeon2.js, §129) */
  /* 4) Äther-Voraussetzung: jeder Held im Team mindestens er★ und (maxLv) auf seinem Max-Level, mindestens minTeam Helden */
  const AE=fz({er:20,maxLv:1,minTeam:1});

  const tier=k=>BYK[k]||TIERS[0];
  const isAe=k=>!!(BYK[k]&&BYK[k].ae);
  /* Fertige Listen für sd.lootMods, einmal beim Laden gebaut (keine Zuteilung beim Kampfstart) */
  const LISTS=fz(Object.fromEntries(Object.keys(MODE_DP).map(m=>[m,Object.fromEntries(TIERS.filter(t=>MOD[t.k]).map(t=>[t.k,[MOD[t.k],{dp:MODE_DP[m]}]]))])));
  const mods=(k,mode)=>{const L=LISTS[mode]||null;return L&&L[k]||null};
  /* Äther-Voraussetzung. list = Team als [{id,n,er,lv,max}] (leere Plätze schon entfernt).
     Ergebnis: ok, Anzahl, Helden, die nicht passen (Grund 'er' = Stufe zu niedrig, 'lv' = nicht auf Max-Level), few = zu wenige Helden. */
  function aeCheck(list){const L=Array.isArray(list)?list.filter(x=>x&&x.id!=null):[],bad=[];
    for(const x of L){const er=x.er|0,lv=x.lv|0,mx=x.max|0;
      if(er<AE.er)bad.push({id:x.id,n:x.n,why:'er',er,lv,max:mx});else if(AE.maxLv&&(mx<=0||lv<mx))bad.push({id:x.id,n:x.n,why:'lv',er,lv,max:mx})}
    const few=L.length<AE.minTeam;return{ok:!few&&!bad.length,n:L.length,bad,few}}
  /* Prüfung (leer = in Ordnung) */
  function check(){const err=[];
    if(TIERS.map(t=>t.k).join()!=='leicht,mittel,schwer,extrem,ultra,aether')err.push('Leiter');
    TIERS.forEach((t,i)=>{if(t.o!==i)err.push('Reihenfolge '+t.k);if(!/^#[0-9a-f]{6}$/.test(t.c))err.push('Farbe '+t.k)});
    if(TIERS.filter(t=>t.ae).length!==1||!TIERS[TIERS.length-1].ae)err.push('Äther ist der oberste und einzige Äther-Grad');
    for(const k in MOD){if(!BYK[k])err.push('MOD für unbekannten Grad '+k);if(typeof LOOT!=='undefined')err.push(...LOOT.checkMod(MOD[k],'MOD.'+k))}
    /* höhere Grade geben nie weniger: Zugewinn, Seltenheits-Bonus, Chance und höchste Stufe je Art */
    const ks=TIERS.filter(t=>MOD[t.k]).map(t=>t.k);
    for(let i=1;i<ks.length;i++){const a=MOD[ks[i-1]],b=MOD[ks[i]];
      for(const r in a.gain)if(!((b.gain[r]||100)>=a.gain[r]))err.push('Zugewinn fällt '+ks[i]+'.'+r);
      if(!((b.rb||0)>=(a.rb||0)))err.push('rb fällt '+ks[i]);
      for(const d of a.drops){const e=b.drops.find(x=>x.k===d.k);if(!e){err.push('Art fehlt '+ks[i]+'.'+d.k);continue}
        if(e.p<d.p)err.push('Chance fällt '+ks[i]+'.'+d.k);if((e.n||1)<(d.n||1))err.push('Menge fällt '+ks[i]+'.'+d.k);
        if(d.r&&e.r&&Math.max(...Object.keys(e.r).map(Number))<Math.max(...Object.keys(d.r).map(Number)))err.push('Stufe fällt '+ks[i]+'.'+d.k)}}
    for(const m in MODE_DP){const v=MODE_DP[m];if(!Number.isInteger(v)||v<0||v>100)err.push('MODE_DP '+m)}
    if(!Number.isInteger(AE.er)||AE.er<1||AE.er>20||!Number.isInteger(AE.minTeam)||AE.minTeam<1||AE.minTeam>5)err.push('AE');
    return err}
  /* Prüfung einer Modus-Tabelle: Grade in Leiter-Reihenfolge, ae passend zum Grad, Gegnerstufe (lvOf) steigt */
  function rowsCheck(rows,lvOf){const err=[];let prev=-1,pl=-Infinity;
    for(const r of rows||[]){const t=BYK[r.t];if(!t){err.push('Grad '+r.t);continue}if(t.o<=prev)err.push('Reihenfolge '+r.t);prev=t.o;
      if(!!r.ae!==!!t.ae)err.push('ae '+r.t);
      if(lvOf){const l=lvOf(r);if(!(l>pl))err.push('Gegnerstufe steigt nicht '+r.t);pl=l}}
    return err}
  return fz({TIERS,BYK,MOD,MODE_DP,AE,tier,isAe,mods,aeCheck,check,rowsCheck})})();
