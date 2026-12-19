/* Tests für das Übergangssystem (Musik- & Übergangssystem Block 1, CLAUDE.md §119):
   Regeln in transit.js (Art je Stimmungswechsel, Dauer aus AUD.fadeOf, 0 bei Sparsam und „weniger Bewegung“),
   Deckschicht #tx in transit.css (nur Deckkraft, nie antippbar), Haken in game.js (bgm, startBattle, Sieg/Niederlage) und meta.js (Jagd-/Weltboss-Ende).
   Ohne Port: Regeln, Quelltext, CSS, Ladereihenfolge, Leitplanken gegen 68e38bc.
   Mit Port (Playwright): 360×640 und 320×568, Hoch, Sparsam, Stumm und „weniger Bewegung“: Übergänge im echten Spiel,
   keine Eingabesperre, kein Flackern beim gleichen Ziel, Sparsam ohne Animation (auch sofort mitten im Übergang), keine Seitenfehler.
   Aufruf: node tests/uebergang.js <www-Ordner> [Port] */
const fs=require('fs'),path=require('path'),cp=require('child_process'),vm=require('vm');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3],BASE='68e38bc';
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8'),strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'');
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const ctx={console};vm.createContext(ctx);
for(const f of ['audioslots.js','transit.js'])vm.runInContext(rd(f).replace(/^const (AUD|TRX)=/m,'var $1='),ctx,{filename:f});
const {AUD,TRX}=ctx;

console.log('1) Regeln (transit.js)');
ok(TRX&&TRX.check().length===0,'Selbstprüfung leer '+JSON.stringify(TRX&&TRX.check()));
ok(Object.isFrozen(TRX)&&Object.isFrozen(TRX.KIND)&&Object.isFrozen(TRX.KIND.dark)&&Object.isFrozen(TRX.CFG),'Tabellen eingefroren');
ok(TRX.KINDS.join()==='none,dark,out,boss,win,lose','sechs Arten');
{const K=(a,b,s)=>TRX.kindOf(a,b,s);
  ok(K('menu','menu')==='none'&&K('battle','battle')==='none'&&K('boss','boss')==='none'&&K('jingle','jingle','victory')==='none','gleiche Stimmung: kein Übergang (kein Flackern)');
  ok(K(null,'menu')==='none','Spielstart: kein Übergang');
  ok(K('menu','battle')==='dark'&&K('jingle','battle')==='dark'&&K(null,'battle')==='dark','Menü/Sieg → Kampf: Abdunkeln');
  ok(K('menu','boss')==='boss'&&K('battle','boss')==='boss','Boss erscheint: Vorhang');
  ok(K('boss','battle')==='none','Boss-Welle vorbei: das Bild bleibt');
  ok(K('battle','jingle','victory')==='win'&&K('boss','jingle','victory')==='win'&&K('battle','jingle','defeat')==='lose','Sieg/Niederlage passend zum Jingle');
  ok(K('battle','menu')==='out'&&K('boss','menu')==='out'&&K('jingle','menu')==='out','Kampf/Sieg → Menü: aufhellen')}
{const D=(k,a,b,q,rm)=>TRX.dur(k,a,b,q||0,!!rm),E=(k,a,b)=>Math.round(Math.max(TRX.CFG.min,Math.min(TRX.CFG.max,AUD.fadeOf(a,b)*TRX.KIND[k].k))*100)/100;
  let cpl=1;for(const [k,a,b] of [['dark','menu','battle'],['out','battle','menu'],['out','jingle','menu'],['boss','battle','boss'],['win','battle','jingle'],['lose','battle','jingle'],['dark','jingle','battle']])
    if(Math.abs(D(k,a,b)-E(k,a,b))>.005)cpl=0;
  ok(cpl,'Dauer = Musik-Überblendung (AUD.fadeOf) × Anteil der Art, begrenzt');
  ok(D('boss','battle','boss')>D('dark','menu','battle')&&D('dark','menu','battle')>0,'zum Boss länger als zum Kampf (wie die Musik)');
  let all=1;for(const k of TRX.KINDS){const d=D(k,'menu','battle');if(d<0||d>TRX.CFG.max)all=0}ok(all,'Dauer nie über '+TRX.CFG.max+' s');
  let sp=1;for(const k of TRX.KINDS)for(const q of [2,3])if(D(k,'menu','battle',q)!==0||D(k,'battle','jingle',q)!==0)sp=0;ok(sp,'Sparsam (Stufe 2): Dauer 0, keine Deckschicht');
  let rm=1;for(const k of TRX.KINDS)if(D(k,'menu','battle',0,1)!==0)rm=0;ok(rm,'„weniger Bewegung“: Dauer 0');
  ok(D('none','menu','battle')===0&&D('xyz','menu','battle')===0,'none und Unbekanntes: nichts');
  ok(D('dark','menu','battle',1)===D('dark','menu','battle',0),'Mittel wie Hoch')}
{const src=strip(rd('transit.js'));
  ok(!/\b(document|window|localStorage|save\.|Date|Math\.random|setTimeout|setInterval|requestAnimationFrame|matchMedia|getComputedStyle)\b/.test(src),'transit.js rein: kein DOM, kein Spielstand, keine Uhr, kein Zufall');
  ok(!/\bnew\s+(Map|Set|WeakMap)\b/.test(src),'kein Zwischenspeicher')}

console.log('2) Deckschicht (transit.css)');
{const css=rd('transit.css'),c=strip(css).replace(/\s+/g,' ');
  ok(!/@keyframes/.test(c)&&!/animation\s*:\s*(?!none)/.test(c),'keine Keyframes, keine Animation (nur animation:none)');
  const tr=[...c.matchAll(/transition\s*:\s*([^;}]+)/g)].map(m=>m[1].replace(/var\([^)]*\)/g,'V').trim());
  ok(tr.length>0&&tr.every(t=>t==='none'||t.split(',').every(p=>/^\s*(opacity|visibility)\b/.test(p))),'Übergänge nur über Deckkraft und Sichtbarkeit '+JSON.stringify(tr));
  ok(/#app #tx\{[^}]*pointer-events:none/.test(c.replace(/ /g,'').replace(/#app#tx/g,'#app #tx')),'#tx nie antippbar (pointer-events:none)');
  ok(/#app #tx\{[^}]*position:absolute[^}]*inset:0[^}]*z-index:7/.test(c),'#tx deckt die App, unter Fenstern (8) und Geschichte (9)');
  ok(/#app\.qlo #tx\{display:none\}/.test(c)&&/#app\.qlo \.view\.enter\{animation:none\}/.test(c),'Sparsam: keine Deckschicht, Ansichten ohne Einblenden');
  ok(/@media \(prefers-reduced-motion:reduce\)\{#app #tx\{display:none\}/.test(c),'„weniger Bewegung“: keine Deckschicht');
  ok(/#app\.qlo #modal>\.sheet\{transition:none\}/.test(c),'Sparsam: Fenster ohne Einblenden');
  const sels=[];c.replace(/@starting-style\{|@media[^{]*\{/g,'').replace(/([^{}]+)\{[^}]*\}/g,(m,s)=>{sels.push(...s.split(',').map(x=>x.trim()).filter(Boolean));return ''});
  ok(sels.length>0&&sels.every(s=>/^#app[ .]/.test(s)),'jeder Selektor beginnt mit #app '+JSON.stringify(sels.filter(s=>!/^#app[ .]/.test(s))));
  ok(!/url\(/.test(c),'keine Bilder')}

console.log('3) Einbindung und Haken');
{const html=rd('index.html'),links=[...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map(m=>m[1]),scr=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1]);
  ok(links[links.length-1]==='uie.css'&&links.indexOf('transit.css')>links.indexOf('weltinsel.css')&&links.indexOf('weltinsel.css')>=0&&links.indexOf('transit.css')<links.length-1,'transit.css nach weltinsel.css, uie.css bleibt das letzte Stylesheet (später angehängte wie aegear.css dürfen dazwischen)');
  ok(scr.indexOf('transit.js')>scr.indexOf('audioslots.js')&&scr.indexOf('transit.js')>scr.indexOf('weltinsel.js')&&scr.indexOf('transit.js')<scr.indexOf('game.js'),'transit.js nach audioslots.js und weltinsel.js, vor game.js');
  ok((html.match(/id="tx"/g)||[]).length===1&&/<div id="tx" aria-hidden="true"><\/div>\s*<div class="story"/.test(html),'eine Deckschicht #tx vor der Geschichte, für Vorleser verborgen')}
{const G=rd('game.js'),M=rd('meta.js'),fn=(s,name)=>{const i=s.indexOf('function '+name+'(');if(i<0)return '';let d=0,j=s.indexOf('{',i);for(let k=j;k<s.length;k++){if(s[k]==='{')d++;else if(s[k]==='}'&&!--d)return s.slice(i,k+1)}return ''};
  const tx=['txRun','txScene','txEnter','jingle'].map(f=>fn(G,f)).join('\n');
  ok(['txRun','txScene','txEnter','jingle'].every(f=>fn(G,f)),'Haken txRun, txScene, txEnter, jingle in game.js');
  ok(!/\bawait\b|\bsetTimeout\b|\bsetInterval\b|requestAnimationFrame|offsetWidth|getBoundingClientRect/.test(tx),'Haken ohne await, Zeitgeber oder Layout-Messung (nie blockierend)');
  ok(/getComputedStyle\(t\)\.opacity/.test(fn(G,'txRun'))&&/TRX\.dur\(k,a,b,save\.opt\.q,/.test(fn(G,'txRun')),'Dauer aus TRX.dur mit Grafikstufe und „weniger Bewegung“');
  ok(/const sc=!B&&mScene\?mScene:AUD\.sceneOf\(o\);txScene\(sc\);Music\.want\(sc,/.test(fn(G,'bgm')),'bgm(): Übergang aus derselben Szene wie die Musik (auch für show() und Wellen)');
  ok(/txEnter\(!!d\.aeGate\);show\('vBattle'\)/.test(G),'startBattle: abdunkeln vor show(\'vBattle\'), beim Äther-Tor nicht');
  ok(/if\(q\)\{txQ=1;return\}/.test(fn(G,'txEnter'))&&/if\(txQ\)\{txQ=0;txM=m;return\}/.test(fn(G,'txScene')),'Äther-Tor: nächste Stimmung nur merken (der Riss ist der Übergang)');
  ok((G.match(/jingle\('victory'\)/g)||[]).length===2&&/if\(sd\.endModal\)return sd\.endModal\('lose'\);[^\n]*\n\s*jingle\('defeat'\)/.test(fn(G,'defeat'))&&!/jingle\(/.test(fn(G,'defeat').split('endModal')[0])&&!/Music\.want\('(victory|defeat)'\)/.test(G),'Sieg und Niederlage über jingle()');
  ok(!/Music\.want\((killed|'victory'|'defeat')/.test(M)&&(M.match(/\bjingle\(/g)||[]).length===3,'meta.js: Jagd-, Großjagd- und Weltboss-Ende über jingle()');
  ok((G.match(/\$\('tx'\)/g)||[]).length===1&&!/\$\('tx'\)|\btx(Run|Scene|Enter)\b|\bjingle\(/.test(fn(G,'drawBattle')+fn(G,'loop')+fn(G,'stepBattle')),'Deckschicht nur in txRun, nichts im Bild-Takt');
  const sh=fn(G,'show');ok(/classList\.add\('enter'\)/.test(sh)&&!/\btx/.test(sh),'show(): Einblenden der Ansicht wie bisher, Übergang über bgm()');
  ok(fn(G,'modal').indexOf('tx')<0&&!/closeModal=\(\)=>\{[^}]*tx/.test(G),'modal()/closeModal() unverändert (Einblenden nur über CSS)')}

console.log('4) Leitplanken gegen '+BASE);
{const ROOT=path.join(dir,'..'),git=a=>{try{return cp.execSync('git '+a,{cwd:ROOT,stdio:['ignore','pipe','ignore']}).toString()}catch(e){return null}};
  /* nur für diesen Patch: bis zum Commit, der tests/uebergang.js anlegt (vorher der Arbeitsstand), damit spätere Patches (Audio Block 2) diesen Test nicht brechen */
  const own=((git('log --diff-filter=A --format=%H -- tests/uebergang.js')||'').trim().split('\n').pop()||'').trim(),END=own?' '+own:'';
  const d=git('diff --name-only '+BASE+END+' -- www/guard.js www/img www/audio android tests/sim-unabhaengig.js www/music.js www/audioslots.js www/sfx2.js www/roster.js');
  if(d===null)ok(true,'kein git: Leitplanken übersprungen');
  else{ok(d.trim()==='','guard.js, www/img, www/audio, android/, sim-unabhaengig, music.js, audioslots.js, sfx2.js, roster.js unverändert '+JSON.stringify(d.trim().split('\n').filter(Boolean)));
    const css=(git('diff --name-only --diff-filter=MD '+BASE+END+' -- "www/*.css"')||'').split('\n').filter(Boolean);ok(!css.length,'bestehende Stylesheets unverändert '+JSON.stringify(css));
    const add=(git('diff -U0 '+BASE+END+' -- www')||'').split('\n').filter(l=>/^\+[^+]/.test(l)).join('\n')+(own?'':'\n'+rd('transit.js')+'\n'+rd('transit.css'));
    ok(!/save(\.\w+)+\s*(=[^=]|\+=|-=|\+\+)/.test(add),'keine Zuweisung an den Spielstand (kein neues Feld)');
    ok(!/\bnew\s+(Map|Set|WeakMap)\b/.test(add),'kein neuer Zwischenspeicher');
    ok(!/function (stepBattle|strike|hitFoe|enemyTurn|doArt|doUlt|startBattle|makeHeroes|stats|runTower|runHunt|runGiant|gainHero)\b/.test(add),'keine Kampf- oder Start-Funktion neu deklariert')}
  try{const g=fs.readFileSync(path.join(ROOT,'android','app','build.gradle'),'utf8');ok(/versionCode 95\b/.test(g)&&/versionName "3\.8\.1"/.test(g),'Android-Version unverändert (95 / 3.8.1)')}catch(e){ok(false,'build.gradle lesbar')}
  const md=fs.readFileSync(path.join(ROOT,'CLAUDE.md'),'utf8');ok(/## 119\./.test(md)&&/`transit\.js` nach `audioslots\.js` und `weltinsel\.js`, vor `game\.js`/.test(md),'CLAUDE.md: Abschnitt 119 und Ladereihenfolge');
  ok(/\suebergang[\s;]/.test(fs.readFileSync(path.join(ROOT,'tests','schnell.sh'),'utf8')),'Test steht in tests/schnell.sh')}

(async()=>{
if(PORT)try{console.log('5) Im Browser');
  const {chromium}=require('playwright');const b=await chromium.launch();
  const open=async(w,h,o)=>{const c=await b.newContext(Object.assign({viewport:{width:w,height:h},deviceScaleFactor:1},o||{}));const pg=await c.newPage();pg.errs=[];pg.on('pageerror',e=>pg.errs.push(String(e)));
    await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(900);await pg.evaluate(()=>{try{endStory()}catch(e){}});await pg.waitForTimeout(1200);
    await pg.evaluate(()=>{closeModal();save.tut=new Proxy({},{get:()=>1});for(let i=0;i<40;i++){save.seen['r'+i+'.in']=1;save.seen['r'+i+'.boss']=1}save.opt.auto=false;
      window.__tx=()=>{const t=document.getElementById('tx'),s=getComputedStyle(t);return{c:t.className,o:+s.opacity,v:s.visibility,d:s.display,m:txM}};
      window.__W=ms=>new Promise(r=>setTimeout(r,ms))});return pg};
  for(const [w,h] of [[360,640],[320,568]]){const T=w+'×'+h;
    /* --- Hoch --- */
    {const pg=await open(w,h);const K0=await pg.evaluate(()=>Object.keys(save).sort().join());
      const R=await pg.evaluate(async()=>{const o={};save.opt.q=0;save.opt.qMan=1;syncQ();goView('vTeam');o.m1=__tx();goView('vSummon');goView('vAdv');o.m2=__tx();
        /* gleiches Ziel: kein neues Einblenden, keine Deckschicht */
        const vt=document.getElementById('vTeam');goView('vTeam');await __W(80);const A0=vt.getAnimations();show('vTeam');show('vTeam');bgm();bgm();const A1=vt.getAnimations();o.same={neu:A1.filter(a=>A0.indexOf(a)<0).length,a0:A0.length,tx:__tx()};
        /* Kampf: abdunkeln, der Kampf hellt auf */
        startStage(1);o.b0=__tx();const r=document.getElementById('tx').getBoundingClientRect(),ap=document.getElementById('app').getBoundingClientRect();o.rect=[r.left-ap.left,r.top-ap.top,r.width-ap.width,r.height-ap.height];
        const x=innerWidth/2,y=innerHeight/2;o.hit=document.elementFromPoint(x,y)!==document.getElementById('tx');await __W(140);o.b1=__tx();return o});
      ok(!R.m1.c&&R.m1.v==='hidden'&&!R.m2.c,T+' Menü ↔ Menü: keine Deckschicht (wie bisher nur Einblenden) '+JSON.stringify(R.m1));
      ok(R.same.neu===0&&!R.same.tx.c,T+' gleiches Ziel (show/bgm mehrfach): kein neues Einblenden, keine Deckschicht '+JSON.stringify(R.same));
      ok(/\bfd\b/.test(R.b0.c)&&/\btdk\b/.test(R.b0.c)&&R.b0.o>.8&&R.b0.v==='visible'&&R.b0.m==='battle',T+' Kampfstart: Abdunkeln sofort sichtbar '+JSON.stringify(R.b0));
      ok(R.b1.o<R.b0.o&&R.b1.o>0,T+' … und hellt auf ('+R.b0.o+' → '+R.b1.o+')');
      ok(R.rect.every(v=>Math.abs(v)<1),T+' Deckschicht genau so groß wie die App '+JSON.stringify(R.rect));
      ok(R.hit,T+' Deckschicht fängt keine Berührung ab (elementFromPoint)');
      /* Eingabe während des Übergangs: Auto-Knopf mit echtem Klick */
      const au0=await pg.evaluate(async()=>{await __W(700);window.__kk=__tx();startStage(1);window.__kb=__tx();return save.opt.auto});let clk=1;try{await pg.click('#bAuto',{timeout:400})}catch(e){clk=0}
      const au1=await pg.evaluate(()=>({a:save.opt.auto,tx:__tx()}));ok(clk&&au1.a!==au0&&/\bfd\b/.test(au1.tx.c)&&au1.tx.v==='visible'&&au1.tx.o>0,T+' Eingabe mitten im Übergang erreicht den Knopf (keine Sperre) '+JSON.stringify(au1));
      await pg.evaluate(()=>{save.opt.auto=false});
      const KK=await pg.evaluate(()=>[__kk,__kb]);ok(KK[0].v==='hidden'&&KK[1].o>.8&&/\btdk\b/.test(KK[1].c),T+' Kampf → neuer Kampf (gleiche Stimmung): trotzdem abdunkeln (startBattle) '+JSON.stringify(KK));
      const R2=await pg.evaluate(async()=>{const o={};await __W(1100);o.end=__tx();
        /* Boss-Welle: Vorhang */
        let L=0;for(let s=PER;s<=PER*6;s+=PER){const d=stageData(s);if(d.waves.length>1&&d.waves[d.waves.length-1].some(f=>f&&f.boss)&&!d.waves[0].some(f=>f&&f.boss)){L=s;break}}o.L=L;
        if(L){startStage(L);o.bs0=__tx();await __W(700);wave=sd.waves.length-1;bgm();o.bs1=__tx();await __W(60);o.bs2=__tx();bgm();o.bs3=__tx();wave=0}
        /* Sieg: goldener Rand, danach zurück ins Menü: aufhellen */
        startStage(1);await __W(700);victory();o.v0=__tx();await __W(1600);o.modal=!document.getElementById('modal').hidden;o.v1=__tx();
        const bk=document.querySelector('#sheet [data-a="back"]');if(bk)bk.click();o.back=__tx();o.view=view;
        /* Niederlage */
        startStage(1);await __W(700);defeat();o.l0=__tx();closeModal();show('vAdv');await __W(900);o.idle=__tx();return o});
      ok(R2.end.v==='hidden'&&R2.end.o===0,T+' nach dem Übergang unsichtbar '+JSON.stringify(R2.end));
      ok(R2.L>0&&/\btdk\b/.test(R2.bs0.c)&&/\btbs\b/.test(R2.bs1.c)&&R2.bs1.o>.8&&R2.bs1.m==='boss'&&R2.bs3.c===R2.bs2.c&&R2.bs3.o<=R2.bs2.o,T+' Boss-Welle: kurzer Vorhang, erneutes bgm() startet ihn nicht neu '+JSON.stringify([R2.L,R2.bs1,R2.bs3]));
      ok(/\btwn\b/.test(R2.v0.c)&&R2.v0.o>.6&&R2.v0.m==='jingle'&&R2.v1.v==='hidden',T+' Sieg: goldener Rand zum Jingle, vor dem Fenster wieder weg '+JSON.stringify(R2.v0));
      ok(R2.modal&&/\btdk\b/.test(R2.back.c)&&R2.back.o>.5&&R2.back.m==='menu'&&R2.view!=='vBattle',T+' Zurück ins Menü: aufhellen '+JSON.stringify(R2.back));
      ok(/\btls\b/.test(R2.l0.c)&&R2.l0.o>.7,T+' Niederlage: dunkler Rand '+JSON.stringify(R2.l0));
      ok(R2.idle.v==='hidden',T+' im Leerlauf keine Deckschicht');
      /* Fenster: Einblenden nur beim Öffnen, nicht bei neuem Inhalt */
      const F=await pg.evaluate(async()=>{const sh=document.getElementById('sheet'),tr=()=>sh.getAnimations().filter(a=>a.playState==='running').length;closeModal();await __W(50);
        info('A','x');const o={open:tr()};await __W(250);o.after=tr();info('B','y');o.re=tr();closeModal();return o});
      ok(F.open>=1&&F.after===0&&F.re===0,T+' Fenster blendet beim Öffnen kurz ein, neuer Inhalt ohne erneutes Einblenden '+JSON.stringify(F));
      const K1=await pg.evaluate(()=>Object.keys(save).sort().join());ok(K0===K1,T+' Spielstand ohne neue Felder');
      /* Jagd-Niederlage mit neuem Rekord (Sieg-Jingle) und Äther-Tor (der Riss ist selbst der Übergang) */
      if(w===360){const H=await pg.evaluate(async()=>{const o={};closeModal();goView('vHunt');await __W(300);save.dun={d:today()};runHunt();await __W(1200);o.hunt=!!(sd&&sd.hunt);
          const b=foes.find(f=>f.boss);dmgDone=5000;if(b)b.hp=b.mhp*.8;for(const h of heroes){h.hp=0;h.dead=true}defeat();o.tx=__tx();o.want=Music.state().want;o.rec=/Rekord/.test(document.getElementById('sheet').textContent);closeModal();
          save.twr.best=6005;save.twr.ae={gate:1,k:{}};goView('vTower');await __W(1200);const c0=document.getElementById('tx').className;runTower(6000);o.ae={c0,tx:__tx(),aeG:sd.aeG,F:sd.twF};await __W(120);o.ae2=__tx();phase='end';return o});
        ok(H.hunt&&H.rec&&/\btwn\b/.test(H.tx.c)&&H.tx.o>.6&&H.want==='victory',T+' Jagd-Niederlage mit neuem Rekord: Sieg-Rand passend zum Sieg-Jingle '+JSON.stringify([H.tx,H.want,H.rec]));
        ok(H.ae.aeG===1&&H.ae.F>=6000&&H.ae.tx.c===H.ae.c0&&H.ae.tx.v==='hidden'&&H.ae2.v==='hidden'&&H.ae2.o===0,T+' Äther-Tor (Einstieg ab Etage 6000): kein Abdunkeln über dem Riss '+JSON.stringify(H.ae))}
      ok(!pg.errs.length,T+' Hoch: keine Seitenfehler '+JSON.stringify(pg.errs.slice(0,3)));await pg.close()}
    /* --- Sparsam: sofort, ohne Animation --- */
    {const pg=await open(w,h);
      const R=await pg.evaluate(async()=>{const o={};save.opt.q=0;save.opt.qMan=1;syncQ();startStage(1);o.run=__tx();save.opt.q=2;syncQ();o.cut=__tx();
        await __W(700);closeModal();goView('vTeam');const vt=document.getElementById('vTeam');o.enter=getComputedStyle(vt).animationName;o.va=vt.getAnimations().length;
        startStage(1);o.b=__tx();await __W(30);o.an=document.getAnimations().filter(a=>a.effect&&a.effect.target&&a.effect.target.id==='tx').length;victory();o.v=__tx();await __W(1600);
        const sh=document.getElementById('sheet');o.sh=sh.getAnimations().filter(a=>a.playState==='running').length;o.modal=!document.getElementById('modal').hidden;
        const bk=document.querySelector('#sheet [data-a="back"]');if(bk)bk.click();o.back=__tx();defeat();o.l=__tx();closeModal();info('S','x');o.sh2=sh.getAnimations().length;closeModal();
        return o});
      ok(/\bfd\b/.test(R.run.c)&&R.cut.d==='none',T+' Sparsam mitten im Übergang: Deckschicht sofort weg (ohne Neuaufbau)');
      ok(R.enter==='none'&&R.va===0,T+' Sparsam: Ansicht ohne Einblend-Animation');
      ok(R.b.d==='none'&&R.an===0&&R.v.d==='none'&&R.back.d==='none'&&R.l.d==='none'&&[R.b,R.v,R.back,R.l].every(x=>x.c===R.cut.c),T+' Sparsam: Kampf, Sieg, Rückweg, Niederlage ohne Deckschicht und ohne Animation '+JSON.stringify([R.b,R.an]));
      ok(R.modal&&R.sh===0&&R.sh2===0,T+' Sparsam: Fenster ohne Einblenden');
      ok(!pg.errs.length,T+' Sparsam: keine Seitenfehler '+JSON.stringify(pg.errs.slice(0,3)));await pg.close()}
    /* --- Stumm: Bild unabhängig vom Ton, keine Sperre --- */
    {const pg=await open(w,h);
      const R=await pg.evaluate(async()=>{const o={};save.opt.q=0;save.opt.qMan=1;syncQ();if(!Music.cfg.mute)Music.mute();sndMark();o.mute=!!Music.cfg.mute;
        startStage(1);o.b=__tx();o.hit=document.elementFromPoint(innerWidth/2,innerHeight/2)!==document.getElementById('tx');await __W(700);victory();o.v=__tx();await __W(1600);
        const bk=document.querySelector('#sheet [data-a="back"]');if(bk)bk.click();o.back=__tx();o.view=view;await __W(800);o.rest=__tx();Music.mute();sndMark();o.un=!Music.cfg.mute;bgm();o.after=__tx();o.an=document.getElementById('tx').getAnimations().length;return o});
      ok(R.mute&&/\btdk\b/.test(R.b.c)&&R.hit&&/\btwn\b/.test(R.v.c)&&R.back.m==='menu'&&R.view!=='vBattle',T+' Stumm: Übergänge laufen, nichts sperrt '+JSON.stringify(R.b));
      ok(R.un&&R.rest.v==='hidden'&&R.after.v==='hidden'&&R.after.o===0&&R.an===0,T+' Ton wieder an: kein zusätzlicher Übergang');
      ok(!pg.errs.length,T+' Stumm: keine Seitenfehler '+JSON.stringify(pg.errs.slice(0,3)));await pg.close()}}
  /* --- „weniger Bewegung“ (Hoch): keine Deckschicht, kein Einblenden --- */
  {const pg=await open(360,640,{reducedMotion:'reduce'});
    const R=await pg.evaluate(async()=>{save.opt.q=0;save.opt.qMan=1;syncQ();startStage(1);const o={b:__tx()};await __W(700);victory();o.v=__tx();o.an=document.getAnimations().filter(a=>a.effect&&a.effect.target&&a.effect.target.id==='tx').length;
      closeModal();goView('vTeam');o.enter=getComputedStyle(document.getElementById('vTeam')).animationName;return o});
    ok(R.b.d==='none'&&R.v.d==='none'&&!/\bgo\b|\bfd\b/.test(R.b.c)&&R.an===0&&R.enter==='none',' „weniger Bewegung“: keine Deckschicht, kein Einblenden '+JSON.stringify(R));
    ok(!pg.errs.length,'„weniger Bewegung“: keine Seitenfehler '+JSON.stringify(pg.errs.slice(0,3)));await pg.close()}
  await b.close()}catch(e){ok(false,'Browser: '+e.message)}
console.log(`Übergänge${PORT?' (mit Browser)':''}: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})();
