/* Äther-Ausrüstung 15★–20★ (Block 2, CLAUDE.md §120).
   Aufruf: node tests/aether-ausruestung.js <www-Ordner> [Port]
   Ohne Port: Regeln in gear.js (GEAR_MAXR, Stärke, Namen, Einzeldeckel, Summen-Deckel, Aufwerten), eine einzige Quelle (Turm ab Etage 6000),
   Spielstand-Reparatur, Balance-Messung mit tools/sim-mischteam.js, Anzeige im Quelltext, Leitplanken gegen den Stand vor Block 2.
   Mit Port (Playwright, Server auf www): Inventar-Filter und Kacheln auf 360×640 und 320×568 in Hoch und Sparsam, Symbole, Aufwerten mit Sperre,
   Spielstand mit zu hohem Level, echter Sieg auf Etage 6300, Apex-Platz mit Äther-Teil, keine Seitenfehler. */
const fs=require('fs'),vm=require('vm'),path=require('path'),cp=require('child_process');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3],root=path.join(dir,'..');
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const ctx={console,Math,navigator:{},document:{},window:{},module:{exports:{}}};vm.createContext(ctx);
for(const f of['data.js','abilities.js','rates.js','loot.js','diff.js','sonder.js','modes.js','sboss.js','relics.js','gear.js','roster.js','tower.js','aether.js','festdiff.js','shopx.js','loginboard.js'])vm.runInContext(rd(f)+'\n',ctx,{filename:f});
vm.runInContext('this.X={GEAR,ITEMS,TOWER,AETH,LOOT,DIFF,MODES,FESTD,SHOPX,LGB,RAR,STAGE_HI,MAXR,RELIC,rng}',ctx);
const X=ctx.X,G=X.GEAR,T=X.TOWER;
const BASE='9755656';   /* letzter Stand vor Block 2 */

console.log('1) Stufen, Stärke und Namen');
const g=rd('gear.js');
ok(!/const MAXR\b/.test(g)&&/const GEAR_MAXR=20,CLS_R=14;/.test(g),'gear.js: lokales MAXR heißt GEAR_MAXR (20), klassische Höchststufe CLS_R (14)');
ok(G.MAXR===20&&G.GEAR_MAXR===20&&G.CLS_R===14&&G.APEX_R===14&&X.MAXR===20,'GEAR.MAXR = globales MAXR = 20, Apex-Stufe bleibt 14');
const MUL_OLD=[0,1,1.25,1.5,1.75,2,2.3,2.6,2.9,3.2,3.7,4.2,4.7,5.2,5.8];
ok(G.MUL.length===21&&MUL_OLD.every((x,i)=>G.MUL[i]===x)&&G.MUL.every((x,i)=>i<2||x>G.MUL[i-1]),'MUL: 1–14 unverändert, 15–20 angehängt, steigt mit jeder Stufe ('+G.MUL.slice(15).join(' / ')+')');
ok(G.STEM.length===20&&G.PRE.length===20&&[15,16,17,18,19,20].every(t=>G.STEM[t-1]===X.STAGE_HI[t].n&&X.RAR[t].n===X.STAGE_HI[t].n),'Namen 15–20 aus STAGE_HI (eine Quelle mit RAR): '+G.STEM.slice(14).join(', '));
{const TY=Object.keys(X.ITEMS);let bn=0;for(const t of TY)for(let r=15;r<=20;r++){const nm=G.nameOf(t,r,'glut');if(!nm||/undefined|null|NaN/.test(nm))bn++}
 ok(bn===0,'jede Teil-Art hat auf 15–20 einen gültigen Namen ('+G.nameOf('atk',20)+', '+G.nameOf('hp',15)+', '+G.nameOf('elem',18,'frost')+')');
 ok([15,16,17,18,19,20].every(r=>G.label(r)===r+'★ '+X.RAR[r].n),'Stufen-Etikett 15–20 aus RAR')}
ok([15,16,17,18,19,20].every(G.isAe)&&![1,10,14].some(G.isAe)&&G.AEX.from===15,'isAe: genau Stufe 15–20');

console.log('2) Werte und Deckel');
{const lvF=(t,L)=>t==='crit'?1+L/400:G.NEW[t]?1+L/G.NEW[t].lv:1+L/150,old=(t,r,L)=>{const I=X.ITEMS[t];return Math.min(G.CAP[t]||999,Math.round(I.b*MUL_OLD[r]*lvF(t,Math.max(1,L|0))))};
 let diff=0,cnt=0;for(const t of Object.keys(X.ITEMS))for(let r=1;r<=14;r++)for(const L of[1,50,150,300,600]){cnt++;if(G.value(t,r,L)!==old(t,r,L))diff++}
 ok(diff===0,'Stufe 1–14: alle '+cnt+' Werte exakt wie vor Block 2 (alte Teile rechnen gleich)')}
const STAT=['atk','hp','def','crit','gauge','duo','elem','heal','shld','dot','spd','crd'];
ok(STAT.every(t=>[15,16,17,18,19,20].every(r=>G.capOf(t,r)===Math.round(G.CAP[t]*(1+.05*(r-14))))&&G.capOf(t,14)===G.CAP[t]),'Einzeldeckel 15–20 = CAP × (1 + 5 % je Stufe über 14), Stufe 20 ×1,30');
{const apx=Object.keys(G.NEW).filter(k=>G.NEW[k].apex),rel=Object.keys(X.ITEMS).filter(k=>X.RELIC.isRelic(k));
 ok(apx.length===3&&apx.every(t=>[14,15,20].every(r=>G.capOf(t,r)===G.CAP[t]&&G.value(t,r,600)<=G.CAP[t])),'Apex-Teile behalten ihre Deckel auf 15–20 (§90)');
 ok(rel.length>=9&&rel.every(t=>G.capOf(t,20)===G.CAP[t]),'Klassen-Relikte behalten ihre Deckel (§77)')}
ok(['atk','hp','def','gauge','duo','elem','crit'].every(t=>{let p=G.value(t,14,600);for(let r=15;r<=20;r++){const v=G.value(t,r,600);if(v<=p)return false;p=v}return true}),'Fundstufe 600 (Äther): jede Stufe 15–20 ist stärker als die vorige (Stufe 14 stieß dort am Deckel an)');
ok(JSON.stringify(G.TOTB)==='{"atk":480,"hp":540,"def":540,"gauge":450,"crit":60}'&&JSON.stringify(G.TOT)==='{"heal":80,"shld":80,"dot":80,"spd":80,"crd":100}','Summen-Deckel TOTB und TOT unverändert');
{const five=[1,2,3,4,5].map(u=>G.make('atk',20,600,u)),b=G.bonus(five,'glut');ok(b.atk===G.TOTB.atk,'fünf Stufe-20-Ringe: ANG bleibt beim Summen-Deckel '+G.TOTB.atk+' % (höchste Stapel-Stärke steigt nicht)');
 const mix=G.bonus(['atk','hp','def','gauge'].map((t,i)=>G.make(t,20,600,i+1)),'glut');ok(mix.atk===208&&mix.hp===234&&mix.def===234&&mix.gauge===195,'gemischte Belegung Stufe 20: ANG 208, LP 234, VER 234, Kunstleiste 195 (Stufe 14: 160/180/180/150)')}

console.log('3) Aufwerten');
ok([1,5,9,13].every(r=>G.upCost(r)===r+Math.ceil(r*r/4)&&G.upDust(r)===40*r),'Aufwerten unter 14 unverändert (Splitter und Staub)');
ok([14,15,16,17,18,19].every(r=>G.upCost(r)===100*Math.pow(2,r-14)&&G.upDust(r)===0)&&G.upCost(20)===Infinity&&G.upDust(20)===Infinity,'über 14 nur Turm-Splitter: 100, 200, 400, 800, 1600, 3200 (zusammen 6300), kein Staub, 20 ist Ende');
ok(G.upCost(14)>G.upCost(13)*1.7,'erster Äther-Schritt 14 → 15 ('+G.upCost(14)+') ist steil gegenüber 13 → 14 ('+G.upCost(13)+')');
{const ck=(t,r,top,L)=>G.upCheck(G.make(t,r,L||600,1,'glut'),top).why;
 ok([1,7,13].every(r=>ck('atk',r,0)===''),'unter 14 frei wie bisher, unabhängig vom Turm-Rekord');
 ok(ck('atk',14,14)==='tier'&&ck('atk',14,15)===''&&ck('atk',15,15)==='tier'&&ck('atk',15,16)===''&&ck('atk',19,20)===''&&ck('atk',14,'x')==='tier','über 14 nur bis zur Stufe, die der Turm schon gibt (TOWER.maxTier des Rekords)');
 ok(ck('atk',20,20)==='max'&&G.upCheck(G.make('atk',20,600,1),20).up===null,'Stufe 20: Ende');
 const rel=Object.keys(X.ITEMS).find(k=>X.RELIC.isRelic(k));
 ok(['ap_wacht','ap_turm','ap_krone'].every(t=>ck(t,14,20)==='cap')&&ck(rel,14,20)==='cap','Apex-Teile und Relikte: über 14 kein Aufwerten, der Wert stiege nicht (Deckel)');
 ok(ck('atk',14,20,1)===''&&G.upCheck(G.make('atk',14,1,1),20).up.v>G.make('atk',14,1,1).v,'Teil mit niedriger Fundstufe: Aufwerten über 14 erlaubt, der Wert steigt')}
{let tsp=0;const s=T.fresh(),mk=sp=>G.make(sp.t,sp.r,sp.L,0,sp.el);for(let F=1;F<=6000;F++){T.clear(s,F,mk)}tsp=s.tsp;
 let one=0;for(let r=14;r<T.maxTier(6000);r++)one+=G.upCost(r);
 ok(tsp>30000&&one===100&&G.upCheck(G.make('atk',15,600,1),T.maxTier(6000)).why==='tier','gesparte Splitter ('+tsp+' bis Rekord 6000) reichen nur bis zur Fundstufe 15 (100 je Teil), nicht sofort bis 20')}
ok(T.tierFrom(15)===X.AETH.CFG.from&&T.tierFrom(20)===6300&&T.tierFrom(14)===200&&T.tierFrom(21)===Infinity,'TOWER.tierFrom: 15 ab dem Äther-Tor ('+X.AETH.CFG.from+'), 20 ab 6300');
{const bad=[];for(let r=15;r<=20;r++){const rnd=X.rng(77+r);for(let i=0;i<3000;i++){const t=G.rollType(r,rnd);if(G.isApex(t)||X.RELIC.isRelic(t))bad.push(r+':'+t)}}
 const r14=X.rng(5),seen=new Set();for(let i=0;i<6000;i++)seen.add(G.rollType(14,r14));
 ok(!bad.length&&[...seen].some(G.isApex)&&[...seen].some(t=>X.RELIC.isRelic(t)),'Äther-Stufen würfeln keine Apex-Teile und Relikte (stünden am Deckel), Stufe 14 weiter schon')}
{let it=G.make('elem',14,600,9,'sturm');const u=G.upgraded(it);ok(u&&u.r===15&&u.el==='sturm'&&u.u===9&&u.v>it.v&&/Urgewaltig/.test(u.n)&&it.r===14,'Aufwerten 14 → 15: neues Objekt, Element und Nummer bleiben, Name und Wert steigen')}

console.log('4) Eine einzige Quelle: der Turm ab Etage 6000');
{let mx=0;for(let F=1;F<6000;F++)mx=Math.max(mx,T.maxTier(F));ok(mx===14,'vor Etage 6000 nie über 14 (alle 5999 Etagen geprüft)')}
{const R=X.AETH.CFG.ring,F0=X.AETH.CFG.from;ok([0,1,2,3,4,5].every(k=>T.maxTier(F0+k*R)===15+k&&T.maxTier(F0+k*R-1)===14+k),'je Äther-Kreis eine Stufe mehr: 15 ab '+F0+', 20 ab '+(F0+5*R));
 ok(T.maxTier(1e6)===20&&T.msTier(6000)===15&&T.msTier(6300)===20,'nie über 20, Meilenstein = höchste Stufe der Etage')}
{const w=T.tierWeights(6300,true),ks=Object.keys(w).map(Number);ok(Math.max(...ks)===20&&w[20]===Math.max(...Object.values(w)),'Etage 6300: Gewichte bis 20, 20 am häufigsten')}
ok(JSON.stringify(X.LOOT.RANGE.item)==='[1,14]','LOOT.RANGE.item bleibt [1,14] (Äther-Grad und Zusatz-Beute geben keine Äther-Ausrüstung)');
{const tabs=[];const walk=(o,p)=>{if(!o||typeof o!=='object')return;if(o.k==='item'&&o.r)tabs.push([p,o.r]);for(const k in o)walk(o[k],p+'.'+k)};walk(X.LOOT.DEF,'LOOT');walk(X.DIFF.MOD,'DIFF');
 ok(tabs.length>0&&tabs.every(([p,r])=>Object.keys(r).every(k=>+k<=14)),'alle Zusatz-Drop-Pools für Ausrüstung bleiben bei 1–14 ('+tabs.length+' Pools)')}
ok(X.MODES.WB_DIFF.every(d=>(d.itemR||5)<=14),'Weltboss-Grade: Ausrüstung höchstens 14 (Äther-Grad 9)');
ok(X.FESTD.list.every(d=>!d.bonus||d.bonus.itemR<=14),'Wochenfest-Bonus: Ausrüstung höchstens 14 (Äther-Grad 9)');
ok(X.SHOPX.SLOTS.every(s=>!s.give||!s.give.item||s.give.item<=14)&&X.LGB.R.every(r=>!r.item||r.item<=14),'Sternenstaub-Laden und Login-Brett: Ausrüstung höchstens 14');
{const src=fs.readdirSync(dir).filter(f=>f.endsWith('.js')).map(f=>[f,rd(f)]);
 const mk=src.flatMap(([f,s])=>(s.match(/GEAR\.make\(/g)||[]).map(()=>f)).filter(f=>f!=='gear.js');
 ok(JSON.stringify(mk.sort())==='["meta.js","meta.js"]','GEAR.make nur an zwei Stellen in meta.js (Turm-Teile über TOWER.maxTier, Zusatz-Beute über LOOT 1–14): '+mk.join(','))}
{const s=T.fresh();s.best=5999;let hi=0,cnt=0;const mk=sp=>G.make(sp.t,sp.r,sp.L,0,sp.el);
 for(let F=5000;F<6000;F+=10){const o=T.clear(Object.assign(T.fresh(),{best:F-1}),F,mk);for(const it of o.items.concat(o.ms?[o.ms.item]:[])){cnt++;hi=Math.max(hi,it.r)}}
 ok(cnt>0&&hi===14,'Siege auf Boss-Etagen 5000–5990: '+cnt+' Teile, höchstens Stufe 14');
 let ae=0,top=0;for(let F=6000;F<=6400;F+=10){const o=T.clear(Object.assign(T.fresh(),{best:F-1}),F,mk);for(const it of o.items.concat(o.ms?[o.ms.item]:[])){if(it.r>=15)ae++;top=Math.max(top,it.r)}}
 ok(ae>30&&top===20,'Siege auf Boss-Etagen 6000–6400: '+ae+' Äther-Teile, bis Stufe '+top)}
{const o=T.clear(Object.assign(T.fresh(),{best:6299}),6300,sp=>G.make(sp.t,sp.r,sp.L,0,sp.el));
 ok(JSON.stringify(Object.keys(o))==='["F","first","boss","gems","tsp","items","ms","mats","base","band","cp","next"]','Turm-Belohnung hat dieselben Felder wie vorher (kein zusätzlicher Eintrag im Belohnungsfenster, §106)');
 ok(o.ms&&o.ms.tier===20&&o.ms.item.r===20&&o.items.length===1,'Etage 6300: Meilenstein-Teil Stufe 20, ein Boss-Teil')}

console.log('5) Spielstand und Reparatur');
{const old=[{u:1,t:'atk',r:14,L:600,v:160,n:'Allmächtiger Ring der Kraft'},{u:2,t:'hp',r:9,L:120,v:77,n:'Himmlisches Amulett des Lebens'},{u:3,t:'def',r:'25',L:600},{u:4,t:'ap_turm',r:20,L:6000}],
   cpy=JSON.parse(JSON.stringify(old)),m=G.migrate(cpy);
 ok(JSON.stringify(m[0])===JSON.stringify(old[0])&&JSON.stringify(m[1])===JSON.stringify(old[1]),'alte Teile bis 14 bleiben byte-gleich');
 ok(m[2].r===20&&m[2].v===G.value('def',20,600)&&/Unvergänglich/.test(m[2].n),'Stufe über 20 wird auf 20 gesetzt, Wert und Name aus der Tabelle');
 ok(m[3].r===20&&m[3].v===G.CAP.ap_turm,'Apex-Teil der Stufe 20 ohne Wert: neu berechnet, bleibt beim Apex-Deckel '+G.CAP.ap_turm)}
{const items=[{u:1,t:'atk',r:20,v:208},{u:2,t:'ap_wacht',r:17,v:25},{u:3,t:'hp',r:13,v:165}],get=u=>items.find(x=>x.u===u);
 ok(G.fits(4,items[0])&&G.fits(4,items[1])&&!G.fits(4,items[2])&&G.fits(0,items[0])&&!G.fits(0,items[1]),'Apex-Platz nimmt Äther-Teile (ab 14), Apex-Teile weiter nur dort');
 ok(JSON.stringify(G.fixEq([1,null,null,null,2],items))==='[1,null,null,null,2]'&&JSON.stringify(G.fixEq([null,null,null,null,3],items))==='[null,null,null,null,null]','fixEq: Äther-Teil im Apex-Platz bleibt, Stufe 13 nicht')}
{const gs=rd('game.js');ok(/\{const mx=RAR\[Math\.min\(MAXR,HEROES\[id\]\.r\+\(o\.ev\|\|0\)\)\]\.max;if\(o\.lv>mx\)o\.lv=mx\}\}/.test(gs),'repairSave begrenzt o.lv auf das Max-Level der Stufe (wie maxLv)');
 ok(/const maxLv=h=>RAR\[effR\(h\)\]\.max;/.test(gs)&&/const effR=h=>Math\.min\(MAXR,h\.r\+evOf\(h\.id\)\);/.test(gs),'maxLv/effR unverändert: die Reparatur nutzt dieselbe Formel')}

console.log('6) Balance-Messung (tools/sim-mischteam.js)');
{const tool=path.join(root,'tools','sim-mischteam.js');
 const run=o=>{const j=JSON.parse(cp.execFileSync('node',[tool,dir,JSON.stringify(Object.assign({n:12,floors:[120],er:8,kl:5,json:1},o))],{encoding:'utf8',timeout:180000}));return j.res[120].S*j.res[120].A};
 const b=(ts,r)=>G.bonus(ts.map((t,i)=>G.make(t,r,600,i+1)),'glut'),pc=x=>({atk:x.atk,hp:x.hp,def:x.def,gauge:x.gauge,crit:x.crit});
 const m14=run({gear:pc(b(['atk','hp','def','gauge'],14))}),m20=run({gear:pc(b(['atk','hp','def','gauge'],20))}),
       s14=run({gear:pc(b(['atk','atk','atk','hp','hp'],14))}),s20=run({gear:pc(b(['atk','atk','atk','hp','hp'],20))});
 const qm=m20/m14,qs=s20/s14;console.log('   tragbare Gegnerstärke Stufe 20 gegen 14: gemischt ×'+qm.toFixed(2)+', gestapelt ×'+qs.toFixed(2));
 ok(qm>1.15&&qm<1.8,'gemischte Belegung: spürbar, aber kein Sprung (×'+qm.toFixed(2)+', erwartet 1,15–1,8)');
 ok(qs<1.15,'gestapelte Belegung: höchste Stärke steigt kaum, weil TOTB bleibt (×'+qs.toFixed(2)+')');
 let oldSrc=null;try{oldSrc=cp.execSync('git show '+BASE+':tools/sim-mischteam.js',{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']})}catch(e){}
 if(oldSrc===null)console.log('   (alter Stand des Werkzeugs nicht vorhanden: Vergleich übersprungen)');
 else{const tmp=path.join(require('os').tmpdir(),'sim-mischteam-vor-block2-'+process.pid+'.js');fs.writeFileSync(tmp,oldSrc);
  try{const arg=JSON.stringify({n:4,floors:[60,120],json:1}),a0=cp.execFileSync('node',[tmp,dir,arg],{encoding:'utf8'}),a1=cp.execFileSync('node',[tool,dir,arg],{encoding:'utf8'});
   ok(a0===a1,'Werkzeug ohne Ausrüstung rechnet byte-gleich wie vor Block 2 (Vergleich mit '+BASE+')')}finally{fs.unlinkSync(tmp)}}}

console.log('7) Anzeige im Quelltext');
{const gs=rd('game.js'),ds=rd('draw.js'),css=rd('aegear.css'),ix=rd('index.html'),ui=rd('uid.js');
 ok(/\['pr','Prestige 10–14'\],\['ae','Äther 15–20'\]\]/.test(gs)&&/gfilt==='pr'\?it\.r>=10&&!GEAR\.isAe\(it\.r\):gfilt==='ae'\?GEAR\.isAe\(it\.r\)/.test(gs),'Inventar: Filter „Äther 15–20“, „Prestige 10–14“ zeigt nur noch 10–14');
 ok(/\$\{GEAR\.isAe\(it\.r\)\?' iae':''\}/.test(gs),'Äther-Kacheln tragen die Klasse iae');
 ok(/const ck=GEAR\.upCheck\(it,TOWER\.maxTier\(save\.twr\.best\)\)/.test(gs)&&/canUp=!!up&&!ck\.why&&/.test(gs)&&/erst ab \$\{floorName\(TOWER\.tierFrom\(up\.r\),null,true\)\}/.test(gs),'Aufwerten über 14 nur bis zur Fundstufe des Rekords, Grund im Fenster mit Äther-Ebenen-Namen (floorName, §91)');
 ok(/if\(GEAR\.isAe\(it\.r\)\)\{\/\* Äther-Rahmen/.test(ds)&&/ICACHE\.set\(key,u\)/.test(ds)&&!/new Map/.test(ds.slice(ds.indexOf('if(GEAR.isAe(it.r))'),ds.indexOf('c.save();c.shadowColor=I.c'))),'Symbol: Äther-Rahmen im vorhandenen ICACHE, kein neuer Zwischenspeicher');
 const sel=css.replace(/\/\*[\s\S]*?\*\//g,'').split('}').map(x=>x.split('{')[0].trim()).filter(Boolean);
 ok(sel.length>=3&&sel.every(s=>s.split(',').every(p=>/^(#app\.qlo )?#vGear /.test(p.trim()))),'aegear.css: nur #vGear-Selektoren (davor höchstens #app.qlo)');
 ok(!/animation|transition|@keyframes|url\(/.test(css.replace(/\/\*[\s\S]*?\*\//g,'')),'aegear.css: keine Animation, kein Übergang, keine Bilder');
 ok(/#vGear \.chips button\{white-space:nowrap\}/.test(css),'Filter-Chips brechen nicht im Text um');
 const L=[...ix.matchAll(/href="([^"]+\.css)"/g)].map(m=>m[1]);ok(L[L.length-1]==='uie.css'&&L.indexOf('aegear.css')===L.length-2,'aegear.css lädt direkt vor uie.css, uie.css bleibt das letzte Stylesheet');
 ok(/ae:'Äther-Teile \(Stufe 15–20/.test(ui),'eigener Leertext für den Äther-Filter')}

console.log('8) Leitplanken gegen den Stand vor Block 2 ('+BASE+')');
/* nur für diesen Patch: bis zum Commit, der tests/aether-ausruestung.js anlegt (vorher der Arbeitsstand), damit spätere Patches diesen Test nicht brechen */
const git=a=>{try{return cp.execSync('git '+a,{cwd:root,stdio:['ignore','pipe','ignore'],encoding:'utf8'})}catch(e){return null}};
const OWN=((git('log --diff-filter=A --format=%H -- tests/aether-ausruestung.js')||'').trim().split('\n').pop()||'').trim(),END=OWN?' '+OWN:'';
{let ch=git('cat-file -e '+BASE)===null?null:(git('diff --name-only '+BASE+END+' -- .')||'').split('\n').filter(Boolean);
 if(ch===null)console.log('   (Basis-Commit nicht vorhanden, Leitplanken übersprungen)');else{
  const untracked=OWN?[]:(git('ls-files --others --exclude-standard')||'').split('\n').filter(Boolean),all=ch.concat(untracked);
  ok(!all.some(f=>f.startsWith('android/')),'android/ unverändert');ok(!all.includes('www/guard.js'),'guard.js unverändert');ok(!all.includes('tests/sim-unabhaengig.js'),'tests/sim-unabhaengig.js unverändert');
  ok(!all.some(f=>f.startsWith('www/img/')||f.startsWith('www/audio/')),'www/img und www/audio unverändert');ok(!all.includes('www/roster.js'),'roster.js unverändert (Nachtklinge Jin, id 46)');
  const css=all.filter(f=>/^www\/.*\.css$/.test(f));ok(css.every(f=>f==='www/aegear.css'),'bestehende Stylesheets unverändert ('+css.join(',')+')');
}}
{const gr=fs.readFileSync(path.join(root,'android','app','build.gradle'),'utf8');ok(/versionCode\s+95\b/.test(gr)&&/versionName\s+"3\.8\.1"/.test(gr),'versionCode 95 / versionName 3.8.1 (aktuelle Datei)')}
ok(!/new (Map|Set)\b|Math\.random|localStorage|\bsave\./.test(g),'gear.js: kein Zwischenspeicher, kein Math.random, kein Spielstand');
try{const sv=cp.execSync('git diff '+BASE+END+' -- www/game.js www/meta.js www/tower.js www/gear.js',{cwd:root,encoding:'utf8'});
 const add=sv.split('\n').filter(l=>/^\+[^+]/.test(l));ok(!add.some(l=>/\bsave\.[a-zA-Z_.]+\s*(=(?!=)|\+=|-=)/.test(l)),'keine neue Zuweisung an save.* (kein neues Spielstand-Feld)')}catch(e){console.log('   (git diff nicht möglich)')}

if(!PORT){console.log(`\nÄther-Ausrüstung (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}

const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];
  const TUT={tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1};
  const page=async(w,h,init)=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1});if(init)await c.addInitScript(init[0],init[1]);const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
    await p.goto('http://localhost:'+PORT+'/index.html');await p.waitForTimeout(1600);
    await p.evaluate(t=>{try{if(!document.getElementById('story').hidden)endStory()}catch(e){}const S=__ae.save;S.tut=Object.assign(S.tut||{},t);S.seen=S.seen||{};S.seen['r0.in']=1;closeModal()},TUT);return p};
  const fill=p=>p.evaluate(()=>{const S=__ae.save;S.items=S.items.filter(x=>false);for(const r of[9,12,14,15,16,17,18,19,20])S.items.push(GEAR.make(['atk','hp','def','elem','gauge','crit','heal','ap_turm','duo'][r%9],r,600,++S.iu,'glut'));});
  for(const [w,h] of[[360,640],[320,568]])for(const q of[0,2]){
    const p=await page(w,h);await fill(p);
    const m=await p.evaluate(q=>{const S=__ae.save;S.opt.q=q;syncQ();show('vGear');closeModal();
      const res={};for(const f of['alle','pr','ae']){gfilt=f;renderGear();res[f]=[...document.querySelectorAll('#igrid .tile')].map(t=>({u:+t.dataset.u,c:t.className}))}
      gfilt='ae';renderGear();const vw=document.documentElement.clientWidth,ch=[...document.querySelectorAll('#gchips button')].map(c=>{const r=c.getBoundingClientRect();return{t:c.innerText,h:c.offsetHeight,sw:c.scrollWidth,cw:c.clientWidth,l:r.left,r:r.right,lh:parseFloat(getComputedStyle(c).lineHeight)||16}});
      const tl=[...document.querySelectorAll('#igrid .tile')].map(t=>{const r=t.getBoundingClientRect(),cs=getComputedStyle(t);return{w:r.width,an:cs.animationName,sh:cs.boxShadow,ov:[...t.querySelectorAll('.tn,.st')].some(e=>e.scrollWidth>e.clientWidth+1)}});
      const rOf=u=>S.items.find(x=>x.u===u).r;return{res:Object.fromEntries(Object.entries(res).map(([k,v])=>[k,v.map(x=>({r:rOf(x.u),c:x.c}))])),ch,tl,vw,qlo:document.getElementById('app').classList.contains('qlo')}},q);
    const tag=w+'×'+h+(q?' Sparsam':' Hoch');
    ok(m.ch.length===6&&m.ch[5].t==='Äther 15–20','['+tag+'] sechs Filter-Chips mit „Äther 15–20“');
    ok(m.ch.every(c=>c.h>=44&&c.sw<=c.cw+1&&c.l>=0&&c.r<=m.vw),'['+tag+'] Chips ≥ 44 px, Text in einer Zeile, nichts ragt über den Rand ('+m.ch.map(c=>c.h+'/'+Math.round(c.r)).join(' ')+')');
    ok(m.res.ae.length===6&&m.res.ae.every(x=>x.r>=15&&/\biae\b/.test(x.c)),'['+tag+'] Äther-Filter: nur Stufe 15–20, alle mit Rahmen iae');
    ok(m.res.pr.length===2&&m.res.pr.every(x=>x.r>=10&&x.r<=14&&!/\biae\b/.test(x.c)),'['+tag+'] Prestige-Filter: nur 10–14');
    ok(m.res.alle.length===9&&m.res.alle.filter(x=>/\biae\b/.test(x.c)).length===6,'['+tag+'] „Alle“ zeigt alle Teile, Äther-Rahmen nur auf 15–20');
    ok(m.tl.every(t=>!t.ov&&t.an==='none'),'['+tag+'] Kacheln: kein Text läuft über, keine Animation');
    ok(q?m.qlo&&m.tl.every(t=>!/197, 140, 255/.test(t.sh)):!m.qlo&&m.tl.every(t=>/197, 140, 255\) 0px 0px 10px/.test(t.sh)),'['+tag+'] Sparsam ohne violetten Schein, Hoch mit');
    await p.context().close()}
  {const p=await page(360,640);await fill(p);
    const r=await p.evaluate(()=>{const S=__ae.save;show('vGear');closeModal();const a=itemURL({t:'atk',r:14}),bb=itemURL({t:'atk',r:15}),c=itemURL({t:'atk',r:20}),d=itemURL({t:'atk',r:20});
      S.items=[];gfilt='ae';renderGear();const e=document.querySelector('#igrid').innerText;return{diff:a!==bb&&bb!==c,same:c===d,empty:e}});
    ok(r.diff&&r.same,'Symbole: 14, 15 und 20 verschieden, gleiche Stufe kommt aus dem Zwischenspeicher');
    ok(/Keine Äther-Teile/.test(r.empty)||/Noch keine Ausrüstung/.test(r.empty),'leerer Äther-Filter nennt den Grund ('+r.empty.slice(0,70)+')');
    const up=await p.evaluate(()=>{const S=__ae.save;S.items=[GEAR.make('heal',14,600,++S.iu)];S.twr.best=5999;S.twr.tsp=5000;const d0=S.dust;show('vGear');closeModal();gfilt='alle';renderGear();
      document.querySelector('#igrid [data-u]').click();const m1=document.getElementById('modal').innerText,b1=document.querySelector('#modal [data-a="up"]');const dis=b1&&b1.disabled;closeModal();
      S.twr.best=6000;renderGear();document.querySelector('#igrid [data-u]').click();const b2=document.querySelector('#modal [data-a="up"]'),m2=document.getElementById('modal').innerText;b2.click();
      const it=S.items[0];return{m1,dis,m2,r:it.r,n:it.n,tsp:S.twr.tsp,dust:S.dust,d0}});
    ok(up.dis&&/15★ erst ab Äther-Tor/.test(up.m1)&&!/\b6000\b/.test(up.m1),'Turm-Rekord 5999: Aufwerten über 14 gesperrt, Grund im Fenster mit Äther-Namen statt Etagennummer ('+up.m1.replace(/\s+/g,' ').slice(-120)+')');
    ok(up.r===15&&/Urgewaltig/.test(up.n)&&up.tsp===4900&&up.dust===up.d0&&!/Aetherstaub/.test(up.m2),'Turm-Rekord 6000: Aufwerten 14 → 15 kostet 100 Turm-Splitter, keinen Staub');
    const top=await p.evaluate(()=>{const S=__ae.save;S.items=[GEAR.make('atk',20,600,++S.iu)];renderGear();document.querySelector('#igrid [data-u]').click();const t=document.getElementById('modal').innerText,x=!!document.querySelector('#modal [data-a="up"]');closeModal();return{t,x}});
    ok(!top.x&&/Höchste Stufe erreicht/.test(top.t),'Stufe 20: kein Aufwerten mehr');
    const lk=await p.evaluate(()=>{const S=__ae.save,o=f=>{renderGear();document.querySelector('#igrid [data-u]').click();const t=document.getElementById('modal').innerText,b=document.querySelector('#modal [data-a="up"]');closeModal();return{t,b:b?(b.disabled?'aus':'an'):'kein'}};
      S.twr.best=6000;S.items=[GEAR.make('atk',15,600,++S.iu)];const a=o();S.items=[GEAR.make('ap_turm',14,600,++S.iu)];const c=o();return{a,c}});
    ok(lk.a.b==='aus'&&/16★ erst ab Äther Ebene 6/.test(lk.a.t),'Rekord 6000: 15 → 16 gesperrt bis Äther Ebene 6 (gesparte Splitter springen nicht vor die Fundstufe)');
    ok(lk.c.b==='kein'&&/Wert am Deckel/.test(lk.c.t),'Apex-Teil Stufe 14: kein Aufwerten-Knopf, Hinweis „Wert am Deckel“');
    const tw=await p.evaluate(()=>{const S=__ae.save;S.items=[];S.twr.best=6299;S.bag=S.bag||{};runTower(6300);const Rw={gems:0,gold:0,xp:0,items:[],ess:{},star:0,book:0,lines:[],next:null};sd.win(Rw);grant(Rw);closeModal();
      return{best:S.twr.best,rs:S.items.map(x=>x.r),ok:S.items.every(x=>typeof x.n==='string'&&!/undefined/.test(x.n))}});
    ok(tw.best===6300&&tw.rs.length>=1&&tw.rs.includes(20)&&tw.rs.every(r=>r>=14&&r<=20)&&tw.ok,'echter Sieg auf Etage 6300: Äther-Teile im Inventar ('+tw.rs.join(',')+')');
    const ap=await p.evaluate(()=>{const S=__ae.save,id=S.team[0],o=S.owned[id],h=HEROES[id];S.items=[GEAR.make('atk',20,600,++S.iu),GEAR.make('atk',14,600,++S.iu)];const a0=stats(h).atk;
      eqOf(o)[4]=S.items[0].u;const a1=stats(h).atk;eqOf(o)[4]=S.items[1].u;const a2=stats(h).atk;eqOf(o)[4]=null;return{a0,a1,a2,fit:GEAR.fits(4,S.items[0])}});
    ok(ap.fit&&ap.a1>ap.a2&&ap.a2>ap.a0,'Apex-Platz: Ring Stufe 20 > Stufe 14 > ohne ('+[ap.a0,ap.a2,ap.a1].join(' < ')+')');
    await p.context().close()}
  {const p=await page(360,640);const r=await p.evaluate(()=>{const S=JSON.parse(JSON.stringify(__ae.save)),hs=HEROES.filter(h=>!h.cat).slice(0,3);
      S.owned[hs[0].id]={lv:999,xp:0,aw:0,at:1,ev:19};S.owned[hs[1].id]={lv:999,xp:0,aw:0,at:2};S.owned[hs[2].id]={lv:120,xp:5,aw:0,at:3,ev:13};S.items=[{u:1,t:'def',r:'25',L:600}];
      return{SJ:JSON.stringify(S),SK:SKEY,ids:hs.map(h=>h.id)}});await p.context().close();
    const p2=await page(360,640,[([k,v])=>{try{if(!localStorage.getItem(k))localStorage.setItem(k,v)}catch(e){}},[r.SK,r.SJ]]);
    const s=await p2.evaluate(ids=>{const S=__ae.save;return{lv:ids.map(i=>S.owned[i].lv),mx:ids.map(i=>maxLv(HEROES[i])),it:S.items.find(x=>x.u===1)}},r.ids);
    ok(s.lv[0]===340&&s.mx[0]===340,'alter Spielstand: Level 999 auf 20★ wird 340');ok(s.lv[1]===s.mx[1]&&s.lv[1]<999,'Level 999 auf Grundstufe wird Max-Level '+s.mx[1]);
    ok(s.lv[2]===120,'gültiges Level bleibt unverändert');ok(s.it&&s.it.r===20,'Teil mit Stufe 25 wird auf 20 gesetzt');
    await p2.context().close()}
  ok(!errs.length,'keine Seitenfehler '+errs.join(' | '));
  await b.close();console.log(`\nÄther-Ausrüstung: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})().catch(e=>{console.log('FEHLER im Browserteil:',e.message);process.exit(1)});
