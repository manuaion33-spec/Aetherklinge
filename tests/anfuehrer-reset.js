/* Lebenszyklus der Anführerfähigkeiten (Issue #12): Leader-Wechsel, Team-Änderung, Kampfende und neuer Kampfaufbau
   hinterlassen keine Reste. Siehe CLAUDE.md §48. Ändert kein Spielverhalten.
   Aufruf: node tests/anfuehrer-reset.js <www> [Port]   (ohne Port: reine Logik und Quelltext; mit Port: im echten Spiel) */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const ctx={console,Math,JSON,Object,Array,Set,Map,Int16Array,Uint8Array,Float64Array};vm.createContext(ctx);
for(const f of['progression.js','data.js','abilities.js','rates.js','sonder.js','modes.js','roster.js'])vm.runInContext(rd(f)+'\n',ctx,{filename:f});
vm.runInContext('this.X={HEROES,ABIL}',ctx);const {HEROES:H,ABIL:A}=ctx.X;
const strip=t=>t.replace(/\/\*[^]*?\*\//g,'').replace(/(^|[^:])\/\/.*$/gm,'$1');
const P=H.filter(h=>h.rst);
const unit=(o={})=>Object.assign({atk:100,def:50,mhp:1000,hp:1000,gm:1,crit:.08,el:'glut',w:'schwert',art:{t:'single'},er:5,dead:false,st:{},m0:null},o);
const ap=(ldr,B,team)=>{const u=unit({el:B.el});A.applyAura(u,B,ldr,ldr?ldr.r:0,team,()=>1);return u};
const key=u=>JSON.stringify([u.atk,u.def,u.mhp,u.crit,u.gm,u.la||0]);
const snap=(ldr,team)=>team.map(B=>key(ap(ldr,B,team)));
/* Anführer mit eindeutigem Profil: A stärkt nur den Angriff des ganzen Teams, B nur die Verteidigung des ganzen Teams */
const has=(h,stat)=>A.leadOf(h).some(b=>b.stat===stat&&!b.to&&!b.if);
const hasAny=(h,stat)=>A.leadOf(h).some(b=>b.stat===stat);
const LA=P.find(h=>has(h,'atk')&&!hasAny(h,'def')&&!hasAny(h,'hp')),LB=P.find(h=>has(h,'def')&&!hasAny(h,'atk')&&!hasAny(h,'hp'));
ok(!!LA&&!!LB&&LA.id!==LB.id,'Zwei Anführer mit gegensätzlichem Profil gefunden ('+(LA&&LA.name)+': nur Angriff, '+(LB&&LB.name)+': nur Verteidigung)');
const others=P.filter(h=>h.id!==LA.id&&h.id!==LB.id);
const C=[others[0],others[5],others[10],others[15]],C5=others[20];

console.log('1) Anführer-Slot: Platz 1 im Team');
{const L=A.leaderId;ok(L([7,3,4])===7&&L([null,3,4])===3&&L([null,null,5])===5,'erster belegter Platz ist der Anführer');
 ok(L([])===null&&L(null)===null&&L(undefined)===null&&L([null,null])===null,'leeres oder fehlendes Team: kein Anführer, kein Fehler');
 ok(L([LA.id,...C.map(h=>h.id)])===LA.id&&L([LB.id,...C.map(h=>h.id)])===LB.id,'Anführerwechsel durch Tausch auf Platz 1');
 ok(L([C[0].id,LA.id])===C[0].id,'Reihenfolge entscheidet, nicht die Stärke')}

console.log('2) Leader-Wechsel: nur der aktuelle Anführer wirkt, nichts bleibt hängen');
{const T=[LA,...C],S1=snap(LA,T),S1b=snap(LA,T);
 ok(S1.join()===S1b.join(),'gleiche Aufstellung zweimal aufgebaut → gleiche Werte (kein Aufsummieren)');
 const TB=[LB,...C],SB=snap(LB,TB);
 for(let i=1;i<T.length;i++){const a=ap(LA,T[i],T),b=ap(LB,T[i],TB);
   ok(a.atk>100&&a.def===50,T[i].name+' mit '+LA.name+': Angriff steigt ('+a.atk.toFixed(1)+'), Verteidigung unverändert ('+a.def+')');
   ok(b.def>50&&b.atk===100,T[i].name+' mit '+LB.name+': Verteidigung steigt ('+b.def.toFixed(1)+'), Angriff unverändert ('+b.atk+') – kein Rest vom vorigen Anführer')}
 ok(snap(LA,T).join()===S1.join(),'zurück zum ersten Anführer: genau die Werte von vorher');
 /* mehrfacher Wechsel hin und her */
 let same=true;for(let i=0;i<50;i++){const x=i%2?snap(LB,TB):snap(LA,T);if(x.join()!==(i%2?SB:S1).join())same=false}ok(same,'50 Wechsel hin und her: jedes Mal dieselben Werte')}

console.log('3) Team-Änderung');
{const T1=[LA,...C],T2=[LA,C[0],C[1],C[2],C5],S1=snap(LA,T1),S2=snap(LA,T2);
 ok(S1.slice(0,4).join()===S2.slice(0,4).join(),'gleiche Mitglieder behalten ihre Werte, wenn nur das letzte Mitglied wechselt');
 ok(snap(LA,T1).join()===S1.join(),'zurück zur ersten Aufstellung: Werte wie vorher');
 const T3=[LA,C[0]],S3=snap(LA,T3);ok(S3[1]===S1[1],'kleineres Team: Werte des Mitglieds unverändert (Team-Basis gilt unabhängig von der Teamgröße)');
 const T4=[C[0],LA,C[1],C[2],C[3]],S4=snap(C[0],T4);ok(T4.length===5&&S4.length===5,'anderer Held auf Platz 1: Aufbau klappt');
 ok(snap(LA,T1).join()===S1.join(),'danach wieder erste Aufstellung: Werte wie vorher')}

console.log('4) Kampfende und neuer Kampfaufbau: jede Einheit startet sauber');
{const B=C[0],u1=ap(LA,B,[LA,B]);ok(u1.la===1,'Einheit ist nach dem Anwenden markiert (kein zweites Mal)');
 const a1=u1.atk;A.applyAura(u1,B,LA,LA.r,[LA,B],()=>1);ok(u1.atk===a1,'zweites Anwenden auf dieselbe Einheit ändert nichts');
 /* „Kampfende“: die alte Einheit ist verbraucht, der nächste Kampf baut neue Einheiten aus den Grunddaten */
 u1.atk*=3;u1.hp=1;u1.dead=true;u1.st={x:1};
 const u2=unit({el:B.el});ok(!u2.la,'neue Einheit startet ohne Marke');A.applyAura(u2,B,LA,LA.r,[LA,B],()=>1);
 ok(u2.atk>100&&u2.atk<u1.atk&&u2.hp===1000&&!u2.dead&&Object.keys(u2.st).length===0,'neue Einheit: Anführerbonus frisch, nichts vom alten Kampf (Angriff '+u2.atk.toFixed(1)+', HP '+u2.hp+')')}
{const u=unit();const j=JSON.stringify(u);A.applyAura(u,C[0],null,0,[],()=>1);ok(JSON.stringify(u)===j,'kein Anführer: Einheit bleibt unverändert, kein Fehler');
 const u2=unit();A.applyAura(u2,C[0],{id:-1,r:1},1,[],()=>1);ok(u2.atk===100&&u2.def===50,'Held ohne Anführerdaten: Einheit unverändert, kein Absturz')}

console.log('5) Grunddaten bleiben unberührt');
{const lead0=JSON.stringify(P.map(h=>[h.id,h.leadN,A.leadOf(h)])),cap0=JSON.stringify(A.LEAD);
 for(let i=0;i<300;i++){const T=[i%2?LA:LB,...C];snap(T[0],T)}
 ok(JSON.stringify(P.map(h=>[h.id,h.leadN,A.leadOf(h)]))===lead0,'Anführer-Bausteine aller 32 Helden nach 300 Aufbauten unverändert');
 ok(JSON.stringify(A.LEAD)===cap0,'Deckel und Schlüssel (LEAD) unverändert')}

console.log('6) Quelltext: nur beim Kampfaufbau, nie im Frame-Loop');
{const g=strip(rd('game.js')),calls=g.split('ABIL.applyAura(').length-1,i=g.indexOf('function makeHeroes'),j=g.indexOf('function mkFoe',i),body=g.slice(i,j);
 ok(calls===1&&body.includes('ABIL.applyAura('),'game.js ruft ABIL.applyAura genau einmal auf, und zwar in makeHeroes');
 ok((g.split('makeHeroes()').length-1)>=1&&/function startBattle\(d\)[^]*?makeHeroes\(\)/.test(g),'makeHeroes wird beim Kampfstart aufgerufen');
 for(const f of['draw.js','animfx.js','skillfx.js','atkfx.js','vfx.js','layout.js','bossbarfx.js'])if(fs.existsSync(path.join(dir,f)))ok(!/applyAura|leadOf\(/.test(strip(rd(f))),f+': keine Anführer-Berechnung im Zeichencode');
 const a=strip(rd('abilities.js'));ok(/LSUM=new Float64Array\(/.test(a)&&/NONE=Object\.freeze\(\[\]\)/.test(a),'abilities.js: Summenpuffer und Leerliste einmalig angelegt (keine Zuteilung pro Aufruf)');
 const ap0=a.slice(a.indexOf('function applyAura'),a.indexOf('function applyAura')+900);ok(!/new Array|\.map\(|\.filter\(|\{\.\.\.|\[\.\.\./.test(ap0.split('\n').slice(0,6).join('\n')),'applyAura: keine neuen Listen oder Objektkopien im Aufruf')}

if(PORT){(async()=>{
  const {chromium,devices}=require('playwright');
  const b=await chromium.launch(),pg=await(await b.newContext({...devices['Pixel 7']})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(900);
  await pg.evaluate(()=>{try{endStory()}catch(e){}});await pg.waitForTimeout(1900);await pg.evaluate(()=>{try{closeModal()}catch(e){}});
  const R=await pg.evaluate(async()=>{
    const out={};const P=HEROES.filter(h=>h.rst);
    const has=(h,s)=>ABIL.leadOf(h).some(b=>b.stat===s&&!b.to&&!b.if),any=(h,s)=>ABIL.leadOf(h).some(b=>b.stat===s);
    const LA=P.find(h=>has(h,'atk')&&!any(h,'def')&&!any(h,'hp')),LB=P.find(h=>has(h,'def')&&!any(h,'atk')&&!any(h,'hp'));
    const oth=P.filter(h=>h.id!==LA.id&&h.id!==LB.id),C=[oth[0],oth[5],oth[10],oth[15]],C5=oth[20];
    for(const h of[LA,LB,...C,C5])if(!save.owned[h.id])gainHero(h,0);
    if(!sd)sd={rule:{}};
    const snap=()=>{makeHeroes();return heroes.map((u,i)=>[save.team[i],Math.round(u.atk*1000)/1000,Math.round(u.def*1000)/1000,u.mhp,Math.round(u.crit*1000)/1000,u.gm,u.la||0])};
    const S=x=>JSON.stringify(x);
    const set=ids=>{save.team=ids.slice()};
    const T1=[LA.id,...C.map(h=>h.id)];set(T1);
    const s1=snap(),s1b=snap();out.rebuild=S(s1)===S(s1b);out.marked=heroes.every(u=>u.la===1);
    /* Kampfende: Einheiten werden im Kampf verbraucht; der nächste Aufbau startet frisch */
    const old=heroes.slice();for(const u of heroes){u.hp=1;u.atk*=3;u.def*=.2;u.st={x:1};u.dead=true;u.gauge=77}
    const s1c=snap();out.afterBattle=S(s1c)===S(s1);out.newObjects=heroes.every((u,i)=>u!==old[i])&&heroes.every(u=>u.hp===u.mhp&&!u.dead&&Object.keys(u.st).length===0);
    /* Leader-Wechsel */
    set([LB.id,...C.map(h=>h.id)]);const sB=snap();
    out.leaderAtk=[1,2,3,4].every(i=>s1[i][1]>sB[i][1]);   /* mit LA mehr Angriff als mit LB */
    out.leaderDef=[1,2,3,4].every(i=>sB[i][2]>s1[i][2]);   /* mit LB mehr Verteidigung als mit LA */
    set(T1);out.backToA=S(snap())===S(s1);
    for(let i=0;i<20;i++){set(i%2?[LB.id,...C.map(h=>h.id)]:T1);snap()}set(T1);out.manySwitch=S(snap())===S(s1);
    /* Team-Änderung */
    set([LA.id,C[0].id,C[1].id,C[2].id,C5.id]);const s2=snap();out.sameMembers=S(s2.slice(0,4))===S(s1.slice(0,4));
    set(T1);out.backTeam=S(snap())===S(s1);
    /* echter Kampfstart: Werte direkt nach dem Aufbau (gleicher Code wie im Spiel) */
    const mk=()=>customStage({L:40,el:'glut',kind:'test',title:'Anführer-Test',n:1,waves:[[{t:'slime',el:'glut'}]]});
    set(T1);startBattle(mk());const b1=heroes.map((u,i)=>[save.team[i],Math.round(u.atk*1000)/1000,Math.round(u.def*1000)/1000,u.mhp,Math.round(u.crit*1000)/1000,u.gm,u.la||0]);
    out.battle1=S(b1)===S(s1);
    return out});
  const names={rebuild:'zweimal aufgebaut: gleiche Werte',marked:'jede Einheit trägt die Marke',afterBattle:'nach „Kampf“ (HP, Angriff, Status verändert) frischer Aufbau = Ausgangswerte',newObjects:'neue Einheiten, voll bei HP, ohne Status',
    leaderAtk:'Anführer A: mehr Angriff für alle Mitglieder als mit B',leaderDef:'Anführer B: mehr Verteidigung für alle Mitglieder als mit A',backToA:'zurück zu A: Werte wie vorher',manySwitch:'20 Wechsel: Werte wie vorher',
    sameMembers:'Team-Änderung: übrige Mitglieder behalten ihre Werte',backTeam:'zurück zur ersten Aufstellung: Werte wie vorher',battle1:'echter Kampfstart (startBattle): Werte wie im Test-Aufbau'};
  for(const k of Object.keys(names))ok(R[k]===true,'Spiel: '+names[k]+' ('+R[k]+')');
  /* Wechsel zwischen zwei echten Kämpfen */
  const R2=await pg.evaluate(async()=>{
    const P=HEROES.filter(h=>h.rst),has=(h,s)=>ABIL.leadOf(h).some(b=>b.stat===s&&!b.to&&!b.if),any=(h,s)=>ABIL.leadOf(h).some(b=>b.stat===s);
    const LA=P.find(h=>has(h,'atk')&&!any(h,'def')&&!any(h,'hp')),LB=P.find(h=>has(h,'def')&&!any(h,'atk')&&!any(h,'hp'));
    const oth=P.filter(h=>h.id!==LA.id&&h.id!==LB.id),C=[oth[0],oth[5],oth[10],oth[15]];
    const mk=()=>customStage({L:40,el:'glut',kind:'test',title:'Anführer-Test',n:1,waves:[[{t:'slime',el:'glut'}]]});
    const rd=()=>heroes.map(u=>[Math.round(u.atk*1000)/1000,Math.round(u.def*1000)/1000]);const w=ms=>new Promise(r=>setTimeout(r,ms));
    save.team=[LA.id,...C.map(h=>h.id)];startBattle(mk());const a1=rd();await w(600);
    save.team=[LB.id,...C.map(h=>h.id)];startBattle(mk());const b=rd();await w(600);
    save.team=[LA.id,...C.map(h=>h.id)];startBattle(mk());const a2=rd();
    return{same:JSON.stringify(a1)===JSON.stringify(a2),diff:JSON.stringify(a1)!==JSON.stringify(b)}});
  ok(R2.same,'Spiel: Kampf mit A → Kampf mit B → Kampf mit A: dritter Kampf hat exakt die Werte des ersten');
  ok(R2.diff,'Spiel: Kampf mit B hat andere Werte als Kampf mit A (Wechsel wirkt wirklich)');
  ok(errs.length===0,'Spiel: keine Seitenfehler'+(errs.length?' ('+errs[0]+')':''));
  await b.close();console.log(bad?`\n${bad} von ${n} Prüfungen FEHLGESCHLAGEN`:`Alle ${n} Anführer-Reset-Tests bestanden (mit Browser)`);process.exit(bad?1:0)})()}
else{console.log(bad?`\n${bad} von ${n} Prüfungen FEHLGESCHLAGEN`:`Alle ${n} Anführer-Reset-Tests bestanden (ohne Browser)`);process.exit(bad?1:0)}
