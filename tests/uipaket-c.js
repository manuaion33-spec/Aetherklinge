/* UI-Paket C (§103): Map-Ansichten Endloser Turm, Jagd, Arena, Event-Insel.
   Aufruf: node tests/uipaket-c.js <www> [Port] [Bilder-Ordner]
   Ohne Port: Einbindung (uic.css nach uib.css), reine Zustands-Helfer (TWV.seg, HTV.st, ARV.st, EVV.wkSt/islSt), Bausteine UIA.bdg/att in den Ansichten,
   CSS-Regeln (Präfixe, keine Animation, keine Bilder, Sparsam), Leitplanken gegen bd737ac (geänderte Dateien nur die vier Ansichten, index.html, uic.css;
   style.css, uia.css, homehd.css, uib.css, guard.js, www/img, sim-unabhaengig, Android unverändert, kein Map/Set, keine save.*-Zuweisung, Version 95, main).
   Mit Port (Playwright, 360×640 und 320×568): je Ansicht Badge und Leisten, nichts scrollt, Feld über der Navigation, nichts abgeschnitten, nichts überlappt,
   Badge als Reiter frei von Titeltext, Bild und Inhalt, gleiche Höhe vor und nach „erschöpft“ (kein Sprung), Grenzzustände (Äther-Turm, Herausforderung,
   gesperrte Insel, Arena 0/5), Sparsam sofort ohne Neuaufbau (kein Schein, kein Leuchten, keine laufende Animation; Badges, Leisten, Texte bleiben),
   keine Seitenfehler. Mit Bilder-Ordner werden Bildschirmfotos jeder Ansicht in Hoch und Sparsam abgelegt. */
const fs=require('fs'),path=require('path'),cp=require('child_process'),vm=require('vm');
const W=process.argv[2]||'www',PORT=process.argv[3],SHOT=process.argv[4];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(W,f),'utf8'),strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:'"`\\])\/\/.*$/gm,'$1');
const git=a=>{try{return cp.execSync('git '+a,{cwd:W,stdio:['ignore','pipe','ignore']}).toString()}catch(e){return null}};
const BASE='bd737ac';
const VIEWS=['vTower','vHunt','vArena','vEvent'];

/* ---------- 1) Einbindung ---------- */
const html=rd('index.html'),pos=s=>html.indexOf(s);
ok((html.match(/href="uic\.css"/g)||[]).length===1&&pos('href="uic.css"')>pos('href="uib.css"')&&pos('href="uib.css"')>0,'uic.css genau einmal eingebunden, nach uib.css');
const tw=strip(rd('towerview.js')),hu=strip(rd('huntview.js')),ar=strip(rd('arenaview.js')),ev=strip(rd('eventview.js'));
ok(/\$\{cpBar\(T\)\}<\/div>/.test(tw)&&/class="twcp" role="img" aria-label="Meilenstein/.test(tw)&&/UC\.bdg\('new','Abholbar'\)/.test(tw)&&/Belohnungen\$\{pm\?` \(\$\{pm\}\)`:''\}/.test(tw),'Turm: Meilenstein-Leiste im Ebenen-Schild, Badge „Abholbar“, Knopftext „Belohnungen (n)“ bleibt');
ok((hu.match(/class="huc( giant)? \$\{st\((B|G)\.left\)\[0\]\}"/g)||[]).length===2&&(hu.match(/\$\{bd\((B|G)\.left\)\}<\/b>/g)||[]).length===2&&(hu.match(/<small>\$\{at\((B|G)\.left,(B|G)\.tries\)\}\$\{(B|G)\.left\}\/\$\{(B|G)\.tries\} heute<\/small>/g)||[]).length===2,'Jagd: Zustand und Badge je Karte, Versuchs-Leiste im Knopf, Text „n/m heute“ bleibt');
ok(/class="arrk \$\{st\(A\.left\)\[0\]\}"/.test(ar)&&/U\.bdg\(\.\.\.st\(A\.left\)\)/.test(ar)&&/Belohnung heute \$\{A\.left\}\/\$\{A\.perDay\}\$\{U\?' '\+U\.att\(A\.left,A\.perDay\):''\}<\/span>/.test(ar),'Arena: Zustand und Badge der Tagesbelohnung, Leiste hinter „Belohnung heute n/5“ (zusammen ohne Umbruch)');
ok(/class="evwk \$\{W\.done\?'done':'go'\}"/.test(ev)&&/\$\{bd\(wkSt\(W\)\)\}<\/b>/.test(ev)&&/class="islrow \$\{S\[0\]\}"/.test(ev)&&/\$\{bd\(S\)\}<\/b>/.test(ev)&&/pb\(W\.c,W\.stages,'Stufen'\)/.test(ev)&&/pb\(I\.p,I\.N,'Etappen'\)/.test(ev)&&/UIA\.att\(left,MODES\.ISL\.perDay\)/.test(ev),'Event-Insel: Zustand und Badge je Karte, Fortschritts-Leisten inline, Tages-Leiste in der Fußzeile');
for(const [nm,src] of [['towerview',tw],['huntview',hu],['arenaview',ar],['eventview',ev]]){
  ok(!/requestAnimationFrame|setInterval|setTimeout|getContext|new (Map|Set|WeakMap|Image)\b|Math\.random|Date\.now/.test(src),nm+': kein Bild-Takt, kein Zeitgeber, kein Zwischenspeicher, kein Zufall, keine Uhr');
  ok(/typeof UIA!=='undefined'/.test(src),nm+': Bausteine nur mit typeof UIA (ohne uia.js bricht nichts)')}

/* ---------- 2) Reine Zustands-Helfer ---------- */
{const ctx={};vm.createContext(ctx);
  vm.runInContext(rd('tower.js')+';'+rd('towerview.js').replace("if(typeof document!=='undefined')TWV.init();",'')+';this.TW=TWV;this.TO=TOWER',ctx);
  const T=ctx.TW,TO=ctx.TO,mk=best=>Object.assign(TO.fresh?TO.fresh():{best:0,ms:{},tsp:0,dn:0,runs:0},{best,ms:{}});
  const s=b=>{const x=T.seg(mk(b));return[x.done,x.of,x.at].join()};
  ok(s(0)==='0,10,10'&&s(45)==='5,10,50'&&s(49)==='9,10,50'&&s(50)==='0,10,60'&&s(6005)==='5,10,6010','TWV.seg: Weg zum nächsten Meilenstein (0, 45, 49, 50, 6005)')}
{const load=(f,name)=>{const ctx={};vm.createContext(ctx);vm.runInContext(rd(f).replace(/if\(typeof document!=='undefined'\)\w+\.init\(\);/,'')+';this.V='+name,ctx);return ctx.V};
  const H=load('huntview.js','HTV'),A=load('arenaview.js','ARV'),E=load('eventview.js','EVV');
  ok(H.st(3).join()==='go,Bereit'&&H.st(1).join()==='go,Bereit'&&H.st(0).join()==='done,Erschöpft'&&H.st(-1).join()==='done,Erschöpft','HTV.st: Bereit / Erschöpft');
  ok(A.st(5).join()==='go,Belohnung offen'&&A.st(0).join()==='done,Belohnung erledigt','ARV.st: Belohnung offen / erledigt');
  ok(E.wkSt({done:false}).join()==='new,Läuft'&&E.wkSt({done:true}).join()==='win,Abgeschlossen','EVV.wkSt: Läuft / Abgeschlossen');
  const I=(done,can,left)=>E.islSt({done,can,left}).join();
  ok(I(false,true,5)==='go,Bereit'&&I(false,true,0)==='done,Heute erledigt'&&I(false,false,5)==='lock,Gesperrt'&&I(false,false,0)==='lock,Gesperrt'&&I(true,true,0)==='win,Abgeschlossen','EVV.islSt: Abgeschlossen vor Gesperrt vor Heute erledigt vor Bereit');
  const u={};vm.createContext(u);vm.runInContext(rd('uia.js')+';this.U=UIA',u);
  ok(['go','done','new','win','lock'].every(k=>u.U.BDG.includes(k)),'alle verwendeten Badge-Arten gibt es in UIA.BDG')}

/* ---------- 3) uic.css ---------- */
const C=strip(rd('uic.css'));const rules=[],kfs=[],meds=[];
(function walk(s){let i=0;while(i<s.length){const o=s.indexOf('{',i);if(o<0)break;const head=s.slice(i,o).trim();let d=1,j=o+1;for(;j<s.length&&d;j++){if(s[j]==='{')d++;else if(s[j]==='}')d--}
  const inner=s.slice(o+1,j-1);if(/^@media/.test(head)){meds.push(head);walk(inner)}else if(/^@keyframes/.test(head))kfs.push(head);else rules.push([head,inner]);i=j}})(C);
const sels=[].concat(...rules.map(([h])=>h.split(',').map(x=>x.trim())));
const PRE=['#vTower','#vHunt','#vArena','#vEvent','#app.qlo #vTower','#app.qlo #vHunt','#app.qlo #vArena','#app.qlo #vEvent'];
const badSel=sels.filter(s=>!PRE.some(p=>s===p||s.startsWith(p)&&/^[\s.#:\[(>,]/.test(s.slice(p.length))));
ok(rules.length>40&&!badSel.length,'uic.css: jeder Selektor beginnt mit einer der vier Ansichten ('+rules.length+' Regeln) '+JSON.stringify(badSel.slice(0,4)));
ok(!kfs.length&&!/animation|transition|url\(|filter:\s*(?!none)/.test(C),'uic.css: keine Keyframes, keine Animation, kein Übergang, keine Bilder, kein Filter-Leuchten');
const has=(re,b)=>rules.some(([h,d])=>h.split(',').some(x=>re.test(x.trim()))&&(!b||b.test(d)));
ok(has(/^#vHunt \.huc\.go$/,/box-shadow/)&&has(/^#app\.qlo #vHunt \.huc\.go$/,/box-shadow:none/)&&has(/^#app\.qlo #vEvent \.islrow\.go$/,/box-shadow:none/)&&has(/^#app\.qlo #vArena \.arrk\.go$/,/box-shadow:none/),'Sparsam: verfügbare Karten ohne Schein');
ok(has(/^#app\.qlo #vTower \.twae$/,/text-shadow:0 1px 0 #000/)&&has(/^#app\.qlo #vTower \.twlv b$/,/text-shadow:0 2px 0 #000/)&&has(/^#app\.qlo #vTower \.btn\.hot$/,/box-shadow:0 4px 0 #090b18/)&&has(/^#app\.qlo #vTower \.twlv$/,/box-shadow:none/),'Sparsam: Ebenen-Zahl ohne Leuchten, „Belohnungen“ ohne Schein');
ok(has(/^#vHunt \.huc b>\.ubdg$/,/position:absolute;top:-7px/)&&has(/^#vTower \[data-tv="ms"\]>\.ubdg$/),'Badge als Reiter über der Kante (keine zusätzliche Zeile)');
ok(meds.includes('@media(max-width:340px)')&&meds.includes('@media(max-height:600px)'),'eigene Regeln für 320 px Breite und 568 px Höhe');
ok(has(/^#vTower \.twcp$/,/height:5px/)&&has(/^#vEvent \.evpb$/,/width:44px;height:6px/),'Fortschritts-Leisten mit fester Größe');

/* ---------- 4) Leitplanken ---------- */
{const d=git('diff --name-only '+BASE+' -- . ../tests ../android ../tools');
  if(d!==null){const ch=d.trim().split('\n').filter(Boolean);
    const allowed=/^(www\/(index\.html|uic\.css|towerview\.js|huntview\.js|arenaview\.js|eventview\.js)|tests\/(uipaket-c\.js|schnell\.sh))$/;
    /* Datei-Liste nur für den eigenen Schritt (bis zum Commit von Paket C, baf4c98); spätere Pakete (D, §104) ändern andere Dateien */
    const own=git('diff --name-only '+BASE+' baf4c98 -- . ../tests ../android ../tools'),cho=own!==null?own.trim().split('\n').filter(Boolean):ch;
    ok(cho.every(f=>allowed.test(f)),'nur die vier Ansichten, index.html, uic.css und die Tests geändert (Paket C) '+JSON.stringify(cho.filter(f=>!allowed.test(f))));
    ok(!require('./lib/helfer').ohneFreigabe(ch).some(f=>/www\/(style|uia|homehd|uib)\.css$|www\/guard\.js$|www\/img\//.test(f)),'style.css, uia.css, homehd.css, uib.css, guard.js und www/img unverändert seit '+BASE);
    ok(!require('./lib/helfer').ohneFreigabe(ch).some(f=>/sim-unabhaengig|android\//.test(f)),'sim-unabhaengig und Android-Projekt unverändert');
    const add=(git('diff -U0 '+BASE+' -- .')||'').split('\n').filter(l=>/^\+[^+]/.test(l)).join('\n');
    ok(!/new (Map|Set|WeakMap)\b/.test(add),'kein neuer Zwischenspeicher (Map/Set)');
    ok(!/save(\.\w+)+\s*(=[^=]|\+=|-=|\+\+)/.test(add.replace(/^\+\s*save\.star-=b\.cost;m\.wc\[b\.key\]=b\.used;\s*(\/\*[^*]*\*\/)?\s*$/m,'')),   /* einzige Ausnahme: genau diese eine Zeile (Kauf im Sternenstaub-Laden, §112), höchstens mit Kommentar dahinter */
    'keine Zuweisung an den Spielstand in den Änderungen');
    ok(!/function (stepBattle|strike|hitFoe|enemyTurn|doArt|doUlt|runTower|runHunt|runGiant|runArena|runEvent|runIsland)\b/.test(add),'keine Änderung an Kampf- oder Start-Funktionen')}}
try{ok(/versionCode 95\b/.test(fs.readFileSync(path.join(W,'..','android','app','build.gradle'),'utf8')),'Android-Version unverändert (versionCode 95)')}catch(e){ok(false,'build.gradle lesbar')}
{const b=git('rev-parse main');if(b)ok(b.trim()===(git('rev-parse origin/main')||b).trim(),'main unverändert (lokal = origin/main)')}

if(!PORT){console.log(`UI-Paket C (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}

/* ===================== Browser ===================== */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();const errs=[];
  if(SHOT)fs.mkdirSync(SHOT,{recursive:true});
  try{for(const [VW,VH] of [[360,640],[320,568]]){const T=VW+'×'+VH+': ';
    const pg=await(await b.newContext({viewport:{width:VW,height:VH},deviceScaleFactor:1})).newPage();
    pg.on('pageerror',e=>errs.push(T+e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(T+'console: '+m.text())});
    await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(1800);await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);
    await pg.evaluate(()=>{const S=__ae.save;S.opt.q=0;S.opt.qMan=1;S.tut=Object.assign(S.tut||{},{tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1});
      S.cleared=120;for(const h of HEROES)if(!S.owned[h.id])gainHero(h,3);S.team=[0,4,8,12,25];S.twr.best=45;S.twr.ms={10:1};syncQ()});
    const shot=async nm=>{if(SHOT)await pg.screenshot({path:path.join(SHOT,`${VW}_${nm}.png`)})};
    await pg.addScriptTag({content:`window.__R=e=>{const r=e.getBoundingClientRect();return{l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width,h:r.height}};
      window.__ov=(a,c)=>a.l<c.r-1&&c.l<a.r-1&&a.t<c.b-1&&c.t<a.b-1;
      window.__clip=root=>[...root.querySelectorAll('b,small,em,span,button,i')].filter(e=>e.offsetParent&&getComputedStyle(e).overflow!=='visible'&&!e.matches('.twcp,.evpb')&&e.scrollWidth>e.clientWidth+1).map(e=>e.className||e.tagName);
      window.__txt=b=>{const t=[...b.childNodes].find(x=>x.nodeType===3&&x.textContent.trim());if(!t)return null;const r=document.createRange();r.selectNodeContents(t);const q=r.getBoundingClientRect();return{l:q.left,r:q.right,t:q.top,b:q.bottom}};
      /* Prüfung je Ansicht: Lage, Abschneiden, Überlappung der Badges mit allem außer dem eigenen Rahmen */
      window.__chk=v=>{const e=document.getElementById(v),bot=__R(e.querySelector('.twbot')),nav=__R(document.querySelector('.nav')),bad=[];
        for(const g of e.querySelectorAll('.ubdg')){if(!g.offsetParent)continue;const G=__R(g),host=g.closest('.huc,.arrk,.evwk,.islrow,button');
          if(G.l<0||G.r>innerWidth)bad.push('Rand');const tt=g.parentElement.tagName==='B'?__txt(g.parentElement):null;if(tt&&__ov(G,tt))bad.push('Titel '+g.textContent);
          for(const o of host.querySelectorAll('img,small,.hpick,.hms,.btn,.feat,.evpb,.ubatt'))if(o!==g&&!g.contains(o)&&__ov(G,__R(o)))bad.push(g.textContent+'→'+(o.className||o.tagName));
          for(const o of e.querySelectorAll('.huc,.arrk,.evwk,.islrow,.twprev,.twrow .btn,.twstart .btn,.twgo'))if(o!==host&&!o.contains(g)&&__ov(G,__R(o)))bad.push(g.textContent+'⇢'+(o.className||o.tagName))}
        let mb=0;for(const x of e.querySelectorAll('.twbot *'))if(x.offsetParent)mb=Math.max(mb,__R(x).b);
        return{scroll:e.scrollHeight-e.clientHeight,bot:bot.b,mb,nav:nav.t,clip:__clip(e),bad,bdg:[...e.querySelectorAll('.ubdg')].map(x=>x.textContent),att:e.querySelectorAll('.ubatt').length,
          small:[...e.querySelectorAll('.twbot .btn')].filter(x=>x.offsetParent&&__R(x).h<43.5).map(x=>x.textContent.trim().slice(0,14))}};
      window.__glow=v=>[...document.getElementById(v).querySelectorAll('.huc.go,.arrk.go,.evwk.go,.islrow.go,.twlv,.btn.hot')].some(x=>/255, 204, 77|255, 211, 74/.test(getComputedStyle(x).boxShadow));
      window.__anims=v=>document.getAnimations().filter(a=>a.effect&&a.effect.target&&document.getElementById(v).contains(a.effect.target)&&a.playState==='running').length;`});
    const view=async(v,q)=>{await pg.evaluate(([v,q])=>{closeModal();__ae.save.opt.q=q;syncQ();goView(v)},[v,q]);await pg.waitForTimeout(700)};
    const base=(v,c,lab)=>{
      ok(c.scroll<=1&&c.bot<=c.nav+1&&c.mb<=c.nav+1,T+lab+': passt ohne Scrollen, Feld über der Navigation (Überhang '+c.scroll+' px, Feld '+Math.round(c.bot)+' / Nav '+Math.round(c.nav)+')');
      ok(!c.clip.length,T+lab+': nichts abgeschnitten '+JSON.stringify(c.clip));
      ok(!c.bad.length,T+lab+': Badges frei von Titel, Bild, Inhalt und Nachbarkarten '+JSON.stringify(c.bad));
      ok(!c.small.length,T+lab+': alle Knöpfe mindestens 44 px hoch '+JSON.stringify(c.small))};

    /* ---- je Ansicht in Hoch: Inhalt und Lage ---- */
    for(const v of VIEWS){await view(v,0);await shot(v+'_hoch');const c=await pg.evaluate(v=>__chk(v),v);base(v,c,v);
      if(v==='vTower')ok(c.bdg.join()==='Abholbar'&&await pg.evaluate(()=>{const s=document.querySelector('#vTower .twcp s');return s&&s.style.width==='50%'&&/Meilenstein Etage 50: 5 von 10 Etagen/.test(s.parentElement.getAttribute('aria-label'))&&/Belohnungen \(3\)/.test(document.getElementById('vTower').innerText)}),T+'Turm: „Abholbar“, Meilenstein-Leiste 5/10 bis Etage 50, Knopf „Belohnungen (3)“');
      if(v==='vHunt')ok(c.bdg.join()==='Bereit,Bereit'&&c.att===2&&await pg.evaluate(()=>/3\/3 heute/.test(document.getElementById('vHunt').innerText)&&document.querySelectorAll('#vHunt .huc.go').length===2),T+'Jagd: beide Karten „Bereit“, Versuchs-Leisten, „3/3 heute“');
      if(v==='vArena')ok(c.bdg.join()==='Belohnung offen'&&c.att===1&&await pg.evaluate(()=>/Belohnung heute 5\/5/.test(document.getElementById('vArena').innerText)&&__R(document.querySelector('#vArena .arrw')).h<20),T+'Arena: „Belohnung offen“, Leiste mit „Belohnung heute 5/5“ in einer Zeile');
      if(v==='vEvent')ok(c.bdg.join()==='Läuft,Bereit,Bereit'&&c.att===1&&await pg.evaluate(()=>document.querySelectorAll('#vEvent .evpb').length===3&&/Heute noch 5\/5 Inselkämpfe/.test(document.getElementById('vEvent').innerText)),T+'Event-Insel: „Läuft“, Inseln „Bereit“, drei Fortschritts-Leisten, Tages-Leiste');
      ok(await pg.evaluate(v=>__glow(v),v),T+v+' Hoch: verfügbare Karte bzw. Schild mit leichtem Schein')}

    /* ---- Erschöpft: gleiche Höhe (kein Sprung), Badge wechselt, Text bleibt lesbar ---- */
    for(const [v,k,cnt,sel] of [['vHunt','hunt',3,'#vHunt .huc'],['vArena','arena',5,'#vArena .arrk'],['vEvent','isl',5,'#vEvent .islrow']]){
      await view(v,0);const h0=await pg.evaluate(s=>[...document.querySelectorAll(s)].map(x=>__R(x).h),sel);
      await pg.evaluate(([v,k,cnt])=>{for(let i=0;i<cnt;i++)useDay(k);show(v)},[v,k,cnt]);await pg.waitForTimeout(150);
      const r=await pg.evaluate(([v,s])=>({h:[...document.querySelectorAll(s)].map(x=>__R(x).h),c:__chk(v),cls:document.querySelector(s).className}),[v,sel]);
      ok(r.h[0]&&Math.abs(r.h[0]-h0[0])<.6&&/done/.test(r.cls),T+v+' erschöpft: Zustand „done“, gleiche Höhe ('+h0[0].toFixed(1)+' → '+r.h[0].toFixed(1)+')');
      if(v==='vHunt')ok(await pg.evaluate(()=>{const s=getComputedStyle(document.querySelector('#vHunt [data-hv="hunt"] small')).color;return s==='rgb(184, 176, 216)'}),T+'Jagd erschöpft: „0/3 heute“ am gesperrten Knopf hell und lesbar');
      ok(r.c.bdg.includes(v==='vHunt'?'Erschöpft':v==='vArena'?'Belohnung erledigt':'Heute erledigt'),T+v+' erschöpft: Badge '+r.c.bdg.join());
      base(v,r.c,v+' erschöpft');await shot(v+'_leer')}

    /* ---- Grenzzustände ---- */
    await pg.evaluate(()=>{__ae.save.dun={d:today()};__ae.save.hunt.sel=HUNT_SB[0][1];__ae.save.hunt.best=[{s:1234567,t:0}];__ae.save.gh=Object.assign(ghState(),{best:7654321})});
    await view('vHunt',0);base('vHunt',await pg.evaluate(()=>__chk('vHunt')),'Jagd mit Herausforderung und Bestwerten');
    await pg.evaluate(()=>{const S=__ae.save;S.isl={};for(const I of MODES.islOpen(weekNo()))S.isl[I.k]=9});await view('vEvent',0);
    {const c=await pg.evaluate(()=>__chk('vEvent'));base('vEvent',c,'Event-Insel gesperrt');ok(c.bdg.includes('Gesperrt'),T+'Event-Insel: gesperrte Insel „Gesperrt“ ('+c.bdg.join()+')');await shot('vEvent_gesperrt');await pg.evaluate(()=>{__ae.save.isl={}})}
    await pg.evaluate(()=>{__ae.save.cleared=120});
    /* Turm in allen Lagen: kurz vor dem Äther („✦ Äther in n Etagen“), Äther-Tor, mit vier Buffs, sehr hohe Ebenen */
    for(const [best,buf] of [[5995,{}],[5999,{}],[6003,{gold:100,aether:35,glimmer:75,wut:25}],[6009,{}],[12344,{}],[6099999,{}]]){
      await pg.evaluate(([best,buf])=>{const n0=Date.now(),B={};for(const k in buf)B[k]={p:buf[k],u:n0+600000};const T=__ae.save.twr;T.best=best;T.ms={};T.buf=B},[best,buf]);await view('vTower',0);
      base('vTower',await pg.evaluate(()=>__chk('vTower')),'Turm (Bestwert '+best+', '+Object.keys(buf).length+' Buffs)')}
    await pg.evaluate(()=>{const T=__ae.save.twr;T.best=45;T.ms={10:1};T.buf={}});
    if(await pg.evaluate(()=>typeof AETH!=='undefined')){await pg.evaluate(()=>{__ae.save.twr.best=6004;__ae.save.twr.ms={}});await view('vTower',0);
      const c=await pg.evaluate(()=>__chk('vTower'));base('vTower',c,'Äther-Turm');
      ok(await pg.evaluate(()=>document.getElementById('vTower').classList.contains('ae')&&/124, 243, 255|223, 252, 255/.test(getComputedStyle(document.querySelector('#vTower .twbot')).backgroundImage)),T+'Äther-Turm: Feld behält die Äther-Fassung');await shot('vTower_aether');
      await pg.evaluate(()=>{__ae.save.twr.best=45;__ae.save.twr.ms={10:1}})}

    /* ---- Sparsam sofort (ohne Neuaufbau) ---- */
    for(const v of VIEWS){await view(v,0);const html0=await pg.evaluate(v=>document.getElementById(v).querySelector('.twbot').innerHTML,v);
      await pg.evaluate(()=>{__ae.save.opt.q=2;syncQ()});await pg.waitForTimeout(60);
      const r=await pg.evaluate(v=>({same:document.getElementById(v).querySelector('.twbot').innerHTML,glow:__glow(v),an:__anims(v),c:__chk(v),
        ts:getComputedStyle(document.querySelector('#vTower .twlv b')).textShadow,bs:[...document.getElementById(v).querySelectorAll('.huc.go,.arrk.go,.evwk.go,.islrow.go')].map(x=>getComputedStyle(x).boxShadow)}),v);
      ok(r.same===html0,T+v+' Sparsam: kein Neuaufbau nötig');
      ok(!r.glow&&r.bs.every(s=>s==='none')&&r.an===0&&(v!=='vTower'||!/207, 90/.test(r.ts)),T+v+' Sparsam sofort: kein Schein, kein Leuchten, keine laufende Animation');
      ok(r.c.bdg.length>0&&(v==='vTower'||r.c.att>0)&&!r.c.clip.length&&r.c.scroll<=1,T+v+' Sparsam: Badges, Leisten und Texte bleiben, Lage unverändert');
      await shot(v+'_sparsam');await pg.evaluate(()=>{__ae.save.opt.q=0;syncQ()})}
    await pg.close()}
  }catch(e){ok(false,'Ablauf: '+e.message)}
  ok(!errs.length,'keine Seitenfehler '+JSON.stringify(errs.slice(0,3)));
  await b.close();console.log(`UI-Paket C: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})();
