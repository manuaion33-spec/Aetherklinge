/* Tests für Frame-Loop-Allokationen und Cache-Grenzen (Patch 2.3, Issue #5). Siehe CLAUDE.md §36.
   Aufruf: node tests/frame-loop.js <www> [Port]   (ohne Port: Quelltext; mit Port: Grenzen im echten Spiel) */
const fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const strip=t=>t.replace(/\/\*[^]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
const body=(src,sig)=>{const i=src.indexOf(sig);if(i<0)return'';let d=0,j=src.indexOf('{',i);const k=j;for(;j<src.length;j++){if(src[j]==='{')d++;else if(src[j]==='}'){d--;if(!d)break}}return src.slice(k,j+1)};
const G=rd('game.js'),D=rd('draw.js'),S=rd('skillfx.js'),GU=rd('guard.js'),TF=rd('tierfx.js'),TI=rd('tiers.js');

/* ---- 1. Keine neuen Listen im Bild ---- */
const BAD=/\.filter\(|\.map\(|\.slice\(|new Map\(|new Set\(|Array\.from\(|\{\.\.\.|\[\.\.\./;
for(const [nm,src,sig] of [['drawBattle',G,'function drawBattle('],['loop',G,'function loop(']]){
  const b=strip(body(src,sig));ok(b.length>200,nm+' gefunden');ok(!BAD.test(b),nm+': keine Listen-Kopien/Map/Set im Bild')}
ok(/const UQ=\[\],UP=\[\]/.test(G)&&/function uPush\(/.test(G),'Tiefenliste ist wiederverwendet (UQ/UP)');
ok(/const FITR=/.test(G),'fit() liefert ein wiederverwendetes Ergebnis');
ok(!/\.filter\(/.test(strip(body(G,'function drawBattle('))),'Teilchen und Tweens werden an Ort und Stelle verdichtet');
ok(/function fontCz\(/.test(G)&&/FNTC\.size>=64|FNTC\.size>63|FNTC\.size>\s*64/.test(G),'Schriftzeichenketten gemerkt und auf 64 begrenzt');
ok(/function\(a,b,c,d,e,g,h,i\)/.test(S)&&!/\(\.\.\.[a-z]+\)\s*=>|function\s*\([^)]*\.\.\./.test(strip(S).slice(0,4000)),'skillfx: Schutzhülle mit fester Stelligkeit (kein Rest-Array)');
ok(/\bFREE\b/.test(S),'skillfx: Teilchen aus festem Vorrat');
ok(/HXC=new Map/.test(D)&&/HEXA_MAX/.test(D),'hexA: Farbtabelle mit Obergrenze');
ok(/PBL/.test(D)&&/PBLAST/.test(D),'Pixel-Hintergrund: letzter Treffer gemerkt (kein Schlüsseltext pro Bild)');
ok(/const keys=Object\.freeze\(\{/.test(TI),'Prestige-Plan trägt fertige Schlüssel (einmal je Plan)');
const under=strip(body(TF,'under(')||TF);ok(!/'a'\+|'st'\+|'s'\+|'g'\+/.test(under.slice(under.indexOf('under'),under.indexOf('under')+1800)),'Prestige-Schichten bauen keine Schlüsseltexte pro Bild');

{const W=rd('weaponfx.js'),a=W.indexOf('BILD-SCHLEIFE:'),b=W.indexOf('ENDE BILD-SCHLEIFE');ok(a>0&&b>a&&!BAD.test(strip(W.slice(a,b)))&&!/new (?:Map|Set)\(/.test(strip(W)),'weaponfx.js: markierte Bild-Schleife ohne Listen-Kopien, kein eigener Zwischenspeicher (§45)')}
/* ---- 2. Jeder Zwischenspeicher ist angemeldet oder begründet frei ---- */
const FREI={DNAC:'je Held-id begrenzt (24)',WDC:'je Held-id und Rang begrenzt',FNTC:'auf 64 Einträge gedeckelt',TAB:'feste Tabelle, einmal berechnet',cache:'HLAY.cache (LRU 96), über HLAY.cache angemeldet',BNG:'Verläufe der Skill-Einblendung, fest auf 160 begrenzt (CAP), Überlauf leert (CLAUDE.md §41)'};
const files=fs.readdirSync(dir).filter(f=>/\.js$/.test(f)&&!/^(tbosses|heldsprites|aurasheets|build)\.js$/.test(f));
const found=[];for(const f of files){const t=strip(rd(f));const re=/^\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*new (?:Map|Set)\(\)/gm;let m;while((m=re.exec(t)))found.push([f,m[1]])}
ok(found.length>=25,'Zwischenspeicher gefunden ('+found.length+')');
for(const [f,nm] of found){const reg=new RegExp('\\(\\)=>[A-Za-z.]*\\b'+nm+'\\b').test(GU);
  ok(reg||FREI[nm]||nm==='IMG'||nm==='SEAL'||nm==='ARMC'||nm==='VGLY'||nm==='VBG',f+': '+nm+' ist in guard.js angemeldet oder als begrenzt begründet')}
ok(/\['Hintergrund-Bilder',\(\)=>PBI,/.test(GU)&&/\['Farbtöne',\(\)=>HXC,/.test(GU),'PBI und HXC sind angemeldet');
const regs=(GU.match(/\['[^']+',\(\)=>/g)||[]).length;ok(regs>=30,'mindestens 30 angemeldete Speicher ('+regs+')');

/* ---- 3. Grenzen im echten Spiel ---- */
(async()=>{
if(PORT){try{
  const {chromium,devices}=require('playwright');const b=await chromium.launch(),pg=await(await b.newContext({...devices['Pixel 7']})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(1500);
  const r=await pg.evaluate(()=>{const o={};const D=GUARD.defs;o.n=D.length;
    /* hexA über 1000 Farben: Tabelle bleibt unter der Grenze */
    for(let i=0;i<1000;i++)hexA('#'+(0x100000+i*977).toString(16).padStart(6,'0').slice(0,6),.5);o.hxc=HXC.size;
    /* Pixel-Hintergründe: weit über die Grenze füllen */
    const fake=document.createElement('canvas');fake.width=fake.height=512;
    for(let i=0;i<40;i++){PBI.set('t'+i,fake)}
    const before=PBI.size;GUARD.trim(true);o.pbiBefore=before;o.pbiAfter=PBI.size;
    /* alle Speicher: Füllen nicht möglich, aber Grenze und Mindestbestand prüfen */
    o.bad=D.filter(d=>d.map.size>d.keep&&sizeOf_(d)>d.mb*1048576*GUARD.K*1.05+1e6).map(d=>d.name);
    function sizeOf_(d){let s=0;for(const v of d.map.values()){if(typeof v==='string')s+=v.length;else if(v&&v.width)s+=v.width*v.height*4}return s}
    return o});
  ok(r.n>=30,'GUARD kennt '+r.n+' Speicher');
  ok(r.hxc<=400,'Farbtabelle bleibt ≤400 ('+r.hxc+')');
  ok(r.pbiBefore>=40&&r.pbiAfter<r.pbiBefore,'Hintergrund-Bilder werden verdrängt ('+r.pbiBefore+' → '+r.pbiAfter+')');
  ok(r.bad.length===0,'kein angemeldeter Speicher über seiner Grenze: '+r.bad.join(','));
  /* Ruhe-Zuteilung im Kampf: KB je Bild grob begrenzt (Messung über Heap-Stichprobe) */
  const cdp=await pg.context().newCDPSession(pg);await cdp.send('HeapProfiler.enable');
  await pg.evaluate(()=>{if(typeof startStage==='function')startStage(1)});await pg.waitForTimeout(2500);
  await pg.evaluate(()=>{window.__fc=0;(function t(){window.__fc++;requestAnimationFrame(t)})()});
  await cdp.send('HeapProfiler.startSampling',{samplingInterval:512,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true});
  await pg.waitForTimeout(4000);const prof=await cdp.send('HeapProfiler.stopSampling');const fr=await pg.evaluate(()=>window.__fc);
  let tot=0;(function w(nd){tot+=nd.selfSize;for(const c of nd.children)w(c)})(prof.profile.head);
  const kb=tot/1024/Math.max(1,fr);ok(fr>20,'Bilder gezählt ('+fr+')');ok(kb<40,'Zuteilung im Kampf unter 40 KB je Bild ('+kb.toFixed(1)+')');
  console.log('  Messwert: '+kb.toFixed(1)+' KB/Bild über '+fr+' Bilder');
  ok(errs.length===0,'keine Seitenfehler: '+errs.slice(0,2).join(' | '));
  await b.close()}catch(e){ok(false,'Browserprobe: '+e.message)}}
console.log(bad?`${bad} von ${n} Prüfungen fehlgeschlagen`:`Alle ${n} Frame-Loop-Tests bestanden`+(PORT?' (mit Browser)':''));process.exit(bad?1:0)})();
