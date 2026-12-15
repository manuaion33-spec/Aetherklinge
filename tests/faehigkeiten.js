/* Tests für den Fähigkeits-Kern (abilities.js): Anführer, Künste, Bedingungen, Stapeln, Echtzeit-Takt.
   Aufruf: node tests/faehigkeiten.js <www-Ordner>   – braucht keinen Browser. */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www');
const ctx={console,Math};vm.createContext(ctx);
for(const f of['progression.js','data.js','abilities.js'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8')+'\n',ctx,{filename:f});
vm.runInContext('this.__H=HEROES;this.__A=ABIL;this.__LD=typeof leadDesc==="function"?leadDesc:null;this.__AD=typeof artDesc==="function"?artDesc:null',ctx);
const H=ctx.__H,A=ctx.__A;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const near=(a,b,m)=>ok(Math.abs(a-b)<1e-9,m+` (${a} ≠ ${b})`);
const unit=(o={})=>Object.assign({atk:100,def:50,mhp:1000,hp:1000,gm:1,crit:.08,el:'glut',w:'schwert',art:{t:'single'},er:5,dead:false,st:{}},o);
const SHOW=A.showIds();

/* 1) Anführer ab Patch 0.7: das passende Element (oder alle, wenn kein Element) bekommt EXAKT den bisherigen Wert; alle anderen bekommen zusätzlich die Team-Basis */
A.setPool(false);   /* alte Anführer-Werte exakt prüfen; Pool-Bausteine ab 0.21 prüft tests/vielfalt.js */
let legacyN=0,teamN=0;
for(const h of H){if(!h.lead||SHOW.includes(h.id))continue;legacyN++;
  for(const el of['glut','flut','hain','sturm','licht','schatten']){
    const u=unit({el}),r=unit({el}),l=h.lead,match=!l.el||l.el===el,base=l.el?Math.round(l.v/1.4*A.LEAD.teamShare):l.v,v=(match?l.v:base)/100;
    A.applyAura(u,{el,w:'schwert',art:{t:'single'}},h,h.r,[h],()=>1);   // er = Grundstufe: keine Stufen-Skalierung
    if(l.t==='atk')r.atk*=1+v;if(l.t==='hp')r.mhp=Math.round(r.mhp*(1+v));if(l.t==='def')r.def*=1+v;if(l.t==='gauge')r.gm*=1+v;if(l.t==='crit')r.crit+=v;
    if(!match&&base>0)teamN++;
    if(Math.abs(u.atk-r.atk)>1e-9||Math.abs(u.def-r.def)>1e-9||u.mhp!==r.mhp||Math.abs(u.gm-r.gm)>1e-9||Math.abs(u.crit-r.crit)>1e-9){ok(false,'Anführer #'+h.id+' weicht ab ('+l.t+' '+el+')');break}}}
ok(teamN>0,'Element-Anführer geben dem fremden Element jetzt die Team-Basis ('+teamN+' Fälle)');
ok(legacyN>600,'Alt-Anführer geprüft: '+legacyN);

/* 2) Kunstarten: Vorlagen entsprechen den alten Zahlen */
const T=A.ART_TPL;
near(T.aoe[0].k,1.3,'aoe k');near(T.single[0].k,2.6,'single k');near(T.multi[0].k,.7,'multi k');near(T.guard[3].k,1,'guard k');near(T.buff[2].k,.8,'buff k');
ok(T.multi[0].hits.base===3&&T.multi[0].hits.perEr===.5,'multi Trefferzahl 3+er/2');
near(T.heal[0].base,.2,'heal base');near(T.heal[0].per,.05,'heal per');near(T.buff[0].base,.25,'buff base');
const plain=H.find(h=>h.r>=3&&!SHOW.includes(h.id)&&h.art.t==='single');
const ps=A.stepsOf(plain),pp=A.patOf(plain);ok(!!pp&&ps.steps===pp.steps&&ps.extra.length===0&&A.PAT[plain.art.t][0].steps===T[plain.art.t],'Normaler Held bekommt sein Kunst-Muster (Muster 0 = alte Vorlage)');

/* 2b) Showcase-Helden: der alte Anführer steckt weiter in den ersten Bausteinen (Team-Basis + Förderung ergeben den alten Wert) */
for(const id of SHOW){const h=H.find(q=>q.id===id);if(!h.lead)continue;const L=A.leadOf(h).filter(b=>b.name===h.lead.n&&b.stat===h.lead.t);
  const full=L.reduce((a,b)=>a+b.v,0),el=h.lead.el;
  ok(L.length===(el?2:1)&&full===h.lead.v,'Alt-Anführer bleibt erhalten (Basis+Förderung = alter Wert) #'+id);
  ok(L.every(b=>b.sc&&b.sc.from===h.r),'Alt-Anführer skaliert ab seiner Grundstufe #'+id)}

/* 3) Bedingungen */
const me=unit({hp:300}),foe=unit({st:{brand:2},el:'flut',hp:200,mhp:1000,boss:true}),foe2=unit({el:'glut'});
const x={c:me,t:foe,heroes:[me,unit({hp:900})],foes:[foe,foe2],turn:3,chain:5,mult:(a,b)=>a==='glut'&&b==='flut'?.5:1,rnd:()=>0};
const C=A.CONDS;
ok(C.hpLt(.5,x),'hpLt');ok(!C.hpGt(.5,x),'hpGt');ok(C.tHpLt(.4,x),'tHpLt');ok(C.foeSt('brand',x),'foeSt');ok(!C.foeSt('gift',x),'foeSt negativ');
ok(C.boss(true,x),'boss');ok(C.allyLow(.4,x),'allyLow');ok(C.chain({gte:4},x),'chain gte');ok(!C.chain({gte:6},x),'chain gte neg');
ok(C.foesN({lte:2},x)&&!C.foesN({gte:3},x),'foesN');ok(C.el('flut',x)&&!C.el('glut',x),'el (Element des Ziels)');ok(C.w('schwert',x),'w');ok(C.art('single',x),'art');
ok(C.er({gte:5},x)&&!C.er({gte:7},x),'er');
ok(!A.ok({if:{gibtEsNicht:1}},x),'Unbekannte Bedingung ist nie erfüllt');
ok(A.ok({},x)&&A.ok({if:{hpLt:.5,boss:true}},x),'Bedingungen werden kombiniert (UND)');ok(!A.ok({if:{hpLt:.5,hpGt:.9}},x),'UND schlägt fehl');

/* 4) Zielwahl + Filter (Element / Waffe / Kunstart) */
const a=unit({el:'glut',w:'schwert',art:{t:'aoe'}}),b=unit({el:'flut',w:'bogen',art:{t:'single'},role:'sup'}),c=unit({el:'glut',w:'bogen',art:{t:'multi'},dead:true});
const xt={c:a,t:null,heroes:[a,b,c],foes:[b],turn:1,chain:0,rnd:()=>0};
ok(A.targets({to:'team'},xt).length===2,'team ohne Tote');ok(A.targets({to:'self'},xt)[0]===a,'self');
ok(A.targets({to:{sel:'team',el:'glut'}},xt).length===1,'Element-Filter');ok(A.targets({to:{sel:'team',w:'bogen'}},xt)[0]===b,'Waffen-Filter');
ok(A.targets({to:{sel:'team',art:'aoe'}},xt)[0]===a,'Kunstart-Filter');ok(A.targets({to:'foeAll'},xt).length===1,'foeAll');
ok(A.targets({to:'foeT'},xt).length===0,'foeT ohne Ziel leer');ok(A.targets({to:'allyLow'},xt).length===1,'allyLow');

/* 5) Stapeln, Dauer, Limits */
{const u=unit();u.m0=null;
 const e={stat:'atk',v:20,n:2,stack:{mode:'refresh',max:1}};A.addFx(u,e,'a');A.addFx(u,e,'a');ok(u.fx.length===1,'refresh: kein Doppel');near(u.m.atk,1.2,'refresh Wert');
 A.tickFx(u,1);ok(u.fx[0].left===1,'Dauer sinkt');A.addFx(u,e,'a');ok(u.fx[0].left===2,'refresh erneuert Dauer');
 A.tickFx(u,2);ok(u.fx.length===0,'läuft aus');near(u.m.atk,1,'Wert nach Ablauf zurück');
 const s={stat:'def',v:10,n:3,stack:{mode:'add',max:3}};for(let i=0;i<6;i++)A.addFx(u,s,'b');
 ok(u.fx[0].stacks===3,'add: höchstens 3 Stapel');near(u.m.def,1.3,'add Wert 3×10 %');
 A.addFx(u,{stat:'def',v:5,n:3,stack:{mode:'replace'},id:'r'},'c');A.addFx(u,{stat:'def',v:8,n:3,stack:{mode:'replace'},id:'r'},'c');
 ok(u.fx.filter(f=>f.id==='r').length===1&&u.fx.find(f=>f.id==='r').v===8,'replace ersetzt');
 for(let i=0;i<12;i++)A.addFx(u,{stat:'atk',v:50,n:5,id:'x'+i},'d');ok(u.fx.length<=A.LIM.slots,'Platzgrenze '+A.LIM.slots);
 ok(u.m.atk<=A.LIM.mul.atk[1]+1e-9,'Wert-Obergrenze');
 A.clearFx(u);ok(u.fx.length===0&&u.m.atk===1,'clearFx')}

/* 6) Showcase: jeder Baustein ist bekannt, Beschreibungen vorhanden */
const OPS=['dmg','status','fx','heal','gauge','shield','tbuff'];
for(const id of SHOW){const h=H.find(q=>q.id===id);ok(!!h,'Showcase-Held '+id);
  const ld=A.leadOf(h);ok(ld.length>=1,'#'+id+' hat Anführer-Bausteine');
  for(const b of ld){ok(b.t==='aura','Typ aura #'+id);if(b.if)for(const k in b.if)ok(!!A.CONDS[k],'Bedingung '+k+' bekannt #'+id);if(b.to&&b.to.el)ok(true,'')}
  const st=A.stepsOf(h);for(const s of[...st.steps,...st.extra,...A.passivesOf(h)]){ok(OPS.includes(s.op),'Op '+s.op+' bekannt #'+id);if(s.if)for(const k in s.if)ok(!!A.CONDS[k],'Bedingung '+k+' #'+id)}
  for(const b of st.bonus)for(const k in b.if)ok(!!A.CONDS[k],'Bonus-Bedingung '+k+' #'+id);
  ok(A.leadExtra(h).length>0&&A.artExtra(h).length>0,'Beschreibung #'+id)}
ok(SHOW.length===11,'11 Showcase-Helden ('+SHOW.length+')');
{const els=new Set(SHOW.map(i=>H.find(q=>q.id===i).el));ok(els.size===11,'alle 11 Elemente');
 const ws=new Set(SHOW.map(i=>H.find(q=>q.id===i).w));ok(ws.size>=6,'mind. 6 Waffen ('+ws.size+')');
 const as=new Set(SHOW.map(i=>H.find(q=>q.id===i).art.t));ok(as.size>=5,'mind. 5 Kunstarten ('+as.size+')')}

/* 7) Anführer-Auren mit Bedingung + Skalierung */
{const h=H.find(q=>q.el==='glut'&&SHOW.includes(q.id)),L=A.leadOf(h);
 const team=[h,H.find(q=>q.el==='glut'&&q.id!==h.id),H.find(q=>q.el==='glut'&&q.id!==h.id&&q.r===5)];
 const B={el:'glut',w:'schwert',art:{t:'single'}};
 const u1=unit();A.applyAura(u1,B,h,5,team,()=>1);const u2=unit();A.applyAura(u2,B,h,5,[h],()=>1);
 ok(u1.atk>u2.atk,'Teambedingung (≥2 Glut) erhöht Angriff');
 const u3=unit({el:'flut',w:'bogen'}),u4=unit({el:'glut',w:'schwert'});A.applyAura(u3,{el:'flut',w:'bogen',art:{t:'single'}},h,5,[h],()=>1);A.applyAura(u4,B,h,5,[h],()=>1);ok(u3.atk<u4.atk,'Fremdes Element/Waffe bekommt weniger als passendes')
 const lo=unit(),hi=unit();A.applyAura(lo,B,h,5,[h],()=>1);A.applyAura(hi,B,h,10,[h],()=>1);ok(hi.atk>lo.atk,'Skalierung mit Entwicklungsstufe');
 const cap=unit();A.applyAura(cap,B,h,14,[h],()=>1);ok(cap.atk<=100*A.LIM.mul.atk[1]*1.0001,'Skalierung begrenzt')}

/* 8) Echtzeit-Takt: gleiche Ergebnisse bei 30/60/144 FPS, Pause, Cooldown, Auto/Manuell */
{const mk=(cd,cost,rate)=>({dead:false,hp:1000,mhp:1000,rt:A.rtState(cd,cost,rate)});
 const run=fps=>{const c=A.clock(),u=mk(2,50,20);let casts=0;const dt=1/fps;
   for(let i=0;i<fps*10;i++)A.advance(c,dt,step=>{A.rtTick(u.rt,step);if(A.canCast(u)&&A.cast(u))casts++});return casts};
 const r30=run(30),r60=run(60),r144=run(144);
 ok(r30===r60&&r60===r144,'Würfe unabhängig von FPS '+[r30,r60,r144]);ok(r30>=3,'es wird mehrfach gewirkt ('+r30+')');
 const c=A.clock(),u=mk(2,50,20);A.advance(c,1,st=>A.rtTick(u.rt,st));const e1=u.rt.en;c.paused=true;ok(A.advance(c,5,st=>A.rtTick(u.rt,st))===0&&u.rt.en===e1,'Pause friert den Takt ein');
 c.paused=false;A.advance(c,.2,st=>A.rtTick(u.rt,st));ok(u.rt.en>e1||u.rt.en===u.rt.cost,'nach Pause geht es weiter');
 const big=A.clock();let steps=0;A.advance(big,100,()=>steps++);ok(steps<=Math.ceil(A.CLK.MAXDT/A.CLK.STEP)+1,'Riesen-dt wird begrenzt ('+steps+' Schritte)');
 const m=mk(3,50,25);for(let i=0;i<10;i++)A.rtTick(m.rt,.2);ok(A.canCast(m),'Energie voll → wirkbar');ok(A.cast(m)===true&&!A.canCast(m),'Manuell wirken setzt Cooldown');ok(A.cast(m)===false,'doppelt wirken verweigert');
 A.rtTick(m.rt,1);ok(m.rt.cd>0||m.rt.en<50,'Cooldown/Energie laufen nach dem Wirken weiter');
 for(let i=0;i<30;i++)A.rtTick(m.rt,.2);ok(A.canCast(m),'nach Ablauf wieder wirkbar (Auto-Auslöser könnte wirken)');
 const u1=mk(1,10,100),u2=mk(1,10,100),u3=mk(1,10,100),u5=mk(9,100,1);u2.hp=200;u3.hp=100;u3.dead=true;[u1,u2,u3,u5].forEach(q=>A.rtTick(q.rt,1));
 ok(A.autoPick([u1,u2,u3],'lowHp')===u2,'Auto wählt schwächsten lebenden');ok(A.autoPick([u1,u2],'first')===u1,'Auto „erster bereiter“');
 ok(A.autoPick([u5],'first')===null,'Auto wirkt nichts, wenn nichts bereit ist');ok(A.toSec(2)===2*A.CLK.ROUND,'Runden→Sekunden')}

/* 8b) Zeilen für die Heldenseite */
{const lr=A.leadRows(H.find(q=>q.id===SHOW[0]));ok(lr.length>=3&&lr.every(r=>r.chip&&r.val&&r.who),'leadRows: Zeilen mit Chip, Wert, Ziel');
 {const q=H.find(q=>q.lead&&!q.lead.el&&!SHOW.includes(q.id)),nl=A.leadRows(q);ok(nl.length===1&&nl[0].grp==='team'&&!nl[0].extra,'Team-Anführer ohne Element: eine Team-Zeile')}
 {const q=H.find(q=>q.lead&&q.lead.el&&!SHOW.includes(q.id)),nl=A.leadRows(q);ok(nl.length===2&&nl[0].grp==='team'&&nl[1].grp==='boost'&&nl[1].extra,'Element-Anführer: Team-Zeile, dann Förder-Zeile')}
 const ar=A.artRows(H.find(q=>q.id===SHOW[0]));ok(ar.length>=2,'artRows: Twists als Zeilen');ok(A.artRows(H.find(q=>!SHOW.includes(q.id))).length===0,'Normale Kunst ohne Twist-Zeilen')}

/* 9) Beschreibungen im Spiel */
if(ctx.__LD){const h=H.find(q=>SHOW.includes(q.id)&&q.el==='glut');const d=ctx.__LD(h);ok(d.includes('·'),'leadDesc zeigt Zusatz');const a2=ctx.__AD(h);ok(a2.includes('Twist'),'artDesc zeigt Twist');
  const pl=H.find(q=>q.lead&&!q.lead.el&&!SHOW.includes(q.id));ok(!ctx.__LD(pl).includes('·')&&ctx.__LD(pl).includes('ganze Team'),'Team-Anführer: ein Satz, ganzes Team');
  const pe=H.find(q=>q.lead&&q.lead.el&&!SHOW.includes(q.id));ok(ctx.__LD(pe).includes('ganze Team')&&ctx.__LD(pe).includes('zusätzlich'),'Element-Anführer: Team und Förderung im Text')}
console.log(bad?`\n${bad} von ${n} Prüfungen FEHLGESCHLAGEN`:`Alle ${n} Fähigkeits-Tests bestanden`);process.exit(bad?1:0);
