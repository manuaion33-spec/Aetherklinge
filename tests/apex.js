/* Apex-Teile (4.38, CLAUDE.md §89): Phasenwacht, Ätherturm-Siegel, Feldherren-Krone. Aufruf: node tests/apex.js <www> [port] */
const fs=require('fs'),vm=require('vm'),W=process.argv[2]||'www',PORT=process.argv[3];let ok_=0,bad=0;
const ok=(c,n)=>{if(c){ok_++}else{bad++;console.log('✗ '+n)}};
const sb={console,Math,Object,Array,Number,Date,JSON};vm.createContext(sb);
for(const n of ['data.js','relics.js','gear.js']){try{vm.runInContext(fs.readFileSync(W+'/'+n,'utf8').replace(/\bconst (\w+)=/g,'var $1=').replace(/\blet (\w+)=/g,'var $1='),sb,{filename:n})}catch(e){ok(false,n+' lädt nicht: '+e.message.slice(0,80))}}
const G=sb.GEAR;
ok(!!G,'GEAR geladen');
if(G){
  const T=['ap_wacht','ap_turm','ap_krone'];
  ok(T.every(t=>G.NEW[t]&&G.isApex(t)),'drei Apex-Typen vorhanden und als Apex markiert');
  ok(!G.isApex('atk')&&!G.isApex('rl_tank'),'normale Teile und Relikte sind kein Apex-Typ');
  for(const t of T){const a=G.make(t,14,1,1),b=G.make(t,13,1,2);
    ok(G.fits(4,a),t+' passt in den Apex-Platz');ok(!G.fits(4,b),t+' (13★) passt nicht in den Apex-Platz');
    for(const s of [0,1,2,3])ok(!G.fits(s,a),t+' passt nicht in Platz '+s)}
  ok(G.fits(4,G.make('atk',14,1,3))&&G.fits(0,G.make('atk',14,1,3))&&!G.fits(4,G.make('atk',13,1,3)),'normale Teile: Regeln unverändert');
  ok(G.CAP.ap_wacht===25&&G.CAP.ap_turm===10&&G.CAP.ap_krone===15,'eigene Deckel 25 / 10 / 15');
  ok(G.make('ap_wacht',14,1,1).v<=25&&G.make('ap_wacht',14,1,1).v>0,'Phasenwacht Stufe 1 unter dem Deckel ('+G.make('ap_wacht',14,1,1).v+')');
  ok(G.make('ap_wacht',14,100000,1).v===25,'Phasenwacht erreicht höchstens 25 ('+G.make('ap_wacht',14,100000,1).v+')');
  ok(G.make('ap_turm',14,1,1).v===10&&G.make('ap_turm',14,100000,1).v===10,'Ätherturm-Siegel ist fest bei 10');
  ok(G.make('ap_krone',14,1,1).v===15&&G.make('ap_krone',14,100000,1).v===15,'Feldherren-Krone ist fest bei 15');
  ok(/^Allmächtige Phasenwacht$/.test(G.make('ap_wacht',14,1,1).n)&&/Ätherturm-Siegel/.test(G.make('ap_turm',14,1,1).n)&&/Feldherren-Krone/.test(G.make('ap_krone',14,1,1).n),'Namen');
  /* apexFx */
  ok(G.apexFx([])===G.APX0&&G.apexFx(null)===G.APX0&&G.apexFx([G.make('atk',14,1,1)])===G.APX0,'ohne Apex-Teil: gemeinsames neutrales Objekt');
  {const w=G.make('ap_wacht',14,100000,1),t=G.make('ap_turm',14,1,2),k=G.make('ap_krone',14,1,3),f=G.apexFx([w,t,k]);
   ok(f.pw===.25&&f.tw===10&&f.cr===.15,'apexFx: Deckel 25 % / 10 / 15 % ('+JSON.stringify(f)+')');
   const big={...w,v:999};ok(G.apexFx([big]).pw===.25,'zu großer Wert wird auf 25 % gekürzt');ok(G.apexFx([{...w,v:-5}])===G.APX0,'negativer Wert zählt nicht')}
  /* Platzregel in worn */
  {const t=G.make('ap_turm',14,1,5),get=u=>u===5?t:null;ok(G.worn([5,null,null,null,null],get).length===0,'Apex-Teil in Platz 0 zählt nicht');ok(G.worn([null,null,null,null,5],get).length===1,'Apex-Teil in Platz 4 zählt');
   ok(G.fixEq([null,null,null,null,5],[t])[4]===5&&G.fixEq([5,null,null,null,null],[t])[0]===5,'fixEq lässt die Nummer stehen (worn prüft die Wirkung)')}
  /* Turm-Rechnung */
  ok(G.apexTower(0,10)===0&&G.apexTower(499,10)===0&&G.apexTower(500,10)===1&&G.apexTower(2500,10)===5&&G.apexTower(5000,10)===10&&G.apexTower(6000,10)===10&&G.apexTower(99999,10)===10&&G.apexTower(6000,0)===0,'Turm: +1 % je 500 Ebenen, höchstens 10 (voll ab 5000, also auch ab 6000)');
  /* Würfeln */
  {let seen13=0,seen14=0,i=0;const rnd=()=>{i=(i*7919+104729)%1000003;return(i%10007)/10007};for(let n=0;n<4000;n++){const a=G.rollType(13,rnd),b=G.rollType(14,rnd);if(G.isApex(a))seen13++;if(G.isApex(b))seen14++}
   ok(seen13===0,'unter Stufe 14 fällt kein Apex-Teil');ok(seen14>0,'auf Stufe 14 fallen Apex-Teile ('+seen14+')')}
  ok(G.migrate([{u:1,t:'ap_krone',r:14,L:1,v:15,n:'x'}]).length===1,'Spielstand: Apex-Teil bleibt beim Laden erhalten');
  ok(G.desc(G.make('ap_turm',14,1,1)).includes('500')&&G.desc(G.make('ap_wacht',14,1,1)).includes('Phasen'),'Beschreibungen');
}
const src=n=>fs.readFileSync(W+'/'+n,'utf8');
ok(/phaseMul\*\(1-\(h\.pw\|\|0\)\)/.test(src('game.js')),'bossPhase rechnet den Schutz ein');
ok(/GEAR\.apexTower\(sd\.twF,ax\.tw\)/.test(src('game.js'))&&/sd\.kind==='tower'/.test(src('game.js')),'Turm-Apex nur im Turm (sd.kind)');
ok(/applyAura\(u,B,ldr,ler,td,mult,lax\.cr\?GEAR\.APX\.crown:1,lax\.cr\)/.test(src('game.js')),'Krone wirkt über den Anführer (lax)');
ok(/function applyAura\(u,B,ldr,er,team,mult,am,ac\)/.test(src('abilities.js')),'applyAura mit Kronen-Parametern');
/* Block 2 (§120): Äther-Ausrüstung 15–20 passt in den Apex-Platz, Apex-Teile behalten auf 15–20 ihre Deckel */
ok(G.APEX_R===14&&G.MAXR===20&&G.fits(4,{t:'atk',r:20})&&G.fits(4,{t:'ap_wacht',r:17})&&!G.fits(0,{t:'ap_wacht',r:20}),'Äther-Teile 15–20 passen in den Apex-Platz, Apex-Teile weiter nur dort');
ok(['ap_wacht','ap_turm','ap_krone'].every(t=>G.value(t,20,1e6)<=G.CAP[t]&&G.capOf(t,20)===G.CAP[t]),'Apex-Teile der Stufe 15–20 bleiben bei ihren Deckeln (25/10/15)');
if(!PORT){console.log((bad?'✗ ':'✓ ')+ok_+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0)}
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const TUT={tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1};
  const c=await b.newContext({viewport:{width:360,height:640}}),pg=await c.newPage();const errs=[];pg.on('pageerror',x=>errs.push(x.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(300);
  await pg.evaluate(t=>{const S=__ae.save;S.tut=Object.assign(S.tut||{},t);S.seen=S.seen||{};S.seen['r0.in']=1;closeModal()},TUT);
  await pg.evaluate(()=>{const T=__ae.save.twr;T.best=9;closeModal();runTower(10)});await pg.waitForTimeout(1800);
  /* Hilfen: Teil anlegen / ablegen, Helden neu bauen */
  await pg.evaluate(()=>{window.giveApex=(slotHero,t,L)=>{const S=__ae.save,u=Math.max(0,...S.items.map(x=>x.u|0))+1,it=GEAR.make(t,14,L,u);S.items.push(it);eqOf(S.owned[S.team[slotHero]])[4]=u;return u};
    window.clearApex=()=>{const S=__ae.save;for(const id of S.team){const o=S.owned[id];if(o&&o.eq)o.eq[4]=null}};
    window.rebuild=()=>{makeHeroes();return heroes.map(h=>({atk:h.atk,mhp:h.mhp,pw:h.pw||0}))}});
  const base=await pg.evaluate(()=>{clearApex();return rebuild()});
  ok(base.length>=3&&base.every(x=>x.pw===0),'Ausgangslage ohne Apex-Teil (pw=0)');
  /* Ätherturm-Siegel */
  await pg.evaluate(()=>{clearApex();giveApex(0,'ap_turm',1)});
  for(const [F,p] of [[499,0],[500,.01],[2500,.05],[6000,.10],[9000,.10]]){
    const r=await pg.evaluate(F=>{sd.twF=F;sd.kind='tower';return rebuild()},F);
    ok(Math.abs(r[0].atk/base[0].atk-(1+p))<.002&&Math.abs(r[0].mhp/base[0].mhp-(1+p))<.003,'Turm-Apex Ebene '+F+': ANG und LP +'+Math.round(p*100)+' % ('+(r[0].atk/base[0].atk).toFixed(3)+')');
    ok(r[1].atk===base[1].atk&&r[2].atk===base[2].atk,'andere Helden unverändert (Ebene '+F+')')}
  {const r=await pg.evaluate(()=>{sd.twF=6000;sd.kind='dungeon';return rebuild()});ok(r[0].atk===base[0].atk&&r[0].mhp===base[0].mhp,'außerhalb des Turms keine Wirkung')}
  /* Phasenwacht */
  await pg.evaluate(()=>{clearApex();giveApex(0,'ap_wacht',100000);sd.kind='tower'});
  {const r=await pg.evaluate(()=>{const x=rebuild();return{pw:x.map(h=>h.pw)}});ok(r.pw[0]===.25&&r.pw[1]===0,'Phasenwacht: 25 % nur beim Träger ('+r.pw+')')}
  {const r=await pg.evaluate(async()=>{
    const hit=async(pw)=>{makeHeroes();const f=foes.find(x=>x.boss)||foes[0];f.type='vaelgor';f.hp=f.mhp;heroes.forEach(h=>{h.dead=false;h.mhp=1e9;h.hp=1e9;h.eva=0;h.st.shld=0;h.guard=0;h.pw=pw});
      const r0=Math.random;Math.random=()=>.01;try{await bossPhase(f,0)}finally{Math.random=r0}return 1e9-heroes[0].hp};
    const a=await hit(0),b=await hit(.25);return{a,b}});
   ok(r.a>0&&Math.abs(r.b/r.a-.75)<.03,'Phasen-Angriff: Schaden mit Wacht ≈ 75 % des normalen ('+(r.b/r.a).toFixed(3)+')')}
  /* Feldherren-Krone: reiner Kern */
  {const r=await pg.evaluate(()=>{const mk=()=>({atk:100,mhp:100,def:100,gm:1,crit:0,gauge:0,dead:false,hp:100});let best=null;
    for(const L of HEROES){for(const B of HEROES){const u0=mk(),u1=mk(),T=[L,B];ABIL.applyAura(u0,B,L,L.r,T,1);ABIL.applyAura(u1,B,L,L.r,T,1,1.1,.15);
      const d0=u0.atk/100-1,d1=u1.atk/100-1;if(d0>.05&&d0<.4&&!best)best={d0,d1,same:u0.atk===u1.atk,cap:.8}}}
    const u2=mk(),u3=mk();return{best}});
   ok(!!r.best,'Kern: ein Anführer mit ANG-Aura gefunden');
   if(r.best){ok(r.best.d1>r.best.d0&&r.best.d1-r.best.d0<=.15+1e-9,'Krone erhöht die Aura, Zusatz ≤ 15 % ('+r.best.d0.toFixed(3)+' → '+r.best.d1.toFixed(3)+')');ok(Math.abs((r.best.d1-r.best.d0)-.1*r.best.d0)<.001,'Zusatz = 10 % des Bonus (×1,1)')}}
  {const r=await pg.evaluate(()=>{const mk=()=>({atk:100,mhp:100,def:100,gm:1,crit:0,gauge:0,dead:false,hp:100});let n=0,over=0;
    for(const L of HEROES.slice(0,60)){for(const B of HEROES.slice(0,60)){const u0=mk(),u1=mk(),T=[L,B];ABIL.applyAura(u0,B,L,L.r,T,1);ABIL.applyAura(u1,B,L,L.r,T,1,1.1,.15);
      if(u1.atk<u0.atk-1e-9)n++;if(u1.atk/100-1>.8+1e-9||u1.mhp/100-1>.8+1e-9)over++}}return{n,over}});
   ok(r.n===0,'Krone macht nie schwächer');ok(r.over===0,'bestehender Anführer-Deckel (80 %) bleibt auch mit Krone erhalten')}
  /* Feldherren-Krone im Spiel: nur beim Anführer */
  {const r=await pg.evaluate(()=>{clearApex();const b0=rebuild().map(x=>x.atk),b0h=rebuild().map(x=>x.mhp);giveApex(1,'ap_krone',1);const nl=rebuild().map(x=>x.atk);clearApex();giveApex(0,'ap_krone',1);const ld=rebuild().map(x=>x.atk);return{b0,nl,ld}});
   ok(r.nl.every((v,i)=>v===r.b0[i]),'Krone bei einem Nicht-Anführer: keine Wirkung');
   ok(r.ld.every((v,i)=>v>=r.b0[i]),'Krone beim Anführer: kein Held wird schwächer')}
  ok(errs.length===0,'keine Seitenfehler '+errs.join('|').slice(0,160));
  await b.close();console.log((bad?'✗ ':'✓ ')+ok_+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0)})().catch(e=>{console.log('✗ '+e.message);process.exit(1)});
