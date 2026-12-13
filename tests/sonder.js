/* Tests für die Sonder-Kategorie (sonder.js): Kategorie-Filter, Waffen, Archetyp-Bausteine, Tickets, Beschwörung, Spielstand.
   Aufruf: node tests/sonder.js <www-Ordner>   – braucht keinen Browser. */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www');
const ctx={console,Math};vm.createContext(ctx);
for(const f of['data.js','abilities.js','rates.js','sonder.js'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8')+'\n',ctx,{filename:f});
vm.runInContext('this.__H=HEROES;this.__NH=NH;this.__A=ABIL;this.__S=SND;this.__WEAP=WEAP;this.__WK=WK;this.__WNEW=WNEW;this.__ELS=ELS;this.__SUM=SUMMON;this.__RW=rollWeighted',ctx);
const H=ctx.__H,NH=ctx.__NH,A=ctx.__A,S=ctx.__S,WEAP=ctx.__WEAP,WK=ctx.__WK,ELS=ctx.__ELS;
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const seeded=seed=>{let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}};
const sv=(o={})=>Object.assign({gems:100,stk:0,spity:0,sgift:0,owned:{}},o);

/* 1) Kategorie und Filter */
const SO=S.list(),ST=H.filter(h=>!S.isSonder(h));
ok(SO.length===198,'198 Sonder-Helden ('+SO.length+')');
ok(ST.length===NH&&NH===866,'866 Standard-Helden bleiben unverändert ('+ST.length+', NH '+NH+')');
ok(H.length===NH+198,'Helden gesamt '+H.length);
ok(H.every((h,i)=>h.id===i),'IDs laufen lückenlos');
ok(SO.every(h=>h.id>=NH&&h.cat==='sonder'&&S.ARCHK.includes(h.arch)&&h.nw==='5.0'),'Sonder-Helden: id, cat, arch, nw');
ok(ST.every(h=>!h.cat&&!h.arch),'Standard-Helden tragen keine Kategorie');
for(const k of S.ARCHK){const l=SO.filter(h=>h.arch===k);ok(l.length===33,k+': 33 Helden ('+l.length+')');
  ok(new Set(l.map(h=>h.el)).size===11,k+': alle 11 Elemente');ok(l.every(h=>[3,4,5].includes(h.r)),k+': nur 3★–5★');
  ok(l.every(h=>h.w===S.ARCH[k].w),k+': trägt die Leitwaffe')}
ok(new Set(H.map(h=>h.name)).size===H.length,'Namen sind eindeutig');
ok(S.matches(SO[0],'sonder')&&!S.matches(ST[0],'sonder'),'Filter „sonder“');
ok(!S.matches(SO[0],'standard')&&S.matches(ST[0],'standard'),'Filter „standard“');
ok(S.matches(SO[0],'alle')&&S.matches(ST[0],'alle')&&S.matches(ST[0],''),'Filter „alle“/leer');
ok(S.matches(SO[0],SO[0].arch)&&!S.matches(ST[0],SO[0].arch),'Archetyp-Filter');
ok(H.filter(h=>S.matches(h,'sonder')).length===198&&H.filter(h=>S.matches(h,'standard')).length===NH,'Filterzahlen');
ok(S.archName(SO[0]).length>0&&S.archName(ST[0])==='','Archetyp-Name nur bei Sonder');

/* 2) Waffen */
ok(S.WEAPONS.length===6&&S.WEAPONS.every(w=>w.sonder===1&&WK[w.k]===w||WK[w.k]&&WK[w.k].sonder===1),'6 ungewöhnliche Waffen in WK');
ok(WEAP.filter(w=>w.sonder).length===6,'6 Sonder-Waffen in WEAP');
ok(WEAP.filter(w=>!w.sonder).length>=17,'Standard-Waffen bleiben ('+WEAP.filter(w=>!w.sonder).length+')');
ok(ctx.__WNEW['5.0'].length===6,'WNEW 5.0 listet die 6 Waffen');
ok(ST.every(h=>!WK[h.w].sonder),'Standard-Helden tragen nie eine Sonder-Waffe');
ok(SO.every(h=>WK[h.w]&&WK[h.w].sonder===1),'Sonder-Helden tragen nur Sonder-Waffen');
ok(S.WEAPONS.every(w=>['tank','sup','spd','bal','atk'].includes(w.role)&&['aoe','guard','buff','single','heal'].includes(w.art)),'Waffen: Rolle und Kunstart gültig');
ok(SO.every(h=>h.art.t===WK[h.w].art),'Kunstart folgt der Waffe');

/* 3) Bausteine (Archetyp-Fähigkeiten) */
const OPS=['dmg','status','fx','heal','gauge','shield','tbuff'],ELST=A.ARCH;
ok(A.isArch&&S.ARCHK.every(k=>A.ARCH[k]),'Alle 6 Archetypen haben Bausteine');
for(const k of S.ARCHK){const h=SO.find(q=>q.arch===k&&q.r===5),ld=A.leadOf(h),st=A.stepsOf(h);
  ok(ld.length>=2,k+': mehrere Anführer-Bausteine ('+ld.length+')');
  /* Regel ab Patch 0.7: Basis fürs Team + Förderung fürs Element; zusammen ergibt es den alten Wert (ohne Element: ein Baustein mit dem vollen Wert) */
  ok(ld[0].stat===({atk:'atk',hp:'hp',def:'def',gauge:'gauge',crit:'crit'}[h.lead.t]||h.lead.t)&&ld[0].v+(h.lead.el&&ld[1].grp==='boost'?ld[1].v:0)===h.lead.v,k+': alter Anführerwert bleibt erhalten (Basis + Förderung)');
  for(const b of ld){ok(b.t==='aura','aura '+k);if(b.if)for(const c in b.if)ok(!!A.CONDS[c],'Bedingung '+c+' bekannt ('+k+')')}
  for(const s of[...st.steps,...st.extra,...A.passivesOf(h)]){ok(OPS.includes(s.op),'Op '+s.op+' bekannt ('+k+')');if(s.if)for(const c in s.if)ok(!!A.CONDS[c],'Bedingung '+c+' bekannt ('+k+')')}
  for(const b of st.bonus)for(const c in b.if)ok(!!A.CONDS[c],'Bonus-Bedingung '+c+' ('+k+')');
  ok(st.extra.length+st.bonus.length>=1,k+': mindestens ein Twist');
  ok(A.artRows(h).length>=1&&A.leadRows(h).length>=2,k+': Zeilen für die Heldenseite');
  ok(A.isShow(h),k+': zählt als Baustein-Held')}
ok(A.CONDS.foeAnySt,'Bedingung foeAnySt vorhanden');
{const x={c:{},t:{st:{brand:2}},heroes:[],foes:[{st:{gift:1}},{st:{}}],turn:1,chain:0,rnd:()=>0};
 ok(A.CONDS.foeAnySt(true,x)||A.CONDS.foeAnySt(true,{...x,t:{st:{brand:2}}}),'foeAnySt: Ziel mit Status');
 ok(!A.CONDS.foeAnySt(true,{...x,t:{st:{}},foes:[{st:{}}]}),'foeAnySt: kein Status → nicht erfüllt')}
/* Normale Helden bekommen keine Archetyp-Bausteine */
{const p=ST.find(h=>h.r===5&&h.lead&&!A.isShow(h));A.setPool(false);ok(A.leadOf(p).length===(p.lead.el?2:1)&&A.artRows(p).every(r=>r.chip!=='TWIST'&&r.cls!=='bonus'||A.patOf(p)),'Standard-Held: nur Anführer-Basis (+ Förderung bei Element), keine Twist-Zeilen')}
/* Wirkung: Anführer-Bausteine verändern Werte nur bei erfüllter Bedingung */
{const unit=(o={})=>Object.assign({atk:100,def:50,mhp:1000,hp:1000,gm:1,crit:.08,el:'glut',w:'anker',art:{t:'aoe'},role:'tank',er:5,dead:false,st:{}},o);
 const h=SO.find(q=>q.arch==='wachter'&&q.r===5),guardH=Object.assign({},SO.find(q=>q.arch==='schirmherr'&&q.r===5));
 const B={el:'glut',w:'anker',art:{t:'aoe'},role:'tank'};
 const a=unit(),b=unit();A.applyAura(a,B,h,5,[h],()=>1);A.applyAura(b,B,h,5,[h,guardH],()=>1);
 ok(a.def>=50&&a.mhp>=1000,'Anführer wirkt ohne Fehler');
 const c=unit({role:'sup',w:'orgel',art:{t:'buff'}});A.applyAura(c,{...B,role:'sup',w:'orgel',art:{t:'buff'}},h,5,[h],()=>1);
 ok(c.def<=a.def+1e-9,'Zielfilter: Nicht-Tank bekommt den Tank-Bonus nicht')}

/* 4) Tickets: Bestand, Kosten, Abzug, fehlende Mittel */
ok(S.stock({})===0&&S.stock({stk:NaN})===0&&S.stock({stk:-5})===0&&S.stock({stk:3.9})===3&&S.stock({stk:1e9})===S.cfg.cap,'stock: robust gegen Müll');
ok(S.cost(1)===S.cfg.c1&&S.cost(10)===S.cfg.c10&&S.cost(10)<S.cost(1)*10,'Kosten: 10er ist günstiger');
ok(!S.canPay(sv({stk:0}),1)&&S.canPay(sv({stk:1}),1)&&!S.canPay(sv({stk:S.cfg.c10-1}),10)&&S.canPay(sv({stk:S.cfg.c10}),10),'canPay');
ok(!S.canPay(sv({stk:99}),5)&&!S.canPay(sv({stk:99}),0)&&!S.canPay(sv({stk:99}),-1),'canPay: nur 1 oder 10');
{const s=sv({stk:3});ok(S.pay(s,1)&&s.stk===2,'pay zieht ab');ok(!S.pay(sv({stk:0}),1),'pay ohne Tickets schlägt fehl');
 const z=sv({stk:0});S.pay(z,1);ok(z.stk===0,'fehlende Mittel: Bestand bleibt 0 (nicht negativ)')}
{const s=sv({stk:0,gems:500});const r=S.pull(s,1,seeded(1));ok(r===null&&s.stk===0&&s.gems===500&&s.spity===0,'pull ohne Tickets: null, nichts verändert')}
{const s=sv({stk:S.cfg.c10-1});ok(S.pull(s,10,seeded(1))===null&&s.stk===S.cfg.c10-1,'10er mit zu wenigen Tickets: null')}

/* 5) Tausch und Geschenk */
{const s=sv({gems:100,stk:0});ok(S.exchange(s,1)&&s.gems===100-S.cfg.exch&&s.stk===1,'Tausch 1 Ticket');
 ok(S.exchange(s,5)&&s.stk===6&&s.gems===100-6*S.cfg.exch,'Tausch 5 Tickets');
 const p=sv({gems:5});ok(!S.exchange(p,1)&&p.gems===5&&p.stk===0,'Tausch ohne Juwelen: nichts verändert');
 const c=sv({gems:1e6,stk:S.cfg.cap});ok(!S.exchange(c,1)&&c.gems===1e6,'Tausch über der Obergrenze verweigert');
 ok(!S.exchange(sv({gems:NaN}),1),'Tausch mit kaputten Juwelen verweigert')}
{const s=sv();ok(S.gift(s)===S.cfg.gift&&s.stk===S.cfg.gift&&s.sgift===1,'Geschenk einmal');ok(S.gift(s)===0&&s.stk===S.cfg.gift,'Geschenk kein zweites Mal')}

/* 6) Würfeln, Pool-Zuordnung, Garantie */
{const w=S.weights;ok(S.total()===1000000&&S.check().ok,'Gewichte: Summe 1.000.000');ok(Object.values(w).every(Number.isInteger),'Gewichte ganzzahlig');
 ok(Math.min(...Object.keys(w))===3&&Math.max(...Object.keys(w))===10,'Stufen 3 bis 10');
 for(let t=6;t<10;t++)ok(w[t]>=w[t+1],'Stufe '+t+' nicht seltener als '+(t+1))}
{const rnd=seeded(7),cnt={};for(let i=0;i<20000;i++){const s=sv({spity:-1e9}),t=S.pullTier(s,3,rnd);cnt[t]=(cnt[t]||0)+1}
 ok(Object.keys(cnt).every(t=>S.weights[t]>0),'Nur gewichtete Stufen werden gezogen');
 const f3=cnt[3]/20000;ok(f3>.5&&f3<.62,'Stufe 3 etwa 56 % ('+(f3*100).toFixed(1)+')')}
{const rnd=seeded(11);let pool=true;for(let i=0;i<4000;i++){const t=S.pullTier(sv({spity:-1e9}),3,rnd),h=S.heroFor(t,rnd);
   if(!S.isSonder(h)||h.r!==Math.min(S.cfg.base,t))pool=false}
 ok(pool,'Pool-Zuordnung: nur Sonder-Helden, 3–5★ je Stufe (höhere Stufen = 5★)')}
{const lo=S.heroFor(3,()=>0),hi=S.heroFor(3,()=>.9999999);ok(lo.r===3&&hi.r===3&&S.heroFor(10,()=>.5).r===5,'heroFor: Grenzen und Entwicklungsstufen')}
{const s=sv({spity:0}),never=()=>0;let t,hit=-1;for(let i=1;i<=S.cfg.pityAfter+2;i++){t=S.pullTier(s,3,never);if(t>=S.cfg.pityMin&&hit<0)hit=i}
 ok(hit===S.cfg.pityAfter,'Garantie greift bei Zug '+S.cfg.pityAfter+' (war '+hit+')');
 ok(s.spity<S.cfg.pityAfter,'Garantiezähler nach Treffer zurückgesetzt')}
{const s=sv({spity:S.cfg.pityAfter-1});const t=S.pullTier(s,3,()=>.999999);ok(t===10&&s.spity===0,'Jackpot bei fälliger Garantie bleibt Jackpot (Stufe '+t+')')}
{const s=sv({stk:100});S.pull(s,1,seeded(3));ok(s.spity>=0&&s.stk===99,'Zähler und Abzug nach einem Zug')}
{const s=sv({stk:S.cfg.c10,spity:0}),r=S.pull(s,10,()=>0);ok(r&&r.length===10&&s.stk===0,'10er: 10 Ergebnisse, Tickets abgezogen');
 ok(r[9].tier>=S.cfg.tenMin,'10er: letzter Zug mindestens Stufe '+S.cfg.tenMin+' ('+r[9].tier+')');ok(r.every(x=>x.h&&S.isSonder(x.h)),'10er: nur Sonder-Helden')}
{const rnd=seeded(5);let ok10=true;for(let i=0;i<300;i++){const s=sv({stk:S.cfg.c10}),r=S.pull(s,10,rnd);if(!r.some(x=>x.tier>=S.cfg.tenMin))ok10=false}ok(ok10,'10er hat in 300 Läufen immer mindestens Stufe '+S.cfg.tenMin)}
{const rnd=seeded(9),N=60000;let hi=0;for(let i=0;i<N;i++){const t=S.pullTier(sv({spity:-1e9}),3,rnd);if(t>=6)hi++}
 const p=hi/N*100,e=(S.weights[6]+S.weights[7]+S.weights[8]+S.weights[9]+S.weights[10])/1e4;ok(Math.abs(p-e)<.35,'Stufe ≥6: '+p.toFixed(2)+' % (erwartet '+e.toFixed(2)+' %)')}

/* 7) Trennung von den Standard-Pools: gleiche Zufallsfolge → gleiche Standard-Ergebnisse, Sonder-Zug fasst Standard-Zähler nicht an */
{const s=sv({stk:5,pity:17});S.pull(s,1,seeded(2));ok(s.pity===17,'Standard-Garantie (pity) bleibt unberührt');
 const rw=ctx.__RW(ctx.__SUM.weights,1,seeded(4));ok(rw>=1&&rw<=14,'Standard-Würfeln unabhängig (Stufe '+rw+')')}
{const hv=H.slice(0,NH).map(h=>h.id+':'+h.name+':'+h.r).join('|');ok(hv.length>1000&&H.slice(0,NH).every((h,i)=>h.id===i),'Standard-Helden 0..865 unverändert und in Reihenfolge')}

/* 8) Spielstand: Standardwerte, Aufnahme ins Inventar, Rundlauf */
const gsrc=fs.readFileSync(path.join(dir,'game.js'),'utf8');
{const m=gsrc.match(/const DEF=\(\)=>\(\{([^]*?)\}\);/);ok(!!m,'DEF() gefunden');
 ok(m&&/stk:0/.test(m[1])&&/spity:0/.test(m[1])&&/sgift:0/.test(m[1]),'DEF() enthält stk, spity, sgift');
 const r=gsrc.match(/function repairSave\(\)\{([^]*?)\n\}/);ok(r&&/'stk'/.test(r[1])&&/'spity'/.test(r[1]),'repairSave prüft stk und spity');
 ok(/save\.stk=Math\.min\(9999/.test(gsrc),'repairSave begrenzt Tickets auf 9999')}
{const s=sv({stk:4,spity:7,sgift:1,owned:{}});const copy=JSON.parse(JSON.stringify(s));ok(copy.stk===4&&copy.spity===7&&copy.sgift===1,'Spielstand übersteht JSON-Rundlauf');
 const old={gems:30,gold:2000};ok(S.stock(old)===0&&S.gift(old)===S.cfg.gift&&old.stk===S.cfg.gift,'Alter Spielstand ohne Felder: Geschenk funktioniert')}
{const s=sv({stk:1,owned:{}});const r=S.pull(s,1,seeded(8));ok(r&&r.length===1,'Zug liefert genau einen Helden');
 s.owned[r[0].h.id]={lv:1,xp:0};ok(S.owned(s)===1,'owned() zählt Sonder-Helden im Spielstand');
 s.owned[ST[0].id]={lv:1,xp:0};ok(S.owned(s)===1,'Standard-Helden zählen nicht als Sonder')}

/* 9) Code-Anbindung: Sonder-Helden sind aus den Standard-Pools und der Arena ausgeschlossen */
ok(/!h\.ex&&!h\.cat/.test(gsrc),'BYR schließt Sonder-Helden aus den Standard-Portalen aus');
ok(/WSTD=WEAP\.filter\(w=>!w\.sonder\)/.test(gsrc),'Wochenwaffe wird nur aus Standard-Waffen gewählt');
const msrc=fs.readFileSync(path.join(dir,'meta.js'),'utf8');ok(/h\.cat/.test(msrc),'meta.js kennt die Kategorie (Arena/Lexikon)');
const dsrc=fs.readFileSync(path.join(dir,'data.js'),'utf8');ok(/if\(h\.cat\|\|/.test(dsrc),'Seelenbund (bondOf) ignoriert Sonder-Helden');
const idx=fs.readFileSync(path.join(dir,'index.html'),'utf8');
ok(idx.indexOf('sonder.js')>idx.indexOf('rates.js')&&idx.indexOf('sonder.js')<idx.indexOf('game.js'),'sonder.js lädt nach rates.js und vor game.js');
ok(idx.indexOf('sonderfx.js')>idx.indexOf('draw.js')&&idx.indexOf('sonderfx.js')<idx.indexOf('game.js'),'sonderfx.js lädt nach draw.js und vor game.js');
ok(!/document|window|getContext/.test(fs.readFileSync(path.join(dir,'sonder.js'),'utf8').replace(/\/\*[^]*?\*\//g,'')),'sonder.js enthält keinen DOM-/Zeichencode');

console.log(bad?`\n${bad} von ${n} Prüfungen FEHLGESCHLAGEN`:`Alle ${n} Sonder-Tests bestanden`);process.exit(bad?1:0);
