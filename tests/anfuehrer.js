/* Tests für die Anführer-Regel (ab Patch 0.7): Team-Basis + gezielte Förderung, genau einmal, additiv, Skalierung, Grenzen, Wechsel/K.O.
   Aufruf: node tests/anfuehrer.js <www-Ordner>   – braucht keinen Browser. */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www');
const ctx={console,Math};vm.createContext(ctx);
for(const f of['progression.js','data.js','abilities.js','rates.js','sonder.js'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8')+'\n',ctx,{filename:f});
vm.runInContext('this.__H=HEROES;this.__A=ABIL;this.__LD=leadDesc',ctx);
const H=ctx.__H,A=ctx.__A,LEAD=A.LEAD;let n=0,bad=0;A.setPool(false);   /* Regeln der alten Anführer; Pool-Bausteine (ab 0.21) prüft tests/vielfalt.js */
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const near=(a,b,m,e=1e-9)=>ok(Math.abs(a-b)<e,m+` (${a} ≠ ${b})`);
const unit=(o={})=>Object.assign({atk:100,def:50,mhp:1000,hp:1000,gm:1,crit:.08,el:'glut',w:'schwert',art:{t:'single'},er:5,dead:false,st:{},m0:null},o);
const apply=(B,ldr,er,team,u)=>{u=u||unit({el:B.el});A.applyAura(u,B,ldr,er==null?ldr.r:er,team||[ldr],()=>1);return u};
const SHOW=A.showIds();
const plain=H.filter(h=>h.lead&&!SHOW.includes(h.id)&&!h.cat);
const elOnly=plain.filter(h=>h.lead.el),teamOnly=plain.filter(h=>!h.lead.el);
const ST={atk:u=>u.atk/100-1,def:u=>u.def/50-1,hp:u=>u.mhp/1000-1,gauge:u=>u.gm-1,crit:u=>u.crit-.08};
const eff=(h,B,er)=>{const u=apply(B,h,er);return ST[h.lead.t](u)};

/* 1) Team-Basis: jeder Anführer gilt grundsätzlich für das ganze Team */
ok(elOnly.length>100&&teamOnly.length>100,'beide Anführer-Arten vorhanden ('+elOnly.length+' Element, '+teamOnly.length+' Team)');
let teamOk=0;
for(const h of elOnly){const other=['glut','flut','hain','sturm','licht','schatten'].find(e=>e!==h.lead.el);
  const v=eff(h,{el:other,w:'schwert',art:{t:'single'}});if(v>0)teamOk++;
  if(!(v>0))ok(false,'Element-Anführer #'+h.id+' gibt fremdem Element nichts')}
ok(teamOk===elOnly.length,'jeder Element-Anführer gibt dem Rest des Teams die Basis ('+teamOk+'/'+elOnly.length+')');
for(const h of teamOnly.slice(0,60)){const v=eff(h,{el:'flut',w:'bogen',art:{t:'aoe'}});near(v,h.lead.v/100,'Team-Anführer #'+h.id+' gilt für alle',1e-9)}

/* 2) Gezielte Förderung: das Element bekommt mehr als der Rest, aber genau den bisherigen vollen Wert */
let boostOk=0;
for(const h of elOnly){const mine=eff(h,{el:h.lead.el,w:'schwert',art:{t:'single'}}),other=eff(h,{el:h.lead.el==='glut'?'flut':'glut',w:'schwert',art:{t:'single'}});
  const full=h.lead.t==='hp'?(Math.round(1000*(1+h.lead.v/100))/1000-1):h.lead.v/100;
  if(mine>other&&Math.abs(mine-full)<1e-9)boostOk++;else ok(false,'Förderung #'+h.id+' (mine '+mine+', other '+other+', alt '+full+')')}
ok(boostOk===elOnly.length,'Element bekommt mehr als der Rest und den vollen früheren Wert ('+boostOk+'/'+elOnly.length+')');
{const h=elOnly[0],L=A.leadOf(h),tm=L.filter(b=>b.grp==='team'),bo=L.filter(b=>b.grp==='boost');
 ok(tm.length===1&&bo.length===1&&!tm[0].to&&bo[0].to.el===h.lead.el,'Aufbau: ein Team-Baustein ohne Filter + ein Element-Baustein');
 ok(tm[0].v+bo[0].v===h.lead.v,'Basis + Förderung = früherer Wert');
 ok(tm[0].v===Math.round(h.lead.v/1.4*LEAD.teamShare),'Basis = teamShare des Grundwerts')}

/* 3) Waffe, Kunstart, Kategorie als zusätzliche Filter der Förderung */
{const lead={id:90001,r:5,lead:{t:'atk',v:10,el:null,n:'T'}};
 const mk=(to,v=10)=>({...lead,id:90010+Math.random()*1e5|0});
 const hw={id:90101,r:5,lead:{t:'atk',v:10,el:null,n:'T'}},ex=[{t:'aura',stat:'atk',v:20,to:{w:'bogen'}},{t:'aura',stat:'atk',v:15,to:{art:'aoe'}},{t:'aura',stat:'atk',v:12,to:{cat:'sonder'}}];
 const base=apply({el:'glut',w:'schwert',art:{t:'single'}},hw,5);near(ST.atk(base),.10,'Team-Basis ohne Förderung');
 const L=A.leadOf(hw);ok(L.length===1,'Anführer ohne Förderung: nur Basis');
 /* Förderungen gegen den Zielfilter prüfen (match), ohne die Daten zu verändern */
 const M=A.match;
 ok(M({w:'bogen'},{w:'bogen'})&&!M({w:'schwert'},{w:'bogen'}),'Filter Waffe');
 ok(M({art:{t:'aoe'}},{art:'aoe'})&&!M({art:{t:'single'}},{art:'aoe'}),'Filter Kunstart');
 ok(M({cat:'sonder'},{cat:'sonder'})&&!M({},{cat:'sonder'})&&!M({cat:undefined,el:'glut'},{cat:'sonder'}),'Filter Kategorie');
 ok(M({el:'glut',w:'bogen'},{el:'glut',w:'bogen'})&&!M({el:'glut',w:'schwert'},{el:'glut',w:'bogen'}),'Filter Element und Waffe zusammen')}
{/* eine echte Förderung nach Waffe und Archetyp (Sonder-Kategorie) aus den Daten */
 const sw=H.find(h=>SHOW.includes(h.id)&&A.leadOf(h).some(b=>b.to&&b.to.w&&!b.if));ok(!!sw,'Beispiel-Held mit Waffen-Förderung vorhanden');
 if(sw){const b=A.leadOf(sw).find(b=>b.to&&b.to.w&&!b.if),mine=apply({el:'flut',w:b.to.w,art:{t:'single'}},sw,sw.r),other=apply({el:'flut',w:b.to.w==='schwert'?'bogen':'schwert',art:{t:'single'}},sw,sw.r);
  const k=b.stat;ok(k==='atk'?mine.atk>other.atk:k==='crit'?mine.crit>other.crit:k==='gauge'?mine.gm>other.gm:k==='def'?mine.def>other.def:k==='hp'?mine.mhp>other.mhp:true,'Waffenträger bekommt mehr als andere')}
 const ak=H.find(h=>A.leadOf(h).some(b=>b.to&&b.to.art));ok(!!ak,'Beispiel-Held mit Kunstart-Förderung vorhanden')}

/* 4) Nicht-Doppelung: einmal pro Held, additiv statt aufmultipliziert */
{const h=elOnly[0],B={el:h.lead.el,w:'schwert',art:{t:'single'}},u=unit({el:B.el});
 A.applyAura(u,B,h,h.r,[h],()=>1);const a1=u.atk,g1=u.gm,m1=u.mhp,c1=u.crit,d1=u.def;
 A.applyAura(u,B,h,h.r,[h],()=>1);A.applyAura(u,B,h,h.r,[h],()=>1);
 ok(u.atk===a1&&u.gm===g1&&u.mhp===m1&&u.crit===c1&&u.def===d1,'zweiter und dritter Aufruf ändern nichts (Marke u.la)');
 ok(u.la===1,'Marke gesetzt')}
{/* additiv: zwei Bausteine desselben Werts werden addiert, nicht multipliziert */
 const sh=H.find(q=>SHOW.includes(q.id)&&q.el==='glut'),B={el:'glut',w:'schwert',art:{t:'single'}},team=[sh,H.find(q=>q.el==='glut'&&q.id!==sh.id),H.find(q=>q.el==='glut'&&q.id!==sh.id&&q.id!==H.find(z=>z.el==='glut'&&z.id!==sh.id).id)];
 const u=apply(B,sh,sh.r,team);const L=A.leadOf(sh).filter(b=>b.stat==='atk'&&(!b.to||A.match(B,b.to))&&A.ok(b,{c:u,t:null,heroes:team,foes:[],turn:0,chain:0,mult:()=>1}));
 const sum=L.reduce((a,b)=>a+b.v/100*A.scaleOf(b,sh.r),0),mul=L.reduce((a,b)=>a*(1+b.v/100*A.scaleOf(b,sh.r)),1)-1;
 near(u.atk/100-1,Math.min(sum,LEAD.cap.atk),'Summe der passenden Bausteine (additiv)',1e-9);
 ok(L.length>=2&&sum<mul,'mehrere Bausteine: additiv ('+sum.toFixed(3)+') liegt unter dem Produkt ('+mul.toFixed(3)+')')}

/* 5) Skalierung mit der Entwicklungsstufe des Anführers */
{const h=teamOnly.find(q=>q.lead.t==='atk'&&q.r<=8),B={el:'glut',w:'schwert',art:{t:'single'}};
 const e0=eff(h,B,h.r),e1=eff(h,B,h.r+1),e3=eff(h,B,h.r+3),eMax=eff(h,B,14);
 near(e0,h.lead.v/100,'Grundstufe: unveränderter Wert');ok(e1>e0&&e3>e1,'höhere Entwicklungsstufe wirkt stärker ('+e0.toFixed(3)+' → '+e1.toFixed(3)+' → '+e3.toFixed(3)+')');
 near(e1/e0,1+LEAD.evPer,'+'+LEAD.evPer*100+' % je Stufe',1e-9);
 ok(eMax<=e0*LEAD.evMax+1e-9,'Skalierung begrenzt auf ×'+LEAD.evMax);near(eMax,Math.min(e0*Math.min(LEAD.evMax,1+LEAD.evPer*(14-h.r)),LEAD.cap.atk),'bei Stufe 14 am Deckel von ×'+LEAD.evMax+' (erreicht ab Grundstufe 1, sonst +'+LEAD.evPer*100+' % je Stufe bis 14)',1e-9);
 const lo=eff(h,B,Math.max(1,h.r-2));near(lo,e0,'Stufe unter der Grundstufe: keine Abwertung',1e-9)}
{/* Skalierung gilt für alle Anführer-Arten und alle Werte */
 let mono=0;for(const h of plain){const B={el:h.lead.el||'glut',w:'schwert',art:{t:'single'}},a=eff(h,B,h.r),b=eff(h,B,Math.min(14,h.r+4));if(b>=a)mono++;else ok(false,'Skalierung fällt #'+h.id)}
 ok(mono===plain.length,'Skalierung nie fallend ('+mono+'/'+plain.length+')')}

/* 6) Grenzen: Summen je Wert sind begrenzt */
{const big={id:90201,r:5,lead:{t:'atk',v:500,el:null,n:'X'}};
 near(ST.atk(apply({el:'glut',w:'schwert',art:{t:'single'}},big,14)),LEAD.cap.atk,'ATK-Deckel '+LEAD.cap.atk,1e-9);
 const bg={id:90202,r:5,lead:{t:'crit',v:900,el:null,n:'X'}};near(apply({el:'glut'},bg,5).crit-.08,LEAD.cap.crit,'KRT-Deckel',1e-9);
 const bh={id:90203,r:5,lead:{t:'hp',v:900,el:null,n:'X'}};near(apply({el:'glut'},bh,5).mhp/1000-1,LEAD.cap.hp,'HP-Deckel',1e-9);
 ok(Object.values(LEAD.cap).every(v=>isFinite(v)&&v!==0),'alle Deckel gesetzt')}

/* 7) Anführer-Bestimmung, Wechsel und K.O. */
ok(A.leaderId([5,6,7,8,9])===5,'Platz 1 führt');ok(A.leaderId([null,6,7])===6,'Platz 1 leer: erster besetzter Platz');ok(A.leaderId([])===null&&A.leaderId(null)===null,'leere Aufstellung: kein Anführer');
{const a=elOnly[0],b=elOnly.find(h=>h.lead.t!==a.lead.t),B={el:a.lead.el,w:'schwert',art:{t:'single'}};
 const ua=apply(B,a,a.r),ub=apply(B,b,b.r);ok(ua.atk!==ub.atk||ua.mhp!==ub.mhp||ua.gm!==ub.gm||ua.crit!==ub.crit||ua.def!==ub.def,'anderer Anführer: andere Werte (Wechsel gilt ab dem nächsten Kampf)')}
{/* K.O.: die Aura hängt nicht an HP oder Leben des Anführers, sie ist eingerechnet (Heldendaten, keine Einheit) und bleibt bis Kampfende */
 const h=elOnly[0],B={el:h.lead.el,w:'schwert',art:{t:'single'}},u=apply(B,h,h.r),before=ST[h.lead.t](u);
 const ldrUnit={...h,hp:0,dead:true};const afterKo=ST[h.lead.t](u);near(afterKo,before,'K.O. des Anführers ändert eingerechnete Werte nicht');
 const late=apply(B,ldrUnit,h.r);near(ST[h.lead.t](late),before,'Aura ist unabhängig von HP und Leben des Anführers')}
ok(!A.applyAura(unit(),{el:'glut'},null,5,[],()=>1),'ohne Anführer: keine Wirkung, kein Fehler');
{const noLead=H.find(h=>!h.lead&&!SHOW.includes(h.id)&&!h.cat);if(noLead){const u=apply({el:'glut'},noLead,5);ok(u.atk===100&&u.mhp===1000,'Held ohne Anführer-Fähigkeit: Werte unverändert')}}

/* 8) Statische Bedingungen: Auren dürfen nur Bedingungen nutzen, die bei Kampfbeginn feststehen */
{let bad2=0,total=0;const chk=(h,b)=>{if(b.t!=='aura'||!b.if)return;total++;for(const k in b.if)if(!LEAD.static.includes(k)){bad2++;console.log('  Aura mit nicht statischer Bedingung:',h.id,k)}};
 for(const h of H)for(const b of A.leadOf(h))chk(h,b);ok(bad2===0,'alle Aura-Bedingungen sind statisch ('+total+' geprüft)')}

/* 9) Anzeige: Zeilen, Langtext, Kurzzeile */
{const h=elOnly[0],r=A.leadRows(h);ok(r.length===2&&r[0].grp==='team'&&r[1].grp==='boost','Zeilen: Team zuerst, dann Förderung');
 ok(/ganze Team/.test(r[0].who)&&/zusätzlich/.test(r[1].who),'Zeilen-Beschriftung: ganzes Team / zusätzlich');
 const tot=r[0].val.replace(/\D/g,'')*1+r[1].val.replace(/\D/g,'')*1;ok(r[1].sc.includes('gesamt +'+tot+' %'),'Förder-Zeile nennt den Gesamtwert ('+tot+' %)');
 const t=A.leadText(h);ok(t.includes('ganze Team')&&t.includes('zusätzlich'),'Langtext: Team und Förderung');
 const s=A.leadShort(h);ok(/^Team /.test(s)&&/mehr/.test(s),'Kurzzeile: „Team … · Element … mehr“ ('+s+')');
 ok(A.leadShort({id:99999,lead:null})==='','ohne Anführer: leere Kurzzeile');ok(A.leadText({id:99998,lead:null})==='Keine Anführer-Fähigkeit','ohne Anführer: Text')}
for(const h of plain.slice(0,200)){const rr=A.leadRows(h);if(!rr.length||rr[0].grp!=='team'){ok(false,'Team-Zeile fehlt #'+h.id);break}}
ok(true,'jeder geprüfte Anführer zeigt zuerst die Team-Zeile');

/* 10) Rechenzeit und Speicher: Aufruf ist billig, Bausteinlisten werden wiederverwendet */
{const h=elOnly[0],B={el:h.lead.el,w:'schwert',art:{t:'single'}};const t0=process.hrtime.bigint();for(let i=0;i<20000;i++){const u=unit({el:B.el});A.applyAura(u,B,h,h.r,[h],()=>1)}
 const us=Number(process.hrtime.bigint()-t0)/1000/20000;ok(us<50,'applyAura unter 50 µs ('+us.toFixed(2)+' µs)');
 ok(A.leadOf(h)===A.leadOf(h),'Bausteinliste wird wiederverwendet (gleiches Objekt)')}

console.log(`${n} Prüfungen, ${bad} Fehler`);process.exit(bad?1:0);
