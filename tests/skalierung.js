/* Tests für die Wirkungsstärke der Künste (ab Patch 0.8): Schaden, Heilung, Debuffs und Schilde wachsen mit Entwicklungsstufe und Skill-Level,
   mit Grenzen gegen Hochschaukeln. Aufruf: node tests/skalierung.js <www-Ordner>   – braucht keinen Browser. */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www');
const ctx={console,Math};vm.createContext(ctx);
for(const f of['progression.js','data.js','abilities.js'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8')+'\n',ctx,{filename:f});
vm.runInContext('this.__A=ABIL;this.__H=HEROES',ctx);
const A=ctx.__A,H=ctx.__H,P=A.POW;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const near=(a,b,m,e=1e-9)=>ok(Math.abs(a-b)<e,m+` (${a} ≠ ${b})`);
const ERS=[1,2,3,4,5,6,7,8,9,10,11,12,13,14],KLS=[1,2,3,4,5,6,7,8,9,10];
const mono=(f,m)=>{for(const k of KLS){let p=-Infinity;for(const e of ERS){const v=f(e,k);ok(v>=p-1e-12,m+` nicht fallend über Stufen (kl ${k}, ${e}★: ${v} < ${p})`);p=v}}
  for(const e of ERS){let p=-Infinity;for(const k of KLS){const v=f(e,k);ok(v>=p-1e-12,m+` nicht fallend über Skill-Level (${e}★, kl ${k})`);p=v}}};
const pw=A.pwr;

/* 1) Kunstkraft stimmt mit der Schadensformel im Spiel überein (Schaden wächst schon über art.p und akl, daher keine zweite Quelle) */
for(const h of H.slice(0,120)){if(!h.art)continue;near(h.art.p,1+P.tier*(h.r-1),'art.p = 1+.18·(r-1) bei #'+h.id)}
for(const k of KLS)near(pw(1,k),1+P.lvl*(k-1),'Skill-Faktor wie akl bei kl '+k);
near(pw(1,1),1,'pwr(1★,1)=1');
mono(pw,'Kunstkraft');

/* 2) Grundwerte bleiben bis zur Referenz (5★, Skill-Level 1) wie vorher */
for(const e of[1,2,3,4,5])for(const k of[1]){const p=pw(e,k);
  near(A.dotMul(p),1,'DoT bis Referenz unverändert '+e+'★');near(A.markBonus('brk',p),.3,'Rüstungsbruch bis Referenz ×1,3 '+e+'★');near(A.markBonus('aeth',p),.2,'Aetherbruch ×1,2 '+e+'★');
  near(A.shieldCut(p),.5,'Schild halbiert bis Referenz '+e+'★');ok(A.shieldHits(p)===1,'Schildstatus fängt 1 Treffer '+e+'★');
  near(A.ultHeal(p),.3,'Ultra-Heilung 30 % bis Referenz '+e+'★');near(A.reviveFrac(.2,p),.2,'Wiederbelebung unverändert '+e+'★')}
near(A.dotMul(undefined),1,'ohne Kunstkraft: DoT Grundwert');near(A.markBonus('brk',undefined),.3,'ohne Kunstkraft: Bruch');near(A.shieldCut(0),.5,'ohne Kunstkraft: Schild');ok(A.shieldHits(undefined)===1,'ohne Kunstkraft: 1 Treffer');
near(A.markBonus('keinesolche',3),0,'unbekannte Markierung = 0');

/* 3) Debuffs, Schilde, Ultra-Heilung, Wiederbelebung: steigen mit Stufe und Skill-Level, höchstens bis zur Grenze */
mono((e,k)=>A.dotMul(pw(e,k)),'Gift/Brand/Seuche');
mono((e,k)=>A.markBonus('brk',pw(e,k)),'Rüstungsbruch');
mono((e,k)=>A.markBonus('aeth',pw(e,k)),'Aetherbruch');
mono((e,k)=>A.shieldCut(pw(e,k)),'Schild-Minderung');
mono((e,k)=>A.shieldHits(pw(e,k)),'Schild-Treffer');
mono((e,k)=>A.ultHeal(pw(e,k)),'Ultra-Heilung');
mono((e,k)=>A.reviveFrac(.2,pw(e,k)),'Wiederbelebung');
mono((e,k)=>A.buffPow(.25,.05,e,1+P.lvl*(k-1)),'Angriffs-Buff');
ok(A.dotMul(pw(14,10))>A.dotMul(pw(6,1)),'14★/Level 10 vergiftet stärker als 6★/Level 1');
ok(A.markBonus('brk',pw(14,10))>A.markBonus('brk',pw(6,1)),'Rüstungsbruch wächst von 6★ auf 14★');
ok(A.shieldCut(pw(14,10))>A.shieldCut(pw(6,1)),'Schild mindert mehr auf 14★');
ok(A.shieldHits(pw(14,10))>A.shieldHits(pw(6,1)),'Schild fängt mehr Treffer auf 14★');
ok(A.ultHeal(pw(14,10))>A.ultHeal(pw(6,1)),'Ultra-Heilung wächst');

/* 4) Obergrenzen */
for(const e of ERS)for(const k of KLS){const p=pw(e,k);
  ok(A.dotMul(p)<=P.dot.max+1e-12,'DoT-Grenze');ok(A.markBonus('brk',p)<=P.mark.brk.cap+1e-12,'Bruch-Grenze');ok(A.markBonus('aeth',p)<=P.mark.aeth.cap+1e-12,'Aetherbruch-Grenze');
  ok(A.shieldCut(p)<=P.shield.cutMax+1e-12,'Schild-Grenze');ok(A.shieldHits(p)<=P.shield.hits.max,'Schildtreffer-Grenze');ok(A.ultHeal(p)<=P.heal.ult.max+1e-12,'Ultra-Heil-Grenze');ok(A.reviveFrac(.2,p)<=P.heal.revive.max+1e-12,'Wiederbelebungs-Grenze');
  ok(A.buffPow(.25,.05,e,1+P.lvl*(k-1))<=P.buffCap+1e-12,'Buff-Grenze')}
ok(A.shieldCut(1e9)===P.shield.cutMax&&A.shieldHits(1e9)===P.shield.hits.max&&A.dotMul(1e9)===P.dot.max,'extreme Kunstkraft bleibt in den Grenzen');

/* 5) Heilung: bis 100 % wie vorher, der Überschuss wird zu Regeneration (steigt weiter statt abgeschnitten zu werden) */
const heal={base:.2,per:.05};
const hc=(e,k)=>A.healCalc(heal,e,0,1+P.lvl*(k-1));
for(const e of ERS)for(const k of KLS){const r=hc(e,k);ok(r.frac<=1,'Heilanteil ≤ 100 %');ok(r.reg>=0&&r.reg<=P.heal.regen.max+1e-12,'Regeneration in Grenzen');ok(r.frac+r.over>=r.frac,'Überschuss nie negativ');
  near(r.frac+r.over,Math.max(r.frac,((heal.base+heal.per*e)*(1+P.lvl*(k-1)))),'Heilung+Überschuss = ungekappte Heilung '+e+'★ kl'+k)}
mono((e,k)=>hc(e,k).frac+hc(e,k).reg,'Heilung inkl. Regeneration');
near(hc(5,1).frac,Math.min(1,(heal.base+heal.per*5)),'Heilanteil 5★ Level 1 wie vorher');ok(hc(5,1).reg===0,'5★ Level 1: keine Regeneration');
ok(hc(14,1).over>0||hc(14,10).over>0,'auf hohen Stufen entsteht Überschuss');
ok(hc(14,10).reg>hc(10,1).reg||hc(14,10).reg===P.heal.regen.max,'Regeneration wächst auf hohen Stufen');
near(A.healCalc({base:.2},5,.1,1).frac,Math.min(1,(.2+.1)),'Bonus bk wird addiert, per fehlt = 0');

/* 5b) Synergie- und Zustands-Boni: bis zur Referenz neutral, darüber wachsend, mit Grenzen */
for(const e of[1,3,5]){const p=pw(e,1);for(const n of[0,1,2,5])near(A.stateDmg(p,n),1,'Zustands-Bonus neutral bis Referenz '+e+'★ n'+n);near(A.lowHeal(p,.1),0,'Notfall-Heilung neutral bis Referenz');ok(A.durBonus(p,true)===0,'Dauer-Bonus neutral bis Referenz')}
for(const k of KLS)for(const e of ERS){const p=pw(e,k);near(A.stateDmg(p,0),1,'ohne Schwächung kein Zustands-Bonus');near(A.lowHeal(p,.5),0,'Notfall-Heilung nur unter der Schwelle');ok(A.durBonus(p,false)===0,'Dauer-Bonus nur für eigenes Element');
  for(const n of[1,2,3,6])ok(A.stateDmg(p,n)<=1+P.syn.debuff.cap+1e-12,'Zustands-Bonus-Grenze');ok(A.lowHeal(p,.1)<=P.syn.low.cap+1e-12,'Notfall-Grenze');ok(A.durBonus(p,true)<=P.syn.dur.n,'Dauer-Grenze')}
mono((e,k)=>A.stateDmg(pw(e,k),2),'Zustands-Bonus (2 Schwächungen)');
mono((e,k)=>A.lowHeal(pw(e,k),.1),'Notfall-Heilung');
mono((e,k)=>A.durBonus(pw(e,k),true),'Dauer-Bonus');
for(const e of ERS){let q=0;for(const n of[0,1,2,3,4,5,6]){const v=A.stateDmg(pw(e,10),n);ok(v>=q-1e-12,'mehr Schwächungen = nicht weniger Schaden ('+e+'★)');q=v}}
ok(A.stateDmg(pw(14,10),3)>A.stateDmg(pw(7,1),3),'Zustands-Bonus wächst von 7★ auf 14★');
ok(A.lowHeal(pw(14,10),.1)>A.lowHeal(pw(7,1),.1),'Notfall-Heilung wächst');
ok(A.durBonus(pw(14,10),true)===1&&A.durBonus(pw(6,1),true)===0,'Dauer-Bonus erst auf hohen Stufen');

/* 6) Spiel-Einbindung (Quelltext): keine Logik im Zeichner, keine festen Werte mehr an den Stellen */
const G=fs.readFileSync(path.join(dir,'game.js'),'utf8');
ok(!/d\*=1\.3;if\(def\.st&&def\.st\.aeth/.test(G),'Rüstungsbruch nicht mehr fest ×1,3');
ok(/ABIL\.markBonus\('brk'/.test(G)&&/ABIL\.shieldCut\(shieldPw\)/.test(G)&&/ABIL\.dotMul\(/.test(G)&&/ABIL\.healCalc\(/.test(G)&&/ABIL\.ultHeal\(/.test(G)&&/ABIL\.buffPow\(/.test(G)&&/ABIL\.stateDmg\(/.test(G)&&/ABIL\.lowHeal\(/.test(G)&&/ABIL\.durBonus\(/.test(G),'Spiel nutzt die zentralen Funktionen');
const draw=G.slice(G.indexOf('function drawBattle'),G.indexOf('function drawBattle')+6000);
ok(!/ABIL\.(pwr|dotMul|markBonus|shieldCut|healCalc|stateDmg|lowHeal|durBonus)/.test(draw),'drawBattle ruft keine Wirkungs-Rechnung');

console.log(n+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0);
