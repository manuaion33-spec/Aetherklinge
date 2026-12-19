/* tests/belohnung.js · Belohnungsstufen 1–20, Slice 1 (www/belohnung.js, BLS, CLAUDE.md §128).
   Aufruf: node tests/belohnung.js <www> [Port]
   ohne Port: Bänder und Stufen, Großjagd-Slots nur B3/B4, Teil-Wurf mit Pity über viele Wochen, Auswahl ohne Turm-Material und
              Aufstiegskern, Dungeon-Pity, LOOT.check()/DIFF.check(), höchstens 14★, Schlüssel ohne Kollision, Quelltext, Leitplanken.
   mit Port (360×640 und 320×568): echte Großjagd mit 3 Breakpoints in B3 und B4 (Sternenstaub im Deckel, Teil, Auswahl mit
              Tipp-Sperre, Zurück erst nach der Wahl, offene Auswahl wird bei der nächsten Jagd vergeben), B1 ohne neue Slots,
              Tages-Dungeon-Pity über lootFinish (Extrem: Garantie nach 8 Läufen, Wochenhöchstwert), Mittel ohne Pity, keine Seitenfehler. */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const {seeded,loadGame,ohneFreigabe}=require('./lib/helfer');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0,root=path.resolve(dir,'..');
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'');
const BASE='efef960';   /* letzter Stand vor Slice 1 */
const {LOOT,DIFF,BLS}=loadGame(dir,['loot.js','diff.js','belohnung.js'],['LOOT','DIFF','BLS']);

console.log('1) Bänder und Stufen');
ok(BLS.check().length===0,'BLS.check() leer '+BLS.check().join(' | '));
ok(LOOT.check().length===0&&DIFF.check().length===0,'LOOT.check() und DIFF.check() leer');
ok(Object.isFrozen(BLS)&&Object.isFrozen(BLS.GBP.B3.item.r)&&Object.isFrozen(BLS.BANDS[0].g),'eingefroren (tief)');
ok(BLS.BANDS.map(b=>b.st.join('-')).join()==='1-5,6-10,11-15,16-20','vier Bänder, 20 Stufen');
ok(['leicht','mittel'].every(t=>BLS.ofGrade(t).k==='B1')&&BLS.ofGrade('schwer').k==='B2'&&['extrem','ultra'].every(t=>BLS.ofGrade(t).k==='B3')&&BLS.ofGrade('aether').k==='B4','Grad → Band');
ok(BLS.ofProgress(0,1).k==='B1'&&BLS.ofProgress(119,1).k==='B1'&&BLS.ofProgress(120,1).k==='B2'&&BLS.ofProgress(249,1).k==='B2'&&BLS.ofProgress(250,0).k==='B3'&&BLS.ofProgress(600,0).k==='B3'&&BLS.ofProgress(250,1).k==='B4'&&BLS.ofProgress(100,1).k==='B1','Story-Fortschritt → Band, B4 nur ab 250 mit Äther-Voraussetzung');
{let okS=true,prev=0;for(let c=0;c<=600;c++){const b=BLS.ofProgress(c,0),s=BLS.stage(b,c);if(s<b.st[0]||s>b.st[1]||s<prev)okS=false;prev=s}
  ok(okS&&BLS.stage(BLS.BANDS[0],0)===1&&BLS.stage(BLS.BANDS[2],600)===15&&BLS.stage(BLS.BANDS[3],600)===20&&BLS.stage(BLS.BANDS[3],250)===16,'Stufe steigt mit dem Fortschritt und bleibt im Band (1 … 20)');
  ok([NaN,-5,'x',null,1e9].every(v=>{const s=BLS.stage(BLS.ofProgress(v,1),v);return s>=1&&s<=20}),'kaputte Werte bleiben in 1–20')}

console.log('2) Großjagd-Slots');
ok(!BLS.gbpOf(BLS.BANDS[0])&&!BLS.gbpOf(BLS.BANDS[1])&&BLS.gbpOf(BLS.BANDS[2])&&BLS.gbpOf(BLS.BANDS[3]),'neue Slots nur in B3/B4 (Leicht bis Schwer unverändert)');
for(const k of['B3','B4']){const g=BLS.GBP[k];
  ok(Math.max(...Object.keys(g.item.r).map(Number))<=14&&LOOT.checkMod({drops:[g.item]}).length===0,k+': Teil höchstens 14★, LOOT-Form gültig');
  ok(g.pick.length===3&&g.pick.every(o=>o.k!=='mat'&&o.k!=='akern'),k+': Auswahl 1 aus 3 ohne Turm-Material und Aufstiegskern');
  ok(BLS.starAdd(g,0)===g.star&&BLS.starAdd(g,28)===2&&BLS.starAdd(g,30)===0&&BLS.starAdd(g,99)===0,k+': Sternenstaub bei 75 % nur bis zum Deckel 30 je Jagd')}
ok(BLS.GBP.B4.pick.some(o=>o.k==='star')&&BLS.GBP.B4.pick.some(o=>o.k==='tal'&&o.r===5),'B4: Sternenstaub statt Aufstiegskern, Talisman ★5');
{const g=BLS.GBP.B3,never=()=>.999999;let m=0,p=0,got=[];for(let i=0;i<20;i++){const r=BLS.itemRoll(g,m,p,never);m=r.m;p=r.p;got.push(r.r?(r.pity?'P':'H'):'.')}
  ok(got.join('')==='...P...P............','ohne Treffer: 4. Wurf sicher, höchstens 2 Pity-Teile je Woche ('+got.join('')+')');
  const always=()=>0;const r=BLS.itemRoll(g,3,0,always);ok(r.r>=5&&!r.pity&&r.m===0&&r.p===0,'Treffer setzt die Fehlwürfe zurück, ohne Pity zu verbrauchen');
  ok(BLS.itemRoll(null,1,1,always).r===0,'ohne Band-Slots kein Wurf');
  ok(BLS.itemRoll(g,'kaputt',-4,never).m===1&&BLS.itemRoll(g,NaN,99,never).p===2,'kaputte Zähler zählen 0, Pity höchstens 2')}
{/* Rate über viele Wochen: ein Teil je Jagd mindestens so oft wie die Grundchance, Garantie nie öfter als 2 je Woche */
  for(const k of['B3','B4']){const g=BLS.GBP[k],rnd=seeded(k==='B3'?11:12);let hits=0,pit=0,tot=0,maxR=0,okW=true;
    for(let w=0;w<2000;w++){let m=0,p=0;for(let j=0;j<14;j++){const r=BLS.itemRoll(g,m,p,rnd);m=r.m;p=r.p;tot++;if(r.r){hits++;if(r.r>maxR)maxR=r.r}if(r.pity)pit++}if(p>2)okW=false}
    const base=g.item.p/1e6,rate=hits/tot;ok(rate>=base&&rate<base+.08&&okW&&maxR<=14,k+': Rate '+(rate*100).toFixed(1)+' % (Grundchance '+base*100+' %), höchste Stufe '+maxR+', Pity '+(pit/2000).toFixed(2)+'/Woche')}}

console.log('3) Dungeon-Pity');
const P3=BLS.poolOf(DIFF.mods('extrem','ess')),P5=BLS.poolOf(DIFF.mods('aether','gold'));
ok(P3&&Math.max(...Object.keys(P3).map(Number))<=9&&P5&&Math.max(...Object.keys(P5).map(Number))<=14,'Pool aus den vorhandenen Grad-Drops (Extrem bis 7★/9★, Äther bis 14★)');
ok(BLS.poolOf(DIFF.mods('leicht','ess'))===null&&BLS.poolOf(DIFF.mods('mittel','glim'))===null&&BLS.poolOf(DIFF.mods('schwer','gold'))===null,'Leicht, Mittel, Schwer: keine Pity (keine Grad-Teile)');
{let m=0,p=0,seq='';for(let i=0;i<30;i++){const r=BLS.dungeon('ess',false,m,p);m=r.m;p=r.p;seq+=r.force?'G':'.'}
  ok(seq==='.......G.......G..............','Tages-Dungeon: 8. Lauf ohne Teil sicher, höchstens 2 je Woche ('+seq+')');
  ok(BLS.dungeon('glim',false,5,0).force===1&&BLS.dungeon('gold',false,4,0).force===0,'Höhle und Schatzkammer nach 6');
  ok(BLS.dungeon('ess',true,7,1).m===0&&BLS.dungeon('ess',true,7,1).p===1,'ein Teil aus dem Grad-Drop setzt zurück');
  ok(BLS.dungeon('vortex',false,99,0).force===0&&BLS.dungeon('wb',false,99,0).force===0,'nur die drei Tages-Dungeons')}
{const K=BLS.KEYS,all=[K.gm,K.gp,K.ga,...Object.values(K.d).flatMap(o=>[o.m,o.p])],used=new Set();
  /* Schlüssel aus dem Stand vor Slice 1 (eigene Kommentare in meta.js zählen nicht) */
  for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.js')&&f!=='belohnung.js')){let t='';try{t=cp.execSync('git show '+BASE+':www/'+f,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']})}catch(e){t=f==='meta.js'?'':rd(f)}
    for(const m of t.matchAll(/'(#[A-Za-z]+)'/g))used.add(m[1])}
  ok(all.every(k=>!used.has(k)),'Pity-Schlüssel kollidieren mit keinem vorhandenen Wochen-Schlüssel ('+[...used].filter(k=>/^#/.test(k)).length+' geprüft)')}

console.log('4) Einbindung und Quelltext');
const Me=rd('meta.js'),idx=rd('index.html'),B=strip(rd('belohnung.js'));
ok(idx.indexOf('weltinsel.js')<idx.indexOf('belohnung.js')&&idx.indexOf('belohnung.js')<idx.indexOf('"game.js"'),'Ladereihenfolge: nach weltinsel.js, vor game.js');
ok(!/Math\.random|Date\b|document|window|save\b|localStorage/.test(B),'belohnung.js: rein (kein Zufall, keine Uhr, kein DOM, kein Spielstand)');
ok(/if\(typeof BLS!=='undefined'\)blsDungeon\(Rw,src,mods,L,el,D,t\);/.test(Me),'Dungeon-Pity in lootFinish (Sieg und Schnellabschluss)');
ok(/const B=typeof BLS!=='undefined'\?blsGiant\(Rw,hj\.bp,sd\.L,g\.el\):null;huntWeek\(Rw,sc,hj\.bp,g\.el\);lootFinish\(Rw,'giant'/.test(Me),'Großjagd: Slots vor Jagdwoche und Gutschrift');
ok(!/blsGiant|BLS\./.test(Me.slice(Me.indexOf('function finishHunt'),Me.indexOf('function huntWeekHTML'))),'Bestienjagd unverändert');
ok((Me.match(/GEAR\.make\(/g)||[]).length===2,'GEAR.make weiter nur an zwei Stellen (Teile über lootMake)');
{const G=rd('game.js');ok(!/BLS\./.test(G),'game.js unberührt (keine Beute im Kampf)')}

console.log('5) Leitplanken gegen '+BASE);
const git=c=>{try{return cp.execSync('git '+c,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']})}catch(e){return null}};
const OWN=((git('log --diff-filter=A --format=%H -- tests/belohnung.js')||'').trim().split('\n').pop()||'').trim(),END=OWN?' '+OWN:'';
{const d=git('diff --name-only '+BASE+END+' -- android www/guard.js tests/sim-unabhaengig.js www/roster.js www/img www/audio "www/*.css"');
  if(d===null)console.log('   (git nicht verfügbar)');else{ok(!ohneFreigabe(d).trim(),'android, guard.js, sim-unabhaengig, roster.js, Bilder, Klänge, Stylesheets unverändert '+d.trim());
    const add=(git('diff -U0 '+BASE+END+' -- www')||'').split('\n').filter(l=>/^\+[^+]/.test(l)).join('\n');
    ok(!/new (Map|Set|WeakMap)\b/.test(add),'kein neuer Zwischenspeicher');
    ok(!/save(\.\w+)+\s*(=[^=]|\+=|-=|\+\+)/.test(add),'keine Zuweisung an save.* (kein neues Spielstand-Feld)');
    ok(!/function (stepBattle|strike|hitFoe|enemyTurn|doArt|doUlt|drawBattle)\b/.test(add),'keine Kampf- oder Zeichenfunktion geändert')}}
ok(JSON.stringify(LOOT.RANGE.item)==='[1,14]','LOOT.RANGE.item bleibt [1,14]');
{const gr=fs.readFileSync(path.join(root,'android','app','build.gradle'),'utf8');ok(/versionCode\s+95\b/.test(gr)&&/versionName\s+"3\.8\.1"/.test(gr),'versionCode 95 / versionName 3.8.1')}

if(!PORT){console.log(n+' Prüfungen, '+bad+' Fehler (ohne Browser)');process.exit(bad?1:0)}

(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  for(const [W,H] of [[360,640],[320,568]]){
    const pg=await (await b.newContext({viewport:{width:W,height:H}})).newPage();const errs=[];
    pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
    await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(1800);
    await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(300);
    const R=await pg.evaluate(async()=>{const o={},w=t=>new Promise(r=>setTimeout(r,t)),K=BLS.KEYS;save.tut=new Proxy({},{get:()=>1});closeModal();
      const ids=HEROES.filter(h=>!h.cat).slice(0,5).map(h=>h.id);for(const id of ids){save.owned[id]={lv:1,xp:0,aw:0,at:id,ev:20-HEROES[id].r,kl:5};save.owned[id].lv=maxLv(HEROES[id])}save.team=ids;
      const m=misState();
      async function giant(cl,ae){save.cleared=cl;if(!ae)save.owned[ids[0]].lv=1;else save.owned[ids[0]].lv=maxLv(HEROES[ids[0]]);save.dun={d:today()};
        const s0={star:save.star,tal:save.tals.length,kris:save.bag.kris|0,it:save.items.length};runGiant();await w(600);dmgDone=5e6;const f=foes.find(x=>x.boss);f.hp=0;f.dead=true;sd.endModal('win');await w(150);
        const sh=document.getElementById('sheet');return{s0,txt:sh.innerText,pick:[...sh.querySelectorAll('[data-a^="bp"]')].length,back:(()=>{const k=sh.querySelector('[data-a="back"]');return k&&!k.hidden})(),ga:m.wc[K.ga]|0}}
      /* B1: keine neuen Slots */
      o.b1=await giant(50,true);closeModal();
      /* B3 (ab 250 ohne Äther-Voraussetzung) */
      m.wc[K.gm]=3;m.wc[K.gp]=0;const g3=await giant(300,false);o.b3=g3;o.b3gm=m.wc[K.gm];
      const sh=document.getElementById('sheet'),bt=[...sh.querySelectorAll('[data-a^="bp"]')];
      o.tapRows=bt.map(x=>Math.round(x.getBoundingClientRect().height));o.over=sh.scrollWidth>sh.clientWidth+1;
      bt[0].click();o.early={ga:m.wc[K.ga]|0,tal:save.tals.length};await w(500);
      const t0=save.tals.length;bt[0].click();bt[0].click();await w(100);
      o.after={ga:m.wc[K.ga]|0,tal:save.tals.length-t0,back:!sh.querySelector('[data-a="back"]').hidden,txt:document.getElementById('blsP').innerText};
      sh.querySelector('[data-a="back"]').click();await w(100);o.closed=document.getElementById('modal').hidden;
      /* B4 mit offener Auswahl aus einer abgebrochenen Jagd */
      m.wc[K.ga]=3;const st0=save.tals.length;o.b4=await giant(400,true);o.b4.openTal=save.tals.length-st0;
      const t4=document.getElementById('sheet');await w(500);const s1=save.star;t4.querySelector('[data-a="bp2"]').click();await w(100);o.b4.starPick=save.star-s1;
      closeModal();
      /* Dungeon-Pity über lootFinish: Extrem ohne Treffer */
      const mods=DIFF.mods('extrem','ess'),orig=Math.random;let g=0,seq='';m.wc[K.d.ess.m]=0;m.wc[K.d.ess.p]=0;
      Math.random=()=>.99999;try{for(let i=0;i<20;i++){const Rw={gems:0,gold:0,items:[],ess:{},lines:[]};lootFinish(Rw,'ess',mods,300,'glut');
        const it=Rw.items.length;g+=it;seq+=it?'G':'.';if(it&&!Rw.lines.some(l=>/Garantie/.test(l)))seq+='!';if(it&&Rw.items[0].r>9)seq+='#'}
        o.dp=m.wc[K.d.ess.p];const Rm={gems:0,gold:0,items:[],ess:{},lines:[]};m.wc[K.d.ess.m]=7;m.wc[K.d.ess.p]=0;lootFinish(Rm,'ess',DIFF.mods('mittel','ess'),300,'glut');o.mittel=Rm.items.length+'/'+(m.wc[K.d.ess.m])}
      finally{Math.random=orig}o.dseq=seq;
      o.keys=Object.keys(save).length;return o});
    const tag=W+'×'+H+': ';
    ok(R.b1.pick===0&&R.b1.back&&R.b1.ga===0&&!/Breakpoint 75 %|Breakpoint 50 %/.test(R.b1.txt)&&/Belohnungsstufe [1-5]\/20/.test(R.b1.txt),tag+'B1 (Story 50): keine neuen Slots, Zurück sichtbar, Stufe 1–5 angezeigt');
    ok(/Breakpoint 75 %: \+\d+ Sternenstaub|Breakpoints 3\/3/.test(R.b3.txt)&&/Belohnungsstufe 1[1-5]\/20/.test(R.b3.txt),tag+'B3: Stufe 11–15 angezeigt');
    ok(/Breakpoint 50 %: Ausrüstung/.test(R.b3.txt)&&R.b3gm===0,tag+'B3: Teil bei 50 % (nach 3 Fehlwürfen sicher), Fehlwürfe zurückgesetzt');
    ok(R.b3.pick===3&&!R.b3.back&&R.b3.ga===3,tag+'B3: Auswahl 1 aus 3, Zurück erst nach der Wahl, offen gemerkt');
    ok(R.tapRows.every(h=>h>=40)&&!R.over,tag+'Auswahl-Knöpfe ≥ 40 px, kein waagrechter Überlauf ('+R.tapRows.join('/')+')');
    ok(R.early.ga===3,tag+'Tipp-Sperre: sofortiger Tipp wählt nichts');
    ok(R.after.ga===0&&R.after.tal===1&&R.after.back&&/Gewählt/.test(R.after.txt)&&R.closed,tag+'Wahl: genau ein Talisman trotz Doppeltipp, dann Zurück');
    ok(R.b4.openTal>=1&&/Offene Auswahl/.test(R.b4.txt)&&/Belohnungsstufe (1[6-9]|20)\/20/.test(R.b4.txt)&&R.b4.pick===3,tag+'B4: offene Auswahl der letzten Jagd vergeben, Stufe 16–20, neue Auswahl');
    ok(R.b4.starPick===10,tag+'B4: Sternenstaub-Option gibt 10');
    ok(R.dseq==='.......G.......G....'&&R.dp===2,tag+'Tages-Dungeon Extrem: Garantie im 8. Lauf ohne Teil, höchstens 2 je Woche, höchstens 9★ ('+R.dseq+')');
    ok(R.mittel==='0/7','Mittel: keine Pity, Zähler unverändert');
    ok(!errs.length,tag+'keine Seitenfehler '+errs.slice(0,3).join(' | '));
    await pg.close()}
  await b.close();console.log(n+' Prüfungen, '+bad+' Fehler (mit Browser)');process.exit(bad?1:0)})().catch(e=>{console.log('FEHLER:',e.message);process.exit(1)});
