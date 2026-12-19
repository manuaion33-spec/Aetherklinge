/* Tests für den Endlosen Turm und die Ausrüstung bis Stufe 14 (ab Patch 0.13).
   Aufruf: node tests/turm.js <www-Ordner> [Port]
   Ohne Port: reine Regeln (Etagen, Bosse, Checkpoints, Belohnungen, Ausrüstungsstufen, Spielstand-Reparatur, Quelltext).
   Mit Port (Server auf <www>, Playwright): echte Etagen im Spiel, Checkpoint-Pause mit Team- und Ausrüstungswechsel,
   Boss-Etage ohne Rundenlimit, Zurücksetzen von Kampf, Effekt-Pools und Zwischenspeichern, alter Spielstand.        */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3];
const ctx={console,Math};vm.createContext(ctx);
for(const f of['data.js','abilities.js','rates.js','sonder.js','modes.js','sboss.js','relics.js','gear.js','tower.js'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8')+'\n',ctx,{filename:f});
vm.runInContext('this.__T=TOWER;this.__G=GEAR;this.__I=ITEMS;this.__E=ELS;this.__F=FOES;this.__M=MODES;this.__A=ABIL;this.__mk=makeItem;this.__d0=itemDesc0;this.__RAR=RAR;this.__tr=towerRule',ctx);
const T=ctx.__T,G=ctx.__G,I=ctx.__I,ELS=ctx.__E,FO=ctx.__F,M=ctx.__M,A=ctx.__A;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const mk=s=>G.make(s.t,s.r,s.L,0,s.el);

/* 1) Etagen: Stufe, Thema, Boss, Regel */
for(let F=1;F<=100;F++)ok(T.level(F)===6+F*5,'Etage '+F+': Gegnerstufe wie bisher (6+5·F)');
for(let F=2;F<=2000;F++)if(T.level(F)<=T.level(F-1)){ok(false,'Gegnerstufe steigt auf Etage '+F);break}
ok(T.level(200)-T.level(199)===4&&T.level(201)-T.level(200)===3,'ab 100 und ab 200 wächst die Stufe langsamer');
ok(T.THEMES.length===11&&ELS.every(e=>T.THEMES.filter(t=>t.el===e).length===1),'ein Thema je Element (11)');
for(const t of T.THEMES){ok(t.pool.length>=3&&t.pool.every(k=>FO[k]),'Thema '+t.n+': Gegner existieren');ok(!!FO[t.boss],'Thema '+t.n+': Boss existiert');ok(Object.isFrozen(t),'Thema '+t.n+' unveränderlich')}
for(let F=1;F<=330;F++){const f=T.floor(F),sec=Math.floor((F-1)/10);
  if(f.el!==T.THEMES[sec%11].el){ok(false,'Etage '+F+': Thema wechselt alle 10 Etagen');break}
  if(f.boss!==(F%10===0)||f.cp!==(F%10===0)){ok(false,'Etage '+F+': Boss und Checkpoint genau jede 10. Etage');break}}
ok(new Set(Array.from({length:110},(_,i)=>T.floor(i+1).el)).size===11,'in 110 Etagen kommen alle 11 Elemente vor');
for(const F of[10,20,100,250,1000]){const f=T.floor(F);ok(f.rule.k==='none'&&/Kein Rundenlimit/.test(f.rule.n),'Boss-Etage '+F+': keine Sonderregel, Hinweis „Kein Rundenlimit“')}
for(let F=1;F<=200;F++){const r=T.rule(F);if(r.k==='bless'&&r.el!==T.theme(F).el){ok(false,'Segen passt zum Thema (Etage '+F+')');break}}
ok([1,2,3,4,5,6,7,8,9].map(F=>T.rule(F).k).join()===[1,2,3,4,5,6,7,8,9].map(F=>ctx.__tr(F).k).join(),'Regelart der Etagen wie bisher');
/* Boss-Etage: Bosskampf-Regel ohne Rundenlimit (MODES.turnCap), auch wenn ein Limit mitkäme */
{const sd={waves:[[{t:'slime'}],[{t:'slime'}],[{t:T.floor(10).bossT,boss:1}]],turnLimit:5};ok(M.turnCap(sd)===0&&M.isBossStage(sd),'Boss-Etage hat kein Rundenlimit (MODES.turnCap = 0)')}
{const sd={waves:[[{t:'slime'}]],turnLimit:5};ok(M.turnCap(sd)===5,'Etage ohne Boss behält ein mitgegebenes Limit')}

/* 2) Checkpoints und Spielstand */
const st0=T.fresh();ok(JSON.stringify(T.starts(st0))==='[1]','neuer Turm: Start auf Etage 1');
const S=b=>{const s=T.fresh();s.best=b;return s};
ok(JSON.stringify(T.starts(S(9)))==='[1,10]','Bestwert 9: Start auf 1 oder weiter auf 10');
ok(JSON.stringify(T.starts(S(10)))==='[1,11]','Bestwert 10: Checkpoint 10 → Einstieg 11');
ok(JSON.stringify(T.starts(S(37)))==='[1,11,21,31,38]','Bestwert 37: Checkpoints 10/20/30 und weiter auf 38');
ok(!T.canStart(S(37),5)&&!T.canStart(S(37),39)&&T.canStart(S(37),31)&&T.canStart(S(37),38),'Einstieg nur nach Checkpoints oder am Bestwert');
{const s=T.migrate(null,100);ok(s.best===100&&T.pendingMs(s).length===10,'alter Turm (Etage 100): 10 Meilensteine nachträglich abholbar');
 const d=T.claim(s,50,mk);ok(d&&d.tier===T.maxTier(50)&&d.item&&d.gems>0&&d.tsp>0,'Meilenstein liefert Teil der höchsten Etagen-Stufe, Juwelen und Splitter');
 ok(T.claim(s,50,mk)===null,'Meilenstein nur einmal');ok(T.claim(s,110,mk)===null,'kein Meilenstein über dem Bestwert');ok(T.claim(s,55,mk)===null,'kein Meilenstein auf Nicht-Checkpoint');
 ok(T.pendingMs(s).length===9,'9 Meilensteine offen nach einer Abholung')}
{const s=T.migrate({best:'12',ms:{10:1,30:1,7:1},tsp:-4,dn:'x'},0);ok(s.best===12&&s.ms[10]===1&&!s.ms[30]&&!s.ms[7]&&s.tsp===0&&s.dn===0,'Reparatur: ungültige Werte und Meilensteine über dem Bestwert entfernt')}
{const s=T.migrate({best:5,ms:{},tsp:3,dn:2,runs:0},40);ok(s.best===40,'alter Bestwert aus save.tower wird übernommen')}
/* Sieg-Regeln */
{const s=T.fresh();let o=T.clear(s,1,mk);ok(o.first&&o.gems===2&&!o.items.length&&s.best===1,'Etage 1: Erstbesteigung, 2 Juwelen, kein Teil');
 for(let F=2;F<=9;F++)T.clear(s,F,mk);o=T.clear(s,10,mk);
 ok(o.first&&o.boss&&o.cp&&o.gems===10&&o.items.length===1&&o.ms&&o.ms.tier===T.maxTier(10)&&s.ms[10]===1,'Etage 10: Boss-Teil, Meilenstein, Checkpoint gespeichert');
 ok(s.tsp===o.tsp+o.ms.tsp&&o.tsp>0,'Turm-Splitter werden gutgeschrieben');
 const tb=s.tsp,ob=T.clear(s,10,mk);ok(!ob.first&&ob.gems===0&&!ob.ms&&ob.tsp===T.CFG.tsp.replay&&s.tsp===tb+ob.tsp,'Wiederholung Etage 10: keine Juwelen, kein zweiter Meilenstein, 1 Splitter');
 ok(s.best===10,'Wiederholung ändert den Bestwert nicht');const o5=T.clear(s,5,mk);ok(!o5.first&&!o5.gems&&!o5.items.length,'Wiederholung normaler Etage: keine Belohnung')}
/* Deterministisch, ohne Math.random */
{const run=()=>{const s=T.fresh(),out=[];for(let F=1;F<=60;F++){const o=T.clear(s,F,mk);out.push(JSON.stringify(o))}for(let k=0;k<5;k++)out.push(JSON.stringify(T.clear(s,30,mk)));return out.join('|')};
 const mr=Math.random;Math.random=()=>{throw new Error('Math.random im Turm')};let a,b,err=null;try{a=run();b=run()}catch(e){err=e.message}Math.random=mr;
 ok(!err,'Belohnungen ohne Math.random ('+err+')');ok(a===b,'gleiche Etagenfolge → gleiche Belohnungen')}

/* 3) Ausrüstungsstufen */
for(let F=2;F<=400;F++)if(T.maxTier(F)<T.maxTier(F-1)){ok(false,'höchste Stufe fällt nie (Etage '+F+')');break}
ok(T.maxTier(1)===4&&T.maxTier(100)===9&&T.maxTier(120)===10&&T.maxTier(200)===14&&T.maxTier(5999)===14,'Stufen-Rhythmus: 4 → 9 (Etage 100) → 10 (120) → 14 (200), vor dem Äther nie über 14');
ok(T.maxTier(6000)===15&&T.maxTier(6300)===20&&T.maxTier(1e6)===20,'Äther-Ausrüstung (§120): 15 ab Etage 6000, 20 ab 6300, nie über 20');
for(const F of[1,10,50,99,100,150,200,333]){const w=T.tierWeights(F,F%10===0),ks=Object.keys(w).map(Number);
  ok(ks.length===T.maxTier(F)&&Math.max(...ks)===T.maxTier(F)&&ks.every(k=>Number.isInteger(w[k])&&w[k]>=1),'Etage '+F+': ganzzahlige Gewichte bis zur Höchststufe')}
const meanTier=(F,boss)=>{let s=0;for(let i=0;i<3000;i++){const rnd=ctx.rng(T.seedOf(F,i));s+=T.dropSpec(F,boss,rnd).r}return s/3000};
{const m=[10,50,100,150,200,300].map(F=>meanTier(F,true));ok(m.every((x,i)=>!i||x>m[i-1]-.01),'mittlere Fundstufe steigt mit der Etage ('+m.map(x=>x.toFixed(1)).join(' → ')+')');
 ok(m[4]>12,'ab Etage 200 fallen meist Teile der Stufen 12–14 ('+m[4].toFixed(2)+')');ok(meanTier(55,true)>meanTier(55,false),'Boss-Etage gibt höhere Stufen')}
{let r14=0;for(let i=0;i<2000;i++){const sp=T.dropSpec(250,true,ctx.rng(T.seedOf(250,i)));if(sp.r===14)r14++;if(sp.r<1||sp.r>14||!I[sp.t]){ok(false,'Fund gültig');break}}ok(r14>300,'Stufe 14 fällt auf hohen Etagen ('+r14+'/2000)')}
/* Werte */
const OLDV=(t,r,L)=>Math.round(I[t].b*(1+.25*(r-1))*(t==='crit'?1+L/400:1+L/150));
{let same=true;for(const t of G.OLD)for(let r=1;r<=5;r++)for(let L=1;L<=700;L+=7)if(G.value(t,r,L)!==OLDV(t,r,L)){same=false;console.log(t,r,L,G.value(t,r,L),OLDV(t,r,L));break}ok(same,'Stufe 1–5: alte Teile rechnen exakt wie vorher (Fundstufe 1–700)')}
ok(G.MUL.length===21&&G.MUL.every((x,i)=>i<2||x>G.MUL[i-1]),'Stärke steigt mit jeder Stufe (1–20)');
ok(Math.min(...[10,11,12,13,14].map(r=>G.MUL[r]-G.MUL[r-1]))>Math.max(...[2,3,4,5,6,7,8,9].map(r=>G.MUL[r]-G.MUL[r-1])),'Stufen 10–14 wachsen in größeren Schritten');
for(const t of Object.keys(I)){let prev=0,mono=true;for(let r=1;r<=14;r++){const v=G.value(t,r,300);if(v<prev)mono=false;prev=v}ok(mono,t+': Wert steigt mit der Stufe');
  ok(G.value(t,14,600)<=G.CAP[t]&&G.value(t,14,99999)<=G.CAP[t],t+': Obergrenze '+G.CAP[t]);if(G.isApex&&G.isApex(t))ok(G.value(t,14,300)>=G.value(t,5,300),t+': Apex-Teil (nur Stufe 14): nie unter Stufe 5');else ok(G.value(t,14,300)>G.value(t,5,300),t+': Stufe 14 deutlich über Stufe 5')}
ok(Object.keys(G.NEW).length>=6&&['heal','shld','dot','spd','crd','elem'].every(k=>G.NEW[k]&&I[k]&&I[k].g===1),'6 neue Teile mit Bausteinen (Heilung, Schild, Debuff, Tempo, Krit-Schaden, Element)');
for(const k in G.NEW){const it=G.make(k,12,400,1,'frost');ok(typeof G.desc(it)==='string'&&G.desc(it).includes(String(it.v)),k+': Beschreibung mit Wert');ok(ctx.__d0(it)===G.desc(it),k+': itemDesc nutzt die neue Beschreibung')}
ok(G.make('def',14,1,1).n==='Allmächtige Panzerplatte'&&G.make('hp',10,1,1).n==='Ewiges Amulett des Lebens'&&G.make('atk',6,1,1).n==='Mythischer Ring der Kraft'&&G.make('elem',11,1,1,'zeit').n==='Kosmisches Zeit-Siegel','Namen mit Stufe und richtiger Endung');
for(let r=1;r<=14;r++)ok(G.label(r).includes(ctx.__RAR[r].n),'Stufenname '+r+' ('+ctx.__RAR[r].n+') in der Anzeige');
/* Aufwerten */
{let it=G.make('heal',1,300,7);for(let r=2;r<=20;r++){const u=G.upgraded(it);if(!u||u.r!==r||u.v<it.v||u.u!==7||u.L!==300){ok(false,'Aufwerten auf Stufe '+r);break}it=u}ok(it.r===20&&G.upgraded(it)===null,'Aufwerten bis höchstens Stufe 20')}
{let p=0,mono=true;for(let r=1;r<20;r++){if(G.upCost(r)<=p)mono=false;p=G.upCost(r)}ok(mono&&G.upCost(20)===Infinity,'Aufwerten wird je Stufe teurer, ab 20 nicht mehr möglich')}
{const it=G.make('atk',3,100,5),u=G.upgraded(it);ok(it.r===3&&u!==it,'Aufwerten ändert das alte Objekt nicht')}
/* Bonus und Kampf-Faktoren */
{const its=[{t:'atk',v:10},{t:'duo',v:5},{t:'crit',v:4},{t:'gauge',v:9},{t:'hp',v:3},{t:'def',v:6}];const b=G.bonus(its,'glut');
 ok(b.atk===15&&b.hp===8&&b.def===6&&b.crit===4&&b.gauge===9,'alte Teile ergeben dieselben Summen wie vorher')}
{const b=G.bonus([{t:'elem',v:40,el:'glut'}],'glut'),c=G.bonus([{t:'elem',v:40,el:'glut'}],'flut');ok(b.atk===40&&b.hp===20&&c.atk===10&&c.hp===0,'Elementsiegel: voller Wert für das passende Element, Viertel für andere')}
ok(G.fxOf(G.bonus([{t:'atk',v:50}],'glut'))===G.NEUTRAL&&Object.isFrozen(G.NEUTRAL),'ohne neue Teile: gemeinsames neutrales Objekt (keine Zuteilung, Werte unverändert)');
{const f=G.fxOf(G.bonus([{t:'heal',v:60},{t:'heal',v:60},{t:'shld',v:60},{t:'shld',v:60},{t:'dot',v:60},{t:'dot',v:60},{t:'spd',v:60},{t:'spd',v:60},{t:'crd',v:80},{t:'crd',v:80}],'glut'));
 ok(f.heal===1.8&&f.shld===1.8&&f.dot===1.8&&f.spd===80&&f.crd===1,'Summen-Obergrenzen der Bausteine (Heilung/Schild/Debuff ×1,8, Tempo 80 %, Krit-Schaden +100 %)')}
/* Zusammenspiel mit den Effekt-Multiplikatoren: Ausrüstung verstärkt die Kunstkraft, deren Obergrenzen bleiben */
{const P=A.POW;let fine=true;for(let er=1;er<=14;er++)for(let kl=1;kl<=10;kl++){const pw=A.pwr(er,kl);
   if(A.dotMul(pw*1.8)<A.dotMul(pw)||A.dotMul(pw*1.8)>P.dot.max)fine=false;if(A.shieldCut(pw*1.8)<A.shieldCut(pw)||A.shieldCut(pw*1.8)>P.shield.cutMax)fine=false;
   const h=A.healCalc({base:.3,per:.02},er,0,(1+.06*(kl-1))*1.8);if(h.frac>1||h.reg>P.heal.regen.max)fine=false}
 ok(fine,'Ausrüstung hebt Debuff, Schild und Heilung an, die Obergrenzen aus ABIL.POW gelten weiter');
 ok(A.dotMul(A.pwr(10,5)*1.4)>A.dotMul(A.pwr(10,5)),'Debuff-Teil wirkt auf hohen Entwicklungsstufen spürbar');ok(A.shieldCut(A.pwr(6,3)*1.4)>A.shieldCut(A.pwr(6,3)),'Schild-Teil wirkt spürbar')}
/* makeItem (Story, Schmiede) würfelt nie neue Teile */
{let nw=0;for(let i=0;i<4000;i++){const it=ctx.__mk(100,1+i%5,0);if(I[it.t].g)nw++}ok(nw===0,'makeItem bleibt bei den alten 6 Teilen')}
/* Reparatur der Teile im Spielstand */
{const its=G.migrate([{u:1,t:'atk',r:'3',L:50,v:20,n:'X'},{u:2,t:'xx',r:2},null,{u:3,t:'hp',r:99,L:-5},{u:4,t:'elem',r:0,L:10,v:5},{u:5,t:'crit',r:5,L:200,v:NaN}]);
 ok(its.length===4,'ungültige Teile entfernt');ok(its[0].r===3&&its[0].v===20&&its[0].n==='X','gültiges altes Teil bleibt unverändert');
 ok(its[1].r===20&&its[1].L===1&&Number.isFinite(its[1].v),'Stufe auf 20 begrenzt (Äther-Ausrüstung, §120)');ok(its[2].r===1&&its[2].el==='glut','Elementsiegel ohne Element repariert');ok(its[3].v===G.value('crit',5,200),'fehlender Wert neu berechnet')}

/* 4) Quelltext: Trennung, Einbindung, Ladereihenfolge */
const src=f=>fs.readFileSync(path.join(dir,f),'utf8');const GA=src('game.js'),ME=src('meta.js'),TW=src('tower.js'),GE=src('gear.js'),IX=src('index.html'),GU=src('guard.js');
for(const [f,s] of[['tower.js',TW],['gear.js',GE]]){const code=s.replace(/\/\*[^]*?\*\//g,'');ok(!/document|canvas|localStorage|\bsave\b|getContext|requestAnimationFrame|Math\.random/.test(code),f+': kein DOM, kein Spielstand, kein Math.random')}
{const i=GA.indexOf('function drawBattle('),j=GA.indexOf('\nfunction ',i+10),d=GA.slice(i,j);ok(d.length>1000&&!/TOWER|GEAR|twr|tsp/.test(d),'Zeichner rechnet nichts vom Turm oder der Ausrüstung')}
ok(/u\.gx=GEAR\.fxOf\(eqBonus\(id\)\)/.test(GA),'makeHeroes übernimmt die Ausrüstungs-Bausteine einmal je Kampf');
ok(/akl\*\(h\.gx\?h\.gx\.heal:1\)/.test(GA),'Heilung nutzt den Heilungs-Baustein');ok(/shieldPw=ABIL\.pwr\(h\.er,h\.kl\)\*\(h\.gx\?h\.gx\.shld:1\)/.test(GA),'Schild nutzt den Schild-Baustein');
ok(/pw\*h\.gx\.dot/.test(GA),'Debuffs nutzen den Debuff-Baustein');ok(/att\.gx\?att\.gx\.crd:0/.test(GA),'Krit-Schaden nutzt den Baustein');
ok(/TOWER\.migrate\(save\.twr,save\.tower\)/.test(GA)&&/GEAR\.migrate\(save\.items/.test(GA),'Spielstand wird beim Laden repariert');
ok(/function runTower\(F(,cont(,from)?)?\)[^]*?TOWER\.clear\(T,F,twMk\)/.test(ME)&&/openTowerCP/.test(ME)&&/goView\('vTeam'\)/.test(ME)&&/goView\('vGear'/.test(ME),'Turm: Start, Belohnung über TOWER.clear, Checkpoint-Pause mit Team und Ausrüstung');
ok(!/save\.tower\+1/.test(ME)&&!/F>100/.test(ME),'kein Ende bei Etage 100 mehr');
{const o=['modes.js','gear.js','tower.js','vfxdata.js','draw.js','game.js','meta.js'].map(f=>IX.indexOf('src="'+f+'"'));ok(o.every((x,i)=>x>0&&(!i||x>o[i-1])),'Ladereihenfolge modes → gear → tower → vfxdata → draw → game → meta')}
ok(/\['Ausrüstung',\(\)=>ICACHE/.test(GU),'Ausrüstungsbilder bleiben in guard.js begrenzt');
console.log(n+' Prüfungen, '+bad+' Fehler (ohne Browser)');

/* 5) Im Spiel */
if(!PORT){process.exit(bad?1:0)}
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const c=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const pg=await c.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.clock.install();await pg.goto('http://localhost:'+PORT+'/index.html');await pg.clock.runFor(1500);
  /* alter Spielstand ohne Turm-Stand, mit alten Teilen */
  const old=await pg.evaluate(()=>{const S=__ae.save;try{if(!document.getElementById('story').hidden)endStory()}catch(e){}closeModal();
    delete S.twr;S.tower=37;S.items=[{u:1,t:'atk',r:5,L:120,v:22,n:'Legendärer Ring der Kraft'},{u:2,t:'duo',r:3,L:60,v:7,n:'Feiner Zwillingsstein'},{u:3,t:'nix',r:2}];S.iu=3;
    const H=__ae.HEROES,pick=H.filter(h=>h.r>=4&&!h.cat).slice(0,6);S.owned={};pick.forEach((h,i)=>S.owned[h.id]={lv:60,xp:0,aw:1,at:i,ev:1,kl:1,eq:i===0?[1,2]:[]});S.team=pick.slice(0,5).map(h=>h.id);S.bench=pick[5].id;
    const before=JSON.stringify(eqBonus(S.team[0]));repairSave();const after=eqBonus(S.team[0]);
    return{best:S.twr.best,tower:S.tower,pend:TOWER.pendingMs(S.twr).length,items:S.items.length,atk:after.atk,hp:after.hp,new0:after.heal+after.shld+after.dot+after.spd+after.crd,before}});
  ok(old.best===37&&old.tower===37&&old.pend===3,'alter Spielstand: Bestwert 37 übernommen, 3 Meilensteine offen');ok(old.items===2,'alter Spielstand: gültige Teile bleiben, ungültige entfernt');
  ok(old.atk===29&&old.hp===7&&old.new0===0,'alter Spielstand: Ausrüstungs-Bonus wie vorher (ANG 22+7, HP 7)');
  await pg.evaluate(()=>{const S=__ae.save;S.cleared=300;S.login={day:1,last:today()};S.tut=new Proxy({},{get:()=>1});S.seen.intro=1;for(let i=0;i<40;i++){S.seen['r'+i+'.in']=1;S.seen['r'+i+'.boss']=1}S.dun={};S.opt.auto=true;S.opt.spd=2;S.opt.q=0;
    S.twr=TOWER.migrate(null,0);S.tower=0;closeModal();runTower(1)});
  const win=async()=>{for(let i=0;i<240;i++){await pg.clock.runFor(800);const s=await pg.evaluate(()=>{for(const f of foes)if(!f.dead&&f.hp>1)f.hp=1;const m=document.getElementById('modal');return{end:phase==='end'&&!m.hidden,h2:m.hidden?'':(document.querySelector('#sheet h2')||{}).textContent}});if(s.end)return s}return null};
  const SNAP='({F:sd.twF,cap:sd.capN,turn,fx:fx.length,parts:parts.length,orbs:orbs.length,v:VFX.stats(),hp:heroes.map(h=>h.hp===h.mhp),team:heroes.map(h=>h.id).join(),gx:heroes.map(h=>h.gx.heal),mb:+GUARD.info().mb,shield,buffT})';
  const snap=()=>pg.evaluate(()=>({F:sd.twF,cap:sd.capN,turn,fx:fx.length,parts:parts.length,orbs:orbs.length,v:VFX.stats(),hp:heroes.map(h=>h.hp===h.mhp),team:heroes.map(h=>h.id).join(),gx:heroes.map(h=>h.gx.heal),mb:+GUARD.info().mb,shield,buffT}));
  const starts=[];let cp=null;
  starts.push(await snap());
  for(let F=1;F<=11;F++){const s=await win();ok(!!s,'Etage '+F+' endet mit Sieg');if(!s)break;
    if(F===10){ok(s.h2==='Checkpoint erreicht!','Etage 10: Sieg-Fenster „Checkpoint erreicht!“');await pg.evaluate(()=>document.querySelector('[data-a=next]').click());await pg.clock.runFor(300);
      cp=await pg.evaluate(()=>({h2:document.querySelector('#sheet h2').textContent,acts:[...document.querySelectorAll('#sheet [data-a]')].map(x=>x.dataset.a).join(),best:__ae.save.twr.best,ms:__ae.save.twr.ms[10],starts:TOWER.starts(__ae.save.twr).join()}));
      ok(/Checkpoint Etage 10/.test(cp.h2)&&cp.acts.includes('go')&&cp.acts.includes('team')&&cp.acts.includes('gear'),'Checkpoint-Pause: Weiter, Team anpassen, Ausrüstung');ok(cp.best===10&&cp.ms===1&&cp.starts==='1,11','Checkpoint gespeichert, Einstieg ab 11 möglich');
      /* am Checkpoint: Team tauschen und ein neues Teil anlegen */
      starts.push(await pg.evaluate(SN=>{const S=__ae.save;S.team[4]=S.bench;const it=GEAR.make('heal',12,500,++S.iu);S.items.push(it);S.owned[S.team[1]].eq=[it.u,null];store();document.querySelector('[data-a=go]').click();return eval(SN)},SNAP))}
    else if(F<11)starts.push(await pg.evaluate(SN=>{document.querySelector('[data-a=next]').click();return eval(SN)},SNAP))}
  const s11=starts[10];
  for(let i=0;i<starts.length;i++){const s=starts[i];ok(s&&s.F===i+1,'Etage '+(i+1)+' gestartet');if(!s)continue;
    ok(s.fx<=12&&s.parts===0&&s.orbs===0&&s.shield===0&&s.buffT===0&&s.turn===1,'Etage '+s.F+': Kampfzustand zurückgesetzt (Konfetti, Kristalle, Schild, Buffs, Runde)');ok(s.v.events+s.v.emitters+s.v.particles+s.v.shapes<=40&&s.v.poolLen.join()==='320,48,12,32','Etage '+s.F+': Effekt-Pools frisch, feste Größe');
    ok(s.hp.every(Boolean),'Etage '+s.F+': Helden starten mit vollen HP');ok(s.mb<120,'Etage '+s.F+': Zwischenspeicher begrenzt ('+s.mb+' MB)')}
  ok(starts[9]&&starts[9].cap===0,'Boss-Etage 10 ohne Rundenlimit');ok(starts.slice(0,9).every(s=>s.cap===0),'normale Etagen ohne Limit (wie bisher)');
  ok(s11&&s11.team.split(',')[4]==String(await pg.evaluate(()=>__ae.save.bench)),'Teamwechsel am Checkpoint gilt ab Etage 11');ok(s11&&s11.gx[1]>1,'Ausrüstungswechsel am Checkpoint wirkt ab Etage 11 (Heilung ×'+(s11&&s11.gx[1])+')');
  /* Boss-Etage: lange kämpfen, kein Abbruch */
  const bad10=await pg.evaluate(()=>{closeModal();const S=__ae.save;S.twr.best=11;return TOWER.canStart(S.twr,10)});ok(!bad10,'Boss-Etage 10 ist nach Bestwert 11 kein Einstieg (kein Boss-Farmen über Direkteinstieg)');
  await pg.evaluate(()=>{const S=__ae.save;S.twr=TOWER.migrate(null,9);runTower(10)});await pg.clock.runFor(300);const f10=await pg.evaluate(()=>sd.twF);ok(f10===10,'Boss-Etage 10 startet ab Bestwert 9');
  await pg.evaluate(()=>{window.__tough=()=>{for(const u of heroes){if(u.mhp<1e11){u.mhp=1e12;u.hp=1e12}}for(const f of foes){if(f.mhp<1e11){f.mhp=1e12;f.hp=1e12}}};for(const u of heroes){u.mhp=1e12;u.hp=1e12}for(const f of foes)f.hp=1});
  let L=null;for(let i=0;i<400;i++){await pg.clock.runFor(1500);L=await pg.evaluate(()=>{if(!foes.some(f=>f.boss&&!f.dead)){for(const f of foes)if(!f.dead)f.hp=1}else __tough();return{wave,n:sd.waves.length,turn,ph:phase,boss:foes.some(f=>f.boss)}});if(L.wave===L.n-1&&L.turn>=25)break}
  ok(L&&L.boss&&L.turn>=25&&L.ph!=='end','Boss-Etage läuft über 25 Runden ohne Abbruch ('+JSON.stringify(L)+')');
  /* Meilensteine eines alten Turms abholen */
  const ms=await pg.evaluate(()=>{const S=__ae.save;closeModal();phase='idle';S.twr=TOWER.migrate(null,40);const n0=S.items.length,g0=S.gems;claimTowerMs();return{n:S.items.length-n0,g:S.gems-g0,pend:TOWER.pendingMs(S.twr).length}});
  ok(ms.n===4&&ms.g>0&&ms.pend===0,'Meilensteine abholen: 4 Teile, Juwelen, danach nichts offen');
  /* Ausrüstungs-Ansicht mit allen Stufen */
  const gv=await pg.evaluate(()=>{const S=__ae.save;closeModal();for(let r=1;r<=14;r++)S.items.push(GEAR.make(Object.keys(ITEMS)[r%12],r,400,++S.iu,'frost'));store();show('vGear');
    const tiles=[...document.querySelectorAll('#igrid [data-u]')];document.querySelector('#gchips [data-g=pr]').click();const pr=document.querySelectorAll('#igrid [data-u]').length;
    document.querySelector('#gchips [data-g=leg]').click();const lg=document.querySelectorAll('#igrid [data-u]').length;document.querySelector('#gchips [data-g=alle]').click();
    return{tiles:tiles.length,names:tiles.filter(t=>t.querySelector('.irn')).length,pr,lg,wantPr:S.items.filter(i=>i.r>=10).length,wantLg:S.items.filter(i=>i.r>=5).length,ic:ICACHE.size}});
  ok(gv.names===gv.tiles&&gv.tiles>=14,'Inventar zeigt Stufe und Stufennamen auf jeder Kachel');ok(gv.pr===gv.wantPr&&gv.lg===gv.wantLg,'Filter „Legendär+“ und „Prestige 10–14“');
  ok(errs.length===0,'keine Fehler auf der Seite '+JSON.stringify(errs.slice(0,3)));
  console.log(n+' Prüfungen, '+bad+' Fehler');await b.close();process.exit(bad?1:0)})();
