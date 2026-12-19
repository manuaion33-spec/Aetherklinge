/* tests/dungeon2.js · Tages-Dungeons, Slice 2 (www/dungeon2.js, DG2, CLAUDE.md §129): Funken-Schmelze, Seelen-Refugium, Relikt-Gewölbe.
   Aufruf: node tests/dungeon2.js <www> [Port]
   ohne Port: DG2.check(), Grad-Tabellen = Schatzkammer, Panzer (Kette bricht doppelt), 3-Runden-Takt, Heilung nur ohne DoT/Seuche/Fluch,
              Element-Ring, Konter → Kisten (Deckel), Erträge mit Deckel, Kisten-Relikt im Band (≤14★, ≥3★), Werkbank, Pity-Anbindung
              (belohnung.js), Grad-Drops über DIFF.mods, Reinheit, Einbindung, Leitplanken.
   mit Port (360×640 und 320×568): Seite 2 der Dungeon-Map (drei Karten, Werkbank, Tippflächen, kein Überlauf), echte Kämpfe je Dungeon mit
              Gimmick im Kampf und Sieg (Ertrag, Tageszähler), Tageslimit, Werkbank-Tausch mit Tipp-Sperre, keine Seitenfehler. */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const {seeded,loadGame,ohneFreigabe}=require('./lib/helfer');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0,root=path.resolve(dir,'..');
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'');
const BASE='cdae8a5';   /* letzter Stand vor Slice 2 (Slice 1, §128) */
const G=loadGame(dir,['data.js','abilities.js','rates.js','loot.js','diff.js','modes.js','belohnung.js','dungeon2.js'],['DG2','BLS','DIFF','LOOT','MODES','FOES','ELS']);
const {DG2,BLS,DIFF,LOOT,MODES}=G;

console.log('1) Daten');
ok(DG2.check().length===0,'DG2.check() leer '+DG2.check().join(' | '));
ok(BLS.check().length===0&&DIFF.check().length===0&&LOOT.check().length===0,'BLS, DIFF, LOOT weiter in Ordnung');
ok(Object.isFrozen(DG2)&&Object.isFrozen(DG2.CFG.funke.pool)&&Object.isFrozen(DG2.SWAP[0].cost),'eingefroren (tief)');
ok(DG2.KEYS.join()==='funke,seele,relikt'&&DG2.CFG.lim.funke===3&&DG2.CFG.lim.seele===3&&DG2.CFG.lim.relikt===2,'drei Dungeons, 3/3/2 Versuche je Tag');
{const T=DG2.tab();ok(DG2.KEYS.every(k=>T[k].length===6&&T[k].every((r,i)=>{const o=MODES.GOLD_DIFF[i];return r.t===o.t&&r.f===o.f&&r.a===o.a&&r.need===o.need&&!!r.ae===!!o.ae&&MODES.dLv(T[k],i,600)===MODES.dLv(MODES.GOLD_DIFF,i,600)})),'Grade Leicht … Äther wie die Schatzkammer (Gegnerstufe, Freischaltung, Äther)')}
ok(DG2.KEYS.every(k=>DIFF.MODE_DP[k]===50&&DIFF.mods('extrem',k)&&DIFF.mods('mittel',k)===null),'Zusatz-Drops ab Extrem über DIFF.mods (Anteil 50 %), Leicht bis Schwer ohne');
ok(DG2.KEYS.every(k=>BLS.KEYS.d[k]&&BLS.DPITY[k]),'Dungeon-Pity aus belohnung.js auch für die drei neuen');
{let s='',m=0,p=0;for(let i=0;i<12;i++){const r=BLS.dungeon('relikt',false,m,p);m=r.m;p=r.p;s+=r.force?'G':'.'}ok(s==='....G....G..','Relikt-Gewölbe: Garantie im 5. Lauf ohne Teil, höchstens 2 je Woche ('+s+')')}
ok(BLS.poolOf(DIFF.mods('aether','funke'))&&Math.max(...Object.keys(BLS.poolOf(DIFF.mods('aether','funke'))).map(Number))<=14,'Grad-Teile höchstens 14★');

console.log('2) Funken-Schmelze');
{const S=DG2.start('funke'),f={st:{}},b={boss:1,st:{}};DG2.foe(S,f);DG2.foe(S,b);
  ok(f.pz===6&&f.pzM===6&&b.pz===12&&DG2.armorK(f)===.3,'Panzer 6 (Boss 12), 30 % Schaden');
  ok(DG2.hit(S,f,1,1)===2&&f.pz===5&&DG2.hit(S,f,1,5)===2&&f.pz===3,'Einzeltreffer −1, Treffer ab Kette 5 −2');
  DG2.hit(S,f,1,6);const e=DG2.hit(S,f,1,7);ok(e===1&&f.pz===0&&f.pzB===1&&S.brk===1&&DG2.armorK(f)===1.25,'Panzerbruch: +25 % Schaden, Bruch gezählt');
  ok(DG2.hit(S,f,1,8)===0&&S.ch===8,'gebrochen: kein weiterer Bruch, höchste Kette gemerkt');
  ok(DG2.round(S,f,1)===null&&DG2.round(S,f,2)===null,'Runde 1 und 2: nichts');const r=DG2.round(S,f,3);ok(r&&r.a==='forge'&&f.pz===6&&!f.pzB,'Runde 3: Panzer neu geschmiedet');
  ok(DG2.round(S,b,3)===null,'ungebrochener Panzer wird nicht neu geschmiedet');
  ok(DG2.round(S,{dead:true,pz:0,pzM:6},6)===null,'gefallene Gegner: nichts');
  const Y0=DG2.yields({k:'funke',brk:0,ch:0},1),Y1=DG2.yields({k:'funke',brk:12,ch:30},1),Y5=DG2.yields({k:'funke',brk:99,ch:999},5);
  ok(Y0.bag.fspl===3&&!Y0.bag.kkern&&Y1.bag.fspl===15&&Y1.bag.kkern===3&&Y5.bag.fspl===30&&Y5.bag.kkern===4,'Erträge: Splitter nach Brüchen (Deckel 30), Kerne nach Kette (Deckel 3, ab Extrem +1)')}
{const S=DG2.start('funke'),f={st:{}};DG2.foe(S,f);let hits=0,s1=0;while(f.pz>0&&hits<99){hits++;DG2.hit(S,f,1,1)}const g={st:{}};DG2.foe(S,g);while(g.pz>0&&s1<99){s1++;DG2.hit(S,g,1,10)}
  ok(hits===6&&s1===3,'Kette halbiert die nötigen Treffer ('+hits+' → '+s1+')')}

console.log('3) Seelen-Refugium');
{const S=DG2.start('seele'),f={hp:50,mhp:100,st:{}},b={boss:1,hp:50,mhp:100,st:{}};
  ok(DG2.round(S,f,2)===null,'außerhalb des Takts keine Heilung');const r=DG2.round(S,f,3);ok(r&&r.a==='heal'&&r.v===.12&&DG2.round(S,b,3).v===.06,'Runde 3: Heilung 12 % (Boss 6 %)');
  for(const k of['brand','gift','seuche','blut','fluch']){const x={hp:50,mhp:100,st:{[k]:1}};const o=DG2.round(S,x,6);if(!(o&&o.a==='block'))ok(false,'kein Block bei '+k)}
  ok(S.blk===5,'Brand, Gift, Seuche, Blutung, Fluch verhindern die Heilung (gezählt)');
  ok(DG2.round(S,{hp:50,mhp:100,st:{brk:3,sog:2}},3).a==='heal','andere Schwächungen verhindern nichts');ok(DG2.round(S,{hp:100,mhp:100,st:{}},3)===null,'volles Leben: keine Heilung');
  let fs1=0;const rnd=seeded(7);for(let i=0;i<100000;i++)if(DG2.fessel(S,rnd))fs1++;ok(Math.abs(fs1/1e5-.3)<.01,'Seelenfessel 30 % je Treffer ('+(fs1/1e3).toFixed(1)+' %)');
  ok(!DG2.fessel(DG2.start('funke'),()=>0),'Fessel nur im Refugium');
  DG2.clean(S,0);DG2.clean(S,2);DG2.clean(S,1);ok(S.cl===2,'Reinigung zählt nur mit Schwächung');
  const Y=DG2.yields({k:'seele',blk:4,cl:2},1),Ym=DG2.yields({k:'seele',blk:99,cl:99},4);ok(Y.bag.skris===11&&Y.bag.bess===2&&Ym.bag.skris===30&&Ym.bag.bess===4&&!DG2.yields({k:'seele',blk:0,cl:0},1).bag.bess,'Erträge: Kristalle nach verhinderten Heilungen (Deckel 30), Essenzen nach Reinigungen (Deckel 3, ab Extrem +1)')}

console.log('4) Relikt-Gewölbe');
{const S=DG2.start('relikt'),R=DG2.CFG.relikt.ring,f={el:R[0],st:{}};let seq=f.el;for(let t=1;t<=18;t++){const o=DG2.round(S,f,t);if(o)seq+='>'+o.v}
  ok(seq.split('>').length===7&&seq.split('>').slice(1).join()===R.slice(1).concat(R[0]).join(),'Element wechselt alle 3 Runden reihum ('+seq+')');
  const x={el:'licht',st:{}};DG2.round(S,x,3);ok(R.indexOf(x.el)===0,'fremdes Element springt an den Anfang des Rings');
  let ev='';for(let i=0;i<12;i++)ev+=DG2.hit(S,f,1.5,1);ok(ev==='334334334333'&&S.box===3&&S.ko===12,'je 3 Konter eine Kiste, höchstens 3 ('+ev+')');
  ok(DG2.hit(S,f,1,1)===0&&DG2.hit(S,f,.75,1)===0,'neutrale und Nachteil-Treffer zählen nicht');
  ok(DG2.yields(S,1).boxes===3&&DG2.yields({k:'funke',box:3},1).boxes===0,'Kisten nur im Gewölbe');
  const roles=['tank','mag'],cnt={B1:0,B2:0,B3:0,B4:0};let okR=true;
  for(const B of BLS.BANDS){const rnd=seeded(11);for(let i=0;i<20000;i++){const b=DG2.box(B,3,300,roles,rnd);if(b.relic){cnt[B.k]++;if(b.relic.r<3||b.relic.r>14||b.relic.r<Math.max(3,B.item[0])||b.relic.r>Math.max(3,B.item[1])||roles.indexOf(b.relic.role)<0)okR=false}if(!(b.gold>0&&b.star===4))okR=false}}
  ok(okR,'Kiste: Gold und Sternenstaub, Relikt 3★–14★ im Band, nur Rollen aus dem Team');
  ok(['B1','B2','B3','B4'].every((k,i,a)=>Math.abs(cnt[k]/2e4-DG2.CFG.relikt.relic[k]/1e6)<.015&&(!i||cnt[k]>cnt[a[i-1]])),'Relikt-Chance steigt mit dem Band ('+JSON.stringify(cnt)+')');
  ok(DG2.box(BLS.BANDS[3],5,300,[],()=>0).relic===null,'ohne passende Rolle kein Relikt')}

console.log('5) Werkbank');
ok(DG2.swap('w1',{fspl:39},0).ok===false&&DG2.swap('w1',{fspl:39},0).n===1&&DG2.swap('w1',{fspl:40},0).ok,'Kosten werden geprüft (fehlt 1)');
ok(!DG2.swap('w4',{bess:9},0).ok&&DG2.swap('w4',{bess:9},0).why==='band'&&DG2.swap('w4',{bess:3},2).ok,'Seelenpunkte nur mit Seelenband-Helden');
ok(!DG2.swap('w5',{fspl:20,skris:19},0).ok&&DG2.swap('w5',{fspl:20,skris:20},0).ok&&!DG2.swap('xx',{},0).ok,'Doppel-Rezept und unbekanntes Rezept');
ok(DG2.swap('w1',{fspl:'viel'},0).ok===false&&DG2.swap('w1',{fspl:NaN},0).ok===false,'kaputte Bestände zählen 0');
ok(DG2.SWAP.every(s=>!s.give.bag||Object.keys(s.give.bag).every(b=>!/^tm/.test(b))),'kein Turm-Material in der Werkbank');

console.log('6) Einbindung und Quelltext');
const D=strip(rd('dungeon2.js')),Me=rd('meta.js'),Gm=rd('game.js'),idx=rd('index.html'),V=rd('dungeonview.js');
ok(!/Math\.random|Date\b|document|window|\bsave\b|localStorage|new (Map|Set)/.test(D),'dungeon2.js: rein (kein Zufall, keine Uhr, kein DOM, kein Spielstand, kein Zwischenspeicher)');
ok(idx.indexOf('belohnung.js')<idx.indexOf('dungeon2.js')&&idx.indexOf('dungeon2.js')<idx.indexOf('"game.js"'),'Ladereihenfolge: nach belohnung.js, vor game.js');
ok(/if\(sd\.dg2\)DG2\.foe\(sd\.dg2,f\);/.test(Gm)&&/if\(att\.isHero&&def\.pzM\)d\*=DG2\.armorK\(def\);/.test(Gm)&&/chain\+\+;if\(chain>chainMax\)chainMax=chain;if\(sd\.dg2\)dg2Hit\(f,r\);/.test(Gm),'game.js: Panzer in mkFoe, strike, hitFoe');
ok(/if\(sd\.dg2\)dg2Round\(\);[^\n]*\n\s*if\(sd\.hj\)huntRound\(\);/.test(Gm)&&/dmgHero\(h,r,f\);if\(sd\.dg2\)dg2FoeHit\(h\);/.test(Gm),'game.js: Rundenende und Gegner-Treffer');
ok((Gm.match(/dg2Clean\(/g)||[]).length===3,'drei Reinigungs-Stellen (Kunst, Baustein, Ultra)');
ok(!/function draw[A-Za-z]*\([^)]*\)\{[^\n]*(dg2|DG2)/.test(Gm),'kein Gimmick im Zeichner');
ok(/function runDg2\(k,diff\)/.test(Me)&&/if\(dayCount\(k\)>=DG2\.CFG\.lim\[k\]\)return;/.test(Me)&&/useDay\(k\)/.test(Me)&&/dunPrep\(diffStage\(customStage/.test(Me.slice(Me.indexOf('function runDg2'))),'Start mit Grad, Tagesregel und Tageszähler');
ok(/case'item':for\(let i=0;i<n;i\+\+\)Rw\.items\.push\(GEAR\.make\(d\.t\|\|GEAR\.rollType/.test(Me)&&/lootMake\(R,\{k:'item',t:RELIC\.PRE\+b\.relic\.role/.test(Me),'Relikt über lootMake (GEAR.make bleibt an zwei Stellen)');
ok(/grant\(pay\)/.test(Me)&&!/save\.bag\[[^\]]+\]\s*-=/.test(Me.slice(Me.indexOf('function openDg2Swap'),Me.indexOf('/* Endloser Turm'))),'Werkbank zieht über grant ab');
ok(/data-dgp/.test(idx)&&/K2\.indexOf\(g\)>=0\)runDg2\(g,d\)/.test(V)&&!/save\.\w+\s*(=[^=]|\+=|-=)/.test(V),'Map-Seite 2 startet über runDg2, verändert keinen Spielstand');

console.log('7) Leitplanken gegen '+BASE);
const git=c=>{try{return cp.execSync('git '+c,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']})}catch(e){return null}};
const OWN=((git('log --diff-filter=A --format=%H -- tests/dungeon2.js')||'').trim().split('\n').pop()||'').trim(),END=OWN?' '+OWN:'';
{const d=git('diff --name-only '+BASE+END+' -- android www/guard.js tests/sim-unabhaengig.js www/roster.js www/img www/audio "www/*.css"');
  if(d===null)console.log('   (git nicht verfügbar)');else{ok(!ohneFreigabe(d).trim(),'android, guard.js, sim-unabhaengig, roster.js, Bilder, Klänge, Stylesheets unverändert '+d.trim());
    const add=(git('diff -U0 '+BASE+END+' -- www')||'').split('\n').filter(l=>/^\+[^+]/.test(l)).join('\n');
    ok(!/new (Map|Set|WeakMap)\b/.test(add),'kein neuer Zwischenspeicher');
    ok(!/save(\.\w+)+\s*(=[^=]|\+=|-=|\+\+)/.test(add),'keine Zuweisung an save.* (kein neues Spielstand-Feld)')}}
{const gr=fs.readFileSync(path.join(root,'android','app','build.gradle'),'utf8');ok(/versionCode\s+95\b/.test(gr)&&/versionName\s+"3\.8\.1"/.test(gr),'versionCode 95 / versionName 3.8.1')}

if(!PORT){console.log(n+' Prüfungen, '+bad+' Fehler (ohne Browser)');process.exit(bad?1:0)}

(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  for(const [W,H] of [[360,640],[320,568]]){
    const pg=await (await b.newContext({viewport:{width:W,height:H}})).newPage();const errs=[];
    pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
    await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(1800);
    await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(300);
    const R=await pg.evaluate(async()=>{const o={},w=t=>new Promise(r=>setTimeout(r,t));save.tut=new Proxy({},{get:()=>1});closeModal();
      const ids=HEROES.filter(h=>!h.cat).slice(0,5).map(h=>h.id);for(const id of ids){save.owned[id]={lv:1,xp:0,aw:0,at:id,ev:9-HEROES[id].r,kl:5};save.owned[id].lv=maxLv(HEROES[id])}save.team=ids;save.cleared=300;save.dun={d:today()};
      /* Map-Seite 2 */
      show('vDungeon');await w(500);const pb=document.getElementById('dgPage');o.pgVis=!!pb&&!pb.hidden&&pb.getBoundingClientRect().height>=40;pb.click();await w(150);
      const bot=document.getElementById('dgBot'),nav=document.querySelector('nav');o.cards=[...bot.querySelectorAll('.dgcard')].map(c=>c.querySelector('.dgh b').innerText);
      o.btns=[...bot.querySelectorAll('button.btn')].map(x=>Math.round(x.getBoundingClientRect().height));o.overX=document.getElementById('vDungeon').scrollWidth>innerWidth+1;
      const wb=bot.querySelector('[data-dgw]'),nt=nav?nav.getBoundingClientRect().top:innerHeight;bot.scrollTop=bot.scrollHeight;await w(50);o.wbVis=wb.getBoundingClientRect().bottom<=nt+1;
      const lb=()=>bot.lastElementChild.getBoundingClientRect().bottom,hB=lb();pb.click();await w(100);o.back=bot.querySelectorAll('.dgcard').length===3&&/Tages-Dungeon/.test(bot.innerText);o.notTaller=hB<=lb()+16;o.fit=hB<=(nav?nav.getBoundingClientRect().top:innerHeight)+1;pb.click();await w(100);
      const win=async()=>{wave=sd.waves.length-1;for(const f of foes){f.hp=0;f.dead=true}await victory();await w(100);const t=document.getElementById('sheet').innerText;closeModal();return t};
      /* Funken-Schmelze im echten Kampf */
      const b0={...save.bag};bot.querySelector('[data-dg="funke"]').click();await w(700);const f=foes[0],h=heroes.find(x=>!x.dead);
      o.fz={k:sd.kind,pz:f.pz,svg:SV.view(f).text};const orig=Math.random;Math.random=()=>.5;let a=0,c=0;try{a=strike(h,f,1).d;f.pz=0;f.pzB=1;c=strike(h,f,1).d}finally{Math.random=orig}
      o.fz.ratio=c/a;f.pz=6;f.pzB=0;chain=0;hitFoe(h,f,.01);o.fz.p1=f.pz;chain=6;hitFoe(h,f,.01);o.fz.p2=f.pz;turn=3;f.pz=0;f.pzB=1;dg2Round();o.fz.forge=f.pz;
      sd.dg2.brk=4;sd.dg2.ch=17;o.fz.txt=await win();o.fz.bag={fspl:(save.bag.fspl|0)-(b0.fspl|0),kkern:(save.bag.kkern|0)-(b0.kkern|0)};o.fz.day=dayCount('funke');
      /* Seelen-Refugium */
      show('vDungeon');await w(300);bot.querySelector('[data-dg="seele"]').click();await w(700);const s=foes[0];s.hp=Math.round(s.mhp/2);s.st={gift:2};turn=3;const hp0=s.hp;dg2Round();o.se={blk:sd.dg2.blk,hp:s.hp===hp0};
      s.st={};dg2Round();o.se.heal=s.hp>hp0;const hh=heroes.find(x=>!x.dead);hh.st={};Math.random=()=>0;try{dg2FoeHit(hh)}finally{Math.random=orig}o.se.fes=hh.st.fluch>0;dg2Clean(hh);o.se.cl=sd.dg2.cl;
      o.se.txt=await win();o.se.bag={skris:(save.bag.skris|0)-(b0.skris|0),bess:(save.bag.bess|0)-(b0.bess|0)};
      /* Relikt-Gewölbe */
      show('vDungeon');await w(300);bot.querySelector('[data-dg="relikt"]').click();await w(700);const r=foes[0],e0=r.el;turn=3;dg2Round();o.re={shift:r.el!==e0};
      for(let i=0;i<9;i++)dg2Hit(r,{m:1.5});const g0=save.gold;o.re.box=sd.dg2.box;o.re.txt=await win();o.re.gold=save.gold-g0;
      /* Tageslimit Relikt (2) */
      show('vDungeon');await w(300);save.dun.relikt=2;DGV.render();o.re.full=bot.querySelector('[data-dg="relikt"]').disabled;runDg2('relikt',1);await w(200);o.re.noStart=view==='vDungeon';
      /* Werkbank */
      save.bag.fspl=(save.bag.fspl|0);const k0=save.bag.kris|0,need=40-save.bag.fspl;if(need>0)grant({gems:0,gold:0,star:0,book:0,items:[],ess:{},lines:[],bag:{fspl:need}});
      openDg2Swap();const sh=document.getElementById('sheet');sh.querySelector('[data-k="w1"]').click();o.wk={early:save.bag.kris|0};await w(350);
      const btn=sh.querySelector('[data-k="w1"]');btn.click();await w(50);const again=document.getElementById('sheet').querySelector('[data-k="w1"]');again.click();
      o.wk.kris=(save.bag.kris|0)-k0;o.wk.fspl=save.bag.fspl;o.wk.early-=k0;o.wk.over=sh.scrollWidth>sh.clientWidth+1;closeModal();
      o.keys=Object.keys(save).filter(k=>/^(fspl|kkern|skris|bess)$/.test(k)).length;return o});
    const t=W+'×'+H+': ';
    ok(R.pgVis&&R.cards.join('|')==='Funken-Schmelze|Seelen-Refugium|Relikt-Gewölbe'&&R.back,t+'Seite 2 mit drei Karten, Umschalten hin und zurück');
    ok(R.btns.every(x=>x>=44)&&!R.overX&&R.wbVis,t+'Knöpfe ≥ 44 px, kein waagrechter Überlauf, Werkbank erreichbar ('+R.btns.join('/')+')');
    ok(R.notTaller&&(W>340?R.fit:true),t+'Seite 2 höchstens 16 px höher als die klassische Seite, auf 360×640 ganz über der Navigation');
    ok(R.fz.k==='funke'&&R.fz.pz>=6&&/⛨/.test(R.fz.svg),t+'Schmelze: Gegner mit Panzer, Marke ⛨ an der Gegnerreihe');
    ok(Math.abs(R.fz.ratio-1.25/.3)<.05,t+'Panzer 30 % gegen gebrochen 125 % im echten strike ('+R.fz.ratio.toFixed(2)+')');
    ok(R.fz.p1===5&&R.fz.p2===3&&R.fz.forge>=6,t+'Treffer −1, Kettentreffer −2, Runde 3 neu geschmiedet');
    ok(/Panzer gebrochen: 4 · höchste Kette 17/.test(R.fz.txt)&&R.fz.bag.fspl>=7&&R.fz.bag.kkern===2&&R.fz.day===1,t+'Schmelze-Sieg: Splitter und Ketten-Kerne gutgeschrieben, Tageszähler 1 ('+JSON.stringify(R.fz.bag)+')');
    ok(R.se.blk===1&&R.se.hp&&R.se.heal&&R.se.fes&&R.se.cl===1,t+'Refugium: Gift verhindert Heilung, ohne Gift Heilung, Fessel und Reinigung gezählt');
    ok(/Heilungen verhindert: 1 · Reinigungen: 1/.test(R.se.txt)&&R.se.bag.skris>=5&&R.se.bag.bess===1,t+'Refugium-Sieg: Kristalle und Bindungs-Essenz ('+JSON.stringify(R.se.bag)+')');
    ok(R.re.shift&&R.re.box===3&&/Extra-Kisten: 3\/3/.test(R.re.txt)&&R.re.gold>0,t+'Gewölbe: Elementwechsel, 9 Konter = 3 Kisten, Gold');
    ok(R.re.full&&R.re.noStart,t+'Tageslimit sperrt Knopf und Start');
    ok(R.wk.early===0&&R.wk.kris===1&&R.wk.fspl===0&&!R.wk.over,t+'Werkbank: Tipp-Sperre, ein Tausch, Bestand abgezogen');
    ok(R.keys===0,t+'kein neues Spielstand-Feld (Materialien nur in save.bag)');
    ok(!errs.length,t+'keine Seitenfehler '+errs.slice(0,3).join(' | '));
    await pg.close()}
  await b.close();console.log(n+' Prüfungen, '+bad+' Fehler (mit Browser)');process.exit(bad?1:0)})().catch(e=>{console.log('FEHLER:',e.message);process.exit(1)});
