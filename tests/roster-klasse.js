/* Roster-Entkopplung und Kategorie-Filter (Vor-Patch 4.56, CLAUDE.md §107). Fügt dem Spiel KEINE Helden hinzu:
   Probe-Helden entstehen nur in einer vm-Kopie (ohne Port) bzw. kurzzeitig im Browser (mit Port) und werden danach entfernt.
   Prüft: Klasse kommt aus dem Feld g im DEF-Eintrag (nicht aus id>>2), ids 0–39 und Umwandlung alter Spielstände unverändert,
   Helden mit cat (z. B. 'turm') stehen nicht im Aethertor, nicht in Rollen-Listen, Element-/Insel-/Prüfungs-Pools, Belohnungen, Laden, Arena, Startheld, Sternenfusion,
   zählen nicht in MODES.NSTD, gelten nicht als Sonder-Helden, gainHero nimmt sie trotzdem auf. Der Wochenheld (evInfo) ist bewusst offen (§107).
   Aufruf: node tests/roster-klasse.js <www> [Port] */
const fs=require('fs'),vm=require('vm'),path=require('path');
const {seeded}=require('./lib/helfer');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const FILES=['data.js','abilities.js','rates.js','sonder.js','modes.js','roster.js'];
/* Lädt die Spiel-Logik in eine vm; patch(src) darf den Quelltext von roster.js für Probe-Helden verändern */
function load(patch){const ctx={console,Math,JSON,Object,Array,Set,Map,Int16Array,Uint8Array,Float64Array,Error};vm.createContext(ctx);
  for(const f of FILES){let s=rd(f);if(f==='roster.js'&&patch)s=patch(s);vm.runInContext(s+'\n',ctx,{filename:f})}
  vm.runInContext('this.X={HEROES,RST,ABIL,MODES,SND,gatePool,gateHero,gatePull,ELS}',ctx);return ctx.X}
const code=s=>s.replace(/\/\*[\s\S]*?\*\//g,'');   /* ohne Kommentare */
/* Prüfsumme der Umwandlungs-Tabelle alter Spielstände (alte id → neue id, 1069 Einträge), Stand vor dem Vor-Patch */
const OLDSUM=3723289766,OLDN=1069;
const oldSum=R=>{let s=0;for(let i=0;i<R.OLDN;i++)s=(s*31+R.oldMap(i)+1)>>>0;return s};

console.log('1) Quelltext: Klasse aus dem Feld g');
const RS=rd('roster.js'),RC=code(RS);
ok(!/\bi\s*>>\s*2\b|\bid\s*>>\s*2\b|\bg\s*\*\s*4\b|slice\(\s*g\s*\*/.test(RC),'roster.js leitet die Klasse nirgends mehr aus der id ab (kein i>>2, id>>2, g*4)');
ok(/const groupOf=h=>\{[^\n]*GK\[h\.grp\]/.test(RS),'groupOf liest das Klassenfeld grp');
ok(/GROUPS\[GK\[d\.g\]\]/.test(RS)&&/throw new Error/.test(RS),'mk nimmt die Klasse aus d.g und bricht bei fehlender Klasse ab');
ok(/if\(d\.cat\)h\.cat=d\.cat/.test(RS),'cat wird nur gesetzt, wenn der DEF-Eintrag eine Kategorie hat');
ok(!/id>>2/.test(code(rd('stufenglanz.js')))&&/l\[W%l\.length\]/.test(rd('portal3.js')),'stufenglanz.js ohne id>>2, Schaufiguren ohne feste 4 je Klasse');
ok(/HEROES\.find\(h=>!h\.cat&&isHealer\(h\)\)/.test(rd('game.js')),'Startheld-Heiler nur aus Standard-Helden');
/* Diese Filter laufen in game.js/meta.js (DOM) und lassen sich in der vm nicht ausführen: der Quelltext muss sie behalten */
ok(/const BYR=\[null,1,2,3,4,5\]\.map\(r=>r&&HEROES\.filter\(h=>!h\.ex&&!h\.cat\)\)/.test(rd('game.js')),'Belohnungen und Laden (BYR) ohne Helden mit cat');
ok(/const pool=HEROES\.filter\(h=>!h\.ex&&!h\.cat\),team=/.test(rd('meta.js')),'Arena-Gegner (oppTeam) ohne Helden mit cat');
ok(/function sfTarget\(x,el\)\{[^\n]*pool=HEROES\.filter\(H=>H\.r===base&&H\.id<360&&!H\.cat\)/.test(rd('meta.js')),'Ziel der Sternenfusion (sfTarget) ohne Helden mit cat');
{const M=rd('meta.js');ok(!/Alle 24 Helden/.test(M)&&/subTile\('gate','💠',SUMMON\.GATE\.n,`\$\{gatePool\(\)\.length\} Helden · 1–\$\{SUMMON_MAX\}★, selten \$\{MAXR\}★`/.test(M),'Tor-Kachel: Anzahl aus dem Pool, Stufen aus SUMMON_MAX/MAXR statt „Alle 24 Helden, Stufe 1–14“');
 ok(!/dexF==='sonder'\?!!h\.cat/.test(M)&&/dexF==='sonder'\?SND\.isSonder\(h\)/.test(M),'Lexikon-Chip „Sonder“ zeigt nur Sonder-Helden, nicht jede Kategorie')}

console.log('2) Heutiger Stand unverändert');
const A=load();
ok(A.HEROES.length===47&&A.HEROES.every((h,i)=>h.id===i),'47 Helden (46 regulär + Turm-Held Jin, §110), id = Position');
ok(A.RST.DEF.every(d=>typeof d.g==='string'&&A.RST.GK[d.g]!=null),'jeder DEF-Eintrag hat eine gültige Klasse g');
ok(A.HEROES.every(h=>h.grp===A.RST.DEF[h.id].g&&A.RST.groupOf(h)===A.RST.GROUPS[A.RST.GK[h.grp]]),'groupOf = Klasse aus dem Feld');
ok(A.HEROES.every(h=>h.id>=40||A.RST.groupOf(h)===A.RST.GROUPS[h.id>>2]),'für die ids 0–39 gleiche Klasse wie die alte Lage (je 4 in Folge)');
ok(A.HEROES.every(h=>h.id===46?h.cat==='turm':!('cat' in h)),'reguläre Helden tragen kein cat-Feld, nur Jin (46) ist Turm-Held');
{const P=A.RST.pool(),GP=A.gatePool();ok(P.length===46&&P.every((h,i)=>h===A.HEROES[i])&&GP.length===46&&GP.every((h,i)=>h===A.HEROES[i]),'Pool = die 46 regulären Helden in derselben Reihenfolge wie vorher (gleiche Zufallsfolge), ohne Jin')}
ok(A.MODES.NSTD===46,'MODES.NSTD = 46');
ok(A.RST.GROUPS.every((g,i)=>A.RST.byGroup(i).slice(0,4).map(h=>h.id).join()===[0,1,2,3].map(k=>i*4+k).join()&&A.RST.byGroup(i).slice(4).every(h=>h.id>=40)),'byGroup: dieselben 4 ids je Klasse wie vorher zuerst, Pack-Helden (ab 40) dahinter');
ok(A.RST.OLDN===OLDN&&oldSum(A.RST)===OLDSUM,'Umwandlung alter Spielstände unverändert (Prüfsumme über '+A.RST.OLDN+' ids)');
ok(A.RST.groupOf(null)===null&&A.RST.groupOf({id:999})===null&&A.RST.groupOf({grp:'toString'})===null&&A.RST.groupOf({id:5}).k==='krieger','groupOf: Unbekanntes = null, Objekt nur mit id findet den Helden');
ok(A.RST.isStd(A.HEROES[0])&&!A.RST.isStd({cat:'turm'})&&!A.RST.isStd(null),'isStd');
{let thrown='';try{load(s=>s.replace("{n:'Isgrim',g:'tank',","{n:'Isgrim',g:'xyz',"))}catch(e){thrown=String(e.message||e)}
 ok(/ohne gültige Klasse/.test(thrown),'falsche Klasse im DEF-Eintrag fällt beim Laden auf: '+thrown.slice(0,60))}

console.log('3) Probe-Helden (nur in der vm): Turm-Held, 5. Tank, Turm-Abyss');
const EXTRA="DEF.push(Object.assign({},DEF[0],{n:'Probe-Turm',g:'tank',el:'zeit',cat:'turm'}),Object.assign({},DEF[1],{n:'Probe-Tank',g:'tank',el:'flut'}),Object.assign({},DEF[36],{n:'Probe-Abyss',g:'abyss',el:'licht',cat:'turm'}));\n  const N=DEF.length;";
const B=load(s=>{if(s.split('  const N=DEF.length;').length!==2)throw new Error('Anker fehlt');return s.replace('  const N=DEF.length;','  '+EXTRA)});
const H=B.HEROES,T=H[47],P5=H[48],TA=H[49],G=B.RST.GROUPS;
ok(H.length===50&&T&&P5&&TA&&T.id===47&&TA.id===49,'Probe-Helden mit ids 47–49 angelegt (hinter Jin)');
ok(B.RST.groupOf(T)===G[0]&&B.RST.groupOf(P5)===G[0]&&B.RST.groupOf(TA)===G[9],'id ≥ 47 bekommt die Klasse aus g (kein GROUPS[11])');
ok(B.RST.groupOf({id:47})===G[0]&&B.RST.groupOf(Object.assign({},TA,{i:2}))===G[9],'Form/Einheit ohne grp oder als Kopie: richtige Klasse');
ok(T.cat==='turm'&&TA.cat==='turm'&&!('cat' in P5),'cat nur bei den Turm-Helden');
const P=B.RST.pool(),GP=B.gatePool();
ok(P!==H&&P.length===47&&!P.includes(T)&&!P.includes(TA)&&P.includes(P5)&&GP.length===47&&GP.every(h=>!h.cat),'Aethertor-Pool ohne Turm-Helden, mit 5. Tank');
ok(B.RST.byGroup(0).map(h=>h.id).join()==='0,1,2,3,44,48'&&B.RST.byGroup(0,true).map(h=>h.id).join()==='0,1,2,3,44,47,48','byGroup: Klasse aus g, Turm-Helden nur mit all');
ok(B.RST.byGroup(9).every(h=>!h.cat)&&B.RST.byGroup(9).length===4&&B.RST.byGroup(10).length===0,'byGroup: Abyss ohne Turm-Held, unbekannte Klasse leer');
ok(!B.RST.ofEl('zeit').includes(T)&&B.RST.ofEl('zeit',true).includes(T)&&B.RST.ofEl('licht').every(h=>!h.cat),'ofEl ohne Turm-Helden (mit all: alle)');
{let any=false;for(const el of B.ELS)for(let k=0;k<12;k++){const h=B.RST.heroForEl(el,k);if(!h||h.cat)any=true}ok(!any,'heroForEl liefert nie einen Turm-Helden')}
ok(B.ELS.every(el=>!H[B.MODES.islHero(el)].cat),'Insel-Helden (islHero) ohne Turm-Helden');
ok(B.ELS.every(el=>B.MODES.trialPool(el).every(h=>!h.cat)),'Prüfungs-Pool (trialPool) ohne Turm-Helden');
ok(B.MODES.NSTD===47,'MODES.NSTD zählt nur Standard-Helden (47)');
ok(!B.SND.isSonder(T)&&!B.SND.list().includes(T)&&!B.SND.matches(T,'sonder'),'Turm-Held gilt nicht als Sonder-Held');
ok(B.RST.OLDN===OLDN&&oldSum(B.RST)===OLDSUM,'Umwandlung alter Spielstände bleibt gleich, auch mit 5. Tank');
{const rnd=seeded(4242);let catN=0,p5=0,tot=0;for(let i=0;i<4000;i++)for(const x of B.gatePull({gems:45,pity:0,free:''},10,false,'2026-01-01',rnd)){tot++;if(x.h.cat)catN++;if(x.h===P5)p5++}
 ok(tot===40000&&catN===0&&p5>0,'40 000 Züge am Tor: kein Turm-Held, der 5. Tank kommt vor ('+p5+'×)')}
ok(B.ABIL.patOf(T)&&B.ABIL.patOf(TA),'Fähigkeiten auch für Turm-Helden angemeldet');

(async()=>{
if(PORT){console.log('4) Im Browser (360×640): Probe-Turm-Held kurzzeitig in HEROES');
  const {chromium}=require('playwright');
  const b=await chromium.launch(),pg=await(await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:1})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(900);
  await pg.evaluate(()=>{try{endStory()}catch(e){}});await pg.waitForTimeout(1500);await pg.evaluate(()=>{try{closeModal()}catch(e){}});
  const R=await pg.evaluate(()=>{const S=window.__ae&&__ae.save||save,out={};
    out.gate0=gatePool().length===46&&gatePool().every((h,i)=>h===HEROES[i]&&!h.cat)&&HEROES.length===47;
    const t=Object.assign({},HEROES[0],{id:HEROES.length,name:'Probe-Turm',cat:'turm'});HEROES.push(t);
    try{out.pool=gatePool().length===46&&!gatePool().includes(t);out.grp=RST.groupOf(t)===RST.GROUPS[0];
      let c=0;for(let i=0;i<3000;i++)if(gateHero().cat)c++;out.pull=c===0;
      out.start=starters().every(id=>!HEROES[id].cat);out.nstd=MODES.NSTD===46;
      const before=Object.keys(S.owned).length;gainHero(t,5);out.gain=!!S.owned[t.id]&&S.dex[t.id]===1&&Object.keys(S.owned).length===before+1;
      try{tileHTML(t);out.tile=true}catch(e){out.tile=String(e)}
      out.dexSonder=(()=>{const p=dexF;dexF='sonder';try{openDex();return!/Probe-Turm/.test(document.getElementById('sheet').innerHTML)}finally{dexF=p;closeModal()}})();
      show('vSummon');out.groster=document.querySelectorAll('#bInfo .groster [data-h]').length;
      out.gateTxt=(()=>{openSub('summon');const g=document.querySelector('[data-a="gate"]'),sh=document.querySelector('[data-a="shop"]'),sm=g.querySelector('small'),r=g.getBoundingClientRect(),q=sh.getBoundingClientRect(),
        lh=parseFloat(getComputedStyle(sm).lineHeight)||15;
        return{t:sm.textContent,h:r.height,hs:q.height,lines:Math.round(sm.getBoundingClientRect().height/lh),fit:sm.scrollWidth<=g.clientWidth&&r.right<=innerWidth&&r.left>=0}})();
      closeModal();
    }finally{HEROES.pop();delete S.owned[t.id];delete S.dex[t.id]}
    out.after=HEROES.length===47&&gatePool().length===46;return out});
  ok(R.gate0,'Browser: Tor-Pool = 46 Standard-Helden');
  ok(R.pool&&R.grp&&R.pull,'Browser: Turm-Held hat seine Klasse, ist nicht im Tor (3000 Züge)');
  ok(R.start&&R.nstd,'Browser: Starthelden und NSTD ohne Turm-Held');
  ok(R.gain&&R.tile===true,'Browser: gainHero nimmt den Turm-Helden auf, Kachel baut ('+R.tile+')');
  ok(R.dexSonder,'Browser: Lexikon „Sonder“ listet den Turm-Helden nicht');
  ok(R.groster===46,'Browser: Tor-Übersicht zeigt 46 Helden ohne Turm-Held ('+R.groster+')');
  ok(R.gateTxt.t==='46 Helden · 1–14★, selten 20★','Browser: Tor-Kachel „'+R.gateTxt.t+'“');
  ok(R.gateTxt.fit&&R.gateTxt.lines<=2&&Math.abs(R.gateTxt.h-R.gateTxt.hs)<1,'Browser: Tor-Kachel passt (höchstens 2 Zeilen, gleich hoch wie der Laden: '+Math.round(R.gateTxt.h)+'/'+Math.round(R.gateTxt.hs)+' px, '+R.gateTxt.lines+' Zeilen)');
  ok(R.after,'Browser: Probe-Held wieder entfernt');
  ok(!errs.length,'Browser: keine Seitenfehler '+errs.slice(0,2).join(' | '));
  await b.close()}
console.log(bad?`\n${bad} von ${n} Prüfungen FEHLGESCHLAGEN`:`${n} Prüfungen, 0 Fehler${PORT?'':' (ohne Browser)'}`);process.exit(bad?1:0)})();
