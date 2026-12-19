/* belohnung.js · Belohnungsstufen 1–20, Slice 1 (Patch 4.68, CLAUDE.md §128).
   Reine Daten und Rechnung: kein DOM, kein Spielstand, keine Uhr, kein Math.random (Zufall kommt als rnd vom Aufrufer).
   Lädt nach weltinsel.js, vor game.js. Gutschrift, Zähler und Anzeige macht das Spiel (meta.js: lootFinish, finishGiant).

   1) BANDS  Belohnungsstufe 1–20 in vier Bändern. Die Stufe wird aus Vorhandenem abgeleitet (Grad oder Story-Fortschritt),
             es gibt kein Spielstand-Feld dafür. B1 Leicht/Mittel, B2 Schwer, B3 Extrem/Ultra, B4 Äther.
             Stufe 16–20 heißt NICHT Ausrüstung 16★–20★: Zusatz-Beute bleibt bei höchstens 14★ (§120, LOOT.RANGE.item).
   2) GBP    Großjagd: je erreichtem Breakpoint (75 / 50 / 25 %) ein Slot, nur in B3 und B4 (Leicht bis Schwer bekommen in
             diesem Slice keine neuen Zusatz-Drops): 75 % Sternenstaub (innerhalb des Deckels 30 je Jagd), 50 % Wurf auf ein Teil
             (mit Wochen-Pity), 25 % Auswahl 1 aus 3 (kein Turm-Material, kein Aufstiegskern).
   3) DPITY  Tages-Dungeons (Tages-Dungeon, Glimmerling-Höhle, Schatzkammer; ab §129 auch Funken-Schmelze, Seelen-Refugium, Relikt-Gewölbe) in B3/B4: Fällt aus den vorhandenen Grad-Drops
             (diff.js, DIFF.MOD) n Läufe in Folge kein Teil, ist das nächste sicher. Höchstens 2 solche Teile je Woche und Dungeon.
   Pity-Zähler nur als Schlüssel im Wochenzähler der Missionen (misState().wc, verfällt mit der Woche, '#r…'), kein neues Feld.
   Ändern: nur die Zahlen. check() muss leer sein. */
const BLS=(()=>{
  const fz=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);for(const k in o)fz(o[k])}return o};
  const num=v=>typeof v==='number'&&v===v&&isFinite(v)&&v>0?Math.floor(v):0;
  const M=1000000;

  /* ── 1) Bänder ── st = Stufen [von,bis], g = Grade, cl = Story-Fortschritt [von,bis] (Großjagd und Stufe innerhalb des Bands),
     ae = nur mit erfüllter Äther-Voraussetzung, item/tal = Spannen zur Anzeige (Raster aus dem Entwurf), add = bekommt neue Slots */
  const BANDS=fz([
    {k:'B1',n:'Band I',st:[1,5],g:['leicht','mittel'],cl:[0,119],item:[1,3],tal:[2,2],add:0},
    {k:'B2',n:'Band II',st:[6,10],g:['schwer'],cl:[120,249],item:[3,5],tal:[2,3],add:0},
    {k:'B3',n:'Band III',st:[11,15],g:['extrem','ultra'],cl:[250,600],item:[5,9],tal:[4,5],add:1},
    {k:'B4',n:'Band IV',st:[16,20],g:['aether'],cl:[250,600],ae:1,item:[9,14],tal:[5,5],add:1}]);
  const bandI=k=>{const i=BANDS.findIndex(b=>b.k===k);return i<0?0:i};
  const ofGrade=t=>{const i=BANDS.findIndex(b=>b.g.includes(t));return BANDS[i<0?0:i]};
  /* Großjagd: Band aus dem Story-Fortschritt, B4 nur ab B3 und mit erfüllter Äther-Voraussetzung */
  const ofProgress=(cleared,aeOk)=>{const c=num(cleared);if(c<BANDS[1].cl[0])return BANDS[0];if(c<BANDS[2].cl[0])return BANDS[1];return aeOk?BANDS[3]:BANDS[2]};
  /* Stufe 1–20 innerhalb des Bands: fünf gleich breite Abschnitte des Story-Fortschritts */
  function stage(b,cleared){const B=b||BANDS[0],lo=B.cl[0],hi=B.cl[1],c=Math.max(lo,Math.min(hi,num(cleared)));
    return B.st[0]+Math.min(4,Math.floor((c-lo)*5/Math.max(1,hi-lo+1)))}

  /* ── 2) Großjagd-Breakpoints ── je Band (nur add=1). star = Sternenstaub bei 75 %, item = Wurf bei 50 % (LOOT-Form: p in Teilen
     von 1.000.000, r Pool 1–14), pick = Auswahl bei 25 % (k = Art wie in LOOT.KINDS, n Menge, r Stufe beim Talisman) */
  const GBP=fz({
    B3:{star:6,item:{k:'item',p:450000,r:{5:350000,6:300000,7:200000,8:110000,9:40000}},
        pick:[{k:'tal',r:4,n:1,t:'Talisman ★4'},{k:'kris',n:1,t:'1 Kristall-Wesen'},{k:'star',n:6,t:'6 Sternenstaub'}]},
    B4:{star:8,item:{k:'item',p:600000,r:{9:400000,10:300000,11:180000,12:80000,13:30000,14:10000}},
        pick:[{k:'tal',r:5,n:1,t:'Talisman ★5'},{k:'kris',n:2,t:'2 Kristall-Wesen'},{k:'star',n:10,t:'10 Sternenstaub'}]},
    pity:{miss:3,max:2},        /* nach 3 Fehlwürfen in Folge ist der 4. sicher; höchstens 2 Pity-Teile je Woche */
    starCap:30});               /* Deckel Sternenstaub je Jagd (wie JGW.HJ.cap.star) */
  const KEYS=fz({gm:'#rgM',gp:'#rgP',ga:'#rgA',
    d:{ess:{m:'#rdEm',p:'#rdEp'},glim:{m:'#rdGm',p:'#rdGp'},gold:{m:'#rdOm',p:'#rdOp'},
       funke:{m:'#rdFm',p:'#rdFp'},seele:{m:'#rdSm',p:'#rdSp'},relikt:{m:'#rdRm',p:'#rdRp'}}});   /* Slice 2 (§129): Funken-Schmelze, Seelen-Refugium, Relikt-Gewölbe */
  const gbpOf=b=>b&&b.add?GBP[b.k]||null:null;
  const hit=(p,rnd)=>Math.min(M-1,Math.floor(rnd()*M))<p;
  function pickW(w,rnd){const ks=Object.keys(w).map(Number).sort((a,b)=>a-b);let s=0;for(const k of ks)s+=w[k];let x=Math.min(s-1,Math.floor(rnd()*s));
    for(const k of ks){x-=w[k];if(x<0)return k}return ks[ks.length-1]}
  /* Sternenstaub bei 75 %: nur bis zum Deckel je Jagd (have = Sternenstaub aus den Punkten dieser Jagd) */
  const starAdd=(g,have)=>g?Math.max(0,Math.min(g.star,GBP.starCap-num(have))):0;
  /* Wurf bei 50 % mit Pity. m0/p0 = Wochenzähler (Fehlwürfe in Folge, vergebene Pity-Teile). Ergebnis: r = Stufe (0 = nichts),
     pity = durch Pity, m/p = neuer Zählerstand. Genau ein Zufallswert für die Chance und bei Treffer einer für die Stufe. */
  function itemRoll(g,m0,p0,rnd){const m=num(m0),p=Math.min(GBP.pity.max,num(p0));if(!g)return{r:0,pity:0,m,p};
    if(hit(g.item.p,rnd))return{r:pickW(g.item.r,rnd),pity:0,m:0,p};
    if(m+1>GBP.pity.miss&&p<GBP.pity.max)return{r:pickW(g.item.r,rnd),pity:1,m:0,p:p+1};
    return{r:0,pity:0,m:m+1,p}}

  /* ── 3) Dungeon-Pity ── n = Läufe ohne Teil, danach ist das nächste sicher; max = Pity-Teile je Woche und Dungeon */
  const DPITY=fz({ess:{n:8,max:2},glim:{n:6,max:2},gold:{n:6,max:2},funke:{n:6,max:2},seele:{n:6,max:2},relikt:{n:5,max:2}});
  /* Teil-Pool des Grads (erste Ebene mit einem item-Drop) oder null: nur Grade mit Zusatz-Teilen (B3/B4) */
  function poolOf(mods){if(!mods)return null;for(const m of mods)if(m&&m.drops)for(const d of m.drops)if(d.k==='item'&&d.r)return d.r;return null}
  /* got = ob dieser Lauf schon ein Teil aus den Grad-Drops gebracht hat. Ergebnis: force = Teil garantiert, m/p = neuer Stand */
  function dungeon(src,got,m0,p0){const D=DPITY[src],m=num(m0),p=num(p0);if(!D)return{force:0,m,p};
    if(got)return{force:0,m:0,p};if(m+1>=D.n&&p<D.max)return{force:1,m:0,p:p+1};return{force:0,m:Math.min(D.n,m+1),p}}

  /* ── Prüfung (leer = in Ordnung) ── */
  function check(){const err=[];let prev=0;
    BANDS.forEach((b,i)=>{if(b.st[0]!==prev+1||b.st[1]!==b.st[0]+4)err.push('Stufen '+b.k);prev=b.st[1];
      if(b.item[1]>14)err.push('Teile über 14★ '+b.k);if(i&&b.item[0]<BANDS[i-1].item[0])err.push('Teile fallen '+b.k)});
    if(prev!==20)err.push('20 Stufen');
    const gs=BANDS.flatMap(b=>b.g).join();if(gs!=='leicht,mittel,schwer,extrem,ultra,aether')err.push('Grade');
    for(const b of BANDS){const g=GBP[b.k];if(!!b.add!==!!g)err.push('Slots nur in B3/B4: '+b.k);if(!g)continue;
      if(typeof LOOT!=='undefined')err.push(...LOOT.checkMod({drops:[g.item]},'GBP.'+b.k));
      if(Math.max(...Object.keys(g.item.r).map(Number))>14)err.push('Teil über 14★ '+b.k);
      if(g.pick.length!==3)err.push('Auswahl 1 aus 3 '+b.k);
      for(const o of g.pick){if(!['tal','kris','star','gems','trophy'].includes(o.k))err.push('Auswahl-Art '+b.k+'.'+o.k);if(!(o.n>=1))err.push('Menge '+b.k);if(o.k==='tal'&&!(o.r>=2&&o.r<=5))err.push('Talisman-Stufe '+b.k)}
      if(!(g.star>0&&g.star<=GBP.starCap))err.push('Sternenstaub '+b.k)}
    if(GBP.B4.item.p<GBP.B3.item.p||GBP.B4.star<GBP.B3.star)err.push('B4 gibt weniger als B3');
    for(const k in DPITY){const D=DPITY[k];if(!(Number.isInteger(D.n)&&D.n>=2&&D.n<=20&&Number.isInteger(D.max)&&D.max>=1&&D.max<=3))err.push('DPITY '+k)}
    const all=[KEYS.gm,KEYS.gp,KEYS.ga,...Object.values(KEYS.d).flatMap(o=>[o.m,o.p])];
    if(all.some((k,i)=>all.indexOf(k)!==i)||all.some(k=>!/^#r/.test(k)))err.push('Schlüssel');
    return err}
  return fz({BANDS,GBP,DPITY,KEYS,bandI,ofGrade,ofProgress,stage,gbpOf,starAdd,itemRoll,poolOf,dungeon,pickW,check})})();
