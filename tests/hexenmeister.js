/* Tests für die Klasse Hexenmeister (ab Patch 4.7): Rolle hex (ids 20–23, Zauberbuch), Fluch-Stapel als DoT-Multiplikator (Variante B), keine Heiler mehr.
   Aufruf: node tests/hexenmeister.js <www-Ordner> [Port]   – ohne Port nur Daten und Quelltext, mit Port auch echte Kämpfe. Siehe CLAUDE.md §55. */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3];
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const ctx={console,Math,JSON,Object,Array,Set,Map,Int16Array,Uint8Array,Float32Array};vm.createContext(ctx);
for(const f of['data.js','abilities.js','rates.js','sonder.js','modes.js','roster.js','heldsprites.js'])vm.runInContext(rd(f)+'\n',ctx,{filename:f});
vm.runInContext('this.X={HEROES,RST,ABIL,gatePool,ROLE,ROLEN}',ctx);
const {HEROES:H,RST,ABIL,gatePool,ROLE,ROLEN}=ctx.X;
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const HX=H.filter(h=>h.role==='hex'),P=ABIL.POW.curse;

console.log('1) Rolle und Helden');
ok(HX.length===5&&HX.map(h=>h.id).join()==='20,21,22,23,40','fünf Hexenmeister, ids 20–23 (Gruppe 6, Sprites unverändert) und 40 (2er-Pack P1, §108)');
ok(HX.every(h=>h.w==='buch'&&h.art.t!=='heal')&&!H.some(h=>h.role==='sup'),'Zauberbuch, keine Heilkunst und keine Heiler-Rolle mehr');
ok(ROLE.hex&&ROLEN.hex==='Hexenmeister'&&ABIL.STATN&&/Hexenmeister/.test(RST.GROUPS?JSON.stringify(RST.GROUPS):rd('roster.js')),'Rolle in data.js und roster.js angemeldet');
ok(new Set(HX.map(h=>h.el)).size===5&&['flut','hain','licht','aether','seuche'].every(e=>HX.some(h=>h.el===e)),'fünf verschiedene Elemente (Flut, Hain, Licht, Aether, Seuche)');
for(const h of HX){const s=ABIL.stepsOf(h),ps=ABIL.passivesOf(h),all=[...s.steps,...s.extra,...ps];
  ok(s.steps.some(t=>t.op==='curse')&&s.pat,h.name+': Kunst-Muster '+(s.pat&&s.pat.n)+' legt Fluch-Stapel');
  ok(s.extra.some(t=>t.op==='status'&&['brand','gift','seuche'].includes(t.k)),h.name+': Twist legt einen DoT (Brand, Gift oder Seuche)');
  ok(ps.some(t=>t.op==='curse'),h.name+': Passiv baut jede Runde Fluch-Stapel auf');
  ok(!all.some(t=>t.op==='heal'),h.name+': heilt nicht mehr');
  ok(s.bonus.some(b=>b.if&&b.if.cursedN),h.name+': Kunst-Bonus hängt an Fluch-Stapeln');
  const u=h&&ABIL.ultBonus(h,{c:h,t:{st:{fluch:3},cs:3},foes:[],heroes:[],mult:()=>1,turn:1,chain:0});
  ok(u>0&&u<=ABIL.LIM.ultMax,h.name+': Ultra-Bonus auf Ziel mit 3 Stapeln '+Math.round(u*100)+' % liegt im Deckel');
  ok(ABIL.ultCurse(h)>=1,h.name+': Ultra legt '+ABIL.ultCurse(h)+' Stapel')}
{const L=HX.map(h=>ABIL.leadOf(h));ok(HX.every((h,i)=>L[i].length>=3&&L[i].some(b=>b.to&&b.to.role==='hex')&&L[i].some(b=>b.to&&b.to.el===h.el)),'Anführer: Team-Basis + Bonus für Hexenmeister + Bonus für das eigene Element')}

console.log('2) Rechenregeln (reine Funktionen)');
ok(ABIL.curseMul(0)===1&&Math.abs(ABIL.curseMul(1)-(1+P.per))<1e-9,'0 Stapel ×1, 1 Stapel +'+Math.round(P.per*100)+' %');
ok(ABIL.curseMul(P.cap)===1+P.per*P.cap&&ABIL.curseMul(99)===ABIL.curseMul(P.cap)&&ABIL.curseMul(-3)===1,'Deckel '+P.cap+' Stapel, nie unter ×1');
ok(ABIL.curseOf({st:{fluch:2},cs:3})===3&&ABIL.curseOf({st:{fluch:0},cs:3})===0&&ABIL.curseOf({st:{},cs:3})===0&&ABIL.curseOf({st:{fluch:2}})===0&&ABIL.curseOf(null)===0,'Stapel zählen nur, solange der Fluch läuft (und ohne Stapel = 0, wie beim Fluchweber)');
ok(ABIL.curseOf({st:{fluch:2},cs:99})===P.cap,'curseOf hat denselben Deckel');
{const lo=ABIL.pwr(1,1),hi=ABIL.pwr(14,10);ok(ABIL.curseN(lo,1,'art')===1&&ABIL.curseN(hi,1,'art')>1&&ABIL.curseN(hi,1,'art')<=1+P.bonusMax,'Stapel je Kunst wachsen über der Referenz, höchstens +'+P.bonusMax);
 ok(ABIL.curseN(lo,1,'ms')===2&&ABIL.curseN(lo,1,'art')===1,'Meisterkunst legt einen Stapel mehr als die Kunst');
 ok(ABIL.curseN(hi,9,'ms')===P.cap,'curseN hält den Deckel')}
{const x={t:{st:{fluch:2},cs:3},foes:[]};ok(ABIL.CONDS.cursedN({gte:3},x)&&!ABIL.CONDS.cursedN({gte:4},x)&&ABIL.CONDS.cursedN({gte:1},{t:null,foes:[{st:{fluch:1},cs:1}]}),'Bedingung cursedN prüft Ziel bzw. alle Gegner');
 ok(!ABIL.CONDS.cursedN({gte:1},{t:{st:{fluch:0},cs:5},foes:[]}),'abgelaufener Fluch zählt nicht')}
for(const h of HX){const rows=ABIL.artRows(h);ok(rows.some(r=>r.chip==='FLUCH'&&/Fluch-Stapel/.test(r.who)),h.name+': Fähigkeiten-Übersicht nennt die Fluch-Stapel (Zeile FLUCH)');
  ok(rows.some(r=>r.chip==='RUNDE'&&/Fluch-Stapel/.test(r.who)),h.name+': Übersicht nennt den Passiv-Stapel jede Runde')}

console.log('3) Abgrenzung zum Fluchweber und Quelltext');
{const fl=H.filter(h=>h.role==='flu'),stepsOps=h=>[...ABIL.stepsOf(h).steps,...ABIL.stepsOf(h).extra,...ABIL.passivesOf(h)].map(t=>t.op);
 ok(fl.every(h=>!stepsOps(h).includes('curse')),'Fluchweber legen keine Stapel (eigene Logik: Status fluch + Bedingungen)');
 ok(H.filter(h=>h.role!=='hex').every(h=>!stepsOps(h).includes('curse')),'nur Hexenmeister nutzen den Baustein curse')}
{const g=rd('game.js');ok(!/Selene|Gaia|Aurelia|Morvane|Hexenmeister/.test(g),'keine Sonderfälle für Hexenmeister in game.js (alles über Bausteine)');
 ok(/ABIL\.curseMul\(ABIL\.curseOf\(x\)\)/.test(g)&&/if\(!\(x\.st\.fluch>0\)\)x\.cs=0/.test(g),'DoT-Tick multipliziert mit den Stapeln und räumt sie beim Ablauf auf')}
{const g=rd('game.js');ok(/'blut'\]\)\{if\(x\.st\[k\]>0\)/.test(g)&&/k==='blut'\?1:ABIL\.curseMul\(ABIL\.curseOf\(x\)\)/.test(g),'Blutung (Berserker) tickt im selben Schleifenzug wie die DoTs, bekommt aber keinen Fluch-Multiplikator')}
{const g=rd('game.js');ok(/const stIcons=x=>SV\.text\(x\)/.test(g)&&/SVFX\.card\(el,h\)/.test(g)&&/SVFX\.chips\(c,SV\.view\(f\)/.test(g)&&/SV\.link\('fluch',x=>ABIL\.curseOf\(x\)\)/.test(g),'Zustands-Marken: Gegner und Karten über SV/SVFX, der Fluch zeigt seine Stapel (☾×N)');
  ok(/alive\(heroes\)\.some\(isHealer\)/.test(g)&&!/role==='sup'/.test(g),'Team-Regeneration hängt an der Heilkunst (isHealer), nicht mehr an der Rolle sup')}
{const P2=gatePool();ok(P2.length===46&&HX.every(h=>P2.includes(h)),'Das eine Tor zieht weiter aus 46 Helden, Hexenmeister inklusive')}
{const s={owned:{3:{lv:30,xp:0,aw:0,at:1},700:{lv:12,xp:0,aw:0,at:2}},team:[3,700],gems:5,gold:1,dust:0,ess:0};const r=RST.migrate(s);ok(r&&Object.keys(s.owned).every(k=>+k<32),'alte Spielstände (alte Heiler → Hexenmeister) bleiben gültig')}

if(!PORT){console.log(`${n} Prüfungen, ${bad} Fehler (ohne Browser)`);process.exit(bad?1:0)}

/* 4) Browser: echte Kämpfe */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:412,height:860}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(1500);
  const r=await pg.evaluate(async()=>{if(typeof endStory==='function')try{endStory()}catch(e){}save.tut=new Proxy({},{get:()=>1});save.opt.spd=50;
    const W=ms=>new Promise(z=>setTimeout(z,ms)),out={};
    for(const h of HEROES)save.owned[h.id]={lv:60,xp:0,aw:0,at:h.id,ev:9,kl:5};
    save.team=[20,21,22,23,0];
    const sd=customStage({L:20,el:'glut',kind:'test',title:'Test',n:1,waves:[[{t:'golem',el:'erde'},{t:'golem',el:'hain'},{t:'golem',el:'flut'}]],music:'battle'});startBattle(sd);await W(500);
    const U=id=>heroes.find(h=>h.id===id),CAP=ABIL.POW.curse.cap,
      reset=()=>{for(const f of foes){f.dead=false;f.hp=f.mhp=1e7;f.st={};f.cs=0}for(const x of heroes){x.hp=Math.round(x.mhp*.4);x.dead=false;x.fx=[]}},
      dot=(f)=>{const h0=f.hp;tickSt(f);return h0-f.hp},
      cs=()=>foes.map(f=>f.cs|0);
    /* a) Kunst jedes Hexenmeisters legt Stapel + DoT */
    out.arts=[];for(const id of [20,21,22,23]){reset();await doArt(U(id),false);out.arts.push({id,cs:cs(),fl:foes.map(f=>f.st.fluch|0),dots:foes.map(f=>['brand','gift','seuche'].filter(k=>f.st[k]>0))})}
    /* b) Aufbau bis zum Deckel, nie darüber; Dauer wird aufgefrischt */
    reset();const seen=[];for(let i=0;i<8;i++){await doArt(U(20),false);seen.push(Math.max(...cs()))}out.build=seen;
    /* c) DoT-Multiplikator, Reihenfolge Fluch→DoT und DoT→Fluch ergibt dasselbe */
    const F=foes[0];reset();F.st={seuche:3};const base=dot(F);
    reset();F.st={seuche:3,fluch:3};F.cs=4;const four=dot(F);
    reset();F.st={fluch:3};F.cs=4;F.st.seuche=3;const four2=dot(F);
    reset();F.st={seuche:3,fluch:3};F.cs=CAP+9;const over=dot(F);
    out.dot={base,four,four2,over,mul4:ABIL.curseMul(4),mulCap:ABIL.curseMul(CAP)};
    /* d) Ablauf: Fluch endet → Stapel weg → DoT wieder normal */
    reset();F.st={seuche:9,fluch:2};F.cs=3;const t=[];for(let i=0;i<4;i++){t.push({cs:F.cs|0,f:F.st.fluch|0,d:dot(F)})}out.expire=t;
    /* e) Fluchweber-Fluch ohne Stapel verstärkt nichts */
    reset();F.st={seuche:3,fluch:3};F.cs=0;out.flu=dot(F);
    /* f) Tod räumt auf, Reinigung (st={}) ebenso */
    reset();F.st={fluch:3,seuche:3};F.cs=3;killFoe(F,foePos(F),'#fff');out.kill=F.cs|0;
    reset();const X=U(0);X.st={fluch:2};X.cs=3;X.st={};out.cleanse=ABIL.curseOf(X);
    /* g) Meisterkunst legt mehr Stapel als die Kunst */
    const okL=LEG.ok;LEG.ok=()=>false;   /* Signatur-Helden spielen sonst die Legendenkunst (ebenfalls +1 Stapel) */
    reset();await doArt(U(21),false);const a1=Math.max(...cs());reset();await doArt(U(21),true);const a2=Math.max(...cs());LEG.ok=okL;out.ms=[a1,a2];
    /* h) Ultra: legt Stapel und trifft Verfluchte härter */
    const ult=async cursed=>{reset();for(const f of foes){f.st=cursed?{fluch:3}:{};f.cs=cursed?3:0}const f0=foes.reduce((s,f)=>s+f.hp,0);const u=U(22);u.gauge=u.mg=999;await doUlt(u);return{d:f0-foes.reduce((s,f)=>s+f.hp,0),cs:cs()}};
    /* Der Schaden streut stark (Krit, Zufall: gemessen 1,2- bis 2,4-fach). Für den Vergleich ist der Zufall festgestellt (Math.random = 0,5). */
    const rnd=Math.random;Math.random=()=>.5;try{out.ultPlain=await ult(false);out.ultCursed=await ult(true)}finally{Math.random=rnd}
    out.alive=heroes.every(x=>!x.dead);
    /* i) Anzeige: Fluch ×N am Gegner, weg bei Ablauf, Tod, Reinigung */
    reset();const G=foes[0];G.st={fluch:3};G.cs=3;const i1=stIcons(G);G.cs=5;const i5=stIcons(G);G.st.fluch=0;const i0=stIcons(G);G.st={fluch:2,seuche:1};G.cs=2;const iM=stIcons(G);G.st={fluch:3};G.cs=0;const iF=stIcons(G);
    reset();const K=foes[1];K.st={fluch:3};K.cs=4;killFoe(K,foePos(K),'#fff');K.st={};const iK=stIcons(K);
    out.icons={i1,i5,i0,iM,iF,iK};
    /* j) Einstieg: Heiler = Heilkunst; Starterteam enthält ihn, kein Hexenmeister heilt */
    out.heal={names:HEROES.filter(isHealer).map(h=>h.name),start:starters().map(id=>HEROES[id].name),hexHeal:HEROES.filter(h=>h.role==='hex').some(isHealer),fresh:fresh().team.length};
    return out});
  ok(r.arts.every(a=>a.cs.some(v=>v>=1)&&a.fl.some(v=>v>0)),'jede Kunst legt Fluch-Stapel ('+r.arts.map(a=>a.id+': '+a.cs.join('/')).join(' | ')+')');
  ok(r.arts.every(a=>a.dots.some(d=>d.length>0)),'jede Kunst legt einen DoT ('+r.arts.map(a=>a.dots.map(d=>d.join('+')||'-').join('/')).join(' | ')+')');
  ok(r.build.every((v,i)=>v<=5&&(i===0||v>=r.build[i-1]))&&r.build[0]>=1&&r.build[r.build.length-1]===5,'Aufbau steigt bis zum Deckel 5 und nie darüber ('+r.build.join(',')+')');
  ok(Math.abs(r.dot.four/r.dot.base-r.dot.mul4)<.02&&r.dot.four===r.dot.four2,'4 Stapel: DoT ×'+r.dot.mul4+' (gemessen ×'+(r.dot.four/r.dot.base).toFixed(3)+'), Reihenfolge egal');
  ok(r.dot.over===Math.round(r.dot.base*r.dot.mulCap)||Math.abs(r.dot.over/r.dot.base-r.dot.mulCap)<.02,'Deckel im Tick: ×'+r.dot.mulCap+' (gemessen ×'+(r.dot.over/r.dot.base).toFixed(3)+')');
  ok(r.expire[0].cs===3&&r.expire[1].cs===3&&r.expire[2].cs===0&&r.expire[2].d===r.dot.base&&r.expire[0].d>r.expire[2].d,'Ablauf: nach dem Fluch sind die Stapel weg, DoT wieder normal ('+r.expire.map(e=>e.cs+'/'+e.d).join(' ')+')');
  ok(r.flu===r.dot.base,'Fluchweber-Fluch ohne Stapel verstärkt keinen DoT');
  ok(r.kill===0&&r.cleanse===0,'Tod und Reinigung räumen die Stapel auf');
  ok(r.ms[1]>r.ms[0],'Meisterkunst legt mehr Stapel als die Kunst ('+r.ms.join(' < ')+')');
  ok(r.ultCursed.d>r.ultPlain.d*1.2&&r.ultCursed.cs.every(v=>v>=4)&&r.ultPlain.cs.every(v=>v>=1),'Ultra trifft Verfluchte härter und legt Stapel ('+r.ultPlain.d+' → '+r.ultCursed.d+', Stapel '+r.ultCursed.cs.join('/')+')');
  ok(/☾×3/.test(r.icons.i1)&&/☾×5/.test(r.icons.i5)&&/☾×2/.test(r.icons.iM),'Anzeige: Fluch zeigt seine Stapel ('+r.icons.i1+' | '+r.icons.i5+' | '+r.icons.iM+')');
  ok(r.icons.i0===''&&r.icons.iK===''&&r.icons.iF==='☾','Anzeige: weg bei Ablauf und Tod; Fluch ohne Stapel (Fluchweber) zeigt nur ☾ ('+JSON.stringify(r.icons)+')');
  ok(r.heal.names.join()==='Maris'&&r.heal.start.includes('Maris')&&!r.heal.hexHeal&&r.heal.fresh===5,'Einstieg: einziger Heiler Maris steht im Starterteam, kein Hexenmeister heilt ('+r.heal.start.join(', ')+')');
  ok(r.alive,'Team bleibt unversehrt');
  ok(!errs.length,'keine Seitenfehler '+errs.slice(0,3).join(' | '));
  console.log(`${n} Prüfungen, ${bad} Fehler`);await b.close();process.exit(bad?1:0)})();
