/* Tests für den Abenteuer-Ausbau Wave A (Patch 4.65, CLAUDE.md §116): Wirbel-Tore als Element-Ebenen (Bänder der 7 Familien,
   Ebenen-Beute, Tagesfokus), Tagesregeln und Schnellabschluss der Tages-Dungeons, Arena-Archetypen mit Herausforderer-Kiste und
   Wochen-Kern, Turm-Schwelle 1000 für Nachtklinge Jin.
   Ohne Port: Regeln in abenteuer.js (Tabellen, Beute, Fokus, Fenster, Rang S, Archetypen, Budget, Kisten), Heimat-Etagen (§106),
   Jin-Schwelle, Quelltext (Hooks ohne Namen, Ladereihenfolge, Stylesheet) und Leitplanken gegen 3bcc28e.
   Mit Port (Playwright): echte Kämpfe mit Tagesregel, Rang S und Schnellabschluss, Ebenen-Beute mit Seelenpunkten, Fokus,
   Arena-Archetypen im Kampf, Kisten mit Doppel-Abholung und Neuladen, Jin mit altem Spielstand, Ansichten auf 360×640, 320×568
   und 280×520 in Hoch und Sparsam.
   Aufruf: node tests/abenteuer.js <www-Ordner> [Port] */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const {loadGame,seeded}=require('./lib/helfer');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3],BASE='3bcc28e';
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8'),strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'');
const X=loadGame(dir,['data.js','abilities.js','story.js','rates.js','loot.js','diff.js','sonder.js','modes.js','roster.js','tower.js','bonds.js','abenteuer.js'],['ABT','BONDS','RST','HEROES','TOWER','TMAT_BANDS','MODES','LOOT']);
const {ABT,BONDS,RST,HEROES,TOWER,MODES,LOOT}=X;
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};

console.log('1) Wirbel-Tore: Bänder und Ebenen-Beute');
ok(ABT.check().length===0,'Selbstprüfung leer '+JSON.stringify(ABT.check()));
ok(Object.isFrozen(ABT)&&Object.isFrozen(ABT.VX)&&Object.isFrozen(ABT.VX.BAND)&&Object.isFrozen(ABT.DR)&&Object.isFrozen(ABT.AR)&&Object.isFrozen(ABT.BOX),'Tabellen eingefroren');
ok(BONDS.FAM.length===7&&BONDS.FAM.every(F=>ABT.VX.BAND[F.k])&&Object.keys(ABT.VX.BAND).length===7,'je Familie aus §113 genau ein Band (Licht, Schatten, Feuer, Wasser/Eis, Erde/Natur, Wind/Blitz, Äther/Zeit)');
{const g=new Set(Object.values(ABT.VX.BAND).map(b=>b.g));ok(['mat','ess','frag','feed'].every(k=>g.has(k)),'alle vier Beute-Arten kommen vor: Material, Essenzen, Fragmente, Seelenband-Futter')}
{let tm=0,kr=0,bg=0,mono=1,keys=1;for(const F of BONDS.FAM){let prev=null;for(let d=0;d<6;d++){const o=ABT.loot(F.k,d,[7,8]);
    for(const k in o.bag){if(/^tm/.test(k))tm++;if(!/^(tHP|tATK|tDEF|kris)$/.test(k))keys=0}if((o.bag.kris|0)>2)kr++;if(Object.values(o.bag).reduce((a,b)=>a+b,0)>2)bg++;
    for(const e in o.ess)if(F.els.indexOf(e)<0)keys=0;
    const tot=Object.values(o.ess).reduce((a,b)=>a+b,0)+o.star+(o.sp[7]|0)+Object.values(o.bag).reduce((a,b)=>a+b,0);if(prev!=null&&tot<prev)mono=0;prev=tot}}
  ok(!tm,'nie Turm-Material 15★–20★ aus den Wirbel-Toren (Heimat-Etagen §106 bleiben die Quelle)');ok(!kr&&!bg,'höchstens 2 Kristall-Wesen und 2 Beutel-Gegenstände je Kampf');
  ok(keys,'nur vorhandene Belohnungs-Arten (Tränke, Kristall-Wesen, Essenzen der Familie, Sternenstaub, Seelenpunkte)');ok(mono,'höherer Grad gibt nie weniger')}
{const a=ABT.loot('licht',2,[5,9]),b=ABT.loot('licht',2,[]);ok(a.spN===2&&a.sp[5]===4&&a.sp[9]===4&&!a.star,'Seelenband-Futter: Seelenpunkte für jeden Bund-Helden');ok(b.spN===0&&b.star===4,'ohne Bund-Helden: dieselbe Menge als Sternenstaub')}
ok(ABT.loot('nix',0,[])===null&&ABT.lootTxt('nix')==='','unbekanntes Band: keine Beute');
ok(BONDS.FAM.every(F=>ABT.lootTxt(F.k).length>4),'jedes Band hat einen Anzeigetext');
{const base=[{k:'ess',id:0,el:'glut',el2:'flut',n:'E'},{k:'gold',id:1,el:'licht',el2:'zeit',n:'G'},{k:'gem',id:2,el:'frost',el2:'hain',n:'K'}];
  const g0=ABT.gates(base,-1);ok(g0.every((g,i)=>g.el===base[i].el&&g.el2===base[i].el2&&g.k===base[i].k&&g.id===i&&!g.foc)&&g0.map(g=>g.band).join()==='feuer,licht,wasser','ohne Fokus: Tore unverändert, Band = Familie des Elements');
  ok(!('band' in base[0]),'gates verändert die Tore des Tages nicht');
  let all=1;for(let i=0;i<7;i++){const F=BONDS.FAM[i],G=ABT.gates(base,i);if(!G.every((g,k)=>F.els.indexOf(g.el)>=0&&F.els.indexOf(g.el2)>=0&&g.band===F.k&&g.foc&&g.k===base[k].k))all=0}
  ok(all,'Fokus: alle drei Tore auf Ebenen der gewählten Familie, Tor-Art und Reihenfolge bleiben');
  ok(ABT.gates(base,4).map(g=>g.el).join()==='erde,hain,seuche','Fokus Erde/Natur verteilt die Tore reihum auf Fels-, Wald- und Sumpf-Ebene');
  ok(ABT.gates(base,9).every((g,i)=>g.el===base[i].el),'ungültiger Fokus = kein Fokus');
  /* Festbonus: ohne Fokus wie vor 4.65, mit Tagesfokus heute keiner (sonst läge er mit dem Fokus auf fast jedem Tor; Prüfrunde Wave A) */
  const ELS=['glut','flut','hain','sturm','licht','schatten','frost','erde','zeit','aether','seuche'];let fs=1,f0=1;
  for(const fe of ELS){if(ABT.gates(base,-1).some((g,k)=>ABT.fest(g,fe)!==(base[k].el===fe||base[k].el2===fe)))f0=0;for(let i=0;i<7;i++)if(ABT.gates(base,i).some(g=>ABT.fest(g,fe)))fs=0}
  ok(f0,'Festbonus ohne Fokus: wie bisher nach Element oder zweitem Element des Tors');
  ok(fs,'Festbonus mit Tagesfokus: an keinem Tor (für jedes Fest-Element und jede Familie)');
  ok(ABT.fest(base[0],'glut')&&ABT.fest(base[0],'flut')&&!ABT.fest(base[0],'licht')&&!ABT.fest(null,'glut')&&!ABT.fest(base[0],''),'fest(): Element oder zweites Element des Tors')}

console.log('2) Heimat-Etagen (§106) bleiben die Quelle der Turm-Materialien');
{const W=rd('world3.js');ok(!/tm1[5-9]|tm20|matsAt|TMAT/.test(strip(W.slice(W.indexOf('const vxFocus'),W.indexOf('function runFestBoss')))),'Wirbel-Tore vergeben kein Turm-Material');
  ok(X.TMAT_BANDS&&(TOWER.matsAt(800,true)||{}).tm15>0,'Turm: Urgewalt-Kern weiter ab Etage 800 (Kern)')}

console.log('3) Tagesregeln der Tages-Dungeons');
ok(ABT.DR.length===7&&new Set(ABT.DR.map(r=>r.k)).size===7,'sieben Regeln, eine je Wochentag');
ok(['burst','tempo','ward','back','front','timing','res'].every(k=>ABT.DR.some(r=>r.k===k)),'Tempo-/Burst-Fenster, Rollen-/Resonanz-Fokus, Schutz-/Timing-Auflage vorhanden');
ok([0,1,2,3,4,5,6,7,-1].every(d=>ABT.ruleOf(d)===ABT.DR[((d%7)+7)%7]),'Rotation über den Wochentag');
{const U=o=>Object.assign({role:'bal',el:'glut',gauge:0},o),RES=BONDS.resonance([{el:'glut'},{el:'glut'},{el:'licht'}]);
  const r=k=>ABT.DR.find(x=>x.k===k);
  const b=r('burst');ok([1,2,3].every(t=>ABT.heroK(b,U(),t)===1.3)&&ABT.heroK(b,U(),4)===1,'Burst-Fenster: Runde 1–3 ×1,3, danach ×1');
  const t=r('tempo'),u=U({gauge:70});ABT.unit(u,t,{res:RES});ok(u.gauge===70&&(()=>{const v=U();ABT.unit(v,t,{res:RES});return v.gauge===50})(),'Tempo-Fenster: Startleiste 50, höhere bleibt');
  const w=r('ward');ok(ABT.foeK(w,1)===1.25&&ABT.ward(w)===.2&&ABT.heroK(w,U(),1)===1,'Schutz-Auflage: Gegner ×1,25, Helden −20 % Schaden');
  ok(ABT.heroK(r('back'),U({role:'mag'}),5)===1.25&&ABT.heroK(r('back'),U({role:'tank'}),5)===1&&ABT.heroK(r('front'),U({role:'tank'}),1)===1.25,'Rollen-Fokus nur für die genannten Rollen');
  const tm=r('timing');ok(ABT.foeK(tm,1)===1.3&&ABT.foeK(tm,3)===1&&ABT.heroK(tm,U(),2)===1&&ABT.heroK(tm,U(),3)===1.25,'Timing-Auflage: Runde 1–2 Gegner ×1,3, ab Runde 3 Helden ×1,25');
  const rs=r('res'),a=U({el:'glut'}),c=U({el:'licht'});ABT.unit(a,rs,{res:RES});ABT.unit(c,rs,{res:RES});ok(a.drs===1&&c.drs===0&&ABT.heroK(rs,a,1)===1.2&&ABT.heroK(rs,c,1)===1,'Resonanz-Tag: nur Familien mit Resonanz (2+) bekommen +20 %');
  ok(ABT.heroK(null,U(),1)===1&&ABT.foeK(null,1)===1&&ABT.ward(null)===0,'ohne Regel: alles ×1');
  ok(ABT.DR.every(x=>!x.ward||x.ward<=.3),'Schutz der Regeln klein; der 75-%-Deckel aus §113 gilt darunter')}

console.log('4) Rang S und Schnellabschluss');
ok(ABT.isS('ess',0,0)&&!ABT.isS('ess',1,0)&&ABT.isS('glim',0,7)&&!ABT.isS('glim',0,6)&&!ABT.isS('gold',2,0),'Rang S: kein Held gefallen (Höhle: alle 7 Glimmerlinge)');
ok(ABT.canSweep(2,0,3)&&ABT.canSweep(2,1,1)&&!ABT.canSweep(2,2,3)&&!ABT.canSweep(0,0,5)&&!ABT.canSweep(3,0,0)&&!ABT.canSweep(3,-1,2),'Schnellabschluss nur nach S, bis zu diesem Grad, mit Versuchen');
ok(Object.values(ABT.S.keys).join()==='S_ess,S_glim,S_gold','Merker im Tageszähler (verfällt täglich)');

console.log('5) Arena-Archetypen');
ok(ABT.AR.map(a=>a.k).join()==='rausch,flanke,hybrid,antiheal','vier Archetypen: Rausch, Flanke, Hybrid 3+2, Anti-Heal');
{const old=['Kael der Kühne','Die Sturmkrähen','Orden der Glut','Mondwächter','Die Splitterjäger','Haus Valoria','Klingen des Ostens','Aetherbund'];
  ok(old.every(x=>ABT.arOf(x)),'alle bisherigen Gegnernamen gehören zu einem Archetyp (alte Spielstände)');ok(ABT.arOf('Niemand')===null,'unbekannter Name: kein Archetyp')}
{const pool=RST.pool(),rnd=seeded(4711);let roleOK=1,hyb=1,jin=0,five=1,uniq=1,hypEff=1;
  for(let i=0;i<4000;i++){const a=ABT.AR[i%4],t=ABT.team(pool,a,rnd);if(t.length!==5)five=0;if(t.some(h=>h.cat||h.id===46))jin++;if(new Set(t.map(h=>h.id)).size<5)uniq=0;
    if(a.roles&&t.filter(h=>a.roles.indexOf(h.role)>=0).length<4)roleOK=0;
    if(a.fam){const P=BONDS.plan(t.map(h=>({id:h.id,el:h.el,role:h.role,heal:false,r:3,p:-1}))),ts=P.res.filter(r=>r.t>=0).map(r=>r.cnt).sort().join();if(ts!=='2,3')hyb=0;
      if(!t.every(h=>{const u=P.unit[h.id];return u&&((u.hp|0)>0||(u.atk|0)>0||(u.def|0)>0)}))hypEff=0}}
  ok(five&&uniq,'immer 5 verschiedene Helden');ok(hypEff,'Hybrid: die Resonanz beider Familien verschiebt Leben, Angriff oder Verteidigung (sonst wirkt sie im Arena-Gegner nicht)');ok(!jin,'nie Turm-Helden (Jin) in Arena-Teams');ok(roleOK,'Rollen-Archetypen: mindestens 4 Helden aus ihren Rollen');ok(hyb,'Hybrid: genau 3 + 2 aus zwei Familien, beide Resonanzen aktiv')}
{const L=[{h:{},hp:6000,atk:400,def:120},{h:{},hp:5000,atk:500,def:90}],B=x=>x.reduce((s,y)=>s+y.atk+y.def+y.hp/6,0);let same=1;
  for(const a of ABT.AR){const o=ABT.shape(L,a,a.fam?[{hp:12,atk:0,def:0},{hp:0,atk:18,def:8}]:null);if(Math.abs(B(o)-B(L))>3)same=0}
  ok(same,'Archetyp verteilt nur um: Budget Σ(ANG+VER+LP/6) wie bisher (gleiche Balance)');
  const r=ABT.shape(L,ABT.arByK('rausch'),null);ok(r[0].atk>L[0].atk&&r[0].hp<L[0].hp,'Rausch: mehr Angriff, weniger Leben')}
{const sd={waves:[[{hero:1},{hero:2}]]};ABT.arenaStage(sd,{n:'Die Sturmkrähen'});ok(sd.waves[0].every(d=>d.g0===60)&&sd.rule.k==='ar'&&!sd.prs,'Rausch: Gegner starten mit 60 Leiste');
  const s2={waves:[[{}]]};ABT.arenaStage(s2,{n:'Mondwächter'});ok(s2.prs&&s2.prs.flank===.4&&s2.prs.hp===1&&s2.prs.atk===1&&s2.prs.pen===0&&s2.prs.wnd===0&&s2.prs.gk===1&&s2.prs.shk===1&&s2.prs.cap===TOWER.CFG.press.cap&&!s2.rule,'Flanke: neutraler Druck nur mit Flanke (kein Mehr-Schaden, 70-%-Deckel)');
  const s3={waves:[[{}]]};ABT.arenaStage(s3,{n:'Orden der Glut'});ok(s3.rule.k==='noheal','Anti-Heal: Dürre im Kampf');
  const s4={waves:[[{}]]};ok(ABT.arenaStage(s4,{n:'?'})===null&&!s4.rule&&!s4.prs,'ohne Archetyp: nichts geändert')}

console.log('6) Kisten');
ok(ABT.BOX.day.need===3&&ABT.BOX.day.need<=5&&ABT.BOX.week.need===10,'Kiste ab 3 gewerteten Siegen (Tagesgrenze 5), Wochen-Kern ab 10 Siegen');
{const s=ABT.boxState;ok(!s('day',2,0).ready&&s('day',3,0).ready&&!s('day',5,1).ready&&s('day',5,1).got&&s('day',9,0).won===3,'Kiste: bereit ab 3, einmal je Tag');
  ok(ABT.weekGive(true).akern===1&&!ABT.weekGive(false).akern&&ABT.weekGive(false).bag.kris===3,'Wochen-Kern: Aufstiegskern nur mit einem 14★-Helden, sonst Ersatz')}
{const all=[ABT.BOX.day.give,ABT.BOX.week.give,ABT.BOX.week.alt];ok(all.every(g=>Object.keys(g).every(k=>/^(gems|gold|star|akern|bag)$/.test(k))&&(!g.bag||Object.keys(g.bag).every(k=>/^(kris|tHP|tATK|tDEF)$/.test(k)))),'Kisten nur aus vorhandenen Belohnungs-Arten')}

console.log('7) Nachtklinge Jin: Turm-Rekord 1000');
{const J=HEROES[46];ok(J&&J.cat==='turm','Jin bleibt Turm-Held (cat turm)');ok(RST.towerGift(999,{})===null&&RST.towerGift(100,{})===null&&RST.towerGift(1000,{}).h===J&&RST.towerGift(1000,{}).tier===5,'Geschenk erst ab Rekord 1000 (5★)');
  ok(RST.towerGift(5000,{46:1})===null,'wer Jin schon hat (Lexikon), bekommt ihn nicht noch einmal');ok(RST.pool().indexOf(J)<0,'nicht im Tor-/Standard-Pool')}
const gitAdd=f=>{try{return cp.execSync('git diff -U0 '+BASE+' -- '+f,{cwd:dir,stdio:['ignore','pipe','ignore']}).toString().split('\n').filter(l=>/^\+[^+]/.test(l)).join('\n')}catch(e){return null}};
{const A=gitAdd('.');ok(A===null||!/delete save\.owned|owned\[46\]\s*=|delete[^;]*dex|towerGift[^;]*delete/.test(A),'nichts Neues entzieht einen schon vergebenen Jin (owned und dex bleiben)')}

console.log('8) Quelltext');
{const A=strip(rd('abenteuer.js'));ok(!/Math\.random|Date|document|window|localStorage|\bsave\b|new Map|new Set/.test(A),'abenteuer.js: kein Zufall, keine Uhr, kein DOM, kein Spielstand, kein Zwischenspeicher')}
{const G=strip(rd('game.js'));ok(/if\(sd\.dr\)ABT\.unit\(u,sd\.dr,BP\);/.test(G)&&/if\(sd&&sd\.dr\)\{if\(att\.isHero\)d\*=ABT\.heroK\(sd\.dr,att,turn\);else if\(def\.isHero\)\{d\*=ABT\.foeK\(sd\.dr,turn\);rf\*=1-ABT\.ward\(sd\.dr\)\}\}/.test(G),'game.js: Tagesregel nur über ABT.unit/heroK/foeK/ward');
  const i=G.indexOf('rf*=1-ABT.ward(sd.dr)'),j=G.indexOf('d*=def.isHero?Math.max(BONDS.CFG.drFloor,rf):rf');ok(i>0&&j>i,'Schutz der Tagesregel vor dem 25-%-Boden (§113)');
  ok(/gauge:d\.g0\|0/.test(G),'Helden-Gegner: Startleiste aus der Welle (sonst 0 wie bisher)');
  ok(/x\.hp=0;x\.dead=true;x\.ko=1;/.test(G)&&/h\.hp=0;h\.dead=true;h\.ko=1;/.test(G),'K.O.-Marke an beiden Todesstellen (Rang S zählt auch wiederbelebte Helden)');
  ok(/ABIL\.passivesOf\(hh\)\)if\(ABIL\.ok\(ps,artCtx\(hh,null\)\)&&!\(ps\.op==='heal'&&sd\.rule&&sd\.rule\.k==='noheal'\)\)/.test(G),'Dürre: Heil-Passive setzen aus');
  ok(/else if\(f\.hero&&\(f\.gauge\+=30\+Math\.random\(\)\*20\)>=100&&it\.k!=='flank'\)/.test(G),'Helden-Gegner: angekündigter Flankenstoß wird nicht durch die Kunst ersetzt');
  ok(/const winGold=sd=>/.test(G)&&/function winBuff\(Rw\)/.test(G)&&/const upsHTML=ups=>/.test(G)&&/gold:sd\.goldGain\+winGold\(sd\)/.test(G)&&/TSO\.boost\(Rw,save\.twr\.buf,Date\.now\(\)\);winBuff\(Rw\);/.test(G),'Sieg-Bausteine einmal in game.js (Grund-Gold, Buff-Zeilen, Aufstiege)');
  const GA=gitAdd('game.js');ok(GA===null||!/Rausch|Flanke|Anti-Heal|Burst|Tempo-Fenster|Auflage|role==='|\.role==/.test(GA),'neue Zeilen in game.js nennen keine Regeln, Archetypen oder Rollen')}
{const M=strip(rd('meta.js'));ok(/function dunSweep\(sd,k,d,again\)\{if\(!dunSOK\(k,d\)\)return;/.test(M),'Schnellabschluss prüft S, Grad und Versuche');
  ok(/heroes\.filter\(h=>h\.dead\|\|h\.ko\)\.length/.test(M),'Rang S: gefallene und wiederbelebte Helden zählen');
  ok(/gold:winGold\(sd\)/.test(M)&&/winBuff\(Rw\)/.test(M)&&!/const upsHTML/.test(M)&&!/Math\.round\(15\+sd\.L\*2\.5\)/.test(M),'Schnellabschluss nutzt dieselben Sieg-Bausteine (keine zweite Formel)');
  ok(/\{const xe=pickA\(ELS\);R\.ess\[xe\]=\(R\.ess\[xe\]\|\|0\)\+MODES\.ESS_X\.n\}/.test(M)&&!/R\.ess\[pickA\(ELS\)\]=/.test(M),'Zusatz-Essenz: ein Element, einmal gezogen');
  ok(/im Arena-Wochen-Kern/.test(M)&&/Weltboss \(ab Schwer\), selten im Äther-Grad/.test(M),'Aufstiegs-Hinweis nennt Arena-Wochen-Kern, Weltboss ab Schwer und den Äther-Grad');
  ok(/m=D\.m\*\(ABT\.fest\(g,fe\)\?1\.25:1\)/.test(strip(rd('world3.js')))&&/const vxGates=\(\)=>ABT\.gates\(vxToday\(\),vxFocus\(\)\)/.test(rd('world3.js')),'runVortex: Festbonus über ABT.fest am Tor mit Fokus-Kennzeichen');
  {const V=rd('vortexview.js');ok(/bonus:typeof ABT!=='undefined'\?ABT\.fest\(x,fe\)/.test(V)&&/FF\?'Tagesfokus: heute kein Festbonus'/.test(V)&&/Mit Fokus entfällt heute der Festbonus/.test(V),'Wirbel-Ansicht: Abzeichen über ABT.fest, Kopfzeile und Fokus-Fenster nennen den Wegfall');
    ok(/Wirbel-Tore mit \$\{E\.n\}: Belohnungen ×1,25 \(nicht mit Tagesfokus\)/.test(rd('menuview.js')),'Wochenfest-Fenster nennt die Ausnahme Tagesfokus')}
  ok(/if\(k==='day'\)useDay\(B\.keys\.day\);else misState\(\)\.wc\[B\.keys\.week\]=1;\s*const Rw=/.test(M)&&M.indexOf('grant(Rw);store();updGems();SFX.coin();if(view===\'vArena\'')>M.indexOf("misState().wc[B.keys.week]=1"),'Kisten: Zähler zuerst, dann Gutschrift und sofort speichern');
  ok(/ABT\.arenaStage\(sd,o\);/.test(M)&&/const pool=HEROES\.filter\(h=>!h\.ex&&!h\.cat\),team=ABT\.team\(pool,A,R\)/.test(M),'Arena: Archetyp beim Start, Pool ohne Turm-Helden')}
{const H=rd('index.html'),o=s=>H.indexOf(s);ok(o('src="bonds.js"')>0&&o('src="bonds.js"')<o('src="abenteuer.js"')&&o('src="abenteuer.js"')<o('src="game.js"'),'abenteuer.js nach bonds.js, vor game.js');
  ok(o('href="home5.css"')<o('href="abenteuer.css"')&&o('href="abenteuer.css"')<o('href="uie.css"')&&H.lastIndexOf('rel="stylesheet"')===H.indexOf('href="uie.css"')-17,'abenteuer.css vor uie.css (uie.css bleibt letztes Stylesheet)')}
{const C=strip(rd('abenteuer.css')),sel=C.replace(/@media[^{]*\{/g,'').match(/(^|\})\s*([^{}@]+)\{/g).map(x=>x.replace(/^\}?\s*/,'').replace(/\{$/,'').trim());
  ok(sel.every(s=>s.split(',').every(p=>/^(#app\.qlo )?#(vVortex|vDungeon|vArena|sheet)\b/.test(p.trim()))),'abenteuer.css: nur Selektoren der drei Ansichten und der Fenster');
  ok(!/@keyframes|animation|transition|url\(|filter:/.test(C),'abenteuer.css: keine Animation, kein Übergang, keine Bilder')}

console.log('9) Leitplanken gegen '+BASE);
{const git=a=>{try{return cp.execSync('git '+a,{cwd:dir,stdio:['ignore','pipe','ignore']}).toString()}catch(e){return null}};
  const d=git('diff --name-only '+BASE+' -- . ../tests ../android ../tools');
  if(d!==null){const ch=d.trim().split('\n').filter(Boolean);
    ok(!require('./lib/helfer').ohneFreigabe(ch).some(f=>/^android\/|www\/guard\.js$|sim-unabhaengig|www\/img\/|www\/audio\//.test(f)),'android/, guard.js, sim-unabhaengig, Bilder und Klänge unverändert '+JSON.stringify(ch.filter(f=>/android|guard|sim-|img\/|audio\//.test(f))));
    const css=(git('diff --name-only --diff-filter=MD '+BASE+' -- "*.css"')||'').split('\n').filter(Boolean);ok(!css.length,'bestehende Stylesheets unverändert '+JSON.stringify(css));
    const add=(git('diff -U0 '+BASE+' -- .')||'').split('\n').filter(l=>/^\+[^+]/.test(l)).join('\n');
    ok(!/new (Map|Set|WeakMap)\b/.test(add),'kein neuer Zwischenspeicher');
    ok(!/save(\.\w+)+\s*(=[^=]|\+=|-=|\+\+)/.test(add),'keine Zuweisung an ein Feld des Spielstands (nur Tages-/Wochenzähler)');
    ok(!/HSDX|heldsprites|hero_\d/.test(add),'keine neuen Sprites')}
  else ok(true,'kein git: Leitplanken übersprungen');
  try{const g=fs.readFileSync(path.join(dir,'..','android','app','build.gradle'),'utf8');ok(/versionCode\s+95\b/.test(g)&&/versionName\s+"3\.8\.1"/.test(g),'versionCode 95 / versionName 3.8.1')}catch(e){ok(true,'build.gradle nicht lesbar (Kopie)')}}

(async()=>{
if(PORT)try{console.log('10) Im Browser');
  const {chromium}=require('playwright');const b=await chromium.launch();
  const open=async(w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1});const pg=await c.newPage();pg.errs=[];pg.on('pageerror',e=>pg.errs.push(String(e)));
    await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(900);await pg.evaluate(()=>{try{endStory()}catch(e){}});await pg.waitForTimeout(1200);await pg.evaluate(()=>closeModal());return pg};
  const pg=await open(360,640);
  /* Team: 0/1 (Seelenbund-Paar) auf 8★, dazu Magier, Schütze, Tank */
  await pg.evaluate(()=>{save.cleared=300;const L=[[0,8],[1,8],[12,8],[8,6],[4,6]];for(const [id,r] of L){if(!save.owned[id])gainHero(HEROES[id],1);save.owned[id].ev=r-HEROES[id].r;save.owned[id].lv=40}save.team=L.map(x=>x[0]);save.dun={d:today()};store()});
  {const R=await pg.evaluate(()=>({keys:Object.keys(save).filter(k=>/abt|wave|vx|arK|sweep/i.test(k))}));ok(R.keys.length===0,'kein neues Feld im Spielstand '+R.keys)}
  /* --- Tages-Dungeon: Regel, S, Schnellabschluss --- */
  {const R=await pg.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const out={};
     runEss(1);await W(500);out.dr=sd.dr===ABT.ruleOf(new Date().getDay())&&sd.rule.k==='dun'&&sd.rule.n.indexOf(sd.dr.n)===0;out.kind=sd.kind;
     const e0=save.ess[sd.el];heroes.forEach(h=>{h.dead=false});await victory();out.S=dayCount('S_ess');out.line=/Rang S/.test(document.getElementById('sheet').innerText);out.ess=save.ess[sd.el]-e0;closeModal();
     /* zweiter Sieg mit gefallenem Helden: kein S, Merker bleibt */
     save.dun.S_glim=0;runGlim(1);await W(500);sd.glimK=7;heroes[0].dead=true;await victory();out.S2=dayCount('S_glim');closeModal();
     runGlim(1);await W(500);sd.glimK=6;heroes.forEach(h=>{h.dead=false});await victory();out.S3=dayCount('S_glim');closeModal();
     runGlim(1);await W(500);sd.glimK=7;await victory();out.S4=dayCount('S_glim');closeModal();
     /* gefallen und wiederbelebt: kein S (K.O.-Marke an der Kampf-Einheit) */
     save.dun.S_gold=0;save.dun.gold=0;runGold(1);await W(500);heroes.forEach(h=>{h.dead=false});const h0=heroes[0];h0.eva=0;h0.st={};h0.guts=false;
     dmgHero(h0,{d:h0.hp+1e9,crit:false},foes[0]);out.ko=h0.dead&&h0.ko===1;h0.dead=false;h0.hp=h0.mhp;await victory();out.S5=dayCount('S_gold');closeModal();
     return out});
   ok(R.dr&&R.kind==='ess','Tages-Dungeon: Regel des Wochentags hängt am Kampf (Name beim Kampfbeginn)');
   ok(R.S===2&&R.line&&R.ess>0,'Sieg ohne K.O. auf Mittel: Rang S, Merker = Mittel ('+R.S+')');
   ok(R.S2===0&&R.S3===0&&R.S4===2,'Höhle: K.O. oder fehlender Glimmerling = kein S, alle 7 ohne K.O. = S');
   ok(R.ko&&R.S5===0,'gefallen und wiederbelebt: kein Rang S ('+R.S5+')')}
  {const R=await pg.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const out={};closeModal();goView('vDungeon');await W(300);
     const btn=()=>[...document.querySelectorAll('#vDungeon [data-dgs]')].map(x=>x.dataset.dgs+x.dataset.dd);
     save.dun.glim=0;DFV.set('dun',1);DGV.render();out.b1=btn();DFV.set('dun',2);DGV.render();out.b2=btn();DFV.set('dun',0);DGV.render();out.b0=btn();
     const c0=dayCount('ess'),h0=save.owned[0].xp+save.owned[0].lv*1e6,e0=save.ess[ABT&&WDAY[new Date().getDay()]==='alle'?(save.dunEl||'glut'):WDAY[new Date().getDay()]],ph=phase;
     const bf=save.twr.buf||{},bk=bf.gold;bf.gold={p:50,u:Date.now()+600000};
     runEss(1,1);await W(200);out.sw={c:dayCount('ess')-c0,modal:/Schnellabschluss/.test(document.getElementById('sheet').innerText),buff:/EP-Buff: \+/.test(document.getElementById('sheet').innerText),view,xp:save.owned[0].xp+save.owned[0].lv*1e6>h0||save.owned[0].lv>=maxLv(HEROES[0])};closeModal();if(bk)bf.gold=bk;else delete bf.gold;
     const c1=dayCount('ess');runEss(2,1);await W(150);out.hi=dayCount('ess')===c1&&document.getElementById('modal').hidden;
     save.dun.ess=5;const c2=dayCount('ess');runEss(0,1);await W(150);out.none=dayCount('ess')===c2&&document.getElementById('modal').hidden;save.dun.ess=1;
     save.dun.glim=0;const g0=dayCount('glim'),k0=save.bag.kris|0;runGlim(1,1);await W(200);out.glim={c:dayCount('glim')-g0,kris:(save.bag.kris|0)-k0};closeModal();
     const s0=dayCount('gold');runGold(1,1);await W(150);out.gold=dayCount('gold')===s0;closeModal();
     return out});
   ok(R.b1.join()==='ess1,glim1'&&R.b0.join()==='ess0,glim0'&&R.b2.length===0,'⚡ Schnell nur bis zum Grad mit S (Mittel, Leicht), nicht für Schwer und nicht ohne S (Schatzkammer) '+JSON.stringify(R));
   ok(R.sw.c===1&&R.sw.modal&&R.sw.view==='vDungeon'&&R.sw.xp,'Schnellabschluss: ein Versuch, Belohnung und EP ohne Kampf');
   ok(R.sw.buff,'Schnellabschluss zeigt aktive Sonder-Buffs wie ein Sieg (EP-Buff-Zeile)');
   ok(R.hi&&R.none&&R.gold,'kein Schnellabschluss über dem S-Grad, ohne Versuche oder ohne S');
   ok(R.glim.c===1&&R.glim.kris===Math.ceil(7*MODES.GLIM_DIFF[1].kr/2),'Höhle schnell: wie ein Sieg über alle 7 Glimmerlinge (Kristalle '+R.glim.kris+')')}
  /* strike: Fenster, Fokus und Schutz unter dem 25-%-Boden */
  {const R=await pg.evaluate(async()=>{const r0=Math.random;Math.random=()=>.5;const out={};const prev=sd.dr,t0=turn;
     const H=o=>Object.assign({isHero:true,def:0,el:'glut',er:1,st:{},role:'bal',m:{atk:1,def:1,gm:1,dmg:1,taken:1,crit:0,aspd:0}},o),F={atk:1000,el:'glut',crit:0,def:0,st:{}};
     sd.dr=null;turn=1;const base=strike(F,H({}),1).d,hb=strike(H({atk:1000,crit:0}),F,1).d;
     sd.dr=ABT.DR.find(r=>r.k==='burst');out.b1=strike(H({atk:1000,crit:0}),F,1).d/hb;turn=4;out.b4=strike(H({atk:1000,crit:0}),F,1).d/hb;
     sd.dr=ABT.DR.find(r=>r.k==='ward');turn=1;out.w=strike(F,H({}),1).d/base;const s0=shield,p0=shieldPw;shield=1;shieldPw=99;out.floor=strike(F,H({guard:true,er:20,st:{wall:2},bdr:.2}),1).d/base;shield=s0;shieldPw=p0;
     sd.dr=prev;turn=t0;Math.random=r0;return out});
   ok(Math.abs(R.b1-1.3)<.01&&Math.abs(R.b4-1)<.01,'strike: Burst-Fenster ×1,3 in Runde 1, ×1 in Runde 4');
   ok(Math.abs(R.w-1.25*.8)<.01,'strike: Schutz-Auflage Gegner ×1,25 und −20 % Schaden');
   ok(Math.abs(R.floor-1.25*.25)<.01,'strike: mit Abwehr, Mauer, Schild, Band und Auflage nie unter 25 % (§113) '+R.floor.toFixed(3))}
  /* Arena-Flanke mit Helden-Gegnern: der neutrale Druck ändert einen normalen Treffer nicht, ein Flankenstoß ist genau ×1,25 (kein Vervielfachen über die Druck-Referenz) */
  {const R=await pg.evaluate(()=>{const r0=Math.random;Math.random=()=>.5;const s0=sd,out={};
     const H=d=>({isHero:true,def:d,el:'glut',er:1,st:{},mhp:1e9,m:{atk:1,def:1,gm:1,dmg:1,taken:1,crit:0,aspd:0}}),A={hero:{},atk:5000,el:'glut',crit:0,st:{}};
     for(const d of[0,300,3000]){sd={};const b0=strike(A,H(d),1).d;sd={prs:ABT.prs(.4,'Flanke')};PKX=1;const b1=strike(A,H(d),1).d;PKX=1.25;const b2=strike(A,H(d),1.25).d;PKX=1;out[d]=[b0,b1,b2]}
     sd=s0;Math.random=r0;return out});
   ok(Object.values(R).every(([b0,b1,b2])=>b1===b0&&Math.abs(b2-b0*1.25)<=1),'Arena-Flanke: normaler Treffer unverändert, Flankenstoß ×1,25 (VER 0/300/3000) '+JSON.stringify(R))}
  /* --- Wirbel-Tore: Fokus und Ebenen-Beute --- */
  {const R=await pg.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const out={};closeModal();
     out.f0=vxFocus();out.set=vxSetFocus(0);out.again=vxSetFocus(3);out.f1=vxFocus();out.gates=vxGates().map(g=>g.el+':'+g.band);
     goView('vVortex');await W(300);out.btn=document.querySelector('#vVortex .vxfoc').textContent;
     out.fb={info:VXV.info(vxGates(),festEl(),[0,0,0]).gates.every(g=>!g.bonus),bon:document.querySelectorAll('#vVortex .vxgate.bon').length,head:/kein Festbonus/.test(document.querySelector('#vVortex .vxfest small').textContent)};
     const sp0=save.owned[0].sp|0,hp0=save.bag.tHP|0,c0=dayCount('vx0');runVortex(0,2);await W(500);out.el=sd.el;heroes.forEach(h=>{h.dead=false});await victory();
     out.lines=document.getElementById('sheet').innerText;out.sp=(save.owned[0].sp|0)-sp0;out.tHP=(save.bag.tHP|0)-hp0;out.c=dayCount('vx0')-c0;closeModal();
     out.feed=vxFeed();return out});
   ok(R.f0===-1&&R.set===true&&R.again===false&&R.f1===0,'Tagesfokus: einmal am Tag wählbar, danach fest');
   ok(R.gates.every(g=>g==='licht:licht')&&/Licht/.test(R.btn),'Fokus Licht: alle drei Tore auf der Licht-Ebene, Knopf zeigt die Familie');
   ok(R.fb.info&&R.fb.bon===0&&R.fb.head,'Fokus: kein Festbonus, kein Fest-Abzeichen, Kopfzeile sagt es '+JSON.stringify(R.fb));
   ok(R.el==='licht'&&R.c===1&&R.tHP>=1&&/Licht-Ebene · Band Licht/.test(R.lines)&&/Seelenpunkte für 3 Bund-Helden/.test(R.lines),'Sieg: Ebenen-Beute (Trank des Lebens, Seelenpunkte für die Bund-Helden ab 7★: Seelenbund-Paar und Magier im Sternenbogen) '+JSON.stringify({el:R.el,c:R.c,t:R.tHP,l:R.lines.slice(0,400)}));
   ok(R.feed.join()==='0,1,12'&&R.sp===4+4,'Seelenpunkte aus Band (4) und Kampfbeute (Boss, 8★: 4) zusammen gutgeschrieben; der 6★-Schütze im Band bekommt keine (+'+R.sp+', Bund '+R.feed+')')}
  /* --- Arena: Archetypen im Kampf --- */
  {const R=await pg.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const out={};closeModal();const ks={};
     for(let i=0;i<60;i++){const o=oppTeam(),a=ABT.arOf(o.n);ks[a?a.k:'?']=(ks[a?a.k:'?']||0)+1;if(o.list.length!==5||o.list.some(x=>HEROES[x.id].cat))ks.bad=1}out.ks=ks;
     const run=async n=>{save.arena.opp=oppTeam();save.arena.opp.n=n;runArena();await W(450);const r={rule:sd.rule&&sd.rule.k,prs:sd.prs&&sd.prs.flank,g:foes.map(f=>f.gauge)};
       const hs=heroes.filter(h=>!h.dead);planIntents();r.flank=foes.filter(f=>f.intent&&f.intent.k==='flank').length;bseq++;phase='idle';return r};
     out.rausch=await run('Die Sturmkrähen');out.flanke=await run('Mondwächter');out.anti=await run('Orden der Glut');out.hyb=await run('Aetherbund');
     let fl=0;for(let i=0;i<20;i++){planIntents();fl+=foes.filter(f=>f.intent&&f.intent.k==='flank').length}out.hybFlank=fl;
     save.arena.opp=null;show('vArena');await W(200);return out});
   ok(!R.ks.bad&&['rausch','flanke','hybrid','antiheal'].every(k=>R.ks[k]>0),'oppTeam: alle vier Archetypen, 5 Helden, keine Turm-Helden '+JSON.stringify(R.ks));
   ok(R.rausch.g.every(x=>x===60)&&R.rausch.rule==='ar','Rausch im Kampf: Gegner starten mit 60 Leiste');
   ok(R.flanke.prs===.4&&R.flanke.g.every(x=>x===0),'Flanke im Kampf: Flanken-Druck 0,4');
   ok(R.anti.rule==='noheal','Anti-Heal im Kampf: Dürre');ok(R.hyb.rule==='ar'&&!R.hyb.prs&&R.hybFlank===0,'Hybrid: keine Flanke, keine Dürre')}
  /* --- Kisten: Abholen, kein zweites Mal, Neuladen --- */
  {const R=await pg.evaluate(()=>{const out={};closeModal();save.dun.arena=2;save.dun.arK=0;out.r0=arenaBox().day.ready;save.dun.arena=3;out.r1=arenaBox().day.ready;
     const g0=save.gems,k0=save.bag.kris|0;out.c1=arenaClaim('day');out.c2=arenaClaim('day');out.c3=arenaClaim('day');closeModal();out.gems=save.gems-g0;out.kris=(save.bag.kris|0)-k0;
     const m=misState();m.wc.arena=9;out.w0=arenaBox().week.ready;m.wc.arena=10;const a0=save.akern|0;for(const id of Object.keys(save.owned))save.owned[id].ev=Math.min(save.owned[id].ev,12);
     out.w1=arenaClaim('week');out.w2=arenaClaim('week');closeModal();out.akern=(save.akern|0)-a0;store();return out});
   ok(!R.r0&&R.r1,'Kiste bereit ab 3 gewerteten Siegen');ok(R.c1===true&&R.c2===false&&R.c3===false&&R.gems===10&&R.kris===1,'Kiste: einmal abholbar, Mehrfach-Tipp gibt nichts');
   ok(!R.w0&&R.w1===true&&R.w2===false&&R.akern===0,'Wochen-Kern: ab 10 Siegen, ohne 14★-Helden der Ersatz (kein Aufstiegskern)');
   await pg.reload();await pg.waitForTimeout(1500);await pg.evaluate(()=>closeModal());
   const R2=await pg.evaluate(()=>{const b=arenaBox();const out={day:b.day.got,week:b.week.got,c:arenaClaim('day')};closeModal();
     const m=misState();m.w=m.w-1;const m2=misState();out.reset=!m2.wc['#arK']&&!arenaBox().week.got;return out});
   ok(R2.day&&R2.week&&R2.c===false,'nach Neuladen: beide Kisten bleiben geholt');ok(R2.reset,'neue Woche: Wochen-Kern wieder offen (Wochenzähler)')}
  /* --- Jin: Schwelle 1000, alter Spielstand behält ihn --- */
  {const R=await pg.evaluate(()=>{const out={};delete save.dex[46];delete save.owned[46];out.g500=!!RST.towerGift(500,save.dex);out.g1000=RST.towerGift(1000,save.dex)&&RST.towerGift(1000,save.dex).h.id;
     gainHero(HEROES[46],5);save.twr.best=150;store();return out});
   ok(!R.g500&&R.g1000===46,'Turm: kein Geschenk bei Rekord 500, Jin ab 1000');
   await pg.reload();await pg.waitForTimeout(1500);await pg.evaluate(()=>closeModal());
   const R2=await pg.evaluate(()=>({own:!!save.owned[46],dex:!!save.dex[46],best:save.twr.best,gift:RST.towerGift(save.twr.best,save.dex)}));
   ok(R2.own&&R2.dex&&R2.best===150&&R2.gift===null,'alter Spielstand mit Jin und Rekord 150: Jin bleibt (nichts entzogen)')}
  ok(!pg.errs.length,'keine Seitenfehler '+pg.errs.slice(0,3).join(' | '));
  /* --- Ansichten auf drei Größen, Hoch und Sparsam --- */
  for(const [w,h] of [[360,640],[320,568],[280,520]])for(const q of [0,2]){const p2=await open(w,h),T=w+'×'+h+(q?' Sparsam':' Hoch')+': ';
    const R=await p2.evaluate(async q=>{const W=ms=>new Promise(r=>setTimeout(r,ms));save.opt.q=q;syncQ();save.cleared=300;save.dun={d:today()};save.dun.S_ess=3;save.dun.S_glim=2;save.dun.arena=4;if(q)save.dun.vxf=5;   /* Sparsam mit Tagesfokus Erde/Natur (längste Kopfzeile) */
      const R=e=>e.getBoundingClientRect(),out={};
      const chk=v=>{const e=document.getElementById(v),nav=R(document.querySelector('.nav')),bt=[...e.querySelectorAll('button')].filter(x=>x.offsetParent);
        const clip=[...e.querySelectorAll('b,small,em,span,button,i')].filter(x=>x.offsetParent&&getComputedStyle(x).overflow!=='visible'&&x.scrollWidth>x.clientWidth+1).map(x=>x.className||x.tagName);
        const over=bt.filter(x=>{const q=R(x);return q.right>innerWidth+1||q.left<-1}).length;
        const anim=[...e.querySelectorAll('*')].filter(x=>getComputedStyle(x).animationName!=='none').length;
        /* Text gegen Inhalt: waagrecht im Inhaltskasten (ohne Rand und Innenabstand), senkrecht im Kasten */
        const box=[...e.querySelectorAll('.vxfoc,.dgrul,.dgsw,.arbxb,.arbxb em,.arar')].filter(x=>x.offsetParent).filter(x=>{const r=document.createRange();r.selectNodeContents(x);const t=r.getBoundingClientRect();if(!t.width)return false;
          const b=R(x),c=getComputedStyle(x),l=b.left+parseFloat(c.borderLeftWidth)+parseFloat(c.paddingLeft),rr=b.right-parseFloat(c.borderRightWidth)-parseFloat(c.paddingRight);
          return t.left<l-1||t.right>rr+1||t.top<b.top-2||t.bottom>b.bottom+2}).map(x=>x.className||x.tagName);
        return{scroll:e.scrollHeight-e.clientHeight,clip:clip.concat(box),over,anim,nav:nav.top}};
      goView('vVortex');await W(350);out.vx=chk('vVortex');{const s=[...document.querySelectorAll('#vVortex .vxh')].map(h=>{const a=R(h.querySelector('span')),b=R(h.querySelector('em'));return a.right<=b.left+.5});out.vx.span=s.every(Boolean);
        const f=document.querySelector('#vVortex .vxfoc');out.vx.foc=R(f).height>=28&&R(f).right<=innerWidth;out.vx.btn=Math.min(...[...document.querySelectorAll('#vVortex [data-vx]')].map(x=>R(x).height));{const sm=document.querySelector('#vVortex .vxfest small'),b=R(sm.closest('.vxfest'));out.vx.head=/kein Festbonus/.test(sm.textContent)===!!q&&(!sm.offsetParent||R(sm).right<=b.right+.5&&R(sm).left>=b.left-.5)}}   /* bis 700 px Höhe ist die Zeile ausgeblendet (§69) */
      document.querySelector('#vVortex .vxfoc').click();await W(250);{const sh=document.getElementById('sheet'),cl=[...sh.querySelectorAll('[data-a="close"]')].pop(),sb=sh.querySelector('.sub');out.vxm={rows:sh.querySelectorAll('.vxfr').length,close:R(cl).bottom<=innerHeight+1&&R(cl).height>=40,warn:/Festbonus/.test(sb.textContent)&&R(sb).bottom<=R(cl).top&&R(sb).top>=0}}closeModal();
      goView('vDungeon');await W(350);out.dg=chk('vDungeon');{const sw=[...document.querySelectorAll('#vDungeon .dgsw')],bt=[...document.querySelectorAll('#vDungeon [data-dg]')];out.dg.sw=sw.length;out.dg.h=Math.min(...sw.concat(bt).map(x=>R(x).height));
        const ru=document.querySelector('#vDungeon .dgrul');out.dg.rul=R(ru).height>=18&&ru.textContent.indexOf(dunRule().n)>0&&R(ru).right<=innerWidth+1;{const a=R(ru),hit=x=>{if(!x||!x.offsetParent)return false;const b=R(x);return b.width>0&&a.left<b.right-.5&&b.left<a.right-.5&&a.top<b.bottom-.5&&b.top<a.bottom-.5};
          out.dg.rulFree=![...document.querySelectorAll('#vDungeon .dgsum b,#vDungeon .dgsum .ubatt,#vDungeon .dgsum small,#vDungeon .dfc,#vDungeon .dfhint')].some(hit)}out.dg.card=sw.map(x=>R(x.closest('.dgcard')).height)}
      document.querySelector('#vDungeon .dgrul').click();await W(250);{const sh=document.getElementById('sheet'),cl=[...sh.querySelectorAll('[data-a="close"]')].pop();out.dgm={rows:sh.querySelectorAll('.dgrl p').length,on:sh.querySelectorAll('.dgrl p.on').length,close:R(cl).bottom<=innerHeight+1}}closeModal();
      save.arena.opp=null;goView('vArena');await W(350);out.ar=chk('vArena');{const a=document.querySelector('#vArena .arar'),bx=[...document.querySelectorAll('#vArena .arbxb')];out.ar.badge=!!a&&R(a).right<=innerWidth+1;out.ar.bx=bx.length;out.ar.go=bx.filter(x=>x.classList.contains('go')).length;out.ar.glow=bx.map(x=>getComputedStyle(x).boxShadow);out.ar.bot=Math.max(...bx.map(x=>R(x).bottom));out.ar.bxh=Math.min(...bx.map(x=>R(x).height));out.ar.arh=a?R(a).height:0}
      document.querySelector('#vArena .arar').click();await W(250);{const sh=document.getElementById('sheet');out.arm=sh.querySelectorAll('.dgrl p').length===4&&sh.querySelectorAll('.dgrl p.on').length===1}closeModal();
      return out},q);
    ok(!R.vx.clip.length&&!R.vx.over&&R.vx.span&&R.vx.foc&&R.vx.btn>=44&&R.vx.head,T+'Wirbel-Tore: nichts abgeschnitten oder überlappt, Fokus-Knopf, Knöpfe 44 px '+JSON.stringify(R.vx));
    ok(R.vxm.rows===7&&R.vxm.close&&R.vxm.warn,T+'Fenster Tagesfokus: 7 Familien, „Schließen“ sichtbar, Hinweis auf den Festbonus sichtbar über den Familien '+JSON.stringify(R.vxm));
    ok(!R.dg.clip.length&&!R.dg.over&&R.dg.sw===2&&R.dg.h>=44&&R.dg.rul&&R.dg.rulFree,T+'Dungeons: Tagesregel, ⚡ Schnell (Tages-Dungeon und Höhle), Knöpfe 44 px '+JSON.stringify(R.dg));
    ok(R.dgm.rows===7&&R.dgm.on===1&&R.dgm.close,T+'Fenster Tagesregeln: 7 Regeln, heutige markiert');
    ok(!R.ar.clip.length&&!R.ar.over&&R.ar.badge&&R.ar.bx===2&&R.ar.go===1,T+'Arena: Archetyp und Kisten ohne Abschneiden '+JSON.stringify(R.ar));
    ok(R.ar.bxh>=44&&R.ar.arh>=30,T+'Arena: Kisten-Knöpfe 44 px, Archetyp-Knopf 30 px ('+R.ar.bxh+'/'+R.ar.arh+')');
    if(w>=320)ok(R.ar.scroll<=1&&R.ar.bot<=R.ar.nav+1,T+'Arena passt ohne Scrollen über die Navigation (wie in Paket C)');
    ok(R.arm,T+'Fenster Archetypen: 4, aktueller markiert');
    if(q)ok(R.vx.anim===0&&R.dg.anim===0&&R.ar.anim===0&&R.ar.glow.every(s=>s==='none'),T+'Sparsam: keine Animation, kein Schein');
    ok(!p2.errs.length,T+'keine Seitenfehler '+p2.errs.slice(0,2).join(' | '));await p2.close()}
  /* hoher Bildschirm: die Kopfzeile der Wirbel-Tore ist sichtbar (bis 700 px Höhe ausgeblendet, §69) und nennt den Wegfall */
  {const p3=await open(360,800);const R=await p3.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));closeModal();save.cleared=300;save.dun={d:today()};
     goView('vVortex');await W(350);const sm=()=>document.querySelector('#vVortex .vxfest small'),R=e=>e.getBoundingClientRect(),out={};
     out.a=sm().offsetParent!==null&&/geben ×1,25/.test(sm().textContent);vxSetFocus(4);VXV.render();await W(150);const s2=sm(),b=R(s2.closest('.vxfest'));
     out.b=s2.offsetParent!==null&&/heute kein Festbonus/.test(s2.textContent)&&R(s2).right<=b.right+.5&&R(s2).bottom<=b.bottom+.5;
     const v=document.getElementById('vVortex');out.scroll=v.scrollHeight-v.clientHeight;return out});
   ok(R.a&&R.b&&R.scroll<=1,'360×800: Kopfzeile sichtbar, ohne Fokus „geben ×1,25“, mit Fokus „heute kein Festbonus“, im Kasten, kein Scrollen '+JSON.stringify(R));
   ok(!p3.errs.length,'360×800: keine Seitenfehler');await p3.close()}
  await b.close()}catch(e){bad++;console.log('FEHLER: Browser',e.stack||e)}
console.log((bad?'ABENTEUER: '+bad+' FEHLER':'ABENTEUER: alles ok')+' ('+n+' Prüfungen)');process.exit(bad?1:0)})();
