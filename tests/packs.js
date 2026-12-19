/* Tests für die 2er-Packs P1–P3 (ab Patch 4.57, CLAUDE.md §108): sechs reguläre Helden (ids 40–45), Klasse aus dem Feld g, kein cat,
   Kits nur aus vorhandenen Bausteinen (neue Muster in PATX), Sprites zur Laufzeit abgeleitet (HSDX, heroTint, keine Bilddateien),
   Speicher-Budget „Helden-Sprites“ in guard.js unverändert, Seelenbund = Pack-Partner, Legende für alle Elemente.
   Aufruf: node tests/packs.js <www-Ordner> [Port]   – ohne Port Daten und Quelltext, mit Port (Playwright, 360×640) Sprites und echte Künste. */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const {loadGame}=require('./lib/helfer');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3];
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const X=loadGame(dir,['data.js','abilities.js','rates.js','sonder.js','modes.js','roster.js','heldsprites.js','abysprites.js','weaponfxdata.js'],
  ['HEROES','RST','ABIL','HSD','HSDX','WFX','MODES','gatePool','bondOf','BONDN']);
const {HEROES:H,RST,ABIL,HSD,HSDX,WFX,MODES,gatePool,bondOf}=X;
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
/* Soll: id, Klasse, Element, Waffe, Muster */
const SOLL=[[40,'hexenmeister','seuche','buch','Pestkeim'],[41,'magier','erde','stab','Druckwelle'],[42,'schuetze','licht','bogen','Fokusschuss'],
  [43,'krieger','frost','grossschwert','Frostbruch'],[44,'tank','zeit','schild','Zeitschleife'],[45,'assassine','hain','dolche','Dornenkombo']];
const PK=(A=>A.slice(A.indexOf('/* 2er-Packs P1–P3'),A.indexOf('Object.values(PATX)')))(rd('abilities.js'));   /* Abschnitt der Pack-Muster in PATX */
const OPS=new Set(['dmg','status','fx','heal','gauge','shield','tbuff','curse','pop','cost']);

console.log('1) Sechs reguläre Helden, Klasse aus g');
ok(H.length===47&&H.every((h,i)=>h.id===i)&&H.filter(h=>!h.cat).length===46,'47 Helden (46 regulär, dazu der Turm-Held Jin, §110), id = Position');
for(const [id,g,el,w,pat] of SOLL){const h=H[id],G=RST.groupOf(h);
  ok(h&&RST.DEF[id].g===g&&G&&G.k===g&&h.grp===g,'#'+id+' '+(h&&h.name)+': Klasse '+g+' aus dem Feld g');
  ok(h.el===el&&h.w===w,'#'+id+': Element '+el+', Waffe '+w);
  ok(!('cat' in h)&&RST.isStd(h)&&gatePool().includes(h),'#'+id+': regulär (kein cat), im Aethertor');
  ok(ABIL.patOf(h)&&ABIL.patOf(h).n===pat&&PK.includes("n:'"+pat+"'")&&!Object.values(ABIL.PAT).some(l=>l.some(p=>p.n===pat)),'#'+id+': eigenes Muster '+pat+' (nur PATX, nicht in der Zufallswahl)');
  ok(h.art.t!=='heal'&&!['heal'].some(o=>[...ABIL.stepsOf(h).steps,...ABIL.stepsOf(h).extra,...ABIL.passivesOf(h)].some(s=>s.op===o)),'#'+id+': keine Heilung (kein neuer Heiler)');
  const all=[...ABIL.stepsOf(h).steps,...ABIL.stepsOf(h).extra,...ABIL.passivesOf(h)];ok(all.every(s=>OPS.has(s.op)),'#'+id+': nur vorhandene Bausteine ('+[...new Set(all.map(s=>s.op))].join(',')+')');
  ok(all.every(s=>!s.if||Object.keys(s.if).every(k=>ABIL.CONDS[k]))&&ABIL.stepsOf(h).bonus.every(b=>Object.keys(b.if||{}).every(k=>ABIL.CONDS[k])),'#'+id+': nur bekannte Bedingungen');
  const L=ABIL.leadOf(h);ok(L.length>=3&&L.some(b=>!b.to)&&L.some(b=>b.to&&b.to.role===h.role)&&L.some(b=>b.to&&b.to.el===h.el),'#'+id+': Anführer = Team-Basis + Rolle + eigenes Element');
  ok(typeof h.leadN==='string'&&h.leadN&&H.filter(q=>q.leadN===h.leadN).length===1,'#'+id+': eigener Anführer-Name „'+h.leadN+'“')}
ok(new Set(SOLL.map(s=>s[1])).size===6,'sechs verschiedene Klassen, keine Dubletten im Pack');
ok(!H.some(h=>h.id>=40&&(h.role==='ber'||h.role==='flu')),'P4 (Berserker × Flut, Fluchweber × Licht) nicht enthalten');
ok(RST.GROUPS.every((g,i)=>RST.byGroup(i).length>=4&&RST.byGroup(i).length<=5),'je Klasse 4 oder 5 Helden');
ok(RST.GROUPS.every((g,i)=>{const l=RST.byGroup(i);return new Set(l.map(h=>h.el)).size===l.length}),'je Klasse verschiedene Elemente');
ok(H.every(h=>RST.groupOf(h)&&RST.GROUPS.includes(RST.groupOf(h))),'kein Held ohne Klasse (kein GROUPS[10])');
{const lst=SOLL.map(s=>H[s[0]]),u=lst.map(h=>ABIL.ultBonus(h,{c:h,t:{st:{fluch:3,seuche:2,brk:2,frier:1,gift:2},cs:3,hp:1,mhp:10,boss:1},foes:[],heroes:[],mult:()=>1,turn:1,chain:0}));
 ok(u.every(v=>v<=ABIL.LIM.ultMax),'Ultra-Bonus im Deckel (höchstens '+Math.round(Math.max(...u)*100)+' %)')}
ok(MODES.NSTD===46&&gatePool().length===46,'Lexikon und Tor zählen 46');
ok(MODES.TRIALS?SOLL.every(s=>MODES.trialPool(H[s[0]].el).includes(H[s[0]])):true,'Prüfungs-Belohnungen kennen die neuen Helden');

console.log('2) Kits wie beschrieben');
const st=(id,k)=>[...ABIL.stepsOf(H[id]).steps,...ABIL.stepsOf(H[id]).extra,...ABIL.passivesOf(H[id])];
ok(st(40).some(s=>s.op==='curse')&&st(40).some(s=>s.op==='status'&&s.k==='seuche')&&ABIL.passivesOf(H[40]).some(s=>s.op==='curse'&&s.if&&s.if.foeSt==='fluch'),'Nerys: Seuche + Fluch-Stapel, Passiv frischt laufende Flüche auf');
ok(ABIL.ultCurse(H[40])>=1,'Nerys: Ultra legt Fluch-Stapel');
ok(st(41).some(s=>s.op==='status'&&s.k==='brk'&&s.to==='foeAll')&&st(41).some(s=>s.op==='status'&&s.k==='lahm'&&s.to==='foeFront')&&!st(41).some(s=>s.op==='status'&&s.k==='stun'),'Tektor: Druckwelle mit Rüstungsbruch auf alle und Lähmung des vordersten (keine Betäubung)');
ok(!st(42).some(s=>s.op==='status')&&st(42).some(s=>s.op==='fx'&&s.stat==='crit'&&s.to==='self'),'Lumira: kein Zustand, nur Fokus (Krit) und Schaden');
ok(ABIL.stepsOf(H[43]).bonus.some(b=>b.if&&b.if.foeSt==='frier')&&st(43).some(s=>s.op==='status'&&s.k==='frier'),'Hjalmar: Frost legt das Fenster, gefrorene Ziele treffen härter');
ok(st(44).some(s=>s.op==='status'&&s.k==='verz'&&s.to==='foeHigh')&&st(44).some(s=>s.op==='gauge'&&s.to==='team')&&st(44).some(s=>s.op==='shield'),'Pendrik: Zeitverzug auf den stärksten Gegner, Leiste und Schild für das Team');
ok(ABIL.stepsOf(H[45]).bonus.some(b=>b.if&&b.if.tHpLt)&&st(45).some(s=>s.op==='status'&&s.k==='gift')&&ABIL.stepsOf(H[45]).steps.filter(s=>s.op==='dmg').length===2,'Thessa: Gift-Kombo mit Finisher auf angeschlagene Ziele');

console.log('3) Sprites, Speicher, Tabellen je id');
ok(HSDX.n===11&&HSDX.from===36,'HSDX: 11 Einträge ab 36 (dazu Jin, §110)');
for(const [id] of SOLL){const d=HSDX.list[id-HSDX.from],b=HSD.list[d.src];
  ok(d&&!d.orb&&d.mo&&d.sc>0&&d.sc<1&&/^#[0-9a-f]{6}$/.test(d.m1)&&/^#[0-9a-f]{6}$/.test(d.m2),'#'+id+': umgefärbtes Sprite ohne Kristall, Motiv '+(d&&d.mo)+', verkleinert');
  ok(b&&d.neck===b.neck&&d.bh===b.bh&&d.cy===b.cy&&d.gx===-(b.gx||0)&&d.flip===1,'#'+id+': Maße der Basis, gespiegelt');
  ok(WFX.A[id]&&WFX.A[id].length>=1,'#'+id+': Waffen-Ankerpunkt')}
{const SC=HSDX.list[4].sc,w=Math.round(HSD.w*SC),h=Math.round(HSD.h*SC),full=HSD.w*HSD.h*4,J=HSDX.list[10],jw=Math.round(HSD.w*J.sc),jh=Math.round(HSD.h*J.sc),tot=40*full+6*w*h*4+jw*jh*4,cap2=9*1048576*.99;
 ok(tot<=cap2,'47 Sprites (mit Jin) passen ins Budget „Helden-Sprites“ bei 2 GB ('+tot+' ≤ '+Math.round(cap2)+' Bytes)');
 ok(46*full>cap2,'ohne Verkleinerung passten sie nicht ('+46*full+' Bytes)')}
{const G=rd('guard.js');ok(/\['Helden-Sprites',\(\)=>HSPR\.IMG,9,40\]/.test(G),'guard.js unverändert (9 MB, 40 bleiben)')}
{let s='';try{s=cp.execSync('git status --porcelain -- img android',{cwd:dir,encoding:'utf8'})+cp.execSync('git status --porcelain -- android guard.js',{cwd:path.join(dir,'..'),encoding:'utf8'})}catch(e){s='?'}s=require('./lib/helfer').ohneFreigabe(s);ok(s.trim()==='','www/img, android/ und guard.js unverändert '+s.trim().slice(0,100))}
{const D=rd('draw.js');ok(/function heroTint\(d,X\)/.test(D)&&/if\(!d\.orb\)return heroTint\(d,X\)/.test(D)&&/function heroOrder\(X\)/.test(D)&&/HSPR\.IMG\.set\(X\.from\+j,im\)\}\n  heroOrder\(X\)\}/.test(D),'draw.js: heroTint (Umfärben) und heroOrder (Pack-Sprites zuerst verdrängt)')}
ok(SOLL.every(([id])=>{const b=bondOf(H[id]);return b&&b.p===(id^1)&&bondOf(H[b.p]).p===id}),'Seelenbund: Pack-Partner (40↔41, 42↔43, 44↔45)');
{const M=rd('meta.js');ok(/r1=r0\.filter\(x=>x\[1\]<24\),regs=r1\.length\?r1:r0\.length\?r0:/.test(M),'Legende: Elemente ohne frühe Region (Frost, Erde, Zeit …) stürzen nicht ab')}
{const G=rd('game.js');ok(/M=Math\.max\(4,\.\.\.LL\.map\(l=>l\.length\)\)/.test(G),'Tor-Übersicht: Spaltenzahl aus der größten Klasse (Inline-Stil, kein Stylesheet)')}

(async()=>{
if(PORT){console.log('4) Im Browser (360×640)');
  const {chromium}=require('playwright');
  const b=await chromium.launch(),pg=await(await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:1})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(900);
  await pg.evaluate(()=>{try{endStory()}catch(e){}});await pg.waitForTimeout(1200);
  const ready=await pg.waitForFunction(()=>typeof HSPR!=='undefined'&&HSPR.dv===HSDX.n,null,{timeout:30000}).then(()=>true).catch(()=>false);ok(ready,'alle abgeleiteten Sprites fertig');
  const S=await pg.evaluate(()=>{const o={size:HSPR.IMG.size,keys:[...HSPR.IMG.keys()].slice(0,7).join(),dims:[],bytes:0,diff:[]};for(const v of HSPR.IMG.values())o.bytes+=v.naturalWidth*v.naturalHeight*4;
    for(let id=40;id<46;id++){const im=HSPR.IMG.get(id),d=HSDX.list[id-HSDX.from],bs=HSPR.IMG.get(d.src);o.dims.push([im.naturalWidth,im.naturalHeight,/^data:image\/png/.test(im.src)]);
      const W=im.naturalWidth,Hh=im.naturalHeight,c=document.createElement('canvas');c.width=W;c.height=Hh;const g=c.getContext('2d',{willReadFrequently:true});g.translate(W,0);g.scale(-1,1);g.drawImage(bs,0,0,W,Hh);g.setTransform(1,0,0,1,0,0);
      const a=g.getImageData(0,0,W,Hh).data;g.clearRect(0,0,W,Hh);g.drawImage(im,0,0);const q=g.getImageData(0,0,W,Hh).data;let op=0,df=0,oa=0,ob=0;
      for(let i=0;i<a.length;i+=4){if(a[i+3]>110)oa++;if(q[i+3]>110)ob++;if(a[i+3]>110){op++;if(Math.abs(a[i]-q[i])+Math.abs(a[i+1]-q[i+1])+Math.abs(a[i+2]-q[i+2])>40)df++}}o.diff.push([op,df,oa,ob])}
    const g=GUARD.defs.find(d=>d.name==='Helden-Sprites');o.keep=g.keep;GUARD.trim(true);o.after=HSPR.IMG.size;return o});
  ok(S.size===47&&S.after===47&&S.keep===40,'HSPR.IMG hält 47 Bilder, Wächter (keep 40) entfernt nichts');
  ok(S.keys==='40,41,42,43,44,45,46','Pack-Sprites und Jin stehen vorn: bei Speichernot werden sie zuerst verdrängt, die 40 bisherigen behalten ihr Bild');
  ok(S.dims.every(d=>d[0]===214&&d[1]===158&&d[2]),'Pack-Sprites 214×158 (Datenbild, keine Datei)');
  ok(S.bytes<=9*1048576*.99,'Speicher aller Sprites '+S.bytes+' Bytes ≤ Budget bei 2 GB');
  ok(S.diff.every(d=>d[1]>d[0]*.2&&Math.abs(d[2]-d[3])<d[2]*.06),'Pack-Sprites deutlich umgefärbt, Umriss gleich ('+S.diff.map(d=>Math.round(d[1]/d[0]*100)+'%').join(' ')+')');
  /* Echter Kampf mit allen sechs: Künste und Ultras laufen, Zustände entstehen */
  await pg.evaluate(async()=>{save.opt.spd=50;for(const id of[40,41,42,43,44,45]){save.owned[id]={lv:60,xp:0,aw:0,at:id,ev:9,kl:5}}save.team=[44,43,42,41,40];closeModal();
    startBattle(customStage({L:20,el:'glut',kind:'test',title:'Pack',n:1,waves:[[{t:'golem',el:'erde'},{t:'golem',el:'hain'},{t:'golem',el:'flut',boss:1}]],music:'battle'}))});
  await pg.waitForTimeout(2500);
  const r=await pg.evaluate(async()=>{const out={};let q=777;Math.random=()=>{q=(q*16807)%2147483647;return q/2147483647};
    const U=id=>heroes.find(h=>h.id===id),
      reset=()=>{buffT=buffA=critT=0;shield=0;chain=0;for(const f of foes){f.dead=false;f.hp=f.mhp=1e7;f.st={};f.sp={};f.cs=0}for(const x of heroes){x.hp=x.mhp;x.dead=false;x.fx=[];x.st={};x.gauge=0}},
      sts=()=>foes.map(f=>Object.keys(f.st||{}).filter(k=>f.st[k]>0).join('+')),hi=()=>foes.reduce((b,f)=>f.hp>b.hp?f:b,foes[0]);
    out.ids=heroes.map(h=>h.id).join();
    reset();await doArt(U(40),false);out.ner={st:sts(),cs:foes.map(f=>f.cs|0)};
    reset();foes[2].hp=foes[2].mhp=3e7;foes[2].st={fluch:1};foes[2].cs=1;await doArt(U(40),false);out.ner2=foes[2].cs|0;   /* der verfluchte Gegner hat die meisten HP (Ziel von Pestkeim) */
    reset();await doArt(U(41),false);out.tek=sts();
    reset();await doArt(U(42),false);out.lum={st:sts(),crit:(U(42).fx||[]).some(s=>s.stat==='crit'),dmg:foes.reduce((s,f)=>s+1e7-f.hp,0)};
    reset();await doArt(U(43),false);out.hja=sts();
    {let w=0;for(let k=0;k<4;k++){q=1000+k*91;reset();const t=pickTarget();t.st={};const s0=t.hp;await doArt(U(43),false);const d0=s0-t.hp;q=1000+k*91;reset();const t2=pickTarget();t2.st={frier:2};const s1=t2.hp;await doArt(U(43),false);if(s1-t2.hp>d0*1.2)w++}out.hjaW=w}
    reset();await doArt(U(44),false);out.pen={st:sts(),g:heroes.filter(h=>h.id!==44).every(h=>h.gauge>=8),sh:shield>0};
    out.ult={};for(const id of[40,41,42,43,44]){reset();const s0=foes.reduce((s,f)=>s+f.hp,0);await doUlt(U(id));out.ult[id]=s0-foes.reduce((s,f)=>s+f.hp,0)}
    out.alive=heroes.every(x=>!x.dead);
    try{openLore(HEROES[41]);out.lore=!!document.querySelector('#sheet');closeModal()}catch(e){out.lore=String(e)}
    return out});
  /* zweiter Kampf mit Thessa (höchstens 5 Helden je Team) */
  await pg.evaluate(()=>{save.team=[45,44,43,42,41];startBattle(customStage({L:20,el:'glut',kind:'test',title:'Pack 2',n:1,waves:[[{t:'golem',el:'erde'},{t:'golem',el:'hain'},{t:'golem',el:'flut',boss:1}]],music:'battle'}))});
  await pg.waitForTimeout(2500);
  const r2=await pg.evaluate(async()=>{const out={};let q=4242;Math.random=()=>{q=(q*16807)%2147483647;return q/2147483647};const U=id=>heroes.find(h=>h.id===id),
      reset=()=>{buffT=buffA=critT=0;shield=0;chain=0;for(const f of foes){f.dead=false;f.hp=f.mhp=1e7;f.st={};f.sp={};f.cs=0}for(const x of heroes){x.hp=x.mhp;x.dead=false;x.fx=[];x.st={};x.gauge=0}},
      sts=()=>foes.map(f=>Object.keys(f.st||{}).filter(k=>f.st[k]>0).join('+'));
    out.ids=heroes.map(h=>h.id).join();
    {let w=0;for(let k=0;k<4;k++){q=2000+k*77;reset();const t=pickTarget();const s0=t.hp;await doArt(U(45),false);const d0=s0-t.hp;q=2000+k*77;reset();const t2=pickTarget();for(const f of foes)f.hp=f.mhp*.3;const s1=t2.hp;await doArt(U(45),false);if(s1-t2.hp>d0*1.2)w++}out.thW=w}
    reset();await doArt(U(45),false);out.the=sts();
    reset();const s0=foes.reduce((s,f)=>s+f.hp,0);await doUlt(U(45));out.ult=s0-foes.reduce((s,f)=>s+f.hp,0);return out});
  r.thW=r2.thW;r.the=r2.the;r.ult[45]=r2.ult;
  ok(r2.ids==='45,44,43,42,41','zweiter Kampf mit Thessa');
  ok(r.ids==='44,43,42,41,40','Kampf mit Pendrik, Hjalmar, Lumira, Tektor, Nerys');
  ok(r.ner.st.some(s=>/seuche/.test(s))&&r.ner.cs.some(c=>c>=1),'Nerys: Seuche und Fluch-Stapel ('+r.ner.st.join(' | ')+', Stapel '+r.ner.cs.join('/')+')');
  ok(r.ner2>=2,'Nerys: ein schon verfluchter Gegner bekommt weitere Stapel (1 → '+r.ner2+')');
  ok(r.tek.every(s=>/brk/.test(s))&&/lahm/.test(r.tek[0]),'Tektor: Rüstungsbruch auf allen, Lähmung vorn ('+r.tek.join(' | ')+')');
  ok(r.lum.crit&&r.lum.st.every(s=>s==='')&&r.lum.dmg>0,'Lumira: Krit-Fokus, Schaden, kein Zustand ('+r.lum.st.join(' | ')+')');
  ok(r.hja.some(s=>/frier/.test(s)),'Hjalmar: Ziel erstarrt ('+r.hja.join(' | ')+')');
  ok(r.hjaW>=3,'Hjalmar trifft gefrorene Ziele härter ('+r.hjaW+'/4)');
  ok(r.pen.st.some(s=>/verz/.test(s))&&r.pen.g&&r.pen.sh,'Pendrik: Zeitverzug, Leiste und Schild ('+r.pen.st.join(' | ')+')');
  ok(r.the.some(s=>/gift/.test(s)),'Thessa: Gift ('+r.the.join(' | ')+')');
  ok(r.thW>=3,'Thessa trifft angeschlagene Ziele härter ('+r.thW+'/4)');
  ok(Object.values(r.ult).every(d=>d>0),'jede Ultra trifft ('+Object.values(r.ult).join(' / ')+')');
  ok(r.alive,'Team bleibt unversehrt');
  ok(r.lore===true,'Legende von Tektor (Erde) öffnet ('+r.lore+')');
  ok(!errs.length,'keine Seitenfehler '+errs.slice(0,2).join(' | '));
  await b.close()}
console.log(`packs: ${n} Prüfungen, ${bad} Fehler${PORT?'':' (ohne Browser)'}`);process.exit(bad?1:0)})().catch(e=>{console.log('✗ '+e.message);process.exit(1)});
