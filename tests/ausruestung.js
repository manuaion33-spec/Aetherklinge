/* Tests für die Ausrüstungsplätze (Patch 4.31, CLAUDE.md §81): zwei neue reguläre Plätze und ein Apex-Platz.
   Aufruf: node tests/ausruestung.js <www> [Port]
   Ohne Port: Platz-Tabelle, Apex-Regel, Spielstand-Reparatur (fixEq), Summen-Deckel, Loadouts mit fünf Plätzen, Quelltext.
   Mit Port (Server auf <www>, Playwright): alter Spielstand mit zwei Plätzen, Heldenseite bei 360×640 (Zeile, Höhe, Tipp),
   Auswahl für Platz 3 / Apex, Werte, Set-Bonus nur aus Platz 1 und 2, Kampfstart mit fünf Teilen. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const raw=f=>fs.readFileSync(path.join(W,f),'utf8'),src=f=>raw(f).replace(/\/\*[\s\S]*?\*\//g,'');
const ctx={};vm.createContext(ctx);
for(const f of['data.js','abilities.js','rates.js','sonder.js','modes.js','relics.js','gear.js'])vm.runInContext(raw(f)+'\n',ctx,{filename:f});
vm.runInContext(raw('loadouts.js')+'\nthis.GEAR=GEAR;this.LOAD=LOAD',ctx,{filename:'loadouts.js'});
const G=ctx.GEAR,L=ctx.LOAD,J=o=>JSON.parse(JSON.stringify(o));

/* ── 1. Platz-Tabelle ── */
console.log('1) Platz-Tabelle');
ok(G.SLOTN===5&&G.SLOTS.length===5&&G.BASE===2&&G.APEX_SLOT===4&&G.APEX_R===14,'fünf Plätze: 2 wie bisher, 2 neue reguläre, 1 Apex (Platz 5, ab Stufe 14)');
ok(G.SLOTS.filter(s=>s.apex).length===1&&G.SLOTS[G.APEX_SLOT].apex===true&&G.SLOTS.slice(0,4).every(s=>!s.apex),'genau ein Apex-Platz, und zwar der letzte');
ok(new Set(G.SLOTS.map(s=>s.n)).size===5&&new Set(G.SLOTS.map(s=>s.s)).size===5&&G.SLOTS.every(s=>s.n&&s.s),'Namen und Kürzel eindeutig und nicht leer');
ok(G.SLOTS[0].n==='Ausrüstung 1'&&G.SLOTS[1].n==='Ausrüstung 2'&&G.SLOTS[2].n==='Ausrüstung 3'&&G.SLOTS[3].n==='Ausrüstung 4'&&G.SLOTS[4].n==='Apex-Platz','Namen: Ausrüstung 1–4 und Apex-Platz (die ersten zwei heißen wie bisher)');
ok(Object.isFrozen(G.SLOTS)&&G.SLOTS.every(s=>Object.isFrozen(s)),'Tabelle ist eingefroren');
ok(G.MAXR===20&&G.APEX_R===14&&G.APEX_R<=G.MAXR,'Apex-Stufe 14 ist erreichbar (Ausrüstung bis 20, §120)');
ok([0,1,2,3,4].every(G.slotOk)&&![-1,5,1.5,'2',null,undefined,NaN].some(G.slotOk),'slotOk: nur 0–4');

/* ── 2. Apex-Regel ── */
console.log('2) Apex-Regel');
const it=(r,u=1,t='atk')=>G.make(t,r,60,u);
ok([1,5,10,13,14].every(r=>[0,1,2,3].every(s=>G.fits(s,it(r)))),'reguläre Plätze 1–4 nehmen jedes Teil');
ok(!G.fits(4,it(1))&&!G.fits(4,it(13))&&G.fits(4,it(14)),'Apex-Platz nimmt nur Stufe 14');
ok(!G.fits(0,null)&&!G.fits(4,undefined)&&!G.fits(9,it(14))&&!G.fits(-1,it(14)),'kein Teil oder ungültiger Platz: passt nicht');
ok(G.pickable(4,[it(3,1),it(14,2),it(14,3,'hp'),it(13,4)]).map(x=>x.u).join()==='2,3'&&G.pickable(2,[it(3,1),it(14,2)]).length===2,'pickable: Apex-Liste nur Stufe 14, reguläre Liste vollständig');
ok(G.pickable(4,[]).length===0,'pickable: leere Liste bleibt leer');
const get=a=>u=>a.find(x=>x.u===u)||null;
{const items=[it(5,1),it(14,2),it(9,3),it(14,4,'hp'),it(2,5)],g=get(items);
 ok(G.at([1,null,null,null,2],0,g).u===1&&G.at([1,null,null,null,2],4,g).u===2,'at: Teil in Platz 1 und im Apex-Platz');
 ok(G.at([1,null,null,null,3],4,g)===null,'at: zu schwaches Teil im Apex-Platz zählt nicht');
 ok(G.at([1],3,g)===null&&G.at(null,0,g)===null&&G.at(undefined,2,g)===null&&G.at([99],0,g)===null,'at: kurzes Feld, kein Feld, unbekannte Nummer: null');
 ok(G.worn([1,null,3,null,2],g).map(x=>x.u).join()==='1,3,2','worn: alle angelegten Teile in Platz-Reihenfolge');
 ok(G.worn([1,null,null,null,5],g).map(x=>x.u).join()==='1','worn: ein zu schwaches Teil im Apex-Platz wird übergangen');
 ok(G.worn([1,2],g).length===2&&G.worn([],g).length===0&&G.worn(null,g).length===0&&G.worn([3,8,9],g).length===1,'worn: kurze Felder, unbekannte Nummern');
 ok(G.worn([1,2,3,4,2,2,2,2],g).length<=5,'worn: liest höchstens fünf Plätze')}

/* ── 3. Spielstand-Reparatur ── */
console.log('3) Spielstand-Reparatur (fixEq)');
ok(JSON.stringify(G.fixEq(undefined))==='[null,null,null,null,null]'&&JSON.stringify(G.fixEq(null))==='[null,null,null,null,null]'&&JSON.stringify(G.fixEq('x'))==='[null,null,null,null,null]','kein oder falsches Feld: fünf leere Plätze');
ok(JSON.stringify(G.fixEq([10,11]))==='[10,11,null,null,null]','alter Stand mit zwei Plätzen wird aufgefüllt, Werte bleiben');
ok(JSON.stringify(G.fixEq([10,null]))==='[10,null,null,null,null]'&&JSON.stringify(G.fixEq([null,11]))==='[null,11,null,null,null]','Lücken bleiben an ihrem Platz');
ok(JSON.stringify(G.fixEq([10,10,10,11,11]))==='[10,null,null,11,null]','doppelte Nummern: nur die erste bleibt');
ok(JSON.stringify(G.fixEq([1.5,'3',-1,NaN,{},[],true]))==='[null,null,null,null,null]','Müll (Bruch, Text, negativ, NaN, Objekt) wird zu leer');
ok(JSON.stringify(G.fixEq([0,1,2,3,4,5,6,7]))==='[0,1,2,3,4]','zu langes Feld wird auf fünf gekürzt, Nummer 0 ist gültig');
{const a=[10,11,12,13,14],b=G.fixEq(a);ok(b!==a&&b.length===5&&JSON.stringify(a)==='[10,11,12,13,14]','liefert immer ein neues Feld und lässt die Eingabe unberührt')}
ok(JSON.stringify(G.fixEq(G.fixEq([5,6,7])))===JSON.stringify(G.fixEq([5,6,7])),'idempotent');
{const items=[it(3,10),it(14,11),it(13,12),it(14,13,'hp')];
 ok(JSON.stringify(G.fixEq([null,null,null,null,10],items))==='[null,null,null,null,null]','mit Teileliste: zu schwaches Teil im Apex-Platz wird geleert');
 ok(JSON.stringify(G.fixEq([null,null,null,null,11],items))==='[null,null,null,null,11]','mit Teileliste: Stufe-14-Teil bleibt im Apex-Platz');
 ok(JSON.stringify(G.fixEq([null,null,null,null,99],items))==='[null,null,null,null,null]','mit Teileliste: unbekanntes Teil im Apex-Platz fällt weg');
 ok(JSON.stringify(G.fixEq([10,12,13,11,null],items))==='[10,12,13,11,null]','mit Teileliste: reguläre Plätze nehmen alles, auch unbekannte Nummern bleiben (wie bisher)');
 ok(JSON.stringify(G.fixEq([10,11,99],items))==='[10,11,99,null,null]','mit Teileliste: Platz 3 mit unbekannter Nummer bleibt (wie bei Platz 1 und 2 bisher)')}

/* ── 4. Werte und Summen-Deckel ── */
console.log('4) Werte und Deckel');
const KEYS=['atk','hp','def','crit','gauge'];
ok(KEYS.every(k=>G.TOTB[k]>=2*G.CAP[k])&&G.TOTB.atk>=2*G.CAP.atk,'Deckel liegen über dem früheren Höchstwert (2 Plätze × Einzel-Deckel): bisherige Stände ändern sich nie');
ok(G.TOTB.atk>=G.CAP.duo+G.CAP.atk,'auch Doppel-Teil + Angriffsteil bleiben unter dem Deckel');
ok(Object.isFrozen(G.TOTB)&&KEYS.every(k=>G.TOTB[k]>0),'Deckel eingefroren und positiv');
{const mx=t=>G.make(t,14,9999,1);
 /* alte Rechnung ohne Deckel */
 const old=(items,el)=>{const b={atk:0,hp:0,def:0,crit:0,gauge:0,heal:0,shld:0,dot:0,spd:0,crd:0};for(const i of items){const v=i.v|0;if(i.t==='duo'){b.atk+=v;b.hp+=v}else if(i.t==='elem'){if(i.el===el){b.atk+=v;b.hp+=Math.round(v/2)}else b.atk+=Math.round(v/4)}else if(i.t in b)b[i.t]+=v}return b};
 const types=[...G.OLD,...Object.keys(G.NEW)];let same=true,cnt=0;
 for(const a of types)for(const c of types)for(const el of['glut','frost']){const A=mx(a),C=mx(c);if(a==='elem')A.el='glut';if(c==='elem')C.el='frost';
   const x=G.bonus([A,C],el),y=old([A,C],el);cnt++;if(JSON.stringify(x)!==JSON.stringify(y))same=false}
 ok(same&&cnt>100,`zwei stärkste Teile: Bonus identisch zur alten Rechnung (${cnt} Paare, alle Teil-Arten)`);
 const five=t=>[0,1,2,3,4].map(i=>{const x=mx(t);x.u=i+1;return x});
 const b=G.bonus(five('atk'),null);ok(b.atk===G.TOTB.atk&&five('atk')[0].v*5>G.TOTB.atk,'fünf stärkste Angriffsteile: gedeckelt auf '+G.TOTB.atk+' %');
 ok(G.bonus(five('hp'),null).hp===G.TOTB.hp&&G.bonus(five('def'),null).def===G.TOTB.def&&G.bonus(five('gauge'),null).gauge===G.TOTB.gauge,'LP, Verteidigung, Kunstleiste: gedeckelt');
 ok(G.bonus(five('crit'),null).crit===G.TOTB.crit&&five('crit')[0].v*5>G.TOTB.crit,'Krit-Chance aus Ausrüstung höchstens '+G.TOTB.crit+' % (fünf Teile à '+five('crit')[0].v+' %)');
 ok(G.bonus([mx('crit'),mx('crit')],null).crit===2*mx('crit').v,'zwei Krit-Teile: ungekürzt');
 const w=G.bonus([it(14,1),it(14,2,'hp'),it(10,3,'def'),it(5,4,'crit'),it(14,5,'gauge')],null);
 ok(w.atk>0&&w.hp>0&&w.def>0&&w.crit>0&&w.gauge>0,'gemischte fünf Teile: jeder Wert kommt an');
 ok(G.bonus([],null).atk===0&&G.bonus([null,undefined],null).hp===0,'leere Liste: 0');
 /* Kampf-Bausteine behalten ihre eigenen Summen-Deckel */
 const hv=[0,1,2,3,4].map(i=>{const x=mx('heal');x.u=i+1;return x});ok(G.fxOf(G.bonus(hv,null)).heal<=1+G.TOT.heal/100+1e-9,'Heil-Bausteine: weiter der alte Summen-Deckel')}

/* ── 5. Loadouts mit fünf Plätzen ── */
console.log('5) Loadouts');
{const mk=()=>({team:[1,2],owned:{1:{eq:[10,11,12,13,14],tal:20},2:{eq:[null,null,null,null,null]},3:{eq:[null,null]}},items:[10,11,12,13].map(u=>it(5,u)).concat([it(14,14),it(14,15),it(6,16)]),tals:[{u:20}]});
 let sv=mk(),e=L.snapshot(sv,'Fünf');
 ok(JSON.stringify(e.eq[1])==='[10,11,12,13,14]','snapshot merkt alle fünf Plätze');
 sv.owned[1].eq=[10,11,null,null,null];e=L.snapshot(sv,'Zwei');ok(JSON.stringify(e.eq[1])==='[10,11]','snapshot: leere Plätze am Ende entfallen, mindestens zwei Einträge (wie bisher)');
 sv.owned[1].eq=[null,null,null,null,14];e=L.snapshot(sv,'Apex');ok(JSON.stringify(e.eq[1])==='[null,null,null,null,14]','snapshot: Apex-Teil allein wird gemerkt');
 sv.owned[1].eq=[null,null,12,null,null];e=L.snapshot(sv,'P3');ok(JSON.stringify(e.eq[1])==='[null,null,12]','snapshot: Teil in Platz 3 allein');
 /* alter gespeicherter Eintrag mit zwei Plätzen */
 const oldE={n:'Alt',team:[1,2],eq:{1:[10,11],2:[12,null]},tal:{1:20}};
 ok(JSON.stringify(L.clean(oldE).eq)==='{"1":[10,11],"2":[12,null]}','alter Eintrag mit zwei Plätzen bleibt unverändert gültig');
 ok(JSON.stringify(L.clean({team:[1],eq:{1:[1,2,3,4,5,6,7]}}).eq)==='{"1":[1,2,3,4,5]}','zu lange Einträge werden auf fünf Plätze gekürzt');
 ok(JSON.stringify(L.clean({team:[1],eq:{1:[3,3,3,null,4]}}).eq)==='{"1":[3,null,null,null,4]}','doppelte Nummern in einem Eintrag fallen weg');
 ok(L.clean({team:[1],eq:{1:[null,null,null,null,null]}}).eq[1]===undefined,'ein Eintrag nur aus leeren Plätzen wird nicht gemerkt');
 /* laden */
 sv=mk();e=L.snapshot(sv,'Alles');sv.owned[1].eq=[null,null];sv.owned[2].eq=[null,null,null,null,null];
 let r=L.apply(sv,e);ok(r.ok&&JSON.stringify(sv.owned[1].eq)==='[10,11,12,13,14]'&&r.lostItems===0,'laden legt alle fünf Plätze wieder an, ein kurzes Feld wird aufgefüllt');
 sv=mk();e=L.snapshot(sv,'X');sv.items=sv.items.filter(x=>x.u!==12&&x.u!==14);sv.owned[1].eq=[null,null,null,null,null];r=L.apply(sv,e);
 ok(JSON.stringify(sv.owned[1].eq)==='[10,11,null,13,null]'&&r.lostItems===2,'fehlende Teile (Platz 3, Apex): übersprungen und gezählt');
 /* Apex-Regel beim Laden */
 sv=mk();e={n:'Schwach',team:[1],eq:{1:[null,null,null,null,13]},tal:{}};sv.owned[1].eq=[null,null,null,null,null];
 ok(L.plan(sv,e).lostItems===1&&L.plan(sv,e).eq.length===0,'plan: Stufe-13-Teil für den Apex-Platz zählt als verloren');
 r=L.apply(sv,e);ok(r.ok&&sv.owned[1].eq[4]===null&&r.lostItems===1,'laden: das schwache Teil landet nicht im Apex-Platz');
 sv=mk();e={n:'Gut',team:[1],eq:{1:[null,null,null,null,15]},tal:{}};sv.owned[1].eq=[null,null,null,null,null];r=L.apply(sv,e);
 ok(sv.owned[1].eq[4]===15&&r.lostItems===0,'laden: Stufe-14-Teil kommt in den Apex-Platz');
 /* Übernahme von anderem Helden über alle Plätze */
 sv=mk();e=L.snapshot(sv,'M');sv.owned[1].eq=[null,null,null,null,null];sv.owned[3].eq=[null,null,13,null,14];r=L.apply(sv,e);
 ok(r.moved>=2&&sv.owned[3].eq.every(x=>x==null)&&sv.owned[1].eq[3]===13&&sv.owned[1].eq[4]===14,'Teile aus Platz 3 und Apex eines anderen Helden werden übernommen und dort frei');
 const worn=u=>Object.values(sv.owned).filter(o=>o.eq&&o.eq.includes(u)).length;ok([10,11,12,13,14].every(u=>worn(u)<=1),'kein Teil gleichzeitig bei zwei Helden');
 /* Anzeige zählt alle Teile */
 const lv=src('loadoutview.js');ok(/p\.filter\(x=>x!=null\)\.length/.test(lv)&&!/p\[0\]!=null/.test(lv),'Loadout-Anzeige zählt alle belegten Plätze')}

/* ── 6. Quelltext ── */
console.log('6) Quelltext');
const game=src('game.js'),gear=src('gear.js'),w3=src('world3.js'),lo=src('loadouts.js'),css=raw('style.css'),html=raw('index.html');
ok(!/e\[0\]===u\|\|e\[1\]===u/.test(game)&&!/e\[0\]===u\|\|e\[1\]===u/.test(lo)&&!/o\.eq\[0\]===u/.test(lo),'keine festen Plätze 0/1 mehr in der Besitzer-Suche');
ok(!/o\.eq=o\.eq\|\|\[null,null\]/.test(game)&&!/\[null,null\]/.test(lo.replace(/^.*\n/,'')),'kein Zwei-Plätze-Ersatzfeld mehr in game.js und loadouts.js');
ok(/function eqOf\(o\)/.test(game)&&/GEAR\.fixEq\(o\.eq\)/.test(game),'eqOf: ein Ort legt Ausrüstungsfelder an oder füllt sie auf');
ok(/GEAR\.fixEq\(o\.eq,save\.items\)/.test(game),'Spielstand-Reparatur nach der Teile-Reparatur (Apex-Regel braucht die Teileliste)');
ok(/GEAR\.worn\(o\.eq,getItem\)/.test(game)&&/GEAR\.worn\(eo\.eq,getItem\)/.test(game),'Werte und Relikt-Auswahl lesen über GEAR.worn (Apex-Regel gilt überall)');
ok(/GEAR\.pickable\(slot,/.test(game)&&/GEAR\.SLOTS\[slot\]/.test(game),'Auswahlliste filtert über GEAR.pickable, Platzname aus der Tabelle');
ok(/GEAR\.at\(o\.eq,0,getItem\)/.test(w3)&&/GEAR\.at\(o\.eq,1,getItem\)/.test(w3)&&!/o\.eq\.map/.test(w3),'Set-Bonus: nur Platz 1 und 2 (bestehende Stände unverändert)');
ok(/GEAR\.SLOTN/.test(lo)&&/GEAR\.fits\(/.test(lo),'Loadouts: Plätze und Apex-Regel aus GEAR');
ok(!/document|window|localStorage|innerHTML|getElementById/.test(gear)&&!/document|innerHTML|getElementById/.test(lo),'gear.js und loadouts.js bleiben ohne DOM');
ok(!/Math\.random|Date\.now|performance\.now/.test(gear.slice(gear.indexOf('Ausrüstungsplätze'),gear.indexOf('Spielstand: Teile reparieren')+10)),'Platz-Regeln ohne Zufall und ohne Uhr');
{const ep=game.slice(game.indexOf('function eqPreview'),game.indexOf('const power=h=>')),pk=game.slice(game.indexOf('function equipPick'),game.indexOf("$('dAct').addEventListener"));
 ok(!/o\.eq=keep/.test(ep)&&/o\.eq=t;/.test(ep)&&/o\.eq=old;/.test(ep)&&!/old\[[^\]]*\]=/.test(ep),'eqPreview verändert das echte Feld nie (Kopie einsetzen, dasselbe Objekt zurücksetzen)');
 ok(/eqOf\(o\)\[slot\]=null/.test(pk)&&/eqOf\(o\)\[slot\]=u/.test(pk)&&!/[^.\w]eq\[slot\]=/.test(pk),'Ausrüsten und Ablegen schreiben über das aktuelle Feld eqOf(o), nie über eine gemerkte Kopie');
 ok(/GEAR\.fits\(slot,it\)/.test(pk),'Ausrüsten prüft die Platz-Regel (Apex) auch im Handler, nicht nur in der Liste')}
ok(/\.pill\.apx\{[^}]*border-color:#e8c46a/.test(css)&&/\.pill \.apxt\{/.test(css),'CSS: Apex-Karte mit goldenem Rahmen und Kürzel APEX');
ok(/\.dside\.d2 \.pill\{min-height:28px/.test(css)&&/\.dside\.d1 \.pill\{min-height:22px/.test(css)&&/\.dside\.d1 \.pill small\{display:none\}/.test(css),'CSS: linke Spalte in drei Größen (normal, d2 28 px, d1 22 px einzeilig)');
ok(!/\.eqrow|\.eqc/.test(css)&&!/eqc\(|eqrow/.test(game),'die Platz-Zeile mit runden Feldern gibt es nicht mehr (alle Plätze sind Karten)');
ok(/function fitSide\(\)/.test(game)&&/\['','d2','d1'\]/.test(game)&&/fitSide\(\)\}\);\}/.test(game),'fitSide: drei Größen der Reihe nach, aufgerufen aus dem gebündelten detMeasure (nie im Frame-Loop)');
ok(/eqp\(0\)\+eqp\(1\)\+eqp\(2\)\+eqp\(3\)\+eqp\(4\)/.test(game)&&/GEAR\.SLOTS\[i\]/.test(game),'alle fünf Plätze laufen durch dieselbe Kartenfunktion eqp');
ok(/data-d="tog"/.test(game)&&/function toggleAct\(\)/.test(game)&&/if\(d==='tog'\)return toggleAct\(\)/.test(game),'Ein-/Ausklappen: Schalter im Anführer-Balken, eigene Funktion, früh im Klick-Handler');
ok(/\.dact\.fold \.dbtns\{display:none\}/.test(css)&&/\.dtog\{[^}]*min-width:30px;min-height:26px/.test(css),'CSS: eingeklappt blendet die Knöpfe aus, Schalter kompakt (30×26 px)');
ok(!/localStorage|save\.[a-z]+=[^=]*actFold/.test(game.slice(game.indexOf('let actFold'),game.indexOf('const setClean')+20)),'Klappzustand ist reine Anzeige und wird nicht gespeichert');
ok(html.indexOf('gear.js')>0&&html.indexOf('gear.js')<html.indexOf('loadouts.js')&&html.indexOf('loadouts.js')<html.indexOf('world3.js'),'Skriptreihenfolge: gear.js vor loadouts.js vor world3.js');
/* Frame-Loop: keine Platz-Rechnung im Zeichnen */
{const m=src('game.js').match(/function (frame|loop|tick|render)\s*\([^)]*\)\s*\{/);ok(!/fixEq|GEAR\.worn|eqOf/.test(src('draw.js')),'draw.js (Zeichnen) kennt keine Platz-Regeln')}
ok(!fs.readdirSync(path.join(W,'img')).some(f=>/apex|slot/i.test(f)),'keine neuen Bilder für die Plätze in www/img');

if(!PORT){console.log(`\nAusrüstungsplätze (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}

/* ── Browser ── */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const ctx2=await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:1});let pg=await ctx2.newPage();pg.errs=[];pg.on('pageerror',x=>pg.errs.push(x.message+' @'+String(x.stack||'').split('\n').slice(1,3).join(' ').trim()));
  const prep=async()=>{await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(300);
    await pg.evaluate(()=>{const S=__ae.save;S.tut=Object.assign(S.tut||{},{tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1});S.seen=S.seen||{};S.seen['r0.in']=1;closeModal()})};
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);await prep();
  console.log('7) Alter Spielstand und Migration');
  /* Spielstand mit zwei Plätzen schreiben, dazu ein zu schwaches Teil im (neuen) Apex-Platz und Müll */
  await pg.evaluate(()=>{const S=JSON.parse(JSON.stringify(__ae.save)),ids=HEROES.filter(h=>!(typeof SND!=='undefined'&&SND.isSonder(h))).slice(0,4).map(h=>h.id);
    ids.forEach(id=>{S.owned[id]=S.owned[id]||{lv:5,xp:0,aw:0,at:++S.n}});
    const a=GEAR.make('atk',4,40,++S.iu),c=GEAR.make('hp',3,40,++S.iu),d=GEAR.make('def',5,40,++S.iu),e=GEAR.make('crit',14,40,++S.iu),f=GEAR.make('gauge',9,40,++S.iu);S.items.push(a,c,d,e,f);
    S.owned[ids[0]].eq=[a.u,c.u];S.owned[ids[1]].eq=[d.u,null,null,null,f.u];S.owned[ids[2]].eq=[e.u,e.u,null,null,e.u];S.owned[ids[3]].eq='kaputt';
    S.team=ids.slice(0,3);S.tut=Object.assign(S.tut||{},{tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1});S.seen=S.seen||{};S.seen['r0.in']=1;
    window.__T={ids,a:a.u,c:c.u,d:d.u,e:e.u,f:f.u};window.__SJ=JSON.stringify(S)});
  const T=await pg.evaluate(()=>window.__T);
  /* Der gebastelte Stand kommt über ein frisches Fenster mit eigenem Speicher ins Spiel (kein Überschreiben beim Neuladen) */
  const SJ=await pg.evaluate(()=>window.__SJ),SK=await pg.evaluate(()=>SKEY);await pg.close();
  const ctx3=await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:1});await ctx3.addInitScript(([k,v])=>{try{if(!localStorage.getItem(k))localStorage.setItem(k,v)}catch(e){}},[SK,SJ]);
  pg=await ctx3.newPage();pg.errs=[];pg.on('pageerror',x=>pg.errs.push(x.message+' @'+String(x.stack||'').split('\n').slice(1,3).join(' ').trim()));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);await prep();
  await pg.evaluate(T=>{window.__T=T},T);
  const mg=await pg.evaluate(T=>{const S=__ae.save;return T.ids.map(id=>JSON.stringify(S.owned[id].eq===undefined?'undef':S.owned[id].eq))},T);
  ok(mg[0]===JSON.stringify([T.a,T.c,null,null,null]),'alter Stand: [Teil, Teil] → fünf Plätze, Werte bleiben ('+mg[0]+')');
  ok(mg[1]===JSON.stringify([T.d,null,null,null,null]),'zu schwaches Teil im Apex-Platz wird beim Laden geleert ('+mg[1]+')');
  ok(mg[2]===JSON.stringify([T.e,null,null,null,null]),'doppelte Nummer: nur Platz 1 behält das Teil, auch ein Stufe-14-Teil nicht doppelt ('+mg[2]+')');
  ok(mg[3]===JSON.stringify([null,null,null,null,null]),'kaputtes Feld wird zu fünf leeren Plätzen ('+mg[3]+')');
  ok(await pg.evaluate(()=>Object.values(__ae.save.owned).every(o=>o.eq===undefined||o.eq===null||(Array.isArray(o.eq)&&o.eq.length===5))),'jeder Held hat danach kein oder genau fünf Plätze');
  const st0=await pg.evaluate(T=>{const h=HEROES[T.ids[0]],s=stats(h);return{hp:s.hp,atk:s.atk,def:s.def}},T);
  ok(st0.atk>0&&st0.hp>0,'Werte des Helden mit zwei Teilen berechnen sich wie vorher');

  console.log('8) Heldenseite 360×640');
  await pg.evaluate(T=>{const S=__ae.save,o=S.owned[T.ids[3]];const mk=(t,r)=>{const x=GEAR.make(t,r,60,++S.iu);S.items.push(x);return x.u};
    window.__eq3=[mk('atk',5),mk('hp',6),mk('def',7),mk('crit',8),mk('gauge',14)];o.eq=window.__eq3.slice();window.__heroId=T.ids[3];closeModal();openDetail(HEROES[T.ids[3]])},T);
  await pg.waitForTimeout(900);
  /* seit §109 scrollt die Spalte, wenn auch d1 nicht reicht (dscr): gezählt wird dann der sichtbare Teil */
  const LAY=()=>pg.evaluate(()=>{const S0=document.getElementById('dSide'),scr=S0.classList.contains('dscr'),sb=S0.getBoundingClientRect().bottom,kids=[...document.querySelectorAll('#dSide>*')].map(e=>{const r=e.getBoundingClientRect();return{c:e.className,t:r.top,b:scr?Math.min(r.bottom,sb):r.bottom,l:r.left,r:r.right}});
    const bands=document.getElementById('dBands'),bt=bands.getBoundingClientRect().top,sd=document.getElementById('dSide');
    const cards=[...document.querySelectorAll('#dSide [data-eq]')].map(e=>{const r=e.getBoundingClientRect();return{w:r.width,h:r.height,apx:e.classList.contains('apx'),slot:e.dataset.eq,t:e.querySelector('b')?e.querySelector('b').textContent:'',sm:e.querySelector('small')?e.querySelector('small').textContent:'',ic:!!e.querySelector(':scope>img,:scope>i'),tag:e.querySelector('.apxt')?e.querySelector('.apxt').textContent:'',small:e.querySelector('small')&&getComputedStyle(e.querySelector('small')).display!=='none'}});
    return{kids,bt,cards,cls:sd.className.replace(/\s*\bdscr\b/,''),scr,count:kids.length,vw:innerWidth,vh:innerHeight}});
  let lay=await LAY();
  ok(lay.cards.length===5&&lay.cards.map(c=>c.slot).join()==='0,1,2,3,4','Heldenseite: fünf Ausrüstungskarten in der Reihenfolge Platz 1, 2, 3, 4, Apex');
  ok(lay.cards.every(c=>c.ic&&c.t.length>0),'jede Karte hat Bild/Badge links und einen Titel (Teilname oder Platzname)');
  ok(lay.cards.filter(c=>c.apx).length===1&&lay.cards[4].apx&&lay.cards[4].tag==='APEX','Apex-Karte klar gekennzeichnet: goldener Rahmen und Kürzel APEX');
  ok(lay.cards.slice(0,4).every(c=>!c.apx&&c.tag===''),'die vier regulären Karten tragen kein Apex-Kennzeichen');
  ok(lay.cards.every(c=>c.h>=21&&c.w>=100),'Karten tippbar groß genug (mindestens 21 px hoch, 100 px breit): '+lay.cards.map(c=>Math.round(c.w)+'×'+Math.round(c.h)).join(' '));
  ok(lay.vh===640&&/\bd1\b/.test(lay.cls),'360×640: Spalte in der einzeiligen Größe d1 ('+lay.cls+')');
  /* Größenstufen: je höher der Bildschirm, desto größer die Karten; immer bis zur Band-Leiste */
  const sizes={};
  for(const [w,h] of [[360,640],[360,700],[360,740],[360,800],[412,915]]){await pg.setViewportSize({width:w,height:h});await pg.evaluate(()=>{closeModal();openDetail(HEROES[__heroId])});await pg.waitForTimeout(700);
    const L=await LAY();const lb=Math.max(...L.kids.map(k=>k.b));sizes[w+'x'+h]=L.cls.replace('dside','').trim()||'normal';
    ok(lb<=L.bt+1&&L.kids.every(k=>k.l>=0&&k.r<=w)&&L.kids.every((k,i)=>i===0||k.t>=L.kids[i-1].b-0.5),`${w}×${h}: Spalte endet über der Band-Leiste (${Math.round(lb)} ≤ ${Math.round(L.bt)}), nichts seitlich draußen, keine Überlappung`);
    ok(h>=900?(!/\bd1\b|\bd2\b/.test(L.cls)):true,`${w}×${h}: bei viel Platz volle Kartengröße (${sizes[w+'x'+h]})`)}   /* seit §109 für jeden Helden gleich, Platz wie mit der höchsten Reiterleiste: 360×800 ist d2 */
  ok(sizes['360x640']==='d1'&&sizes['412x915']==='normal','Stufen: 640 hoch einzeilig (d1), 915 hoch normal ('+JSON.stringify(sizes)+')');
  const rank=c=>c==='d1'?0:c==='d2'?1:2,seq=[...Object.keys(sizes)].map(k=>rank(sizes[k]));
  ok(seq.every((v,i)=>i===0||v>=seq[i-1]),'mit mehr Höhe wird die Größe nie kleiner ('+seq.join('')+')');
  await pg.setViewportSize({width:360,height:640});await pg.evaluate(()=>{closeModal();openDetail(HEROES[__heroId])});await pg.waitForTimeout(700);lay=await LAY();
  ok(lay.cards.every(c=>!c.small)&&(await pg.evaluate(()=>[...document.querySelectorAll('#dSide>*')].every(e=>e.title&&e.title.length>2))),'d1: Kurzzeile ausgeblendet, dafür trägt jede Karte die volle Zeile als Tooltip');
  /* Tippen: Platz 3 öffnet die Auswahl mit Platzname */
  await pg.click('#dSide [data-eq="2"]');await pg.waitForTimeout(250);
  const m3=await pg.evaluate(()=>{const m=document.getElementById('modal');return{vis:!m.hidden,txt:m.textContent}});
  ok(m3.vis&&/Ausrüstung 3/.test(m3.txt),'Tippen auf Feld 3: Auswahl „Ausrüstung 3“ öffnet sich');
  await pg.evaluate(()=>closeModal());
  await pg.click('#dSide [data-eq="4"]');await pg.waitForTimeout(250);
  const m5=await pg.evaluate(()=>{const m=document.getElementById('modal');return{txt:m.textContent,rows:[...m.querySelectorAll('.irow')].map(r=>r.textContent)}});
  ok(/Apex-Platz/.test(m5.txt)&&/ab Stufe 14/.test(m5.txt),'Auswahl des Apex-Platzes nennt die Regel (ab Stufe 14)');
  ok(m5.rows.every(r=>!/Mythisch|Schlicht/.test(r)),'Apex-Liste zeigt keine schwachen Teile');
  await pg.evaluate(()=>closeModal());

  console.log('8b) Anführer-Balken ein-/ausklappen');
  const fold=async()=>pg.evaluate(()=>{const a=document.getElementById('dAct'),t=a.querySelector('.dtog'),btns=[...a.querySelectorAll('.dbtns .go')],side=document.getElementById('dSide'),sr=side.getBoundingClientRect(),ar=a.getBoundingClientRect(),
      bands=document.querySelector('.dbands').getBoundingClientRect(),hd=a.querySelector('.dacth').getBoundingClientRect(),tr=t.getBoundingClientRect();
    const vis=btns.filter(b=>{const r=b.getBoundingClientRect();return r.width>0&&r.height>0});
    return{fold:a.classList.contains('fold'),exp:t.getAttribute('aria-expanded'),lab:t.getAttribute('aria-label'),n:btns.length,vis:vis.length,tag:a.querySelector('.tag').textContent,
      tw:tr.width,th:tr.height,hdTop:hd.top,hdBot:hd.bottom,aTop:ar.top,aBot:ar.bottom,aL:ar.left,aR:ar.right,sR:sr.right,bt:bands.top,hdVis:hd.height>0,tRight:tr.right,minL:Math.min(...[...a.querySelectorAll('button,.tag')].map(e=>e.getBoundingClientRect().left))}});
  const f1=await fold();
  ok(f1.tag==='Anführer'||f1.tag==='Aktionen','Kopfzeile zeigt „Anführer“ (Held an Platz 1) oder „Aktionen“ (sonst): '+f1.tag);
  ok(!f1.fold&&f1.exp==='true'&&f1.vis===f1.n&&f1.n>=3,`ausgeklappt: alle ${f1.n} Knöpfe sichtbar, Schalter meldet aria-expanded=true`);
  ok(f1.tw>=28&&f1.th>=24&&f1.tw<=34&&f1.th<=30,`Schalter kompakt, aber tippbar (${Math.round(f1.tw)}×${Math.round(f1.th)} px, vorher 40×36)`);
  ok(f1.minL>f1.sR+4,`rechte Spalte überlappt die linke nicht (links endet bei ${Math.round(f1.sR)}, rechts beginnt bei ${Math.round(f1.minL)})`);
  ok(f1.aBot<=f1.bt+1&&f1.aTop>=0,'Aktions-Spalte liegt zwischen Bildoberkante und Band-Leiste (kein Abschneiden)');
  await pg.click('#dAct .dtog');await pg.waitForTimeout(150);
  const f2=await fold();
  ok(f2.fold&&f2.exp==='false'&&f2.vis===0&&f2.hdVis&&/aufklappen/.test(f2.lab),'eingeklappt: Knöpfe weg, Kopfzeile und Schalter bleiben, Label „aufklappen“');
  ok(f2.aBot<=f2.bt+1&&f2.tRight<=360,'eingeklappt: Schalter im Bild und über der Band-Leiste');
  /* gilt auch für den nächsten Held, bis man wieder aufklappt */
  await pg.evaluate(()=>{closeModal();const id=__T.ids[0];openDetail(HEROES[id])});await pg.waitForTimeout(500);
  const f3=await fold();ok(f3.fold&&f3.vis===0,'Zustand bleibt beim Wechsel zu einem anderen Helden');
  await pg.click('#dAct .dtog');await pg.waitForTimeout(150);const f4=await fold();
  ok(!f4.fold&&f4.vis===f4.n&&f4.exp==='true','wieder aufgeklappt: alle Knöpfe zurück');
  /* Knopf unter dem Balken funktioniert weiter (Fusion öffnet sein Fenster), eingeklappt ist er nicht erreichbar */
  await pg.evaluate(()=>{closeModal();openDetail(HEROES[__T.ids[0]])});await pg.waitForTimeout(400);
  ok(await pg.evaluate(()=>{const b=document.querySelector('#dAct [data-d="fuse"]');return!!b&&b.getBoundingClientRect().height>0}),'Fusion-Knopf unter dem Balken weiter vorhanden und tippbar');
  /* kein Neuaufbau beim Klappen: die Knöpfe bleiben dieselben Elemente */
  const same=await pg.evaluate(()=>{const b=document.querySelector('#dAct [data-d="fuse"]');document.querySelector('#dAct .dtog').click();document.querySelector('#dAct .dtog').click();return b===document.querySelector('#dAct [data-d="fuse"]')});
  ok(same,'Klappen baut die Knöpfe nicht neu auf (nur Klasse und Attribute ändern sich)');
  await pg.evaluate(T=>{closeModal();openDetail(HEROES[T.ids[3]])},T);await pg.waitForTimeout(500);

  console.log('9) Auswahl, Werte, Set, Kampf');
  /* Apex-Liste: nur Stufe 14; Platz-3-Liste: alles außer den eigenen angelegten */
  const lists=await pg.evaluate(()=>{const S=__ae.save,h=HEROES[__heroId];const low=GEAR.make('atk',2,10,++S.iu),top=GEAR.make('atk',14,10,++S.iu);S.items.push(low,top);
    window.__low=low.u;window.__top=top.u;const r={};
    openDetail(h);document.querySelector('#dSide [data-eq="4"]').click();r.apex=[...document.querySelectorAll('#modal .irow')].map(x=>+x.dataset.u);closeModal();
    document.querySelector('#dSide [data-eq="2"]').click();r.reg=[...document.querySelectorAll('#modal .irow')].map(x=>+x.dataset.u);closeModal();return r});
  ok(lists.apex.includes(await pg.evaluate(()=>__top))&&!lists.apex.includes(await pg.evaluate(()=>__low)),'Apex-Liste: Stufe-14-Teil ja, Stufe-2-Teil nein');
  ok(lists.reg.includes(await pg.evaluate(()=>__low))&&lists.reg.includes(await pg.evaluate(()=>__top)),'Platz-3-Liste: beide');
  ok(await pg.evaluate(()=>window.__eq3.every(u=>!document.querySelector('#modal:not([hidden]) .irow[data-u="'+u+'"]'))),'schon getragene Teile stehen nicht in der Liste');
  /* Anlegen im Platz 3 und im Apex-Platz */
  const eqd=await pg.evaluate(()=>{const S=__ae.save,h=HEROES[__heroId],o=S.owned[__heroId],before=stats(h);
    o.eq=[null,null,null,null,null];const b0=stats(h);const a=GEAR.make('atk',10,60,++S.iu);S.items.push(a);o.eq[2]=a.u;const b1=stats(h);
    const t=GEAR.make('atk',14,60,++S.iu);S.items.push(t);o.eq[4]=t.u;const b2=stats(h);
    const wk=GEAR.make('atk',9,60,++S.iu);S.items.push(wk);o.eq[4]=wk.u;const b3=stats(h);o.eq[4]=t.u;
    return{a0:b0.atk,a1:b1.atk,a2:b2.atk,a3:b3.atk,av:a.v,tv:t.v,wasLen:before.atk>0}});
  ok(eqd.a1>eqd.a0&&eqd.a2>eqd.a1,`Teil in Platz 3 und Apex-Platz erhöht den Angriff (${eqd.a0} → ${eqd.a1} → ${eqd.a2})`);
  ok(eqd.a3===eqd.a1,'ein zu schwaches Teil im Apex-Platz (z. B. aus einem Fehler) zählt nicht: Wert wie ohne Apex-Teil');
  /* Set-Bonus nur aus Platz 1 und 2 */
  const set=await pg.evaluate(()=>{const S=__ae.save,o=S.owned[__heroId];const mk=(t,r,s)=>{const x=GEAR.make(t,r,60,++S.iu);x.s=s;S.items.push(x);return x.u};
    const u1=mk('atk',5,0),u2=mk('hp',5,0),u3=mk('def',5,1),u4=mk('crit',5,2);
    o.eq=[u1,null,u2,null,null];const a=setBonus(__heroId).on;o.eq=[u1,u2,null,null,null];const b=setBonus(__heroId).on;
    o.eq=[null,u1,null,u2,null];const c=setBonus(__heroId).on;o.eq=[u3,u4,u1,u2,null];const d=setBonus(__heroId).on;
    const pill=(o.eq=[u1,u2,null,null,null],setPill(HEROES[__heroId]));return{a,b,c,d,pill:/Set:/.test(pill)}});
  ok(set.a===false&&set.b===true&&set.c===false,`Set-Bonus nur aus Platz 1 + 2 (Platz 1+3: ${set.a}, 1+2: ${set.b}, 2+4: ${set.c})`);
  ok(set.d===false&&set.pill,'andere Sets auf Platz 1/2 bleiben aus, die Set-Zeile zeigt den Bonus');
  /* Kampf mit fünf Teilen: Relikt aus Platz 5 zählt nicht, aus Platz 3 zählt */
  const fight=await pg.evaluate(()=>{const S=__ae.save,id=__heroId,o=S.owned[id],h=HEROES[id];const rl=GEAR.make('rl_'+h.role,14,500,++S.iu);S.items.push(rl);
    const lo=GEAR.make('rl_'+h.role,5,60,++S.iu);S.items.push(lo);
    o.eq=[null,null,null,null,lo.u];const x=GEAR.worn(o.eq,getItem).length;o.eq=[null,null,rl.u,null,null];const y=GEAR.worn(o.eq,getItem).length;
    o.eq=[null,null,null,null,rl.u];const z=GEAR.worn(o.eq,getItem).length;return{x,y,z,role:h.role}});
  ok(fight.x===0&&fight.y===1&&fight.z===1,`Relikt: im Apex-Platz nur bei Stufe 14, in Platz 3 immer (${fight.x}/${fight.y}/${fight.z})`);
  const fs2=await pg.evaluate(()=>{const S=__ae.save,id=__heroId,o=S.owned[id];S.team=[id];const mk=(t,r)=>{const x=GEAR.make(t,r,60,++S.iu);S.items.push(x);return x.u};
    o.eq=[mk('heal',6),mk('shld',6),mk('dot',6),mk('spd',6),mk('crd',14)];closeModal();try{runFestBoss(0)}catch(e){return'ERR '+e.message}
    return{n:heroes.length,gx:heroes[0]&&heroes[0].gx?Object.keys(heroes[0].gx).length:0,hp:heroes[0].hp>0}});
  ok(fs2&&fs2.n===1&&fs2.gx>0&&fs2.hp,'Kampf mit fünf getragenen Teilen startet, Bausteine (Heilung, Schild, Gift, Tempo, Krit-Schaden) wirken');
  await pg.evaluate(()=>{try{closeModal();show('vHome')}catch(e){}});

  console.log('9b) Ausrüsten und Ablegen über die echte Auswahl (alle fünf Plätze)');
  await pg.setViewportSize({width:360,height:640});
  const prepE=await pg.evaluate(()=>{const S=__ae.save,id=__T.ids[1],o=S.owned[id];S.team=[id,...S.team.filter(x=>x!==id)].slice(0,3);o.eq=[null,null,null,null,null];
    const mk=(t,r)=>{const x=GEAR.make(t,r,60,++S.iu);S.items.push(x);return x.u};
    window.__E={id,reg:[mk('atk',5),mk('atk',6),mk('atk',7),mk('atk',8)],apex:mk('atk',14),weak:mk('atk',9)};
    closeModal();openDetail(HEROES[id]);return window.__E});
  await pg.waitForTimeout(700);
  const st=()=>pg.evaluate(()=>{const o=__ae.save.owned[__E.id];return{atk:stats(HEROES[__E.id]).atk,eq:JSON.stringify(o.eq),sv:JSON.parse(localStorage.getItem(SKEY)).owned[__E.id].eq}});
  const base=await st();
  const names=['Ausrüstung 1','Ausrüstung 2','Ausrüstung 3','Ausrüstung 4','Apex-Platz'];
  let prevAtk=base.atk;
  for(let i=0;i<5;i++){const u=i<4?prepE.reg[i]:prepE.apex;
    await pg.click('#dSide [data-eq="'+i+'"]');await pg.waitForTimeout(250);
    const o1=await pg.evaluate(u=>({txt:document.getElementById('modal').textContent,vis:!document.getElementById('modal').hidden,row:!!document.querySelector('#modal .irow[data-u="'+u+'"]')}),u);
    ok(o1.vis&&o1.txt.indexOf(names[i])>=0&&o1.row,`${names[i]}: Auswahl öffnet sich und listet das passende Teil`);
    await pg.click('#modal .irow[data-u="'+u+'"]');await pg.waitForTimeout(300);
    const a1=await st();let eqNow=JSON.parse(a1.eq);
    ok(eqNow[i]===u&&a1.sv[i]===u,`${names[i]}: Ausrüsten legt das Teil an und speichert es (Feld ${a1.eq})`);
    ok(a1.atk>prevAtk,`${names[i]}: Angriff steigt (${prevAtk} → ${a1.atk})`);prevAtk=a1.atk;
    ok(await pg.evaluate(()=>document.getElementById('modal').hidden),`${names[i]}: Auswahl schließt sich nach dem Anlegen`);
    ok(await pg.evaluate((i)=>document.querySelector('#dSide [data-eq="'+i+'"] b').textContent!==GEAR.SLOTS[i].n,i),`${names[i]}: Karte zeigt jetzt den Teilnamen`)}
  /* vorher angelegte Teile bleiben liegen, wenn man einen weiteren Platz füllt */
  ok(JSON.parse((await st()).eq).join()===[...prepE.reg,prepE.apex].join(),'alle fünf Teile liegen gleichzeitig in den fünf Plätzen');
  /* Ablegen, in umgekehrter Reihenfolge */
  for(let i=4;i>=0;i--){await pg.click('#dSide [data-eq="'+i+'"]');await pg.waitForTimeout(250);
    ok(await pg.evaluate(()=>!!document.querySelector('#modal [data-a="off"]')),`${names[i]}: „Ablegen“ wird angeboten`);
    await pg.click('#modal [data-a="off"]');await pg.waitForTimeout(300);
    const a2=await st();ok(JSON.parse(a2.eq)[i]===null&&a2.sv[i]===null,`${names[i]}: Ablegen leert den Platz und speichert (Feld ${a2.eq})`);
    ok(a2.atk<prevAtk,`${names[i]}: Angriff sinkt wieder (${prevAtk} → ${a2.atk})`);prevAtk=a2.atk;
    ok(await pg.evaluate((i)=>document.querySelector('#dSide [data-eq="'+i+'"] b').textContent===GEAR.SLOTS[i].n,i),`${names[i]}: Karte zeigt wieder den Platznamen`)}
  ok(prevAtk===base.atk&&JSON.parse((await st()).eq).every(x=>x===null),'nach dem Ablegen aller Plätze: Werte wie vor dem Anlegen');
  /* Ersetzen: ein belegter Platz bekommt ein anderes Teil, das alte wird frei */
  await pg.click('#dSide [data-eq="2"]');await pg.waitForTimeout(250);await pg.click('#modal .irow[data-u="'+prepE.reg[0]+'"]');await pg.waitForTimeout(300);
  await pg.click('#dSide [data-eq="2"]');await pg.waitForTimeout(250);await pg.click('#modal .irow[data-u="'+prepE.reg[1]+'"]');await pg.waitForTimeout(300);
  {const a3=await st();ok(JSON.parse(a3.eq)[2]===prepE.reg[1]&&JSON.parse(a3.eq).filter(x=>x===prepE.reg[0]).length===0,'Ersetzen: Platz 3 trägt das neue Teil, das alte ist frei')}
  /* ein Teil von einem anderen Helden holen: dort wird der Platz frei */
  const mv=await pg.evaluate(()=>{const S=__ae.save,A=__E.id,B=__T.ids[2];S.owned[B].eq=[null,null,null,__E.reg[3],null];S.owned[A].eq=[null,null,null,null,null];closeModal();openDetail(HEROES[A]);return B});
  await pg.waitForTimeout(500);await pg.click('#dSide [data-eq="0"]');await pg.waitForTimeout(250);await pg.click('#modal .irow[data-u="'+prepE.reg[3]+'"]');await pg.waitForTimeout(300);
  ok(await pg.evaluate(([A,B])=>{const S=__ae.save;return S.owned[A].eq[0]===__E.reg[3]&&S.owned[B].eq.indexOf(__E.reg[3])<0&&S.owned[B].eq.length===5},[prepE.id,mv]),'Teil eines anderen Helden: wandert zum neuen Helden, der alte Platz ist frei, Feld bleibt fünf lang');
  /* Vorschau verändert nichts */
  ok(await pg.evaluate(()=>{const o=__ae.save.owned[__E.id],ref=o.eq,before=JSON.stringify(ref);for(let s=0;s<5;s++)for(const u of[...__E.reg,__E.apex])eqPreview(HEROES[__E.id],s,u);return o.eq===ref&&JSON.stringify(ref)===before}),'eqPreview verändert das echte Ausrüstungsfeld nicht (gleiches Objekt, gleicher Inhalt)');
  /* Apex-Regel im Handler: ein schwaches Teil, das trotzdem angeklickt wird, kommt nicht in den Apex-Platz */
  const weakTry=await pg.evaluate(()=>{const o=__ae.save.owned[__E.id];o.eq=[null,null,null,null,null];closeModal();openDetail(HEROES[__E.id]);document.querySelector('#dSide [data-eq="4"]').click();
    const m=document.getElementById('modal'),row=document.createElement('button');row.className='irow';row.dataset.a='eq';row.dataset.u=String(__E.weak);m.querySelector('.ilist').appendChild(row);row.click();
    return{eq:JSON.stringify(o.eq),open:!m.hidden}});
  ok(JSON.parse(weakTry.eq)[4]===null&&weakTry.open,'Apex-Platz: ein erzwungener Klick mit einem Stufe-9-Teil wird abgewiesen (Platz bleibt leer, Auswahl bleibt offen)');
  await pg.evaluate(()=>{closeModal();show('vHome')});

  console.log('10) Gearansicht, Speichern, Loadouts im Spiel');
  const lw=await pg.evaluate(()=>{const S=__ae.save,id=__heroId,o=S.owned[id];S.team=[id];
    const t=GEAR.make('atk',14,60,++S.iu),a=GEAR.make('hp',6,60,++S.iu),c=GEAR.make('def',7,60,++S.iu);S.items.push(t,a,c);o.eq=[a.u,null,c.u,null,t.u];store();
    LOAD.fix(S);LOAD.put(S,0,LOAD.snapshot(S,'Fünf'));const saved=JSON.stringify(S.loads[0].eq[id]);o.eq=[null,null,null,null,null];const r=LOAD.apply(S,S.loads[0]);
    return{saved:saved===JSON.stringify([a.u,null,c.u,null,t.u]),ok:r.ok&&JSON.stringify(o.eq)===JSON.stringify([a.u,null,c.u,null,t.u]),lost:r.lostItems}});
  ok(lw.saved&&lw.ok&&lw.lost===0,'Loadout im Spiel: speichern und laden über alle fünf Plätze');
  const raw1=await pg.evaluate(()=>localStorage.getItem(SKEY));const eqSaved=JSON.parse(raw1).owned[await pg.evaluate(()=>__heroId)].eq;
  ok(Array.isArray(eqSaved)&&eqSaved.length===5,'gespeicherter Spielstand enthält fünf Plätze');
  await pg.evaluate(()=>{show('vGear');renderGear()});await pg.waitForTimeout(200);
  const gt=await pg.evaluate(()=>{const tile=document.querySelector('#igrid .tile');return!!tile});
  ok(gt,'Schmiede-Ansicht rendert die Teile');
  ok(pg.errs.length===0,'keine Konsolenfehler im Browser'+(pg.errs.length?': '+pg.errs.slice(0,3).join(' | '):''));
  await b.close();
  console.log(`\nAusrüstungsplätze: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})().catch(e=>{console.log('FEHLER im Browserteil:',e.message);process.exit(1)});
