/* Tests für Patch 0.21 C: Skill-Kurven (Kunst < Meister < Ultra), Kunst-Muster, Anführer-Pool, Ausrüstungs-/Wächterstein-Boni.
   Aufruf: node tests/vielfalt.js <www-Ordner> [Port]
   Ohne Port: reine Regeln und Quelltext. Mit Port (Server auf <www>, Playwright): Boni wirken im Kampf, grüne Werte im Helden-Menü, Wechsel-Vorschau. */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3];
const ctx={console,Math};vm.createContext(ctx);
for(const f of['progression.js','data.js','abilities.js','rates.js','sonder.js'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8')+'\n',ctx,{filename:f});
vm.runInContext('this.__H=HEROES;this.__A=ABIL;this.__E=ELEM',ctx);
const H=ctx.__H,A=ctx.__A,ELEM=ctx.__E;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}else if(process.env.V)console.log('  ok',m)};
const near=(a,b,m,e=1e-9)=>ok(Math.abs(a-b)<e,m+` (${a} ≠ ${b})`);
const STD=H.filter(h=>!h.cat&&h.art);

/* 1) Skill-Kurven: Skill-Level 1 wie vorher, jede Stufe spürbar mehr, Hierarchie Kunst < Meister < Ultra in Grundwert UND Zuwachs */
{const S=A.SKILL;near(A.skMul('art',1),1,'Kunst Stufe 1 wie vorher');near(A.skMul('ms',1),1.6,'Meisterkunst Stufe 1 wie vorher (×1,6)');near(A.skMul('ult',1),2.4,'Ultra Stufe 1 wie vorher (×2,4)');
 for(const k of['art','ms','ult'])for(let l=2;l<=10;l++){const g=A.skMul(k,l)/A.skMul(k,l-1)-1;ok(g>=.05,`${k} Stufe ${l}: +${(g*100).toFixed(1)} % (mindestens 5 %)`);near(A.skMul(k,l)-A.skMul(k,l-1),S[k].base*S[k].lv,`${k}: gleicher Zuwachs je Stufe`)}
 ok(S.art.lv<S.ms.lv&&S.ms.lv<S.ult.lv,'Zuwachs je Stufe: Kunst < Meister < Ultra');
 for(let l=1;l<=10;l++)ok(A.skMul('art',l)<A.skMul('ms',l)&&A.skMul('ms',l)<A.skMul('ult',l),'Hierarchie auf Stufe '+l);
 ok(A.skMul('art',10)/A.skMul('art',1)>=1.8&&A.skMul('ult',10)/A.skMul('ult',1)>=2.3,'Stufe 10 gegen 1: Kunst ≥ ×1,8, Ultra ≥ ×2,3');
 near(A.skMul('art',0),1,'Skill-Level unter 1 zählt als 1');near(A.skMul('ult',99),A.skMul('ult',10),'Skill-Level über 10 zählt als 10');
 /* Heilung, Schilde, Debuffs bleiben bei ABIL.pwr (Patch 0.8), Skill-Kurven betreffen nur Schaden */
 near(A.pwr(5,1),1.72,'Kunstkraft (Wirkung) unverändert')}
console.log('1) Skill-Kurven');

/* 2) Kunst-Muster: je Kunstart mehrere, Muster 0 = alte Vorlage, alle Bausteine bekannt, feste Zuordnung je Held, gute Verteilung */
const OPS=['dmg','status','fx','heal','gauge','shield','tbuff','cost'],TGS=['self','team','foeAll','foeT','foeRand','allyLow','foeFront','foeBack','foeFlank','foeAdj','foeLow','foeHigh','foeChain'];
{for(const t in A.PAT){const L=A.PAT[t];ok(L.length>=4,t+': mindestens 4 Muster');ok(L[0].steps===A.ART_TPL[t],t+': Muster 0 ist die alte Vorlage');
   ok(new Set(L.map(p=>p.n)).size===L.length,t+': Namen eindeutig');
   for(const p of L.slice(1)){ok(!!p.d,t+'/'+p.n+': Beschreibung');for(const s of p.steps){ok(OPS.includes(s.op),p.n+': Baustein '+s.op);if(s.to&&typeof s.to==='string')ok(TGS.includes(s.to),p.n+': Ziel '+s.to);
     if(s.op==='dmg')ok(s.k>0&&s.k<=3,p.n+': Schadensfaktor begrenzt');if(s.op==='cost')ok(s.v>0&&s.v<=.15,p.n+': Risiko höchstens 15 % HP');if(s.chain)ok(s.chain.n<=4&&s.chain.fall<1,p.n+': Kette begrenzt')}
     for(const b of p.bonus||[])for(const k in b.if)ok(!!A.CONDS[k],p.n+': Bedingung '+k)}
   /* Gesamtkraft ähnlich der Vorlage: Summe der Schadensfaktoren gegen 1 Ziel bei 3 Gegnern, Spanne ×0,6–1,6 */
 }
 const dmgSum=(st,foes)=>st.filter(s=>s.op==='dmg').reduce((a,s)=>a+s.k*(s.to==='foeAll'?foes:s.to==='foeFlank'?Math.min(2,foes):s.to==='foeAdj'?Math.min(2,foes-1):s.chain?[1,.6,.36,.22].slice(0,foes).reduce((x,y)=>x+y,0):1)*(s.hits?s.hits.base+2:1),0);
 for(const t of['aoe','single','multi']){const base=dmgSum(A.PAT[t][0].steps,3);for(const p of A.PAT[t]){const r=dmgSum(p.steps,3)/base;ok(r>.6&&r<1.6,`${t}/${p.n}: Gesamtschaden ×${r.toFixed(2)} der Vorlage`)}}
 const cnt={};let same=0;for(const h of STD){const p=A.patOf(h);if(!p)continue;const k=h.art.t+'/'+p.n;cnt[k]=(cnt[k]||0)+1;if(A.patOf(h)===p)same++}
 ok(same===STD.filter(h=>A.patOf(h)).length,'Zuordnung ist fest (gleicher Held, gleiches Muster)');
 for(const t in A.PAT){const tot=STD.filter(h=>h.art.t===t&&A.patOf(h)).length,used=A.PAT[t].filter(p=>cnt[t+'/'+p.n]>0).length;
   ok(used===A.PAT[t].length,t+': alle Muster kommen vor ('+used+'/'+A.PAT[t].length+')');
   for(const p of A.PAT[t])ok((cnt[t+'/'+p.n]||0)/tot<.45,t+'/'+p.n+': höchstens 45 % der Helden')}
 const classic=STD.filter(h=>{const p=A.patOf(h);return p&&p===A.PAT[h.art.t][0]}).length/STD.length;ok(classic<.35,'nur noch '+Math.round(classic*100)+' % mit alter Vorlage');
 /* Sonder- und Beispiel-Helden behalten ihre eigenen Bausteine */
 for(const id of A.showIds())ok(!A.patOf(H[id]),'Beispiel-Held #'+id+' ohne Muster');
 /* Anzeige: Muster-Zeile mit Name und Beschreibung */
 const h=STD.find(x=>{const p=A.patOf(x);return p&&p.d});const r=A.artRows(h);ok(r[0]&&r[0].chip==='MUSTER'&&r[0].val===A.patOf(h).n&&r.length>=2,'Heldenseite zeigt Muster und Bausteine')}
console.log('2) Kunst-Muster');

/* 3) Ziel-Muster auf einer Gegnerreihe */
{const F=[0,1,2,3].map(i=>({i,hp:100-i*20,mhp:100,dead:false}));F[3].hp=5;const x={c:{},t:F[1],heroes:[],foes:F,turn:1,chain:0};const T=b=>A.targets({to:b},x).map(f=>f.i).join();
 ok(T('foeFlank')==='0,3','Flanke: erster und letzter');ok(T('foeAdj')==='0,2','Nachbarn des Ziels');ok(T('foeLow')==='3','schwächster Gegner (Anteil HP)');ok(T('foeHigh')==='0','stärkster Gegner');
 ok(T('foeFront')==='0'&&T('foeBack')==='3','vorderster und hinterster');ok(T('foeChain')==='1,0,2,3','Kette beginnt beim Ziel');
 F[0].dead=true;F[3].dead=true;ok(T('foeFlank')==='1,2'&&T('foeAdj')==='2','Gefallene zählen nicht');F[2].dead=true;ok(T('foeFlank')==='1','ein Gegner: Flanke = er selbst')}
console.log('3) Ziel-Muster');

/* 4) Anführer-Pool: breite Auswahl, nur statische Bedingungen, ein Pool-Baustein je Anführer, Platzhalter aufgelöst, Grenzen */
{const P=A.LPOOL;ok(P.length>=20,'mindestens 20 Pool-Bausteine ('+P.length+')');ok(new Set(P.map(p=>p.stat)).size>=9,'mindestens 9 verschiedene Werte');
 ok(new Set(P.map(p=>p.n)).size===P.length,'Namen eindeutig');for(const p of P){ok(A.LEAD.keys.includes(p.stat),p.n+': bekannter Wert');if(p.if)for(const k in p.if)ok(A.LEAD.static.includes(k),p.n+': statische Bedingung')}
 for(const k of['start','regen','eva'])ok(A.LEAD.cap[k]>0&&A.LEAD.cap[k]<=.6,'Obergrenze für '+k);
 A.setPool(true);let one=0,used=new Set(),ph=0,els=new Set();
 for(const h of STD.filter(x=>x.lead&&!A.showIds().includes(x.id))){const pl=A.leadOf(h).filter(b=>b.pool);if(pl.length===1)one++;if(!pl[0])continue;used.add(pl[0].name);
   const s=JSON.stringify(pl[0]);if(s.includes('@'))ph++;if(pl[0].to&&pl[0].to.el)els.add(pl[0].to.el)}
 const nl=STD.filter(x=>x.lead&&!A.showIds().includes(x.id)).length;ok(one===nl,'jeder Anführer hat genau einen Pool-Baustein ('+one+'/'+nl+')');
 ok(used.size===P.length,'alle Pool-Bausteine werden vergeben ('+used.size+')');ok(ph===0,'alle Platzhalter aufgelöst');ok(els.size>=10,'Element-Kombinationen über '+els.size+' Elemente');
 /* Wirkung: start/regen/eva werden eingebacken, Summe begrenzt */
 const u={atk:100,def:50,mhp:1000,hp:1000,gm:1,crit:.1,gauge:0,el:'glut',w:'schwert',role:'spd',art:{t:'single'},er:5,st:{}};
 const ldr={id:999001,r:5,el:'glut',lead:{t:'atk',v:10},art:{t:'single'}};
 const leadOfOrig=A.leadOf;let pick=P.findIndex(p=>p.stat==='eva'&&!p.to&&!p.if);ok(pick>=0,'Pool hat Ausweichen für alle');
 const L=A.leadOf(ldr);ok(L.length===2&&L[1].pool,'Testanführer bekommt Pool-Baustein');
 A.applyAura(u,{el:'glut',w:'schwert',role:'spd',art:{t:'single'}},ldr,5,[ldr],()=>1);ok(u.la===1,'Aura einmal angewandt');
 /* Ein Anführer mit Startleiste: wirkt als Leistand bei Kampfbeginn, höchstens LEAD.cap.start */
 for(const h of STD.filter(x=>x.lead)){const b=A.leadOf(h).find(z=>z.pool&&z.stat==='start'&&!z.to&&!z.if);if(!b)continue;const v={...u,gauge:0,la:0};
   A.applyAura(v,{el:v.el,w:v.w,role:v.role,art:v.art},h,14,[h],()=>1);ok(v.gauge>0&&v.gauge<=A.LEAD.cap.start*100,'Startleiste '+v.gauge+' % (#'+h.id+')');break}
 for(const h of STD.filter(x=>x.lead)){const b=A.leadOf(h).find(z=>z.pool&&z.stat==='regen'&&!z.to&&!z.if);if(!b)continue;const v={...u,la:0};
   A.applyAura(v,{el:v.el,w:v.w,role:v.role,art:v.art},h,14,[h],()=>1);ok(v.lreg>0&&v.lreg<=A.LEAD.cap.regen,'Regeneration je Runde '+v.lreg);break}
 /* Anzeige: Zeile mit neuem Wert */
 const hh=STD.find(x=>x.lead&&A.leadOf(x).some(b=>b.pool&&b.stat==='eva'));const rows=A.leadRows(hh);ok(rows.some(r=>r.chip==='AUS'),'Heldenseite zeigt Ausweichen-Zeile');
 ok(/Ausweichen/.test(A.leadText(hh)),'Langtext nennt Ausweichen')}
console.log('4) Anführer-Pool');

/* 5) Quelltext: Kampf nutzt die zentralen Kurven, Anzeige getrennt von der Rechnung */
{const G=fs.readFileSync(path.join(dir,'game.js'),'utf8');
 ok(/p=a\.p\*ABIL\.skMul\(ms\?'ms':'art',h\.kl\)/.test(G),'doArt: Schaden aus ABIL.skMul (Kunst/Meister)');ok(/doUlt\(h\)\{const p=h\.art\.p\*ABIL\.skMul\('ult',h\.kl\)/.test(G),'doUlt: Schaden aus ABIL.skMul');
 ok(!/ms\?1\.6:1/.test(G)&&!/2\.4\*p/.test(G),'keine verstreuten Faktoren 1,6/2,4 mehr im Kampfcode');
 ok(/op==='cost'/.test(G)&&/h\.eva>0&&Math\.random\(\)<h\.eva/.test(G)&&/h\.lreg>0/.test(G),'Risiko, Ausweichen und Regeneration im Kampf');
 ok(/function gearInfo\(h\)/.test(G)&&/function eqPreview\(h,slot,u\)/.test(G),'Bonus-Rechnung als eigene Funktionen');
 const D=G.slice(G.indexOf('function drawBattle'),G.indexOf('function drawBattle')+20000);ok(!/gearInfo|eqPreview|skMul/.test(D),'keine Bonus-Rechnung im Zeichner')}
console.log('5) Quelltext');

if(!PORT){console.log(`${n} Prüfungen, ${bad} Fehler (ohne Browser)`);process.exit(bad?1:0)}

/* 6) Browser: Ausrüstung und Wächterstein wirken in Werten und Kampf, grüne Bonuswerte im Helden-Menü, Wechsel-Vorschau */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:412,height:860}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(1200);
  const r=await pg.evaluate(()=>{if(typeof story!=='undefined'&&story)endStory();const st=document.getElementById('story');if(st)st.remove();
    const id=save.team[0],h=HEROES[id],o=save.owned[id];o.eq=[null,null];o.tal=null;
    const s0=stats(h),g0=gearInfo(h);
    const mk=(t,u)=>{for(let i=0;i<400;i++){const it=makeItem(30,4,u);if(it.t===t){it.u=u;return it}}return null};const a=mk('atk',900001),c=mk('hp',900002);save.items.push(a,c);
    const pv=eqPreview(h,0,a.u),s1x=stats(h);
    o.eq=[a.u,c.u];const s1=stats(h),g1=gearInfo(h);
    const T={u:900003,e:'guard',r:4,v:12};save.tals.push(T);o.tal=T.u;const g2=gearInfo(h);
    det=h;show('detail');renderDetail();const greens=[...document.querySelectorAll('#dStats .eqb')].map(e=>e.textContent);
    /* Kampf: Einheit trägt dieselben Werte (ohne Anführer-Aura: Vergleich mit stats) */
    startBattle(stageData(1));const u=heroes.find(x=>x.id===id);
    const out={s0:{atk:s0.atk,hp:s0.hp},s1:{atk:s1.atk,hp:s1.hp},g0:{atk:g0.atk,hp:g0.hp},g1:{atk:g1.atk,hp:g1.hp},tal:g2.tal,pv,unchanged:s1x.atk===s0.atk,greens,
      uTal:u&&u.tal,uAtkRatio:u?u.atk/s1.atk:0};
    o.eq=[null,null];o.tal=null;save.items=save.items.filter(x=>x.u<900000);save.tals=save.tals.filter(x=>x.u<900000);return out});
  ok(r.g0.atk===0&&r.g0.hp===0,'ohne Ausrüstung kein Bonus');ok(r.s1.atk>r.s0.atk&&r.g1.atk===r.s1.atk-Math.round(r.s1.atk/(1+(r.s1.atk/r.s0.atk-1))),'Angriffs-Teil erhöht ANG wirksam (+'+(r.s1.atk-r.s0.atk)+')');
  ok(r.s1.hp>r.s0.hp&&r.g1.hp>0,'HP-Teil erhöht HP wirksam (+'+(r.s1.hp-r.s0.hp)+')');ok(Math.abs(r.g1.atk-(r.s1.atk-r.s0.atk))<=2,'grüner Wert = echter Zuwachs ('+r.g1.atk+' / '+(r.s1.atk-r.s0.atk)+')');
  ok(r.pv.atk===r.s1.atk-r.s0.atk&&r.unchanged,'Wechsel-Vorschau zeigt den Zuwachs und ändert nichts ('+r.pv.atk+')');
  ok(r.tal&&r.tal.e==='guard'&&r.tal.v===12,'Wächterstein in der Bonus-Rechnung');ok(r.uTal&&r.uTal.e==='guard','Wächterstein wirkt im Kampf (Einheit trägt ihn)');
  ok(r.uAtkRatio>=1-1e-9,'Kampf-Einheit hat mindestens die Menü-Werte (Aura kommt dazu)');
  ok(r.greens.some(t=>t==='+'+r.g1.atk||t.includes(String(r.g1.atk)))&&r.greens.some(t=>/−12 %/.test(t)),'Helden-Menü zeigt grüne Werte: '+r.greens.join(' | '));
  ok(errs.length===0,'keine Seitenfehler '+errs.slice(0,2));
  console.log(`${n} Prüfungen, ${bad} Fehler`);await b.close();process.exit(bad?1:0)})();
