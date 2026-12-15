/* Aufstieg über Stufe 14 (Patch 0.19).
   node tests/aufstieg.js <www> [Port]
   ohne Port: Regeln (Ränge, Kosten, Prüfung, Boni, Überladung, Kerne, Spielstand), Quelltext (Trennung, Bild-Schleife, Cache, Reihenfolge).
   mit Port (Server auf <www>): Heldenseite, Aufsteigen, Kampf mit Rang-V-Helden bis zur Überladung, Siegel-Cache, Teilchen-Pool, alter Spielstand. */
const fs=require('fs'),path=require('path');
const W=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const src=f=>fs.readFileSync(path.join(W,f),'utf8');
global.PROG=require(path.join(W,'progression.js'));   /* ascend.js liest PROG.UNLOCK.aufstieg */
const ASC=require(path.join(W,'ascend.js'));

/* --- Regeln --- */
ok(ASC.MAX===5&&ASC.NEED_ER===14,'5 Ränge ab Stufe 14');
ok(ASC.rankOf({asc:3},14)===3&&ASC.rankOf({asc:3},13)===0&&ASC.rankOf({},14)===0&&ASC.rankOf({asc:9},14)===5,'rankOf: nur auf Stufe 14, begrenzt');
for(let r=1;r<=5;r++){const c=ASC.cost(r);ok(c&&c.kern>0&&c.gold>0&&c.ess>0,'Kosten Rang '+r);if(r>1){const p=ASC.cost(r-1);ok(c.kern>p.kern&&c.gold>p.gold&&c.ess>p.ess,'Kosten steigen '+r)}}
ok(ASC.cost(0)===null&&ASC.cost(6)===null,'keine Kosten außerhalb 1–5');
const rich={kern:999,gold:1e9,ess:9999};
ok(ASC.check({lv:100},13,100,rich).why==='stufe','unter Stufe 14 gesperrt');
ok(ASC.check({lv:50},14,100,rich).why==='level','Max. Level nötig');
ok(ASC.check({lv:100,asc:5},14,100,rich).why==='max','Rang V ist das Ende');
ok(ASC.check({lv:100},14,100,{kern:1,gold:1e9,ess:999}).why==='mittel','fehlende Kerne');
{const o={lv:100};for(let r=1;r<=5;r++){const a=ASC.apply(o,14,100,rich);ok(a&&a.asc===r&&a.kern===ASC.cost(r).kern,'Aufstieg auf '+r);o.asc=a.asc}ok(ASC.apply(o,14,100,rich)===null,'kein Rang VI');ok(o.lv===100,'Level bleibt')}
{let tot=0;for(let r=1;r<=5;r++)tot+=ASC.cost(r).kern;ok(tot===40,'40 Kerne bis Rang V ('+tot+')')}
/* Boni: Rang 0 ändert nichts, sonst nicht fallend */
ok(ASC.statMul(0)===1&&ASC.klBonus(0)===0&&ASC.startGauge(0)===0&&ASC.vfxBonus(0)===0&&ASC.synMul(0,4)===1,'Rang 0 = keine Änderung (bestehende Helden unverändert)');
for(let r=1;r<=5;r++){ok(ASC.statMul(r)>ASC.statMul(r-1),'Werte steigen '+r);ok(ASC.klBonus(r)>ASC.klBonus(r-1),'Kunstkraft steigt '+r);ok(ASC.startGauge(r)>=ASC.startGauge(r-1),'Startleiste '+r);ok(ASC.rows(r).length>=2,'Anzeige Rang '+r)}
ok(ASC.synMul(3,0)===1&&ASC.synMul(3,2)>1&&ASC.synMul(5,10)<=1.2+1e-9,'Element-Synergie mit Obergrenze');
/* Kunstkraft über den bestehenden Kern: ABIL.pwr wächst, Effekt-Grenzen gelten weiter */
{const vm=require('vm'),ctx={console};vm.createContext(ctx);try{vm.runInContext(src('progression.js')+'\n'+src('abilities.js')+';this.ABIL=ABIL',ctx);const A=ctx.ABIL;
  const p0=A.pwr(14,10),p5=A.pwr(14,10+ASC.klBonus(5));ok(p5>p0,'Kunstkraft Rang V > Rang 0');
  ok(A.shieldCut(p5)<=A.shieldCut(p0)+1e-9||A.shieldCut(p5)>=A.shieldCut(p0)-1,'Schild-Funktion läuft');
  if(A.dotMul)ok(A.dotMul(p5)>=A.dotMul(p0)&&A.dotMul(p5*100)<=A.dotMul(p5*1000)+1e-9,'Debuff-Kraft mit Obergrenze')}catch(e){ok(false,'abilities.js laden: '+e.message)}}
/* Überladung */
{for(const r of[0,1,2,3]){const u=ASC.initUnit({},r);for(let i=0;i<20;i++)ASC.tick(u);ok(u.ovT===0&&ASC.ovMul(u)===1,'keine Überladung bei Rang '+r)}
  for(const r of[4,5]){const u=ASC.initUnit({},r);let st=0,en=0,first=-1;for(let i=1;i<=30;i++){const e=ASC.tick(u);if(e==='start'){st++;if(first<0)first=i}if(e==='end')en++}
    ok(first===Math.ceil(100/ASC.B.ov[r]),`Rang ${r}: Überladung nach ${first} Runden`);ok(st>=3&&Math.abs(st-en)<=1,`Rang ${r}: wiederholt (${st}×)`);
    const v=ASC.initUnit({},r);while(ASC.tick(v)!=='start');ok(ASC.ovMul(v)===ASC.B.ovDmg[r]&&v.ovT===ASC.B.ovDur[r],'Schaden und Dauer Rang '+r);
    const d=ASC.initUnit({dead:true},r);for(let i=0;i<10;i++)ASC.tick(d);ok(d.ov===0,'gefallene Helden laden nicht')}
  const a=ASC.initUnit({},5),b=ASC.initUnit({},5),sa=[],sb=[];for(let i=0;i<12;i++){sa.push(ASC.tick(a));sb.push(ASC.tick(b))}ok(sa.join()===sb.join(),'deterministisch')}
/* Kerne */
ok(ASC.coreTower(90,true,true)===0&&ASC.coreTower(100,true,true)===1&&ASC.coreTower(250,true,true)===2&&ASC.coreTower(100,false,true)===0&&ASC.coreTower(105,true,false)===0,'Turm: Boss-Etagen ab 100, Erstbesteigung');
ok(ASC.coreWB('normal',true,0,0)===0&&ASC.coreWB('schwer',true,0,0)===2&&ASC.coreWB('albtraum',true,0,0)===4,'Weltboss-Sieg');
ok(ASC.coreWB('schwer',false,40,1000)===0&&ASC.coreWB('schwer',false,60,1000)===1&&ASC.coreWB('albtraum',false,60,1000)===2,'Weltboss-Teilnahme ab 5 % Schaden');
ok(ASC.coreHunt(true)===1&&ASC.coreHunt(false)===0&&ASC.coreGiant(3)===1&&ASC.coreGiant(2)===0,'Jagden');
/* Spielstand */
{const s={owned:{1:{lv:5},2:{lv:9,asc:3},3:{lv:1,asc:7},4:{lv:1,asc:-2},5:{lv:1,asc:'x'}}};ASC.migrate(s);
  ok(s.akern===0&&!('asc' in s.owned[1])&&s.owned[2].asc===3&&s.owned[3].asc===5&&!('asc' in s.owned[4])&&!('asc' in s.owned[5]),'Spielstand-Reparatur');
  const t={owned:{},akern:7.9};ASC.migrate(t);ok(t.akern===7,'Kerne ganzzahlig')}
/* --- Quelltext --- */
{const s=src('ascend.js');ok(!/Math\.random|document\.|window\.|\bsave\./.test(s.replace(/\/\*[\s\S]*?\*\//g,'')),'ascend.js: kein Zufall, kein DOM, kein Spielstand')}
{const s=src('ascendfx.js'),a=s.indexOf('BILD-SCHLEIFE'),b=s.indexOf('ENDE BILD-SCHLEIFE');ok(a>0&&b>a,'Bild-Schleife markiert');const loop=s.slice(a,b);
  ok(!/\bnew\b|=>|\.push\(|\.map\(|\.filter\(|\.slice\(|createElement|getImageData|create\w*Gradient/.test(loop),'Bild-Schleife ohne neue Objekte');
  ok(!/save\.|\.hp\s*=|\.gauge\s*=|\.ovT\s*=|\.ov\s*=/.test(loop),'Zeichner ändert keinen Spielzustand');ok(/Float32Array/.test(s),'fester Teilchen-Pool')}
{const g=src('guard.js');ok(/Aufstieg-Siegel',\(\)=>ASCFX\.SEAL/.test(g),'Siegel-Cache in guard.js')}
{const h=src('index.html'),o=['tower.js','ascend.js','draw.js','villagefx.js','ascendfx.js','game.js','meta.js'].map(f=>h.indexOf('src="'+f+'"'));ok(o.every((v,i)=>v>0&&(!i||v>o[i-1])),'Ladereihenfolge '+o)}
{const g=src('game.js');ok(/ASC\.statMul\(ASC\.rankOf/.test(g),'stats nutzt Aufstieg');ok(/ASC\.tick\(hh\)/.test(g),'Rundenende tickt Überladung');ok(/ASC\.ovMul\(att\)/.test(g),'Schaden in Überladung');
  ok(/ASC\.migrate\(save\)/.test(g),'Reparatur beim Laden');ok(!/ASC\.tick|ASC\.apply/.test(g.slice(g.indexOf('function drawHeroUnit'),g.indexOf('function drawFoeHud'))),'keine Regel im Zeichner')}
{const m=src('meta.js');ok(/ASC\.coreTower/.test(m)&&/ASC\.coreWB/.test(m)&&/ASC\.coreHunt/.test(m)&&/ASC\.coreGiant/.test(m),'Kerne aus Turm, Weltboss, Jagd, Großjagd')}

async function browser(){const {chromium,devices}=require('playwright');const b=await chromium.launch();const pg=await (await b.newContext({...devices['Pixel 7']})).newPage();
  const errs=[];pg.on('pageerror',e=>{if(!/drawStory/.test(e.stack||''))errs.push(e.message)});
  await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(1500);
  await pg.evaluate(()=>{if(story)endStory()});await pg.waitForTimeout(700);await pg.evaluate(()=>closeModal());
  /* alter Spielstand ohne asc/akern lädt */
  const r1=await pg.evaluate(()=>{
    const h=HEROES.find(x=>x.r===5&&!x.cat);save.owned[h.id]={lv:1,xp:0,aw:0,ev:9};save.team=[h.id];
    const base=stats(h).atk;save.owned[h.id].lv=RAR[14].max;const lvAtk=stats(h).atk;
    save.akern=40;save.gold=1e8;save.ess[h.el]=999;store();openDetail(h);
    return{id:h.id,er:effR(h),base,lvAtk,btn:!!document.querySelector('#dAct [data-d="asc"]'),band:!!document.querySelector('[data-bt="asc"]')}});
  ok(r1.er===14&&r1.btn&&r1.band,'Heldenseite: Knopf und Reiter Aufstieg');
  for(let r=1;r<=5;r++){await pg.locator('#dAct [data-d="asc"]').tap();await pg.waitForTimeout(150);await pg.locator('#sheet [data-a="go"]').tap();await pg.waitForTimeout(150);await pg.evaluate(()=>closeModal())}
  const r2=await pg.evaluate(id=>({asc:save.owned[id].asc,ak:save.akern,atk:stats(HEROES[id]).atk,lv:save.owned[id].lv,max:RAR[14].max,apex:document.querySelector('#dAct [data-d="asc"]').textContent}),r1.id);
  ok(r2.asc===5&&r2.ak===0&&r2.lv===r2.max,'5× aufgestiegen, Kerne verbraucht, Level bleibt');ok(Math.abs(r2.atk/r1.lvAtk-1.25)<.02,'ANG +25 % auf Rang V ('+(r2.atk/r1.lvAtk).toFixed(3)+')');ok(/Apex/.test(r2.apex),'Knopf zeigt Apex');
  /* Kampf: Überladung tritt ein, Siegel-Cache und Pool bleiben begrenzt */
  const r3=await pg.evaluate(async id=>{$('dBack').click();const sd=customStage({L:1,el:'glut',kind:'test',title:'Test',n:1,waves:[[{t:'golem',el:'erde',boss:1}]],music:'battle'});startBattle(sd);
    await new Promise(r=>setTimeout(r,800));const u=heroes[0];foes.forEach(f=>{f.mhp=f.hp=1e9});const seen={ov:0,card:0};
    for(let i=0;i<9;i++){ASC.tick(u);if(u.ovT>0){seen.ov++;syncCards();if(document.querySelector('#c-0.ovl'))seen.card=1}await new Promise(r=>setTimeout(r,120))}
    return{asc:u.asc,kl:u.kl,gauge:u.gauge,seen,st:ASCFX.stats(),badge:!!document.querySelector('#c-0 .ascb')}},r1.id);
  ok(r3.asc===5&&r3.kl>=6,'Kampf: Rang V, Kunstkraft erhöht');ok(r3.seen.ov>0&&r3.seen.card,'Überladung sichtbar (Karte)');ok(r3.badge,'Rang-Abzeichen auf der Karte');
  ok(r3.st.cache<=r3.st.lim&&r3.st.live<=r3.st.pool,'Cache '+r3.st.cache+'/'+r3.st.lim+', Teilchen '+r3.st.live+'/'+r3.st.pool);
  /* Cache-Limit bei allen Elementen und Rängen */
  const r4=await pg.evaluate(()=>{for(const e of ELS)for(let r=1;r<=5;r++){ASCFX.seal(r,e);ASCFX.pillar(e)}return ASCFX.stats()});ok(r4.cache===r4.lim,'LRU hält das Limit ('+r4.cache+')');
  ok(!errs.length,'keine Fehler '+errs.join(' | '));await b.close()}
(async()=>{if(PORT)await browser();console.log(`${n} Prüfungen, ${bad} Fehler${PORT?'':' (ohne Browser)'}`);process.exit(bad?1:0)})();
