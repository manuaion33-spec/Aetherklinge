/* Tests für die Klasse Fluchweber (ab Patch 4.3): 8. Rolle mit 4 Helden (ids 28–31), Waffe „Puppenstab“ (puppenstab), Flüche, Begleiter-Puppe (Schild),
   Ultra-Bonus gegen Verfluchte (spec.ult), eigene Anführerfähigkeit, Pool, Stufen 1–14, Sprites (ÜBERGANGSLÖSUNG), alte Spielstände. Siehe CLAUDE.md §44.
   Aufruf: node tests/fluchweber.js <www-Ordner> [Port]   – ohne Port nur Daten und Quelltext, mit Port auch echte Kämpfe. */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3];
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const ctx={console,Math,JSON,Object,Array,Set,Map,Int16Array,Uint8Array,Float32Array};vm.createContext(ctx);
for(const f of['data.js','abilities.js','rates.js','sonder.js','modes.js','roster.js','heldsprites.js'])vm.runInContext(rd(f)+'\n',ctx,{filename:f});
vm.runInContext('this.X={HEROES,RST,ABIL,HSD,WEAP0,WK,ROLE,ROLEN,gatePool,MODES}',ctx);
const {HEROES:H,RST,ABIL,HSD,WEAP0,WK,ROLE,ROLEN,gatePool,MODES}=ctx.X;
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const FL=H.filter(h=>h.role==='flu'),by=nm=>H.find(h=>h.name===nm);

console.log('1) Klasse, Waffe, Rolle');
ok(FL.length===4&&FL.every((h,i)=>h.id===28+i),'genau 4 Fluchweber, ids 28–31');
ok(RST.GROUPS.length===10&&RST.GROUPS[7].k==='fluchweber'&&RST.groupOf(FL[0])===RST.GROUPS[7],'8. Rolle „Fluchweber“, byGroup/groupOf stimmen');
ok(FL.every(h=>h.w==='puppenstab'&&h.grp==='fluchweber'&&WK.puppenstab&&WK.puppenstab.n==='Puppenstab'),'Waffe Puppenstab (puppenstab)');
ok(WEAP0.length===13&&!WEAP0.some(w=>w.k==='puppenstab'||w.k==='flasche'),'WEAP0 bleibt bei den 13 Ur-Waffen (alte Spielstände gleich)');
ok(ROLE.flu&&ROLEN.flu==='Fluchweber','Rolle in ROLE/ROLEN eingetragen');
ok(new Set(FL.map(h=>h.el)).size===4&&['schatten','seuche','frost','zeit'].every(e=>FL.some(h=>h.el===e)),'vier verschiedene Elemente (Schatten, Seuche, Frost, Zeit)');
ok(new Set(FL.map(h=>ABIL.patOf(h).n)).size===4,'vier verschiedene Muster ('+FL.map(h=>ABIL.patOf(h).n).join(', ')+')');

console.log('2) Flüche und Puppe als Bausteine');
{const st=h=>JSON.stringify(ABIL.patOf(h).steps);
 ok(/"k":"fluch"/.test(st(by('Sibylla')))&&/"to":"foeAll"/.test(st(by('Sibylla'))),'Sibylla: Flächenfluch auf alle Gegner');
 ok(/"k":"gift"/.test(st(by('Tamsin')))&&/"hits"/.test(st(by('Tamsin'))),'Tamsin: mehrere Fadenstiche mit Gift');
 ok(/"k":"fluch"/.test(st(by('Kalder')))&&/"k":"@el"/.test(st(by('Kalder'))),'Kalder: Fluch plus Elementstatus auf einem Ziel');
 ok(/"op":"shield"/.test(st(by('Vireth')))&&/"k":"shld"/.test(st(by('Vireth')))&&/"k":"fluch"/.test(st(by('Vireth'))),'Vireth: Puppe als Schild und Fluch auf alle Gegner')}
ok(FL.every(h=>{const sp=ABIL.isShow(h);return sp}),'alle vier haben eine eigene Fähigkeitsbeschreibung (Show-Spec)');

console.log('3) Ultra-Bonus gegen Verfluchte (Daten, nicht Sonderfall)');
{const mk=(st)=>({c:null,t:{st},heroes:[],foes:[],turn:1,chain:0,mult:1,rnd:()=>0});
 for(const h of FL){const a=ABIL.ultBonus(h,{...mk({}),c:h}),b=ABIL.ultBonus(h,{...mk({fluch:2,gift:2}),c:h});
   ok(a===0||h.name==='Tamsin'&&a===0,h.name+': ohne Fluch kein Ultra-Bonus ('+a+')');ok(b>a&&b<=1.2,h.name+': mit Fluch größer ('+b+') und gedeckelt')}
 ok(H.filter(h=>h.role!=='flu').every(h=>ABIL.ultBonus(h,{...mk({fluch:2}),c:h})===0),'alle anderen Helden: Ultra-Bonus 0 (Verhalten unverändert)')
 /* Patch 4.5: fester Deckel (+100 %) */
 ok(ABIL.LIM.ultMax===1,'Ultra-Bonus: Deckel +100 % in LIM.ultMax');
 ok(ABIL.ultCap(.7)===.7&&ABIL.ultCap(1)===1&&ABIL.ultCap(1.35)===1&&ABIL.ultCap(9)===1&&ABIL.ultCap(-.2)===0,'ultCap: unter dem Deckel unverändert, darüber auf 1, nie negativ');
 {const src=rd('roster.js').split('Zeile 8:')[1],mx=[...src.matchAll(/ult:\{bonus:\[([^\]]*)\]/g)].map(m=>[...m[1].matchAll(/k:([\d.]+)/g)].reduce((a,x)=>a+ +x[1],0));
  ok(mx.length===18&&mx.every(v=>v<=ABIL.LIM.ultMax),'alle 18 Ultras ab Zeile 8 (4 Fluchweber, 4 Berserker, 4 Abyss-Magier, 5 Pack-Helden mit Ultra-Bonus, Jin) liegen unter dem Deckel (größte Summe '+Math.max(...mx).toFixed(2)+')');
  ok(Math.max(...mx)<=.8+1e-9,'höchster möglicher Ultra-Bonus heute +80 % (Berserker, Abyss-Magier) – der Deckel greift nur bei künftigen Änderungen')}}
ok(!/puppenstab|fluchweber/i.test(rd('game.js')),'keine Sonderfälle für den Fluchweber in game.js (alles über Bausteine)');

console.log('4) Anführer');
ok(new Set(FL.map(h=>h.leadN)).size===4&&H.every(h=>h.leadN),'Anführer-Namen eindeutig und für alle '+H.length+' vorhanden');
for(const h of FL){const L=ABIL.leadOf(h);ok(L.length>=3&&L.some(b=>b.to&&b.to.role==='flu')&&L.some(b=>b.to&&b.to.el===h.el),h.name+': Team-Basis + Bonus für Fluchweber + Bonus für das eigene Element')}

console.log('5) Pool, Lexikon, Stufen');
{const P=gatePool();ok(P.length===46&&FL.every(h=>P.includes(h)),'Das eine Tor zieht aus 46 Helden, Fluchweber inklusive')}
ok(MODES.NSTD===46,'Lexikon zählt 46');

console.log('6) Sprites (ÜBERGANGSLÖSUNG)');
ok(HSD.n===36&&HSD.list.length===36,'36 Sprite-Einträge im Bogen-Register (die 4 Abyss-Magier kommen über HSDX)');
for(let i=28;i<32;i++){const m=HSD.list[i],f=path.join(dir,m.f);
  ok(m.f==='img/hero/hero_'+String(i+1).padStart(2,'0')+'.webp'&&fs.existsSync(f),'hero_'+(i+1)+': Datei vorhanden');
  const b=fs.readFileSync(f);ok(b.toString('ascii',8,12)==='WEBP'&&b.toString('ascii',12,16)==='VP8L'||b.toString('ascii',12,16)==='VP8X','hero_'+(i+1)+': WebP');
  ok(m.row===8&&m.col===i-27&&m.neck>.2&&m.neck<.8&&m.bh>100&&m.cy>30&&m.src>=1&&m.src<=24,'hero_'+(i+1)+': Zeile 8, Maße von Basis-Held '+m.src)}
ok(fs.existsSync(path.join(dir,'..','tools','fluchweber.py')),'Werkzeug tools/fluchweber.py vorhanden');
{const T=fs.readFileSync(path.join(dir,'..','tools','fluchweber.py'),'utf8');ok(/ÜBERGANGSLÖSUNG/.test(T),'Werkzeug kennzeichnet die Sprites als Übergangslösung')}
{const C=fs.readFileSync(path.join(dir,'..','CLAUDE.md'),'utf8');ok(/Übergangslösung/i.test(C.slice(C.indexOf('## 44'))),'CLAUDE.md §44 kennzeichnet die Sprites als Übergangslösung')}
{const G=rd('guard.js');ok(/\['Helden-Sprites',\(\)=>HSPR\.IMG,\d+,40\]/.test(G),'Sprite-Speicher in guard.js mit 40 Pflicht-Einträgen angemeldet (guard.js unverändert; 36 aus dem Bogen, 10 abgeleitet)')}

console.log('7) Alte Spielstände');
{const s={owned:{3:{lv:30,xp:0,aw:0,at:1},500:{lv:12,xp:0,aw:0,at:2}},team:[3,500],gems:5,gold:1,dust:0,ess:0};
 const r=RST.migrate(s);ok(r&&Object.keys(s.owned).every(k=>+k<32),'Umwandlung bleibt innerhalb 0–31, keine neuen Ids nötig');
 ok(RST.VER===1||RST.VER>=1,'Migrations-Version unverändert lesbar')}

if(!PORT){console.log(`${n} Prüfungen, ${bad} Fehler (ohne Browser)`);process.exit(bad?1:0)}

/* 8) Browser: echte Kämpfe mit allen vier Fluchwebern */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:412,height:860}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(1500);
  const r=await pg.evaluate(async()=>{if(typeof endStory==='function')try{endStory()}catch(e){}save.tut=new Proxy({},{get:()=>1});save.opt.spd=50;
    const W=ms=>new Promise(z=>setTimeout(z,ms)),out={};
    for(const h of HEROES)save.owned[h.id]={lv:60,xp:0,aw:0,at:h.id,ev:9,kl:5};
    save.team=[28,29,30,31,0];
    const sd=customStage({L:20,el:'glut',kind:'test',title:'Test',n:1,waves:[[{t:'golem',el:'erde'},{t:'golem',el:'hain'},{t:'golem',el:'flut'}]],music:'battle'});startBattle(sd);await W(500);
    const U=id=>heroes.find(h=>h.id===id),reset=()=>{for(const f of foes){f.dead=false;f.hp=f.mhp=1e7;f.st={}}for(const x of heroes){x.hp=Math.round(x.mhp*.4);x.dead=false;x.fx=[]}},
      act=async u=>{reset();const f0=foes.reduce((s,f)=>s+f.hp,0);await doArt(u,false);
      return{f0,f1:foes.reduce((s,f)=>s+f.hp,0),foes:foes.map(f=>Object.keys(f.st||{}).filter(k=>f.st[k]>0)),heroSt:heroes.map(x=>Object.keys(x.st||{}).filter(k=>x.st[k]>0)),sh:heroes.map(x=>x.shield||0)}};
    out.sib=await act(U(28));out.tam=await act(U(29));out.kal=await act(U(30));out.vir=await act(U(31));
    /* Ultra: Schaden auf verfluchte Gegner größer als auf unverfluchte */
    const ult=async cursed=>{reset();for(const f of foes)f.st=cursed?{fluch:3}:{};const f0=foes.reduce((s,f)=>s+f.hp,0);const u=U(28);u.gauge=u.mg=999;await doUlt(u);return f0-foes.reduce((s,f)=>s+f.hp,0)};
    out.ultPlain=await ult(false);out.ultCursed=await ult(true);out.alive=heroes.every(x=>!x.dead);
    return out});
  ok(r.sib.f1<r.sib.f0&&r.sib.foes.every(s=>s.includes('fluch')),'Sibylla im Kampf: Schaden und Fluch auf allen Gegnern ('+r.sib.foes.map(x=>x.join('+')).join(' | ')+')');
  ok(r.tam.f1<r.tam.f0&&r.tam.foes.some(s=>s.includes('gift')),'Tamsin im Kampf: Fadenstiche vergiften ('+r.tam.foes.map(x=>x.join('+')).join(' | ')+')');
  ok(r.kal.f1<r.kal.f0&&r.kal.foes.some(s=>s.includes('fluch')),'Kalder im Kampf: Fluch auf dem Ziel ('+r.kal.foes.map(x=>x.join('+')).join(' | ')+')');
  ok(r.vir.foes.every(s=>s.includes('fluch'))&&(r.vir.heroSt.some(s=>s.includes('shld')||s.includes('kont'))||r.vir.sh.some(v=>v>0)),'Vireth im Kampf: Puppe schützt das Team, alle Gegner verflucht ('+r.vir.heroSt.map(x=>x.join('+')).join(' | ')+')');
  ok(r.ultCursed>r.ultPlain*1.2,'Ultra (Geisterdrache) trifft Verfluchte deutlich härter ('+r.ultPlain+' → '+r.ultCursed+')');
  ok(r.alive,'Team bleibt unversehrt');
  ok(!errs.length,'keine Seitenfehler '+errs.slice(0,3).join(' | '));
  console.log(`${n} Prüfungen, ${bad} Fehler`);await b.close();process.exit(bad?1:0)})();
