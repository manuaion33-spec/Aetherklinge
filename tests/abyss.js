/* Tests für die Klasse Abyss-Magier (ab Patch 4.44): 10. Rolle mit 4 Helden (ids 36–39), Waffe „Riss-Fokus“ (rissfokus), Raumriss (riss, Markierung ohne DoT),
   Baustein pop (Riss aufreißen: Zusatzschlag, optional Folgezustand), Leerensog (sog: Gegner verursachen weniger Schaden), Ultra-Bonus (gedeckelt),
   Anführer, Passiv, Anzeige, Sprites (zur Laufzeit abgeleitet, HSDX in abysprites.js, keine neuen Bilddateien), Stufen-Glanz-Klasse „Dimensionsbruch“.
   Aufruf: node tests/abyss.js <www-Ordner> [Port]   – ohne Port nur Daten und Quelltext, mit Port (Playwright, 360×640) auch Bilder und echte Kämpfe. */
const fs=require('fs'),vm=require('vm'),path=require('path'),cp=require('child_process');
const {loadGame}=require('./lib/helfer');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3];
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:'"\\])\/\/[^\n]*/g,'$1');
const X=loadGame(dir,['data.js','abilities.js','rates.js','sonder.js','modes.js','roster.js','heldsprites.js','abysprites.js','statusview.js'],
  ['HEROES','RST','ABIL','HSD','HSDX','WEAP','WEAP0','WK','ROLE','ROLEN','SV','MODES','gatePool']);
const {HEROES:H,RST,ABIL,HSD,HSDX,WEAP,WEAP0,WK,ROLE,ROLEN,SV,MODES,gatePool}=X;
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const AB=H.filter(h=>h.role==='aby'),by=nm=>H.find(h=>h.name===nm);
const PN=['Riss-Sturm','Leerenstrudel','Leerenkollaps','Splitterhagel'];

console.log('1) Rolle, Helden, Waffe');
ok(AB.length===4&&AB.every((h,i)=>h.id===36+i),'genau 4 Abyss-Magier, ids 36–39');
ok(H.length===47&&H.filter(h=>!h.cat).length===46&&RST.GROUPS.length===10&&RST.GROUPS.every(g=>H.filter(h=>h.role===g.role&&!h.cat).length>=4),'47 Helden (46 regulär + Turm-Held Jin, §110) in 10 Rollen zu mindestens 4');
{const g=RST.GROUPS[9];ok(g&&g.k==='abyss'&&g.role==='aby'&&g.kurz==='Abyss'&&g.ws.length===1&&g.ws[0]==='rissfokus'&&g.d==='Riss-Fokus'&&/Abyss-Magier/.test(g.n),'10. Rolle „Abyss-Magier“ (RST.GROUPS[9])');
 ok(AB.every(h=>RST.groupOf(h)===g&&h.grp==='abyss'),'groupOf/grp stimmen für alle vier')}
ok(['Zerath','Kassia','Brontis','Ysolde'].every((nm,i)=>AB[i].name===nm),'Namen: Zerath, Kassia, Brontis, Ysolde');
ok(AB.map(h=>h.el).join()==='aether,zeit,erde,sturm'&&new Set(AB.map(h=>h.el)).size===4,'vier verschiedene Elemente (Aether, Zeit, Erde, Sturm)');
ok(!AB.some(h=>h.el==='schatten'),'kein Schatten-Element (dessen Elementstatus ist der Fluch: Abyss legt keine Flüche)');
ok(AB.map(h=>h.art.t).join()==='aoe,aoe,single,multi','Kunstarten: Fläche, Fläche, Einzel, Mehrfach');
ok(WEAP0.length===13&&!WEAP0.some(w=>w.k==='rissfokus'),'WEAP0 bleibt bei den 13 Ur-Waffen (alte Spielstände gleich)');
{const i=WEAP.findIndex(w=>w.k==='rissfokus'),w=WEAP[i];ok(WEAP.length===33&&i>12&&i===WEAP.findIndex(w=>w.k==='doppelaxt')+1,'Riss-Fokus steht in WEAP nach dem Schnappschuss, direkt nach den Doppeläxten (Index '+i+', Länge '+WEAP.length+')');
 ok(w&&w.n==='Riss-Fokus'&&w.role==='aby'&&w.art==='aoe'&&w.an==='raumriss'&&WK.rissfokus===w,'Waffendaten: Riss-Fokus, Rolle aby, Kunstart aoe')}
ok(AB.every(h=>h.w==='rissfokus')&&!H.some(h=>h.role!=='aby'&&h.w==='rissfokus'),'Riss-Fokus trägt nur der Abyss-Magier');
ok(JSON.stringify(RST.BASE.aby)===JSON.stringify([410,92,20,.14]),'Grundwerte RST.BASE.aby = 410 HP / 92 Ang / 20 Ver / 14 % Krit');
ok(JSON.stringify(ROLE.aby)===JSON.stringify([.85,1.2,.8])&&ROLEN.aby==='Abyss-Magier','ROLE/ROLEN eingetragen');
ok(/aby:'Abyss-Magier'/.test(rd('abilities.js'))&&/zusätzlich für Abyss-Magier/.test(ABIL.leadText(AB[0])),'ROLE_N.aby = „Abyss-Magier“ (in der Anführer-Anzeige)');

console.log('2) Muster und Bausteine (nur über spec.pat)');
ok(AB.every((h,i)=>ABIL.patOf(h)&&ABIL.patOf(h).n===PN[i]),'Muster: '+AB.map(h=>ABIL.patOf(h).n).join(', '));
ok(!Object.values(ABIL.PAT).some(l=>l.some(p=>PN.includes(p.n))),'die vier Muster stehen nicht in ABIL.PAT (Zufallswahl)');
{const A=rd('abilities.js'),i0=A.indexOf('PATX.single.push({n:\'Leerenkollaps\''),i1=A.indexOf('Object.values(PATX)',i0),sec=i0>0?A.slice(i0,i1):'';
 ok(PN.every(nm=>sec.includes("n:'"+nm+"'"))&&(sec.match(/\.push\(/g)||[]).length===(sec.match(/PATX\.(aoe|single|multi)\.push\(/g)||[]).length,'die vier Muster stehen in PATX (nur über spec.pat erreichbar)')}
ok(H.filter(h=>h.role!=='aby').every(h=>!PN.includes((ABIL.patOf(h)||{}).n)),'kein anderer Held bekommt ein Abyss-Muster');
{let hit=0;for(const t of['aoe','single','multi'])for(let id=0;id<600;id++){const p=ABIL.patOf({id:5000+id,art:{t}});if(p&&PN.includes(p.n))hit++}ok(hit===0,'Zufallswahl (mixId) erreicht die Abyss-Muster nie (1800 Proben, '+hit+' Treffer)')}
for(const h of AB){const S=ABIL.stepsOf(h),all=[...S.steps,...S.extra];
  ok(all.some(s=>s.op==='pop'||(s.op==='status'&&(s.k==='riss'||s.k==='sog'))),h.name+': Kunst nutzt pop oder Raumriss/Leerensog');
  ok(!all.some(s=>s.op==='curse'||s.op==='heal'||(s.op==='status'&&['brand','gift','seuche','blut','fluch'].includes(s.k))),h.name+': keine Flüche, keine DoTs, keine Heilung');
  ok(S.bonus.some(b=>b.if&&(b.if.foeSt==='riss'||b.if.foeSt==='sog')),h.name+': Kunst-Bonus auf Ziele mit Raumriss/Leerensog');
  ok(ABIL.isShow(h)&&S.pat&&S.pat.n===ABIL.patOf(h).n,h.name+': Fähigkeit über SPECS angemeldet (Show-Spec)')}
{const s=(nm)=>[...ABIL.stepsOf(by(nm)).steps,...ABIL.stepsOf(by(nm)).extra];
 ok(s('Zerath').findIndex(t=>t.op==='pop')<s('Zerath').findIndex(t=>t.op==='status'&&t.k==='riss')&&s('Zerath').some(t=>t.op==='status'&&t.to==='foeAll'),'Zerath: Risse bersten zuerst, dann neue Risse auf allen Gegnern');
 ok(s('Kassia').some(t=>t.op==='status'&&t.k==='sog'&&t.to==='foeAll')&&s('Kassia').some(t=>t.op==='pop'),'Kassia: Leerensog auf alle Gegner, Risse bersten');
 ok(s('Brontis').some(t=>t.op==='pop'&&t.then&&t.then.k==='brk'&&t.then.n>0),'Brontis: Aufreißen bricht die Rüstung (then brk)');
 ok(s('Ysolde').some(t=>t.op==='status'&&t.k==='riss')&&s('Ysolde').some(t=>t.op==='pop'),'Ysolde: Riss auf den schwächsten Gegner, Twist reißt auf')}
ok(H.filter(h=>h.role!=='aby').every(h=>{const S=ABIL.stepsOf(h);return![...S.steps,...S.extra,...ABIL.passivesOf(h)].some(t=>t.op==='pop')}),'nur Abyss-Magier nutzen den Baustein pop');

console.log('3) Rechenregeln: Aufreißen, Leerensog, Zustände');
{const R=ABIL.POW.rift,ref=ABIL.pwr(5,1);
 ok(R&&R.base===.6&&R.w===.25&&R.cap===1.2,'POW.rift = Grundwert .6, Zuwachs .25, Deckel 1,2');
 ok(Math.abs(ABIL.popMul(ABIL.pwr(1,1))-R.base)<1e-9&&Math.abs(ABIL.popMul(ref)-R.base)<1e-9,'bis zur Referenz (5★, Skill 1) Grundwert ×'+R.base);
 let mono=true,prev=0,mx=0;for(let er=1;er<=20;er++)for(let kl=1;kl<=10;kl++){const v=ABIL.popMul(ABIL.pwr(er,kl));if(v<prev-1e-12&&kl>1)mono=false;prev=v;if(v>mx)mx=v}
 let monoEr=true;for(let kl=1;kl<=10;kl++){let p=0;for(let er=1;er<=20;er++){const v=ABIL.popMul(ABIL.pwr(er,kl));if(v<p-1e-12)monoEr=false;p=v}}
 ok(mono&&monoEr,'popMul fällt nie mit Stufe oder Skill-Level');
 ok(mx<=R.cap+1e-12&&Math.abs(ABIL.popMul(ABIL.pwr(20,10))-R.cap)<1e-9&&ABIL.popMul(99)===R.cap,'popMul gedeckelt bei ×'+R.cap+' (höchster Wert '+mx.toFixed(3)+')');
 ok(ABIL.popMul(ABIL.pwr(14,10))>R.base,'über der Referenz wächst der Zusatzschlag ('+ABIL.popMul(ABIL.pwr(14,10)).toFixed(3)+')')}
ok(ABIL.sogCut()===ABIL.POW.sog.cut&&ABIL.sogCut()>0&&ABIL.sogCut()<=.5&&ABIL.sogCut()===.25,'Leerensog: Gegner verursachen '+ABIL.sogCut()*100+' % weniger Schaden (fest, ≤ 50 %)');
ok(SV.DEF.riss&&SV.DEF.riss.t==='d'&&SV.DEF.riss.n==='Raumriss'&&/^#[0-9a-f]{6}$/.test(SV.DEF.riss.c),'Zustand Raumriss in SV.DEF (Schwächung)');
ok(SV.DEF.sog&&SV.DEF.sog.t==='d'&&SV.DEF.sog.n==='Leerensog'&&/^#[0-9a-f]{6}$/.test(SV.DEF.sog.c),'Zustand Leerensog in SV.DEF (Schwächung)');
{const v=SV.view({st:{riss:2,sog:1}}),ks=[];for(let i=0;i<v.n;i++)ks.push(v.e[i].k);ok(ks.includes('riss')&&ks.includes('sog')&&/Raumriss · 2 Runden/.test(v.label)&&/Leerensog/.test(v.label),'SV.view zeigt Raumriss und Leerensog mit Rest-Runden ('+v.label+')')}
ok(/einen Raumriss trägt/.test(rd('abilities.js'))&&/im Leerensog steckt/.test(rd('abilities.js')),'Bedingungstexte für riss und sog (STN)');
{const G=rd('game.js'),tk=G.slice(G.indexOf('function tickSt'),G.indexOf('function',G.indexOf('function tickSt')+10));
 ok(/for\(const k of\['brand','gift','seuche','blut'\]\)/.test(tk)&&!/riss|sog/.test(tk),'tickSt: DoT-Liste nur Brand, Gift, Seuche, Blutung (Raumriss und Leerensog machen keinen Schaden über Zeit)');
 ok(/k==='blut'\?1:ABIL\.curseMul\(ABIL\.curseOf\(x\)\)/.test(tk),'kein Fluch-Multiplikator für Raumriss/Leerensog (nur DoTs)');
 ok(/else if\(op==='pop'\)\{[^\n]*t\.st\[s\.st\]=0[^\n]*\n[^\n]*hitFoe\(h,t,\(s\.k\+bk\)\*p\*ABIL\.popMul\(pw\)/.test(G),'runStep: pop entfernt den Zustand und trifft mit (k+Bonus)·Kraft·popMul');
 ok(/if\(att\.st&&att\.st\.sog>0\)(d|rf)\*=1-ABIL\.sogCut\(\)/.test(G),'strike: Gegner im Leerensog verursachen weniger Schaden (ABIL.sogCut)');
 ok(!/Zerath|Kassia|Brontis|Ysolde|Abyss|role===.aby./.test(G),'keine Helden- oder Klassennamen der Abyss-Magier in game.js (alles über Bausteine)')}

console.log('4) Ultra-Bonus, Anführer, Passiv, Anzeige');
for(const h of AB){const D=RST.DEF[h.id],sum=D&&D.ult?D.ult.bonus.reduce((a,b)=>a+b.k,0):0;
  ok(D&&D.ult&&sum>0&&sum<=ABIL.LIM.ultMax,h.name+': Ultra-Bonus höchstens '+Math.round(sum*100)+' % (Deckel '+ABIL.LIM.ultMax*100+' %)');
  const cx=st=>({c:h,t:{st,hp:1,mhp:1},foes:[{},{}],heroes:[],turn:1,chain:0,mult:()=>1,rnd:()=>0}),a=ABIL.ultBonus(h,cx({})),b=ABIL.ultBonus(h,cx({riss:2}));
  ok(b>a&&b<=ABIL.LIM.ultMax,h.name+': Ultra trifft Raumriss-Ziele härter ('+Math.round(a*100)+' % → '+Math.round(b*100)+' %)');
  const L=ABIL.leadOf(h);
  ok(L.length>=3&&L.some(b=>!b.to)&&L.some(b=>b.to&&b.to.role==='aby')&&L.some(b=>b.to&&b.to.el===h.el),h.name+': Anführer = Team-Basis + Förderung der Abyss-Magier + Förderung des eigenen Elements');
  const rows=ABIL.leadRows(h),txt=ABIL.leadText(h);
  ok(rows.length>=3&&rows.some(r=>r.grp==='team')&&rows.some(r=>/Abyss-Magier/.test(r.who))&&typeof txt==='string'&&/für das ganze Team/.test(txt)&&/Abyss-Magier/.test(txt),h.name+': Anführer-Anzeige ('+txt+')');
  ok(h.leadN&&typeof ABIL.leadShort(h)==='string'&&ABIL.leadShort(h).length>5,h.name+': Anführer-Name „'+h.leadN+'“ und Kurztext');
  const ps=ABIL.passivesOf(h);ok(ps.length&&ps.every(p=>p.op==='status'&&p.k==='riss'),h.name+': Passiv öffnet jede Runde einen Raumriss');
  const ar=ABIL.artRows(h);ok(ar.some(r=>r.chip==='RISS'&&/Raumriss/.test(r.who)&&/Zusatzschlag/.test(r.who)),h.name+': Fähigkeiten-Übersicht mit Zeile RISS');
  ok(ar.some(r=>r.chip==='RUNDE'&&/Raumriss/.test(r.who)),h.name+': Übersicht nennt den Passiv-Raumriss')}
ok(new Set(AB.map(h=>h.leadN)).size===4&&H.every(h=>h.leadN),'Anführer-Namen eindeutig und für alle '+H.length+' vorhanden');
{const d=ABIL.descStep({op:'pop',st:'riss',k:1,to:'foeT',then:{k:'brk',n:2}});ok(/Raumriss/.test(d)&&/Zusatzschlag ×1,00/.test(d)&&/Rüstungsbruch für 2 Runden/.test(d),'descStep(pop) nennt Raumriss, Zusatzschlag und Folgezustand ('+d+')')}
{const d=ABIL.descStep({op:'status',k:'sog',n:2,to:'foeAll'});ok(/Leerensog für 2 Runden auf alle Gegner/.test(d),'descStep(status sog) lesbar ('+d+')')}

console.log('5) Pool, Lexikon, Spielstand');
{const P=gatePool();ok(P.length===46&&AB.every(h=>P.includes(h)),'Das eine Tor zieht aus 46 Helden, Abyss-Magier inklusive')}
ok(MODES.NSTD===46,'Lexikon zählt 46');
{const s={owned:{3:{lv:30,xp:0,aw:0,at:1},500:{lv:12,xp:0,aw:0,at:2}},team:[3,500],gems:5,gold:1,dust:0,ess:0};const r=RST.migrate(s);ok(r&&Object.keys(s.owned).every(k=>+k<36),'Umwandlung alter Spielstände bleibt innerhalb der alten ids (keine Abyss-Magier aus alten Helden)')}

console.log('6) Sprites (zur Laufzeit abgeleitet)');
ok(HSD.n===36&&HSD.list.length===36,'heldsprites.js unverändert: 36 Einträge');
ok(HSDX&&HSDX.from===36&&HSDX.n===11&&HSDX.list.length===11&&HSDX.list.filter(d=>d.orb).length===4&&Object.isFrozen(HSDX)&&Object.isFrozen(HSDX.list),'HSDX: ab id 36, 11 Einträge (4 Abyss mit Kristall, 6 umgefärbte Pack-Helden, Jin), eingefroren');
HSDX.list.forEach((d,j)=>{const b=HSD.list[d.src]||{};
  ok(Number.isInteger(d.src)&&d.src>=0&&d.src<36&&d.flip===1,'#'+(36+j)+': Basis-Bild '+d.src+' aus dem Bogen, gespiegelt');
  ok(d.neck===b.neck&&d.bh===b.bh&&d.cy===b.cy&&d.neck>.2&&d.neck<.8,'#'+(36+j)+': Hals, Körperhöhe, Körpermitte von der Basis übernommen');
  ok(d.gx===-(b.gx||0)&&d.fx===-(b.fx||0),'#'+(36+j)+': waagrechte Mitten gespiegelt (gx '+b.gx+' → '+d.gx+', fx '+b.fx+' → '+d.fx+')');
  if(!d.orb)return;   /* ab 40: umgefärbte Pack-Helden ohne Kristall (§108, tests/packs.js) */
  ok(Array.isArray(d.orb)&&d.orb.length===3&&d.orb[0]>=0&&d.orb[0]<HSD.w&&d.orb[1]>=0&&d.orb[1]<HSD.h&&d.clr>0&&/^#[0-9a-f]{6}$/.test(d.cr)&&/^#[0-9a-f]{6}$/.test(d.cc),'#'+(36+j)+': Kristall im Bild, Rissfarben #rrggbb');
  ok(d.orb[1]<HSD.h*d.neck,'#'+(36+j)+': Kristall an der Stabspitze oberhalb des Halses, seitlich (x '+d.orb[0]+')');
  ok(Math.abs(d.orb[0]-HSD.ax)>d.clr+15,'#'+(36+j)+': gelöschter Stabkopf liegt nicht am Kopf (Abstand zur Mitte '+Math.abs(d.orb[0]-HSD.ax)+' > '+(d.clr+15)+')')});
ok(new Set(HSDX.list.slice(0,4).map(d=>d.src)).size===4,'vier verschiedene Basis-Bilder');
{const A=rd('abysprites.js');ok(!/img\//.test(A)&&!/\.webp|\.png/.test(strip(A)),'abysprites.js nennt keine Bilddateien (kein img/-Pfad)');ok(!/document|createElement|getContext/.test(strip(A)),'abysprites.js: reine Daten, kein DOM')}
{const IX=rd('index.html'),o=f=>IX.indexOf('src="'+f+'"');ok(o('heldsprites.js')>0&&o('heldsprites.js')<o('abysprites.js')&&o('abysprites.js')<o('draw.js'),'Ladereihenfolge: heldsprites.js → abysprites.js → draw.js')}
{let st='';try{st=cp.execSync('git status --porcelain -- img',{cwd:dir,encoding:'utf8'})}catch(e){st='?'+e.message}st=require('./lib/helfer').ohneFreigabe(st);ok(st.trim()==='','www/img unverändert (keine neuen oder geänderten Bilddateien) '+st.trim().slice(0,120))}
ok(fs.readdirSync(path.join(dir,'img','hero')).filter(f=>/^hero_\d+\.webp$/.test(f)).length===36,'img/hero: weiter 36 Sprite-Dateien');
ok(/\['Helden-Sprites',\(\)=>HSPR\.IMG,9,40\]/.test(rd('guard.js')),'guard.js: Helden-Sprites mit 9 MB, 40 bleiben immer');
{const D=rd('draw.js'),DS=strip(D),G=strip(rd('game.js'));
 const calls=(DS.match(/heroDerive\(/g)||[]).length,allCalls=(DS.match(/heroDeriveAll\b/g)||[]).length;
 ok(calls===2&&/function heroDerive\(d,X\)/.test(DS)&&/url=heroDerive\(X\.list\[j\],X\)/.test(DS),'heroDerive nur in heroDeriveAll aufgerufen');
 ok(allCalls===2&&/setTimeout\(heroDeriveAll,0\)/.test(DS),'heroDeriveAll nur einmal nach dem Laden (setTimeout), nicht im Bild');
 const dh=DS.slice(DS.indexOf('function drawHero('),DS.indexOf('\nfunction',DS.indexOf('function drawHero(')+20));
 ok(dh.length>200&&!/heroDerive|toDataURL|getImageData/.test(dh),'drawHero leitet nichts ab (kein heroDerive, toDataURL, getImageData)');
 ok(!/heroDerive|toDataURL/.test(G),'game.js (drawBattle) leitet nichts ab');
 ok(/const hsdE=id=>/.test(DS)&&/const e=hsdE\(h\.id\)/.test(DS.slice(DS.indexOf('function heroAnchor'))),'heroAnchor nutzt hsdE (Maße auch für abgeleitete Helden)');
 ok(/ARMFX\.draw\(c,h,im,dx,dy,dw,dh,t,\(hsdE\(h\.id\)\|\|HSD\.list\[0\]\)\.neck\)/.test(DS),'ARMFX bekommt den Hals über hsdE');
 ok(/HSPR\.dv===X\.n\)heroSpritesReady\(\)/.test(DS),'heroSpritesReady erst nach allen abgeleiteten Sprites')}

console.log('7) Stufen-Glanz-Klasse „Dimensionsbruch“');
{const sb={Math,Object,Array,Number,String,JSON,parseInt};vm.createContext(sb);
 vm.runInContext(rd('stufenaura.js').replace(/\bconst STAUR=/,'var STAUR='),sb);vm.runInContext(rd('stufenglanz.js').replace(/\bconst SGLZ=/,'var SGLZ='),sb);
 const G=sb.SGLZ,C=G.CLS.aby,R=[14,15,16,17,18,19,20];
 ok(C&&C.k==='aby'&&C.n2==='Dimensionsbruch'&&C.motif==='rift'&&C.spark==='shard'&&C.sheen==='fracture'&&C.card==='rift','Klasse aby: Raumrisse (motif rift, Funken shard, Glanz fracture, Karte rift)');
 ok(C.rim&&C.rim.m==='crack'&&C.rim.n===10&&C.rim.a===.5&&C.sa===.55&&C.pm===.38&&C.drift===0&&C.beat===0,'Rand crack (10 Risse), leiser Glanz .55, Prisma .38, kein Schweben, kein Herzschlag');
 ok(Object.isFrozen(C)&&Object.isFrozen(C.rim)&&Object.keys(C).sort().join()===Object.keys(G.CLS.tank).sort().join(),'eingefroren, dieselben Felder wie die anderen Klassen');
 ok(C.n.length===7&&C.n.every((v,i,a)=>!i||v>=a[i-1])&&C.n[6]<=6,'Zahl der Formen steigt mit der Ausbaustufe, höchstens 6 ('+C.n.join(',')+')');
 ok(['motif','spark','sheen','card','n2'].every(f=>Object.keys(G.CLS).filter(k=>k!=='aby').every(k=>G.CLS[k][f]!==C[f])),'eigene Handschrift: Aura, Funken, Glanz, Karte und Name unterscheiden sich von jeder anderen Klasse');
 ok(['tank','atk','ber','mag','hex','flu','base'].every(k=>G.CLS[k].rim.m!=='crack'),'Rand-Muster crack nur beim Abyss-Magier');
 ok(G.ROLE.aby==='aby'&&G.kindOf({role:'aby'})==='aby'&&G.kindOf(AB[0])==='aby','Rolle aby → Klasse aby');
 const hx=/^#[0-9a-f]{6}$/;let good=true,frozen=true,gq=true,cnt=0;
 for(const r of R)for(let q=0;q<3;q++){const p=G.plan(r,'aby',q);if(!p){frozen=false;continue}cnt++;for(const c in p.col)if(!hx.test(p.col[c]))good=false;if(G.plan(r,'aby',q)!==p||!Object.isFrozen(p))frozen=false;
   if(q===2&&(p.rim.glow||p.rim.run||p.rim.spike||p.spark.n||p.sheen.n||p.motif.ext))gq=false;if(q===1&&(p.spark.n>G.plan(r,'aby',0).spark.n||p.spark.mote||p.sheen.cross||p.motif.ext>3))gq=false}
 ok(cnt===21&&good&&frozen,'Pläne für 14–20 × 3 Grafikstufen vorhanden, eingefroren, Farben #rrggbb');ok(gq,'Grafikstufe Mittel weniger, Sparsam ohne Glanz, Funken und Aura-Ausbau');
 for(const k in G.CLS)for(const r of R)for(let q=0;q<3;q++)G.plan(r,k,q);
 ok(Object.keys(G.CLS).length===8&&G.size()===168,'feste Plan-Tabelle: 7 Stufen × 8 Klassen × 3 Grafikstufen ('+G.size()+')');
 ok(R.every(r=>G.plan(r,'aby',0).motif.lv===r-13),'Aura eine Ausbaustufe je Stufe (1–7)');
 ok(R.every(r=>/Dimensionsbruch/.test(G.neuText(r,{role:'aby'})))&&G.neuText(13,{role:'aby'})==='','Evolutionsfenster nennt „Dimensionsbruch“ auf 14–20, nichts unter 14')}
{const FX=rd('stufenglanzfx.js'),a0=FX.indexOf('---- BILD-SCHLEIFE'),a1=FX.indexOf('---- ENDE BILD-SCHLEIFE');
 const ri=FX.indexOf("else if(M.kind==='rift'){"),re=FX.indexOf('c.globalAlpha=a0;c.globalCompositeOperation=op}',ri),zi=FX.indexOf('function zig('),le=FX.indexOf('function lens('),be=FX.indexOf('function bez(',le);
 ok(a0>0&&a1>a0&&ri>a0&&re>ri&&re<a1,'Aura-Zweig „rift“ steht in der Bild-Schleife');
 ok(zi>a0&&le>zi&&be>le&&be<a1,'zig und lens stehen in der Bild-Schleife');
 const body=strip(FX.slice(ri,re)+FX.slice(zi,be));
 ok(body.length>500&&!/\bnew\b|=>|\.(push|pop|shift|unshift|splice|map|filter|slice|concat|forEach|reduce|join|split|toFixed)\(/.test(body),'rift/zig/lens: kein new, keine Pfeile, keine Listen-Funktionen');
 ok(!/`|'\s*\+|\+\s*'|"\s*\+|\+\s*"|create(Radial|Linear|Conic)Gradient|getImageData|Math\.random|performance\.now|Date\.now/.test(body),'rift/zig/lens: keine zusammengesetzten Texte, Verläufe, Bilddaten, Uhr oder Zufall');
 ok(/const CK=Object\.freeze\(\[[^\]]*'aby'/.test(FX)&&FX.includes("k==='aby'")&&/\.gz\.kaby\.g'\+r\+'::after\{[^\n]*animation:gzr/.test(FX)&&/@keyframes gzr\{/.test(FX),'Karten-Rahmen für aby (CSS-Zweig, ::after mit gzr)');
 ok(!/lighter/.test(FX),'kein additives Weiß')}

if(!PORT){console.log(`abyss: ${n} Prüfungen, ${bad} Fehler (ohne Browser)`);process.exit(bad?1:0)}

/* 8) Browser (360×640) */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();const T0=Date.now();
  const pg=await (await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:2})).newPage();const errs=[];
  pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
  await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(300);
  await pg.evaluate(()=>{save.tut=new Proxy({},{get:()=>1});save.seen=save.seen||{};save.seen['r0.in']=1;if(typeof closeModal==='function')closeModal()});
  const ready=await pg.waitForFunction(()=>typeof HSPR!=='undefined'&&HSPR.dv===HSDX.n,null,{timeout:20000}).then(()=>true).catch(()=>false);
  ok(ready,'alle abgeleiteten Sprites fertig (HSPR.dv === HSDX.n)');

  /* 8a. Abgeleitete Bilder: 46 im Speicher, Maße, anders als die Basis, Gesicht nicht abgedunkelt */
  const S=await pg.evaluate(()=>{const o={size:HSPR.IMG.size,ok:HSPR.ok,img:[]};const g=GUARD.defs.find(d=>d.name==='Helden-Sprites');o.keep=g?g.keep:0;o.map=!!g&&g.map===HSPR.IMG;GUARD.trim(true);o.after=HSPR.IMG.size;
    const W=HSD.w,Hh=HSD.h,mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=Hh;return c.getContext('2d',{willReadFrequently:true})};
    const SK=HSDX.SKIN,hsv=(r,g,b)=>{r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),dl=mx-mn;let h=0;if(dl>0){h=mx===r?((g-b)/dl)%6:mx===g?(b-r)/dl+2:(r-g)/dl+4;h*=60;if(h<0)h+=360}return[h,mx?dl/mx:0,mx]};
    for(let j=0;j<4;j++){const d=HSDX.list[j],im=HSPR.IMG.get(36+j),bs=HSPR.IMG.get(d.src),r={id:36+j,w:im?im.naturalWidth:0,h:im?im.naturalHeight:0,data:!!im&&/^data:image\/png/.test(im.src)};
      if(!im||!bs||!im.naturalWidth){o.img.push(r);continue}
      const A=mk(),B=mk();A.translate(W,0);A.scale(-1,1);A.drawImage(bs,0,0,W,Hh);B.drawImage(im,0,0,W,Hh);const a=A.getImageData(0,0,W,Hh).data,q=B.getImageData(0,0,W,Hh).data;
      let op=0,df=0,x0=W,x1=0,sx=0,sn=0;for(let i=0;i<a.length;i+=4){if(a[i+3]>=110){op++;const x=(i>>2)%W;if(x<x0)x0=x;if(x>x1)x1=x;sx+=x;sn++}
        if(Math.abs(a[i]-q[i])+Math.abs(a[i+1]-q[i+1])+Math.abs(a[i+2]-q[i+2])+Math.abs(a[i+3]-q[i+3])>40)df++}
      /* Kopf: über dem Hals, mittlere Spalte der Figur (wie in stufenglanzfx make) */
      const cx=sx/sn,yN=Math.round(Hh*d.neck);let hx=0,hn=0;for(let y=0;y<yN;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(a[i+3]>=110&&Math.abs(x-cx)<(x1-x0)*.3){hx+=x;hn++}}
      hx=hn?hx/hn:cx;const hh=Math.max(10,(x1-x0)*.17+3);let sk=0,same=0,l0=0,l1=0,ln=0,hl0=0,hl1=0,hn2=0;
      for(let y=0;y<yN;y++)for(let x=Math.max(0,Math.round(hx-hh));x<=Math.min(W-1,Math.round(hx+hh));x++){const i=(y*W+x)*4;if(a[i+3]<200)continue;
        const L0=.3*a[i]+.59*a[i+1]+.11*a[i+2],L1=.3*q[i]+.59*q[i+1]+.11*q[i+2];hl0+=L0;hl1+=L1;hn2++;
        const [hu,s,v]=hsv(a[i],a[i+1],a[i+2]);if(hu>=SK.h0&&hu<=SK.h1&&s>=SK.s0&&s<=SK.s1&&v>=SK.v0){sk++;l0+=L0;l1+=L1;ln++;if(Math.abs(a[i]-q[i])<=2&&Math.abs(a[i+1]-q[i+1])<=2&&Math.abs(a[i+2]-q[i+2])<=2&&Math.abs(a[i+3]-q[i+3])<=2)same++}}
      Object.assign(r,{op,df,sk,same,face0:ln?l0/ln:0,face1:ln?l1/ln:0,head0:hn2?hl0/hn2:0,head1:hn2?hl1/hn2:0});o.img.push(r)}
    return o});
  ok(S.size===47&&S.ok===36,'HSPR.IMG hält 47 Bilder (36 geladen, 11 abgeleitet)');
  ok(S.map&&S.keep===40&&S.after===47,'Wächter: Helden-Sprites mit keep 40 angemeldet, nach dem Aufräumen weiter 47 (passt ins Budget)');
  for(const r of S.img){ok(r.w===267&&r.h===198&&r.data,'#'+r.id+': abgeleitetes Bild 267×198 (Datenbild, keine Datei)');
    ok(r.df>r.op*.25,'#'+r.id+': deutlich anders als die gespiegelte Basis ('+r.df+' von '+r.op+' Pixeln)');
    ok(r.sk>=30&&r.same/r.sk>=.95,'#'+r.id+': Hautpixel im Gesicht unverändert ('+r.same+'/'+r.sk+')');
    ok(r.face1>=r.face0-4,'#'+r.id+': Gesicht nicht abgedunkelt (Helligkeit '+r.face0.toFixed(1)+' → '+r.face1.toFixed(1)+')');
    ok(r.head1>=r.head0-30,'#'+r.id+': Kopfbereich höchstens leicht dunkler (Helligkeit '+r.head0.toFixed(1)+' → '+r.head1.toFixed(1)+')')}

  /* 8b. Stufen-Glanz der vier Abyss-Magier: Fläche/Farbe je Stufe gegen dasselbe Bild ohne Glanz, Kopfzone nur Randlinie */
  const A=await pg.evaluate(()=>{const cw=320,ch=300,X=160,Y=270,SC=1.5,T=[.4,1.1,1.9,2.6];const o={};
    const cv=document.createElement('canvas');cv.width=cw;cv.height=ch;const c=cv.getContext('2d',{willReadFrequently:true});const g0=GQ;GQ=0;
    const shot=(h,t,onx)=>{SGLFX.on=onx;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cw,ch);drawHero(c,h,X,Y,SC,t);SGLFX.on=true;return c.getImageData(0,0,cw,ch).data};
    const head=(base,id)=>{let x0=cw,x1=0,sx=0,sn=0;for(let i=3;i<base.length;i+=4)if(base[i]>=110){const x=((i-3)/4)%cw;if(x<x0)x0=x;if(x>x1)x1=x;sx+=x;sn++}
      const cx=sx/sn,K=HSPR.K*SC,yN=Y+(hsdE(id).neck*HSD.h-HSD.ay)*K;let hx=0,hn=0;
      for(let i=3;i<base.length;i+=4)if(base[i]>=110){const p=(i-3)/4,x=p%cw,y=(p/cw)|0;if(y<yN&&Math.abs(x-cx)<(x1-x0)*.3){hx+=x;hn++}}
      hx=hn?hx/hn:cx;const hh=Math.max(4,Math.min((x1-x0)*.3,(x1-x0)*.17+3)),top=[];for(let x=Math.round(hx-hh);x<=Math.round(hx+hh);x++)top.push([x,Math.round(yN)]);return top};
    for(const id of[36,37,38,39]){o[id]={};for(let r=13;r<=20;r++){const h=Object.assign({},formOf(HEROES[id],r-HEROES[id].r),{i:0});let cov=0,above=0,col=[0,0,0],cn=0;
        const base=shot(h,1,false),HT=head(base,id),pl=SGLZ.plan(Math.max(14,r),h,0).rim,band=(pl.lines*pl.w+(pl.lines-1)*pl.gap+.9)*1.7*HSPR.K*SC+3;
        for(const t of T){const off=shot(h,t,false),onp=shot(h,t,true);
          for(let i=0;i<onp.length;i+=4){const d=Math.abs(onp[i]-off[i])+Math.abs(onp[i+1]-off[i+1])+Math.abs(onp[i+2]-off[i+2])+Math.abs(onp[i+3]-off[i+3]);if(d>40){cov++;col[0]+=onp[i];col[1]+=onp[i+1];col[2]+=onp[i+2];cn++}}
          const b2=Math.ceil(band);for(const [x,yN] of HT)for(let y=0;y<yN;y++){const i=(y*cw+x)*4;if(!(onp[i+3]>24&&Math.abs(onp[i+3]-off[i+3])>24))continue;let near=false;
            for(let yy=Math.max(0,y-b2);yy<=y+b2&&!near;yy++)for(let xx=x-b2;xx<=x+b2;xx++){const dx=xx-x,dy=yy-y;if(dx*dx+dy*dy<=band*band&&off[(yy*cw+xx)*4+3]>=60){near=true;break}}
            if(!near)above++}}
        o[id][r]={cov:cov/T.length,above,col:cn?col.map(v=>Math.round(v/cn)):[0,0,0],k:SGLZ.kindOf(h)}}}
    GQ=g0;return o});
  for(const id of[36,37,38,39]){const T=A[id];ok(T[13].cov===0,'#'+id+' 13★: kein Glanz');ok(T[17].k==='aby','#'+id+': Klasse aby');
    for(let r=14;r<=20;r++){ok(T[r].cov>150,'#'+id+' '+r+'★: Glanz sichtbar ('+Math.round(T[r].cov)+' Pixel)');ok(T[r].above===0,'#'+id+' '+r+'★: über dem Kopf nur der Rand ('+T[r].above+')')}
    ok(T[20].cov/T[14].cov>1.6,'#'+id+': 20★ deutlich mehr Glanz als 14★ (×'+(T[20].cov/T[14].cov).toFixed(2)+')');
    for(let r=15;r<=20;r++){const a=T[r-1].col,z=T[r].col,dc=Math.abs(a[0]-z[0])+Math.abs(a[1]-z[1])+Math.abs(a[2]-z[2]),dv=T[r].cov/T[r-1].cov;
      ok(dc>24||dv>1.12,'#'+id+' '+(r-1)+'★ → '+r+'★: sichtbarer Sprung (Farbe Δ'+dc+', Fläche ×'+dv.toFixed(2)+')')}}

  /* 8c. Klassen-Aura: Gesicht und Oberkörper frei, wächst; Sparsam ohne Aura und ohne breiteren Rand */
  const M=await pg.evaluate(()=>{const o={};const cv=document.createElement('canvas');cv.width=300;cv.height=320;const c=cv.getContext('2d',{willReadFrequently:true});const g0=GQ;GQ=0;
    const mx=(x0,y0,w,h)=>{const d=c.getImageData(Math.round(x0),Math.round(y0),w,h).data;let m=0;for(let i=3;i<d.length;i+=4)if(d[i]>m)m=d[i];return m};
    for(const id of[36,37,38,39]){o[id]={};const H=HEROES[id];for(let r=14;r<=20;r++){const u=Object.assign({},formOf(H,r-H.r),{i:0}),A=heroAnchor(u),ax=150+A.x;let face=0,body=0,px=0,wmax=0;
        for(let k=0;k<8;k++){c.clearRect(0,0,300,320);SGLFX.under(c,u,150,290,1,k*.41);const d=c.getImageData(0,0,300,320).data;let n=0,L=300,R=0;for(let i=3;i<d.length;i+=4)if(d[i]>30){n++;const x=((i-3)/4)%300;if(x<L)L=x;if(x>R)R=x}px+=n;
          if(n)wmax=Math.max(wmax,Math.max(150-L,R-150));face=Math.max(face,mx(ax-15,290-94,30,36));body=Math.max(body,mx(ax-22,290-58,44,36))}
        o[id][r]={face,body,px:px/8,w:wmax,R:A.r}}}
    GQ=g0;return o});
  for(const id of[36,37,38,39]){const T=M[id];for(let r=14;r<=20;r++){ok(T[r].px>40,'#'+id+' '+r+'★: Klassen-Aura sichtbar');ok(T[r].face===0&&T[r].body===0,'#'+id+' '+r+'★: Gesicht und Oberkörper frei ('+T[r].face+'/'+T[r].body+')')}
    ok(T[20].px>T[14].px*1.4,'#'+id+': Aura wächst von 14★ bis 20★ (×'+(T[20].px/T[14].px).toFixed(2)+')')}
  const Q=await pg.evaluate(()=>{const cw=320,ch=320,cv=document.createElement('canvas');cv.width=cw;cv.height=ch;const c=cv.getContext('2d',{willReadFrequently:true});c.canvas._d=1;const g0=GQ,o={};
    const cnt=()=>{const d=c.getImageData(0,0,cw,ch).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>30)n++;return n};
    const outer=(u,t)=>{SGLFX.on=false;c.clearRect(0,0,cw,ch);drawHero(c,u,cw/2,ch-20,1,t);const off=c.getImageData(0,0,cw,ch).data;SGLFX.on=true;c.clearRect(0,0,cw,ch);drawHero(c,u,cw/2,ch-20,1,t);
      const d=c.getImageData(0,0,cw,ch).data;let n=0;for(let i=3;i<d.length;i+=4)if(off[i]<20&&d[i]>40)n++;return n};
    for(const id of[36,37,38,39]){o[id]={};for(const q of[0,2]){GQ=q;SGLFX.flush();const f=formOf(HEROES[id],19-HEROES[id].r);let a=0,b=0,u=0;
        for(const t of[.4,1.3,2.2]){a+=outer(Object.assign({},f,{i:0}),t);b+=outer(Object.assign({},f,{i:0,role:'base'}),t);c.clearRect(0,0,cw,ch);SGLFX.under(c,Object.assign({},f,{i:0}),cw/2,ch-20,1,t);u+=cnt()}o[id][q]={a,b,u}}}
    GQ=g0;SGLFX.flush();return o});
  for(const id of[36,37,38,39]){const s=Q[id][2],h=Q[id][0];ok(s.u===0,'#'+id+' Sparsam: keine Klassen-Aura ('+s.u+')');
    ok(s.a&&s.a<=s.b*1.15,'#'+id+' Sparsam: Rand nicht breiter als die Grundklasse ('+s.a+' / '+s.b+')');ok(h.a>s.a*1.2&&h.u>0,'#'+id+' Hoch zeigt außen mehr als Sparsam ('+h.a+' / '+s.a+')')}

  /* 8d. Karten-Rahmen .gz.kaby.gNN: Hintergrund je Stufe, Zeichen innerhalb des Innenrings */
  const CI=await pg.evaluate(()=>{const box=document.createElement('div');box.style.cssText='position:fixed;left:0;top:0;width:80px;height:110px';document.body.appendChild(box);const out=[];
    const px=v=>{const m=/calc\(100% - ([\d.]+)px\)/.exec(v);if(m)return+m[1];const n=/^([\d.]+)px$/.exec(v.trim());return n?+n[1]:null};
    for(let r=14;r<=20;r++){box.innerHTML=SGLFX.tag(r,HEROES[36+(r&3)]);const el=box.firstChild,cs=getComputedStyle(el),ca=getComputedStyle(el,'::after');let W=0;for(const m of cs.boxShadow.matchAll(/0px 0px 0px ([\d.]+)px inset/g))W=Math.max(W,+m[1]);
      const Xs=cs.backgroundPositionX.split(', '),Ys=cs.backgroundPositionY.split(', '),Z=cs.backgroundSize.split(', ');let badn=0,nn=0;
      for(let i=0;i<Z.length;i++){if(/^100% /.test(Z[i]))continue;nn++;for(const v of[Xs[i],Ys[i]]){const q=px(v||'');if(q!==null&&q<W)badn++}}
      out.push({r,cls:el.className,bg:cs.backgroundImage,layers:cs.backgroundImage==='none'?0:cs.backgroundImage.split('gradient(').length-1,W,n:nn,bad:badn,anim:ca.animationName,pe:cs.pointerEvents})}
    box.remove();return out});
  for(const x of CI){ok(new RegExp('\\bgz\\b.*\\bg'+x.r+'\\b.*\\bkaby\\b').test(x.cls),x.r+'★: Karten-Tag „'+x.cls+'“');
    ok(x.bg!=='none'&&x.layers>=3,x.r+'★: .gz.kaby.g'+x.r+' hat Hintergrund-Zeichen ('+x.layers+' Verläufe)');
    ok(x.bad===0&&x.n>=2,x.r+'★: Riss-Zeichen innerhalb des Innenrings ('+x.n+' Zeichen, Ring '+x.W+' px)');ok((x.r>=15?x.anim==='gzr':x.anim==='none')&&x.pe==='none',x.r+'★: '+(x.r>=15?'Riss-Aufblitzen (gzr)':'kein Puls (wie alle Klassen auf 14★, Puls ab 15★)')+', fängt keine Tipps ab ('+x.anim+')')}
  ok(CI[6].layers>CI[0].layers,'20★-Karte mit mehr Riss-Zeichen als 14★ ('+CI[0].layers+' → '+CI[6].layers+')');

  /* 8e. Echter Kampf 360×640 mit [36,37,38,39,12]: Karten, K.O., Speicher je Bild, dann Künste */
  await pg.evaluate(async()=>{save.opt.spd=50;for(const h of HEROES)save.owned[h.id]={lv:60,xp:0,aw:0,at:h.id,ev:9,kl:5};
    [[36,20],[37,17],[38,18],[39,14],[12,15]].forEach(([id,r])=>{save.owned[id].ev=r-HEROES[id].r;save.owned[id].lv=maxLv(HEROES[id])});
    save.team=[36,37,38,39,12];closeModal();
    const sd=customStage({L:20,el:'glut',kind:'test',title:'Test',n:1,waves:[[{t:'golem',el:'erde'},{t:'golem',el:'hain'},{t:'golem',el:'flut'}]],music:'battle'});startBattle(sd)});
  await pg.waitForTimeout(2600);
  const BT=await pg.evaluate(async()=>{const o={};const cards=[...document.querySelectorAll('#party .card')];o.n=cards.length;o.ids=heroes.map(h=>h.id);
    const ov=(a,b)=>a&&b&&a.left<b.right-.5&&b.left<a.right-.5&&a.top<b.bottom-.5&&b.top<a.bottom-.5;
    o.cards=cards.map(c=>{const g=c.querySelector('.gz'),r=c.getBoundingClientRect(),nm=c.querySelector('.nm').getBoundingClientRect(),lv=c.querySelector('.lv').getBoundingClientRect(),st=c.querySelector('.sts');const sr=st?st.getBoundingClientRect():null;
      return{cls:g?g.className:'',first:!!g&&c.firstElementChild===g,h:Math.round(r.height),ins:r.left>=-.5&&r.right<=360.5&&r.bottom<=640.5,nmIn:nm.left>=r.left-.5&&nm.right<=r.right+.5&&nm.bottom<=r.bottom+.5&&nm.height>4,
        nmFree:!ov(nm,lv)&&!(sr&&sr.width>0&&ov(nm,sr)),hit:c.contains(document.elementFromPoint(nm.left+nm.width/2,nm.top+nm.height/2))}});
    const u=heroes[3];u.dead=true;const hp=u.hp;u.hp=0;syncCards();const c3=document.getElementById('c-3');o.ko=c3.classList.contains('ko')&&/K\.O\./.test(getComputedStyle(c3,'::after').content);o.koGz=!!c3.querySelector('.gz');u.dead=false;u.hp=hp;syncCards();
    await new Promise(r=>setTimeout(r,800));const b0=SGLFX.stats().build,f0=SGLFX.stats().front,u0=SGLFX.stats().under;let fr=0;await new Promise(z=>{const st=()=>{if(++fr>=120)z();else requestAnimationFrame(st)};requestAnimationFrame(st)});
    const s=SGLFX.stats();o.built=s.build-b0;o.front=s.front-f0;o.under=s.under-u0;o.frames=fr;o.cache=s.cache;o.lim=s.lim;return o});
  ok(BT.n===5&&BT.ids.join()==='36,37,38,39,12','Kampf mit Zerath, Kassia, Brontis, Ysolde und einem Magier gestartet ('+BT.ids.join(',')+')');
  ok(BT.cards.every(c=>c.first&&c.ins),'Kampfkarten: Rahmen als erstes Kind, im Bild');
  ok(new Set(BT.cards.map(c=>c.h)).size===1,'Kampfkarten gleich hoch ('+BT.cards.map(c=>c.h).join('/')+')');
  ok(BT.cards.every(c=>c.nmIn&&c.nmFree&&c.hit),'Name auf jeder Karte sichtbar, ohne Überdeckung durch Level oder Zustands-Marken');
  ok(/\bg20\b/.test(BT.cards[0].cls)&&BT.cards.slice(0,4).every(c=>/\bkaby\b/.test(c.cls))&&/\bkmag\b/.test(BT.cards[4].cls),'Kampfkarten: Klasse aby für die vier, mag für den Magier ('+BT.cards.map(c=>c.cls.replace('gz ','')).join(' | ')+')');
  ok(BT.ko&&BT.koGz,'K.O.-Anzeige bleibt auf der Abyss-Karte sichtbar');
  ok(BT.frames>=120&&BT.built===0&&BT.front>100&&BT.under>100,'120 Bilder im laufenden Kampf ohne Neuberechnung des Glanzes ('+BT.built+' neu, '+BT.front+'/'+BT.under+' gezeichnet)');
  ok(BT.cache<=BT.lim,'Stufen-Glanz-Speicher in der Grenze ('+BT.cache+'/'+BT.lim+')');

  const r=await pg.evaluate(async()=>{const out={};let SEED=4242;
    const U=id=>heroes.find(h=>h.id===id),seed=()=>{let q=SEED;Math.random=()=>{q=(q*16807)%2147483647;return q/2147483647}},
      reset=()=>{seed();buffT=buffA=critT=0;shield=0;chain=0;for(const f of foes){f.dead=false;f.hp=f.mhp=1e7;f.st={};f.sp={}}for(const x of heroes){x.hp=x.mhp;x.dead=false;x.fx=[];x.st={}}},
      sum=()=>foes.reduce((s,f)=>s+f.hp,0),sts=()=>foes.map(f=>Object.keys(f.st||{}).filter(k=>f.st[k]>0));
    /* a) Zerath: Raumriss auf allen Gegnern, sichtbar als Marke */
    reset();await doArt(U(36),false);out.zer=sts();out.chip=foes.map(f=>{const v=SV.view(f);let k=0;for(let i=0;i<v.n;i++)if(v.e[i].k==='riss')k=1;return k});
    /* b) Zerath mit vorhandenen Rissen: mehr Schaden (Bonus + Aufreißen), Risse danach neu */
    out.zw=0;out.zd0=out.zd1=0;for(let k=1;k<=3;k++){SEED=100+k*37;reset();let s0=sum();await doArt(U(36),false);const d0=s0-sum();
      SEED=100+k*37;reset();for(const f of foes)f.st={riss:2};s0=sum();await doArt(U(36),false);const d1=s0-sum();if(d1>d0)out.zw++;out.zd0+=d0;out.zd1+=d1}
    /* c) pop allein: nur Ziele mit Raumriss, Riss verbraucht, Zusatzschlag; ohne Riss nichts */
    reset();Math.random=()=>.5;{const h=U(36),x=artCtx(h,foes[0]);foes[0].st={riss:2};foes[1].st={};foes[2].st={riss:1};
      await runStep(h,{op:'pop',st:'riss',k:1,to:'foeAll'},x,1,1,null,false,0);out.pop=foes.map(f=>({d:1e7-f.hp,riss:f.st.riss|0}))}
    /* d) Brontis: sein pop-Schritt reißt auf und bricht die Rüstung; ohne Riss weder Schaden noch Rüstungsbruch */
    {const h=U(38),stp=ABIL.stepsOf(h).steps.find(s=>s.op==='pop');reset();Math.random=()=>.5;let x=artCtx(h,foes[0]);foes[0].st={riss:2};await runStep(h,stp,x,1,1,null,false,0);
      out.bro={d:1e7-foes[0].hp,riss:foes[0].st.riss|0,brk:foes[0].st.brk|0};reset();Math.random=()=>.5;x=artCtx(h,foes[0]);await runStep(h,stp,x,1,1,null,false,0);out.bro0={d:1e7-foes[0].hp,brk:foes[0].st.brk|0}}
    /* e) Kassia: Leerensog auf allen Gegnern; ein Gegner im Sog trifft 25 % schwächer (gleicher Wurf) */
    reset();await doArt(U(37),false);out.kas=sts();
    {Math.random=()=>.5;const f=foes[0],t=U(12),fa=f.atk;f.atk=1e5;t.guard=0;shield=0;f.st={};const a=strike(f,t,1).d;f.st={sog:2};const b2=strike(f,t,1).d;f.atk=fa;f.st={};out.sog={a,b:b2}}   /* hoher Angriff: große Zahlen, Rundung zählt nicht */
    {const v=SV.view(Object.assign({},foes[1],{st:{sog:2,riss:1}}));const ks=[];for(let i=0;i<v.n;i++)ks.push(v.e[i].k);out.sogChip=ks}
    /* f) Ultra jedes Abyss-Magiers: trifft Raumriss-Ziele härter */
    const ult=async(id,ri)=>{reset();for(const f of foes)f.st=ri?{riss:3}:{};const s0=sum();await doUlt(U(id));return s0-sum()};
    out.ult={};for(const id of[36,37,38,39]){let w=0,p0=0,p1=0;for(let k=1;k<=4;k++){SEED=900+k*53+id;const a=await ult(id,false);SEED=900+k*53+id;const c2=await ult(id,true);if(c2>a*1.1)w++;p0+=a;p1+=c2}out.ult[id]={w,p0,p1}}
    out.alive=heroes.every(x=>!x.dead);return out});
  ok(r.zer.every(s=>s.includes('riss')),'Zerath: Raumriss auf allen Gegnern ('+r.zer.map(x=>x.join('+')).join(' | ')+')');
  ok(r.chip.every(Boolean),'Raumriss-Marke in SV.view jedes Gegners');
  ok(r.zw>=2&&r.zd1>r.zd0,'Zerath trifft Gegner mit Raumriss härter ('+r.zd0+' → '+r.zd1+', '+r.zw+'/3 Würfe)');
  ok(r.pop[0].d>0&&r.pop[2].d>0&&r.pop[1].d===0,'pop trifft nur Gegner mit Raumriss ('+r.pop.map(p=>p.d).join(' / ')+')');
  ok(r.pop.every(p=>p.riss===0),'pop verbraucht den Raumriss');
  ok(r.bro.d>0&&r.bro.riss===0&&r.bro.brk>0,'Brontis: Riss bricht auf, trifft nach und bricht die Rüstung (Schaden '+r.bro.d+', Rüstungsbruch '+r.bro.brk+')');
  ok(r.bro0.d===0&&r.bro0.brk===0,'Brontis ohne Raumriss: kein Zusatzschlag, kein Rüstungsbruch');
  ok(r.kas.every(s=>s.includes('sog')),'Kassia: Leerensog auf allen Gegnern ('+r.kas.map(x=>x.join('+')).join(' | ')+')');
  {const q=r.sog.b/r.sog.a;ok(q>.72&&q<.78,'Gegner im Leerensog trifft ~25 % schwächer ('+r.sog.a+' → '+r.sog.b+', ×'+q.toFixed(3)+')')}
  ok(r.sogChip.includes('riss')&&r.sogChip.includes('sog'),'Marken für Leerensog und Raumriss ('+r.sogChip.join(',')+')');
  for(const id of[36,37,38,39]){const u=r.ult[id];ok(u.w>=3&&u.p1>u.p0*1.1,'Ultra #'+id+' trifft Raumriss-Ziele härter ('+u.p0+' → '+u.p1+', '+u.w+'/4 Würfe)')}
  ok(r.alive,'Team bleibt unversehrt');
  ok(!errs.length,'keine Seiten- oder Konsolenfehler '+errs.slice(0,3).join(' | '));
  console.log(`abyss: ${n} Prüfungen, ${bad} Fehler (mit Browser, ${((Date.now()-T0)/1000).toFixed(0)} s)`);await b.close();process.exit(bad?1:0)})().catch(e=>{console.log('✗ '+e.message);process.exit(1)});
