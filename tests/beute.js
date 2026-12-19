/* tests/beute.js · Zentrale Beute- und Zugewinn-Tabellen (loot.js, Patch 4.46, CLAUDE.md §97).
   Aufruf: node tests/beute.js <www> [Port]
   ohne Port: Tabellen, Prüfung, alte Formeln exakt, Standard ändert nichts, Zugewinn über drei Ebenen, Zusatz-Drops (Chance, Pool,
              Wiederholbarkeit, Chi-Quadrat), Andocken einer Ebene (künftiger Schwierigkeitsgrad), Feinabstimmung mit use/reset, Quelltext.
   mit Port (Server auf <www>, 360×640): echter Story-Sieg mit Standardwerten (keine Zusatz-Beute), echter Sieg mit Zugewinn und
              Zusatz-Drops aller Arten (Gutschrift im Spielstand, Fenster passt), Weltboss-Rückzug, Jagd, ungültige Werte, keine Seitenfehler. */
const fs=require('fs'),path=require('path');
const {seeded,chi,chiCrit,loadGame}=require('./lib/helfer');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const noCom=s=>s.replace(/\/\*[\s\S]*?\*\//g,'');
const {LOOT:L}=loadGame(dir,['loot.js'],['LOOT']);
const M=L.M;

console.log('1) Tabellen');
ok(M===1000000,'Chancen in ganzen Teilen von 1.000.000');
ok(L.check().length===0,'Standardtabellen fehlerfrei: '+L.check().join(', '));
ok(Object.isFrozen(L)&&Object.isFrozen(L.DEF)&&Object.isFrozen(L.DEF.SRC.story)&&Object.isFrozen(L.DEF.SRC.story.drops)&&Object.isFrozen(L.DEF.ITEM_R.steps[0]),'Tabellen sind eingefroren (tief)');
ok(L.RES.join()==='gold,xp,gems,star,ess,book,akern','Zugewinn-Arten: Gold, EP, Juwelen, Sternenstaub, Essenzen, Bücher, Aufstiegskerne');
ok(L.KINDS.join()==='item,tal,mat,trophy,kris,gems,gold,star,ess,book,akern','Zusatz-Drop-Arten');
ok(L.RES.every(r=>L.DEF.GAIN[r]===100),'Standard: globaler Zugewinn überall 100 %');
ok(L.SOURCES.every(s=>{const S=L.DEF.SRC[s];return S&&L.RES.every(r=>S.gain[r]===100)&&S.dp===100&&S.rb===0&&S.drops.length===0}),'Standard: jede Quelle 100 %, keine Zusatz-Drops, kein Seltenheits-Bonus');
/* jede Kampfart im Spiel hat eine Quelle */
const kinds=new Set();for(const f of['meta.js','world3.js','game.js'])for(const m of rd(f).matchAll(/kind:'([a-z]+)'/g))kinds.add(m[1]);
for(const k of kinds)ok(L.srcOf(k)!=='other'||k==='other','Kampfart '+k+' hat eine eigene Quelle');
ok(L.srcOf('main')==='story'&&L.srcOf('quatsch')==='other'&&L.srcOf('fest')==='fest','Zuordnung: main → story, unbekannt → other');
/* Die früher fest verdrahteten Zahlen stehen unverändert in der Tabelle */
const S=L.DEF.STORY,B=L.DEF.BATTLE;
ok(S.gem===150000&&S.gemN===1&&S.item.p===450000&&S.item.named===2&&S.item.boss===1&&S.itemB.named===25&&S.itemB.boss===12&&S.itemB.norm===0&&S.ess===300000&&S.essN.boss===3&&S.essN.norm===1,'Story-Beute = bisherige Werte (15 % Juwel, 45 % Teil, Bonus 25/12/0, 30 % Essenz, 3/1)');
ok(B.main.trophyBoss===500000&&B.main.talBoss===60000&&B.main.talBossB===0&&B.main.talNamedMin===3&&B.main.talNamedB===10&&B.main.kris===80000&&B.other.trophy===180000&&B.other.kris===120000&&B.sp.named===3&&B.sp.boss===2&&B.sp.norm===1&&B.sp.from===7,'Kampfbeute = bisherige Werte (50/6/8 % Story, 18/12 % sonst, Seelenpunkte 3/2/1 ab 7★)');

console.log('2) Seltenheit exakt wie bisher');
const oldI=(L0,b,r)=>{const X=Math.min(25,L0/20)+(b||0),x=r()*100;return x<1+X*.2?5:x<6+X*.6?4:x<20+X?3:x<50+X?2:1};
const oldT=(b,r)=>{const x=r()*100;return x<5+b/2?5:x<20+b?4:x<55+b?3:2};
let diffI=0,diffT=0;
for(const Lv of[1,7,50,300,499,500,600,1200])for(const b of[0,3,4,8,12,20,25,40]){const a=seeded(Lv*31+b),c=seeded(Lv*31+b);for(let i=0;i<4000;i++)if(L.itemR(Lv,b,a)!==oldI(Lv,b,c))diffI++}
for(const b of[0,8,10,12,20,24,35,60]){const a=seeded(b+5),c=seeded(b+5);for(let i=0;i<20000;i++)if(L.talR(b,a)!==oldT(b,c))diffT++}
ok(diffI===0,'Ausrüstung: 256.000 Züge mit festem Seed identisch zur alten Formel ('+diffI+' Abweichungen)');
ok(diffT===0,'Talisman: 160.000 Züge identisch zur alten Formel ('+diffT+' Abweichungen)');
/* Randwerte genau auf der Schwelle */
ok(L.itemR(600,0,()=>0)===5&&L.itemR(600,0,()=>.999999)===1&&L.talR(0,()=>.0499)===5&&L.talR(0,()=>.05)===4&&L.talR(0,()=>.55)===2,'Schwellen an den Rändern');

console.log('3) Standard ändert nichts');
const R0=()=>({gold:1234.5,xp:777,gems:3,star:11,book:2,akern:1,ess:{glut:4,flut:2.5},items:[],lines:[]});
{const r=R0();L.gainR(r,'story',null);ok(JSON.stringify(r)===JSON.stringify(R0()),'gainR mit Standard: jeder Wert exakt gleich (auch Kommazahlen)')}
let any=0;for(const s of L.SOURCES){const rnd=seeded(9);for(let i=0;i<200;i++)any+=L.roll(s,null,rnd).length}
ok(any===0,'Standard: keine Quelle wirft Zusatz-Drops');
ok(L.roll('story',null,()=>{throw new Error('kein Zufall nötig')}).length===0,'ohne Einträge wird kein Zufallswert verbraucht (bisherige Zufallsfolge bleibt)');

console.log('4) Zugewinn über drei Ebenen');
ok(L.use({GAIN:{gold:150,ess:120},SRC:{wb:{gain:{gold:200,star:300}}}}).length===0,'use: gültige Feinabstimmung wird angenommen');
{const r={gold:1000,star:10,xp:50,ess:{glut:5}};L.gainR(r,'wb',null);ok(r.gold===3000&&r.star===30&&r.xp===50&&r.ess.glut===6,'global × Quelle: Gold 150 % × 200 % = ×3, Sternenstaub ×3, Essenz ×1,2 ('+JSON.stringify(r)+')')}
{const r={gold:1000};L.gainR(r,'story',null);ok(r.gold===1500,'andere Quelle nur global (×1,5)')}
const MOD={gain:{gold:110,xp:125},dp:200,rb:4,drops:[{k:'gems',p:500000,n:5}]};
{const r={gold:1000,xp:100};L.gainR(r,'wb',[MOD]);ok(r.gold===3300&&r.xp===125,'Ebene (künftiger Schwierigkeitsgrad) multipliziert dazu: Gold ×3,3, EP ×1,25')}
{const r={gold:333};L.gainR(r,'wb',[MOD,{gain:{gold:50}}]);ok(r.gold===Math.round(333*1.5*2*1.1*.5),'mehrere Ebenen, genau einmal gerundet ('+r.gold+')')}
ok(Math.abs(L.pct('gold','wb',[MOD])-330)<1e-9&&L.pct('book','wb',null)===100,'pct liefert den Gesamtfaktor');
L.reset();
{const r={gold:1000};L.gainR(r,'wb',null);ok(r.gold===1000,'reset: zurück auf Standard')}

console.log('5) Zusatz-Drops');
const DR={SRC:{story:{drops:[{k:'item',p:250000,r:{5:600000,6:300000,7:100000}},{k:'tal',p:100000,r:{4:800000,5:200000}},{k:'gems',p:50000,n:7},{k:'mat',p:1000000,n:2,r:{20:1}}]}}};
ok(L.use(DR).length===0,'Drop-Tabelle angenommen');
{const a=L.roll('story',null,seeded(42)),b=L.roll('story',null,seeded(42));ok(JSON.stringify(a)===JSON.stringify(b),'gleicher Seed = gleiche Beute')}
{const cnt={item:0,tal:0,gems:0,mat:0},rr={5:0,6:0,7:0},rnd=seeded(4711),N=200000;let gemN=0,matOk=true;
  for(let i=0;i<N;i++)for(const d of L.roll('story',null,rnd)){cnt[d.k]++;if(d.k==='item')rr[d.r]++;if(d.k==='gems')gemN+=d.n;if(d.k==='mat'&&(d.r!==20||d.n!==2))matOk=false}
  const near=(x,p)=>Math.abs(x/N-p)<4*Math.sqrt(p*(1-p)/N);
  ok(near(cnt.item,.25)&&near(cnt.tal,.1)&&near(cnt.gems,.05),'Chancen treffen: Teil 25 %, Talisman 10 %, Juwelen 5 % ('+[cnt.item,cnt.tal,cnt.gems].join('/')+' von '+N+')');
  ok(cnt.mat===N&&matOk,'Chance 1.000.000 fällt immer, Menge und Stufe aus der Tabelle');
  ok(gemN===cnt.gems*7,'Menge n wird übernommen');
  const tot=rr[5]+rr[6]+rr[7],X=chi([rr[5],rr[6],rr[7]],[tot*.6,tot*.3,tot*.1]);ok(X<chiCrit(3),'Pool-Gewichte 60/30/10 per Chi-Quadrat ('+X.toFixed(2)+')')}
ok(L.use({SRC:{story:{dp:200,drops:[{k:'item',p:300000,r:{5:1}}]}}}).length===0&&L.odds('main',null)[0].pct===60,'dp der Quelle verdoppelt die Chance (30 % → 60 %)');
ok(L.odds('main',[{dp:50}])[0].pct===30&&L.odds('main',[{dp:500}])[0].pct===100,'Ebene skaliert weiter, höchstens 100 %');
ok(L.odds('main',[MOD]).length===2&&L.odds('main',[MOD])[1].k==='gems','Ebene bringt eigene Zusatz-Drops mit');
ok(L.rbOf('story',[MOD])===4&&L.rbOf('story',[{rb:4},{rb:6}])===10,'Seltenheits-Bonus addiert sich über Ebenen');
{L.use({SRC:{story:{rb:20}}});ok(L.rbOf('main',null)===20,'Seltenheits-Bonus der Quelle');let hi=0,lo=0;const a=seeded(1),c=seeded(1);for(let i=0;i<20000;i++){if(L.itemR(100,L.rbOf('main',null),a)>=4)hi++;if(L.itemR(100,0,c)>=4)lo++}ok(hi>lo*1.8,'mehr Bonus = seltenere Teile ('+lo+' → '+hi+')')}
L.reset();

console.log('6) Ungültiges wird abgewiesen');
const bads=[[{GAIN:{gold:1.5}},'Kommazahl im Zugewinn'],[{GAIN:{mana:120}},'unbekannte Belohnung'],[{SRC:{mond:{dp:100}}},'unbekannte Quelle'],
  [{SRC:{story:{drops:[{k:'schwert',p:1}]}}},'unbekannte Art'],[{SRC:{story:{drops:[{k:'gems',p:.2}]}}},'Chance als Kommazahl'],[{SRC:{story:{drops:[{k:'gems',p:2000000}]}}},'Chance über 1.000.000'],
  [{SRC:{story:{drops:[{k:'item',p:1000}]}}},'Pool fehlt'],[{SRC:{story:{drops:[{k:'item',p:1000,r:{15:1}}]}}},'Ausrüstung Stufe 15'],[{SRC:{story:{drops:[{k:'tal',p:1000,r:{6:1}}]}}},'Talisman Stufe 6'],
  [{SRC:{story:{drops:[{k:'item',p:1000,r:{5:0}}]}}},'leerer Pool'],[{SRC:{story:{drops:[{k:'item',p:1000,r:{5:-3,6:9}}]}}},'negatives Gewicht'],[{SRC:{story:{dp:-1}}},'negatives dp'],
  [{ITEM_R:{steps:[[4,6,.6],[5,1,.2]]}},'Seltenheitsstufen falsch sortiert'],[{STORY:{gem:.15}},'Story-Chance als Kommazahl'],[{ITEM_L:{min:5,max:2}},'Fundstufe']];
L.use({GAIN:{gold:120}});
for(const [p,m] of bads){const e=L.use(p);ok(e.length>0,'abgewiesen: '+m)}
{const r={gold:100};L.gainR(r,'story',null);ok(r.gold===120,'nach Abweisungen gilt die letzte gültige Einstellung')}
L.reset();

console.log('7) Quelltext');
const G=rd('game.js'),Me=rd('meta.js'),W3=rd('world3.js'),D=rd('data.js'),LO=rd('loot.js'),IX=rd('index.html');
ok(!/Math\.random|document|localStorage|\bsave\b|new Map|new Set/.test(noCom(LO)),'loot.js: kein Zufall, kein DOM, kein Spielstand, kein Zwischenspeicher');
ok(/function rollItemR\(L,bonus\)\{return LOOT\.itemR\(L,bonus,Math\.random\)\}/.test(D)&&!/x<1\+b\*\.2/.test(D),'rollItemR rechnet über die Tabelle');
ok(/const talR=b=>LOOT\.talR\(b,Math\.random\)/.test(Me)&&!/x<5\+b\/2/.test(Me),'talR rechnet über die Tabelle');
const bl=Me.slice(Me.indexOf('function battleLoot'),Me.indexOf('\n',Me.indexOf('if(n){Rw.sp=sp')));
ok(/LOOT\.cfg\(\)\.BATTLE/.test(bl)&&!/Math\.random\(\)</.test(bl)&&!/[^\w.]\.(5|06|08|18|12)\b/.test(bl),'battleLoot: keine festen Chancen mehr');
const vm_=G.slice(G.indexOf("if(sd.kind==='main'){const first"),G.indexOf('Rw.again=()=>startStage(L)}'));
ok(/LOOT\.cfg\(\)\.STORY/.test(vm_)&&!/Math\.random\(\)</.test(vm_)&&!/\?25:sd\.boss\?12:0/.test(vm_),'Story-Sieg: keine festen Chancen mehr');
ok(/else if\(sd\.win\)sd\.win\(Rw\);\n\s*if\(typeof lootFinish==='function'\)lootFinish\(Rw,sd\.src\|\|sd\.kind,sd\.lootMods,sd\.L,sd\.el\);[^\n]*\n\s*TSO\.boost\(/.test(G),'victory: Zugewinn und Zusatz-Drops nach dem Modus-Sieg und vor den Sonder-Buffs');
ok(/lootFinish\(Rw,'wb',sd\.lootMods,L,w\.el\);grant\(Rw\)/.test(Me)&&/lootFinish\(Rw,'hunt',sd\.lootMods,sd\.L,I\.el\);grant\(Rw\)/.test(Me)&&/lootFinish\(Rw,'giant',sd\.lootMods,sd\.L,g\.el\);grant\(Rw\)/.test(Me),'Weltboss-Rückzug, Bestienjagd und Großjagd laufen über dieselbe Stelle');
ok(/sd\.src='fest'/.test(W3),'Wochenfest hat eine eigene Quelle');
ok((Me.match(/LOOT\.gainR\(/g)||[]).length===1&&(Me.match(/LOOT\.roll\(/g)||[]).length===1&&!/LOOT\.(gainR|roll)\(/.test(G),'genau eine Stelle wendet Zugewinn und Drops an (lootFinish)');
for(const k of L.KINDS)ok(new RegExp("case'"+k+"'").test(Me),'lootMake wandelt die Art '+k+' um');
/* nichts davon im Bild */
const drawPart=G.slice(G.indexOf('function drawBattle'),G.indexOf('function drawBattle')+40000);
ok(!/lootFinish|LOOT\./.test(drawPart)&&!/lootFinish|LOOT\./.test(G.slice(G.indexOf('function stepBattle'),G.indexOf('function stepBattle')+6000)),'keine Beute-Rechnung im Zeichner oder im Bildschritt');
const ord=['rates.js','loot.js','soulpath.js','game.js','meta.js'].map(f=>IX.indexOf('src="'+f+'"'));
ok(ord.every(x=>x>0)&&ord.every((x,i)=>!i||x>ord[i-1]),'Ladereihenfolge: rates.js, loot.js, …, game.js, meta.js');
ok(!/LOOT/.test(rd('guard.js'))&&!/new Map|new Set|const [A-Z]+=new/.test(noCom(LO)),'kein neuer Zwischenspeicher (nichts in guard.js anzumelden)');
ok(/## 97\. Beute und Belohnungs-Zugewinn/.test(fs.readFileSync(path.join(dir,'..','CLAUDE.md'),'utf8')),'CLAUDE.md beschreibt die Tabellen (§97)');

ok(JSON.stringify(L.RANGE.item)==='[1,14]','Zusatz-Ausrüstung bleibt bei 1–14: Äther-Ausrüstung 15–20 kommt nur aus dem Turm (§120)');
if(!PORT){console.log(`\nBeute: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}

(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const TUT={tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1};
  const c=await b.newContext({viewport:{width:360,height:640}});const pg=await c.newPage();pg.errs=[];pg.on('pageerror',x=>pg.errs.push(x.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(300);
  await pg.evaluate(t=>{const S=__ae.save;S.tut=Object.assign(S.tut||{},t);S.seen=S.seen||{};for(let i=0;i<30;i++){S.seen['r'+i+'.in']=1;S.seen['r'+i+'.boss']=1}S.opt.an=0;closeModal()},TUT);
  console.log('8) Echte Siege im Spiel (360×640)');
  const snap=()=>pg.evaluate(()=>{const S=__ae.save;return{gold:S.gold,gems:S.gems,star:S.star,books:S.books,akern:S.akern||0,items:S.items.length,hi:S.items.filter(i=>i.r===9).length,tals:S.tals.length,t5:S.tals.filter(t=>t.r===5).length,tm20:(S.bag&&S.bag.tm20)||0,kris:(S.bag&&S.bag.kris)||0,glut:S.ess.glut,troph:['tHP','tATK','tDEF'].reduce((a,k)=>a+((S.bag&&S.bag[k])||0),0)}});
  /* Kampf starten, Gegner fallen lassen, echten Sieg auslösen */
  const winStage=async L=>{await pg.evaluate(L=>{closeModal();__ae.startStage(L)},L);await pg.waitForTimeout(1200);
    return pg.evaluate(async()=>{(foes||[]).forEach(f=>{f.hp=0;f.dead=true});const base=sd.goldGain+Math.round(15+sd.L*2.5),xp=sd.xp;await victory();await new Promise(r=>setTimeout(r,400));
      const m=document.getElementById('sheet'),t=m?m.innerText:'',acts=[...document.querySelectorAll('#sheet .acts .btn')].map(x=>x.getBoundingClientRect());
      return{base,xp,t,acts:acts.map(r=>({t:r.top,b:r.bottom,l:r.left,r:r.right})),vh:innerHeight,vw:innerWidth,sc:m?{sh:m.scrollHeight,ch:m.clientHeight,ov:getComputedStyle(m).overflowY}:null}})};
  const fits=r=>r.acts.length>0&&r.acts.every(a=>a.l>=0&&a.r<=r.vw+1)&&(r.acts.every(a=>a.b<=r.vh+1)||(r.sc&&r.sc.ov==='auto'));
  /* Standard: keine Zusatz-Beute, Gold genau wie bisher */
  let s0=await snap(),r=await winStage(3),s1=await snap();
  ok(!/Zusatz-Beute/.test(r.t),'Standard: kein Hinweis „Zusatz-Beute“');
  ok(s1.gold-s0.gold===r.base,'Standard: Gold genau wie bisher ('+(s1.gold-s0.gold)+' = '+r.base+')');
  ok(new RegExp('\\+'+r.xp.toLocaleString('de-DE').replace('.','\\.')+' EP').test(r.t),'Standard: EP genau wie bisher (+'+r.xp+')');
  ok(fits(r),'Siegfenster passt auf 360×640');
  /* Zugewinn und Zusatz-Drops aller Arten auf der Story-Quelle */
  const P={GAIN:{gold:200,xp:150},SRC:{story:{drops:[{k:'item',p:1000000,r:{9:1}},{k:'tal',p:1000000,r:{5:1}},{k:'mat',p:1000000,n:2,r:{20:1}},{k:'gems',p:1000000,n:7},{k:'star',p:1000000,n:40},
    {k:'kris',p:1000000,n:3},{k:'trophy',p:1000000,n:2},{k:'book',p:1000000,n:1},{k:'akern',p:1000000,n:1},{k:'ess',p:1000000,n:3,el:'glut'},{k:'gold',p:0,n:99999}]}}};
  const e=await pg.evaluate(p=>LOOT.use(p),P);ok(e.length===0,'Feinabstimmung im Spiel angenommen '+e.join(','));
  s0=await snap();r=await winStage(4);s1=await snap();
  ok(s1.gold-s0.gold===Math.round(r.base*2),'Gold ×2 ('+(s1.gold-s0.gold)+', erwartet '+Math.round(r.base*2)+'; die Gold-Drop-Zeile mit Chance 0 fällt nie)');
  ok(new RegExp('\\+'+Math.round(r.xp*1.5).toLocaleString('de-DE').replace('.','\\.')+' EP').test(r.t),'EP ×1,5 im Siegfenster');
  ok(s1.hi-s0.hi>=1&&s1.items-s0.items>=1,'Ausrüstung Stufe 9 im Inventar');
  ok(s1.t5-s0.t5>=1,'Talisman ★5 erhalten');
  ok(s1.tm20-s0.tm20===2,'Turm-Material Stufe 20 ×2 in der Tasche');
  ok(s1.gems-s0.gems>=7&&s1.star-s0.star>=40&&s1.books-s0.books===1&&s1.akern-s0.akern===1,'Juwelen, Sternenstaub, Kunstbuch, Aufstiegskern gutgeschrieben');
  ok(s1.kris-s0.kris>=3&&s1.troph-s0.troph>=2&&s1.glut-s0.glut>=3,'Kristalle, Trophäen, Glutessenz gutgeschrieben');
  ok(/Zusatz-Beute:/.test(r.t)&&/Turm-Material|Ewigkeitskristall/.test(r.t),'Siegfenster nennt die Zusatz-Beute');
  ok(fits(r),'Siegfenster mit allen Arten passt auf 360×640 (oder scrollt, Knöpfe erreichbar)');
  /* Ungültiges wird im Spiel abgewiesen, letzte gültige Einstellung bleibt */
  const e2=await pg.evaluate(()=>LOOT.use({SRC:{story:{drops:[{k:'item',p:.5,r:{9:1}}]}}}));ok(e2.length>0,'ungültige Chance im Spiel abgewiesen');
  ok(await pg.evaluate(()=>LOOT.pct('gold','story')===200),'letzte gültige Einstellung bleibt');
  /* Weltboss-Rückzug: eigene Quelle */
  await pg.evaluate(()=>{LOOT.reset();LOOT.use({SRC:{wb:{gain:{star:300}}}});closeModal();__ae.save.cleared=Math.max(__ae.save.cleared,10)});
  s0=await snap();
  const wb=await pg.evaluate(async()=>{__ae.runWB('normal');await new Promise(r=>setTimeout(r,1200));const S=sd.wbS,d=MODES.wbDiff('normal'),exp=Math.round(MODES.wbReward(0,S.mhp,d).star*3);dmgDone=0;sd.endModal('flee');await new Promise(r=>setTimeout(r,300));return{exp,t:document.getElementById('sheet').innerText}});
  s1=await snap();ok(s1.star-s0.star===wb.exp,'Weltboss-Rückzug: Sternenstaub ×3 aus der Quelle wb ('+(s1.star-s0.star)+'/'+wb.exp+')');
  /* Bestienjagd: Zusatz-Drop der Quelle hunt */
  await pg.evaluate(()=>{LOOT.reset();LOOT.use({SRC:{hunt:{drops:[{k:'gems',p:1000000,n:13}]}}});closeModal()});
  const hu=await pg.evaluate(async()=>{const g0=__ae.save.gems;__ae.save.dun={};runHunt();await new Promise(r=>setTimeout(r,1200));dmgDone=0;sd.endModal('flee');await new Promise(r=>setTimeout(r,300));return{dg:__ae.save.gems-g0,t:document.getElementById('sheet').innerText}});
  ok(hu.dg>=13&&/Zusatz-Beute/.test(hu.t),'Bestienjagd: Zusatz-Drop gutgeschrieben und angezeigt (+'+hu.dg+')');
  /* Sparsam: gleiche Rechnung (nichts wird gezeichnet) */
  await pg.evaluate(()=>{LOOT.reset();__ae.save.opt.q=2});s0=await snap();r=await winStage(5);s1=await snap();
  ok(s1.gold-s0.gold===r.base&&!/Zusatz-Beute/.test(r.t)&&fits(r),'Grafikstufe Sparsam: gleiches Ergebnis, Fenster passt');
  await pg.evaluate(()=>{__ae.save.opt.q=0;closeModal()});
  ok(pg.errs.length===0,'keine Seitenfehler'+(pg.errs.length?': '+pg.errs.slice(0,3).join(' | '):''));
  await b.close();console.log(`\nBeute: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})().catch(e=>{console.log('FEHLER im Browserteil:',e.message);process.exit(1)});
