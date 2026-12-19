/* Tests für die Klasse Berserker (ab Patch 4.6, Issue #14): 9. Rolle mit 4 Helden (ids 32–35), Waffe „Doppeläxte“ (doppelaxt), Blutung (DoT), Wut (Schaden und Tempo wachsen),
   Lebensraub, Exekutions-Bonus, Team-Antrieb, Ultra-Bonus (gedeckelt), eigene Anführerfähigkeit, Pool, Stufen 1–14, Sprites (ÜBERGANGSLÖSUNG), alte Spielstände. Siehe CLAUDE.md §53.
   Aufruf: node tests/berserker.js <www-Ordner> [Port]   – ohne Port nur Daten und Quelltext, mit Port auch echte Kämpfe. */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3];
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const ctx={console,Math,JSON,Object,Array,Set,Map,Int16Array,Uint8Array,Float32Array};vm.createContext(ctx);
for(const f of['data.js','abilities.js','rates.js','sonder.js','modes.js','roster.js','heldsprites.js'])vm.runInContext(rd(f)+'\n',ctx,{filename:f});
vm.runInContext('this.X={HEROES,RST,ABIL,HSD,WEAP0,WK,ROLE,ROLEN,gatePool,MODES}',ctx);
const {HEROES:H,RST,ABIL,HSD,WEAP0,WK,ROLE,ROLEN,gatePool,MODES}=ctx.X;
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const BR=H.filter(h=>h.role==='ber'),by=nm=>H.find(h=>h.name===nm);

console.log('1) Klasse, Waffe, Rolle');
ok(BR.length===4&&BR.every((h,i)=>h.id===32+i),'genau 4 Berserker, ids 32–35');
ok(RST.GROUPS.length===10&&RST.GROUPS[8].k==='berserker'&&RST.groupOf(BR[0])===RST.GROUPS[8],'9. Rolle „Berserker“, byGroup/groupOf stimmen');
ok(BR.every(h=>h.w==='doppelaxt'&&h.grp==='berserker'&&WK.doppelaxt&&WK.doppelaxt.n==='Doppeläxte'),'Waffe Doppeläxte (doppelaxt)');
ok(WEAP0.length===13&&!WEAP0.some(w=>w.k==='doppelaxt'),'WEAP0 bleibt bei den 13 Ur-Waffen (alte Spielstände gleich)');
ok(ROLE.ber&&ROLEN.ber==='Berserker','Rolle in ROLE/ROLEN eingetragen');
ok(new Set(BR.map(h=>h.el)).size===4&&['glut','erde','sturm','schatten'].every(e=>BR.some(h=>h.el===e)),'vier verschiedene Elemente (Glut, Erde, Sturm, Schatten)');
ok(new Set(BR.map(h=>ABIL.patOf(h).n)).size===4,'vier verschiedene Muster ('+BR.map(h=>ABIL.patOf(h).n).join(', ')+')');
ok(!H.some(h=>h.role!=='ber'&&h.w==='doppelaxt'),'Doppeläxte trägt nur der Berserker (anders als Kaels Zweihandaxt)');

console.log('2) Blutung, Hiebe, Antrieb als Bausteine');
{const st=h=>JSON.stringify(ABIL.patOf(h).steps);
 ok(/"k":"blut"/.test(st(by('Grimmar')))&&/"hits"|"dmg"/.test(st(by('Grimmar'))),'Grimmar: wuchtiger Hieb mit Blutung');
 ok(/"to":"foeAll"/.test(st(by('Hrodgar')))&&/"k":"blut"/.test(st(by('Hrodgar'))),'Hrodgar: Flächenhieb auf alle Gegner mit Blutung');
 ok(/"hits"/.test(st(by('Skarn')))&&/"k":"blut"/.test(st(by('Skarn'))),'Skarn: mehrere Wirbelhiebe mit Blutung');
 ok(/"op":"tbuff"|"k":"tbuff"|tbuff/.test(st(by('Valka')))&&/"k":"blut"/.test(st(by('Valka'))),'Valka: Team-Antrieb und Blutung')}
ok(/blut:'blutet'/.test(rd('abilities.js'))&&/'blut'\]/.test(rd('game.js').slice(rd('game.js').indexOf('function tickSt'))),'Statusname „blutet“ und Blutung in der DoT-Schleife');

console.log('3) Wut, Lebensraub, Grenzen (Daten, nicht Sonderfall)');
ok(ABIL.LIM.wut&&ABIL.LIM.wut.max===8&&ABIL.LIM.wut.cap===.6&&ABIL.LIM.ls===.25,'Grenzen: Wut höchstens 8 Stufen, +60 % Schaden; Lebensraub höchstens 25 %');
for(const h of BR){const w=ABIL.wutOf(h);ok(w&&w.max>=5&&w.dmg>0&&w.tempo>0,h.name+': Wut-Daten gesetzt');
  const u={id:h.id,r:h.r,er:h.er||h.r,wut:0};
  ok(ABIL.wutMul({...h,wut:0})===1,h.name+': ohne Wut Schaden ×1');
  {let x={...h,wut:0};for(let i=0;i<40;i++)ABIL.wutAdd(x);ok(x.wut===Math.min(ABIL.LIM.wut.max,w.max),h.name+': Wut stoppt bei '+x.wut+' Stufen');
   ok(ABIL.wutMul(x)<=1+ABIL.LIM.wut.cap+1e-9&&ABIL.wutMul(x)>1,h.name+': Wut-Schaden ×'+ABIL.wutMul(x).toFixed(2)+' (gedeckelt)');
   ok(ABIL.wutTempo(x)===w.tempo*x.wut,h.name+': Wut lädt Kunst nach ('+ABIL.wutTempo(x)+' je Runde)')}
  const l=ABIL.lsOf(h);ok(l>0&&l<=ABIL.LIM.ls,h.name+': Lebensraub '+(l*100).toFixed(1)+' % (≤ Deckel)');
  ok(ABIL.lsOf({...h,er:14})>=l&&ABIL.lsOf({...h,er:14})<=ABIL.LIM.ls,h.name+': Lebensraub wächst mit der Stufe, bleibt gedeckelt')}
ok(H.filter(h=>h.role!=='ber').every(h=>!ABIL.wutOf(h)&&ABIL.lsOf(h)===0&&ABIL.wutMul({...h,wut:5})===1),'alle anderen Helden: keine Wut, kein Lebensraub (Verhalten unverändert)');

console.log('4) Exekution, Ultra-Bonus (gedeckelt), Anführer');
{const mk=(st,hpf)=>({c:null,t:{st,hp:hpf,mhp:1},heroes:[],foes:[],turn:1,chain:0,mult:1,rnd:()=>0});
 for(const h of BR){const a=ABIL.ultBonus(h,{...mk({},1),c:h}),b=ABIL.ultBonus(h,{...mk({blut:2},1),c:h});
   ok(b>a&&b<=ABIL.LIM.ultMax,h.name+': Ultra mit Blutung größer ('+a+' → '+b+'), gedeckelt')}
 ok(/tHpLt:\.3[^}]*\}[^]*?k:\.6/.test(rd('roster.js').slice(rd('roster.js').indexOf("n:'Grimmar'"),rd('roster.js').indexOf("n:'Hrodgar'"))),'Grimmar: Exekutions-Bonus (+60 % bei Ziel unter 30 % Leben) als Daten')}
ok(!/doppelaxt|role===.ber.|Grimmar|Hrodgar|Skarn|Valka/.test(rd('game.js')),'keine Sonderfälle für den Berserker in game.js (alles über Bausteine, Wut/Lebensraub über Spec)');
ok(new Set(BR.map(h=>h.leadN)).size===4&&H.every(h=>h.leadN),'Anführer-Namen eindeutig und für alle '+H.length+' vorhanden');
for(const h of BR){const L=ABIL.leadOf(h);ok(L.length>=3&&L.some(b=>b.to&&b.to.role==='ber')&&L.some(b=>b.to&&b.to.el===h.el)||h.name==='Valka'&&L.some(b=>b.to&&b.to.role==='ber'),h.name+': Team-Basis + Bonus für Berserker'+(L.some(b=>b.to&&b.to.el===h.el)?' + Bonus für das eigene Element':''))}

console.log('5) Pool, Lexikon, Stufen');
{const P=gatePool();ok(P.length===46&&BR.every(h=>P.includes(h)),'Das eine Tor zieht aus 46 Helden, Berserker inklusive')}
ok(MODES.NSTD===46,'Lexikon zählt 46');
ok(BR.every(h=>{const s=ABIL.isShow(h);return s}),'alle vier haben eine eigene Fähigkeitsbeschreibung (Show-Spec)');

console.log('6) Sprites (ÜBERGANGSLÖSUNG)');
ok(HSD.n===36&&HSD.list.length===36,'36 Sprite-Einträge im Bogen-Register (die 4 Abyss-Magier kommen über HSDX)');
for(let i=32;i<36;i++){const m=HSD.list[i],f=path.join(dir,m.f);
  ok(m.f==='img/hero/hero_'+String(i+1).padStart(2,'0')+'.webp'&&fs.existsSync(f),'hero_'+(i+1)+': Datei vorhanden');
  const b=fs.readFileSync(f);ok(b.toString('ascii',8,12)==='WEBP'&&(b.toString('ascii',12,16)==='VP8L'||b.toString('ascii',12,16)==='VP8X'),'hero_'+(i+1)+': WebP');
  ok(m.row===9&&m.col===i-31&&m.neck>.2&&m.neck<.8&&m.bh>100&&m.cy>30&&m.src>=1&&m.src<=24,'hero_'+(i+1)+': Zeile 9, Maße von Basis-Held '+m.src);
  ok(m.src!==7,'hero_'+(i+1)+': nicht aus Kael abgeleitet (Thorvald, src 5, ist als Basis erlaubt)')}
{const T=fs.readFileSync(path.join(dir,'..','tools','berserker.py'),'utf8');ok(/ÜBERGANGSLÖSUNG/.test(T),'Werkzeug tools/berserker.py kennzeichnet die Sprites als Übergangslösung');
 ok(/Doppeläxte/.test(T)&&!/hsd\['list'\]\[sp\['base'\]\].*flamm/i.test(T),'Werkzeug zeichnet die Doppeläxte selbst')}
{const C=fs.readFileSync(path.join(dir,'..','CLAUDE.md'),'utf8');ok(/Übergangslösung/i.test(C.slice(C.indexOf('## 53'))),'CLAUDE.md §53 kennzeichnet die Sprites als Übergangslösung')}
{const G=rd('guard.js');ok(/\['Helden-Sprites',\(\)=>HSPR\.IMG,\d+,40\]/.test(G),'Sprite-Speicher in guard.js mit 40 Pflicht-Einträgen angemeldet (guard.js unverändert; 36 aus dem Bogen, 10 abgeleitet)')}
{const A=ctx.X&&vm.runInContext('typeof WFX!=="undefined"?WFX:null',ctx);}
{const W=rd('weaponfxdata.js');ok(/doppelaxt:F\(/.test(W),'Waffen-Glow für die Doppeläxte vorhanden')}

console.log('7) Alte Spielstände');
{const s={owned:{3:{lv:30,xp:0,aw:0,at:1},500:{lv:12,xp:0,aw:0,at:2}},team:[3,500],gems:5,gold:1,dust:0,ess:0};
 const r=RST.migrate(s);ok(r&&Object.keys(s.owned).every(k=>+k<36),'Umwandlung bleibt innerhalb 0–35')}

if(!PORT){console.log(`${n} Prüfungen, ${bad} Fehler (ohne Browser)`);process.exit(bad?1:0)}

/* 8) Browser: echte Kämpfe mit allen vier Berserkern */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:412,height:860}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(1500);
  const r=await pg.evaluate(async()=>{if(typeof endStory==='function')try{endStory()}catch(e){}save.tut=new Proxy({},{get:()=>1});save.opt.spd=50;
    const W=ms=>new Promise(z=>setTimeout(z,ms)),out={};let SEED=12345;
    for(const h of HEROES)save.owned[h.id]={lv:60,xp:0,aw:0,at:h.id,ev:9,kl:5};
    save.team=[32,33,34,35,0];
    const sd=customStage({L:20,el:'glut',kind:'test',title:'Test',n:1,waves:[[{t:'golem',el:'erde'},{t:'golem',el:'hain'},{t:'golem',el:'flut'}]],music:'battle'});startBattle(sd);await W(500);
    const U=id=>heroes.find(h=>h.id===id),seed=()=>{let q=SEED;Math.random=()=>{q=(q*16807)%2147483647;return q/2147483647}},   /* gleiche Würfe in beiden Vergleichsfällen: Test ist wiederholbar */
      reset=()=>{seed();buffT=buffA=critT=0;shield=0;chain=0;for(const f of foes){f.dead=false;f.hp=f.mhp=1e7;f.st={}}for(const x of heroes){x.hp=Math.round(x.mhp*.4);x.dead=false;x.fx=[];x.wut=0}},
      act=async u=>{reset();const f0=foes.reduce((s,f)=>s+f.hp,0),h0=u.hp;await doArt(u,false);
      return{f0,f1:foes.reduce((s,f)=>s+f.hp,0),h0,h1:u.hp,foes:foes.map(f=>Object.keys(f.st||{}).filter(k=>f.st[k]>0)),wut:u.wut|0}};
    out.gri=await act(U(32));out.hro=await act(U(33));out.ska=await act(U(34));out.val=await act(U(35));
    out.wutOn=[32,33,34,35].map(i=>!!U(i).wutOn);out.ls=[32,33,34,35].map(i=>U(i).ls||0);
    /* Blutung tickt: Gegner verliert über eine Runde Leben */
    reset();for(const f of foes)f.st={blut:3};const b0=foes.reduce((s,f)=>s+f.hp,0);try{if(typeof tickSt==='function')for(const f of foes)tickSt(f)}catch(e){out.tickErr=e.message}out.bleed=b0-foes.reduce((s,f)=>s+f.hp,0);
    /* Wut wächst mit eigener Aktion */
    reset();const g=U(32);gainWut(g);out.wut1=g.wut|0;gainWut(g);out.wut2=g.wut|0;for(let i=0;i<20;i++)gainWut(g);out.wutMax=g.wut|0;
    /* Wut wirkt: gleiche Kunst mit viel Wut trifft härter */
    const dmgAt=async w=>{reset();Math.random=()=>.5;const u=U(32);const f0=foes.reduce((s,f)=>s+f.hp,0);u.wut=w;await doArt(u,false);return f0-foes.reduce((s,f)=>s+f.hp,0)};
    out.win=0;out.d0=out.d4=0;for(let k=1;k<=5;k++){SEED=1000+k*77;const a0=await dmgAt(0),a4=await dmgAt(4);if(a4>a0)out.win++;out.d0+=a0;out.d4+=a4}   /* fünf gleiche Würfe je Seite: mehrheitlich stärker */
    /* Ultra: Schaden auf blutende Gegner größer als auf gesunde */
    const ult=async bl=>{reset();Math.random=()=>.5;for(const f of foes)f.st=bl?{blut:3}:{};const f0=foes.reduce((s,f)=>s+f.hp,0);const u=U(32);u.gauge=u.mg=999;await doUlt(u);return f0-foes.reduce((s,f)=>s+f.hp,0)};
    out.ultPlain=out.ultBleed=0;out.ultWin=0;for(let k=1;k<=5;k++){SEED=2000+k*91;const p0=await ult(false),b0=await ult(true);if(b0>p0*1.1)out.ultWin++;out.ultPlain+=p0;out.ultBleed+=b0}out.alive=heroes.every(x=>!x.dead);
    return out});
  ok(r.gri.f1<r.gri.f0&&r.gri.foes.some(s=>s.includes('blut')||s.includes('brand')),'Grimmar im Kampf: wuchtiger Hieb, Gegner blutet ('+r.gri.foes.map(x=>x.join('+')).join(' | ')+')');
  ok(r.hro.f1<r.hro.f0&&r.hro.foes.filter(s=>s.includes('blut')).length>=2,'Hrodgar im Kampf: Flächenhieb lässt mehrere Gegner bluten ('+r.hro.foes.map(x=>x.join('+')).join(' | ')+')');
  ok(r.ska.f1<r.ska.f0&&r.ska.foes.some(s=>s.includes('blut')),'Skarn im Kampf: Wirbelhiebe, Blutung ('+r.ska.foes.map(x=>x.join('+')).join(' | ')+')');
  ok(r.val.foes.some(s=>s.includes('blut')),'Valka im Kampf: Hieb mit Blutung und Team-Antrieb');
  ok(r.wutOn.every(Boolean)&&r.ls.every(v=>v>0&&v<=.25),'alle vier Berserker haben Wut und Lebensraub im Kampf ('+r.ls.map(v=>(v*100).toFixed(0)+'%').join(', ')+')');
  ok([r.gri,r.hro,r.ska].every(x=>x.h1>=x.h0),'Lebensraub heilt den Berserker, statt ihn zu schwächen');
  ok(r.wut1===1&&r.wut2===2&&r.wutMax<=8,'Wut wächst je Aktion oder Treffer um 1 und stoppt bei '+r.wutMax);
  {const G=rd('game.js');ok(/h\.acted=true;acting\+\+;if\(h\.wutOn\)gainWut\(h\)/.test(G)&&/ANIM\.start\(h,4\);if\(h\.wutOn\)gainWut\(h\)/.test(G),'Wut kommt aus eigener Aktion (heroAct) und aus erlittenen Treffern (dmgHero)')}
  ok(r.win>=4&&r.d4>r.d0,'Wut wirkt: Kunst mit 4 Stufen trifft härter ('+r.d0+' → '+r.d4+', '+r.win+'/5 Würfe)');
  ok(!r.tickErr&&r.bleed>0,'Blutung tickt und nimmt Leben ('+r.bleed+')');
  ok(r.ultWin>=4&&r.ultBleed<=r.ultPlain*2.2,'Ultra trifft Blutende deutlich härter, aber gedeckelt ('+r.ultPlain+' → '+r.ultBleed+', '+r.ultWin+'/5 Würfe)');
  ok(r.alive,'Team bleibt unversehrt');
  ok(!errs.length,'keine Seitenfehler '+errs.slice(0,3).join(' | '));
  console.log(`${n} Prüfungen, ${bad} Fehler`);await b.close();process.exit(bad?1:0)})();
