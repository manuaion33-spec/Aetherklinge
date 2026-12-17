/* UI-Paket B Teil 3 & 4 (§102): Dorf, Dungeons und Modus-/Stufen-Übersichten (Abenteuer-Kacheln, Wirbel-Tore, Wächterprüfungen, Weltbosse, Wochenfest).
   Aufruf: node tests/uipaket-b34.js <www> [Port] [Bilder-Ordner]
   Ohne Port: Bausteine UIA.bdg/att/stOf (rein), Einbindung in den Ansichten, CSS-Regeln (Präfixe, Keyframes, Sparsam), Dorf-Zeichner (Sparsam ruhig, keine Zuteilung,
   Plakettenbreite nur nach Textänderung), Leitplanken (style.css, uia.css, homehd.css, guard.js, www/img, Version, sim-unabhaengig unverändert, kein neues Map/Set,
   kein neues Spielstand-Feld).
   Mit Port (Playwright, 360×640 und 320×568): je Ansicht Badges und Versuchs-Leisten, nichts überlappt, nichts abgeschnitten, Feld über der Navigation,
   gleiche Höhe vor und nach „erschöpft“ (kein Sprung), Abenteuer-Kacheln mit Badge ohne Überdeckung von Symbol und Titel, Wochenfest-Kopf,
   Sparsam sofort (ohne Neuaufbau: kein Pulsieren, kein Schein; Dorf-Bild zu zwei Zeitpunkten gleich), Hoch bewegt sich, keine Seitenfehler.
   Mit Bilder-Ordner werden Bildschirmfotos jeder Ansicht in Hoch und Sparsam abgelegt. */
const fs=require('fs'),path=require('path'),cp=require('child_process'),vm=require('vm');
const W=process.argv[2]||'www',PORT=process.argv[3],SHOT=process.argv[4];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(W,f),'utf8'),strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:'"`\\])\/\/.*$/gm,'$1');
const git=a=>{try{return cp.execSync('git '+a,{cwd:W,stdio:['ignore','pipe','ignore']}).toString()}catch(e){return null}};
const BASE='24b8f78';

/* ---------- 1) Bausteine (rein) ---------- */
{const ctx={};vm.createContext(ctx);vm.runInContext(rd('uia.js')+';this.UIA=UIA',ctx);const U=ctx.UIA;
  ok(typeof U.bdg==='function'&&typeof U.att==='function'&&typeof U.stOf==='function'&&Object.isFrozen(U.BDG)&&U.ATT_MAX===5,'UIA: bdg, att, stOf, BDG eingefroren, höchstens 5 Rauten');
  ok(['go','done','lock','new','win','rw','bon'].every(k=>U.bdg(k,'x')===`<em class="ubdg ${k}">x</em>`)&&U.bdg('quatsch','x')==='<em class="ubdg rw">x</em>','bdg: sieben Arten, Unbekanntes wird zu „rw“');
  const on=h=>(h.match(/<i class="on"><\/i>/g)||[]).length,all=h=>(h.match(/<i[ >]/g)||[]).length;
  ok(all(U.att(3,5))===5&&on(U.att(3,5))===3&&on(U.att(0,5))===0&&on(U.att(5,5))===5,'att: 3 von 5, 0 von 5, 5 von 5');
  ok(all(U.att(11,11))===5&&on(U.att(11,11))===5&&on(U.att(0,11))===0&&on(U.att(6,11))===3&&all(U.att(2,3))===3,'att: über 5 Versuche anteilig auf 5 Rauten, 3 Versuche = 3 Rauten');
  ok(on(U.att(9,3))===3&&on(U.att(-2,3))===0&&all(U.att(1,0))===1&&/aria-label="Noch 2 von 3 Versuchen"/.test(U.att(2,3)),'att: Werte werden begrenzt, Vorlesetext nennt Rest und Höchstwert');
  ok(U.stOf(1)==='go'&&U.stOf(0)==='done'&&U.stOf(-1)==='done','stOf: Rest > 0 = go, sonst done');
  const u=strip(rd('uia.js'));ok(!/Date|Math\.random|document\.|save\./.test(u.slice(u.indexOf('const BDG'),u.indexOf('return Object.freeze'))),'Bausteine ohne Uhr, Zufall, DOM, Spielstand')}

/* ---------- 2) Einbindung in den Ansichten ---------- */
const dg=strip(rd('dungeonview.js')),tr=strip(rd('trialview.js')),wb=strip(rd('worldbossview.js')),vx=strip(rd('vortexview.js')),mv=strip(rd('menuview.js')),M=strip(rd('meta.js')),vf=strip(rd('villagefx.js'));
ok(/class="dgsum \$\{UIA\.stOf\(V\.left\)\}"/.test(dg)&&(dg.match(/class="dgcard \$\{UIA\.stOf\(V\.(ess|glim|gold)\.left\)\}"/g)||[]).length===3&&/const stb=v=>v\.full\?UIA\.bdg\('done','Erschöpft'\):UIA\.bdg\('go','Bereit'\)/.test(dg)&&/const meta=\(v,rw\)=>`<div class="dgm">\$\{stb\(v\)\}\$\{UIA\.bdg\('rw',rw\)\}\$\{UIA\.att\(v\.left,v\.max\)\}<\/div>`/.test(dg)&&(dg.match(/\$\{lvc\('(ess|glim|gold)',i,V\.\1\)\}<\/div>\$\{meta\(/g)||[]).length===3,'Dungeons: Zustand je Karte, Bereit/Erschöpft, Belohnung, Versuchs-Leiste; Gegnerstufe bleibt in der Kopfzeile');
ok(/Heute noch \$\{V\.left\}\/\$\{V\.total\} Versuche<\/b>\$\{UIA\.att\(V\.left,V\.total\)\}/.test(dg),'Dungeons: Kopfzeile mit Gesamt-Leiste, Text unverändert');
ok(/UIA\.bdg\('win','✔ Bestanden'\)/.test(tr)&&/UIA\.bdg\('new','Neu'\)/.test(tr)&&/class="trsum \$\{UIA\.stOf\(V\.left\)\}"/.test(tr)&&/🔒 ab Stufe \$\{x\.u\}/.test(tr),'Prüfungen: Bestanden/Neu, Kopf mit Leiste, Sperrtext bleibt');
ok(/UIA\.bdg\('lock','Gesperrt'\)/.test(wb)&&/UIA\.bdg\('go','Offen'\)/.test(wb)&&/UIA\.bdg\('done','Heute erledigt'\)/.test(wb)&&/class="wbsum \$\{UIA\.stOf\(V\.left\)\}"/.test(wb),'Weltbosse: Gesperrt/Voraussetzung/Offen/Heute erledigt je Grad');
ok(/<div class="vxm">\$\{g\.full\?UIA\.bdg\('done','Erschöpft'\):UIA\.bdg\('go','Bereit'\)\}/.test(vx)&&/UIA\.bdg\('bon'/.test(vx)&&/UIA\.att\(g\.left,CFG\.perGate\)/.test(vx),'Wirbel-Tore: Zustand, Festbonus, Leiste je Tor');
ok(/UIA\.bdg\('new','Erstsieg offen'\)/.test(mv)&&/UIA\.bdg\('bon','Wochenbonus offen'\)/.test(mv)&&/<div class="fst">/.test(mv),'Wochenfest: Badge je Grad (Erstsieg, Wiederholung, Gesperrt) und offener Wochenbonus');
ok(/function subTile\(k,ic,t,sm,bad,st\)/.test(M)&&/function advLeft\(\)/.test(M)&&['dun','vx','wb','trial','hunt'].every(k=>new RegExp('S\\(L\\.'+k+'\\)').test(M)),'Abenteuer-Kacheln: Badge für Dungeons, Wirbel-Tore, Weltboss, Prüfungen, Jagd aus advLeft');
ok(/advLeft[\s\S]{0,700}MODES\.WB\.tries-dayCount\('wb'\)/.test(M)&&/MODES\.TRIAL\.tries-dayCount\('trial'\)/.test(M)&&/MODES\.GIANT\.tries-dayCount\('giant'\)/.test(M),'advLeft nutzt die Tageszähler und Grenzen aus modes.js');
ok(/const VIL_MAX=10;/.test(M)&&/maxed=lv>=VIL_MAX/.test(M)&&/function vilUp\(\)\{let lv=0;for\(const B of BUILD\)lv\+=Math\.min\(VIL_MAX/.test(M)&&/<div class="vilst">/.test(M)&&!/class="vilst">(?:(?!<\/div>)[^`])*<span/.test(M),'Dorf: Ausbau-Fortschritt (VIL_MAX eine Stelle), Status ohne <span> (Ressourcen-Reihenfolge bleibt)');
ok(!/save(\.[\w$]+)+\s*=[^=]/.test(M.slice(M.indexOf('function vilUp'),M.indexOf('function vilReady')))&&!/save(\.[\w$]+)+\s*=[^=]/.test(M.slice(M.indexOf('function advLeft'),M.indexOf('function openSub'))),'vilUp und advLeft schreiben nichts in den Spielstand');

/* ---------- 3) Dorf-Zeichner ---------- */
{const body=vf.slice(vf.indexOf('function draw(cv,c)'),vf.indexOf('const VILP'));
  ok(/lo=\(\(save\.opt&&save\.opt\.q\)\|0\)>=2,tm=lo\?0:t;/.test(body),'Dorf: liest die Grafikstufe in jedem Bild (Sparsam greift sofort)');
  ok(/globalAlpha=lo\?\.6:/.test(body)&&/i\*190\+tm\*5/.test(body)&&/tm\*10\*\(1\+i\*\.4\)/.test(body)&&/VIL\.frame\(sl\.a,tm\)/.test(body),'Sparsam: Sterne, Wolken, Nebel und Gebäude-Animation stehen');
  ok(/by=o\.y\+6\*s-\(lo\?0:/.test(body)&&/globalCompositeOperation=lo\?'source-over':'lighter'/.test(body)&&/globalAlpha=lo\?\.5:/.test(body)&&/if\(!lo\)for\(let i=0;i<22;i\+\+\)/.test(body),'Sparsam: kein Hüpfen, kein Laternen-Leuchten mit „lighter“, kein Flackern, keine Glühwürmchen');
  ok(/globalAlpha=lo\?\.85:/.test(body)&&/for\(let i=0;i<NS;i\+\+\)if\(RDY\[i\]\)\{const o=L\.r\[i\],sl=VIL\.SLOTS\[i\];/.test(body)&&body.indexOf('if(RDY[i]){const o=L.r[i],sl')<body.indexOf('VIL.ORDER[n]'),'Bodenring vor den Gebäuden, in Sparsam ohne Puls');
  ok(/if\(RLW\[i\]<0\)RLW\[i\]=c\.measureText\(RLAB\[i\]\)\.width/.test(body)&&/RLAB\[i\]=q>=1\?[^;]*;RLW\[i\]=-1/.test(vf)&&/if\(c\.roundRect\)/.test(body),'Plakette: Breite nur nach Textänderung gemessen, Ersatz ohne roundRect');
  ok(!/\bnew\s|\.push\(|\.map\(|\.filter\(|\.slice\(|=>|Math\.random|document\.|`/.test(body.replace(/if\(mfS!==s\)\{mfS=s;mfont=`[^`]*`\}/,'')),'Dorf-Bild: keine neuen Objekte, Pfeile, Listen, Vorlagen-Texte, kein DOM, kein Zufall');
  ok((body.match(/createRadialGradient|createLinearGradient/g)||[]).length===1,'Dorf-Bild: weiter genau ein (zwischengespeicherter) Verlauf')}

/* ---------- 4) uib.css ---------- */
const C=strip(rd('uib.css')),sec=C.slice(C.indexOf('.ubdg')-6);
const rules=[],kfs=[];
(function walk(s){let i=0;while(i<s.length){const o=s.indexOf('{',i);if(o<0)break;const head=s.slice(i,o).trim();let d=1,j=o+1;for(;j<s.length&&d;j++){if(s[j]==='{')d++;else if(s[j]==='}')d--}
  const inner=s.slice(o+1,j-1);if(/^@media/.test(head))walk(inner);else if(/^@keyframes/.test(head))kfs.push([head,inner]);else rules.push([head,inner]);i=j}})(sec);
const sels=[].concat(...rules.map(([h])=>h.split(',').map(x=>x.trim())));
const PRE=['#app .ubdg','#app .ubatt','#vVil','#vDungeon','#vVortex','#vTrial','#vWBoss','.sheet:has(.subg.adv)','.sheet:has(.fest)','#app.qlo #vVil','#app.qlo #vDungeon','#app.qlo #vVortex','#app.qlo #vTrial','#app.qlo .sheet:has(.subg.adv)'];
const badSel=sels.filter(s=>!PRE.some(p=>s===p||s.startsWith(p)&&/^[\s.#:\[(]/.test(s.slice(p.length))));
ok(rules.length>40&&!badSel.length,'Abschnitt Teil 3/4: jeder Selektor mit erlaubtem Präfix ('+rules.length+' Regeln) '+JSON.stringify(badSel.slice(0,4)));
ok(!kfs.length&&!/url\(|#vHome|#vBattle|#party/.test(sec),'Abschnitt Teil 3/4: keine neuen Keyframes, keine Bilder, nichts für Start, Kampf oder Karten');
const has=(re,b)=>rules.some(([h,d])=>h.split(',').some(x=>re.test(x.trim()))&&(!b||b.test(d)));
ok(['go','done','lock','new','win','rw','bon'].every(k=>has(new RegExp('^#app \\.ubdg\\.'+k+'$'),/border-color:#/)),'Badge-Farben für alle sieben Arten');
ok(has(/^#app\.qlo #vVil \.vilbar \.vcol$/,/animation:none/)&&has(/^#app\.qlo #vDungeon \.dgcard\.go$/,/box-shadow:none/)&&has(/^#app\.qlo #vTrial \.tri\.new$/)&&has(/^#app\.qlo \.sheet:has\(\.subg\.adv\) \.stile\.st-go$/),'Sparsam: Knopf ohne Puls, Karten und Kacheln ohne Schein');
ok(/@media \(prefers-reduced-motion:reduce\)\{#vVil \.vilbar \.vcol\{animation:none\}\}/.test(sec),'reduzierte Bewegung: Dorf-Knopf ohne Puls');
ok(has(/^#vDungeon \.dgcard$/,/grid-template-areas:"h h" "d d" "c c" "m b"/)&&has(/^#vDungeon \.dgm$/,/flex-direction:column/),'Dungeons und Tore: Status-Spalte neben dem Knopf (keine zusätzliche Zeile)');
ok(has(/^#vVil \.vilst$/,/height:20px/)&&has(/^\.sheet:has\(\.subg\.adv\) \.stile \.ubdg$/,/top:-8px;[^}]*height:13px/)&&has(/^\.sheet:has\(\.fest\) \.frow \.fh$/,/flex-wrap:wrap/),'feste Höhe der Dorf-Statuszeile, Kachel-Badge über der Kante, Wochenfest-Kopf bricht um');
ok(/animation:ubslot 1\.6s/.test(sec)&&/@keyframes ubslot\{50%\{filter:brightness\(1\.15\)\}\}/.test(C),'Dorf-Knopf nutzt das vorhandene ubslot (nur filter)');

/* ---------- 5) Leitplanken ---------- */
{const d=git('diff --name-only '+BASE+' -- . ../tests/sim-unabhaengig.js ../android');
  if(d!==null){const ch=d.trim().split('\n').filter(Boolean);
    ok(!ch.some(f=>/www\/(style|uia|homehd)\.css$|www\/guard\.js$|www\/img\//.test(f)&&f!=='www/img/ilara.webp'),'style.css, uia.css, homehd.css, guard.js und www/img unverändert seit '+BASE+' (einzige erlaubte Ausnahme seit §103: www/img/ilara.webp) '+JSON.stringify(ch.filter(f=>/css|guard|img/.test(f))));
    ok(!ch.some(f=>/sim-unabhaengig|android\//.test(f)),'sim-unabhaengig und Android-Projekt unverändert');
    const add=(git('diff -U0 '+BASE+' -- .')||'').split('\n').filter(l=>/^\+[^+]/.test(l)).join('\n');
    ok(!/new (Map|Set|WeakMap)\b/.test(add),'kein neuer Zwischenspeicher (Map/Set) in den Änderungen');
    ok(!/save\.(?!opt\b|vil\b|ess\b|gems\b|gold\b|dust\b|cleared\b|trial\b|fest\b|dunEl\b|twr\b)[a-zA-Z_$]+\s*=[^=]/.test(add)&&!/save\.\w+\s*=[^=]/.test(add),'keine neuen Spielstand-Felder (keine Zuweisung an save.* in den Änderungen)');
    ok(!/function (stepBattle|strike|hitFoe|enemyTurn|doArt|doUlt)\b/.test(add),'keine Änderung an Kampffunktionen')}}
try{ok(/versionCode 95\b/.test(fs.readFileSync(path.join(W,'..','android','app','build.gradle'),'utf8')),'Android-Version unverändert (versionCode 95)')}catch(e){ok(false,'build.gradle lesbar')}
{const b=git('rev-parse main');if(b)ok(b.trim()===(git('rev-parse origin/main')||b).trim(),'main unverändert (lokal = origin/main)')}

if(!PORT){console.log(`UI-Paket B Teil 3/4 (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}

/* ===================== Browser ===================== */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();const errs=[];
  if(SHOT)fs.mkdirSync(SHOT,{recursive:true});
  try{for(const [VW,VH] of [[360,640],[320,568]]){const T=VW+'×'+VH+': ';
    const pg=await(await b.newContext({viewport:{width:VW,height:VH},deviceScaleFactor:1})).newPage();
    pg.on('pageerror',e=>errs.push(T+e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(T+'console: '+m.text())});
    await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(1800);await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);
    await pg.evaluate(()=>{const S=__ae.save;S.opt.q=0;S.opt.qMan=1;S.tut=Object.assign(S.tut||{},{tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1});
      S.cleared=120;for(const h of HEROES)if(!S.owned[h.id])gainHero(h,3);S.team=[0,4,8,12,25];S.trial={0:1};const t=Date.now();for(const B of BUILD)S.vil.t[B.k]=t-3*3600e3;S.vil.vault=3;syncQ()});
    const shot=async nm=>{if(SHOT)await pg.screenshot({path:path.join(SHOT,`${VW}_${nm}.png`)})};
    /* Prüfhelfer im Seitenkontext: Überlappung von Geschwistern, Abschneiden, Lage über der Navigation */
    await pg.addScriptTag({content:`window.__R=e=>{const r=e.getBoundingClientRect();return{l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width,h:r.height}};
      window.__ov=(a,c)=>a.l<c.r-1&&c.l<a.r-1&&a.t<c.b-1&&c.t<a.b-1;
      window.__clip=root=>[...root.querySelectorAll('b,small,em,span,button')].filter(e=>e.offsetParent&&getComputedStyle(e).overflow!=='visible'&&e.scrollWidth>e.clientWidth+1).map(e=>e.className||e.tagName);
      window.__sib=sel=>{const bad=[];for(const p of document.querySelectorAll(sel)){const k=[...p.children].filter(e=>e.offsetParent).map(__R);for(let i=0;i<k.length;i++)for(let j=i+1;j<k.length;j++)if(__ov(k[i],k[j]))bad.push(sel+' '+i+'/'+j)}return bad};
      window.__out=(sel,box)=>{const B=__R(document.querySelector(box));return[...document.querySelectorAll(sel)].filter(e=>e.offsetParent).map(__R).filter(r=>r.l<B.l-1||r.r>B.r+1).length};`});

    /* ---- Dorf ---- */
    await pg.evaluate(()=>{closeModal();goView('vVil')});await pg.waitForTimeout(600);await shot('dorf_hoch');
    const v=await pg.evaluate(()=>{const bar=document.getElementById('vilBar'),st=bar.querySelector('.vilst'),nav=__R(document.querySelector('.nav')),B=__R(bar),hint=document.querySelector('#vVil .vilhint');
      return{bdg:st.querySelector('.ubdg').textContent,cls:st.querySelector('.ubdg').className,up:st.querySelector('.vilup').textContent,sth:__R(st).h,sib:__sib('#vVil .vilst').concat(__sib('#vVil .vilup')),clip:__clip(bar),bot:B.b,nav:nav.t,sw:bar.scrollWidth<=bar.clientWidth+1,
        hint:hint.scrollWidth<=hint.clientWidth+1&&__R(hint).l>=0&&__R(hint).r<=innerWidth,vcol:getComputedStyle(bar.querySelector('.vcol')).animationName,bs:getComputedStyle(bar.querySelector('.vcol')).boxShadow}});
    ok(v.bdg==='3 bereit'&&/go/.test(v.cls)&&/Ausbau\s*7\/50/.test(v.up),T+'Dorf: „3 bereit“ als Badge, Ausbau 7/50 ('+v.bdg+' · '+v.up+')');
    ok(Math.abs(v.sth-20)<.6&&!v.sib.length&&!v.clip.length,T+'Dorf: Statuszeile 20 px, nichts überlappt, nichts abgeschnitten '+JSON.stringify(v.sib.concat(v.clip)));
    ok(v.bot<=v.nav+1&&v.sw&&v.hint,T+'Dorf: Leiste über der Navigation, kein Überlauf, Hinweis ganz sichtbar');
    ok(v.vcol==='ubslot'&&/255, 204, 77/.test(v.bs),T+'Dorf Hoch: „Alles einsammeln“ pulsiert und leuchtet');
    const h0=await pg.evaluate(()=>__R(document.getElementById('vilBar')).h);
    await pg.evaluate(()=>{collectAll();closeModal()});await pg.waitForTimeout(300);
    const v2=await pg.evaluate(()=>{const bar=document.getElementById('vilBar');return{h:__R(bar).h,bdg:bar.querySelector('.vilst .ubdg').textContent,dis:bar.querySelector('.vcol').disabled,cv:document.getElementById('vcv').clientHeight}});
    ok(v2.bdg==='Produktion läuft'&&v2.dis&&Math.abs(v2.h-h0)<.6,T+'Dorf: nach dem Einsammeln „Produktion läuft“, Leiste gleich hoch ('+h0.toFixed(1)+' → '+v2.h.toFixed(1)+')');
    await pg.evaluate(()=>{const t=Date.now();for(const B of BUILD)__ae.save.vil.t[B.k]=t-3*3600e3;renderVil()});
    /* Hoch bewegt sich, Sparsam steht (Pixelvergleich zweier Zeitpunkte, gezeichnet ohne Bildschleife) */
    const px=await pg.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));for(let k=0;k<40&&!VILFX.ready();k++)await w(50);
      const cv=document.getElementById('vcv'),c=cv.getContext('2d'),snap=t=>{time=t;VILFX.draw(cv,c);return c.getImageData(0,0,cv.width,cv.height).data},diff=(a,b)=>{let d=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>12)d++;return d/(a.length/4)};
      const t0=time,S=__ae.save;S.opt.q=0;syncQ();const hi=diff(snap(10),snap(10.37));S.opt.q=2;syncQ();const lo=diff(snap(10),snap(10.37));const lo2=diff(snap(3),snap(77.7));time=t0;return{hi,lo,lo2,rdy:VILFX.ready()}});
    ok(px.rdy&&px.hi>.002&&px.lo===0&&px.lo2===0,T+'Dorf: Hoch bewegt sich ('+(px.hi*100).toFixed(2)+' % Pixel), Sparsam steht still (0 %, auch nach 75 s)');
    const q=await pg.evaluate(()=>{const e=document.querySelector('#vVil .vcol'),s=getComputedStyle(e);return{a:s.animationName,bs:s.boxShadow,bdg:!!document.querySelector('#vVil .vilst .ubdg'),bar:!!document.querySelector('#vVil .ubbar s')}});
    ok(q.a==='none'&&!/255, 204, 77/.test(q.bs)&&q.bdg&&q.bar,T+'Dorf Sparsam sofort (ohne Neuaufbau): kein Puls, kein Schein; Badge und Leiste bleiben');
    await pg.waitForTimeout(250);await shot('dorf_sparsam');
    await pg.evaluate(()=>{__ae.save.opt.q=0;syncQ()});

    /* ---- Dungeons ---- */
    await pg.evaluate(()=>{closeModal();goView('vDungeon')});await pg.waitForTimeout(500);await shot('dungeons_hoch');
    const dgc=()=>pg.evaluate(()=>{const nav=__R(document.querySelector('.nav')),bot=__R(document.getElementById('dgBot'));const cards=[...document.querySelectorAll('#vDungeon .dgcard')];
      return{n:cards.length,b:cards.map(c=>c.querySelector('.dgm .ubdg:not(.rw)').textContent),lv:cards.every(c=>/^Lv [\d.]+ · \d\/\d$/.test(c.querySelector('.dgh em').textContent)&&c.querySelectorAll('.dgh em').length===1),cls:cards.map(c=>c.className),att:cards.map(c=>c.querySelectorAll('.dgm .ubatt i').length),rw:cards.map(c=>c.querySelector('.dgm .ubdg.rw').textContent.trim()),
        h:cards.map(c=>__R(c).h),sib:__sib('#vDungeon .dgh').concat(__sib('#vDungeon .dgm'),__sib('#vDungeon .dgsum')),clip:__clip(document.getElementById('dgBot')),out:__out('#vDungeon .dgcard *','#dgBot'),
        bot:bot.b,nav:nav.t,sum:document.querySelectorAll('#vDungeon .dgsum .ubatt i.on').length,glow:getComputedStyle(cards[0]).boxShadow,scroll:document.getElementById('vDungeon').scrollHeight<=document.getElementById('vDungeon').clientHeight+1}});
    const d1=await dgc();
    ok(d1.n===3&&d1.b.join()==='Bereit,Bereit,Bereit'&&d1.cls.every(c=>/ go$/.test(c))&&d1.att.join()==='5,3,3'&&d1.sum===5,T+'Dungeons: drei Karten „Bereit“, Leisten 5/3/3, Kopf 5 Rauten');
    ok(d1.lv,T+'Dungeons: Gegnerstufe und Versuche weiter allein in der Kopfzeile');
    ok(d1.rw[0]==='Essenzen'&&/EP/.test(d1.rw[1])&&/Gold/.test(d1.rw[2]),T+'Dungeons: Belohnungs-Hinweis je Karte ('+d1.rw.join(' · ')+')');
    ok(!d1.sib.length&&!d1.clip.length&&!d1.out,T+'Dungeons: nichts überlappt, nichts abgeschnitten, nichts ragt aus dem Feld '+JSON.stringify(d1.sib.concat(d1.clip)));
    ok(d1.bot<=d1.nav+1||!d1.scroll,T+'Dungeons: Feld endet über der Navigation oder die Ansicht scrollt');
    ok(/255, 204, 77/.test(d1.glow),T+'Dungeons Hoch: verfügbare Karte leuchtet');
    {const fr=await pg.evaluate(()=>{const d=new Date();const free=WDAY.indexOf('alle');const save0=Date.prototype.getDay;Date.prototype.getDay=function(){return free};DGV.render();Date.prototype.getDay=save0;
      const nav=__R(document.querySelector('.nav'));let mb=0;for(const e of document.querySelectorAll('#vDungeon .dgcard,#vDungeon .dgbtn .btn'))mb=Math.max(mb,__R(e).b);
      const mh=Math.min(...[...document.querySelectorAll('#vDungeon .dgbtn .btn')].map(e=>__R(e).h)),chips=document.querySelectorAll('#vDungeon [data-dgel]').length,
        col=[...document.querySelectorAll('#vDungeon .dgcard')].every(c=>__R(c.querySelector('.dgm')).h<=__R(c.querySelector('.dgbtn')).h+.5&&__R(c.querySelector('.dgm')).t>=__R(c.querySelector('.dgbtn')).t-.5);DGV.render();return{mb,nav:nav.t,mh,chips,free,col}});
     ok(fr.free>=0&&fr.chips===11&&fr.mh>=44&&fr.col,T+'Dungeons an Tagen mit freier Wahl: 11 Element-Knöpfe, Knöpfe ≥ 44 px, Status-Spalte nicht höher als der Knopf (keine zusätzliche Zeile)')}
    ok(await pg.evaluate(()=>[...document.querySelectorAll('#vDungeon .dgcard')].every(c=>{const h=__R(c.querySelector('.dgh')).h,b=__R(c.querySelector('.dgbtn')).h,d=c.querySelector('.dgd'),dh=d&&d.offsetParent?__R(d).h+6:0;return __R(c).h<=h+b+dh+19+.5})),T+'Dungeons: Karte = Kopf + Beschreibung + Knopf (+ Ränder), nicht höher als ohne Teil 3/4');
    await pg.evaluate(()=>{for(let i=0;i<5;i++)useDay('ess');DGV.render()});await pg.waitForTimeout(100);
    const d2=await dgc();
    ok(d2.b[0]==='Erschöpft'&&/ done$/.test(d2.cls[0])&&d2.b[1]==='Bereit'&&Math.abs(d2.h[0]-d1.h[0])<.6&&Math.abs(d2.h[1]-d1.h[1])<.6,T+'Dungeons: erschöpfte Karte „Erschöpft“, gleiche Höhe (kein Sprung: '+d1.h[0].toFixed(1)+' → '+d2.h[0].toFixed(1)+')');
    await pg.evaluate(()=>{__ae.save.opt.q=2;syncQ()});
    ok(await pg.evaluate(()=>getComputedStyle(document.querySelectorAll('#vDungeon .dgcard')[1]).boxShadow==='none'&&!!document.querySelector('#vDungeon .dgcard .ubdg')),T+'Dungeons Sparsam sofort: kein Schein, Badges bleiben');
    await shot('dungeons_sparsam');await pg.evaluate(()=>{__ae.save.opt.q=0;syncQ()});

    /* ---- Wirbel-Tore, Prüfungen, Weltbosse ---- */
    for(const [vw,box,rowSel,badge] of [['vVortex','#vxBot','#vVortex .vxgate','.vxm .ubdg'],['vTrial','#trBot','#vTrial .tri','small .ubdg'],['vWBoss','#wbBot','#vWBoss .wbrow','b .ubdg']]){
      await pg.evaluate(v=>{closeModal();goView(v)},vw);await pg.waitForTimeout(450);await shot(vw+'_hoch');
      const r=await pg.evaluate(([box,rowSel,badge])=>{const rows=[...document.querySelectorAll(rowSel)];
        return{n:rows.length,bd:rows.filter(x=>x.querySelector(badge)).length,sib:__sib(rowSel).concat(__sib(rowSel+' .vxh'),__sib(rowSel+' .vxm'),__sib(box+' > div:first-child')),clip:__clip(document.querySelector(box)),
          out:__out(rowSel+' *',box),att:document.querySelectorAll(box+' .ubatt').length,txt:rows.map(x=>(x.querySelector(badge)||{}).textContent||'')}},[box,rowSel,badge]);
      ok(r.n>=3&&(vw==='vTrial'?r.bd===r.n-r.txt.filter(t=>!t).length&&r.txt.filter(Boolean).length>=4:r.bd===r.n),T+vw+': Badge je Zeile ('+[...new Set(r.txt)].join(', ')+')');
      ok(r.att>=1&&!r.sib.length&&!r.clip.length&&!r.out,T+vw+': Versuchs-Leiste, nichts überlappt, abgeschnitten oder außerhalb '+JSON.stringify(r.sib.concat(r.clip)))}
    ok(await pg.evaluate(()=>{const t=[...document.querySelectorAll('#vWBoss .wbrow b .ubdg')].map(x=>x.textContent);return t.includes('Offen')&&t.includes('Gesperrt')}),T+'Weltbosse: „Offen“ und „Gesperrt“ je nach Story-Stufe');
    await pg.evaluate(()=>{closeModal();goView('vTrial')});await pg.waitForTimeout(300);
    ok(await pg.evaluate(()=>{const r=[...document.querySelectorAll('#vTrial .tri')];return/win/.test(r[0].className)&&/Bestanden/.test(r[0].textContent)&&/new/.test(r[1].className)&&/Neu/.test(r[1].textContent)&&/lock/.test(r[r.length-1].className)}),T+'Prüfungen: bestanden, neu (Erstbelohnung) und gesperrt unterscheidbar');

    /* ---- Abenteuer-Kacheln ---- */
    await pg.evaluate(()=>{closeModal();show('vAdv');openSub('adv')});await pg.waitForTimeout(400);await shot('abenteuer_hoch');
    const a=await pg.evaluate(()=>{const t=[...document.querySelectorAll('#sheet .stile')],bad=[];
      for(const s of t){const g=s.querySelector('.ubdg');if(!g)continue;const G=__R(g);for(const e of s.querySelectorAll('i,b,small'))if(__ov(G,__R(e)))bad.push(s.dataset.a+':'+e.tagName);
        for(const o of t)if(o!==s&&__ov(G,__R(o)))bad.push(s.dataset.a+'→'+o.dataset.a)}
      return{st:t.filter(s=>s.querySelector('.ubdg')).map(s=>s.dataset.a+'='+s.querySelector('.ubdg').textContent).join(','),bad,n:t.length}});
    ok(a.n===10&&a.st==='dun=Offen,vortex=Offen,wb=Offen,trial=Offen,hunt=Offen',T+'Abenteuer: Badge an Dungeons, Wirbel-Tore, Weltboss, Prüfungen, Jagd ('+a.st+')');
    ok(!a.bad.length,T+'Abenteuer: Badge überdeckt weder Symbol, Titel, Text noch Nachbarkachel '+JSON.stringify(a.bad));
    await pg.evaluate(()=>{for(let i=0;i<3;i++)useDay('wb');closeModal();openSub('adv')});await pg.waitForTimeout(200);
    ok(await pg.evaluate(()=>{const s=document.querySelector('#sheet [data-a="wb"]');return/st-done/.test(s.className)&&s.querySelector('.ubdg').textContent==='Fertig'&&/Weltboss/.test(s.innerText)}),T+'Abenteuer: Weltboss nach 3 Versuchen „Fertig“');

    /* ---- Wochenfest (Stufen-Übersicht) ---- */
    await pg.evaluate(()=>{closeModal();openFest()});await pg.waitForTimeout(400);await shot('wochenfest_hoch');
    const f=await pg.evaluate(()=>{const rows=[...document.querySelectorAll('#sheet .frow')];
      return{n:rows.length,b:rows.map(r=>r.querySelector('.fst .ubdg').textContent).join(','),sib:__sib('#sheet .frow .fh').concat(__sib('#sheet .frow .fst')),clip:__clip(document.getElementById('sheet')),out:__out('#sheet .frow *','#sheet')}});
    ok(f.n>=5&&/^Erstsieg offen,Erstsieg offen,Erstsieg offen,/.test(f.b)&&/Gesperrt/.test(f.b),T+'Wochenfest: Badge je Grad ('+f.b+')');
    ok(!f.sib.length&&!f.clip.length&&!f.out,T+'Wochenfest: Kopf und Badges ohne Überlappung, nichts abgeschnitten '+JSON.stringify(f.sib.concat(f.clip)));
    await pg.evaluate(()=>{closeModal();__ae.save.opt.q=2;syncQ();openSub('adv')});await pg.waitForTimeout(200);
    ok(await pg.evaluate(()=>!/124, 240, 154, 0\.19/.test(getComputedStyle(document.querySelector('#sheet .stile.st-go')).boxShadow)),T+'Abenteuer Sparsam: offene Kacheln ohne Schein');
    await shot('abenteuer_sparsam');await pg.evaluate(()=>{closeModal();__ae.save.opt.q=0;syncQ()});
    await pg.close()}
  }catch(e){ok(false,'Ablauf: '+e.message)}
  ok(!errs.length,'keine Seitenfehler '+JSON.stringify(errs.slice(0,3)));
  await b.close();console.log(`UI-Paket B Teil 3/4: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})();
