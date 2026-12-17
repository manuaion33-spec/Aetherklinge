/* Klassen-Relikte (Patch 4.27, CLAUDE.md §77): klassenspezifische Items mit Kampf-Triggern entlang Kunst → Meister → Ultra und Team-Resonanz.
   Reine Logik: kein DOM, kein save, keine Zeichenroutinen, kein Zugriff auf Kampfzustand außer den übergebenen Zahlen.
   Ein Relikt ist ein normales Ausrüstungsteil (gear.js, Typ `rl_<rolle>`), belegt einen der beiden Plätze und wirkt nur beim Helden seiner Rolle.
   Kette: Kunst = Aufbau (+1 Ladung, kleiner Effekt) → Meisterkunst = Verstärkung (Effekt ×(1+½·Ladungen), +1 Ladung) → Ultra = Nachbrenner (Effekt ×(1+½·Ladungen), Ladungen weg).
   cast() liefert nur Beschreibungen („Schild auf alle“, „Schaden auf alle Gegner“); game.js (relicCast) wendet sie mit den vorhandenen Kampfbausteinen an. */
const RELIC=(()=>{
  const CH_MAX=3;                       /* Ladungen je Relikt */
  const RES={per:.25,max:2,start:6};     /* Resonanz: je zusätzlichem Helden derselben Rolle mit passendem Relikt +25 % Wirkung (höchstens 2 Stufen) und 6 Kunstleiste zum Start je Stufe */
  const CAPF=3;                          /* Gesamt-Faktor aus Relikt-Wert, Ladungen und Resonanz */
  const CAP={heal:.35,gauge:40,burst:3,shld:3,fx:50,curse:2,status:3};   /* Obergrenzen je Wirkung (nach dem Faktor) */
  const VMAX=60;                         /* Wert eines Relikts in % (wie die anderen neuen Teile) */
  /* Wirkungen: [Art, Ziel, Stärke, (Zusatz)] – Art: shld heal gauge fx burst curse status kont cleanse. Ziele: self team low foeT foeAll foeLow */
  const TAB={
    tank:{n:'Aegis-Siegel',  ic:'🛡',c:'#8fd8ff',g:'es',role:'Tank',
      art:[['shld','self',1]],                              ms:[['shld','team',1],['heal','self',.08]],                 ult:[['heal','team',.12],['kont','team',2]]},
    atk: {n:'Kriegsbanner',  ic:'🚩',c:'#ff9a5a',g:'es',role:'Krieger',
      art:[['gauge','self',12]],                            ms:[['fx','team',18,'atk',2]],                              ult:[['burst','foeAll',.45]]},
    bal: {n:'Adlerauge',     ic:'🦅',c:'#9fe870',g:'es',role:'Schütze',
      art:[['fx','self',15,'crit',2]],                      ms:[['burst','foeLow',.8]],                                 ult:[['burst','foeAll',.4],['fx','self',25,'crit',2]]},
    mag: {n:'Arkanfokus',    ic:'🔮',c:'#c79bff',g:'er',role:'Magier',
      art:[['gauge','self',14]],                            ms:[['gauge','team',8]],                                    ult:[['burst','foeAll',.5],['gauge','team',10]]},
    spd: {n:'Schattenschleier',ic:'🗡',c:'#9ff6ff',g:'er',role:'Assassine',
      art:[['gauge','self',12]],                            ms:[['fx','self',20,'crit',2],['burst','foeLow',.6]],       ult:[['burst','foeLow',1.4]]},
    hex: {n:'Fluchsiegel',   ic:'☾',c:'#b48cff',g:'es',role:'Hexenmeister',
      art:[['curse','foeT',1]],                             ms:[['curse','foeAll',1]],                                  ult:[['burst','foeAll',.5],['curse','foeAll',1]]},
    alc: {n:'Elixierphiole', ic:'⚗',c:'#7dffb0',g:'e', role:'Alchemist',
      art:[['heal','low',.10]],                             ms:[['heal','team',.07],['cleanse','team']],                ult:[['heal','team',.14],['shld','team',1]]},
    flu: {n:'Puppenfaden',   ic:'🪆',c:'#ff8ad8',g:'er',role:'Fluchweber',
      art:[['status','foeT',2,'fluch']],                    ms:[['status','foeAll',2,'fluch']],                         ult:[['burst','foeAll',.45],['shld','team',1]]},
    ber: {n:'Blutzahn',      ic:'🩸',c:'#ff5a5a',g:'er',role:'Berserker',
      art:[['fx','self',15,'atk',2]],                       ms:[['status','foeT',2,'blut'],['heal','self',.08]],        ult:[['burst','foeAll',.55],['heal','self',.12]]},
    aby: {n:'Rissprisma',    ic:'◈',c:'#8a7cff',g:'er',role:'Abyss-Magier',   /* ab 4.44 (§95): Raumriss markieren, der Ultra schwächt mit Leerensog */
      art:[['status','foeT',2,'riss']],                     ms:[['status','foeAll',2,'riss'],['gauge','self',8]],      ult:[['burst','foeAll',.5],['status','foeAll',2,'sog']]}
  };
  for(const k in TAB){const r=TAB[k];Object.freeze(r.art);Object.freeze(r.ms);Object.freeze(r.ult);for(const l of[r.art,r.ms,r.ult])for(const e of l)Object.freeze(e);Object.freeze(r)}
  Object.freeze(TAB);
  const ROLES=Object.freeze(Object.keys(TAB));
  const KINDS=Object.freeze(['art','ms','ult']);
  const KN=Object.freeze({art:'Kunst',ms:'Meisterkunst',ult:'Ultra'});
  const PRE='rl_';
  const typeOf=role=>TAB[role]?PRE+role:null;
  const clsOf=t=>typeof t==='string'&&t.startsWith(PRE)&&TAB[t.slice(PRE.length)]?t.slice(PRE.length):null;
  const isRelic=t=>!!clsOf(t);
  const lvl=v=>{v=Math.floor(+v);return v>0?(v>VMAX?VMAX:v):0};
  /* Einträge für gear.js (NEW, GEN, CAP) – ein Teil je Rolle */
  const TXT={shld:'Schild',heal:'Heilung',gauge:'Kunstleiste',fx:'Stärkung',burst:'Zusatzschaden',curse:'Fluch',status:'Schwächung',kont:'Konter',cleanse:'Reinigung'};
  const TO={self:'auf sich',team:'auf das Team',low:'auf den Schwächsten',foeT:'auf das Ziel',foeAll:'auf alle Gegner',foeLow:'auf den schwächsten Gegner'};
  const effTxt=e=>`${TXT[e[0]]} ${TO[e[1]]}`;
  const text=(cls,v)=>{const r=TAB[cls];if(!r)return'';const line=l=>l.map(effTxt).join(' + ');
    return`Relikt der Rolle ${r.role} (wirkt nur dort), Stärke ${lvl(v)} %. Kunst: ${line(r.art)}, +1 Ladung · Meisterkunst: ${line(r.ms)}, stärker mit Ladungen · Ultra: ${line(r.ult)}, verbraucht die Ladungen. Zwei oder mehr ${r.role} mit Relikt: Resonanz.`};
  const gearEntries=()=>{const o={};for(const cls of ROLES){const r=TAB[cls];o[PRE+cls]={n:r.n,k:'Relikt',b:7,c:r.c,fx:'relic',minR:3,lv:600,w:1,cls,d:v=>text(cls,v)}}return o};
  const gens=()=>{const o={};for(const cls of ROLES)o[PRE+cls]=TAB[cls].g;return o};
  const caps=()=>{const o={};for(const cls of ROLES)o[PRE+cls]=VMAX;return o};
  /* Relikt eines Helden: das beste passende Teil unter den angelegten (Liste darf Lücken enthalten). Rückgabe {v,cls,n} oder null. */
  function pick(items,role){if(!TAB[role]||!items)return null;let best=null;
    for(let i=0;i<items.length;i++){const it=items[i];if(it&&clsOf(it.t)===role){const v=lvl(it.v);if(!best||v>best.v)best={v,cls:role,n:TAB[role].n}}}
    return best}
  /* Resonanz: Zähler je Rolle über alle Einheiten mit Relikt → Stufe 0..max (ab 2 Helden derselben Rolle mit passendem Relikt) */
  function resonance(units){const cnt={},out={};
    for(let i=0;i<units.length;i++){const u=units[i];if(u&&u.rl&&!u.dead)cnt[u.role]=(cnt[u.role]|0)+1}
    for(const k in cnt)out[k]=cnt[k]>=2?Math.min(RES.max,cnt[k]-1):0;return out}
  const resMul=lv=>1+RES.per*Math.max(0,Math.min(RES.max,lv|0));
  /* Faktor einer Auslösung: Relikt-Wert (1 + v/50) · Ladungen (nur Meister/Ultra: 1 + ½ je Ladung) · Resonanz, höchstens CAPF */
  const factor=(rel,kind,charges,resLv)=>Math.min(CAPF,(1+lvl(rel&&rel.v)/50)*(kind==='art'?1:1+.5*Math.max(0,Math.min(CH_MAX,charges|0)))*resMul(resLv));
  const ceilCap=(x,m)=>Math.max(1,Math.min(m,Math.round(x)));
  /* Eine Auslösung berechnen. Liefert {f, ch (neue Ladungen), list:[{k,to,v,st,n,stat}]} – neue Objekte, nur bei Kunst/Meister/Ultra (selten). */
  function cast(rel,kind,charges,resLv){if(!rel||!TAB[rel.cls]||KINDS.indexOf(kind)<0)return{f:0,ch:Math.max(0,charges|0),list:[]};
    const c=Math.max(0,Math.min(CH_MAX,charges|0)),f=factor(rel,kind,c,resLv),L=TAB[rel.cls][kind],list=[];
    for(const e of L){const k=e[0],to=e[1];
      if(k==='shld')list.push({k,to,n:ceilCap(e[2]*f,CAP.shld)});
      else if(k==='kont')list.push({k,to,n:e[2]});
      else if(k==='cleanse')list.push({k,to});
      else if(k==='heal')list.push({k,to,v:Math.min(CAP.heal,e[2]*f)});
      else if(k==='gauge')list.push({k,to,v:Math.min(CAP.gauge,e[2]*f)});
      else if(k==='burst')list.push({k,to,v:Math.min(CAP.burst,e[2]*f)});
      else if(k==='fx')list.push({k,to,v:Math.min(CAP.fx,e[2]*f),stat:e[3],n:e[4]});
      else if(k==='curse')list.push({k,to,n:ceilCap(e[2]*(f>=2?2:1),CAP.curse)});
      else if(k==='status')list.push({k,to,st:e[3],n:Math.min(CAP.status,e[2]+(f>=1.8?1:0))})}
    const ch=kind==='ult'?0:Math.min(CH_MAX,c+1);
    return{f,ch,list}}
  const label=(rel,kind,ch)=>`${TAB[rel.cls].ic} ${TAB[rel.cls].n}: ${KN[kind]}${kind==='ult'?'':' · Ladung '+ch+'/'+CH_MAX}`;
  return Object.freeze({CH_MAX,RES,CAPF,CAP,VMAX,TAB,ROLES,KINDS,KN,PRE,typeOf,clsOf,isRelic,gearEntries,gens,caps,pick,resonance,resMul,factor,cast,text,label});
})();
