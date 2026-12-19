/* Tests für den Äther ab Ebene 6000 (Patch 4.40). Siehe CLAUDE.md §91.
   Aufruf: node tests/aether.js <www> [Port]
   ohne Port: Regeln (aether.js), Boss-Riege, Spielstand, Dimensionsriss mit einer Zeichen-Attrappe (drei Phasen, Abkürzen, Speicher), Quelltext.
   mit Port:  echtes Spiel bei 360×640: Tor beim Betreten von Etage 6000, Phasen in Echtzeit, Abkürzen per Antippen, kein Tor bei „Nochmal“
              oder innerhalb des Äthers, alle sechs Bosse, Phasen-Angriff mit Phasenwacht, Ankündigung, Boss-Leiste, Layout, Speicher je Bild,
              alter Spielstand ohne Äther-Felder. */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const info=m=>console.log('  · '+m);   /* Messwerte im Protokoll (CI) */
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const strip=t=>t.replace(/\/\*[^]*?\*\//g,'').replace(/(^|[^:'"])\/\/[^\n]*/g,'$1');
const A=rd('aether.js'),X=rd('aetherfx.js'),G=rd('game.js'),M=rd('meta.js'),D=rd('draw.js'),TV=rd('towerview.js'),BS=rd('bskill.js'),BB=rd('bossbarfx.js'),IX=rd('index.html'),CSS=rd('style.css');
const fnBody=(src,name)=>{const i=src.indexOf('function '+name+'(');if(i<0)return'';const j=src.indexOf('\nfunction ',i+10);return src.slice(i,j<0?src.length:j)};

console.log('1) Quelltext');
ok(!/document|window|getContext|Math\.random|Date\.now|performance\.now|localStorage|setTimeout|setInterval/.test(strip(A)),'aether.js (Regeln): kein DOM, kein Zufall, keine Uhr, kein Speichern');
ok(!/Math\.random|Date\.now|performance\.now|localStorage|setTimeout|setInterval|requestAnimationFrame/.test(strip(X)),'aetherfx.js (Zeichnen): kein Math.random, keine Uhr, keine Zeitgeber (eigener xorshift, Uhr kommt aus stepBattle)');
ok(!/img\//.test(A+X)&&!/new Image\b/.test(A+X),'kein neues Bild: Äther-Dateien verweisen auf nichts in www/img');
ok(!/new (Map|Set|WeakMap)\b/.test(strip(A)+strip(X)),'keine Zwischenspeicher (Map/Set), deshalb kein Eintrag in guard.js nötig');
const i0=X.indexOf('---- BILD-SCHLEIFE'),i1=X.indexOf('---- ENDE BILD-SCHLEIFE'),LOOP=strip(X.slice(i0,i1));
ok(i0>0&&i1>i0&&/function gateDraw\(/.test(LOOP)&&/function mark\(/.test(LOOP)&&/function fxDraw\(/.test(LOOP)&&/function tint\(/.test(LOOP),'Bild-Schleife markiert: gateDraw, mark, fxDraw, tint stehen zwischen den Markierungen');
ok(!/\bnew\b/.test(LOOP),'Bild-Schleife: kein new');
ok(!/=>/.test(LOOP),'Bild-Schleife: keine Pfeilfunktionen');
ok(!/\.(push|pop|shift|unshift|splice|map|filter|slice|concat|forEach|reduce|join|split|toFixed)\(/.test(LOOP),'Bild-Schleife: kein push/map/filter/slice/join …');
ok(!/create(Radial|Linear|Conic)Gradient|createPattern|getImageData|createImageData/.test(LOOP),'Bild-Schleife: keine Verläufe, keine Bilddaten (Leuchtpunkte sind vorgezeichnet)');
ok(!/`/.test(LOOP)&&!/['"]\s*\+|\+\s*['"]/.test(LOOP),'Bild-Schleife: keine zusammengesetzten Zeichenketten');
ok(!/(?:[=(,?]|return)\s*[\[{]/.test(LOOP),'Bild-Schleife: keine Listen- oder Objekt-Literale');
ok((LOOP.match(/function\s+\w+\(/g)||[]).length===(LOOP.match(/\n  function\s+\w+\(/g)||[]).length,'Bild-Schleife: keine verschachtelten Funktionen (keine Schließungen je Bild)');
ok(/const S=new Float64Array\(12\)/.test(X)&&/const I=new Int32Array\(10\)/.test(X)&&/const PA=new Float32Array\(CFG\.PART\*8\)/.test(X)&&X.indexOf('new Float32Array')<i0,'Zustand und Puffer: einmal angelegte Typed Arrays vor der Bild-Schleife');
const ord=['data.js','bskill.js','gear.js','tower.js','tso.js','tsofx.js','aether.js','aetherfx.js','draw.js','game.js','meta.js','towerview.js'].map(f=>IX.indexOf('<script src="'+f+'"'));
ok(ord.every(x=>x>0)&&ord.every((x,i)=>!i||x>ord[i-1]),'Ladereihenfolge: data, bskill, gear, tower, tso, tsofx, aether, aetherfx, draw, game, meta, towerview');
ok(/TSO\.migrate\(TOWER\.migrate\(save\.twr,save\.tower\),Date\.now\(\)\);if\(typeof AETH!=='undefined'\)AETH\.migrate\(save\.twr\)/.test(G),'repairSave: Äther-Stand wird beim Laden repariert (alte Stände ohne Äther-Felder)');
ok(/AETH\.shape\(f,d\.ae,sd\.twF\);if\(typeof AEFX!=='undefined'\)AEFX\.body\(f\)/.test(G),'mkFoe: Äther-Boss einmal bei Kampfbeginn geformt, Körper-Verweis dort angelegt (nicht im Bild)');
ok(/if\(f\.__aeb\)f=f\.__aeb;/.test(D)&&/const E=f\.pal\|\|ELEM\[f\.el\]/.test(D),'drawFoe: Äther-Körper über den vorbereiteten Verweis, Farben aus f.pal');
ok(/AEFX\.gateStep\(dt\)\)aeGateEnd\(\)/.test(fnBody(G,'stepBattle')),'Uhr des Risses läuft in stepBattle (Kampf geht auch ohne Zeichnen weiter)');
{const DB=fnBody(G,'drawBattle');
 ok(/AEFX\.gateDraw\(c,W,H,dt\)/.test(DB)&&/AEFX\.tint\(c,W,H,time\)/.test(DB)&&/AEFX\.fxDraw\(c,bdt\)/.test(DB),'drawBattle zeichnet Riss, Tönung und Äther-Stöße');
 ok(!/sd\.aeG\s*=|aeGateEnd\(|gateStep\(|AETH\.(seen|win|migrate|shape)|phase\s*=[^=]/.test(DB),'drawBattle verändert keinen Spielzustand des Äthers (kein Tor-Ende, kein Sieg, kein Spielstand)')}
ok(/for\(let i=0;i<foes\.length;i\+\+\)\{const f=foes\[i\];if\(!f\.(ae|boss)\|\|f\.dead\)continue;const pi=BSKL\.crossed/.test(G)&&/AETH\.phName\(f\.aeK,pi\)/.test(G),'Ankündigung der Phase: Index-Schleife im Bildtakt (kein Iterator), Text nur beim Überschreiten (seit §114 für jeden Boss, Äther-Name bleibt)');
ok(/phaseMul\*\(1-\(h\.pw\|\|0\)\)/.test(G)&&/\(f\.aeP\|\|1\)\*BSKL\.CFG\.phaseMul/.test(G)&&/AETH\.phaseFx\(f\.aeK,h\.pw\|\|0\)/.test(G),'bossPhase: Kreis-Wucht vor dem Phasen-Faktor, Phasenwacht dämpft Schaden, Zustand und Entzug');
ok(/addEventListener\('pointerdown',e=>\{if\(sd&&sd\.aeG&&typeof AEFX!=='undefined'&&!e\.target\.closest\('\.bbar'\)\)AEFX\.gateSkip\(\)\},true\)/.test(G),'Antippen kürzt den Riss ab, die Kopfleiste (Flucht, Auto, Tempo) bleibt bedienbar');
ok(/AETH\.gateFor\(F,fromF\)/.test(M)&&/const fromF=cont\?twLast:\(from\|0\)/.test(M)&&/runTower\(F\+1,false,F\)/.test(M),'Tor nur beim Betreten: Herkunft aus „Nochmal“/„Weiter“ (twLast) oder dem Checkpoint');
ok(/wv\[0\]\.t=ab\.k;wv\[0\]\.el=ab\.el;wv\[0\]\.ae=ab\.k/.test(M)&&/AETH\.win\(T\.ae,sd\.aeK\)/.test(M),'runTower: Boss der Riege ersetzt den Themen-Boss der Boss-Etage, Sieg wird gezählt');
ok(/title:AE\?AETH\.label\(F\)\+\(fl\.ward\?' · Wächter':''\):fl\.title/.test(M)&&/sd\.bannerT=al\.name\+' · '\+\(fl\.ward\?'Wächter':al\.pos\)/.test(M)&&/extra:\{twF:F\}/.test(M),'Anzeige: Titel und Banner heißen „Äther Ebene …“, die innere Etage (twF) bleibt');
ok(/function floorName\(F,f,nur\)/.test(G)&&/floorName\(F\)\} bezwungen/.test(M)&&/Weiter: \$\{floorName\(F\+1,0,1\)\}/.test(M)&&/floorName\(P\.floor,fmt,1\)/.test(G)&&/Ab \$\{E\(FSTART\(f\)\)\}/.test(TV),'Anzeige: Siegzeilen, Checkpoint-Fenster, Entwicklungs-Hinweis und Einstiegs-Knöpfe nutzen die Äther-Namen');
ok(/bossT:fl\.ward\|\|fl\.bossT/.test(M)&&!/AETH/.test(rd('tower.js')),'tower.js bleibt unverändert (Etagen, Themen, Belohnungen, Checkpoints des Turms)');
ok(/u\.row\.classList\.toggle\('ae',!!s\.f\.ae\)/.test(BB)&&/u\.row\.classList\.remove\('on','p2','ae'\)/.test(BB),'Boss-Leiste: Äther-Zeile nur beim Boss-Wechsel umgefärbt, beim Kampfende zurückgesetzt');
ok(/\.view\.tower\.ae\b/.test(CSS)&&/\.bb\.ae\b/.test(CSS)&&/#vBattle\.ae\b/.test(CSS)&&/\.bossbar\.on~\.tsohud\{top:64px\}/.test(CSS),'CSS: Äther-Kennzeichnung in Turm-Ansicht, Kampfleiste und Boss-Leiste; Sonder-Buffs rücken unter die Boss-Leiste');
ok(!/save\.twr\.\w+\s*=|\bT\.\w+\s*(=[^=]|\+=|\+\+)/.test(TV),'towerview.js schreibt nichts in den Spielstand');

console.log('2) Regeln und Boss-Riege');
const ctx={console,Math,JSON,Object,Array,Number,String,Float32Array,Float64Array,Int32Array,Uint32Array,Uint8Array,Int16Array,Set,Map,isFinite};vm.createContext(ctx);
for(const f of ['data.js','bskill.js','relics.js','gear.js','aether.js'])vm.runInContext(rd(f)+'\n',ctx,{filename:f});
vm.runInContext('this.__X={FOES,FLORE,AETH,BSKL,GEAR}',ctx);const {FOES,FLORE,AETH:AE,BSKL:BK,GEAR:GR}=ctx.__X;
ok(Object.isFrozen(AE)&&Object.isFrozen(AE.CFG)&&Object.isFrozen(AE.ROSTER)&&AE.ROSTER.every(b=>Object.isFrozen(b)&&Object.isFrozen(b.pal)&&Object.isFrozen(b.ph)),'Daten eingefroren (CFG, Riege, Farben, Phasen)');
ok(AE.CFG.from===6000&&AE.CFG.every===10&&AE.CFG.ring===60&&AE.CFG.rankMax===10,'Zahlen: ab 6000, Boss alle 10 Etagen, Kreis je 60 Etagen, höchstens Kreis X');
ok(!AE.isAe(5999)&&AE.isAe(6000)&&AE.isAe('6000')&&AE.isAe(6001)&&AE.isAe(1e9)&&!AE.isAe(NaN)&&!AE.isAe(-6000)&&!AE.isAe(undefined),'Schwelle: 5999 nein, 6000 ja (auch als Text), ungültige Werte nein');
ok(AE.ROSTER.length===6&&new Set(AE.ROSTER.map(b=>b.k)).size===6&&new Set(AE.ROSTER.map(b=>b.n)).size===6&&new Set(AE.ROSTER.map(b=>b.tt)).size===6,'sechs Bosse mit eigenem Schlüssel, Namen und Titel');
ok(AE.ROSTER.every(b=>/^ae_[a-z]+$/.test(b.k)&&b.n.length>=4&&b.tt.length>=6&&b.lore.length>40),'jeder Boss: Schlüssel ae_*, Name, Titel, Hintergrundtext');
ok(new Set(AE.ROSTER.map(b=>b.sig)).size===6&&AE.ROSTER.every(b=>b.sig>=0&&b.sig<=5),'jeder Boss hat ein eigenes Äther-Zeichen (0–5)');
ok(new Set(AE.ROSTER.map(b=>b.pal.c)).size===6&&AE.ROSTER.every(b=>['c','d','l'].every(k=>/^#[0-9a-f]{6}$/.test(b.pal[k]))),'eigene Farben je Boss, alle als #rrggbb');
ok(AE.ROSTER.every(b=>['magier','golem','kraken','ritter','drache','titan'].includes(b.dr)&&FOES[b.dr])&&new Set(AE.ROSTER.map(b=>b.dr)).size===6,'jeder Boss nutzt einen anderen vorhandenen Körper (keine neuen Bilder)');
{const rot=[0,1,2,3,4,5].map(i=>AE.bossOf(6000+i*10));
 ok(rot.every(Boolean)&&rot.map(b=>b.k).join()===AE.ROSTER.map(b=>b.k).join(),'Rotation: 6000, 6010 … 6050 bringen die sechs Bosse in fester Reihenfolge');
 ok(AE.bossOf(6060).k===rot[0].k&&AE.bossOf(6110).k===rot[5].k&&AE.bossOf(12000).k===AE.ROSTER[((12000-6000)/10)%6].k,'danach wieder von vorn (6060 Ilvarys, 6110 Solvarion)');
 ok([5990,5999,6001,6005,6009,6015,6095].every(F=>AE.bossOf(F)===null),'keine Äther-Bosse vor 6000 und nicht auf Zwischen- oder Wächter-Etagen')}
ok(AE.rank(6000)===1&&AE.rank(6059)===1&&AE.rank(6060)===2&&AE.rank(6539)===9&&AE.rank(6540)===10&&AE.rank(1e7)===10&&AE.rank(5999)===0,'Kreise: I ab 6000, II ab 6060, X ab 6540, danach bleibt X');
ok(AE.rom(1)==='I'&&AE.rom(4)==='IV'&&AE.rom(10)==='X'&&AE.rom(99)==='X'&&AE.rom(0)==='I','römische Kreis-Zahlen mit Grenzen');
ok(AE.nextBossF(6001)===6010&&AE.nextBossF(6010)===6010&&AE.nextBossF(5000)===6000,'nächste Äther-Boss-Etage');
ok(AE.gateFor(6000,0)&&AE.gateFor(6000,5999)&&AE.gateFor(6011,0)&&!AE.gateFor(6000,6000)&&!AE.gateFor(6001,6000)&&!AE.gateFor(6011,6010)&&!AE.gateFor(5999,0)&&!AE.gateFor(5999,5998),'Tor: beim Betreten (neu oder von 5999), nicht bei „Nochmal“, nicht innerhalb des Äthers, nicht davor');
{const f={mhp:1000,atk:100,sz:1};AE.shape(f,'ae_kosmarr',6000);
 ok(f.ae===1&&f.aeK==='ae_kosmarr'&&f.aeR===1&&f.mhp===1000&&f.atk===100&&f.aeP===1&&Math.abs(f.sz-1.15)<1e-9&&f.aeN==='Kosmarr, der Sternenschmied'&&f.pal===AE.BY.ae_kosmarr.pal,'Kreis I: Werte wie der Turm-Boss, nur Größe, Farben, Name mit Titel');
 const g={mhp:1000,atk:100,sz:1};AE.shape(g,'ae_umbrael',6540);const h={mhp:1000,atk:100,sz:1};AE.shape(h,'ae_umbrael',1e8);
 ok(g.aeR===10&&g.mhp===1360&&Math.abs(g.atk-118)<1e-9&&Math.abs(g.aeP-1.135)<1e-9&&h.mhp===g.mhp&&h.atk===g.atk,'Kreis X: Leben +36 %, Angriff +18 %, Phasen-Wucht ×1,135; danach keine weitere Steigerung');
 const u={mhp:5,atk:5};AE.shape(u,'unbekannt',6000);ok(!u.ae&&u.mhp===5,'unbekannter Schlüssel: Gegner bleibt unverändert')}
ok(AE.ROSTER.every(b=>BK.BYTYPE[b.k]&&BK.BYTYPE[b.k][0]===b.sk&&BK.BYTYPE[b.k].every(k=>BK.SK[k]))&&BK.has('ae_solvarion'),'jede Kennfähigkeit steht in BSKL (eigene Reihe je Boss, Kennfähigkeit zuerst)');
ok(AE.ROSTER.every(b=>{const s=BK.SK[b.sk];return s&&s.mul>0&&s.mul<=1.6&&(!s.st||['brk','brand','gift','blut','seuche'].includes(s.st))}),'Fähigkeiten fair: Wucht höchstens ×1,6, Zustände nur Schaden über Zeit oder Rüstungsbruch');
ok(AE.ROSTER.every(b=>b.phn.length===3&&new Set(b.phn).size===3)&&new Set(AE.ROSTER.flatMap(b=>b.phn)).size===18,'je Boss drei eigene Phasen-Namen (75/50/25 %)');
ok(AE.ROSTER.every(b=>(!b.ph.st||['brk','brand','gift','blut','seuche'].includes(b.ph.st))&&(b.ph.drain||0)<=AE.CFG.drainMax&&(b.ph.st||b.ph.drain)),'Phasen fair: kein Betäuben oder Aussetzen, Zusatz-Entzug höchstens 15 %');
ok(AE.phName('ae_ilvarys',0)==='Fadenbruch'&&AE.phName('ae_solvarion',2)==='Letztes Gebot'&&AE.phName('x',0)===null,'Phasen-Namen je Boss');
{const a=AE.phaseFx('ae_chronyx',0),b=AE.phaseFx('ae_chronyx',.25),c=AE.phaseFx('ae_kosmarr',0),d=AE.phaseFx('ae_kosmarr',.25);
 ok(c.st==='brand'&&c.t===2&&d.t===1&&a.st===null&&Math.abs(a.drain-.1)<1e-9&&Math.abs(b.drain-.075)<1e-9,'Phasenwacht dämpft den Äther-Zusatz: Zustand 2 → 1 Runde, Entzug ×(1−Wacht)');
 ok(AE.ROSTER.every(r=>{const x=AE.phaseFx(r.k,.25),y=AE.phaseFx(r.k,0);return x.t<=y.t&&x.drain<=y.drain&&x.drain<=.15})&&AE.phaseFx('nix',0)===null,'mit Phasenwacht nie stärker, nie über den Deckel')}
ok(AE.phMul(10)*.75<1&&AE.phMul(10)<=AE.CFG.phMax,'mit voller Phasenwacht (25 %) trifft selbst Kreis X schwächer als ein gewöhnlicher Phasen-Angriff');
ok(GR.apexTower(6000,10)===10&&GR.apexTower(6540,10)===10&&GR.apexTower(1e9,10)===10&&GR.apexFx([{t:'ap_turm',v:999}]).tw===10,'Ätherturm-Siegel bleibt im Äther bei höchstens +10 % (Deckel unberührt)');
ok(GR.CAP&&GR.CAP.ap_wacht===25&&GR.apexFx([{t:'ap_wacht',v:999}]).pw===.25,'Phasenwacht bleibt bei höchstens 25 %');
ok(AE.ROSTER.every(b=>FOES[b.k]&&FOES[b.k].nf===b.n&&FOES[b.k].def>=38&&FOES[b.k].hp===FOES[b.dr].hp&&FOES[b.k].r===FOES[b.dr].r),'Gegner-Daten für Kampf und Bestiarium (Werte vom Vorbild-Körper)');
ok(AE.ROSTER.every(b=>typeof FLORE[b.k]==='string'&&FLORE[b.k].startsWith(b.tt.charAt(0).toUpperCase()+b.tt.slice(1)+'. ')),'Lexikon-Text je Boss (Titel und Geschichte)');
/* Anzeige-Namen (nur Anzeige; die Etagennummer bleibt die innere Zählung) */
{const T=[[5999,null],[6000,'Äther-Tor · Boss'],[6001,'Äther Ebene 1 · 1/10'],[6003,'Äther Ebene 1 · 3/10'],[6009,'Äther Ebene 1 · 9/10'],[6010,'Äther Ebene 1 · Boss'],[6011,'Äther Ebene 2 · 1/10'],[6020,'Äther Ebene 2 · Boss'],[6021,'Äther Ebene 3 · 1/10'],[6060,'Äther Ebene 6 · Boss'],[6061,'Äther Ebene 7 · 1/10'],[7234,'Äther Ebene 124 · 4/10']];
 ok(T.every(([F,t])=>AE.label(F)===t),'Namen: 6000 „Äther-Tor · Boss“, 6001 „Äther Ebene 1 · 1/10“, 6010 „… 1 · Boss“, 6011 „… 2 · 1/10“, 6020 „… 2 · Boss“ ('+T.filter(([F,t])=>AE.label(F)!==t).map(x=>x[0]+':'+AE.label(x[0])).join(',')+')');
 ok(AE.ebene(6000)==='Äther-Tor'&&AE.ebene(6010)==='Äther Ebene 1'&&AE.ebene(6011)==='Äther Ebene 2'&&AE.ebene(5999)===null,'Name ohne Fortschritt: „Äther-Tor“, „Äther Ebene 1“, unter 6000 keiner');
 ok(AE.short(6000)==='Äther-Tor'&&AE.short(6001)==='Äther Ebene 1'&&AE.short(6011)==='Äther Ebene 2'&&AE.short(6015)==='Äther Ebene 2 · 5/10'&&AE.short(6020)==='Äther Ebene 2 · Boss'&&AE.short(100)===null,'Einstiegsname: am Anfang einer Ebene nur der Name');
 ok(AE.lab(6000.9).tor===true&&AE.label('6010')==='Äther Ebene 1 · Boss'&&AE.label(NaN)===null&&AE.label(undefined)===null&&AE.label(-5)===null&&AE.label('x')===null,'ungültige und gebrochene Eingaben bleiben harmlos');
 let seq=true,per={};for(let F=6001;F<=6600;F++){const a=AE.lab(F);if(a.k!==Math.ceil((F-6000)/10)||a.n!==(F-6001)%10+1||a.boss!==(F%10===0))seq=false;per[a.k]=(per[a.k]||0)+1}
 ok(seq&&Object.keys(per).length===60&&Object.values(per).every(v=>v===10),'jede Ebene hat genau 10 Etagen, 60 Ebenen bis 6600, der Boss ist stets die zehnte (Etage durch 10 teilbar)');
 ok(AE.isBossF(6000)&&AE.lab(6000).boss&&[6010,6020,6030].every(F=>AE.isBossF(F)&&AE.lab(F).boss&&AE.lab(F).pos==='Boss'),'Boss-Etagen des Äthers sind in der Anzeige „Boss“ (Tor, Ebenen-Ende)');
 ok(AE.gateText(6011,false).sub==='Kreis I · Äther Ebene 2'&&AE.gateText(6000,false).sub==='Kreis I · Äther-Tor'&&AE.gateText(6000,true).sub==='Der Äther öffnet sich'&&AE.gateText(6061,false).sub==='Kreis II · Äther Ebene 7','Tor-Untertitel: Kreis und Ebene statt Etagennummer');
 ok(AE.rank(6010)===1&&AE.rank(6060)===2&&AE.ringOf(6059)===0&&AE.bossOf(6010)&&AE.bossOf(6010).k==='ae_kosmarr'&&AE.hpMul(AE.rank(6600))>1,'innere Zählung und Skalierung unverändert (Kreise, Boss, Stärke hängen weiter an der Etagennummer)')}
{const info=AE.info(5990,undefined),i2=AE.info(5989,{}),i3=AE.info(6000,{gate:1,k:{ae_ilvarys:2,ae_kosmarr:1}}),i4=AE.info(6001,{});
 ok(info.near&&info.left===10&&!info.on&&!i2.near,'Ankündigung zehn Etagen vorher (5990–5999)');
 ok(i3.on&&i3.rank===1&&i3.boss.k==='ae_ilvarys'&&i3.boss.F===6000&&i3.done===2&&i3.all===6&&!i3.first,'Ansicht: Kreis, Boss der Etage, Fortschritt der Riege');
 ok(i4.boss.F===6010&&i4.boss.k==='ae_kosmarr'&&i4.first,'Zwischenetage: nächster Äther-Boss')
 {const n=F=>AE.info(F,{}).next;
  ok(n(5999).F===6000&&n(6000).F===6010&&n(6001).F===6010&&n(6009).F===6010&&n(6010).F===6020&&n(6013).F===6020&&n(6599).F===6600,'„Nächster Äther-Boss“ ist stets der Boss NACH dieser Etage, nie die Etage selbst (auch nicht auf Boss-Etagen)');
  ok(n(6010).k==='ae_umbrael'&&n(6010).eb==='Äther Ebene 2'&&n(6000).eb==='Äther Ebene 1'&&n(5999).eb==='Äther-Tor'&&AE.info(7000,{}).next.F>7000,'nächster Boss: Name und Ebene aus derselben Quelle')}}

console.log('3) Spielstand');
{const tw={best:6123,ms:{6010:1},tsp:5,dn:3,runs:2};const before=JSON.stringify(tw);AE.migrate(tw);
 ok(JSON.stringify(tw.ae)==='{"gate":0,"k":{}}'&&JSON.stringify(Object.assign({},tw,{ae:undefined}))===before,'alter Stand ohne Äther-Feld: sichere Standardwerte, alles andere bleibt');
 const j=JSON.stringify(tw);AE.migrate(tw);ok(JSON.stringify(tw)===j,'zweiter Durchlauf ändert nichts')}
for(const bad_ of ['kaputt',[],null,7,{gate:'ja',k:[]},{gate:2,k:'x'}]){const tw={best:1,ae:bad_};AE.migrate(tw);ok(tw.ae.gate===0&&JSON.stringify(tw.ae.k)==='{}','kaputtes Äther-Feld '+JSON.stringify(bad_)+' wird zu Standardwerten')}
{const tw={ae:{gate:true,k:{ae_ilvarys:'3',foo:5,ae_kosmarr:-1,ae_umbrael:NaN,ae_chronyx:1e12,ae_zephiraal:2.7,ae_solvarion:Infinity}}};AE.migrate(tw);
 ok(tw.ae.gate===1&&JSON.stringify(tw.ae.k)==='{"ae_ilvarys":3,"ae_chronyx":1000000000,"ae_zephiraal":2}','Siege: nur bekannte Bosse, ganze positive Zahlen, gedeckelt')}
ok(AE.migrate(null)===null&&AE.migrate(undefined)===undefined,'fehlender Turm-Stand: kein Absturz');
{const a=AE.fresh();ok(AE.seen(a)===true&&AE.seen(a)===false&&a.gate===1,'Tor: erstes Mal erkannt, danach gemerkt');ok(AE.win(a,'ae_kosmarr')===1&&AE.win(a,'ae_kosmarr')===2&&AE.win(a,'x')===0,'Siege je Boss gezählt, Unbekanntes nicht')}

console.log('4) Dimensionsriss (Attrappe)');
const fx=vm.createContext({console,Math,Object,Float32Array,Float64Array,Int32Array,Uint32Array,FOES:undefined});
vm.runInContext(A+'\n;this.AETH=AETH',fx,{filename:'aether.js'});vm.runInContext(X+'\n;this.AEFX=AEFX',fx,{filename:'aetherfx.js'});const FX=fx.AEFX;
const MT={width:100};
function mkCanvas(){const c={calls:0,sv:0,rs:0};for(const k of ['beginPath','moveTo','lineTo','closePath','fill','stroke','arc','ellipse','drawImage','fillRect','fillText','strokeText','quadraticCurveTo','bezierCurveTo','translate','scale','rotate','clip','rect','setTransform','setLineDash','strokeRect'])c[k]=function(){c.calls++};
  c.save=function(){c.sv++};c.restore=function(){c.rs++};c.measureText=function(){return MT};return c}
const cv=mkCanvas();
function runGate(seed,dt,cb){FX.gateStart({seed,title:'ÄTHER',sub:'Test'});let fr=0;while(fr<4000){if(!FX.gateStep(dt))break;const c0=cv.calls;FX.gateDraw(cv,360,460,dt);fr++;if(cb)cb(FX.gateT(),FX.gatePhase(),cv.calls-c0)}return fr}
ok(FX.phaseOf(0)===1&&FX.phaseOf(.59)===1&&FX.phaseOf(.6)===2&&FX.phaseOf(1.79)===2&&FX.phaseOf(1.8)===3&&FX.phaseOf(2.69)===3,'Phasengrenzen: Bruch bis 0,6 s, Aufweiten bis 1,8 s, danach Impuls');
ok(FX.CFG.T>=2.5&&FX.CFG.T<=2.8&&FX.CFG.P1===.6&&FX.CFG.P2===1.8,'Gesamtdauer 2,5–2,8 s ('+FX.CFG.T+' s)');
{const seen={},calls={1:0,2:0,3:0},cnt={1:0,2:0,3:0};let last=0,mono=true,tEnd=0;
 const fr=runGate(6000,1/60,(t,p,k)=>{if(p<last)mono=false;last=p;tEnd=t;calls[p]+=k;cnt[p]++;for(const q of [.3,1.0,2.0])if(Math.abs(t-q)<.009)seen[q]=p});
 ok(seen[.3]===1&&seen[1]===2&&seen[2]===3&&mono,'Ablauf: bei 0,3 s Phase 1, bei 1,0 s Phase 2, bei 2,0 s Phase 3, nie rückwärts ('+JSON.stringify(seen)+')');
 ok(!FX.gateOn()&&Math.abs(FX.gateT()-FX.CFG.T)<1e-9&&fr>=155&&fr<=165,'endet von selbst nach 2,7 s ('+fr+' Bilder bei 60 Bildern/s)');
 ok(cnt[1]&&cnt[2]&&cnt[3]&&calls[1]/cnt[1]>20&&calls[2]/cnt[2]>calls[1]/cnt[1],'jede Phase zeichnet; das Aufweiten hat mehr Schichten als der Bruch ('+Math.round(calls[1]/cnt[1])+' → '+Math.round(calls[2]/cnt[2])+' → '+Math.round(calls[3]/cnt[3])+' Befehle je Bild)');
 ok(cv.sv===cv.rs,'Zeichenzustand ausgeglichen (save = restore: '+cv.sv+')');
 const c0=cv.calls;ok(FX.gateDraw(cv,360,460,1/60)===false&&cv.calls===c0,'nach dem Ende zeichnet der Riss nichts mehr');
 const st=FX.stats();ok(st.maxPn>0&&st.maxPn<=FX.CFG.PART&&st.pool===FX.CFG.PART,'Teilchen bleiben im festen Vorrat ('+st.maxPn+' ≤ '+FX.CFG.PART+')')}
{FX.gateStart({seed:6000});FX.gateStep(.3);FX.gateStep(.3);const before=FX.gateT();FX.gateStep(5);ok(Math.abs(FX.gateT()-before-FX.CFG.dtMax)<1e-9,'großer Zeitsprung (Pause) wird auf 0,05 s begrenzt');FX.gateStep(-1);FX.gateStep(NaN);ok(Math.abs(FX.gateT()-before-FX.CFG.dtMax)<1e-9,'ungültige Zeitschritte ändern nichts')}
{FX.gateStart({seed:6000});for(let i=0;i<30;i++){FX.gateStep(1/60);FX.gateDraw(cv,360,460,1/60)}
 const t0=FX.gateT();ok(FX.gateSkip()===true&&Math.abs(FX.gateT()-FX.CFG.skip)<1e-9&&FX.gatePhase()===3&&FX.gateOn(),'Antippen: springt aus '+t0.toFixed(2)+' s in die weiche Ausblendung (2,3 s, Phase 3)');
 let k=0;while(FX.gateStep(1/60)&&k<100){FX.gateDraw(cv,360,460,1/60);k++}ok(!FX.gateOn()&&k>=20&&k<=26,'danach blendet er in '+k+' Bildern sauber aus');
 FX.gateStart({seed:6000});FX.gateStep(.2);FX.gateSkip();ok(FX.gateSkip()===true&&!FX.gateOn()&&FX.stats().skips>=3,'zweites Antippen beendet sofort');ok(FX.gateSkip()===false,'Antippen ohne laufenden Riss tut nichts')}
{const snap=()=>Array.from(FX.BUF.XL).concat(Array.from(FX.BUF.YR)).map(v=>v.toFixed(3)).join();
 const at=seed=>{FX.gateStart({seed});for(let i=0;i<70;i++){FX.gateStep(1/60);FX.gateDraw(cv,360,460,1/60)}return snap()};
 const a=at(6000),b=at(6000),c=at(6060);ok(a===b&&a!==c,'derselbe Keim ergibt denselben Riss, ein anderer Keim einen anderen')}
{const keep=Object.keys(FX.BUF).map(k=>[k,FX.BUF[k],FX.BUF[k].length]);for(let i=0;i<5;i++)runGate(6000+i,1/45);FX.reset();
 ok(keep.every(([k,b,l])=>FX.BUF[k]===b&&b.length===l),'alle Puffer bleiben dieselben Typed Arrays mit fester Länge ('+keep.length+' Puffer)')}
{fx.GQ=2;runGate(6000,1/60);const lo=FX.stats();fx.GQ=0;ok(lo.low===1&&lo.maxPn<=Math.ceil(FX.CFG.PART*FX.CFG.lowK)+2,'Grafik „Sparsam“: weniger Teilchen ('+lo.maxPn+')')}
{/* Äther-Stöße und Boss-Zeichen */
 FX.reset();for(let i=0;i<9;i++)FX.burst(100+i,200,1,i%6);let act=0;for(let k=0;k<FX.CFG.BURST;k++)if(FX.BUF.BU[k*6+3]<FX.CFG.bdur)act++;
 ok(act===FX.CFG.BURST,'Äther-Stöße: feste 4 Plätze, der älteste wird überschrieben');let fr=0;while(FX.fxDraw(cv,1/60)&&fr<200)fr++;ok(fr>40&&fr<70,'Stöße laufen von selbst ab ('+fr+' Bilder)');
 const f={r:40,aeS:0,aeR:3,alpha:1,die:0};const c0=cv.calls;for(let s=0;s<6;s++){f.aeS=s;FX.mark(cv,f,180,300,1,1.5,0);FX.mark(cv,f,180,300,1,1.5,1)}ok(cv.calls>c0&&cv.sv===cv.rs,'Boss-Zeichen aller sechs Bosse (hinten und vorn), Zeichenzustand ausgeglichen');
 const c1=cv.calls;f.die=1;FX.mark(cv,f,180,300,1,1.5,1);ok(cv.calls===c1,'besiegter Boss: Zeichen ausgeblendet');
 const c2=cv.calls;FX.tint(cv,360,460,2);ok(cv.calls>c2&&cv.sv===cv.rs,'Äther-Tönung des Feldes')}

console.log('5) Speicher des Risses');
const v8=require('v8');v8.setFlagsFromString('--expose_gc');const gc=vm.runInNewContext('gc');
{const f={r:40,aeS:2,aeR:4,alpha:1,die:0};
 const frame=(dt)=>{FX.gateStep(dt);FX.gateDraw(cv,360,460,dt);FX.mark(cv,f,180,300,1,1,0);FX.mark(cv,f,180,300,1,1,1);FX.fxDraw(cv,dt);FX.tint(cv,360,460,1)};
 for(let i=0;i<8;i++){FX.gateStart({seed:6000+i});FX.burst(100,200,1,i%6);for(let k=0;k<170;k++)frame(1/60)}   /* Aufwärmen */
 gc();gc();const h0=process.memoryUsage().heapUsed;
 for(let i=0;i<60;i++){FX.gateStart({seed:7000+i});if(i%3===0)FX.burst(100,200,1,i%6);for(let k=0;k<170;k++)frame(1/60)}
 gc();gc();const h1=process.memoryUsage().heapUsed;
 ok(h1-h0<256*1024,'60 Risse nacheinander: kein Wachstum des Speichers ('+Math.round((h1-h0)/1024)+' KB)');info('60 Risse: '+Math.round((h1-h0)/1024)+' KB Unterschied nach dem Aufräumen');
 /* Zuteilung je Bild, gemessen mit der Stichprobe des V8-Profilers, nur Aufrufe aus aetherfx.js */
 const insp=require('inspector'),ss=new insp.Session();ss.connect();const post=(m,p)=>new Promise((res,rej)=>ss.post(m,p||{},(e,r)=>e?rej(e):res(r)));
 (async()=>{await post('HeapProfiler.enable');await post('HeapProfiler.startSampling',{samplingInterval:64,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true});
   let frames=0;for(let i=0;i<20;i++){FX.gateStart({seed:8000+i});for(let k=0;k<170;k++){frame(1/60);frames++}}
   const prof=await post('HeapProfiler.stopSampling');let fxb=0;const by={};(function w(nd){if(/aetherfx\.js$/.test(nd.callFrame.url)&&nd.selfSize){fxb+=nd.selfSize;by[nd.callFrame.functionName||'?']=(by[nd.callFrame.functionName||'?']||0)+nd.selfSize}for(const c of nd.children)w(c)})(prof.profile.head);
   ss.disconnect();const per=fxb/frames;
   /* Mit der Attrappe sind die Zeichenbefehle JS-Funktionen: V8 verpackt jede übergebene Kommazahl (≈ 12–16 Byte), das ist kein Objekt (§36).
      Die Grenze ist das Budget eines ganzen Kampfbilds aus tests/frame-loop.js; Objekte, Listen und Texte verbietet die Quelltext-Prüfung oben. */
   info('Attrappe, nach dem Aufwärmen: '+(per/1024).toFixed(1)+' KB je Bild');
   ok(per<40*1024,'Zuteilung im Bildtakt aus aetherfx.js nach dem Aufwärmen: '+(per/1024).toFixed(1)+' KB je Bild (Riss, Zeichen, Stöße, Tönung; nur Verpacken von Kommazahlen, Grenze 40 KB)'+(per>=40*1024?' '+JSON.stringify(by):''));
   {const fr2=[];for(let r=0;r<3;r++){gc();const a=process.memoryUsage().heapUsed;FX.gateStart({seed:9000+r});for(let k=0;k<170;k++)frame(1/60);gc();fr2.push(process.memoryUsage().heapUsed-a)}
    ok(fr2.every(v=>v<64*1024),'nach jedem Riss bleibt nichts zurück ('+fr2.map(v=>Math.round(v/1024)+' KB').join(', ')+')')}
   if(PORT)await browser();else done()})().catch(e=>{console.log('FEHLER in der Messung:',e.message);bad++;done()})}

function done(){console.log(`\nÄther ab Ebene 6000: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}

/* ---------------- Browser ---------------- */
async function browser(){const {chromium}=require('playwright');const b=await chromium.launch();
  const TUT={tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1};
  async function page(pre){const c=await b.newContext({viewport:{width:360,height:640}}),pg=await c.newPage();pg.errs=[];
    pg.on('pageerror',x=>pg.errs.push(x.message));pg.on('console',m=>{if(m.type()==='error')pg.errs.push(m.text())});
    if(pre)await pg.addInitScript(pre);
    await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(1800);
    await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(250);
    await pg.evaluate(t=>{const S=__ae.save;S.tut=Object.assign(S.tut||{},t);S.seen=S.seen||{};S.seen['r0.in']=1;S.opt.auto=0;S.opt.spd=1;closeModal()},TUT);return pg}
  const pg=await page();
  console.log('6) Tor beim Betreten (Browser, 360×640)');
  await pg.evaluate(()=>{const T=__ae.save.twr;T.best=5999;delete T.ae;goView('vAdv');openTower()});await pg.waitForTimeout(300);
  {const t=await pg.evaluate(()=>({cls:document.getElementById('vTower').className,lv:document.querySelector('#vTower .twlv').innerText}));
   ok(/\bae\b/.test(t.cls)&&/ÄTHER/.test(t.lv)&&/KREIS I/.test(t.lv),'Turm-Ansicht bei Bestwert 5999: Äther-Kennzeichnung und Kreis I ('+t.lv.replace(/\n/g,' | ')+')')}
  await pg.evaluate(()=>{window.__g=[];window.__t0=performance.now();document.querySelector('[data-tv="start"]').click();
    (function rec(){if(!window.__g)return;const s=AEFX.stats();window.__g.push([performance.now()-window.__t0,s.on,s.phase,phase]);if(window.__g.length<600)requestAnimationFrame(rec)})()});
  await pg.waitForTimeout(150);
  {const r=await pg.evaluate(()=>({on:AEFX.gateOn(),phase,ae:document.getElementById('vBattle').classList.contains('ae'),twF:sd.twF,gate:!!sd.aeGate,title:document.getElementById('stName').textContent,sv:JSON.parse(localStorage.getItem(SKEY)).twr.ae}));
   ok(r.on&&r.phase==='busy'&&r.ae&&r.twF===6000&&r.gate,'Start auf Etage 6000: Riss läuft, Kampf wartet (busy), Kampfleiste im Äther-Stil');
   ok(r.sv&&r.sv.gate===1,'erstes Tor wird im Spielstand vermerkt (gate 1)')}
  await pg.waitForTimeout(3300);
  {const g=await pg.evaluate(()=>{const r=window.__g;window.__g=null;return r});const at=ms=>{let p=0;for(const x of g)if(x[0]<=ms&&x[1])p=x[2];return p};
   const end=g.find(x=>!x[1]);const ph=[at(300),at(1000),at(2000)];
   ok(ph[0]===1&&ph[1]===2&&ph[2]===3,'Echtzeit: Phase 1 bei 0,3 s, Phase 2 bei 1,0 s, Phase 3 bei 2,0 s ('+ph+')');
   ok(end&&end[0]>=2450&&end[0]<=3600,'Riss endet nach '+(end?Math.round(end[0]):'?')+' ms (Soll 2,7 s)');
   ok(await pg.evaluate(()=>phase==='player'&&!sd.aeG&&!AEFX.gateOn()),'danach ist der Spieler am Zug');
   ok(await pg.evaluate(()=>/Äther/.test(document.getElementById('banner').textContent)),'Banner nach dem Riss: '+await pg.evaluate(()=>document.getElementById('banner').textContent))}
  console.log('7) Abkürzen, Flucht und Tor-Regeln');
  await pg.evaluate(()=>{closeModal();__ae.save.twr.best=6020;runTower(6011)});await pg.waitForTimeout(250);
  {const a=await pg.evaluate(()=>({on:AEFX.gateOn(),t:AEFX.gateT(),sub:sd.aeGate&&sd.aeGate.sub}));ok(a.on&&/Kreis I/.test(a.sub||''),'neuer Einstieg auf 6011: Tor mit Kreis-Untertitel („'+a.sub+'“)');
   const bar=await pg.evaluate(()=>{const e=document.getElementById('bAuto'),r=e.getBoundingClientRect(),h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return h===e||e.contains(h)});ok(bar,'Kopfleiste bleibt während des Risses bedienbar (Auto-Knopf frei)');
   await pg.click('#bAuto');await pg.click('#bAuto');ok(await pg.evaluate(()=>AEFX.gateOn()&&AEFX.gateT()<2.3),'Tippen auf die Kopfleiste kürzt den Riss nicht ab');
   await pg.mouse.click(180,300);const s1=await pg.evaluate(()=>({on:AEFX.gateOn(),t:AEFX.gateT(),ph:AEFX.gatePhase()}));ok(s1.on&&s1.t>=2.3&&s1.ph===3,'Antippen des Feldes: weiche Ausblendung (t='+s1.t.toFixed(2)+')');
   await pg.mouse.click(180,300);await pg.waitForTimeout(80);ok(await pg.evaluate(()=>!AEFX.gateOn()&&!sd.aeG&&phase==='player'),'zweites Antippen: Riss vorbei, Spieler am Zug')}
  const gateOf=async fn=>{await pg.evaluate(fn);await pg.waitForTimeout(120);return pg.evaluate(()=>({on:AEFX.gateOn(),aeG:sd.aeG|0,F:sd.twF}))};
  ok(!(await gateOf(()=>{closeModal();runTower(6011,true)})).on,'„Nochmal“/„Erneut“ auf derselben Etage: kein Tor');
  ok(!(await gateOf(()=>{closeModal();runTower(6012,true)})).on,'„Nächste Etage“ innerhalb des Äthers: kein Tor');
  ok(!(await gateOf(()=>{closeModal();runTower(6021,false,6020)})).on,'Checkpoint „Weiter“ (6020 → 6021): kein Tor');
  {await pg.evaluate(()=>{closeModal();runTower(5999,true)});await pg.waitForTimeout(100);const r=await gateOf(()=>{closeModal();runTower(6000,true)});ok(r.on&&r.F===6000,'Schritt 5999 → 6000 („Nächste Etage“): Tor öffnet sich')}
  {await pg.evaluate(()=>{AEFX.gateSkip();AEFX.gateSkip()});await pg.waitForTimeout(100);
   await pg.evaluate(()=>{closeModal();runTower(6011)});await pg.waitForTimeout(150);await pg.click('#flee');await pg.waitForTimeout(250);
   const f=await pg.evaluate(()=>({modal:!document.getElementById('modal').hidden&&/Flucht\?/.test(document.getElementById('sheet').textContent),on:AEFX.gateOn()}));ok(f.modal,'Flucht während des Risses bleibt möglich (Dialog „Flucht?“ erscheint)');
   await pg.evaluate(()=>{closeModal();AEFX.gateSkip();AEFX.gateSkip()});await pg.waitForTimeout(100)}
  console.log('8) Boss-Riege im Kampf');
  await pg.evaluate(()=>{window.__sb=startBattle;startBattle=d=>{d.waves=[d.waves[d.waves.length-1]];window.__sb(d)}});
  const seenK=[];
  for(let i=0;i<7;i++){const F=6000+i*10;
    const r=await pg.evaluate(F=>{closeModal();__ae.save.twr.best=Math.max(__ae.save.twr.best,F);runTower(F,true);AEFX.gateSkip();AEFX.gateSkip();const f=foes.find(x=>x.boss);
      return f&&{type:f.type,ae:f.ae,aeN:f.aeN,r:f.aeR,named:!!f.named,alias:!!f.__aeb&&f.__aeb.__of===f}},F);
    await pg.waitForTimeout(420);
    const bb=await pg.evaluate(()=>{const row=document.querySelector('#bossBar .bb.on');const nm=row&&row.querySelector('.bbn');return{on:document.getElementById('bossBar').classList.contains('on'),ae:!!row&&row.classList.contains('ae'),nm:nm&&nm.textContent,cut:nm?nm.scrollWidth>nm.clientWidth+1:true}});
    ok(r&&r.ae===1&&/^ae_/.test(r.type)&&r.alias&&!r.named&&r.r===(i<6?1:2),'Etage '+F+': '+(r&&r.aeN)+' (Kreis '+(r&&r.r)+', Körper-Verweis vorbereitet)');
    ok(bb.on&&bb.ae&&bb.nm===(r&&r.aeN)&&!bb.cut,'Boss-Leiste Etage '+F+': Äther-Zeile mit Name und Titel, nicht abgeschnitten');
    if(r)seenK.push(r.type)}
  ok(new Set(seenK.slice(0,6)).size===6&&seenK[6]===seenK[0],'sechs verschiedene Bosse, auf 6060 beginnt die Riege von vorn (Kreis II)');
  console.log('9) Phasen-Angriff, Phasenwacht und Ankündigung');
  {const r=await pg.evaluate(async()=>{closeModal();runTower(6010,true);AEFX.gateSkip();AEFX.gateSkip();await new Promise(z=>setTimeout(z,300));
     const hit=async(pw)=>{makeHeroes();const f=foes.find(x=>x.boss);f.hp=f.mhp;heroes.forEach(h=>{h.dead=false;h.mhp=1e9;h.hp=1e9;h.eva=0;h.st={};h.guard=0;h.pw=pw;h.gauge=100});
       const r0=Math.random;Math.random=()=>.01;try{await bossPhase(f,0)}finally{Math.random=r0}return{d:1e9-heroes[0].hp,st:heroes[0].st.brand|0,aeP:f.aeP,k:f.aeK}};
     const a=await hit(0),b=await hit(.25);return{a,b}});
   ok(r.a.k==='ae_kosmarr'&&r.a.d>0&&Math.abs(r.b.d/r.a.d-.75)<.03,'Phasen-Angriff eines Äther-Bosses: mit Phasenwacht ≈ 75 % Schaden ('+(r.b.d/r.a.d).toFixed(3)+')');
   ok(r.a.st===2&&r.b.st===1,'Äther-Zusatz (Sternenglut): 2 Runden, mit Phasenwacht 1 Runde ('+r.a.st+' / '+r.b.st+')')}
  {const r=await pg.evaluate(async()=>{closeModal();runTower(6030,true);AEFX.gateSkip();AEFX.gateSkip();await new Promise(z=>setTimeout(z,300));
     const run=async(pw)=>{makeHeroes();const f=foes.find(x=>x.boss);f.hp=f.mhp;heroes.forEach(h=>{h.dead=false;h.mhp=1e9;h.hp=1e9;h.eva=0;h.st={};h.guard=0;h.pw=pw;h.gauge=100});
       const r0=Math.random;Math.random=()=>.01;try{await bossPhase(f,1)}finally{Math.random=r0}return heroes[0].gauge};
     return{a:await run(0),b:await run(.25),k:foes.find(x=>x.boss).aeK}});
   ok(r.k==='ae_chronyx'&&r.a<100&&r.b>=r.a,'Zeitbruch nimmt zusätzlich Kunstleiste, mit Phasenwacht weniger ('+r.a+' / '+r.b+')')}
  {const r=await pg.evaluate(async()=>{closeModal();runTower(6000,true);AEFX.gateSkip();AEFX.gateSkip();await new Promise(z=>setTimeout(z,400));
     phase='player';const f=foes.find(x=>x.boss);f.hp=Math.round(f.mhp*.7);await new Promise(z=>setTimeout(z,250));
     const a={phW:f.phW|0,ph:f.ph|0,txt:fx.filter(o=>o.txt&&o.txt.indexOf('⚠')===0).map(o=>o.txt)};await new Promise(z=>setTimeout(z,250));a.n2=fx.filter(o=>o.txt&&o.txt.indexOf('⚠')===0).length;return a});
   ok(r.phW===1&&r.ph===0&&r.txt.length===1&&r.txt[0]==='⚠ Fadenbruch','Ankündigung beim Überschreiten von 75 %, bevor der Boss am Zug ist („'+r.txt+'“)');ok(r.n2<=1,'Ankündigung nur einmal je Schwelle')}
  console.log('10) Layout bei 360×640');
  await pg.evaluate(()=>{startBattle=window.__sb;closeModal()});
  for(const [best,buf] of [[5995,{}],[5999,{}],[6003,{gold:100,aether:35,glimmer:75,wut:25}],[6059,{}],[6000,{}],[6009,{}],[6014,{}],[6123,{}],[12344,{}],[6099999,{}]]){
    const r=await pg.evaluate(([best,buf])=>{const n0=Date.now(),B={};for(const k in buf)B[k]={p:buf[k],u:n0+600000};const T=__ae.save.twr;T.best=best;T.buf=B;goView('vAdv');openTower();
      const v=document.getElementById('vTower'),nav=document.getElementById('nav').getBoundingClientRect(),bad=[];
      for(const e of v.querySelectorAll('button')){const q=e.getBoundingClientRect();if(!q.width)continue;const h=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);
        if(!(h===e||e.contains(h))||q.bottom>nav.top+.5||q.left<0||q.right>innerWidth)bad.push(e.textContent.trim())}
      const lv=v.querySelector('.twlv').getBoundingClientRect(),ov=[...v.querySelectorAll('.twbuf li')].some(c=>{const q=c.getBoundingClientRect();return q.right>lv.left&&q.left<lv.right&&q.bottom>lv.top&&q.top<lv.bottom});
      const clip=[...v.querySelectorAll('.twprev b,.twprev span,.twprev small,.twlv,.twae')].filter(e=>e.scrollWidth>e.clientWidth+1).length;
      return{bad,ov,clip,sw:document.documentElement.scrollWidth}},[best,buf]);
    ok(!r.bad.length&&!r.ov&&!r.clip&&r.sw<=360,'Turm-Ansicht (Bestwert '+best+', '+Object.keys(buf).length+' Buffs): alle Knöpfe frei über der Navigation, nichts überlappt oder abgeschnitten'+(r.bad.length?' ['+r.bad.join('|')+']':''))}
  console.log('10b) Anzeige „Äther Ebene“ statt Etagennummer (360×640)');
  for(const [best,hs,nxt,boss] of [[5999,/^Highscore: Etage 5\.999/,/Äther-Tor · Boss/,/Nächster Äther-Boss: Kosmarr · Ebene 1$/],[6000,/Highscore: Äther-Tor · Boss/,/Äther Ebene 1 · 1\/10/,/Nächster Äther-Boss: Kosmarr · Ebene 1$/],
      [6009,/Highscore: Äther Ebene 1 · 9\/10/,/Äther Ebene 1 · Boss/,/Nächster Äther-Boss: Umbrael · Ebene 2$/],[6010,/Highscore: Äther Ebene 1 · Boss/,/Äther Ebene 2 · 1\/10/,/Nächster Äther-Boss: Umbrael · Ebene 2$/],
      [6014,/Highscore: Äther Ebene 2 · 4\/10/,/Äther Ebene 2 · 5\/10[\s\S]*Wächter/,/Nächster Äther-Boss: Umbrael · Ebene 2$/],[12344,/Highscore: Äther Ebene 635\s/,/Äther Ebene 635 · 5\/10/,/Nächster Äther-Boss: Solvarion · Ebene 635$/]]){
    const r=await pg.evaluate(b=>{const T=__ae.save.twr;T.best=b;T.buf={};goView('vAdv');openTower();const v=document.getElementById('vTower'),q=s=>(v.querySelector(s)||{innerText:''}).innerText.replace(/\s*\n\s*/g,' ');
      const clip=[...v.querySelectorAll('.twprev b,.twprev span,.twprev small,.twhs span,.twlv,.twae,.twstart .btn')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent.trim().slice(0,30));
      return{hs:q('.twhs'),pv:v.querySelector('.twprev').innerText.replace(/\s*\n\s*/g,' | '),pvB:q('.twprev small'),all:v.innerText,go:q('.twgo'),clip}},best);
    ok(hs.test(r.hs)&&nxt.test(r.pv)&&boss.test(r.pvB),'Bestwert '+best+': Highscore „'+r.hs.split(' ◆')[0]+'“, Vorschau „'+r.pv.split(' | ')[0]+'“, „'+r.pvB+'“');
    ok(best<6000?true:!/\b[6-9]\d{3}\b|\b\d{5,}\b/.test(r.all.replace(/\d+\.\d{3}/g,'')),'Bestwert '+best+': keine Etagennummer ab 6000 in der Turm-Ansicht ('+r.go+')');
    ok(!r.clip.length,'Bestwert '+best+': kein Text abgeschnitten'+(r.clip.length?' ['+r.clip.join('|')+']':''))}
  {const r=await pg.evaluate(()=>{const T=__ae.save.twr;T.best=6014;T.cp=6010;T.ms={};for(let F=10;F<=6000;F+=10)T.ms[F]=1;goView('vAdv');openTower();const v=document.getElementById('vTower');
     const a=v.querySelector('[data-tv="ms"]').textContent;v.querySelector('[data-tv="ms"]').click();const m=document.getElementById('sheet').innerText;closeModal();
     v.querySelector('[data-tv="rank"]').click();const k=document.getElementById('sheet').innerText;closeModal();
     const chips=[...v.querySelectorAll('.twstart .btn')].map(e=>e.textContent.trim());return{a,m,k,chips}});
   ok(/Äther Ebene 1\s+15★[\s\S]*abholbar/.test(r.m)&&/Äther Ebene 2\s/.test(r.m)&&/Äther-Tor\s/.test(r.m)&&!/\b60[0-9]0\b/.test(r.m.replace(/\d+\.\d{3}/g,'')),'Belohnungen: Meilensteine als „Äther Ebene k“ statt Etage 6010 … ('+r.a.replace(/\s+/g,' ')+')');
   ok(/Höchste Etage[\s\S]*Äther Ebene 2 · 4\/10/.test(r.k)&&/Letzter Checkpoint[\s\S]*Äther Ebene 1 · Boss/.test(r.k),'Rangliste: Höchste Etage und Checkpoint als Ebene');
   ok(r.chips.length>0&&r.chips.every(c=>!/\b[6-9]\d{3}\b/.test(c)),'Einstiegsknöpfe ohne Etagennummer ('+r.chips.join(' | ')+')')}
  {await pg.evaluate(()=>{const n0=Date.now();__ae.save.twr.buf={gold:{p:100,u:n0+600000},aether:{p:35,u:n0+600000},glimmer:{p:75,u:n0+600000},wut:{p:25,u:n0+600000}};
     window.__sb=startBattle;startBattle=d=>{d.waves=[d.waves[d.waves.length-1]];window.__sb(d)};runTower(6050,true);AEFX.gateSkip();AEFX.gateSkip();TSOFX.refresh()});await pg.waitForTimeout(500);
   const r=await pg.evaluate(()=>{const rows=[...document.querySelectorAll('#bossBar .bb.on')].map(x=>x.getBoundingClientRect()),rb=Math.max(...rows.map(q=>q.bottom)),th=document.getElementById('tsoHud'),t=th.getBoundingClientRect(),w=document.getElementById('wave'),fl=document.getElementById('flee');
     return{rows:rows.length,rb,tt:t.top,hid:th.hidden,wv:w.scrollWidth<=w.clientWidth+1,fl:fl.scrollWidth<=fl.clientWidth+1,wvTxt:w.textContent}});
   ok(r.rows===1&&!r.hid&&r.tt>=r.rb,'Boss-Leiste und Sonder-Buffs überlappen nicht (Leiste bis '+Math.round(r.rb)+' px, Buffs ab '+Math.round(r.tt)+' px)');
   ok(r.wv&&r.fl,'Kampfleiste: „'+r.wvTxt+'“ und „Flucht“ passen in ihre Felder');
   const m=await pg.evaluate(async()=>{startBattle=window.__sb;closeModal();runTower(10,true);await new Promise(z=>setTimeout(z,300));const out=[];
     for(let n=2;n<=3;n++){while(foes.length<n)foes.push(Object.assign({},foes[0]));foes.forEach((f,i)=>{f.boss=i<n?1:0});TSOFX.refresh();await new Promise(z=>setTimeout(z,450));
       const rows=[...document.querySelectorAll('#bossBar .bb.on')].map(x=>x.getBoundingClientRect().bottom),t=document.getElementById('tsoHud').getBoundingClientRect().top;out.push([rows.length,Math.round(Math.max(...rows)),Math.round(t),foes.length,sd.twF])}return out});
   ok(m.every(([n,rb,tt],i)=>n===i+2&&tt>=rb),'Sonder-Buffs rücken auch unter zwei und drei Boss-Zeilen (F'+m[0][4]+' foes '+m[0][3]+': '+m.map(x=>x[0]+' Zeilen bis '+x[1]+' px, Buffs ab '+x[2]+' px').join('; ')+')');
   await pg.evaluate(()=>{__ae.save.twr.buf={};closeModal()})}
  {/* Riss überdeckt keine Knöpfe: Kopfleiste und Heldenkarten liegen außerhalb der Zeichenfläche */
   await pg.evaluate(()=>{closeModal();runTower(6011)});await pg.waitForTimeout(500);
   const r=await pg.evaluate(()=>{const ids=['flee','bAuto','bSpd'],out=[];for(const id of ids){const e=document.getElementById(id),q=e.getBoundingClientRect(),h=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);out.push(h===e||e.contains(h))}
     const c=document.querySelector('#party .card'),q=c.getBoundingClientRect(),h=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2),cv=document.getElementById('cv').getBoundingClientRect(),bar=document.querySelector('.bbar').getBoundingClientRect();
     return{out,card:h===c||c.contains(h),on:AEFX.gateOn(),cvTop:cv.top,barB:bar.bottom,cvB:cv.bottom,cardT:q.top}});
   ok(r.on&&r.out.every(Boolean)&&r.card,'während des Risses: Flucht, Auto, Tempo und Heldenkarten bleiben frei');ok(r.cvTop>=r.barB-1&&r.cvB<=r.cardT+1,'der Riss wird nur im Kampffeld gezeichnet (zwischen Kopfleiste und Karten)');
   await pg.evaluate(()=>{AEFX.gateSkip();AEFX.gateSkip()})}
  console.log('11) Speicher im echten Kampf');
  {const cdp=await pg.context().newCDPSession(pg);await cdp.send('HeapProfiler.enable');
   /* Mindestens zwei volle Risse und 420 Bilder zum Aufwärmen (V8 übersetzt den Zeichner erst nach einigen hundert Bildern), dann wird ein weiterer gemessen. Im ersten, noch nicht
      übersetzten Durchlauf verpackt V8 jede Kommazahl (bis etwa 75 KB je Bild, kurzlebig); das ist kein Objekt aus dem Code (§36, §91). */
   const full=async()=>{await pg.evaluate(()=>{closeModal();runTower(6011);window.__fc=0;(function t(){window.__fc++;if(AEFX.gateOn())requestAnimationFrame(t)})()});await pg.waitForTimeout(60)};
   let warm=0,wn=0;while(wn<4&&(wn<2||warm<420)){await full();await pg.waitForFunction(()=>!AEFX.gateOn(),null,{timeout:8000});warm+=await pg.evaluate(()=>window.__fc);wn++}   /* langsame Rechner: nach Bildern, nicht nach Durchläufen */
   await full();
   await cdp.send('HeapProfiler.startSampling',{samplingInterval:256,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true});
   await pg.waitForTimeout(2300);const prof=await cdp.send('HeapProfiler.stopSampling');const fr=await pg.evaluate(()=>window.__fc);
   let fxb=0;(function w(nd){if(/aetherfx\.js/.test(nd.callFrame.url))fxb+=nd.selfSize;for(const c of nd.children)w(c)})(prof.profile.head);
   info('echter Kampf, nach '+wn+' Rissen ('+warm+' Bilder) Aufwärmen: '+(fxb/Math.max(1,fr)/1024).toFixed(2)+' KB je Bild aus aetherfx.js, '+fr+' Bilder');
   ok(fr>30&&fxb/fr<16*1024,'Riss im echten Kampf (aufgewärmt): '+(fxb/Math.max(1,fr)/1024).toFixed(2)+' KB je Bild aus aetherfx.js über '+fr+' Bilder (Grenze 16 KB, nur Verpacken von Kommazahlen durch V8, §36)');
   await pg.waitForFunction(()=>!AEFX.gateOn(),null,{timeout:8000});
   await cdp.send('HeapProfiler.collectGarbage');const u0=(await cdp.send('Runtime.getHeapUsage')).usedSize;
   for(let i=0;i<12;i++){await pg.evaluate(i=>{closeModal();runTower(6011+(i%5));},i);await pg.waitForTimeout(180);await pg.evaluate(()=>{AEFX.gateSkip();AEFX.gateSkip()})}
   await pg.waitForTimeout(300);await cdp.send('HeapProfiler.collectGarbage');const u1=(await cdp.send('Runtime.getHeapUsage')).usedSize;
   info('zwölf Kämpfe: '+Math.round((u1-u0)/1024)+' KB Unterschied');
   ok(u1-u0<3*1024*1024,'zwölf Äther-Kämpfe mit Riss nacheinander: Speicher stabil ('+Math.round((u1-u0)/1024)+' KB)')}
  console.log('12) Alter Spielstand');
  {const raw=await pg.evaluate(()=>{const s=JSON.parse(JSON.stringify(__ae.save));s.twr={best:6123,ms:{},tsp:4,dn:2,runs:3};return JSON.stringify(s)});
   const p2=await page(`try{if(!sessionStorage.getItem('aeOld')){localStorage.setItem('aetherklingen-v2',${JSON.stringify(raw)});sessionStorage.setItem('aeOld','1')}}catch(e){}`);
   const r=await p2.evaluate(()=>{goView('vAdv');openTower();return{ae:JSON.stringify(__ae.save.twr.ae),best:__ae.save.twr.best,cls:document.getElementById('vTower').className,lv:document.querySelector('#vTower .twlv').innerText}});
   ok(r.ae==='{"gate":0,"k":{}}'&&r.best===6123,'Spielstand ohne Äther-Feld (Bestwert 6123): lädt mit sicheren Standardwerten, Bestwert bleibt');
   ok(/\bae\b/.test(r.cls)&&!/NaN|undefined/.test(r.lv),'Turm-Ansicht zeigt den Äther ohne Fehlwerte ('+r.lv.replace(/\n/g,' | ')+')');
   const raw2=raw.replace('"twr":{','"twr":{"ae":"kaputt",');
   const p3=await page(`try{if(!sessionStorage.getItem('aeOld2')){localStorage.setItem('aetherklingen-v2',${JSON.stringify(raw2)});sessionStorage.setItem('aeOld2','1')}}catch(e){}`);
   ok(await p3.evaluate(()=>JSON.stringify(__ae.save.twr.ae)==='{"gate":0,"k":{}}'),'kaputtes Äther-Feld im Spielstand wird beim Laden repariert');
   ok(!p2.errs.length&&!p3.errs.length,'alte Spielstände ohne Konsolenfehler'+(p2.errs.concat(p3.errs).length?': '+p2.errs.concat(p3.errs).slice(0,3).join(' | '):''))}
  ok(!pg.errs.length,'keine Konsolenfehler im Browser'+(pg.errs.length?': '+pg.errs.slice(0,3).join(' | '):''));
  await b.close();done()}
