/* UI-Paket D (§104): Beschwörung (#vSummon) und Ausrüstung (#vGear).
   Aufruf: node tests/uipaket-d.js <www> [Port] [Bilder-Ordner]
   Ohne Port: Einbindung (uid.css nach uic.css, uid.js nach uia.js und vor game.js), reine Helfer (UID), Gründe an gesperrten Knöpfen,
   Sparsam im Tor-Zeichner (drawAltar, Tor-Öffnung, Schaufiguren), CSS-Regeln (Präfixe, keine Keyframes/Animationen/Bilder, Sparsam),
   Leitplanken gegen baf4c98 (nur erlaubte Dateien; style.css, uia.css, homehd.css, uib.css, uic.css, guard.js, www/img, sim-unabhaengig,
   Android unverändert, kein Map/Set, keine save.*-Zuweisung, keine Kampf-Funktion, Version 95, main).
   Mit Port (Playwright, 360×640 und 320×568, Hoch und Sparsam): Knöpfe ≥ 44 px, nichts ragt seitlich heraus, nichts abgeschnitten, Gründe an gesperrten
   Knöpfen, Gratis-Taste bleibt (Laden springt nicht), Knopfhöhen gleich vor und nach dem Sperren, Garantie/Lager-Leisten, Filter-Chips alle sichtbar,
   Kachel-Texte ohne „…“, Staub-Rückmeldung ohne Sprung, Fenster (Ergebnis, Laden, Teil, Massen-Zerlegen, Talisman) mit sichtbarer sicherer Taste im Fokus,
   Sparsam sofort: keine laufende Animation in Ansicht und Fenstern, Tor als Standbild, kein Vollflächen-Blitz; keine Seitenfehler. */
const fs=require('fs'),path=require('path'),cp=require('child_process'),vm=require('vm');
const W=process.argv[2]||'www',PORT=process.argv[3],SHOT=process.argv[4];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(W,f),'utf8'),strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:'"`\\])\/\/.*$/gm,'$1');
const git=a=>{try{return cp.execSync('git '+a,{cwd:W,stdio:['ignore','pipe','ignore']}).toString()}catch(e){return null}};
const BASE='baf4c98';

/* ---------- 1) Einbindung ---------- */
const html=rd('index.html'),pos=s=>html.indexOf(s);
ok((html.match(/href="uid\.css"/g)||[]).length===1&&pos('href="uid.css"')>pos('href="uic.css"')&&pos('href="uic.css"')>0,'uid.css genau einmal eingebunden, nach uic.css');
ok((html.match(/src="uid\.js"/g)||[]).length===1&&pos('src="uid.js"')>pos('src="uia.js"')&&pos('src="uid.js"')<pos('src="game.js"'),'uid.js nach uia.js und vor game.js');
const G=strip(rd('game.js')),M=strip(rd('meta.js')),U=strip(rd('uid.js'));
ok(!/document|window|localStorage|Math\.random|Date\.now|new Date|save\b|new (Map|Set|WeakMap)/.test(U),'uid.js: kein DOM, kein Spielstand, kein Zufall, keine Uhr, kein Zwischenspeicher');
ok(/id="w1"/.test(html)&&/id="w10"/.test(html)&&/id="wF"/.test(html)&&/id="wf1"/.test(html)&&/id="wf2"/.test(html)&&/id="wfT"/.test(html),'reservierte Grund-Zeile in 1×, 10×, Gratis, Schmieden, Meisterstück, Talisman');
ok(/\$\('sFree'\)\.disabled=!cF;\$\('sFree'\)\.hidden=false/.test(G)&&!/\$\('sFree'\)\.hidden=(true|!)/.test(G),'Gratis-Taste wird gesperrt statt versteckt (kein Sprung des Ladens)');
ok(/UID\.gateWhy\(fr,1,false/.test(G)&&/UID\.gateWhy\(fr,10,false/.test(G)&&/UID\.gateWhy\(fr,1,true/.test(G),'Gründe kommen aus UID.gateWhy');
ok(/\$\('pity'\)\.innerHTML=pityHTML\(fr\)/.test(G)&&/class="udbar"/.test(G)&&/\$\('tenMin'\)\.textContent=SUMMON\.ten\.std/.test(G),'Garantie und Lager als Leisten, 10er-Boden aus SUMMON.ten.std');
ok(/<td>\$\{RAR\[r\]\.max\}<\/td>/.test(G)&&/bis 20★ entwickeln/.test(html),'Ratentabelle: nur Max.-Level, „bis 20★“ einmal unter der Tabelle');
ok(/acts stick"><button class="btn" data-a="x" data-focus type="button">Weiter/.test(G)&&/Rollen: \$\{grp\.join/.test(G),'Ergebnis: „Weiter“ bleibt sichtbar und hat den Fokus, Rollen beschriftet');
ok(/\(\$\('sheet'\)\.querySelector\('\[data-focus\]'\)\|\|\$\('sheet'\)\.querySelector\('button'\)\)\?\.focus/.test(G),'modal(): sichere Taste (data-focus) vor der ersten Taste');
ok(/data-a="x" data-focus type="button">Schließen<\/button><\/div>`,/.test(G)&&/data-a="back" data-focus type="button">Zurück/.test(G)&&/data-a="x" data-focus type="button">Schließen/.test(M),'Teil, Talisman, Rückfrage: Fokus auf Schließen/Zurück statt auf Zerlegen');
ok(/Ablegen und zerlegen/.test(M),'Talisman: angelegtes Stück sagt „Ablegen und zerlegen“');
ok(/UID\.gearEmpty\(gfilt,save\.items\.length\)/.test(G)&&/\$\('gBulk'\)\.disabled=!save\.items\.some/.test(G)&&/full=save\.items\.length>=300/.test(G),'Inventar: Filter-Leertext, Massen-Zerlegen nur mit freien Teilen, Schmieden bei vollem Inventar gesperrt');
ok(/RAR\[g\.r\]\.c/.test(G)&&!/RAR\[Math\.min\(g\.r,5\)\]/.test(G),'Massen-Zerlegen: Farbe der echten Stufe');
ok(/lackn/.test(M)&&/acts stick"><button class="btn alt" data-a="x" type="button">Schließen/.test(M)&&/class="ilist shopl"/.test(M),'Laden: fehlende Menge je Zeile, ganze Liste, Schließen bleibt sichtbar');
ok(/class="st pel"/.test(M)&&/Hast du/.test(M)&&/class="grid dgrid pick"/.test(M),'Held wählen: Element mit Farbpunkt, Besitz als Reiter, eigenes Kennzeichen (.pick, nicht das Lexikon)');

/* ---------- 2) Reine Helfer ---------- */
{const ctx={};vm.createContext(ctx);vm.runInContext(rd('uid.js')+';this.U=UID',ctx);const X=ctx.U;
  ok(Object.isFrozen(X)&&X.frac(5,10)===.5&&X.frac(20,10)===1&&X.frac(-1,10)===0&&X.frac(1,0)===0&&X.frac(NaN,5)===0,'UID.frac: Anteil 0..1, ungültig 0');
  ok(X.gateWhy(0,1,false,0,100,5)==='Lager voll'&&X.gateWhy(9,10,false,0,100,45)==='Lager: 1 Pl. fehlen'&&X.gateWhy(50,1,true,1,0,0)==='Morgen wieder'&&X.gateWhy(50,1,true,0,0,0)===''&&X.gateWhy(50,1,false,0,3,5)==='Es fehlen 2 Juwelen'&&X.gateWhy(50,10,false,0,45,45)==='','UID.gateWhy: Reihenfolge Lager, Gratis-Tag, Juwelen');
  const p=X.pity(40,60);ok(p.left===20&&Math.abs(p.f-40/60)<1e-9&&X.pity(99,60).left===0&&X.pity(-3,60).left===60,'UID.pity: Rest und Anteil, gekappt');
  ok(X.stock(1000,1000,10).st==='full'&&X.stock(991,1000,10).st==='warn'&&X.stock(990,1000,10).st==='go'&&X.stock(10,1000,10).free===990,'UID.stock: voll / knapp (10er passt nicht) / frei');
  ok(X.lack(3,5)===2&&X.lack(9,5)===0&&X.lack(undefined,5)===5,'UID.lack');
  ok(/Noch keine Ausrüstung/.test(X.gearEmpty('pr',0))&&/Keine Prestige-Teile/.test(X.gearEmpty('pr',14))&&/alle 14 Teile/.test(X.gearEmpty('leg',14))&&/Noch keine/.test(X.gearEmpty('alle',3)),'UID.gearEmpty: eigener Text je Filter');
  ok(X.nb('Kunst +50 %')==='Kunst +50\u00a0%'&&X.nb('ab 3 ★')==='ab 3\u00a0★'&&X.nb(null)==='','UID.nb: festes Leerzeichen vor % und ★')}

/* ---------- 3) Sparsam im Tor-Zeichner ---------- */
{const da=G.slice(G.indexOf('function drawAltar('),G.indexOf('\nfunction ',G.indexOf('function drawAltar(')+20));
  ok(/GQ=save\.opt\.q\|0/.test(da)&&/const lo=GQ>=2,tt=lo\?0:time/.test(da),'drawAltar setzt GQ und friert die Zeit in Sparsam ein');
  ok(/gate\.best>=5&&!gate\.door&&!lo\)\{c\.translate\(/.test(da),'drawAltar: kein Wackeln in Sparsam');
  ok(/if\(altarFlash>0&&!lo\)/.test(da)&&/gt>1\.4&&!lo/.test(da),'drawAltar: kein Vollflächen-Blitz, kein Regenbogen in Sparsam');
  ok(!/shadowBlur=(?!lo\?0:|0\b)/.test(da),'drawAltar: Leuchtschatten nur außerhalb von Sparsam');
  ok(!/rotate\(time|sin\(time\*1\.7|sin\(time\*1\.5/.test(da),'drawAltar: Drehung, Puls, Schweben laufen über die eingefrorene Zeit');
  const ctx={};vm.createContext(ctx);vm.runInContext(rd('doorgate.js')+';this.D=DOOR',ctx);const q=ctx.D.Q[2];
  ok(q.flash===0&&q.shake===0&&q.part===0&&q.stars===0&&q.bolt===0,'Tor-Öffnung Sparsam: kein Blitz, kein Wackeln, keine Teilchen, Sterne, Blitze');
  const fx=strip(rd('doorgatefx.js'));ok(/const lo=p\.q>=2,hb=lo\?\.6:O\[6\]/.test(fx)&&/if\(p\.rays&&!lo\)/.test(fx)&&/act>=3&&!lo/.test(fx),'Tor-Öffnung Sparsam: kein Pulsieren, keine Strahlen, keine Wellen');
  ok(/drawHero\(c,h,W\*p\.x,H\*p\.y,s0\*p\.s,GQ>=2\?0:time\+k\*\.8\)/.test(rd('portal3.js')),'Schaufiguren am Tor: Standbild in Sparsam');
  ok(/ground\(c,p,O,cx,gY,rx,ry,lo\?0:t,k\)/.test(fx),'Tor-Öffnung Sparsam: Bodenkreis ohne Drehung und Runen-Puls');
  ok(/function gateCol\(b,t\)\{if\(t==null\)t=time;/.test(G)&&/gateCol\(gate\.best,tt\)/.test(da)&&!/gateCol\(gate\.best\)/.test(da),'Torfarbe (Regenbogen 5★, 14★) läuft in Sparsam nicht durch (eingefrorene Zeit)')}

/* ---------- 4) uid.css ---------- */
const C=strip(rd('uid.css'));const rules=[],kfs=[],meds=[];
(function walk(s){let i=0;while(i<s.length){const o=s.indexOf('{',i);if(o<0)break;const head=s.slice(i,o).trim();let d=1,j=o+1;for(;j<s.length&&d;j++){if(s[j]==='{')d++;else if(s[j]==='}')d--}
  const inner=s.slice(o+1,j-1);if(/^@media/.test(head)){meds.push(head);walk(inner)}else if(/^@keyframes/.test(head))kfs.push(head);else rules.push([head,inner]);i=j}})(C);
const sels=[].concat(...rules.map(([h])=>h.split(',').map(x=>x.trim())));
const SHEET=['.sheet .pulls','.sheet .bulk','.sheet .shopl','.sheet .dgrid.pick','.sheet .sub .nw','.sheet .bigicon','.sheet .talbig'];
const PRE=['#vSummon','#vGear'].concat(SHEET),PRE2=PRE.concat(PRE.map(p=>'#app.qlo '+p));
const badSel=sels.filter(s=>!PRE2.some(p=>s===p||s.startsWith(p)&&/^[\s.#:\[(>,~]/.test(s.slice(p.length))));
ok(rules.length>50&&!badSel.length,'uid.css: jeder Selektor beginnt mit #vSummon, #vGear oder einem Fenster dieser Ansichten ('+rules.length+' Regeln) '+JSON.stringify(badSel.slice(0,4)));
ok(!kfs.length&&!/url\(/.test(C),'uid.css: keine Keyframes, keine Bilder');
ok(!/animation:\s*(?!none)/.test(C)&&!/transition:\s*(?!none)/.test(C)&&!/filter:\s*(?!none)/.test(C),'uid.css: Animation, Übergang und Filter nur ausgeschaltet');
const has=(re,b)=>rules.some(([h,d])=>h.split(',').some(x=>re.test(x.trim()))&&(!b||b.test(d)));
ok(has(/^#app\.qlo \.sheet \.pulls \.pull$/,/animation:none/)&&has(/^#app\.qlo \.sheet \.pulls \.pull$/,/box-shadow:none/)&&has(/^#app\.qlo \.sheet \.pulls \.pull::before$/,/display:none/)&&has(/^#app\.qlo \.sheet \.pulls \.pull \*$/,/animation:none!important/),'Sparsam: Ergebnis-Karten ohne Einblend-Blitz, Puls und Schein');
ok(has(/^#app\.qlo \.sheet \.pulls \.pull\.rift$/,/box-shadow:0 0 0 1px/)&&has(/^\.sheet \.pulls \.pull$/,/animation:none!important/),'Sparsam: Ringe von Riss-Karten bleiben; reduzierte Bewegung stoppt auch Prestige-Karten');
ok(has(/^#app\.qlo #vSummon\.enter$/,/animation:none/)&&has(/^#app\.qlo #vGear\.enter$/,/animation:none/)&&has(/^#app\.qlo #vGear \.tile\.ipr$/)&&has(/^#app\.qlo \.sheet \.talbig$/,/box-shadow:none/),'Sparsam: kein Einblenden der Ansicht, Prestige-Kacheln und Talisman ohne Schein');
ok(has(/^#vGear \.chips button$/,/min-height:44px/)&&has(/^#vGear #gBack$/,/min-height:44px/)&&has(/^#vGear \.colhead \.stockbtn$/,/min-height:44px/)&&has(/^#vGear \.arow \.btn\.sm$/,/min-height:44px/)&&has(/^\.sheet \.bulk \.brow$/,/min-height:44px/),'Tippflächen ≥ 44 px (Chips, Zurück, Massen-Zerlegen, Alchemie, Auswahl)');
ok(has(/^#vSummon \.pity \.pt$/,/min-height:2\.6em/)&&has(/^#vGear \.dustline \.dgain\[hidden\]$/,/visibility:hidden/)&&has(/^\.sheet \.bulk~\.bsum \.bs1$/,/min-height/)&&has(/^\.sheet \.bulk~\.bsum \.warn$/,/min-height/),'reservierte Zeilen: Staub-Rückmeldung und Auswahl-Summe springen nicht');
ok(has(/^#vSummon \.sbtns \.btn:disabled$/,/filter:none/)&&has(/^#vGear \.sbtns \.btn:disabled$/,/filter:none/),'gesperrte Knöpfe lesbar statt grau gefiltert');
ok(meds.includes('@media(max-width:340px)')&&meds.includes('@media(max-height:600px)')&&meds.includes('@media(prefers-reduced-motion:reduce)'),'eigene Regeln für 320 px, 568 px und reduzierte Bewegung');

/* ---------- 5) Leitplanken ---------- */
{const d=git('diff --name-only '+BASE+' -- . ../tests ../android ../tools');
  if(d!==null){const ch=d.trim().split('\n').filter(Boolean);
    const allowed=/^(www\/(index\.html|uid\.css|uid\.js|game\.js|meta\.js|portal3\.js|doorgate\.js|doorgatefx\.js)|tests\/(uipaket-d\.js|uipaket-c\.js|schnell\.sh))$/;
    /* Datei-Liste nur für den eigenen Schritt (bis zum Commit von Paket D, 7e01c0c); spätere Patches (z. B. Musik und Klang, §105) ändern andere Dateien */
    const own=git('diff --name-only '+BASE+' 7e01c0c -- . ../tests ../android ../tools'),cho=own!==null?own.trim().split('\n').filter(Boolean):ch;
    ok(cho.every(f=>allowed.test(f)),'nur Beschwörung/Ausrüstung, Tor-Zeichner, index.html, uid.* und die Tests geändert (Paket D) '+JSON.stringify(cho.filter(f=>!allowed.test(f))));
    ok(!require('./lib/helfer').ohneFreigabe(ch).some(f=>/www\/(style|uia|homehd|uib|uic)\.css$|www\/guard\.js$|www\/img\//.test(f)),'style.css, uia.css, homehd.css, uib.css, uic.css, guard.js und www/img unverändert seit '+BASE);
    ok(!require('./lib/helfer').ohneFreigabe(ch).some(f=>/sim-unabhaengig|android\//.test(f)),'sim-unabhaengig und Android-Projekt unverändert');
    const add=(git('diff -U0 '+BASE+' -- .')||'').split('\n').filter(l=>/^\+[^+]/.test(l)).join('\n');
    ok(!/new (Map|Set|WeakMap)\b/.test(add),'kein neuer Zwischenspeicher (Map/Set)');
    ok(!/save(\.\w+)+\s*(=[^=]|\+=|-=|\+\+)/.test(add.replace(/^\+\s*save\.star-=b\.cost;m\.wc\[b\.key\]=b\.used;\s*(\/\*[^*]*\*\/)?\s*$/m,'')),   /* einzige Ausnahme: genau diese eine Zeile (Kauf im Sternenstaub-Laden, §112), höchstens mit Kommentar dahinter */
    'keine Zuweisung an den Spielstand in den Änderungen');
    ok(!/function (stepBattle|strike|hitFoe|enemyTurn|doArt|doUlt|startBattle|makeHeroes|gatePull|gainHero|forge|bulkDo)\b/.test(add),'keine Änderung an Kampf-, Zug- oder Spielstand-Funktionen');
    const dg=(git('diff -U0 '+BASE+' -- doorgate.js')||'').split('\n').filter(l=>/^[+-][^+-]/.test(l));
    ok(dg.length===2&&/flash:\.35/.test(dg[0])&&/flash:0/.test(dg[1]),'doorgate.js: nur der Sparsam-Blitz (0,35 → 0) geändert')}}
try{ok(/versionCode 95\b/.test(fs.readFileSync(path.join(W,'..','android','app','build.gradle'),'utf8')),'Android-Version unverändert (versionCode 95)')}catch(e){ok(false,'build.gradle lesbar')}
{const b=git('rev-parse main');if(b)ok(b.trim()===(git('rev-parse origin/main')||b).trim(),'main unverändert (lokal = origin/main)')}

if(!PORT){console.log(`UI-Paket D (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}

/* ===================== Browser ===================== */
/* Leucht-Radius aller Schatten (dritte Länge); 0 = nur Rahmen-Linie, kein Leuchten */
const glowFree=s=>!s||s==='none'||s.replace(/rgba?\([^)]*\)/g,'').split(',').every(p=>{const L=(p.match(/-?[\d.]+px/g)||[]).map(parseFloat);return!(L[2]>0)});
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();const errs=[];
  if(SHOT)fs.mkdirSync(SHOT,{recursive:true});
  const TUT={tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1};
  for(const [VW,VH] of [[360,640],[320,568]]){
    const pg=await(await b.newContext({viewport:{width:VW,height:VH},deviceScaleFactor:1})).newPage();pg.on('pageerror',e=>errs.push(VW+': '+e.message));
    await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(1800);
    await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(300);
    await pg.evaluate(t=>{const S=__ae.save;S.tut=Object.assign(S.tut||{},t);S.seen=S.seen||{};S.seen['r0.in']=1;S.opt.qMan=1;S.cleared=120;S.gems=500;S.dust=900;S.star=150;S.gold=1000;S.pity=40;S.free='';
      for(const h of HEROES.slice(0,20))if(!S.owned[h.id])gainHero(h,3);S.items=[];for(let i=0;i<14;i++)S.items.push(makeItem(100,1+i%14,++S.iu));eqOf(S.owned[0])[0]=S.items[0].u;
      S.tals=[Object.assign(makeTal(3),{u:++S.tu})];S.owned[0].tal=S.tals[0].u;closeModal();store()},TUT);
    const T=VW+'×'+VH;
    const shot=async nm=>{if(SHOT)await pg.screenshot({path:path.join(SHOT,`${VW}_${nm}.png`)})};
    const setQ=q=>pg.evaluate(q=>{__ae.save.opt.q=q;syncQ()},q);
    /* Messhelfer: alles im Fenster der Ansicht, seitlich nichts heraus, kein „…“ */
    const lay=(v)=>pg.evaluate(v=>{const V=document.getElementById(v),vw=innerWidth,R=e=>e.getBoundingClientRect();
      const out=[...V.querySelectorAll('button,p,h2,.pity,.tile,table')].filter(e=>e.offsetParent&&(R(e).right>vw+.5||R(e).left<-.5)).map(e=>e.id||e.className||e.tagName);
      const ell=[...V.querySelectorAll('*')].filter(e=>e.offsetParent&&e.children.length===0&&getComputedStyle(e).textOverflow==='ellipsis'&&e.scrollWidth>e.clientWidth+1).map(e=>e.textContent.trim().slice(0,20));
      const small=[...V.querySelectorAll('button')].filter(e=>e.offsetParent&&!e.closest('.grow')&&!e.closest('.grid')&&R(e).height<43.5).map(e=>(e.id||e.textContent.trim().slice(0,14))+':'+Math.round(R(e).height));
      return{out,ell,small,sw:V.scrollWidth,cw:V.clientWidth}},v);
    for(const Q of [0,2]){await setQ(Q);const tq=T+(Q?' Sparsam':' Hoch');
      /* --- Beschwörung --- */
      await pg.evaluate(()=>{const S=__ae.save;S.gems=500;S.free='';goView('vSummon');renderSummon()});await pg.waitForTimeout(700);
      let L=await lay('vSummon');
      ok(!L.out.length&&L.sw<=L.cw,tq+' Beschwörung: nichts ragt seitlich heraus '+JSON.stringify(L.out.slice(0,4)));
      ok(!L.ell.length,tq+' Beschwörung: kein Text mit „…“ abgeschnitten '+JSON.stringify(L.ell.slice(0,4)));
      ok(!L.small.length,tq+' Beschwörung: alle Knöpfe ≥ 44 px '+JSON.stringify(L.small));
      const A=await pg.evaluate(()=>{const R=id=>document.getElementById(id).getBoundingClientRect(),p=document.getElementById('pity');
        return{s1:R('s1').height,s10:R('s10').height,fr:R('sFree'),sh:R('shop'),frVis:!document.getElementById('sFree').hidden,w:['w1','w10','wF'].map(i=>document.getElementById(i).textContent),
          bars:p.querySelectorAll('.udbar').length,pt:p.textContent,dis:[document.getElementById('s1').disabled,document.getElementById('s10').disabled,document.getElementById('sFree').disabled]}});
      ok(A.frVis&&A.dis.join()==='false,false,false'&&A.w.join('|')==='||1× täglich',tq+' alles frei: keine Gründe, Gratis „1× täglich“ '+JSON.stringify(A.w));
      const PL=await pg.evaluate(()=>[...document.querySelectorAll('#pity .plb,#pity .pr>b')].filter(e=>e.scrollWidth>e.clientWidth+.5).map(e=>e.textContent));
      ok(!PL.length,tq+' Beschriftungen und Zahlen der Leisten passen in ihre Spalte '+JSON.stringify(PL));
      ok(A.bars===2&&/noch \d+/.test(A.pt)&&/Lager/.test(A.pt)&&/\/ 1000/.test(A.pt),tq+' Garantie- und Lager-Leiste mit Zahlen');
      await pg.evaluate(()=>{const S=__ae.save;S.gems=3;S.free=today();renderSummon()});await pg.waitForTimeout(200);
      const B=await pg.evaluate(()=>{const R=id=>document.getElementById(id).getBoundingClientRect();return{s1:R('s1').height,s10:R('s10').height,fr:R('sFree'),sh:R('shop'),frVis:!document.getElementById('sFree').hidden,
        w:['w1','w10','wF'].map(i=>document.getElementById(i).textContent),dis:['s1','s10','sFree'].map(i=>document.getElementById(i).disabled),
        col:getComputedStyle(document.getElementById('w1')).color,filt:getComputedStyle(document.getElementById('s1')).filter}});
      ok(B.dis.join()==='true,true,true'&&B.w[0]==='Es fehlen 2 Juwelen'&&B.w[1]==='Es fehlen 42 Juwelen'&&B.w[2]==='Morgen wieder',tq+' gesperrt mit Grund '+JSON.stringify(B.w));
      ok(B.frVis&&Math.abs(B.sh.left-A.sh.left)<.5&&Math.abs(B.sh.top-A.sh.top)<.5&&Math.abs(B.s1-A.s1)<.5&&Math.abs(B.s10-A.s10)<.5&&Math.abs(B.fr.height-A.fr.height)<.5,tq+' kein Sprung: Gratis-Taste bleibt, Laden und Knopfhöhen unverändert');
      ok(B.filt==='none',tq+' gesperrter Knopf ohne Grau-Filter (lesbar)');
      const PJ=await pg.evaluate(()=>{const S=__ae.save,d0=S.dup,o=[];for(const n of [0,995,1000]){S.dup={};const id=Object.keys(S.owned)[0];S.dup[id]=Math.max(0,n-Object.keys(S.owned).length);renderSummon();
        o.push(document.getElementById('pity').getBoundingClientRect().height)}S.dup=d0;renderSummon();return o});
      ok(PJ[0]>0&&Math.abs(PJ[1]-PJ[0])<.5&&Math.abs(PJ[2]-PJ[0])<.5,tq+' Lager frei / knapp / voll: Garantie-Feld gleich hoch '+JSON.stringify(PJ));
      await shot((Q?'q2':'q0')+'_summon_gesperrt');
      await pg.evaluate(()=>{const S=__ae.save;S.gems=500;S.free='';renderSummon()});
      /* Ratentabelle und Übersicht unten */
      const R2=await pg.evaluate(()=>{const t=document.querySelector('#vSummon table.rates').getBoundingClientRect(),own=document.querySelectorAll('#vSummon .grow button.own').length,
        ck=getComputedStyle(document.querySelector('#vSummon .grow button.own'),'::after').content;return{r:t.right,vw:innerWidth,own,want:gatePool().filter(h=>__ae.save.owned[h.id]).length,ck,gown:document.querySelector('#vSummon .gown').textContent}});
      ok(R2.r<=R2.vw+.5,tq+' Ratentabelle passt in die Breite');
      ok(R2.own===R2.want&&R2.own>=20&&/✓/.test(R2.ck)&&R2.gown==='Gesammelt: '+R2.want+' / 46',tq+' Heldenübersicht: Besitz mit ✓ und Zähler ('+R2.gown+')');
      await shot((Q?'q2':'q0')+'_summon');
      /* Sparsam: keine laufende Animation in der Ansicht, Tor als Standbild */
      if(Q===2){const an=await pg.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running'&&a.effect&&a.effect.target&&document.getElementById('vSummon').contains(a.effect.target)).length);
        ok(an===0,tq+' keine laufende CSS-Animation in der Beschwörung ('+an+')');
        await pg.waitForTimeout(500);const i1=await pg.evaluate(()=>document.getElementById('altar').toDataURL());await pg.waitForTimeout(700);const i2=await pg.evaluate(()=>document.getElementById('altar').toDataURL());
        ok(i1===i2,tq+' Tor im Leerlauf ist ein Standbild (zwei Zeitpunkte gleich)')}
      /* Zug: Ergebnis-Fenster */
      const sumR=await pg.evaluate(async q=>{const S=__ae.save;S.gems=500;const cv=document.getElementById('altar'),cx=cv.getContext('2d');summon(10);let maxL=0;
        for(let i=0;i<14;i++){await new Promise(r=>setTimeout(r,120));if(!gate)break;const d=cx.getImageData(0,0,cv.width,cv.height).data;let s=0,k=0;for(let j=0;j<d.length;j+=64){s+=d[j]+d[j+1]+d[j+2];k+=3}maxL=Math.max(maxL,s/k/255)}
        gateFinish();await new Promise(r=>setTimeout(r,q?300:1600));
        const sh=document.getElementById('sheet'),wb=sh.querySelector('[data-a="x"]').getBoundingClientRect(),pulls=[...sh.querySelectorAll('.pull')];
        return{maxL,wbB:wb.bottom,wbT:wb.top,vh:innerHeight,foc:document.activeElement===sh.querySelector('[data-a="x"]'),n:pulls.length,
          anim:document.getAnimations().filter(a=>a.playState==='running'&&a.effect&&a.effect.target&&sh.contains(a.effect.target)).length,
          sh:pulls.map(p=>getComputedStyle(p).boxShadow).filter(x=>x!=='none').length,op:pulls.every(p=>getComputedStyle(p).opacity==='1'),
          rl:/Rollen:/.test(sh.textContent),over:pulls.some(p=>p.getBoundingClientRect().right>innerWidth)}},Q);
      ok(sumR.n===10&&sumR.wbB<=sumR.vh&&sumR.wbT>=0&&sumR.foc,tq+' Ergebnis 10×: „Weiter“ sichtbar ('+Math.round(sumR.wbB)+'/'+sumR.vh+') und im Fokus');
      ok(sumR.rl&&!sumR.over,tq+' Ergebnis: Rollen beschriftet, keine Karte ragt heraus');
      if(Q===2){ok(sumR.anim===0&&sumR.sh===0&&sumR.op,tq+' Ergebnis Sparsam: keine Animation, kein Schein, Karten sofort sichtbar ('+sumR.anim+' / '+sumR.sh+')');
        ok(sumR.maxL<.8,tq+' Tor-Öffnung Sparsam ohne Vollflächen-Blitz (hellstes Bild '+sumR.maxL.toFixed(2)+')')}
      await shot((Q?'q2':'q0')+'_ergebnis');
      await pg.evaluate(()=>closeModal());
      /* Laden */
      const SH=await pg.evaluate(()=>{const S=__ae.save;S.star=150;S.gold=1000;openShop();const sh=document.getElementById('sheet'),x=sh.querySelector('[data-a="x"]').getBoundingClientRect(),
        rows=[...sh.querySelectorAll('.shopl .irow')];return{n:rows.length,lack:[...sh.querySelectorAll('.lackn')].map(e=>e.textContent),xb:x.bottom,vh:innerHeight,
        small:rows.filter(r=>r.getBoundingClientRect().height<43.5).length,maxH:getComputedStyle(sh.querySelector('.shopl')).maxHeight}});
      ok(SH.n===6&&SH.lack.join('|')==='fehlt ✦ 150|fehlt 3.000'&&SH.small===0,tq+' Laden: fehlende Menge je gesperrter Zeile, Zeilen ≥ 44 px '+JSON.stringify(SH.lack));
      ok(SH.xb<=SH.vh&&SH.maxH==='none',tq+' Laden: ganze Liste, „Schließen“ sichtbar');
      await shot((Q?'q2':'q0')+'_laden');
      await pg.evaluate(()=>document.querySelector('#sheet [data-k="h4"]').click());await pg.waitForTimeout(300);
      const PH=await pg.evaluate(()=>{const t=[...document.querySelectorAll('#sheet .dgrid .tile')];return{n:t.length,pel:t.every(x=>x.querySelector('.pel .edot')),
        over:t.filter(x=>{const n=x.querySelector('.tn');return n.scrollWidth>n.clientWidth+1}).length,has:t.filter(x=>x.querySelector('.tm')).length}});
      ok(PH.n>0&&PH.pel&&!PH.over&&PH.has>0,tq+' Held wählen: Element mit Farbpunkt, Namen ganz, Besitz als Reiter');
      await pg.evaluate(()=>closeModal());
      /* --- Ausrüstung --- */
      await pg.evaluate(()=>{goView('vGear');document.getElementById('vGear').scrollTop=0});await pg.waitForTimeout(600);
      L=await lay('vGear');
      ok(!L.out.length&&L.sw<=L.cw,tq+' Ausrüstung: nichts ragt seitlich heraus '+JSON.stringify(L.out.slice(0,4)));
      ok(!L.ell.length,tq+' Ausrüstung: kein Text mit „…“ abgeschnitten '+JSON.stringify(L.ell.slice(0,4)));
      ok(!L.small.length,tq+' Ausrüstung: alle Knöpfe ≥ 44 px '+JSON.stringify(L.small));
      const GA=await pg.evaluate(()=>{const R=e=>e.getBoundingClientRect(),ch=[...document.querySelectorAll('#gchips button')],vw=innerWidth;
        return{chips:ch.length,chipOut:ch.filter(c=>R(c).right>vw||R(c).left<0).length,chipH:Math.min(...ch.map(c=>R(c).height)),gN:document.getElementById('gN').textContent,tsp:document.getElementById('tspN').textContent,
          tn:[...document.querySelectorAll('#igrid .tn,#tgrid .tn')].filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1).length,
          fh:R(document.querySelector('#vGear .forge')).height,tm:getComputedStyle(document.querySelector('#igrid .tm')).borderTopLeftRadius}});
      ok(GA.chips===6&&GA.chipOut===0&&GA.chipH>=43.5,tq+' Filter-Chips: alle 6 sichtbar (mit „Äther 15–20“, §120), ≥ 44 px');
      ok(GA.gN==='14/300'&&GA.tsp==='0',tq+' Inventar-Zähler ohne Umbruch, Turm-Splitter in der Schmiede-Karte');
      ok(GA.tn===0,tq+' Kachel-Texte ganz sichtbar');
      await shot((Q?'q2':'q0')+'_ausruestung');
      /* Staub-Rückmeldung: keine Höhenänderung */
      const fh2=await pg.evaluate(()=>{dustNote(12345,12);return document.querySelector('#vGear .forge').getBoundingClientRect().height});
      ok(Math.abs(fh2-GA.fh)<.5,tq+' „+X Staub“ lässt die Schmiede-Karte nicht wachsen ('+GA.fh+' → '+fh2+')');
      /* Filter ohne Treffer */
      const FE=await pg.evaluate(()=>{const S=__ae.save,keep=S.items;S.items=keep.filter(x=>x.r<10);gfilt='pr';renderGear();const t=document.querySelector('#igrid p').textContent,
        span=getComputedStyle(document.querySelector('#igrid p')).gridColumnStart;S.items=keep;gfilt='alle';renderGear();return{t,span}});
      ok(/Keine Prestige-Teile/.test(FE.t)&&!/Noch keine/.test(FE.t)&&FE.span==='1',tq+' leerer Filter: eigener Hinweis über die ganze Breite ('+FE.t+')');
      /* gesperrte Schmiede mit Grund, Massen-Zerlegen nur mit freien Teilen */
      const FS=await pg.evaluate(()=>{const S=__ae.save,d0=S.dust;S.dust=10;renderGear();const a=[document.getElementById('f1').disabled,document.getElementById('wf1').textContent,document.getElementById('wf2').textContent];
        const keep=S.items;S.items=keep.slice();while(S.items.length<300)S.items.push(makeItem(1,1,++S.iu));S.dust=d0;renderGear();const b=[document.getElementById('f1').disabled,document.getElementById('f2').disabled,document.getElementById('wf1').textContent];
        S.items=keep.filter(x=>itemOwner(x.u)!=null);renderGear();const c=document.getElementById('gBulk').disabled;S.items=keep;renderGear();return{a,b,c}});
      ok(FS.a[0]&&FS.a[1]==='Es fehlen 50 Staub'&&FS.a[2]==='',tq+' Schmieden gesperrt mit Grund '+JSON.stringify(FS.a));
      ok(FS.b[0]&&FS.b[1]&&FS.b[2]==='Inventar voll',tq+' volles Inventar sperrt beide Schmiede-Knöpfe');
      ok(FS.c,tq+' Massen-Zerlegen gesperrt, wenn kein freies Teil da ist');
      /* Fenster: Teil, Massen-Zerlegen, Talisman */
      const IT=await pg.evaluate(()=>{document.querySelector('#igrid [data-u]').click();const sh=document.getElementById('sheet'),x=sh.querySelector('[data-a="x"]');
        return{foc:document.activeElement===x,xb:x.getBoundingClientRect().bottom,xt:x.getBoundingClientRect().top,vh:innerHeight}});
      ok(IT.foc&&IT.xb<=IT.vh&&IT.xt>=0,tq+' Teil-Fenster: „Schließen“ sichtbar und im Fokus (nicht „Zerlegen“)');
      await shot((Q?'q2':'q0')+'_teil');
      const BU=await pg.evaluate(async()=>{closeModal();bulkSel={};document.getElementById('gBulk').click();await new Promise(r=>setTimeout(r,60));const h0=document.querySelector('#sheet .bsum').getBoundingClientRect().height;
        document.querySelector('#sheet .brow').click();await new Promise(r=>setTimeout(r,60));const s=document.getElementById('sheet'),h1=s.querySelector('.bsum').getBoundingClientRect().height,on=s.querySelector('.brow.on');
        const go=s.querySelector('[data-a="go"]').getBoundingClientRect();return{h0,h1,bg:on&&getComputedStyle(on).backgroundImage,goB:go.bottom,vh:innerHeight}});
      ok(Math.abs(BU.h0-BU.h1)<.5,tq+' Massen-Zerlegen: Summe ohne Sprung ('+BU.h0+' → '+BU.h1+')');
      ok(BU.bg&&/gradient/.test(BU.bg)&&BU.goB<=BU.vh,tq+' Massen-Zerlegen: Auswahl deutlich hinterlegt, „Zerlegen“ sichtbar');
      await shot((Q?'q2':'q0')+'_zerlegen');
      const BC=await pg.evaluate(async()=>{document.querySelector('#sheet [data-a="go"]').click();await new Promise(r=>setTimeout(r,60));const s=document.getElementById('sheet');
        return{q:/Wirklich zerlegen/.test(s.textContent),foc:document.activeElement===s.querySelector('[data-a="back"]')}});
      ok(BC.q&&BC.foc,tq+' Rückfrage (Legendär+): Fokus auf „Zurück“');
      const TA=await pg.evaluate(async()=>{closeModal();document.querySelector('#tgrid [data-t]').click();await new Promise(r=>setTimeout(r,60));const s=document.getElementById('sheet');
        return{t:s.querySelector('[data-a="dis"]').textContent,foc:document.activeElement===s.querySelector('[data-a="x"]'),
          sh:Q=>0,bs:getComputedStyle(s.querySelector('.talbig')).boxShadow}});
      ok(/Ablegen und zerlegen/.test(TA.t)&&TA.foc,tq+' Talisman angelegt: „Ablegen und zerlegen“, Fokus auf „Schließen“');
      if(Q===2)ok(TA.bs==='none',tq+' Talisman Sparsam ohne Schein');
      await pg.evaluate(()=>closeModal());
      if(Q===2){const an=await pg.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running'&&a.effect&&a.effect.target&&document.getElementById('vGear').contains(a.effect.target)).length);
        ok(an===0,tq+' keine laufende CSS-Animation in der Ausrüstung ('+an+')');
        const ip=await pg.evaluate(()=>{const t=document.querySelector('#igrid .tile.ipr');return t?getComputedStyle(t).boxShadow:'none'});ok(glowFree(ip),tq+' Prestige-Kachel ohne Leuchten ('+ip+')')}
      /* Alchemie: Knöpfe mit fehlender Menge */
      const AL=await pg.evaluate(()=>{const S=__ae.save,st=S.star;S.star=0;renderGear();const b=[...document.querySelectorAll('#alist .btn.sm')];const r={n:b.length,lack:b.filter(x=>x.disabled&&x.querySelector('.lackn')).length,
        h:Math.min(...b.map(x=>x.getBoundingClientRect().height))};S.star=st;renderGear();return r});
      ok(AL.n>0&&AL.lack>0&&AL.h>=43.5,tq+' Alchemie: Knöpfe ≥ 44 px, gesperrt mit fehlender Menge')}
    /* Lexikon (.dgrid ohne .pick) bleibt wie in Paket A */
    const LX=await pg.evaluate(()=>{openDex();const t=document.querySelector('#sheet .dgrid .tile .tn');const r=t?getComputedStyle(t).whiteSpace:'';closeModal();return r});
    ok(LX==='nowrap',T+' Lexikon-Kacheln unverändert (Regeln nur für „Held wählen“)');
    /* Sparsam greift sofort, ohne Neuaufbau: Umschalten auf der offenen Ansicht */
    await setQ(0);await pg.evaluate(()=>goView('vGear'));await pg.waitForTimeout(400);
    const SW=await pg.evaluate(()=>{const t=document.querySelector('#igrid .tile');__ae.save.opt.q=2;syncQ();const same=t===document.querySelector('#igrid .tile');
      const ip=document.querySelector('#igrid .tile.ipr');return{same,ip:ip?getComputedStyle(ip).boxShadow:'',enter:getComputedStyle(document.getElementById('vGear')).animationName}});
    ok(SW.same&&glowFree(SW.ip),T+' Sparsam wirkt sofort ohne Neuaufbau (Prestige-Kachel ohne Leuchten)');
    await pg.close()}
  /* reduzierte Bewegung (Hoch): Ergebnis-Karten ohne laufende Animation, auch Prestige-Stufen */
  {const pg=await(await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:1,reducedMotion:'reduce'})).newPage();pg.on('pageerror',e=>errs.push('rm: '+e.message));
    await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(1800);await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(300);
    const rm=await pg.evaluate(async t=>{const S=__ae.save;S.tut=Object.assign(S.tut||{},t);S.opt.q=0;S.opt.qMan=1;syncQ();S.gems=500;closeModal();goView('vSummon');await new Promise(r=>setTimeout(r,300));
      summon(10);await new Promise(r=>setTimeout(r,200));gateFinish();await new Promise(r=>setTimeout(r,400));const sh=document.getElementById('sheet');
      [...sh.querySelectorAll('.pull')].forEach((p,i)=>p.classList.add('r'+(10+i)));await new Promise(r=>setTimeout(r,100));
      return document.getAnimations().filter(a=>a.playState==='running'&&a.effect&&a.effect.target&&sh.contains(a.effect.target)).map(a=>a.animationName)},TUT);
    ok(rm.length===0,'reduzierte Bewegung: keine laufende Animation im Ergebnis (auch Stufe 10–19) '+JSON.stringify(rm.slice(0,4)));await pg.close()}
  ok(!errs.length,'keine Seitenfehler '+JSON.stringify(errs.slice(0,3)));
  await b.close();console.log(`UI-Paket D (mit Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})().catch(e=>{console.log('FEHLER im Browserteil:',e.message);process.exit(1)});
