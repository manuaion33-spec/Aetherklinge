/* Ausrüstung bis Stufe 14 (ab Patch 0.13), Äther-Ausrüstung 15–20 (Block 2, CLAUDE.md §120)
   Daten und reine Regeln: kein DOM, kein Zeichnen, kein Speichern.
   · Stufen 1–14 wie die Helden (Namen und Farben aus RAR / TIER_CFG), 15–20 = Äther-Ausrüstung (Namen aus STAGE_HI, fällt nur im Äther ab Etage 6000).
   · Stufe 1–5 rechnen exakt wie vorher (makeItem in data.js bleibt unverändert).
   · Neue Teile mit Effekt-Bausteinen: Heilung, Schild, Debuff, Tempo, Krit-Schaden, Element.
   · Effekte wirken über die bestehenden Multiplikatoren (ABIL.healCalc, shieldCut, dotMul)
     und sind dort weiter durch deren Obergrenzen begrenzt.                                  */
const GEAR=(()=>{
  /* GEAR_MAXR = höchste Ausrüstungsstufe (bis Block 2 hieß sie hier MAXR = 14 und überdeckte das globale MAXR); CLS_R = höchste klassische Stufe */
  const GEAR_MAXR=20,CLS_R=14;
  /* Ausrüstungsplätze (ab 4.31, CLAUDE.md §81). Eine Tabelle für alle Regeln rund um die Plätze:
     0–1 wie immer, 2–3 neue reguläre Plätze, 4 = Apex-Platz (nimmt nur Teile ab APEX_R = 14; seit §120 auch Äther-Teile 15–20).
     Reihenfolge = Reihenfolge in o.eq. Alte Spielstände (2 Einträge) werden mit fixEq aufgefüllt. */
  const APEX_R=CLS_R;
  const SLOTS=Object.freeze([
    Object.freeze({n:'Ausrüstung 1',s:'1'}),Object.freeze({n:'Ausrüstung 2',s:'2'}),
    Object.freeze({n:'Ausrüstung 3',s:'3'}),Object.freeze({n:'Ausrüstung 4',s:'4'}),
    Object.freeze({n:'Apex-Platz',s:'Apex',apex:true,minR:APEX_R})]);
  const SLOTN=SLOTS.length,BASE=2,APEX_SLOT=4;
  /* Stärke je Stufe (Index = Stufe). 1–5 = 1+0,25·(r−1) wie bisher, 10–14 mit größeren Schritten, 15–20 (Äther) +0,6 … +0,8 */
  const MUL=Object.freeze([0,1,1.25,1.5,1.75,2,2.3,2.6,2.9,3.2,3.7,4.2,4.7,5.2,5.8,6.4,7.0,7.6,8.3,9.0,9.8]);
  /* Namensvorsilben: Stamm + Endung nach Geschlecht des Teils (der → -er, das → -es, die → -e) */
  const STEM=Object.freeze(['Schlicht','Solid','Fein','Prächtig','Legendär','Mythisch','Göttlich','Astral','Himmlisch','Ewig','Kosmisch','Transzendent','Unendlich','Allmächtig',
    ...[15,16,17,18,19,20].map(t=>STAGE_HI[t].n)]);   /* 15–20: Stufennamen aus data.js (Urgewaltig … Unvergänglich), eine Quelle mit RAR */
  const GEN=Object.freeze({atk:'er',hp:'es',def:'e',crit:'e',gauge:'er',duo:'er',heal:'er',shld:'es',dot:'e',spd:'e',crd:'e',elem:'es',ap_wacht:'e',ap_turm:'es',ap_krone:'e',...RELIC.gens()});
  const PRE=Object.freeze(STEM.map(x=>x+'er'));
  /* Neue Teile (Bausteine). fx: welcher Kampfwert, minR: niedrigste Stufe, in der das Teil fällt, lv: Gewicht der Fundstufe */
  const APX=Object.freeze({per:500,crown:1.1});   /* Apex-Regeln: Turm-Stufe je 500 Ebenen, Kronen-Faktor */
  const NEW=Object.freeze({
    ...RELIC.gearEntries(),   /* Klassen-Relikte (relics.js, ab 4.27): ein Teil je Rolle, wirkt im Kampf über Kunst/Meister/Ultra */
    heal:{n:'Lebenskelch',k:'Heilung',b:6,c:'#7dffb0',fx:'heal',minR:2,lv:600,d:v=>`Heilung der eigenen Künste +${v} %`},
    shld:{n:'Runenschild',k:'Schild',b:5,c:'#8fd8ff',fx:'shld',minR:2,lv:600,d:v=>`Schildkraft der eigenen Künste +${v} %`},
    dot:{n:'Dornenfessel',k:'Debuff',b:6,c:'#b8ff5a',fx:'dot',minR:2,lv:600,d:v=>`Brand, Gift und Seuche der eigenen Künste +${v} %`},
    spd:{n:'Windschwinge',k:'Tempo',b:6,c:'#d6f5ff',fx:'spd',minR:1,lv:600,d:v=>`Kunstleiste startet mit ${v} %`},
    crd:{n:'Henkersklinge',k:'Krit-Schaden',b:8,c:'#ff5a7a',fx:'crd',minR:3,lv:600,d:v=>`Kritische Treffer +${v} % Schaden`},
    /* Apex-Teile (4.38, CLAUDE.md §89): nur im Apex-Platz (Index 4, Stufe 14), je ein eigener Deckel (CAP), Wirkung über apexFx() */
    ap_wacht:{n:'Phasenwacht',k:'Apex',b:2,c:'#ffd36a',fx:'apex',minR:14,lv:300,w:1,apex:1,d:v=>`Apex: Phasen-Angriffe von Bossen treffen dich um ${v} % schwächer`},
    ap_turm:{n:'Ätherturm-Siegel',k:'Apex',b:10,c:'#9fe8ff',fx:'apex',minR:14,lv:1e9,w:1,apex:1,d:v=>`Apex: im Endlos-Turm +1 % ANG und LP je ${APX.per} Ebenen, höchstens +${v} % (ab Ebene ${APX.per*v} voll)`},
    ap_krone:{n:'Feldherren-Krone',k:'Apex',b:10,c:'#ffb84a',fx:'apex',minR:14,lv:1e9,w:1,apex:1,d:v=>`Apex, nur beim Anführer: Anführer-Bonus für das Team ×${APX.crown}, Zusatz höchstens +${v} %`},
    elem:{n:'Elementsiegel',k:'Element',b:7,c:'#ffd36a',fx:'elem',minR:3,lv:150,d:(v,el)=>`${el&&ELEM[el]?ELEM[el].n:'Element'}-Helden: ANG +${v} % und HP +${Math.round(v/2)} %, alle anderen ANG +${Math.round(v/4)} %`}});
  /* in die gemeinsame Teile-Tabelle einhängen (g:1 = neues Teil; makeItem würfelt nur alte Teile) */
  for(const k in NEW)ITEMS[k]={n:NEW[k].n,k:NEW[k].k,b:NEW[k].b,c:NEW[k].c,g:1};
  const OLD=Object.freeze(['atk','hp','def','crit','gauge','duo']);
  /* Obergrenzen: je Teil (Wert in %) und für alle angelegten Teile zusammen */
  const CAP=Object.freeze({atk:160,hp:180,def:180,crit:25,gauge:150,duo:100,heal:60,shld:60,dot:60,spd:60,crd:80,elem:160,ap_wacht:25,ap_turm:10,ap_krone:15,...RELIC.caps()});
  const TOT=Object.freeze({heal:80,shld:80,dot:80,spd:80,crd:100});
  /* Summen-Deckel der Grundwerte über alle fünf Plätze (ab 4.31). Mit zwei Plätzen waren höchstens 2×CAP möglich
     (ANG 320, LP/VER 360, Tempo 300, Krit 50): diese Deckel liegen darüber, ein bisheriger Stand ändert sich also nie. */
  const TOTB=Object.freeze({atk:480,hp:540,def:540,gauge:450,crit:60});
  /* Äther-Ausrüstung (Block 2, §120). Einzeldeckel wächst je Stufe über 14 um step (Stufe 20: ×1,30), nur für Grund- und Effekt-Teile;
     Apex-Teile und Klassen-Relikte behalten ihre Deckel. Summen-Deckel TOTB und TOT bleiben unverändert (gemessen mit tools/sim-mischteam.js, §120):
     die höchste Stapel-Stärke steigt nicht, Äther-Teile machen gemischte Belegungen stärker.
     Aufwerten über 14 nur mit Turm-Splittern (kein Staub), Kosten up·2^(r−14), nur bis zur Stufe, die der Turm dem Spieler schon gibt
     (TOWER.maxTier(Rekord): gesparte Splitter springen nicht vor die Fundstufe) und nur, wenn der Wert steigt (upCheck) */
  const AEX=Object.freeze({from:CLS_R+1,step:.05,up:100});
  const clampR=r=>Math.max(1,Math.min(GEAR_MAXR,Number.isFinite(+r)?Math.floor(+r):1));
  const isAe=r=>clampR(r)>=AEX.from;
  const isNew=t=>!!NEW[t];
  const lvF=(t,L)=>t==='crit'?1+L/400:NEW[t]?1+L/NEW[t].lv:1+L/150;
  const capOf=(t,r)=>{const c=CAP[t]||999;r=clampR(r);return r<=CLS_R||!CAP[t]||(NEW[t]&&NEW[t].apex)||RELIC.isRelic(t)?c:Math.round(c*(1+AEX.step*(r-CLS_R)))};
  const value=(t,r,L)=>{const I=ITEMS[t];if(!I)return 0;return Math.min(capOf(t,r),Math.round(I.b*MUL[clampR(r)]*lvF(t,Math.max(1,L|0))))};
  const nameOf=(t,r,el)=>{const p=STEM[clampR(r)-1]+(GEN[t]||'er');return t==='elem'&&el&&ELEM[el]?`${p} ${ELEM[el].n}-Siegel`:`${p} ${ITEMS[t]?ITEMS[t].n:'Teil'}`};
  function make(t,r,L,uid,el){r=clampR(r);const it={u:uid|0,t,r,L:Math.max(1,L|0),v:value(t,r,L),n:nameOf(t,r,el)};if(t==='elem')it.el=el&&ELEM[el]?el:'glut';return it}
  /* Aufwerten: eine Stufe höher, Fundstufe bleibt. Liefert ein neues Objekt (kein Eingriff in den Spielstand) */
  const upCost=r=>r>=GEAR_MAXR?Infinity:r<CLS_R?r+Math.ceil(r*r/4):AEX.up*Math.pow(2,r-CLS_R);
  const upDust=r=>r>=GEAR_MAXR?Infinity:r<CLS_R?40*r:0;
  function upgraded(it){const r=clampR(it.r);if(r>=GEAR_MAXR)return null;const o={...it,r:r+1,v:value(it.t,r+1,it.L)};o.n=nameOf(it.t,r+1,it.el);return o}
  /* Aufwerten prüfen (rein, §120): top = höchste Stufe, die der Turm diesem Spieler schon gibt (TOWER.maxTier(Rekord)).
     Unter 14 frei wie bisher. Darüber nur bis top ('tier') und nur, wenn der Wert steigt ('cap': Apex-Teile, Relikte, Teile am Deckel).
     Ergebnis {up, why}: why '' = erlaubt, 'max' = Stufe 20 erreicht (up null). */
  function upCheck(it,top){const up=upgraded(it);if(!up)return{up:null,why:'max'};if(clampR(it.r)<CLS_R)return{up,why:''};
    if(up.r>(Math.floor(+top)||0))return{up,why:'tier'};if(!((up.v|0)>(it.v|0)))return{up,why:'cap'};return{up,why:''}}
  /* Werte aller angelegten Teile eines Helden zusammenzählen */
  function bonus(items,heroEl){const b={atk:0,hp:0,def:0,crit:0,gauge:0,heal:0,shld:0,dot:0,spd:0,crd:0};
    for(const it of items){if(!it)continue;const v=it.v|0;
      if(it.t==='duo'){b.atk+=v;b.hp+=v}
      else if(it.t==='elem'){if(it.el===heroEl){b.atk+=v;b.hp+=Math.round(v/2)}else b.atk+=Math.round(v/4)}
      else if(it.t in b)b[it.t]+=v}
    for(const k in TOTB)if(b[k]>TOTB[k])b[k]=TOTB[k];
    return b}
  /* Kampf-Faktoren aus dem Bonus: gemeinsames neutrales Objekt, wenn keine neuen Teile angelegt sind */
  const NEUTRAL=Object.freeze({heal:1,shld:1,dot:1,spd:0,crd:0});
  function fxOf(b){if(!b||!(b.heal||b.shld||b.dot||b.spd||b.crd))return NEUTRAL;
    return Object.freeze({heal:1+Math.min(TOT.heal,b.heal||0)/100,shld:1+Math.min(TOT.shld,b.shld||0)/100,dot:1+Math.min(TOT.dot,b.dot||0)/100,
      spd:Math.min(TOT.spd,b.spd||0),crd:Math.min(TOT.crd,b.crd||0)/100})}
  /* Apex-Wirkung aus den angelegten Teilen (worn() liefert nur Teile, die ihren Platz erfüllen): pw = Schutz vor Boss-Phasen (0..0,25),
     tw = Turm-Deckel in % (0..10), cr = Kronen-Zusatz höchstens (0..0,15). Ohne Apex-Teil das gemeinsame Objekt APX0 (keine Zuteilung). */
  const APX0=Object.freeze({pw:0,tw:0,cr:0});
  function apexFx(items){let pw=0,tw=0,cr=0;
    if(items)for(const it of items){if(!it)continue;const v=Math.max(0,it.v|0);
      if(it.t==='ap_wacht')pw=Math.max(pw,Math.min(CAP.ap_wacht,v));else if(it.t==='ap_turm')tw=Math.max(tw,Math.min(CAP.ap_turm,v));else if(it.t==='ap_krone')cr=Math.max(cr,Math.min(CAP.ap_krone,v))}
    return pw||tw||cr?Object.freeze({pw:pw/100,tw,cr:cr/100}):APX0}
  /* Turm-Apex: +1 % je 500 erreichter Ebenen, höchstens tw % */
  const apexTower=(F,tw)=>tw>0?Math.min(tw,Math.floor(Math.max(0,+F||0)/APX.per)):0;
  const desc=it=>NEW[it.t]?NEW[it.t].d(it.v,it.el):null;
  const short=it=>RELIC.isRelic(it.t)?`Relikt ${RELIC.TAB[RELIC.clsOf(it.t)].role} +${it.v} %`:it.t==='elem'?`${it.el&&ELEM[it.el]?ELEM[it.el].n:'Element'} +${it.v} %`:it.t==='spd'?`Start +${it.v} %`:`${ITEMS[it.t]?ITEMS[it.t].k:'?'} +${it.v} %`;
  const label=r=>`${stars(clampR(r))} ${rn(clampR(r))}`;
  /* ── Plätze: reine Regeln ── */
  const slotOk=s=>Number.isInteger(s)&&s>=0&&s<SLOTN;
  const isApex=t=>!!(NEW[t]&&NEW[t].apex);
  /* Apex-Teile passen nur in den Apex-Platz; dort gilt für alle Teile r ≥ APEX_R */
  const fits=(s,it)=>!!it&&slotOk(s)&&(SLOTS[s].apex?(it.r|0)>=APEX_R:!isApex(it.t));
  /* Spielstand: o.eq auf genau SLOTN Einträge (Zahl oder null) bringen. Doppelte Nummern fallen weg (die erste bleibt);
     mit items (Teileliste) wird zusätzlich geprüft, dass im Apex-Platz nur ein passendes Teil liegt. Gibt immer ein neues Feld zurück. */
  function fixEq(eq,items){const a=Array.isArray(eq)?eq:[],o=new Array(SLOTN).fill(null);
    for(let i=0;i<SLOTN;i++){const v=a[i];if(!Number.isInteger(v)||v<0||o.indexOf(v)>=0)continue;
      if(items&&SLOTS[i].apex){const it=items.find(x=>x&&x.u===v);if(!fits(i,it))continue}o[i]=v}
    return o}
  /* Angelegte Teile eines Helden (ohne Lücken zu schließen: Platz = Index). Ein Teil, das den Platz nicht erfüllt, zählt nicht. */
  function worn(eq,get){const o=[];if(Array.isArray(eq))for(let i=0;i<SLOTN&&i<eq.length;i++){const it=eq[i]==null?null:get(eq[i]);if(it&&fits(i,it))o.push(it)}return o}
  /* Das Teil in Platz i (oder null, wenn leer oder wenn es den Platz nicht erfüllt) */
  const at=(eq,i,get)=>{const u=Array.isArray(eq)?eq[i]:null,it=u==null?null:get(u);return it&&fits(i,it)?it:null};
  /* Welche Teile dürfen in diesen Platz (für die Auswahlliste)? */
  const pickable=(s,list)=>list.filter(it=>fits(s,it));
  /* Spielstand: Teile reparieren (alte Spielstände bleiben gültig) */
  function migrate(items){if(!Array.isArray(items))return[];const out=[];
    for(const it of items){if(!it||typeof it!=='object'||!ITEMS[it.t])continue;
      it.r=clampR(it.r);it.L=Math.max(1,Number.isFinite(+it.L)?Math.floor(+it.L):1);if(!Number.isFinite(+it.v))it.v=value(it.t,it.r,it.L);
      if(it.t==='elem'&&!(it.el&&ELEM[it.el]))it.el='glut';
      /* Name reparieren: fehlt er, ist er leer oder enthält er „undefined“ (Fehler bis 4.31: Teile der Stufe 6/7 aus dem Wochenfest), kommt der Name aus der Stufen-Tabelle */
      if(typeof it.n!=='string'||!it.n.trim()||/\b(undefined|null|NaN)\b/.test(it.n))it.n=nameOf(it.t,it.r,it.el);out.push(it)}
    return out}
  /* Ein Teil würfeln: Stufe kommt vom Aufrufer, Teil-Art aus dem Zufallsstrom rnd */
  function rollType(r,rnd){const ks=OLD.filter(k=>k!=='duo'||r>=3).concat(Object.keys(NEW).filter(k=>r>=NEW[k].minR&&!(r>CLS_R&&(NEW[k].apex||RELIC.isRelic(k)))));   /* Äther-Stufen ohne Apex-Teile und Relikte: die stehen am Deckel und wären auf 15–20 nicht stärker (§120) */
    /* neue Teile etwas häufiger als ihr Anteil, damit der Turm sie wirklich liefert */
    const w=ks.map(k=>NEW[k]?(NEW[k].w||3):2),s=w.reduce((a,b)=>a+b,0);let x=Math.min(s-1,Math.floor(rnd()*s));
    for(let i=0;i<ks.length;i++){if(x<w[i])return ks[i];x-=w[i]}return ks[ks.length-1]}
  return Object.freeze({APX,APX0,isApex,apexFx,apexTower,MAXR:GEAR_MAXR,GEAR_MAXR,CLS_R,AEX,isAe,capOf,upCheck,APEX_R,SLOTS,SLOTN,BASE,APEX_SLOT,MUL,PRE,STEM,GEN,NEW,OLD,CAP,TOT,TOTB,NEUTRAL,slotOk,fits,fixEq,worn,at,pickable,clampR,isNew,lvF,value,nameOf,make,upCost,upDust,upgraded,bonus,fxOf,desc,short,label,migrate,rollType})})();
