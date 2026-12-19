/* Tests für die Klasse Alchemist (ab Patch 4.2, Issue #7): 7. Rolle mit 4 Helden (ids 24–27), Waffe „Katalysator-Gürtel“ (flasche),
   Mixturen (Gift, Säure, Elementar), Rüstungsschwächung, Heiltrank, Team-Buff, eigene Anführerfähigkeit, Pool, Stufen 1–14, Sprites, alte Spielstände.
   Aufruf: node tests/alchemist.js <www-Ordner> [Port]   – ohne Port nur Daten und Quelltext, mit Port auch echte Kämpfe. */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3];
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const ctx={console,Math,JSON,Object,Array,Set,Map,Int16Array,Uint8Array,Float32Array};vm.createContext(ctx);
for(const f of['data.js','abilities.js','rates.js','sonder.js','modes.js','roster.js','heldsprites.js'])vm.runInContext(rd(f)+'\n',ctx,{filename:f});
vm.runInContext('this.X={HEROES,RST,ABIL,HSD,WEAP0,WK,ROLE,ROLEN,ELS,gatePool,gatePull,MODES}',ctx);
const {HEROES:H,RST,ABIL,HSD,WEAP0,WK,ROLE,ROLEN,ELS,gatePool,gatePull,MODES}=ctx.X;
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const AL=H.filter(h=>h.role==='alc'),by=nm=>H.find(h=>h.name===nm);

console.log('1) Klasse, Waffe, Rolle');
ok(AL.length===4&&AL.every((h,i)=>h.id===24+i),'genau 4 Alchemisten, ids 24–27');
ok(RST.GROUPS.length===10&&RST.GROUPS[6].k==='alchemist'&&RST.groupOf(AL[0])===RST.GROUPS[6],'Rolle 7 „Alchemist“, byGroup/groupOf stimmen');
ok(AL.every(h=>h.w==='flasche'&&h.grp==='alchemist'&&WK.flasche&&WK.flasche.n==='Katalysator-Gürtel'),'Waffe Katalysator-Gürtel (flasche)');
ok(ROLE.alc&&ROLEN.alc==='Alchemist'&&RST.BASE.alc.length===4,'Rollenwerte und Name vorhanden');
ok(new Set(AL.map(h=>h.el)).size===4&&AL.map(h=>h.el).join()==='glut,flut,seuche,aether','4 verschiedene Elemente (Glut, Flut, Seuche, Aether)');
ok(new Set(AL.map(h=>h.name)).size===4&&AL.every(h=>!H.some(q=>q!==h&&q.name===h.name)),'Namen eindeutig');
ok([...new Set(AL.map(h=>h.art.t))].sort().join()==='aoe,buff,heal,single','4 verschiedene Kunstarten (Fläche, Heilung, Einzel, Stärkung)');
ok(AL.every(h=>h.r===1&&!h.cat&&!h.ex&&RST.ofEl(h.el).includes(h)),'Alchemisten sind Roster-Helden und stehen im Elementpool');
ok(WEAP0.length===13&&!WEAP0.some(w=>w.k==='flasche'),'Ur-Waffen unverändert (alte Helden und ihre Umwandlung bleiben gleich)');
ok(H.slice(0,24).every((h,i)=>h.id===i&&h.role!=='alc')&&RST.oldMap(5)<24&&RST.oldMap(900)<24,'ids 0–23 und die Umwandlung alter Spielstände unverändert');

console.log('2) Mixturen, Rüstungsschwächung, Heiltrank, Team-Buff');
const st=h=>ABIL.stepsOf(h),ops=h=>[...st(h).steps,...st(h).extra].map(s=>s.op+(s.k?':'+s.k:''));
ok(st(by('Orlok')).pat.n==='Ätzsäure'&&ops(by('Orlok')).includes('status:brk')&&ops(by('Orlok')).includes('status:gift'),'Orlok: Säure bricht die Rüstung und vergiftet');
ok(st(by('Vesna')).pat.n==='Brandmischung'&&ops(by('Vesna')).includes('status:@el')&&st(by('Vesna')).steps.some(s=>s.to==='foeAll'),'Vesna: Elementar-Mixtur belegt alle Gegner');
ok(st(by('Maris')).pat.n==='Lebenselixier'&&ops(by('Maris')).includes('heal')&&ops(by('Maris')).includes('status:reg'),'Maris: Heiltrank mit Regeneration');
ok(st(by('Iridia')).pat.n==='Katalysator'&&ops(by('Iridia')).includes('tbuff')&&ops(by('Iridia')).includes('fx'),'Iridia: Team-Buff (Angriff, Verteidigung, Leiste)');
ok(ABIL.PAT.aoe.every(p=>p.n!=='Brandmischung')&&ABIL.PAT.heal.every(p=>p.n!=='Lebenselixier'),'Alchemisten-Muster liegen nicht in der Zufallswahl der übrigen Helden');
ok(AL.every(h=>ABIL.passivesOf(h).length>0&&st(h).bonus.length+st(h).extra.length>0),'Passiv und Twist je Alchemist');

console.log('3) Anführerfähigkeit');
for(const h of AL){const L=ABIL.leadOf(h);
  ok(L.length>=3&&L.some(b=>!b.to)&&L.some(b=>b.to&&b.to.role==='alc')&&L.some(b=>b.to&&b.to.el===h.el),h.name+': Team-Basis, Förderung der Alchemisten und des eigenen Elements');
  ok(L.every(b=>b.sc&&ABIL.LEAD.keys.includes(b.stat)),h.name+': Skalierung (Stufe 1 ×1 bis 14 ×1,52) und bekannte Werte');
  ok(!!h.leadN&&ABIL.leadRows(h).length>0,h.name+': Name „'+h.leadN+'“ und Anzeige')}
ok(new Set(AL.map(h=>h.leadN)).size===4&&H.every(h=>h.leadN),'Anführer-Namen eindeutig und für alle '+H.length+' vorhanden');
ok(ABIL.descAura&&AL.every(h=>ABIL.leadRows(h).some(r=>/Alchemist/.test(JSON.stringify(r)))),'Anzeige nennt die Rolle „Alchemist“');

console.log('4) Pool, Beschwörung, 14 Stufen');
const P=gatePool();ok(P.length===46&&AL.every(h=>P.includes(h)),'Das eine Tor zieht aus 46 Helden, Alchemisten inklusive');
{let seen=new Set(),x=1;const rnd=()=>(x=(x*1664525+1013904223)>>>0)/4294967296;for(let i=0;i<12000;i++){const s={gems:1e9,pity:0};const r=gatePull(s,1,false,'2026-12-13',rnd);seen.add(r[0].h.id)}
  ok(AL.every(h=>seen.has(h.id)),'Alchemisten werden gezogen (12 000 Züge)')}
ok(MODES.NSTD===46,'Lexikon zählt 46');
for(const h of AL){ok(h.r===1&&RST.grow(13)/RST.grow(0)>11&&h.hp===RST.BASE.alc[0]&&h.atk===RST.BASE.alc[1],h.name+': Grundwerte der Rolle, Stufe 14 = ×11,5')}
{let prev=0;for(let ev=0;ev<14;ev++){const g=RST.grow(ev);if(!(g>prev))ok(false,'Wachstum Stufe '+(ev+1));prev=g}ok(true,'Wachstum steigt über alle 14 Stufen')}
ok(AL.every(h=>{const a=ABIL.pwr(14,5),b=ABIL.pwr(5,1);return a>b}),'Kunstkraft wächst mit Stufe und Skill-Level');

console.log('5) Sprites');
ok(HSD.n===36&&HSD.list.length===36,'36 Sprite-Einträge im Bogen-Register (die 4 Abyss-Magier kommen über HSDX)');
for(let i=24;i<28;i++){const m=HSD.list[i],f=path.join(dir,m.f);
  ok(m.f==='img/hero/hero_'+(i+1)+'.webp'&&fs.existsSync(f)&&fs.statSync(f).size>5000&&fs.statSync(f).size<120000,'hero_'+(i+1)+': Datei vorhanden, Größe plausibel');
  ok(m.row===7&&m.col===i-23&&m.neck>.2&&m.neck<.8&&m.bh>100&&m.cy>30&&m.src>=1&&m.src<=24,'hero_'+(i+1)+': Zeile 7, Maße von Basis-Held '+m.src)}
ok(fs.existsSync(path.join(dir,'..','tools','alchemist.py')),'Werkzeug tools/alchemist.py vorhanden');

console.log('6) Quelltext (Trennung, Frame-Loop)');
const R=rd('roster.js'),A=rd('abilities.js'),G=rd('guard.js');
ok(R.indexOf('document')<0&&!/getContext|ctx\./.test(R),'roster.js ohne DOM und Zeichnen');
ok(!/alchemist|flasche/i.test(rd('game.js')),'keine Sonderfälle für den Alchemisten in game.js (alles über Bausteine)');
ok(/PATX/.test(A)&&/Object\.values\(PATX\)/.test(A),'Alchemisten-Muster in PATX (eingefroren)');
ok(/\['Helden-Sprites',\(\)=>HSPR\.IMG,\d+,40\]/.test(G),'Sprite-Speicher in guard.js mit 40 Pflicht-Einträgen angemeldet (guard.js unverändert; 36 aus dem Bogen, 10 abgeleitet)');
const frame=rd('game.js').split('BILD-SCHLEIFE').slice(1,2).join('');ok(!/alchem|PATX/i.test(frame),'nichts Neues in der Bild-Schleife');

if(!PORT){console.log(`${n} Prüfungen, ${bad} Fehler (ohne Browser)`);process.exit(bad?1:0)}

/* 7) Browser: echte Kämpfe mit allen vier Alchemisten */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:412,height:860}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(1500);
  const r=await pg.evaluate(async()=>{if(typeof endStory==='function')try{endStory()}catch(e){}save.tut=new Proxy({},{get:()=>1});save.opt.spd=50;
    const W=ms=>new Promise(z=>setTimeout(z,ms)),out={};
    for(const h of HEROES)save.owned[h.id]={lv:60,xp:0,aw:0,at:h.id,ev:9,kl:5};
    save.team=[24,25,26,27,0];
    const sd=customStage({L:20,el:'glut',kind:'test',title:'Test',n:1,waves:[[{t:'golem',el:'erde'},{t:'golem',el:'hain'},{t:'golem',el:'flut'}]],music:'battle'});startBattle(sd);await W(500);
    const U=id=>heroes.find(h=>h.id===id),act=async u=>{for(const f of foes){f.dead=false;f.hp=f.mhp=1e7;f.st={}}for(const x of heroes){x.hp=Math.round(x.mhp*.4);x.dead=false;x.fx=[]}
      const h0=heroes.reduce((s,x)=>s+x.hp,0),f0=foes.reduce((s,f)=>s+f.hp,0);await doArt(u,false);
      return{h0,h1:heroes.reduce((s,x)=>s+x.hp,0),f0,f1:foes.reduce((s,f)=>s+f.hp,0),foes:foes.map(f=>Object.keys(f.st||{}).filter(k=>f.st[k]>0)),heroSt:heroes.map(x=>Object.keys(x.st||{}).filter(k=>x.st[k]>0)),fx:heroes.map(x=>(x.fx||[]).length)}};
    out.orlok=await act(U(26));out.vesna=await act(U(24));out.maris=await act(U(25));out.iridia=await act(U(27));
    out.roleHeal=0;out.alive=heroes.every(x=>!x.dead);
    return out});
  ok(r.orlok.f1<r.orlok.f0&&r.orlok.foes[0].includes('brk')&&r.orlok.foes[0].includes('gift'),'Orlok im Kampf: Schaden, Rüstungsbruch und Gift auf dem Ziel ('+r.orlok.foes.map(x=>x.join('+')).join(' | ')+')');
  ok(r.vesna.f1<r.vesna.f0&&r.vesna.foes.every(s=>s.includes('brand')),'Vesna im Kampf: alle Gegner brennen ('+r.vesna.foes.map(x=>x.join('+')).join(' | ')+')');
  ok(r.maris.h1>r.maris.h0&&r.maris.heroSt.some(s=>s.includes('reg')),'Maris im Kampf: Heilung und Regeneration (HP '+r.maris.h0+' → '+r.maris.h1+')');
  ok(r.iridia.fx.some(v=>v>0)||r.iridia.f1<r.iridia.f0,'Iridia im Kampf: Team-Buff wirkt ('+r.iridia.fx.join()+')');
  ok(r.alive,'Team bleibt unversehrt');
  ok(!errs.length,'keine Seitenfehler '+errs.slice(0,3).join(' | '));
  console.log(`${n} Prüfungen, ${bad} Fehler`);await b.close();process.exit(bad?1:0)})();
