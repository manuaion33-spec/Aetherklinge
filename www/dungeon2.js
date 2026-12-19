/* dungeon2.js · Tages-Dungeons, Slice 2 (CLAUDE.md §129): Funken-Schmelze, Seelen-Refugium, Relikt-Gewölbe.
   Reine Daten und Regeln: kein DOM, kein Spielstand, keine Uhr, kein Math.random (Zufall kommt als rnd vom Aufrufer).
   Lädt nach belohnung.js, vor game.js. Start, Kampf-Anbindung, Gutschrift und Werkbank macht das Spiel (meta.js: runDg2, dg2Hit,
   dg2Round, dg2FoeHit, dg2Clean, dg2Win, dg2Swap); Anzeige dungeonview.js (zweite Seite der Dungeon-Map).

   Gimmick im 3-Runden-Takt (CFG.cyc, Runde der Welle wie die Tagesregeln):
   funke   Schlackepanzer: gepanzerte Gegner nehmen nur 30 % Schaden. Jeder Treffer bricht 1 Panzerpunkt, Treffer ab Kette 5 brechen 2
           (Ketten und Mehrfachtreffer). Ohne Panzer +25 % Schaden. Alle 3 Runden schmiedet die Esse die Panzer gebrochener Gegner neu.
   seele   Seelenwächter heilen sich alle 3 Runden, aber nur ohne aktive Schäden über Zeit, Seuche oder Fluch (Heilbann §118 wirkt).
           Ihre Treffer legen eine Seelenfessel (Fluch). Verhinderte Heilungen und Reinigungen eines gefesselten Helden zählen als Bonus.
   relikt  Die Hüter wechseln alle 3 Runden ihr Element (feste Reihe). Treffer mit Elementvorteil sind Konter; je 3 Konter eine
           Extra-Kiste (höchstens 3 je Lauf). Kisten: Gold, Sternenstaub, selten ein Klassen-Relikt (Stufe aus dem Band in belohnung.js).

   Erträge: neue Beutel-Materialien im vorhandenen save.bag (kein neues Feld): Funken-Splitter, Ketten-Kerne, Seelen-Kristalle,
   Bindungs-Essenzen. Die Werkbank (SWAP) tauscht sie in Vorhandenes. Nie Turm-Material, nie Teile über 14★.
   Ändern: nur die Zahlen. check() muss leer sein. */
const DG2=(()=>{
  const fz=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);for(const k in o)fz(o[k])}return o};
  const num=v=>typeof v==='number'&&v===v&&isFinite(v)&&v>0?Math.floor(v):0;
  const KEYS=fz(['funke','seele','relikt']);
  /* Ertragsfaktor je Grad (Leicht … Äther), gleiche Stufung wie die Schatzkammer */
  const Y=fz([.7,1,1.4,1.9,2.5,3.4]);
  const CFG=fz({
    cyc:3,                                    /* Gimmick-Takt in Runden der Welle */
    lim:{funke:3,seele:3,relikt:2},           /* Versuche je Tag (Tageszähler save.dun) */
    funke:{n:'Funken-Schmelze',el:'glut',pool:['golem','kaefer','kristall','ritter'],boss:'golem',
      pz:6,pzBoss:12,armor:.3,chainAt:5,chainHit:2,broken:1.25,
      yb:3,yper:1,ycap:30,kAt:8,kMax:3},     /* Funken-Splitter = (yb + yper·Brüche)·Faktor ≤ ycap; Ketten-Kerne = höchste Kette / kAt ≤ kMax */
    seele:{n:'Seelen-Refugium',el:'schatten',pool:['geist','wisp','skelett','magier'],boss:'daemon',
      heal:.12,healBoss:.06,dots:['brand','gift','seuche','blut','fluch'],fessel:{k:'fluch',p:300000,n:2},
      yb:3,yper:2,ycap:30,bMax:3},            /* Seelen-Kristalle = (yb + yper·verhinderte Heilungen)·Faktor ≤ ycap; Bindungs-Essenzen = Reinigungen ≤ bMax */
    relikt:{n:'Relikt-Gewölbe',el:'erde',pool:['mimik','ritter','echse','kristall'],boss:'mimik',
      ring:['glut','hain','erde','sturm','flut','frost'],per:3,boxMax:3,
      gold:[800,40],star:4,relic:{B1:150000,B2:250000,B3:350000,B4:500000}},   /* Kiste: Gold a+b·L (×Faktor), Sternenstaub, Relikt-Chance je Band */
    bonusExtrem:1});                          /* ab Extrem (Grad 3) +1 Ketten-Kern bzw. Bindungs-Essenz, wenn mindestens einer verdient ist */
  const MAT=fz({fspl:{n:'Funken-Splitter',ic:'✴',d:'Aus der Funken-Schmelze. Werkbank: Aetherkristall-Wesen'},
    kkern:{n:'Ketten-Kern',ic:'⛓',d:'Aus der Funken-Schmelze (lange Ketten). Werkbank: Trank der Kraft'},
    skris:{n:'Seelen-Kristall',ic:'❖',d:'Aus dem Seelen-Refugium. Werkbank: Trank des Lebens'},
    bess:{n:'Bindungs-Essenz',ic:'❦',d:'Aus dem Seelen-Refugium (Reinigungen). Werkbank: Seelenpunkte für Seelenband-Helden'}});
  /* Werkbank: feste Rezepte, Kosten aus save.bag, Gabe nur vorhandene Arten (bag, star, feed = Seelenpunkte je Held in einem aktiven Seelenband ab 7★) */
  const SWAP=fz([{k:'w1',cost:{fspl:40},give:{bag:{kris:1}},t:'1 Aetherkristall-Wesen'},
    {k:'w2',cost:{kkern:3},give:{bag:{tATK:1}},t:'1 Trank der Kraft'},
    {k:'w3',cost:{skris:40},give:{bag:{tHP:1}},t:'1 Trank des Lebens'},
    {k:'w4',cost:{bess:3},give:{feed:3},t:'3 Seelenpunkte je Seelenband-Held'},
    {k:'w5',cost:{fspl:20,skris:20},give:{bag:{tDEF:1}},t:'1 Trank des Schutzes'}]);

  /* Grad-Tabellen: Zeilen der Schatzkammer (Gegnerstufe, Freischaltung, Äther) plus Ertragsfaktor y. Eine Quelle für die Stufen (modes.js). */
  const rows=()=>MODES.GOLD_DIFF.map((r,i)=>Object.freeze(Object.assign({},r,{y:Y[i]})));
  let TABC=null;const tab=()=>TABC||(TABC=fz({funke:rows(),seele:rows(),relikt:rows()}));

  /* ---- Kampfzustand (nur im Kampf, nie gespeichert) ---- */
  const start=k=>KEYS.indexOf(k)<0?null:{k,brk:0,ch:0,blk:0,cl:0,ko:0,box:0};
  /* Gegner beim Erscheinen vorbereiten (schreibt nur in f) */
  function foe(S,f){if(!S||!f)return f;if(S.k==='funke'){f.pzM=f.boss?CFG.funke.pzBoss:CFG.funke.pz;f.pz=f.pzM;f.pzB=0}return f}
  /* Schadensfaktor gegen einen Gegner (strike): Panzer 30 %, gebrochen 125 % */
  const armorK=f=>!f?1:f.pz>0?CFG.funke.armor:f.pzB?CFG.funke.broken:1;
  /* Ein Heldentreffer. m = Elementfaktor des Treffers, ch = Kette nach dem Treffer. Rückgabe: 0 nichts, 1 Panzerbruch, 2 Panzer -n, 3 Konter, 4 Kiste */
  function hit(S,f,m,ch){if(!S||!f)return 0;if(ch>S.ch)S.ch=ch|0;
    if(S.k==='funke'&&f.pz>0){f.pz=Math.max(0,f.pz-(ch>=CFG.funke.chainAt?CFG.funke.chainHit:1));if(f.pz)return 2;f.pzB=1;S.brk++;return 1}
    if(S.k==='relikt'&&m>1){S.ko++;if(S.ko%CFG.relikt.per===0&&S.box<CFG.relikt.boxMax){S.box++;return 4}return 3}
    return 0}
  const tick=turn=>(turn|0)>0&&(turn|0)%CFG.cyc===0;
  const hasDot=f=>{const st=f&&f.st;if(!st)return false;for(const k of CFG.seele.dots)if(st[k]>0)return true;return false};
  /* Rundenende eines Gegners im Takt. Rückgabe {a,v}: a 'forge' (Panzer neu, v Punkte), 'heal' (v Anteil), 'block' (Heilung verhindert),
     'shift' (v neues Element), sonst null. Schreibt nur in f und S. */
  function round(S,f,turn){if(!S||!f||f.dead||!tick(turn))return null;
    if(S.k==='funke'){if(f.pz>0||!f.pzM)return null;f.pz=f.pzM;f.pzB=0;return{a:'forge',v:f.pz}}
    if(S.k==='seele'){if(hasDot(f)){S.blk++;return{a:'block',v:0}}return f.hp<f.mhp?{a:'heal',v:f.boss?CFG.seele.healBoss:CFG.seele.heal}:null}
    if(S.k==='relikt'){const R=CFG.relikt.ring,i=R.indexOf(f.el);const e=R[(i+1)%R.length];f.el=e;return{a:'shift',v:e}}
    return null}
  /* Treffer eines Seelenwächters: Seelenfessel mit Chance p (Teile von 1.000.000) */
  const fessel=(S,rnd)=>!!S&&S.k==='seele'&&Math.min(999999,Math.floor(rnd()*1e6))<CFG.seele.fessel.p;
  /* Reinigung eines Helden mit mindestens einer Schwächung (bad = Anzahl) */
  const clean=(S,bad)=>{if(S&&S.k==='seele'&&bad>0)S.cl++};

  /* ---- Ertrag (reine Rechnung) ---- d = Grad-Index, S = Kampfzustand */
  function yields(S,d){const o={bag:{},boxes:S?Math.min(CFG.relikt.boxMax,num(S.box)):0};if(!S)return o;const y=Y[Math.max(0,Math.min(5,d|0))],ex=(d|0)>=3?CFG.bonusExtrem:0;
    if(S.k==='funke'){const F=CFG.funke;o.bag.fspl=Math.min(F.ycap,Math.round((F.yb+F.yper*num(S.brk))*y));const k=Math.min(F.kMax,Math.floor(num(S.ch)/F.kAt));if(k)o.bag.kkern=k+ex}
    if(S.k==='seele'){const F=CFG.seele;o.bag.skris=Math.min(F.ycap,Math.round((F.yb+F.yper*num(S.blk))*y));const b=Math.min(F.bMax,num(S.cl));if(b)o.bag.bess=b+ex}
    if(S.k!=='relikt')o.boxes=0;return o}
  /* Eine Kiste. band = BLS-Band ({k,item:[lo,hi]}), roles = Rollen im Team (für das Relikt), L = Belohnungsstufe.
     Genau ein Zufallswert für die Relikt-Chance und bei Treffer je einer für Stufe und Rolle. */
  function box(band,d,L,roles,rnd){const R=CFG.relikt,y=Y[Math.max(0,Math.min(5,d|0))],o={gold:Math.round((R.gold[0]+R.gold[1]*num(L))*y),star:R.star,relic:null};
    const B=band&&band.k&&R.relic[band.k]?band:{k:'B1',item:[1,3]},p=R.relic[B.k];
    if(Math.min(999999,Math.floor(rnd()*1e6))<p&&roles&&roles.length){const lo=Math.max(3,B.item[0]),hi=Math.max(lo,Math.min(14,B.item[1]));
      const r=lo+Math.min(hi-lo,Math.floor(rnd()*(hi-lo+1))),role=roles[Math.min(roles.length-1,Math.floor(rnd()*roles.length))];o.relic={r,role}}
    return o}

  /* ---- Werkbank ---- bag = save.bag (nur gelesen). Rückgabe {ok,why,cost,give} */
  function swap(k,bag,feedN){const S=SWAP.find(s=>s.k===k);if(!S)return{ok:false,why:'unbekannt'};
    for(const m in S.cost)if(num(bag&&bag[m])<S.cost[m])return{ok:false,why:'fehlt',miss:m,n:S.cost[m]-num(bag&&bag[m]),cost:S.cost,give:S.give};
    if(S.give.feed&&!(feedN>0))return{ok:false,why:'band',cost:S.cost,give:S.give};
    return{ok:true,why:'',cost:S.cost,give:S.give}}

  /* ---- Prüfung (leer = in Ordnung) ---- */
  function check(){const e=[],T=tab();
    for(const k of KEYS){const t=T[k];if(!t||t.length!==6)e.push('Grade '+k);if(!(CFG.lim[k]>=1&&CFG.lim[k]<=5))e.push('Limit '+k);
      if(typeof DIFF!=='undefined'){e.push(...DIFF.rowsCheck(t));if(!DIFF.MODE_DP[k])e.push('MODE_DP '+k)}
      if(typeof FOES!=='undefined'){for(const p of CFG[k].pool)if(!FOES[p])e.push('Gegner '+p);if(!FOES[CFG[k].boss])e.push('Boss '+k)}}
    for(let i=1;i<Y.length;i++)if(!(Y[i]>Y[i-1]))e.push('Ertrag fällt');
    if(!(CFG.funke.armor>0&&CFG.funke.armor<1&&CFG.funke.broken>=1&&CFG.funke.broken<=1.5))e.push('Panzer');
    if(!(CFG.seele.heal>0&&CFG.seele.heal<=.2&&CFG.seele.healBoss<=CFG.seele.heal))e.push('Heilung');
    if(typeof ELS!=='undefined'){for(const x of CFG.relikt.ring)if(ELS.indexOf(x)<0)e.push('Element '+x);if(CFG.relikt.ring.some((x,i,a)=>a.indexOf(x)!==i))e.push('Ring doppelt')}
    const ps=Object.values(CFG.relikt.relic);for(let i=1;i<ps.length;i++)if(ps[i]<ps[i-1])e.push('Relikt-Chance fällt');
    for(const s of SWAP){for(const m in s.cost)if(!MAT[m])e.push('Werkbank-Kosten '+s.k);if(s.give.bag)for(const b in s.give.bag){if(/^tm/.test(b))e.push('Turm-Material '+s.k);if(['kris','tHP','tATK','tDEF'].indexOf(b)<0)e.push('Gabe '+s.k)}}
    for(const m in MAT)if(/^tm/.test(m)||['kris','tHP','tATK','tDEF'].indexOf(m)>=0)e.push('Material-Schlüssel '+m);
    return e}
  return fz({KEYS,Y,CFG,MAT,SWAP,tab,start,foe,armorK,hit,tick,hasDot,round,fessel,clean,yields,box,swap,check})})();
