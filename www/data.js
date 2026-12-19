/* Aetherklingen – Spieldaten und Generatoren */
const ELEM={glut:{n:'Glut',c:'#ff6a3d',d:'#8e2410',l:'#ffd08a'},flut:{n:'Flut',c:'#3a9cff',d:'#123f86',l:'#bfe8ff'},
  hain:{n:'Hain',c:'#46c463',d:'#17592a',l:'#d2ffa6'},sturm:{n:'Sturm',c:'#f2cf35',d:'#7d6206',l:'#fff6b8'},
  licht:{n:'Licht',c:'#ffe7a3',d:'#a9822e',l:'#ffffff'},schatten:{n:'Schatten',c:'#9a68ff',d:'#3a1d78',l:'#e2d2ff'},
  frost:{n:'Frost',c:'#7fd8ff',d:'#1d5f8a',l:'#f0fbff'},erde:{n:'Erde',c:'#c98a4a',d:'#5a3414',l:'#f3d9a6'},
  zeit:{n:'Zeit',c:'#26d9c0',d:'#0b5a4e',l:'#c9fff0'},aether:{n:'Äther',c:'#ff5fc8',d:'#7a1a78',l:'#ffd6f6'},seuche:{n:'Seuche',c:'#a8d02a',d:'#46560c',l:'#eeffa6'}};
const ELS=Object.keys(ELEM);
const ELS0=ELS.slice(0,6);/* die sechs Ur-Elemente */
/* Elementrad (Patch 3.0): Glut > Hain > Erde > Sturm > Flut > Frost > Glut; Licht und Schatten stärken sich gegenseitig */
const BEATS={glut:'hain',hain:'erde',erde:'sturm',sturm:'flut',flut:'frost',frost:'glut',licht:'schatten',schatten:'licht'};
/* Patch 3.1/3.2: Zeit > Äther > Seuche > Zeit (eigener Kreis) */
BEATS.zeit='aether';BEATS.aether='seuche';BEATS.seuche='zeit';
const PAIRED={licht:1,schatten:1};
const mult=(a,d)=>BEATS[a]===d?1.5:(BEATS[d]===a&&!PAIRED[a])?.75:1;

function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

const RAR=[null,
  {c:'#b08a66',rate:38,max:20},{c:'#bcc6d4',rate:30,max:35},{c:'#e8c46a',rate:22,max:50},{c:'#c58cff',rate:8,max:70},{c:'#ff8fd0',rate:2,max:100}];
const stars=r=>r>7?r+'★':'★'.repeat(r);

const ROLE={atk:[.95,1.15,.9],bal:[1,1,1],sup:[1.05,.85,1.05],spd:[.9,1.1,.85],tank:[1.25,.85,1.3],mag:[.85,1.2,.8],alc:[1,1,1],flu:[.95,1.1,.9],hex:[.95,1.1,.9],ber:[1.05,1.12,.9],aby:[.85,1.2,.8]};
const WEAP=[
  {k:'schwert',n:'Schwert',role:'bal',art:'aoe',an:'schnitt'},
  {k:'grossschwert',n:'Großschwert',role:'atk',art:'single',an:'bruch'},
  {k:'axt',n:'Axt',role:'atk',art:'single',an:'spalter'},
  {k:'speer',n:'Speer',role:'bal',art:'multi',an:'stoß'},
  {k:'bogen',n:'Bogen',role:'atk',art:'multi',an:'regen'},
  {k:'stab',n:'Stab',role:'sup',art:'heal',an:'segen'},
  {k:'dolche',n:'Dolche',role:'spd',art:'multi',an:'tanz'},
  {k:'hammer',n:'Hammer',role:'tank',art:'aoe',an:'beben'},
  {k:'schild',n:'Schild',role:'tank',art:'guard',an:'wall'},
  {k:'sense',n:'Sense',role:'atk',art:'aoe',an:'ernte'},
  {k:'katana',n:'Katana',role:'spd',art:'single',an:'hieb'},
  {k:'buch',n:'Zauberbuch',role:'sup',art:'buff',an:'formel'},
  {k:'armbrust',n:'Armbrust',role:'bal',art:'single',an:'bolzen'}];
const WEAP0=WEAP.slice();/* die 13 Ur-Waffen (Reihenfolge fix, damit alte Helden gleich bleiben) */
/* Patch 3.0: vier neue Waffen */
WEAP.push({k:'kette',n:'Kettensichel',role:'atk',art:'aoe',an:'wirbel'},{k:'chakram',n:'Chakram',role:'bal',art:'multi',an:'kreis'},
  {k:'peitsche',n:'Peitsche',role:'spd',art:'aoe',an:'geißel'},{k:'faecher',n:'Kriegsfächer',role:'sup',art:'buff',an:'windtanz'});
/* Patch 3.1/3.2: sechs weitere Waffen */
WEAP.push({k:'klauen',n:'Klauen',role:'spd',art:'multi',an:'riss'},{k:'harfe',n:'Harfe',role:'sup',art:'heal',an:'klang'},
  {k:'laterne',n:'Laterne',role:'sup',art:'buff',an:'schein'},{k:'buechse',n:'Aetherbüchse',role:'bal',art:'single',an:'schuss'},
  {k:'glefe',n:'Glefe',role:'atk',art:'aoe',an:'sichelhieb'},{k:'zwillinge',n:'Zwillingsklingen',role:'spd',art:'multi',an:'klingenspiel'},
  {k:'flasche',n:'Katalysator-Gürtel',role:'alc',art:'aoe',an:'mixtur'},
  {k:'puppenstab',n:'Puppenstab',role:'flu',art:'aoe',an:'fluch'},
  {k:'doppelaxt',n:'Doppeläxte',role:'ber',art:'single',an:'blutrausch'},
  {k:'rissfokus',n:'Riss-Fokus',role:'aby',art:'aoe',an:'raumriss'});   /* Abyss-Magier (Patch 4.44): Stab mit Leerenkristall, nach WEAP0 */   /* Berserker (Patch 4.6): ebenfalls nach WEAP0 */   /* Fluchweber (Patch 4.3): ebenfalls nach WEAP0 */   /* Alchemist (Patch 4.2): nach dem WEAP0-Schnappschuss angehängt, damit die alten Helden (Umwandlung alter Spielstände) gleich bleiben */
const WK=Object.fromEntries(WEAP.map(w=>[w.k,w]));
const WNEW={'3.0':['kette','chakram','peitsche','faecher'],'3.1':['klauen','harfe','laterne','buechse'],'3.2':['glefe','zwillinge']};
const EW={glut:['Flammen','Glut','Aschen','Feuer','Lava','Funken'],flut:['Wellen','Gezeiten','Frost','Tiefsee','Regen','Eis'],
  hain:['Wald','Dornen','Moos','Blüten','Wurzel','Eichen'],sturm:['Donner','Blitz','Sturm','Wolken','Gewitter','Wind'],
  licht:['Sonnen','Stern','Gold','Morgen','Himmels','Glanz'],schatten:['Nacht','Schatten','Mond','Dunkel','Nebel','Abgrund'],
  frost:['Frost','Eis','Raureif','Gletscher','Schnee','Kristall'],erde:['Fels','Stein','Erz','Granit','Lehm','Berg'],
  zeit:['Stunden','Sand','Uhr','Ewigkeits','Zeiger','Chrono'],aether:['Stern','Kosmos','Nebel','Äther','Nova','Orbit'],seuche:['Pest','Gift','Moder','Sporen','Fäulnis','Brut']};
const EPI=['herz','klinge','schwinge','sang','auge','hand','krone','seele','ruf','wacht','funke','schwur'];
const SY1=['Ka','Mi','Bra','Ze','Li','Ae','Sa','Tho','Ry','Ve','No','Ise','Ul','Fe','Ga','Hel','Ju','Ma','Or','Pe','Qui','Ro','Sel','Ta','Va','Wy','Xa','Yo','Za','El','Dar','Kor','Lu','Ny','So','Ti','Ari','Bel','Cy','Ei','Fa','Gry','Ha','Ilo','Jas','Kae','Le','Mor','Na','Os'];
const SY2=['el','ra','on','is','ar','yn','ia','en','or','eth','ina','ius','ara','wen','dor','ix','a','o','ys','ane','ric','mir','lia','vin','ka','do','ren','sha','tis','lon'];
const SY3=['n','r','s','th','l','x','ne','ra'];
const SKIN=['#f6d6b8','#eebc94','#d39b6e','#a8704a','#6e452b','#f3cba6'];
const HAIRC=['#d8431c','#2f6fd6','#6b4424','#f2c230','#f4ecd2','#1d1a24','#7d3cc8','#2fa67a','#e46aa6','#c0c4cf','#8a2a2a','#3fb6d8','#d98b2b','#4a4a6a'];
const HS=['spike','long','short','tail','twin','wild','bun'];
const EYE=['#3a9cff','#e04848','#46c463','#f2b33a','#9a68ff','#2bc4c4','#8a5a2a','#e46aa6'];
const ACC=['#e8c46a','#e9e9f2','#2a2238','#7a2b2b','#2b4d7a','#5a3d2a','#c0c4cf'];

const LEADN={atk:['Kriegsruf','Klingenschwur','Wilder Mut'],hp:['Lebensquell','Eiserner Wille','Wurzelkraft'],def:['Bollwerk','Schildgelübde','Steinhaut'],
  gauge:['Aetherfluss','Funkenstrom','Kunstgabe'],crit:['Falkenblick','Scharfer Sinn','Tödliche Ruhe']};
function mkLead(R,el,r){const t=['atk','hp','def','gauge','crit'][Math.floor(R()*5)],elOnly=R()<.5;
  const v={atk:10+r*8,hp:8+r*7,def:8+r*8,gauge:10+r*8,crit:4+r*4}[t]*(elOnly?1.4:1);
  return{t,v:Math.round(v),el:elOnly?el:null,n:LEADN[t][Math.floor(R()*3)]}}
function leadDesc(h){if(!h.lead&&!(typeof ABIL!=='undefined'&&ABIL.isShow(h)))return'Keine Anführer-Fähigkeit';
  if(typeof ABIL!=='undefined')return ABIL.leadText(h);   /* Team-Basis + gezielte Förderung, aus den Bausteinen (abilities.js) */
  const l=h.lead,who=l.el?`${ELEM[l.el].n}-Helden`:'alle Helden';
  return{atk:`Angriff +${l.v} % für ${who}`,hp:`Max. HP +${l.v} % für ${who}`,def:`Verteidigung +${l.v} % für ${who}`,gauge:`Kunstleiste lädt ${l.v} % schneller für ${who}`,crit:`Kritische Trefferchance +${l.v} % für ${who}`}[l.t]}
const ROLEN={tank:'Krieger (Tank)',atk:'Krieger (DPS)',bal:'Astral-Schütze',mag:'Magier',spd:'Assassine',sup:'Heiler',alc:'Alchemist',flu:'Fluchweber',hex:'Hexenmeister',ber:'Berserker',aby:'Abyss-Magier'};   /* Rollen des Rosters (roster.js) */
const HEROES=(()=>{
  const R=rng(424242),pick=a=>a[Math.floor(R()*a.length)],used=new Set(),L=[];
  const DIST=[0,14,14,13,11,8];
  for(const el of ELS0)for(let r=1;r<=5;r++)for(let k=0;k<DIST[r];k++){
    let nm;do{nm=pick(SY1)+pick(SY2)+(R()<.25?pick(SY3):'')}while(used.has(nm));used.add(nm);
    const w=WEAP0[Math.floor(R()*WEAP0.length)],ro=ROLE[w.role],v=()=>.95+R()*.1;
    L.push({id:L.length,name:nm,epi:r>=3?pick(EW[el])+pick(EPI):'',el,r,w:w.k,role:w.role,
      hp:Math.round((300+r*180)*ro[0]*v()),atk:Math.round((45+r*22)*ro[1]*v()),def:Math.round((18+r*10)*ro[2]*v()),
      crit:w.role==='spd'?.25:.1,lead:r>=2?mkLead(R,el,r):null,art:{t:w.art,n:pick(EW[el])+w.an,p:1+.18*(r-1)},
      look:{skin:pick(SKIN),hair:pick(HAIRC),hs:pick(HS),acc:pick(ACC),cape:R()<.65,eye:pick(EYE),metal:pick(['silver','gold','dark']),
        gear:r>=5?pick(['halo','crown','winghelm','horns','tiara']):pick(['none','none','helm','horns','tiara','hood','winghelm']),wings:r>=4&&R()<.6}});
  }
  return L;
})();

function artDesc(h){return artDesc0(h)+(typeof ABIL!=='undefined'&&ABIL.isShow(h)?' · <b>Twist:</b> '+ABIL.artExtra(h).concat(ABIL.passiveExtra(h)).join(' · '):'')}
function artDesc0(h){const a=h.art;switch(a.t){
  case'aoe':return`Trifft alle Gegner (${Math.round(130*a.p)} % Kraft)`;
  case'single':return`Gewaltiger Treffer auf das Ziel (${Math.round(260*a.p)} % Kraft)`;
  case'multi':return`${3+Math.floor(h.r/2)} Treffer auf zufällige Gegner (je ${Math.round(70*a.p)} %)`;
  case'heal':return`Heilt das Team um ${20+5*h.r} %`+(h.r>=4?', belebt K.O.-Helden wieder':'')+' und schützt 2 Runden vor Statuseffekten (Läuterung)';
  case'guard':return'Halbiert erlittenen Schaden für 2 Runden, Schild blockt je einen Treffer und kontert (Konter-Schild), dazu ein Treffer';
  case'buff':return`Angriff des Teams +${25+5*h.r} % und 30 % weniger Schaden (Bollwerk) für 2 Runden, dazu ein Treffer`}}

const FOES={slime:{n:'schleim',hp:260,atk:60,def:20,r:26},falke:{n:'falke',hp:220,atk:74,def:14,r:26},pilz:{n:'pilz',hp:280,atk:56,def:24,r:24},
  wisp:{n:'irrlicht',hp:240,atk:80,def:16,r:24},kaefer:{n:'käfer',hp:320,atk:64,def:34,r:26},golem:{n:'golem',hp:420,atk:60,def:40,r:32},
  ritter:{n:'ritter',hp:380,atk:78,def:36,r:30},drache:{n:'drache',hp:900,atk:96,def:34,r:40},
  titan:{n:'titan',hp:1000,atk:92,def:44,r:42},hydra:{n:'hydra',hp:950,atk:100,def:32,r:42}};
FOES.glim={n:'Glimmerling',hp:8,atk:18,def:0,r:20};
Object.assign(FOES,{skelett:{n:'skelett',hp:270,atk:68,def:24,r:24},wolf:{n:'wolf',hp:250,atk:80,def:16,r:28},geist:{n:'geist',hp:230,atk:74,def:12,r:24},
  imp:{n:'kobold',hp:210,atk:82,def:14,r:22},echse:{n:'echse',hp:320,atk:76,def:26,r:26},magier:{n:'magier',hp:240,atk:88,def:14,r:24},
  kristall:{n:'kristall',hp:300,atk:66,def:38,r:26},mimik:{n:'mimik',hp:360,atk:78,def:32,r:26},daemon:{n:'dämon',hp:980,atk:100,def:38,r:42},kraken:{n:'krake',hp:1050,atk:94,def:36,r:42}});
const POOL=['slime','falke','pilz','wisp','kaefer','skelett','wolf','golem','imp','geist','ritter','echse','magier','kristall','mimik'];

/* 25 Regionen mit je einem namhaften Wächter als Endboss */
const REGIONS=[
 ['Moosgrund','hain','Verdan','der Moosfürst','golem'],['Glutklamm','glut','Ignara','Herrin der Asche','drache'],
 ['Gezeitengrotte','flut','Thalor','der Gezeitenwächter','ritter'],['Sturmzinnen','sturm','Voltrix','die Donnerschwinge','drache'],
 ['Sonnenhof','licht','Auriel','der gefallene Paladin','ritter'],['Schattenthron','schatten','Nyxara','Königin der Schatten','hydra'],
 ['Dornenwildnis','hain','Thornak','der Dornentitan','titan'],['Aschenwüste','glut','Pyrrhos','der Wüstenschlund','hydra'],
 ['Frostmeer','flut','Glacia','die Eisige','drache'],['Donnerkluft','sturm','Raijor','der Blitzschmied','titan'],
 ['Himmelsbastion','licht','Seraphon','Wächter der Tore','ritter'],['Abgrund der Stille','schatten','Umbros','der Stumme','hydra'],
 ['Smaragdhain','hain','Sylvane','die verlorene Dryade','drache'],['Vulkanherz','glut','Magmor','der brennende Titan','titan'],
 ['Versunkene Stadt','flut','Leviathra','die Tiefe','hydra'],['Gewittersteppe','sturm','Kaelthar','der Sturmreiter','ritter'],
 ['Kristallkathedrale','licht','Lumina','die Glasprophetin','drache'],['Nebelmoor','schatten','Grimmholz','der Moorfürst','titan'],
 ['Weltenbaum','hain','Yggrath','Wurzel aller Dinge','hydra'],['Phönixhorst','glut','Solvaris','der ewige Phönix','drache'],
 ['Abyssaltiefe','flut','Kraagon','der Abgrundkönig','titan'],['Zinnen des Zorns','sturm','Tempestra','die Sturmkaiserin','drache'],
 ['Sternenpforte','licht','Astrael','der Sternenrichter','titan'],['Leerenrand','schatten','Vael','die Leerenklinge','ritter'],
 ['Zerbrochener Himmel','schatten','Morvath','der Himmelsbrecher','titan'],
 /* Patch 3.0: Epilog – die neuen Elemente */
 ['Raureifgipfel','frost','Kryora','die Eiskönigin','drache'],['Granitkrone','erde','Terragon','der wandelnde Berg','titan'],
 /* Patch 3.1/3.2: Epilog II – Zeit, Äther, Seuche */
 ['Uhrwerkturm','zeit','Chronos','der Zeitenwächter','titan'],['Sternenleere','aether','Kosmara','die Sternenweberin','hydra'],['Pestmoor','seuche','Morbus','der Seuchenfürst','daemon']];
const PER=20,MAXST=REGIONS.length*PER;
const growth=L=>1+.06*(L-1)+.00012*(L-1)**2;
/* Gegnerstufen-Ausgleich (§121): Story-Stufe S (1–600, Nummer unverändert) → Gegnerstufe. Bis STORY_LV.from wie bisher (= S),
   danach S + k·(S − from)²: Stufe 200 → 240, 400 → 760, Region 30 (581–600) → 1.506–1.600 (zum Vergleich Turm-Etage 511 = 1.839).
   Nur die Stärke (growth) hängt daran; Belohnungen, Beute und EP rechnen weiter mit der Stufen-Nummer. */
const STORY_LV=Object.freeze({from:100,k:.004});
const storyLv=S=>{S=Math.max(1,Math.floor(+S)||1);const x=S-STORY_LV.from;return x>0?Math.round(S+STORY_LV.k*x*x):S};
/* Patch 1.4: Gegner-Angriff relativ zur Stärke eines typischen Teams (per Simulation abgestimmt) */
const foeAtkK=g=>g<6?(1.5+2.1*(g-1)/5)*(1+.12*(g-1)/5):Math.max(2.45,(3.6-.012*(g-6))*1.12);

function stageData(L){
  const R=rng(L*7919+101),pick=a=>a[Math.floor(R()*a.length)],ri=Math.floor((L-1)/PER),RG=REGIONS[ri],el=RG[1];
  const lv=storyLv(L),g=growth(lv),named=L%PER===0,boss=L%10===0,elite=L%10===5,pk=Math.min(POOL.length,3+Math.floor(L/10)),pool=POOL.slice(Math.max(0,pk-8),pk);
  const nW=L<4?2:named?4:3,waves=[];
  for(let w=0;w<nW;w++){
    const last=w===nW-1;
    if(boss&&last){const wv=[named?{t:RG[4],el,boss:1,named:1,nm:RG[2]}:{t:['golem','ritter','drache','titan','hydra','daemon','kraken'][Math.floor(L/10)%7],el,boss:1}];
      if(L>=40)wv.push({t:pick(pool),el:R()<.5?el:pick(ELS)});if(L>=100)wv.unshift({t:pick(pool),el});waves.push(wv);continue}
    const n=1+Math.floor(R()*Math.min(4,2+L/20));
    const wv=Array.from({length:n},()=>({t:pick(pool),el:R()<.65?el:pick(ELS)}));
    if(elite&&last)wv[0].elite=1;
    waves.push(wv);
  }
  const RF=rng(L*31+7),field=L>=8&&!named&&RF()<.22?(RF()<.6?el:ELS[Math.floor(RF()*ELS.length)]):null;
  return{L,lv,ri,el,g,boss,named,elite,waves,field,gems:named?15:boss?8:3,xp:30+L*8,name:RG[0]};
}

/* Ausrüstung */
const ITEMS={atk:{n:'Ring der Kraft',k:'ANG',b:6,c:'#ff7a4a'},hp:{n:'Amulett des Lebens',k:'HP',b:7,c:'#4ade80'},def:{n:'Panzerplatte',k:'VER',b:7,c:'#9ab0ff'},
  crit:{n:'Falkenfeder',k:'KRIT',b:3,c:'#ffe066'},gauge:{n:'Aetherkristall',k:'Kunst',b:8,c:'#c58cff'},duo:{n:'Zwillingsstein',k:'ANG+HP',b:4,c:'#ff8fd0'}};
const IPRE=['Schlichter','Solider','Feiner','Prächtiger','Legendärer'];
function makeItem(L,r,uid){const ks=Object.keys(ITEMS).filter(k=>!ITEMS[k].g&&(k!=='duo'||r>=3)),t=ks[Math.floor(Math.random()*ks.length)],I=ITEMS[t];
  const tier=t==='crit'?1+L/400:1+L/150;return{u:uid,t,r,L,v:Math.round(I.b*(1+.25*(r-1))*tier),n:itemName0(t,r)}}
/* Name eines alten Teils: bis Stufe 5 wie immer (IPRE); ab Stufe 6 (Wochenfest Extrem/Ultra liefern 6 und 7) aus der Stufen-Tabelle in gear.js. Früher stand hier IPRE[r-1] = undefined → „undefined Panzerplatte“. */
function itemName0(t,r){const I=ITEMS[t];return r>=1&&r<=IPRE.length?`${IPRE[r-1]} ${I.n}`:typeof GEAR!=='undefined'?GEAR.nameOf(t,r):`Seltene${I.n[0]==='R'?'r':'s'} ${I.n}`}
const BADTXT=/\b(undefined|null|NaN)\b/;
/* Anzeigename eines Teils: nie leer und nie „undefined“, auch wenn ein alter Spielstand einen kaputten Namen trägt */
function itemName(it){const n=it&&it.n;if(typeof n==='string'&&n.trim()&&!BADTXT.test(n))return n;return it&&ITEMS[it.t]?itemName0(it.t,it.r|0):'Ausrüstung'}
/* Seltenheit eines Teils: Schwellen stehen in loot.js (LOOT.DEF.ITEM_R), gleiche Formel wie bis 4.45 */
function rollItemR(L,bonus){return LOOT.itemR(L,bonus,Math.random)}
const itemDesc0=it=>typeof GEAR!=='undefined'&&GEAR.isNew(it.t)?GEAR.desc(it):it.t==='duo'?`ANG +${it.v} % und HP +${it.v} %`:it.t==='crit'?`Kritische Trefferchance +${it.v} %`:it.t==='gauge'?`Kunstleiste lädt ${it.v} % schneller`:`${ITEMS[it.t].k} +${it.v} %`;
const itemDesc=it=>itemDesc0(it)+(typeof setLine==='function'&&it.u?' · '+setLine(it):'');

/* Evolution: jeder Held kann zwei Stufen aufsteigen, höchstens bis 7★ */
RAR[6]={c:'#7cf3ff',rate:0,max:120};RAR[7]={c:'#ffffff',rate:0,max:150};RAR[8]={c:'#ffa64d',rate:0,max:170};RAR[9]={c:'#ff5577',rate:0,max:190};RAR[10]={c:'#ffe14d',rate:0,max:200};RAR[11]={c:'#9a7aff',rate:0,max:210};RAR[12]={c:'#ffd88a',rate:0,max:220};RAR[13]={c:'#c8f0ff',rate:0,max:230};RAR[14]={c:'#fff6e0',rate:0,max:250};
/* Entwicklungsstufen 15–20 (Patch 4.30, CLAUDE.md §80). Nur Zahlen: Name, Farbe, Höchstlevel, Wachstumsfaktor (Faktor auf HP, ANG und VER, Stufe 14 = ×11,5),
   Zusatz-Krit (Punkte, wächst je Stufe um 2) und Zusatz-Kunstleiste. Beschwören bleibt bei 1–14; 15–20 erreicht man nur über die Evolution. */
const STAGE_HI=Object.freeze({
  15:Object.freeze({n:'Urgewaltig',   c:'#ffc89a',max:265,grow:12.5,crit:.02,gauge:.02,tk:'tm15',tn:'Urgewalt-Kern',ti:'🔥',tc:10}),
  16:Object.freeze({n:'Gottgleich',   c:'#8affd8',max:280,grow:13.6,crit:.04,gauge:.04,tk:'tm16',tn:'Götterfunke',ti:'🌿',tc:15}),
  17:Object.freeze({n:'Schöpferisch', c:'#ffe27a',max:295,grow:14.8,crit:.06,gauge:.06,tk:'tm17',tn:'Schöpfungssplitter',ti:'✨',tc:20}),
  18:Object.freeze({n:'Prismatisch',  c:'#ff9ae8',max:310,grow:16.1,crit:.08,gauge:.08,tk:'tm18',tn:'Prismenscherbe',ti:'🌈',tc:30}),
  19:Object.freeze({n:'Jenseitig',    c:'#9ad0ff',max:325,grow:17.5,crit:.10,gauge:.10,tk:'tm19',tn:'Jenseitsstern',ti:'🌌',tc:40}),
  20:Object.freeze({n:'Unvergänglich',c:'#fff2c8',max:340,grow:19.0,crit:.12,gauge:.12,tk:'tm20',tn:'Ewigkeitskristall',ti:'👑',tc:50})});
for(const t in STAGE_HI)RAR[t]={c:STAGE_HI[t].c,rate:0,max:STAGE_HI[t].max,n:STAGE_HI[t].n};
const hiBonus=er=>STAGE_HI[er|0]||null;   /* Zusatzwerte einer Stufe ab 15, sonst null */
/* Turm-Materialien der Stufen 15–20 (tk = Schlüssel im Beutel des Spielstands, tn Name, ti Symbol, tc = Menge für die Entwicklung auf diese Stufe).
   Wo sie fallen, steht seit Balance 4.55 (CLAUDE.md §106) nur in TMAT_BANDS. Reine Daten, kein DOM. */
/* Turm-Staffelung der Entwicklungs-Materialien (Balance 4.55, CLAUDE.md §106). EINE Tabelle für alles, was der Endlose Turm an Entwicklungs-Material gibt.
   Abschnitte nach Etage (from = erste Etage des Abschnitts, aufsteigend). Je Eintrag:
     k   Material: 'kris' (Aetherkristall, Entwicklung bis 14★), 'ess' (Essenz des Themen-Elements der Etage) oder 'tm15'…'tm20' (TMAT)
     st  für welche Entwicklungsstufe (nur Anzeige und Prüfung)
     ro  Rolle: 'kern' (fällt auf jeder Boss-Etage), 'selten' (Vorbote der nächsten Stufe), 'neben' (älteres Material in kleiner Nebenrolle)
     b1  Menge auf einer Boss-Etage bei Erstbesteigung (Meilenstein), b2 bei Wiederholung
     pb  Chance auf einer Boss-Etage (Teile von 1.000.000; 1.000.000 = immer)
     pn  Chance auf einer normalen Etage, Menge 1 (Etagenwächter × TMAT_DROP.ward %), fehlt = nie
   Erstbesteigung einer Boss-Etage: Chancen unter 1.000.000 × TMAT_DROP.firstP %. Gleiche Schlüssel im selben Abschnitt werden addiert.
   Die Etagen folgen dem Fortschrittsmodell in tests/turm-material.js (Heldenstärke je Stufe auf Max-Level gegen Gegnerstärke je Etage):
   Heimat-Etage 10★ ≈ 100, 11★ ≈ 190, 12★ ≈ 320, 13★ ≈ 500, 14★ ≈ 770, 15★ ≈ 1120, 16★ ≈ 1600, 17★ ≈ 2250, 18★ ≈ 3150, 19★ ≈ 4360, 20★ ≈ 6000 (Äther). */
const TMAT_DROP=Object.freeze({firstP:200,ward:200});
const TMAT_BANDS=(()=>{const E=(k,st,ro,b1,b2,pb,pn)=>Object.freeze(pn?{k,st,ro,b1,b2,pb,pn}:{k,st,ro,b1,b2,pb}),A=1000000;
  return Object.freeze([
  Object.freeze({from:1,   n:'Einstieg',            st:'9★–11★', m:Object.freeze([E('kris',10,'kern',2,1,A,40000),E('ess',10,'kern',5,2,A),E('kris',11,'selten',2,1,150000)])}),
  Object.freeze({from:150, n:'Unteres Mittelfeld',  st:'11★–13★',m:Object.freeze([E('kris',12,'kern',3,1,A,50000),E('ess',12,'kern',6,3,A),E('kris',13,'selten',3,1,150000)])}),
  Object.freeze({from:400, n:'Oberes Mittelfeld',   st:'13★–14★',m:Object.freeze([E('kris',13,'kern',4,2,A,60000),E('ess',13,'kern',7,3,A),E('kris',14,'selten',4,2,120000)])}),
  Object.freeze({from:800, n:'Hoher Turm',          st:'14★–15★',m:Object.freeze([E('tm15',15,'kern',2,1,A,30000),E('kris',14,'kern',4,2,A),E('ess',14,'kern',8,4,A),E('tm16',16,'selten',1,1,100000)])}),
  Object.freeze({from:1500,n:'Sehr hoher Turm',     st:'16★–17★',m:Object.freeze([E('tm16',16,'kern',2,1,A,30000),E('tm17',17,'kern',1,1,A),E('tm15',15,'neben',1,1,350000),E('kris',14,'neben',2,1,300000)])}),
  Object.freeze({from:3000,n:'Tiefer Turm',         st:'18★',    m:Object.freeze([E('tm18',18,'kern',2,1,A,30000),E('tm17',17,'neben',1,1,350000),E('tm19',19,'selten',1,1,120000),E('kris',14,'neben',2,1,300000)])}),
  Object.freeze({from:4000,n:'Tiefer Turm · Abgrund',st:'19★–20★',m:Object.freeze([E('tm19',19,'kern',2,1,A,30000),E('tm18',18,'kern',1,1,A),E('tm20',20,'selten',1,1,100000),E('tm17',17,'neben',1,1,250000),E('kris',14,'neben',2,1,300000)])}),
  Object.freeze({from:6000,n:'Äther',               st:'19★–20★',m:Object.freeze([E('tm20',20,'kern',2,1,A,30000),E('tm19',19,'kern',2,1,A),E('tm18',18,'neben',1,1,350000),E('kris',14,'neben',2,1,300000)])})])})();
/* Abschnitt einer Etage (reine Rechnung) */
const tmatBand=F=>{F=Math.max(1,Math.floor(+F)||1);let b=TMAT_BANDS[0];for(const x of TMAT_BANDS)if(F>=x.from)b=x;return b};
/* Wo fällt ein Material? core = erste Etage, ab der es auf jeder Boss-Etage fällt (Rolle kern), rare = erste Etage mit irgendeiner Chance; b1/b2 = Mengen dort */
const tmatSpot=k=>{let core=0,rare=0,b1=0,b2=0;for(const B of TMAT_BANDS)for(const e of B.m)if(e.k===k){if(!rare)rare=B.from;if(e.ro==='kern'&&!core){core=B.from;b1=e.b1;b2=e.b2}}return{core,rare:rare||core,b1,b2}};
const TMAT=Object.freeze(Object.keys(STAGE_HI).map(t=>{const S=tmatSpot(STAGE_HI[t].tk);return Object.freeze({st:+t,k:STAGE_HI[t].tk,n:STAGE_HI[t].tn,ic:STAGE_HI[t].ti,floor:S.core,rare:S.rare,need:STAGE_HI[t].tc})}));
const tmatOf=k=>{for(const m of TMAT)if(m.k===k)return m;return null};
/* Stufe-20-Turbo (nur Helden auf Stufe 20): Durchschlag (pen = Anteil der gegnerischen Verteidigung, der ignoriert wird), Zusatzschaden gegen Bosse (boss) und
   Zähigkeit (tough = Faktor auf erlittenen Schaden). Angewendet in game.js strike(); Zahlen bewusst mäßig, siehe CLAUDE.md §80. */
const TURBO=Object.freeze({er:20,pen:.30,boss:1.15,tough:.88});
/* Vorschau einer Stufe für Menüs: Material, Etagen-Schwelle und Effekte in Worten (reine Daten) */
const stagePreview=er=>{const H=STAGE_HI[er|0];if(!H)return null;const lines=['Max. Level '+H.max,'Alle Werte ×'+(H.grow/ (STAGE_HI[(er|0)-1]?STAGE_HI[(er|0)-1].grow:11.5)).toFixed(2).replace('.',','),'Krit +'+Math.round(H.crit*100)+' % und Kunstleiste +'+Math.round(H.gauge*100)+' % (gesamt)'];
  if(er>=18)lines.push('Regenbogen-Glanzwisch auf der Rüstung');if(er===TURBO.er)lines.push('Turbo: ignoriert '+Math.round(TURBO.pen*100)+' % Verteidigung, +'+Math.round((TURBO.boss-1)*100)+' % Schaden gegen Bosse, −'+Math.round((1-TURBO.tough)*100)+' % erlittener Schaden');
  const M=TMAT[(er|0)-15];return{er,name:H.n,c:H.c,mat:H.tk,matN:H.tn,ic:H.ti,floor:M.floor,rare:M.rare,need:H.tc,lines}};

['Gewöhnlich','Ungewöhnlich','Selten','Episch','Legendär','Mythisch','Göttlich','Astral','Himmlisch','Ewig','Kosmisch','Transzendent','Unendlich','Allmächtig'].forEach((n,i)=>RAR[i+1].n=n);
const MAXR=20,SUMMON_MAX=14,rn=r=>RAR[Math.max(1,Math.min(MAXR,r))].n;   /* SUMMON_MAX: höchste Stufe der regulären Beschwörung und der Sternenfusion; 15–20 über die Entwicklung mit Turm-Material oder selten über einen Sonder-Zug am Tor (rates.js SUMMON.RIFT) */
const EVON={4:'Aufgestiegen',5:'Heldenform',6:'Aetherform',7:'Erwacht',8:'Sternform',9:'Himmelsform',10:'Ewige Form',11:'Kosmosform',12:'Transzendenz',13:'Unendliche Form',14:'Allmacht',15:'Urform',16:'Gottform',17:'Schöpferform',18:'Prismenform',19:'Jenseitsform',20:'Unvergänglichkeit'};
const maxTop=r=>MAXR;   /* ab 0.22: jeder Roster-Held kann wachsen, ab 4.30 bis Stufe 20 (Beschwören bleibt bei 1–14) */const maxEv=h=>maxTop(h.r)-h.r;
const evoCost=er=>{const H=STAGE_HI[er+1];return er>=14?({ess:er*5,gold:er*er*800,gems:8*(er-8),kris:2*(er-10),tk:H?H.tk:'',tn:H?H.tc:0}):({ess:er*4,gold:er*er*500,gems:er>=5?5*(er-4):0,kris:er>=7?er-6:0,tk:'',tn:0})};   /* ab Stufe 14 → 15 deutlich teurer und mit Turm-Material */
const ESSN={glut:'Glutessenz',flut:'Flutessenz',hain:'Hainessenz',sturm:'Sturmessenz',licht:'Lichtessenz',schatten:'Schattenessenz',frost:'Frostessenz',erde:'Erdessenz',zeit:'Zeitessenz',aether:'Aetheressenz',seuche:'Seuchenessenz'};

/* Seelenband ab 5★ (eigene passive Fähigkeit) */
const SOULS=[{n:'Bossbezwinger',t:'boss',d:'+25 % Schaden gegen Bosse'},{n:'Lebensfunke',t:'regen',d:'Heilt am Rundenende 5 % HP'},
  {n:'Frühstart',t:'start',d:'Beginnt jeden Kampf mit halb voller Kunstleiste'},{n:'Elementmeister',t:'weak',d:'Schwächetreffer machen 20 % mehr Schaden'},
  {n:'Eisenhaut',t:'def',d:'Verteidigung +25 %'},{n:'Klingenrausch',t:'crit',d:'Krit-Chance +10 %, Krit-Schaden +25 %'},
  {n:'Letzter Wille',t:'guts',d:'Überlebt einmal pro Kampf einen tödlichen Treffer mit 1 HP'},{n:'Reinheit',t:'pure',d:'Immun gegen Statuseffekte'}];
const soulOf=h=>SOULS[(h.id*7+3)%SOULS.length];

/* Bindungen: je zwei Helden gehören zusammen */
const BONDN=['Geschwister','Rivalen','Waffengefährten','Seelenverwandte'];
const bondOf=h=>{if(h.cat||(h.id>=360&&h.id<366))return null;const base=h.id>=366?366:0,o=h.id-base,p=base+(o^1);return p>=0&&(base?p<HEROES.length:p<360)?{p,n:BONDN[(o>>1)%4]}:null};

/* Ultra-Kunst ab 6★ */
const ULTN={glut:'Weltenbrand',flut:'Sintflut der Ewigkeit',hain:'Urwald-Erwachen',sturm:'Zorn des Himmels',licht:'Sonnengericht',schatten:'Ewige Finsternis',frost:'Ewiger Winter',erde:'Weltenbeben',zeit:'Stillstand der Zeit',aether:'Sternenfall',seuche:'Große Seuche'};

/* Event-Helden: nur auf Event-Inseln erhältlich */
(()=>{const R=rng(777),D=[['Seraphine','glut','schwert','Phönixkrone'],['Tidara','flut','stab','Meeresherz'],['Sylvar','hain','bogen','Waldkönig'],
  ['Kaizen','sturm','katana','Donnergott'],['Aurum','licht','speer','Sonnenlanze'],['Noctra','schatten','sense','Mondsichel']];
  for(const [nm,el,w,epi] of D){const W=WK[w],ro=ROLE[W.role];
    HEROES.push({id:HEROES.length,name:nm,epi,el,r:5,ex:1,w,role:W.role,hp:Math.round(1350*ro[0]),atk:Math.round(165*ro[1]),def:Math.round(72*ro[2]),
      crit:W.role==='spd'?.28:.13,lead:{t:'atk',v:60,el:null,n:'Ruf der Legende'},art:{t:W.art,n:epi.replace(/krone|herz|könig|gott|lanze|sichel/,'')+W.an,p:1.9},
      look:{skin:SKIN[Math.floor(R()*6)],hair:HAIRC[Math.floor(R()*14)],hs:HS[Math.floor(R()*7)],acc:'#e8c46a',cape:true,eye:EYE[Math.floor(R()*8)],metal:'gold',gear:'crown',wings:true}})}})();
/* Heldenwellen der neuen Elemente. Eigener Zufallsstrom je Welle: bestehende Helden-IDs bleiben dadurch unverändert. */
const ESY={frost:['Kry','Gla','Ski','Bor','Ysa','Fri','Sno','Ilv','Hym','Tun','Nif','Vei','Ivo','Kal','Jok','Sva','Rim','Eis','Nor','Bjo','Aur','Wint','Sky','Fjor'],
  erde:['Gor','Dur','Bru','Tor','Kar','Mog','Rok','Gra','Bal','Dun','Hag','Ton','Ung','Zul','Mar','Brom','Thu','Gar','Ost','Vor','Kha','Dro','Gim','Orn'],
  zeit:['Chro','Hor','Aeo','Tem','Kro','Sax','Per','Ur','Ket','Vyr','Lun','Ora','Dia','Era','Ayn','Noe','Sol','Tik','Ana','Ver','Sek','Tau','Eph','Mem'],
  aether:['Ark','Syl','Vex','Zir','Oph','Qua','Ely','Nox','Ast','Lyr','Cae','Ixi','Pha','Rho','Xen','Thy','Uni','Zeph','Eon','Omi','Tri','Vel','Ner','Hel'],
  seuche:['Pes','Mor','Spor','Gif','Vir','Nec','Rot','Blig','Mia','Tox','Fau','Sep','Dec','Cor','Lep','Pus','Moll','Ulc','Bub','Pox','Fun','Myz','Gan','Cadu']};
const NEWDIST=[0,24,24,22,18,12];/* 100 Helden je Element */
const BATCHES=[{v:'3.0',els:['frost','erde'],seed:303030,w:['kette','chakram','peitsche','faecher']},
  {v:'3.1',els:['zeit','aether'],seed:313131,w:['klauen','harfe','laterne','buechse']},
  {v:'3.2',els:['seuche'],seed:323232,w:['glefe','zwillinge','klauen','buechse']}];
for(const B of BATCHES){if(!B.els.every(e=>ELEM[e]))continue;
  const R=rng(B.seed),pick=a=>a[Math.floor(R()*a.length)],used=new Set(HEROES.map(h=>h.name));
  for(const el of B.els)for(let r=1;r<=5;r++)for(let k=0;k<NEWDIST[r];k++){
    let nm,g=0;do{nm=pick(ESY[el])+pick(SY2)+(R()<.3?pick(SY3):'');g++}while(used.has(nm)&&g<400);used.add(nm);
    const w=R()<.5?WK[pick(B.w)]:pick(WEAP0),ro=ROLE[w.role],v=()=>.95+R()*.1;
    HEROES.push({id:HEROES.length,name:nm,epi:r>=3?pick(EW[el])+pick(EPI):'',el,r,w:w.k,role:w.role,
      hp:Math.round((300+r*180)*ro[0]*v()),atk:Math.round((45+r*22)*ro[1]*v()),def:Math.round((18+r*10)*ro[2]*v()),
      crit:w.role==='spd'?.25:.1,lead:r>=2?mkLead(R,el,r):null,art:{t:w.art,n:pick(EW[el])+w.an,p:1+.18*(r-1)},
      look:{skin:pick(SKIN),hair:pick(HAIRC),hs:pick(HS),acc:pick(ACC),cape:R()<.65,eye:pick(EYE),metal:pick(['silver','gold','dark']),
        gear:r>=5?pick(['halo','crown','winghelm','horns','tiara']):pick(['none','none','helm','horns','tiara','hood','winghelm']),wings:r>=4&&R()<.6},nw:B.v})}}
const EVH=HEROES.filter(h=>h.ex);
const NH=HEROES.length;

/* Abenteuer-Inhalte */
const WDAY=['alle','glut','flut','hain','sturm','licht','schatten'];
const TRULES=[{k:'none',n:'Ohne Sonderregel'},{k:'rage',n:'Zorn: Gegner +40 % Angriff'},{k:'noheal',n:'Dürre: Heilung wirkt nicht'},
  {k:'bless',n:'Segen: ein Element macht +50 % Schaden, alle anderen −30 %'},{k:'noart',n:'Stille: Künste sind versiegelt'},{k:'swift',n:'Rausch: alle starten mit voller Kunstleiste'}];
function towerRule(F){const k=F%10===0?0:1+((F*7)%5),r=TRULES[k];return r.k==='bless'?{...r,el:ELS[F%ELS.length],n:`Segen: ${ELEM[ELS[F%ELS.length]].n}-Helden +50 % Schaden, alle anderen −30 %`}:r}

/* Dorf */
const BUILD=[{k:'mine',n:'Kristallmine',d:'Fördert Element-Essenzen',u:'Essenzen',rate:1.2},{k:'tower',n:'Ilaras Turm',d:'Sammelt Juwelen aus dem Aether',u:'Juwelen',rate:.12},
  {k:'hall',n:'Trainingshalle',d:'Gibt deinem Team Erfahrung',u:'EP',rate:60},{k:'vault',n:'Schatzhaus',d:'Erzeugt Gold',u:'Gold',rate:150},
  {k:'forge',n:'Broms Schmiede',d:'Öffnet die Schmiede. Jede Stufe verbessert geschmiedete Ausrüstung',u:'',rate:0}];
const bCost=lv=>Math.round(400*lv*lv);

/* Login, Missionen, Erfolge */
const MISD=[{k:'kills',n:'Besiege 40 Gegner',v:40,gems:2},{k:'arts',n:'Setze 8 Künste ein',v:8,gold:1500},{k:'stages',n:'Gewinne 6 Kämpfe',v:6,gems:3},
  {k:'dungeon',n:'Schließe 2 Dungeons ab',v:2,ess:6},{k:'collect',n:'Sammle im Dorf ein',v:1,gold:1000}];
const MISW=[{k:'kills',n:'Besiege 400 Gegner',v:400,gems:10},{k:'stages',n:'Gewinne 50 Kämpfe',v:50,gems:10},{k:'arts',n:'Setze 80 Künste ein',v:80,star:50},
  {k:'bosses',n:'Besiege 5 Bosse',v:5,book:1},{k:'summons',n:'Beschwöre 10 Helden',v:10,gems:8}];
const ACH=[['Erste Schritte','Schließe Stufe 10 ab','cleared',10,5],['Wanderer','Schließe Stufe 100 ab','cleared',100,20],['Weltenretter','Schließe Stufe 500 ab','cleared',500,100],
  ['Drachentöter','Besiege 25 Bosse','bosses',25,15],['Schlachtenmeister','Besiege 2000 Gegner','kills',2000,20],['Kunstfertig','Setze 300 Künste ein','arts',300,15],
  ['Sammler','Besitze 50 Helden','owned',50,15],['Großsammler','Besitze 150 Helden','owned',150,40],['Verwandler','Entwickle 10 Helden','evos',10,20],
  ['Kettenkünstler','Erreiche eine Kette von ×15','chain',15,10],['Turmstürmer','Erreiche Turm-Etage 30','tower',30,25],['Arena-Champion','Gewinne 30 Arena-Kämpfe','arena',30,25],
  ['Gleichklang','Löse 100 Gleichklänge aus','sync',100,10],['Legendär','Besitze einen 7★-Helden','max7',1,30]];

/* Hintergrundwissen für das Gegner-Lexikon */
const FLORE={slime:'Gallertwesen, die Aetherreste aufsaugen und mit jedem Splitter wachsen.',falke:'Kreisende Jäger, deren Federn den Sturm kanalisieren.',
  pilz:'Wandernde Pilze aus feuchten Tiefen. Ihre Sporen lähmen Unachtsame.',wisp:'Verirrte Seelen, die zu Licht wurden und den Weg vergessen haben.',
  kaefer:'Gepanzerte Käfer mit einem Panzer härter als Stahl.',golem:'Steinerne Wächter, die von alten Runen bewegt werden.',
  ritter:'Gefallene Ritter, deren Rüstungen von Morvaths Schatten erfüllt sind.',drache:'Uralte Drachen. Jeder hütet einen Funken des alten Himmels.',
  titan:'Kolosse aus der Zeit vor dem Himmelsbruch.',hydra:'Vielköpfige Bestien. Schlägt man einen Kopf, zürnen die anderen.',
  skelett:'Gebeine gefallener Krieger, von verirrtem Aether wieder aufgerichtet.',wolf:'Rudeljäger mit Mähnen aus knisterndem Element.',
  geist:'Rastlose Seelen in Ketten. Klingen gleiten oft durch sie hindurch.',imp:'Freche Kobolde mit Dreizack, die in Horden angreifen.',
  echse:'Echsenkrieger aus den Sümpfen, geschickt mit dem Speer.',magier:'Abtrünnige Zauberer, die Morvaths Lehren folgen. Sie greifen aus der Ferne an.',
  kristall:'Schwebende Kristallwächter mit einem pulsierenden Kern.',mimik:'Sieht aus wie eine Schatztruhe. Ist keine.',
  daemon:'Geflügelte Dämonenfürsten aus den Rissen des Himmels.',kraken:'Riesenkraken aus der Tiefe. Ihre Tentakel reißen ganze Schiffe hinab.',
  glim:'Scheue, glänzende Geschöpfe aus purem Aether. Wer sie besiegt, gewinnt enorme Erfahrung.'};
