/* Aetherklingen – Spieldaten und Generatoren */
const ELEM={glut:{n:'Glut',c:'#ff6a3d',d:'#8e2410',l:'#ffd08a'},flut:{n:'Flut',c:'#3a9cff',d:'#123f86',l:'#bfe8ff'},
  hain:{n:'Hain',c:'#46c463',d:'#17592a',l:'#d2ffa6'},sturm:{n:'Sturm',c:'#f2cf35',d:'#7d6206',l:'#fff6b8'},
  licht:{n:'Licht',c:'#ffe7a3',d:'#a9822e',l:'#ffffff'},schatten:{n:'Schatten',c:'#9a68ff',d:'#3a1d78',l:'#e2d2ff'}};
const ELS=Object.keys(ELEM);
const BEATS={glut:'hain',hain:'sturm',sturm:'flut',flut:'glut',licht:'schatten',schatten:'licht'};
const mult=(a,d)=>BEATS[a]===d?1.5:(BEATS[d]===a&&a!=='licht'&&a!=='schatten')?.75:1;

function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

const RAR=[null,
  {c:'#b08a66',rate:38,max:20},{c:'#bcc6d4',rate:30,max:35},{c:'#e8c46a',rate:22,max:50},{c:'#c58cff',rate:8,max:70},{c:'#ff8fd0',rate:2,max:100}];
const stars=r=>'★'.repeat(r);

const ROLE={atk:[.95,1.15,.9],bal:[1,1,1],sup:[1.05,.85,1.05],spd:[.9,1.1,.85],tank:[1.25,.85,1.3]};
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
const WK=Object.fromEntries(WEAP.map(w=>[w.k,w]));
const EW={glut:['Flammen','Glut','Aschen','Feuer','Lava','Funken'],flut:['Wellen','Gezeiten','Frost','Tiefsee','Regen','Eis'],
  hain:['Wald','Dornen','Moos','Blüten','Wurzel','Eichen'],sturm:['Donner','Blitz','Sturm','Wolken','Gewitter','Wind'],
  licht:['Sonnen','Stern','Gold','Morgen','Himmels','Glanz'],schatten:['Nacht','Schatten','Mond','Dunkel','Nebel','Abgrund']};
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
function leadDesc(h){const l=h.lead;if(!l)return'Keine Anführer-Fähigkeit';const who=l.el?`${ELEM[l.el].n}-Helden`:'alle Helden';
  return{atk:`Angriff +${l.v} % für ${who}`,hp:`Max. HP +${l.v} % für ${who}`,def:`Verteidigung +${l.v} % für ${who}`,
    gauge:`Kunstleiste lädt ${l.v} % schneller für ${who}`,crit:`Kritische Trefferchance +${l.v} % für ${who}`}[l.t]}
const ROLEN={atk:'Angreifer',bal:'Allrounder',sup:'Unterstützer',spd:'Flinkling',tank:'Beschützer'};
const HEROES=(()=>{
  const R=rng(424242),pick=a=>a[Math.floor(R()*a.length)],used=new Set(),L=[];
  const DIST=[0,14,14,13,11,8];
  for(const el of ELS)for(let r=1;r<=5;r++)for(let k=0;k<DIST[r];k++){
    let nm;do{nm=pick(SY1)+pick(SY2)+(R()<.25?pick(SY3):'')}while(used.has(nm));used.add(nm);
    const w=WEAP[Math.floor(R()*WEAP.length)],ro=ROLE[w.role],v=()=>.95+R()*.1;
    L.push({id:L.length,name:nm,epi:r>=3?pick(EW[el])+pick(EPI):'',el,r,w:w.k,role:w.role,
      hp:Math.round((300+r*180)*ro[0]*v()),atk:Math.round((45+r*22)*ro[1]*v()),def:Math.round((18+r*10)*ro[2]*v()),
      crit:w.role==='spd'?.25:.1,lead:r>=2?mkLead(R,el,r):null,art:{t:w.art,n:pick(EW[el])+w.an,p:1+.18*(r-1)},
      look:{skin:pick(SKIN),hair:pick(HAIRC),hs:pick(HS),acc:pick(ACC),cape:R()<.65,eye:pick(EYE),metal:pick(['silver','gold','dark']),
        gear:r>=5?pick(['halo','crown','winghelm','horns','tiara']):pick(['none','none','helm','horns','tiara','hood','winghelm']),wings:r>=4&&R()<.6}});
  }
  return L;
})();

function artDesc(h){const a=h.art;switch(a.t){
  case'aoe':return`Trifft alle Gegner (${Math.round(130*a.p)} % Kraft)`;
  case'single':return`Gewaltiger Treffer auf das Ziel (${Math.round(260*a.p)} % Kraft)`;
  case'multi':return`${3+Math.floor(h.r/2)} Treffer auf zufällige Gegner (je ${Math.round(70*a.p)} %)`;
  case'heal':return`Heilt das Team um ${20+5*h.r} %`+(h.r>=4?' und belebt K.O.-Helden wieder':'');
  case'guard':return'Halbiert erlittenen Schaden für 2 Runden, dazu ein Treffer';
  case'buff':return`Angriff des Teams +${25+5*h.r} % für 2 Runden, dazu ein Treffer`}}

const FOES={slime:{n:'schleim',hp:260,atk:60,def:20,r:26},falke:{n:'falke',hp:220,atk:74,def:14,r:26},pilz:{n:'pilz',hp:280,atk:56,def:24,r:24},
  wisp:{n:'irrlicht',hp:240,atk:80,def:16,r:24},kaefer:{n:'käfer',hp:320,atk:64,def:34,r:26},golem:{n:'golem',hp:420,atk:60,def:40,r:32},
  ritter:{n:'ritter',hp:380,atk:78,def:36,r:30},drache:{n:'drache',hp:900,atk:96,def:34,r:40},
  titan:{n:'titan',hp:1000,atk:92,def:44,r:42},hydra:{n:'hydra',hp:950,atk:100,def:32,r:42}};
const POOL=['slime','falke','pilz','wisp','kaefer','golem','ritter'];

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
 ['Zerbrochener Himmel','schatten','Morvath','der Himmelsbrecher','titan']];
const PER=20,MAXST=REGIONS.length*PER;
const growth=L=>1+.06*(L-1)+.00012*(L-1)**2;

function stageData(L){
  const R=rng(L*7919+101),pick=a=>a[Math.floor(R()*a.length)],ri=Math.floor((L-1)/PER),RG=REGIONS[ri],el=RG[1];
  const g=growth(L),named=L%PER===0,boss=L%10===0,elite=L%10===5,pool=POOL.slice(0,Math.min(7,3+Math.floor(L/12)));
  const nW=L<4?2:named?4:3,waves=[];
  for(let w=0;w<nW;w++){
    const last=w===nW-1;
    if(boss&&last){const wv=[named?{t:RG[4],el,boss:1,named:1,nm:RG[2]}:{t:['golem','ritter','drache','titan','hydra'][Math.floor(L/10)%5],el,boss:1}];
      if(L>=40)wv.push({t:pick(pool),el:R()<.5?el:pick(ELS)});if(L>=100)wv.unshift({t:pick(pool),el});waves.push(wv);continue}
    const n=1+Math.floor(R()*Math.min(4,2+L/20));
    const wv=Array.from({length:n},()=>({t:pick(pool),el:R()<.65?el:pick(ELS)}));
    if(elite&&last)wv[0].elite=1;
    waves.push(wv);
  }
  return{L,ri,el,g,boss,named,elite,waves,gems:named?15:boss?8:2,xp:30+L*8,name:RG[0]};
}

/* Ausrüstung */
const ITEMS={atk:{n:'Ring der Kraft',k:'ANG',b:6,c:'#ff7a4a'},hp:{n:'Amulett des Lebens',k:'HP',b:7,c:'#4ade80'},def:{n:'Panzerplatte',k:'VER',b:7,c:'#9ab0ff'},
  crit:{n:'Falkenfeder',k:'KRIT',b:3,c:'#ffe066'},gauge:{n:'Aetherkristall',k:'Kunst',b:8,c:'#c58cff'},duo:{n:'Zwillingsstein',k:'ANG+HP',b:4,c:'#ff8fd0'}};
const IPRE=['Schlichter','Solider','Feiner','Prächtiger','Legendärer'];
function makeItem(L,r,uid){const ks=Object.keys(ITEMS).filter(k=>k!=='duo'||r>=3),t=ks[Math.floor(Math.random()*ks.length)],I=ITEMS[t];
  const tier=t==='crit'?1+L/400:1+L/150;return{u:uid,t,r,L,v:Math.round(I.b*(1+.25*(r-1))*tier),n:`${IPRE[r-1]} ${I.n}`}}
function rollItemR(L,bonus){const b=Math.min(25,L/20)+(bonus||0),x=Math.random()*100;return x<1+b*.2?5:x<6+b*.6?4:x<20+b?3:x<50+b?2:1}
const itemDesc=it=>it.t==='duo'?`ANG +${it.v} % und HP +${it.v} %`:it.t==='crit'?`Kritische Trefferchance +${it.v} %`:it.t==='gauge'?`Kunstleiste lädt ${it.v} % schneller`:`${ITEMS[it.t].k} +${it.v} %`;
