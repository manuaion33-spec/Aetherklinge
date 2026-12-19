/* UI-Paket B (Patch 4.50): Kampf-HUD und Helden-Glanz. uib.css (Goldfassung, fester Kunst-Platz, Kartenzustände, Boss-Leiste, Team, Heldenseite, Evolution, Sparsam),
   game.js/meta.js/bannerfx.js/hitfeedfx.js (Lebenspunkte-Text, Rollen-Raute, Gegner-HUD ohne Zuteilung, Kette unter der Boss-Leiste, Grafikstufen im Zeichnen).
   Aufruf: node tests/uipaket-b.js <www> [Port]
   Ohne Port: Einbindung, Selektoren und Keyframes in uib.css, Pflichtregeln, Quelltext der Zeichner (Stufen-Schalter, keine Zuteilung, keine Rollennamen),
   Banner und Treffer-Effekte mit Grafikstufe, unveränderte Bilder und Version.
   Mit Port (Playwright, 360×640 und 320×568): Kopfleiste und Boss-Leiste, Karten ohne Springen beim Bereitwerden, Kunst-Platz, Anführer-Zeichen, Status-Marken,
   Zustände auf 10–13★, Lebenspunkte-Text ohne unnötiges Schreiben, gleiche Maße mit und ohne uib.css, Team-Raster mit Rollen-Raute, Sparsam über perfCheck
   und Gerätetest ohne Ansichtswechsel, Zeichen-Spion (Wackeln, Blitz, Einblendung), zurück auf Hoch, keine Seitenfehler. */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(W,f),'utf8'),strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:'"`\\])\/\/.*$/gm,'$1');
const body=(src,sig)=>{const i=src.indexOf(sig);if(i<0)return'';let d=0,j=src.indexOf('{',i+sig.length-1);const k=j;for(;j<src.length;j++){if(src[j]==='{')d++;else if(src[j]==='}'){d--;if(!d)break}}return src.slice(k,j+1)};
const html=rd('index.html'),css=rd('uib.css'),game=rd('game.js'),meta=rd('meta.js'),bfx=rd('bannerfx.js'),hfx=rd('hitfeedfx.js');
const G=strip(game),M=strip(meta),C=strip(css);

/* ---------- 1) Einbindung ---------- */
const pos=s=>html.indexOf(s);
ok((html.match(/href="uib\.css"/g)||[]).length===1&&pos('href="uib.css"')>pos('href="homehd.css"')&&pos('href="homehd.css"')>0,'uib.css genau einmal eingebunden, nach homehd.css');
ok(['style.css','uia.css','homehd.css','guard.js'].every(f=>!/uib/.test(rd(f))),'style.css, uia.css, homehd.css und guard.js kennen uib nicht');

/* ---------- 2) uib.css: Selektoren, Keyframes, Verbote ---------- */
/* Regeln zerlegen: [Selektor, Deklarationen]; @media wird durchlaufen, @keyframes getrennt gesammelt */
const rules=[],kfs=[];
(function walk(s){let i=0;while(i<s.length){const o=s.indexOf('{',i);if(o<0)break;const head=s.slice(i,o).trim();let d=1,j=o+1;for(;j<s.length&&d;j++){if(s[j]==='{')d++;else if(s[j]==='}')d--}
  const inner=s.slice(o+1,j-1);if(/^@media/.test(head))walk(inner);else if(/^@keyframes/.test(head))kfs.push([head,inner]);else rules.push([head,inner]);i=j}})(C);
const sels=[];for(const [h] of rules){let d=0,cur='';for(const ch of h){if(ch==='(')d++;else if(ch===')')d--;if(ch===','&&!d){sels.push(cur.trim());cur=''}else cur+=ch}sels.push(cur.trim())}
const PRE=['#app','#vBattle','#party','#vTeam','#fplates','#grid','#detail','#dStats','#dSide','#dAct','#dBands','.sheet:has(','.app.inbattle','#vVil','#vDungeon','#vVortex','#vTrial','#vWBoss'];   /* letzte fünf: Teil 3/4 (§102), geprüft in uipaket-b34.js */
const badSel=sels.filter(s=>!PRE.some(p=>s===p||s.startsWith(p)&&/^[\s.#:\[(]/.test(s.slice(p.length))||p.endsWith('(')&&s.startsWith(p)));
ok(rules.length>60&&!badSel.length,'uib.css: jeder Selektor beginnt mit einem erlaubten Präfix ('+rules.length+' Regeln) '+JSON.stringify(badSel.slice(0,4)));
ok(!/#vHome/.test(C)&&!/\.ldr\b/.test(C)&&!/url\(/.test(C),'uib.css: kein #vHome, kein .ldr, keine Bilder (url)');
const hc=rules.filter(([h])=>/\.hcrest\b/.test(h));
ok(hc.length<=1&&hc.every(([h,b])=>h.split(',').filter(x=>/\.hcrest/.test(x)).every(x=>/^#app\.qlo /.test(x.trim()))&&/^animation:none!important;?$/.test(b.trim())),'.hcrest nur in der Sparsam-Regel ohne Animation');
ok(kfs.length>=2&&kfs.every(([,b])=>[...b.matchAll(/([a-z-]+)\s*:/g)].every(p=>['opacity','transform','filter'].includes(p[1]))),'Keyframes animieren nur opacity, transform oder filter ('+kfs.map(k=>k[0].slice(11)).join(', ')+')');
const tileSelf=rules.filter(([h])=>h.split(',').some(x=>/(#grid|\.fgrid) \.tile(\[[^\]]*\]|\.[\w-]+|:not\([^)]*\))*$/.test(x.trim())));
ok(tileSelf.every(([,b])=>!/(^|;)\s*(background|box-shadow)\s*:/.test(b)),'Kachel selbst (#grid .tile, .fgrid .tile) ohne background und box-shadow (Prestige-Schatten bleiben)');

/* ---------- 3) Pflichtregeln ---------- */
const has=(sel,re)=>rules.some(([h,b])=>h.split(',').some(x=>sel instanceof RegExp?sel.test(x.trim()):x.trim()===sel)&&(!re||re.test(b)));
ok(has('#vBattle',/z-index:2/)&&has('#vTeam',/z-index:2/),'Vignette liegt nicht über dem HUD (#vBattle und #vTeam z-index 2)');
ok(has(/^#party .*\.art$/,/display:block/)&&has(/^#party .*\.art$/,/height:24px/)&&has(/^#party .*\.art$/,/pointer-events:none/),'fester Kunst-Platz: .art immer da, 24 px, ohne Bereitschaft ohne Tippwirkung');
ok(has(/\.ko::after$/,/content:"K\.O\."/),'K.O. im ::after der Karte');
ok(has(/#dStats \.st\.pw$/,/var\(--ubev\)/)&&!rules.some(([s,b])=>/#dStats \.st\.gold$/.test(s)&&/background|border/.test(b)),'Heldenseite: Kraft behält die Goldfassung, Typ nicht');
ok(rules.some(([s,b])=>/#grid \.tile \.tn/.test(s)&&/position:relative/.test(b)),'Team-Kachel: Name und Sterne liegen über dem Glanz');
ok(has(/\.grd \.art::before$/,/font-size:7\.5px/),'ABWEHR passt auf schmalen Bildschirmen in den Platz');
ok(has(/\.grd::before$/,/content:""/)&&has(/\.grd \.art::before$/,/content:"ABWEHR"/),'Abwehr: Rahmen statt Säule, Beschriftung im Kunst-Platz');
ok(rules.some(([h,b])=>/^#app\.qlo /.test(h)&&/#party \.card/.test(h)&&/main::before/.test(h)&&/animation:none!important/.test(b)),'Sparsam: #app.qlo stoppt Karten-, Rahmen-, Kachel- und Runen-Animationen');
ok(kfs.some(([h])=>/ubfade/.test(h))&&has(/^#app\.qlo .*\.tso\.pl::after$/,/ubfade/),'Sparsam: „+10:00“ blendet ruhig aus (ubfade)');
ok(has(/\.hp em$/,/position:absolute/),'Lebenspunkte-Text in der Leiste (.hp em)');
ok(/@media\s*\(prefers-reduced-motion:reduce\)\{[\s\S]*animation:none!important/.test(C),'ruhige Bewegung: Animationen aus wie bei Sparsam');
ok(has(/^#vBattle \.bb\.ae/)&&has(/^#vBattle \.bb\.ae \.bbf$/)&&has(/^#vBattle \.bb\.ae\.p2 \.bbf$/),'Äther-Boss-Leiste bleibt im Äther-Farbton (Varianten wiederholt)');
const roles=['tank','krieger','schuetze','magier','assassine','hexenmeister','alchemist','fluchweber','berserker','abyss'];
ok(roles.every(r=>has(`#app .ubro[data-ro=${r}]`,/--roc:#[0-9a-f]{6};--rog:"/)),'Rollen-Raute: Zeichen und Farbe für alle 10 Rollen (nur in CSS)');

/* ---------- 4) game.js / meta.js ---------- */
const fb=sig=>body(G,sig),db=fb('function drawBattle(dt)'),fh=fb('function drawFoeHud(c,f)'),ch=fb('function drawChain(c,W,H,dt)'),dd=fb('function drawDetail(dt)'),df=body(M,'function drawFormation(dt)'),
  hu=fb('function drawHeroUnit(c,h,dt)'),sc=fb('function syncCards()'),vb=fb('function vib(ms)');
ok(db.length>2000&&/const lo=GQ>=2,sk=lo\?0:GQ===1\?\.6:1;/.test(db)&&/shake\*sk/.test(db)&&/shake=Math\.max\(0,shake-dt\*40\)/.test(db),'drawBattle: Wackeln je Stufe (Mittel ×.6, Sparsam 0), der Zähler läuft wie bisher ab');
ok(!/rgba\(\$\{flashC\}/.test(G)&&/FLS='rgb\('\+flashC\+'\)'/.test(db)&&/if\(flashW>0\)\{if\(GQ<2\)/.test(db)&&/flashW=Math\.max\(0,flashW-dt\*1\.8\)/.test(db),'Vollbild-Blitz: Farbe nur bei Wechsel als Text (FLS), Sparsam keiner, Abklingen unverändert');
ok(/const tz=lo\?\(sd&&sd\.camZ\|\|1\):cam\.tz/.test(db)&&/const zi=lo\?1:/.test(db),'Sparsam: kein Kamera-Stoß, kein Zoom-Puls (Großjagd-Zoom bleibt)');
ok(/c\.ellipse\(q\.x,q\.y\+2,30\*s,9\*s,0,a-\.35,a\+\.35\)/.test(db)&&/XN\[Math\.min\(n,8\)\]/.test(db)&&!/q\.y-96\*q\.s/.test(db),'Bedrohung: vier Klammern am Fuß statt Fadenkreuz am Kopf, Zahl aus fester Tabelle');
ok(/if\(GQ<2\)\{c\.save\(\);c\.globalCompositeOperation='lighter';glow\(c,o\.x,o\.y/.test(db)&&/shadowBlur=GQ<2\?14:0/.test(db),'Kugel-Leuchten und Funken-Schein nur außerhalb von Sparsam');
ok(/c\.font=fontCz\(/.test(db)&&/if\(!INTG\|\|INTG_Y!==ty\)\{INTG=lg\(/.test(db)&&!/`900 \$\{/.test(db),'Boss-Vorstellung: Schrift aus fontCz, Verlauf nur bei geänderter Höhe');
ok(fh.length>1500&&!/\blg\(|createLinearGradient|createRadialGradient|`/.test(fh)&&/Math\.min\(FW-15,/.test(fh)&&/Math\.min\(FW-19,/.test(fh)&&fh.includes('SVFX.chips(c,SV.view(f),'),'drawFoeHud: keine Verläufe, keine Vorlagen-Texte, Absicht und Countdown bleiben im Feld, Status-Marken unverändert');
const fhRest=fh.replace(/if\(f\._itg!==tg\)\{[^}]*\}/,'').replace(/IMMT\[f\.imm\]\|\|\(IMMT\[f\.imm\]='[^']*'\+ELEM\[f\.imm\]\.n\+'[^']*'\)/,'').replace(/if\(f\._cdv!==f\.cd\)\{[^}]*\}/,'');
ok(/if\(f\._itg!==tg\)\{f\._itg=tg;f\._itx=/.test(fh)&&/if\(f\._cdv!==f\.cd\)\{f\._cdv=f\.cd;f\._cdx=/.test(fh)&&/if\(f\._nmw==null\)f\._nmw=c\.measureText/.test(fh)&&!/\.slice\(|'\s*\+|\+\s*'/.test(fhRest),'drawFoeHud: Texte (Ziel, Immun, Countdown) und Namensbreite nur bei Änderung, sonst keine Zeichenketten');
ok(/BBFX\.R/.test(ch)&&/GQ<2/.test(ch)&&/if\(!CHG\)\{CHG=\[\];/.test(ch)&&/fontCz\(/.test(ch)&&!/`/.test(ch),'drawChain: unter der Boss-Leiste, Verläufe einmal, Schrift aus fontCz, Sparsam ohne Schein und Aufpoppen');
const chRest=ch.replace(/if\(!CHG\)\{CHG=\[\];[^}]*\}/,'');
ok(!/\blg\(|createLinearGradient/.test(chRest)&&!/'\s*\+|\+\s*'/.test(chRest.replace(/chainCall=\{[^}]*\}/,'').replace(/if\(SPKV!==sparkN\)\{[^}]*\}/,'').replace(/lastChain=chain;CHSTR=''\+chain/,'').replace(/if\(CHSTR===''\)CHSTR=''\+chain/,'')),'drawChain: keine Verläufe und Texte je Bild (nur beim Ereignis bzw. bei geänderter Zahl)');
ok(/^\{GQ=save\.opt\.q\|0;/.test(dd),'drawDetail liest die Grafikstufe zuerst (nach dem Gerätetest sofort richtig)');
ok(/fit\(fcv\),c=fctx;GQ=save\.opt\.q\|0;/.test(df)&&df.indexOf('GQ=save.opt.q|0')<df.indexOf('createRadialGradient'),'drawFormation liest die Grafikstufe direkt nach fit');
ok((dd.match(/createRadialGradient/g)||[]).length===1,'drawDetail: genau ein radialer Verlauf je Bild');
ok(/if\(GQ<2\)\{c\.save\(\);c\.globalCompositeOperation='lighter'/.test(dd)&&/if\(GQ===0\)\{c\.save\(\);c\.globalCompositeOperation='lighter';c\.lineCap/.test(dd)&&/if\(evoFx&&GQ<2\)/.test(dd)&&/c\.globalAlpha=GQ<2\?fl:\.15;c\.fillStyle=GQ<2\?'#fff':'#ffd86a'/.test(dd),'Heldenseite: Strahlen ab Mittel aus, Bänder nur Hoch, Entwicklungsblitz in Sparsam .15 gold');
ok(/c\.rotate\(GQ<2\?time\*\.03:0\)/.test(df)&&/k<\(GQ>=2\?0:GQ\?13:26\)/.test(df)&&/GQ>=2\?0:time,on\)/.test(df),'Aufstellung: Drehung, Funkeln (26/13/0) und Podest-Zeit je Stufe');
ok(/if\(GQ<2\)\{c\.globalCompositeOperation='lighter';glow\(c,p\.x,p\.y-36\*p\.s,46\*p\.s/.test(hu)&&/globalAlpha=GQ<2\?\.25\+\.2\*Math\.sin\(time\*6\):\.4/.test(hu)&&/!h\.acted&&GQ<2\)c\.translate/.test(hu),'Heldenfigur: Bereit-Leuchten, Puls bei wenig Leben und Hüpfen nur außerhalb von Sparsam');
ok(/const pu=GQ>=2\?\.5:/.test(hu)&&/globalCompositeOperation=GQ>=2\?'source-over':'lighter'/.test(hu)&&!/`rgba\(/.test(hu),'Abwehr-Bogen: Sparsam ruhig und normal überblendet, keine Vorlagen-Farbtexte');
ok(/_hpv/.test(sc)&&/if\(el\._hpv!==hv\)\{el\._hpv=hv;el\.querySelector\('\.hp em'\)\.textContent=hpTxt\(hv\)\}/.test(sc)&&!/Math\.random/.test(sc)&&!/ldr|leaderId/.test(sc.slice(0,900)),'syncCards: Lebenspunkte-Text nur bei Änderung, kein Zufall, kein Anführer-Code am Anfang');
ok(/<div class="hp"><i><\/i><em><\/em><\/div>/.test(G),'Karte: Lebenspunkte-Text in der Leiste');
ok(/\$\{tileImg\(h\)\}\$\{roTag\(h\)\}<i class="ubel" style="--ec:\$\{ELEM\[h\.el\]\.c\}"><\/i>/.test(G)&&/style="--rc:\$\{RAR\[er\]\.c\}">\$\{gzTag\(er,h\)\}\$\{tileImg\(h\)\}/.test(G),'Team-Kachel: Rahmen zuerst, dann Bild, Rollen-Raute und Element-Kugel');
ok(/\$\{gzTag\(effR\(f\),f\)\}\$\{tileImg\(f\)\}\$\{roTag\(f\)\}<i class="ubel"/.test(M),'Fusions-Kachel: Rollen-Raute und Element-Kugel nach dem Bild');
ok(/tl\('Typ',SND\.isSonder\(h\)\?SND\.archName\(h\):roTag\(h\)\+/.test(G),'Heldenseite: Rollen-Raute vor dem Typ');
ok(/const roKey=h=>\{const g=typeof RST!=='undefined'&&RST\.groupOf\(h\);return g\?g\.k:''\}/.test(G)&&/const hpTxt=v=>/.test(G),'Rolle über RST.groupOf (eine Quelle), Lebenspunkte-Format in hpTxt');
const RL=new RegExp("['\"](?:"+roles.join('|')+")['\"]");
ok(!RL.test(G.replace("h.role==='tank'",''))&&!RL.test(M),'keine Rollennamen im Spielcode (Zeichen und Farben nur in uib.css)');
ok(/save\.opt\.vib!==false/.test(vb)&&!/save\.opt\.q/.test(vb),'Vibration folgt nur ihrer eigenen Einstellung (nicht der Grafikstufe)');
{const fx=G.slice(G.indexOf('function drawFx'),G.indexOf('\n}',G.indexOf('function drawFx')));
 ok(fx.length>2000&&!/c\.shadowBlur=[1-9]/.test(fx)&&(fx.match(/c\.shadowBlur=GQ<2\?\d+:0/g)||[]).length>=20,'Kunst-Effekte: starke Leuchtschatten nur ab Mittel');
 ok(/if\(GQ<2\)\{c\.globalAlpha=\.4\*\(1-k\);c\.fillStyle=f\.col;c\.fillRect\(0,0,W,H\)\}/.test(fx)&&/if\(GQ<2\)\{c\.globalAlpha=\.25\*Math\.sin\(k\*Math\.PI\);c\.fillStyle=f\.l;c\.fillRect\(0,0,W,H\)\}/.test(fx),'Kunst-Effekte: Sparsam ohne Farbblitz über das ganze Feld (Schnitt, Schwerter)');
 const LG=rd('legend.js');ok(/if\(GQ<2\)\{c\.globalAlpha=Math\.min\(1,k\*3\)\*al\*\.25;c\.fillStyle='#bfeaff'/.test(LG)&&/if\(GQ<2\)\{c\.globalAlpha=\(1-k\)\*\.18;c\.fillStyle=pa\[0\];c\.fillRect\(0,0,W,H\)\}/.test(LG),'Legendäre Kunst: Sparsam ohne hellen Vollbild-Schleier');
 ok(/BBAR\.visible\(phase==='end'\)\)for\(let i=0;i<BBFX\.R\.length;i\+\+\)if\(BBFX\.R\[i\]\.on\)bo\+=56/.test(G),'Kette rückt nur unter eine sichtbare Boss-Leiste')}
ok(/function drawCut\(c,W,H,dt\)\{cut\.t\+=dt;if\(cut\.t\/cut\.d>=1\)\{cut=null;return\}BNFX\.draw\(c,W,H,cut,ELEM\[cut\.h\.el\],pimg\(cut\.h\),GQ\)\}/.test(G),'drawCut gibt die Grafikstufe an die Einblendung weiter');
ok(/const XN=\[/.test(G)&&/const IMMT=\{\}/.test(G)&&/let CHG=null/.test(G)&&/let INTG=null,INTG_Y=-1/.test(G)&&!/^(const|let|var)\s+(XN|IMMT|CHS|CHG|INTG|FLK|FLS)\s*=\s*new (Map|Set)/m.test(G),'feste Tabellen und Verläufe für das HUD, kein neuer Map/Set');

/* ---------- 5) bannerfx.js und hitfeedfx.js ---------- */
const bl=strip(bfx),b0=bl.indexOf('BILD-SCHLEIFE'),b1=bl.indexOf('ENDE BILD-SCHLEIFE'),bloop=bfx.slice(bfx.indexOf('BILD-SCHLEIFE'),bfx.indexOf('ENDE BILD-SCHLEIFE')),blc=strip(bloop);
ok(/function draw\(c,W,H,cut,E,im,q\)\{\s*const lo=q>=2,mid=q===1;/.test(blc),'Einblendung: draw(c,W,H,cut,E,im,q) mit lo=q>=2 in der Bild-Schleife');
ok(blc.length>1500&&!/\bnew\b|=>|\.(push|map|filter|slice)\(|`|createLinearGradient|createRadialGradient/.test(blc),'Einblendung: Bild-Schleife ohne neue Objekte, Pfeile, Listen, Vorlagen-Texte und Verläufe');
ok(/s<\(lo\?0:cf\.shine\)/.test(blc)&&/g=\(lo\|\|mid\)\?0:cf\.ghost/.test(blc)&&/cf\.sparks>0&&!lo/.test(blc)&&/cf\.split>0&&!lo&&!mid/.test(blc)&&/imp>0&&!lo/.test(blc)&&/lo\?\.8:\.6\+\.4\*Math\.sin/.test(blc),'Einblendung: Mittel ohne Nachbilder und Farbsaum, Sparsam ohne Glanz, Funken, Einschlag und Puls');
ok(/c\.globalCompositeOperation=low\(\)\?'source-over':'lighter'/.test(hfx)&&/\(lo\?\.7:1\)/.test(hfx),'Treffer-Effekte: Sparsam normal überblendet, etwas blasser');

/* ---------- 6) Version und Bilder ---------- */
try{ok(/versionCode 95\b/.test(fs.readFileSync(path.join(W,'..','android','app','build.gradle'),'utf8')),'Android-Version unverändert (versionCode 95)')}catch(e){ok(false,'build.gradle lesbar: '+e.message)}
{let st=null;try{st=cp.execSync('git status --porcelain -- img',{cwd:W,stdio:['ignore','pipe','ignore']}).toString()}catch(e){}
 if(st!==null)st=require('./lib/helfer').ohneFreigabe(st);if(st!==null)ok(st.trim()==='','www/img unverändert (git status leer)')}

if(!PORT){console.log(`UI-Paket B (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}

/* ===================== Browser ===================== */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const errs=[];
  const rect='(e=>{if(!e)return null;const r=e.getBoundingClientRect();return{l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width,h:r.height}})';
  const over=(a,c)=>a&&c&&a.l<c.r-1&&c.l<a.r-1&&a.t<c.b-1&&c.t<a.b-1;
  try{
  for(const [VW,VH] of [[360,640],[320,568]]){const T=VW+'×'+VH+': ';
    const pg=await(await b.newContext({viewport:{width:VW,height:VH},deviceScaleFactor:1})).newPage();
    pg.on('pageerror',e=>errs.push(T+e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(T+'console: '+m.text())});
    await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);
    await pg.evaluate(()=>{const S=__ae.save;S.opt.q=0;S.opt.qMan=1;S.tut=Object.assign(S.tut||{},{tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1});
      for(const h of HEROES)if(!S.owned[h.id])gainHero(h,1+(h.id*5)%14);S.team=[0,4,8,12,25];syncQ()});
    /* ---- 1) Boss-Kampf ---- */
    await pg.evaluate(()=>{closeModal();runWB('normal')});await pg.waitForTimeout(2600);
    const bt=await pg.evaluate(rect=>{const R=eval(rect),bar=R(document.querySelector('#vBattle .bbar')),cv=R(document.getElementById('cv')),st=document.getElementById('stName'),wv=document.getElementById('wave'),fl=document.getElementById('flee');
      const n0=Date.now();__ae.save.twr.buf={gold:{p:100,u:n0+600000}};TSOFX.refresh();const th=document.getElementById('tsoHud'),thr=R(th),rows=[...document.querySelectorAll('#bossBar .bb.on')].map(R);
      const o={view,bar,cv,stW:R(st).w,wv:wv.scrollWidth<=wv.clientWidth+1,fl:fl.scrollWidth<=fl.clientWidth+1,bb:rows.map(x=>x.h),rb:Math.max(...rows.map(x=>x.b)),th:thr,thHid:th.hidden,thTop:getComputedStyle(th).top,field:R(document.getElementById('field'))};
      __ae.save.twr.buf={};TSOFX.refresh();return o},rect);
    ok(bt.view==='vBattle'&&bt.bar.h<=56&&bt.bar.b<=bt.cv.t+.5,T+'Kopfleiste höchstens 56 px ('+bt.bar.h.toFixed(1)+'), endet über dem Kampffeld');
    ok(bt.stW>=(VW>=360?100:90),T+'Kampfname hat Platz ('+Math.round(bt.stW)+' px)');
    ok(bt.wv&&bt.fl,T+'„Runde …“ und „Flucht“ passen in ihre Felder');
    ok(bt.bb.length>=1&&bt.bb.every(h=>h<=51),T+'Boss-Zeile höchstens 51 px ('+bt.bb.map(h=>h.toFixed(1))+')');
    ok(!bt.thHid&&bt.thTop==='64px'&&bt.th.t>=bt.rb-.5&&bt.th.b<bt.field.b*.6,T+'Sonder-Buffs unter der Boss-Leiste (top 64, ab '+Math.round(bt.th.t)+' px, Leiste bis '+Math.round(bt.rb)+')');
    ok(await pg.evaluate(()=>{const was=sd.aeG;let k=0;const f=AEFX.gateSkip;sd.aeG=1;try{AEFX.gateSkip=()=>{k++}}catch(e){}const bar=document.querySelector('#vBattle .bbar #wave');
      bar.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));try{AEFX.gateSkip=f}catch(e){}sd.aeG=was;return k===0}),T+'Antippen der Kopfleiste kürzt nichts ab');

    /* ---- 2) Karten ---- */
    const cd=await pg.evaluate(async rect=>{const R=eval(rect),w=ms=>new Promise(r=>setTimeout(r,ms)),cards=()=>[...document.querySelectorAll('#party .card')];
      for(const h of heroes){h.gauge=0;h.ug=0;h.ms=0;h.guard=0;h.acted=false;h.st={}}syncCards();await w(80);
      const o={h0:cards().map(c=>R(c).h),cv0:document.getElementById('cv').clientHeight,pe:cards().map(c=>getComputedStyle(c.querySelector('.art')).pointerEvents),ah:cards().map(c=>R(c.querySelector('.art')).h)};
      heroes[0].gauge=100;syncCards();await w(80);o.h1=cards().map(c=>R(c).h);o.cv1=document.getElementById('cv').clientHeight;
      const a0=document.querySelector('#c-0 .art');o.k=[a0.textContent,a0.scrollWidth-a0.clientWidth,getComputedStyle(a0).pointerEvents];{const q=R(a0),e=document.elementFromPoint(q.l+q.w/2,q.t+q.h/2);o.hit=q.h>=20&&(e===a0||a0.contains(e))&&getComputedStyle(a0).color!=='rgba(0, 0, 0, 0)'}
      const hm=heroes.find(h=>h.er>=5)||heroes[1];hm.er=Math.max(hm.er,5);hm.gauge=200;syncCards();const am=document.querySelector('#c-'+hm.i+' .art');o.m=[am.textContent,am.scrollWidth-am.clientWidth];
      const hu=heroes[2];const er0=hu.er;hu.er=Math.max(6,hu.er);hu.ug=100;syncCards();const au=document.querySelector('#c-'+hu.i+' .art');o.u=[au.textContent,au.scrollWidth-au.clientWidth];hu.er=er0;
      o.h2=cards().map(c=>R(c).h);o.cv2=document.getElementById('cv').clientHeight;
      const l=document.querySelector('#party .card .ldr'),lc=l&&getComputedStyle(l),lv=l&&l.closest('.card').querySelector('.lv');o.ldr=l?{t:lc.top,l:lc.left,lt:R(l).t,lvb:R(lv).b,ov:false}:null;
      heroes[3].st={brand:2,gift:2,reg:2};syncCards();await w(60);const c3=document.getElementById('c-'+heroes[3].i),im=R(c3.querySelector('img'));
      const chipRel=()=>{const m=R(c3.querySelector('img'));return[...c3.querySelectorAll('.sts i')].filter(i=>!i.hidden).map(i=>{const q=R(i);return[Math.round((q.t-m.t)*10)/10,Math.round((m.b-q.b)*10)/10]})};
      o.chips=chipRel();const L=document.querySelector('link[href="uib.css"]');L.disabled=true;await w(60);o.chips0=chipRel();L.disabled=false;await w(60);heroes[3].st={};
      for(const h of heroes){h.gauge=0;h.ug=0}syncCards();return o},rect);
    ok(cd.h0.every(h=>Math.abs(h-cd.h0[0])<.5),T+'alle Karten gleich hoch ('+cd.h0[0].toFixed(1)+')');
    ok(cd.h1.every((h,i)=>Math.abs(h-cd.h0[i])<.5)&&cd.cv1===cd.cv0&&cd.h2.every((h,i)=>Math.abs(h-cd.h0[i])<.5)&&cd.cv2===cd.cv0,T+'Bereitwerden lässt nichts springen (Karten '+cd.h0[0].toFixed(1)+'→'+cd.h1[0].toFixed(1)+', Feld '+cd.cv0+'→'+cd.cv1+'→'+cd.cv2+')');
    ok(cd.ah.every(h=>Math.abs(h-24)<.5),T+'Kunst-Platz hat auch ohne Bereitschaft seine feste Höhe 24 px ('+cd.ah+')');
    ok(cd.pe.every(p=>p==='none')&&cd.k[2]==='auto'&&cd.hit,T+'Kunst-Platz ohne Bereitschaft ohne Tippwirkung, bereit sichtbar und antippbar');
    ok(cd.k[0]==='KUNST'&&cd.k[1]<=1&&cd.m[0]==='MEISTER'&&cd.m[1]<=1&&cd.u[0]==='ULTRA'&&cd.u[1]<=1,T+'KUNST, MEISTER und ULTRA passen in den Kunst-Platz ('+[cd.k[1],cd.m[1],cd.u[1]]+')');
    ok(cd.ldr&&cd.ldr.t==='21px'&&cd.ldr.l==='4px'&&cd.ldr.lvb<=cd.ldr.lt+.5,T+'Anführer-Zeichen unverändert (top 21, left 4) und nicht unter dem Level '+JSON.stringify(cd.ldr));
    /* Die 2×2-Marken reichen bei 61 px Porträt schon ohne uib.css in die obere Hälfte (statusview.js misst bei 412×860); geprüft wird: unverändert und im Porträt */
    ok(cd.chips.length===3&&cd.chips0.length===3&&cd.chips.every((c,i)=>Math.abs(c[0]-cd.chips0[i][0])<=1&&Math.abs(c[1]-cd.chips0[i][1])<=1)&&cd.chips.every(c=>c[0]>=0&&c[1]>=-1),T+'Status-Marken liegen wie ohne uib.css unten im Porträt '+JSON.stringify([cd.chips,cd.chips0]));

    /* ---- 3) Zustände auf 10–13★ ---- */
    const tp=await pg.evaluate(()=>{const c=document.getElementById('c-1'),cl=c.className,g=(p)=>getComputedStyle(c,p||null),o={};c.classList.add('tp11');
      c.classList.add('ready');o.ready=g().borderTopColor;c.classList.remove('ready');c.classList.add('master');o.master=g().borderTopColor;c.classList.remove('master');
      c.classList.add('grd');o.grd=g().borderTopColor;o.gb=[g('::before').content,parseFloat(g('::before').width),c.clientWidth,parseFloat(g('::before').height)];o.ga=getComputedStyle(c.querySelector('.art'),'::before').content;c.classList.remove('grd');
      c.classList.add('ko');o.ko=g('::after').content;c.className=cl;return o});
    ok(tp.ready==='rgb(232, 196, 106)'&&tp.master==='rgb(255, 138, 240)'&&tp.grd==='rgb(154, 216, 255)',T+'10–13★: Rahmenfarbe für bereit, Meister und Abwehr bleibt sichtbar '+JSON.stringify([tp.ready,tp.master,tp.grd]));
    ok(/K\.O\./.test(tp.ko),T+'10–13★: K.O. im ::after ('+tp.ko+')');
    ok(tp.gb[0]==='""'&&Math.abs(tp.gb[1]-tp.gb[2])<=1&&tp.ga==='"ABWEHR"',T+'Abwehr: Rahmen über die ganze Karte statt Säule, Beschriftung „ABWEHR“ '+JSON.stringify(tp.gb));

    /* ---- 4) Lebenspunkte-Text ---- */
    const hp=await pg.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),txt=h=>document.querySelector('#c-'+h.i+' .hp em').textContent;syncCards();
      const o={eq:heroes.every(h=>txt(h)===hpTxt(Math.ceil(h.hp))),fmt:[hpTxt(0),hpTxt(-5),hpTxt(99999),hpTxt(123456),hpTxt(2.5e8),hpTxt(12.2)]};
      const h=heroes[0],t0=txt(h);h.hp-=1;syncCards();o.chg=txt(h)!==t0&&txt(h)===hpTxt(Math.ceil(h.hp));
      let k=0;const mo=new MutationObserver(l=>{k+=l.length});document.querySelectorAll('#party .hp em').forEach(e=>mo.observe(e,{subtree:true,childList:true,characterData:true}));
      for(let i=0;i<30;i++)syncCards();await w(30);mo.disconnect();o.mu=k;
      const em=document.querySelector('#c-0 .hp em'),hb=document.querySelector('#c-0 .hp');o.fit=em.scrollWidth<=hb.clientWidth+1;return o});
    ok(hp.eq,T+'Lebenspunkte-Text jeder Karte = hpTxt(aufgerundete LP)');
    ok(JSON.stringify(hp.fmt)===JSON.stringify(['0','0',(99999).toLocaleString('de-DE'),'123k','250M','13'])||hp.fmt[0]==='0'&&hp.fmt[1]==='0'&&/k$/.test(hp.fmt[3])&&/M$/.test(hp.fmt[4])&&hp.fmt[5]==='13',T+'hpTxt: nie negativ, k ab 100.000, M ab 100 Mio. '+JSON.stringify(hp.fmt));
    ok(hp.chg,T+'nach Schaden ändert sich der Text');
    ok(hp.mu===0,T+'30 Abgleiche ohne Änderung schreiben nichts ('+hp.mu+')');
    ok(hp.fit,T+'Lebenspunkte-Text passt in die Leiste');

    /* ---- 5a) Boss-Zeile mit und ohne uib.css ---- */
    const bbh=await pg.evaluate(async()=>{const L=document.querySelector('link[href="uib.css"]'),w=ms=>new Promise(r=>setTimeout(r,ms)),hh=()=>[...document.querySelectorAll('#bossBar .bb.on')].map(e=>e.getBoundingClientRect().height);
      const a=hh();L.disabled=true;await w(60);const c=hh();L.disabled=false;await w(60);return[a,c]});
    ok(bbh[0].length>0&&bbh[0].every((h,i)=>Math.abs(h-bbh[1][i])<.5),T+'Boss-Zeile gleich hoch mit und ohne uib.css ('+bbh[0]+' / '+bbh[1]+')');

    /* ---- 8) Zeichen-Spion ---- */
    const spy=await pg.evaluate(()=>{const c=ctx,S=__ae.save,o={};intro=0;cut=null;
      const run=(q,set)=>{S.opt.q=q;set();const tr=[],fr=[],ar=[];const T0=c.translate,F0=c.fillRect,A0=c.arc;
        c.translate=function(x,y){tr.push([x,y]);return T0.call(this,x,y)};c.fillRect=function(x,y,w,h){fr.push([x,y,w,h,c.globalAlpha,String(c.fillStyle)]);return F0.call(this,x,y,w,h)};c.arc=function(x,y,r,a,b,cc){ar.push(r);return A0.call(this,x,y,r,a,b,cc)};
        try{drawBattle(.001)}finally{delete c.translate;delete c.fillRect;delete c.arc}return{tr,fr,ar,W:FW,H:FH}};
      const full=(r)=>r.fr.filter(f=>f[0]<=0&&f[1]<=0&&f[2]>=r.W&&f[3]>=r.H&&f[4]>.2&&f[5]==='#ffffff').length;
      let r=run(2,()=>{shake=20});o.t2=r.tr[0];r=run(0,()=>{shake=20});o.t0=r.tr[0];shake=0;
      r=run(2,()=>{flashW=.6;flashC='255,255,255'});o.f2=full(r);r=run(0,()=>{flashW=.6;flashC='255,255,255'});o.f0=full(r);r=run(1,()=>{flashW=.6;flashC='255,255,255'});o.f1=r.fr.filter(f=>f[2]>=r.W&&f[3]>=r.H&&f[5]==='#ffffff').map(f=>+f[4].toFixed(2));flashW=0;
      const dc=window.drawCut;let gq=[];window.drawCut=function(a,b,cc,d){gq.push(GQ);return dc(a,b,cc,d)};
      const big=q=>{let m=0,nf=0;for(let k=0;k<12;k++){const r=run(q,()=>{cut={h:heroes[0],kind:'ult',t:.55+k*.06,d:1.7,ult:true,ms:false,sig:false,leg:false,name:'Prüfkunst'}});
        if(r.ar.some(x=>x>r.W*.3))m++;nf+=r.fr.length}return[m,nf]};
      o.c0=big(0);o.c2=big(2);o.gq=[...new Set(gq)];window.drawCut=dc;cut=null;S.opt.q=0;return o});
    ok(spy.t2&&spy.t2[0]===0&&spy.t2[1]===0&&spy.t0&&(spy.t0[0]!==0||spy.t0[1]!==0),T+'Sparsam: kein Bildschirm-Wackeln (Hoch wackelt) '+JSON.stringify([spy.t2,spy.t0].map(t=>t&&t.map(v=>+v.toFixed(2)))));
    ok(spy.f2===0&&spy.f0>=1,T+'Sparsam: kein Vollbild-Blitz (Hoch: '+spy.f0+')');
    ok(spy.f1.length===1&&Math.abs(spy.f1[0]-.3)<.02,T+'Mittel: Vollbild-Blitz halb so stark ('+spy.f1+')');
    ok(spy.c0[0]>0&&spy.c2[0]===0&&spy.c2[1]<spy.c0[1],T+'Ultra-Einblendung: Sparsam ohne Druckwelle und mit weniger Flächen ('+spy.c2+' / Hoch '+spy.c0+')');
    ok(spy.gq.includes(2)&&spy.gq.includes(0),T+'Einblendung bekommt die aktuelle Grafikstufe ('+spy.gq+')');

    /* ---- 7) Sparsam über perfCheck im Kampf ---- */
    const pc=await pg.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),S=__ae.save;
      const an=sel=>document.getAnimations().filter(a=>!(a instanceof CSSTransition)&&a.playState!=='finished'&&!['bn','ubfade'].includes(a.animationName)&&a.effect&&a.effect.target&&a.effect.target.closest&&a.effect.target.closest(sel)).map(a=>a.animationName);
      heroes[0].gauge=100;syncCards();await w(80);const hi=an('#vBattle');
      S.opt.q=1;S.opt.qMan=0;syncQ();const rs=RS;RS=.5;perf.t=0;perf.n=0;perf.slow=0;for(let i=0;i<180;i++)perfCheck(.05);RS=rs;await w(120);
      const o={hi,q:S.opt.q,qlo:app.classList.contains('qlo'),view,lo:an('#vBattle'),card:getComputedStyle(document.getElementById('c-0')).boxShadow};
      S.opt.q=0;syncQ();await w(120);o.back=an('#vBattle');o.qhi=app.classList.contains('qlo');heroes[0].gauge=0;syncCards();S.opt.qMan=1;return o});
    ok(pc.hi.length>=1,T+'Hoch: Animationen im Kampf laufen ('+pc.hi+')');
    ok(pc.q===2&&pc.qlo&&pc.view==='vBattle',T+'perfCheck schaltet im Kampf auf Sparsam, ohne Ansichtswechsel');
    ok(pc.lo.length===0,T+'Sparsam: keine Dauer-Animation mehr im Kampf '+JSON.stringify(pc.lo));
    ok(!pc.qhi&&pc.back.length>=1,T+'zurück auf Hoch: Klasse weg, Animationen laufen wieder ('+pc.back+')');

    /* ---- 6) Team-Raster und Aufstellung ---- */
    await pg.evaluate(()=>{for(let i=0;i<4;i++)try{closeModal()}catch(e){}phase='end';show('vTeam');renderTeam()});await pg.waitForTimeout(700);
    const tm=await pg.evaluate(async rect=>{const R=eval(rect),tiles=[...document.querySelectorAll('#grid .tile[data-h]')];await new Promise(r=>setTimeout(r,100));
      const o={n:tiles.length,ro:0,el:0,ov:[],gz:0,gzOk:0,roles:new Set()};
      for(const t of tiles){const h=HEROES[+t.dataset.h],r=t.querySelector('.ubro');if(r&&r.dataset.ro===RST.groupOf(h).k){o.ro++;o.roles.add(r.dataset.ro)}if(t.querySelector('.ubel'))o.el++;
        const rr=R(r);for(const s of ['.lv','.tm','.st']){const e=t.querySelector(s);if(e){const q=R(e);if(rr&&rr.l<q.r-1&&q.l<rr.r-1&&rr.t<q.b-1&&q.t<rr.b-1)o.ov.push(t.dataset.h+s)}}
        if(t.querySelector('.gz')){o.gz++;if(t.firstElementChild.classList.contains('gz'))o.gzOk++}}
      o.roles=o.roles.size;o.glyph=tiles.length&&getComputedStyle(tiles[0].querySelector('.ubro'),'::after').content;
      const fs=[...document.querySelectorAll('#fplates .fplate .fs')];o.fs=fs.map(e=>e.scrollWidth<=e.clientWidth+1&&[...e.children].every(s=>s.getBoundingClientRect().height<parseFloat(getComputedStyle(e).fontSize)*2));
      o.plates=[...document.querySelectorAll('#fplates .fplate')].map(e=>Math.round(e.getBoundingClientRect().height));return o},rect);
    ok(tm.n>=30&&tm.ro===tm.n&&tm.el===tm.n,T+'Team-Raster: jede Kachel trägt die Rollen-Raute ihrer Gruppe (RST.groupOf) und die Element-Kugel ('+tm.ro+'/'+tm.n+')');
    ok(tm.roles===10&&tm.glyph&&tm.glyph!=='none'&&tm.glyph!=='""',T+'alle 10 Rollen vorhanden, Zeichen aus CSS ('+tm.glyph+')');
    ok(tm.ov.length===0,T+'Rollen-Raute überdeckt nie Level, Team-Abzeichen oder Sterne '+JSON.stringify(tm.ov.slice(0,4)));
    ok(tm.gz>0&&tm.gzOk===tm.gz,T+'Prestige-Rahmen bleibt erstes Kind der Kachel ('+tm.gzOk+'/'+tm.gz+')');
    ok(tm.fs.length>=5&&tm.fs.every(Boolean),T+'Aufstellung: Platzwerte laufen nicht über, jedes Wertepaar einzeilig ('+tm.plates+')');
    if(VW===360){const fp=await pg.evaluate(async()=>{const L=document.querySelector('link[href="uib.css"]'),w=ms=>new Promise(r=>setTimeout(r,ms)),hh=()=>document.getElementById('fplates').getBoundingClientRect().height;
        const a=hh();L.disabled=true;renderTeam();await w(80);const c=hh();L.disabled=false;renderTeam();await w(80);return[a,c,hh()]});
      ok(Math.abs(fp[0]-fp[1])<.5&&Math.abs(fp[2]-fp[0])<.5,T+'Aufstellung gleich hoch mit und ohne uib.css ('+fp.map(Math.round)+')')}

    /* ---- 9a) Gerätetest aus dem Team ---- */
    const bench=async(where)=>pg.evaluate(async where=>{const S=__ae.save,w=ms=>new Promise(r=>setTimeout(r,ms)),raf=window.requestAnimationFrame;S.opt.q=0;S.opt.qMan=0;syncQ();await w(150);
      const an=sel=>document.getAnimations().filter(a=>!(a instanceof CSSTransition)&&a.playState!=='finished'&&!['bn','ubfade'].includes(a.animationName)&&a.effect&&a.effect.target&&a.effect.target.closest&&a.effect.target.closest(sel)).map(a=>a.animationName+':'+(a.effect.target.className||a.effect.target.id||a.effect.target.tagName));
      const v0=view,hi=an(where);let now=last;window.requestAnimationFrame=f=>setTimeout(()=>f(now+=60),0);let r=null;try{r=await runBench(true)}finally{window.requestAnimationFrame=raf}await w(40);last=performance.now();ambAcc=0;   /* Schein-Uhr (60 ms je Bild) wieder an die echte Uhr anschließen */
      const o={hi,q:r&&r.q,opt:S.opt.q,qlo:app.classList.contains('qlo'),view0:v0,view1:view,gq0:GQ};await w(250);o.gq1=GQ;o.lo=an(where);closeModal();S.opt.q=0;S.opt.qMan=1;syncQ();await w(150);o.back=an(where);return o},where);
    const b1=await bench('#vTeam');
    ok(b1.q===2&&b1.opt===2&&b1.qlo&&b1.view1===b1.view0,T+'Gerätetest im Team: Sparsam sofort, ohne Ansichtswechsel '+JSON.stringify([b1.q,b1.opt,b1.qlo,b1.view0,b1.view1]));
    ok(b1.gq1===2,T+'Team: nach dem Gerätetest zeichnet die Aufstellung mit Sparsam (GQ '+b1.gq0+'→'+b1.gq1+')');
    ok(b1.lo.length===0,T+'Team in Sparsam: keine Dauer-Animation '+JSON.stringify(b1.lo.slice(0,5)));
    /* ---- 5b+9b) Heldenseite ---- */
    await pg.evaluate(()=>{openDetail(HEROES[0])});await pg.waitForTimeout(500);
    if(VW===360){const dg=await pg.evaluate(async()=>{const L=document.querySelector('link[href="uib.css"]'),w=ms=>new Promise(r=>setTimeout(r,ms));
        const m=()=>{const sd=document.getElementById('dSide'),kids=[...sd.children];return{st:document.getElementById('dStats').getBoundingClientRect().height,bands:document.getElementById('dBands').getBoundingClientRect().height,
          cls:sd.className,kids:kids.map(k=>Math.round(k.getBoundingClientRect().height*10)/10),shape:kids.map(k=>[...k.children].filter(x=>x.tagName!=='EM').map(x=>x.tagName==='IMG'?'i':x.tagName.toLowerCase()).join()),
          act:document.getElementById('dAct').getBoundingClientRect().height}};
        const a=m();L.disabled=true;renderDetail();await w(150);const c=m();L.disabled=false;renderDetail();await w(150);return[a,c,m()]});
      const [a,c,a2]=dg;
      ok(/\bd1\b/.test(a.cls)&&a.kids.length===9&&a.kids.every(h=>h>=21)&&a.shape.every(s=>s==='i,span'),'360×640: Heldenseite bleibt d1 mit 9 Karten ≥21 px und Form i,span ('+a.kids.join()+')');
      ok(Math.abs(a.st-c.st)<.5&&Math.abs(a.bands-c.bands)<.5&&a.cls===c.cls&&a.kids.every((h,i)=>Math.abs(h-c.kids[i])<.5)&&Math.abs(a.act-c.act)<.5&&Math.abs(a2.st-a.st)<.5,'360×640: Heldenseite gleich groß mit und ohne uib.css (Werte '+a.st.toFixed(1)+'/'+c.st.toFixed(1)+', Bänder '+a.bands.toFixed(1)+'/'+c.bands.toFixed(1)+')');
      ok(await pg.evaluate(()=>{const r=document.querySelector('#dStats .ubro');return!!r&&r.dataset.ro===RST.groupOf(HEROES[0]).k&&r.getBoundingClientRect().width<=14}),'360×640: Rollen-Raute klein vor dem Typ auf der Heldenseite')}
    const b2=await bench('#detail');
    ok(b2.q===2&&b2.qlo&&b2.view1===b2.view0,T+'Gerätetest auf der Heldenseite: Sparsam sofort, ohne Ansichtswechsel');
    ok(b2.gq1===2,T+'Heldenseite: nach dem Gerätetest zeichnet sie mit Sparsam (GQ '+b2.gq0+'→'+b2.gq1+')');
    ok(b2.lo.length===0,T+'Heldenseite in Sparsam: keine Dauer-Animation '+JSON.stringify(b2.lo.slice(0,5)));
    /* ---- 10) zurück auf Hoch ---- */
    ok(b1.back.length>=1||b2.back.length>=1,T+'zurück auf Hoch: Animationen laufen wieder ('+b1.back.length+'/'+b2.back.length+')');
    ok(await pg.evaluate(()=>!app.classList.contains('qlo')&&(__ae.save.opt.q|0)===0),T+'Hoch: Sparsam-Klasse entfernt');
    await pg.context().close()}
  ok(errs.length===0,'keine Seitenfehler '+JSON.stringify(errs.slice(0,3)));
  }catch(e){ok(false,'Browser-Teil: '+e.message)}
  await b.close();console.log(`UI-Paket B: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})();
