/* Tests für die 5er-Team-Vorschau und die schmalen Spangen im Startmenü (ab Patch 4.64, CLAUDE.md §115).
   Ohne Port: Einbindung (Markup, home5.css nach bonds.css vor uie.css), Regeln in home5.css (nur #vHome, keine Animation/Bilder/Filter),
   Quelltext (homeTeam nur in renderHome, nie im Bild, nutzt tileImg/roTag/lazyPortraits/BNDV.mini, schreibt nichts), Leitplanken gegen 5167755.
   Mit Port (Playwright): 360×640, 320×568, 280×520 je in Hoch und Sparsam: Spange, Teamzeile und Ereigniszeile über der Navigation, nichts überlappt,
   nichts abgeschnitten, Tippflächen ≥ 44 px, Bühne hoch genug, Medaillons mit Stufe/Rolle/Element/Anführer, Resonanz wie in der Team-Zeile,
   leere Plätze, Antippen → Team bzw. Band-Fenster, keine Animation, kein Neubau je Bild, kein neues Sprite, alle Regionen und langer Titel.
   Aufruf: node tests/teamvorschau.js <www-Ordner> [Port] */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3],BASE='5167755';
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8'),strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'');
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const html=rd('index.html'),M=rd('meta.js'),BV=rd('bondview.js'),C=strip(rd('home5.css'));

console.log('1) Einbindung');
{const L=[...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map(m=>m[1]);
 ok(L.filter(x=>x==='home5.css').length===1&&L.indexOf('home5.css')>L.indexOf('bonds.css')&&L[L.length-1]==='uie.css','home5.css einmal, nach bonds.css, uie.css bleibt das letzte ('+L.join(', ')+')')}
ok(/<div class="hprof" id="hProf"><\/div>\s*<div class="hteam" id="hTeam" role="group" aria-label="Aktives Team"><\/div>\s*<button class="hban" id="hBan"/.test(html),'Markup: Top-Spange, Teamzeile, Ereigniszeile in dieser Reihenfolge');

console.log('2) home5.css');
{const rules=[...C.matchAll(/([^{}]+)\{[^{}]*\}/g)].map(m=>m[1].trim()).filter(s=>!/^@/.test(s));
 const sels=[].concat(...rules.map(r=>r.replace(/^@media[^{]*\{/,'').split(',').map(x=>x.trim())));
 const badS=sels.filter(s=>!/^(#app\.qlo )?#vHome\b/.test(s));
 ok(rules.length>=25&&!badS.length,'jeder Selektor beginnt mit #vHome oder #app.qlo #vHome ('+rules.length+' Regeln) '+JSON.stringify(badS.slice(0,3)))}
ok(!/@keyframes|animation|transition|url\(|filter\s*:|backdrop/.test(C),'keine Keyframes, keine Animation, kein Übergang, keine Bilder, kein Filter');
ok(/grid-template-areas:"prof prof prof" "team team team" "ban ban ban" "rl \. rr"/.test(C)&&/max-height:480px[^}]*"prof prof" "team team" "ban ban" "rl rr"/.test(C),'Raster: Spange, Team, Ereigniszeile vor den Schnellknöpfen (auch im Querformat)');
ok(/#app\.qlo #vHome #hProf,#app\.qlo #vHome \.htmb,#app\.qlo #vHome \.htbd,#app\.qlo #vHome #hBan\{box-shadow:none\}/.test(C),'Sparsam: Spangen ohne Schatten');
ok(/#vHome #hBan\{[^}]*border-left:2px/.test(C)&&!/#vHome #hBan\{[^}]*#4a1238/.test(C),'Ereigniszeile ohne den magentafarbenen Balken');

console.log('3) Quelltext');
{const f=(M.match(/function homeTeam\(\)\{[\s\S]*?\n(?=function renderHome)/)||[''])[0];
 ok(f.length>200,'homeTeam vorhanden');
 ok(/tileImg\(h\)/.test(f)&&/roTag\(h\)/.test(f)&&/lazyPortraits\(el\)/.test(f)&&/BNDV\.mini\(\)/.test(f)&&/ABIL\.leaderId\(T\)/.test(f)&&/effR\(h\)/.test(f)&&/teamPower\(\)/.test(f),'nutzt tileImg, roTag, lazyPortraits, BNDV.mini, ABIL.leaderId, effR, teamPower (keine eigene Rechnung)');
 ok(!/save(\.\w+)+\s*(=[^=]|\+=|-=|\+\+)|new (Map|Set|WeakMap)|portraitURL\(|drawHero|setInterval|setTimeout/.test(f),'homeTeam schreibt nichts, kein Zwischenspeicher, kein Zeichnen, kein Zeitgeber');
 ok((M.match(/homeTeam\(\)/g)||[]).length===2&&/<\/div><\/div>`;homeTeam\(\);/.test(M),'homeTeam wird nur in renderHome aufgerufen');
 const dh=(M.match(/function drawHome\(dt\)\{[\s\S]*?\n(?=function drawHomeBase)/)||[''])[0];ok(dh&&!/homeTeam|hTeam|innerHTML/.test(dh),'nichts davon im Bild (drawHome)')}
ok(/function mini\(\)\{const P=bondPlan\(save\.team\),B=BONDS\.badges\(P\);/.test(BV)&&/function bar\(\)\{const b=\$\('bndB'\);if\(!b\)return;const P=bondPlan\(save\.team\),B=BONDS\.badges\(P\);/.test(BV),'Resonanz-Signal aus denselben Abzeichen wie die Team-Zeile (bondPlan + BONDS.badges)');
ok(/Object\.freeze\(\{bar,mini,line,open\}\)/.test(BV)&&/from==='home'\?'<button class="btn alt" type="button" data-a="team">Zum Team<\/button>'/.test(BV),'Band-Fenster aus dem Startmenü mit „Zum Team“');
ok(/\$\('hTeam'\)\.addEventListener\('click',e=>\{const b=e\.target\.closest\('\[data-ht\]'\);[^\n]*BNDV\.open\('home'\);else goView\('vTeam'\)\}\);/.test(M),'Antippen: Band-Signal → Band-Fenster, Medaillons → Team');
ok(/M\.T=bb\.offsetTop\+bb\.offsetHeight/.test(M),'Bühne beginnt weiter unter der Ereigniszeile (homeMeasure unverändert)');

console.log('4) Leitplanken');
{let s='?';try{const R=path.join(dir,'..'),o={cwd:R,encoding:'utf8'},F=' -- www/img www/guard.js android tests/sim-unabhaengig.js www/style.css www/uia.css www/homehd.css www/uib.css www/uic.css www/uid.css www/audio.css www/login.css www/shop.css www/bonds.css www/uie.css';
   s=cp.execSync('git status --porcelain'+F,o)+cp.execSync('git diff --name-only '+BASE+' HEAD'+F,o)}catch(e){s='?'}s=require('./lib/helfer').ohneFreigabe(s);
 ok(s==='','android/, guard.js, www/img, sim-unabhaengig und alle bestehenden Stylesheets unverändert gegenüber '+BASE+' '+JSON.stringify(s))}
{let a='';try{a=cp.execSync('git show '+BASE+':android/app/build.gradle',{cwd:path.join(dir,'..'),encoding:'utf8'})}catch(e){}
 let g='';try{g=fs.readFileSync(path.join(dir,'..','android/app/build.gradle'),'utf8')}catch(e){}ok(/versionCode 95\b/.test(g)&&/versionName "3\.8\.1"/.test(g)&&(!a||a===g),'Android: versionCode 95, versionName 3.8.1')}
ok(!/\b(save\.\w+)\s*=\s*[^=]/.test((M.match(/function homeTeam[\s\S]*?\n(?=function renderHome)/)||[''])[0]),'kein neues Spielstand-Feld');

if(!PORT){console.log(`Team-Vorschau: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}

/* ==================== Browser ==================== */
(async()=>{const {chromium}=require('playwright');const br=await chromium.launch();const errs=[];
  const rect='(e=>{if(!e)return null;const r=e.getBoundingClientRect();return{l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width,h:r.height}})';
  const over=(a,c)=>a&&c&&a.l<c.r-1&&c.l<a.r-1&&a.t<c.b-1&&c.t<a.b-1;
  const STAGE={'360x640':220,'320x568':150,'280x520':100};
  /* Text gegen seinen Kasten (Textbereich, nicht Elementkasten): auch waagrecht und senkrecht im Fortschrittsbalken (overflow:hidden) */
  const TXT=`(()=>{const out=[];const chk=(sel,box)=>{for(const e of document.querySelectorAll(sel)){const c=e.closest(box);if(!c)continue;const cb=c.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(e);
    for(const q of r.getClientRects()){if(q.width<1)continue;if(q.left<cb.left-1.5||q.right>cb.right+1.5||q.top<cb.top-1.5||q.bottom>cb.bottom+1.5){out.push(e.textContent.trim().slice(0,32));break}}}};
    chk('#hProf .hmp1 b','#hProf');chk('#hProf .hmbar em','.hmbar');chk('#hTeam .htbd b,#hTeam .htbd i','.htbd');chk('#hTeam .htm em','.htmb');chk('#hBan','#hBan');return out})()`;
  async function open(w,h){const cx=await br.newContext({viewport:{width:w,height:h}});const pg=await cx.newPage();pg.on('pageerror',e=>errs.push(w+'x'+h+': '+e.message));
    await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(1800);await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);return{cx,pg}}
  const prep=(pg,q,team)=>pg.evaluate(([q,team])=>{for(let i=0;i<4;i++)try{closeModal()}catch(e){}const S=__ae.save;S.cleared=87;S.opt.q=q;S.opt.qMan=1;S.title=null;
    S.tut=Object.assign(S.tut||{},{tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1});
    S.seen=S.seen||{};for(let r=0;r<REGIONS.length;r++){S.seen['r'+r+'.in']=1;S.seen['r'+r+'.boss']=1}
    for(const [id,t] of [[0,10],[12,6],[16,14],[20,6],[24,6],[2,6],[46,17]])if(!S.owned[id])gainHero(HEROES[id],t);
    S.team=team.slice();if(typeof syncQ==='function')syncQ();show('vHome')},[q,team]);
  const measure=pg=>pg.evaluate(([rect,TXT])=>{const R=eval(rect),q=s=>[...document.querySelectorAll(s)].map(R),nav=document.querySelector('.nav').getBoundingClientRect();
    const tm=document.getElementById('hTeam');
    const clip=eval(TXT);
    const tr=tm.getBoundingClientRect(),inT=[...tm.querySelectorAll('.htm,.htm0,.htm em,.htm .ubro,.htbd b,.htbd i')].filter(e=>{const r=e.getBoundingClientRect();return r.left<tr.left-.5||r.right>tr.right+.5||r.top<tr.top-.5||r.bottom>tr.bottom+.5}).length;
    const meds=[...tm.querySelectorAll('.htm')].map(e=>({em:e.querySelector('em').textContent,ro:(e.querySelector('.ubro')||{dataset:{}}).dataset.ro,ec:e.style.getPropertyValue('--ec'),ld:e.classList.contains('ld'),img:!!e.querySelector('img')&&!/^data:image\/gif/.test(e.querySelector('img').src)}));
    const vh=document.getElementById('vHome'),anim=document.getAnimations().filter(a=>a.effect&&a.effect.target&&vh.contains(a.effect.target)&&a.playState==='running');
    return{prof:R(document.getElementById('hProf')),team:R(tm),tb:R(tm.querySelector('.htmb')),bd:R(tm.querySelector('.htbd')),ban:R(document.getElementById('hBan')),next:R(document.getElementById('hNext')),
      hb:q('#vHome .hbtn'),qb:q('#vHome .qb'),navT:nav.top,W:innerWidth,sw:document.documentElement.scrollWidth,clip,inT,meds,empty:tm.querySelectorAll('.htm0').length,
      hbr:tm.querySelectorAll('.hbr').length,hbb:(tm.querySelector('.hbb')||{}).textContent||'',stage:HHS.B-HHS.T,ok:HHS.ok,anim:anim.length,
      lab:[tm.querySelector('.htmb').getAttribute('aria-label'),tm.querySelector('.htbd').getAttribute('aria-label')],power:tm.querySelector('.htbd b').textContent}},[rect,TXT]);
  const want=(pg,team)=>pg.evaluate(team=>{const S=__ae.save,P=bondPlan(S.team),B=BONDS.badges(P),ld=ABIL.leaderId(S.team);
    return{meds:team.filter(id=>id!=null&&S.owned[id]).map(id=>{const h=HEROES[id];return{em:effR(h)+'★',ro:roKey(h),ec:ELEM[h.el].c,ld:id===ld}}),res:B.res.length,bands:B.bands,power:fmtC(teamPower())}},team);
  try{
  const T5=[0,12,16,20,24];
  for(const [w,h] of [[360,640],[320,568],[280,520]])for(const q of [0,2]){const {cx,pg}=await open(w,h),tag=w+'x'+h+(q?' Sparsam':' Hoch');
    await prep(pg,q,T5);await pg.waitForTimeout(700);const L=await measure(pg),Wt=await want(pg,T5);
    const all=[L.prof,L.team,L.ban,L.next,...L.hb,...L.qb];
    ok(all.every(x=>x&&x.t>=0&&x.b<=L.navT+1&&x.l>=0&&x.r<=L.W+.5)&&L.sw<=L.W,tag+': Spange, Teamzeile, Ereigniszeile, Weiter und alle Knöpfe über der Navigation, kein waagrechtes Überlaufen');
    let ov=0;for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)if(over(all[i],all[j]))ov++;ok(ov===0,tag+': nichts überlappt ('+ov+')');
    ok(L.prof.h<=48&&L.prof.t<L.team.t&&L.team.b<=L.ban.t,tag+': Top-Spange schmal ('+Math.round(L.prof.h)+' px ≤ 48, vorher 72–89), Teamzeile zwischen Spange und Ereigniszeile');
    ok(L.tb.h>=44&&L.tb.w>=44&&L.bd.h>=44&&L.bd.w>=44&&L.ban.h>=44,tag+': Tippflächen ≥ 44 px (Team '+Math.round(L.tb.w)+'×'+Math.round(L.tb.h)+', Band '+Math.round(L.bd.w)+'×'+Math.round(L.bd.h)+')');
    ok(L.clip.length===0&&L.inT===0,tag+': jeder Text in seinem Kasten (Titel, Fortschritt im Balken, Teamstärke, Signal, Stufen, Ereigniszeile), Abzeichen in der Teamzeile '+JSON.stringify([L.clip,L.inT]));
    ok(L.stage>=STAGE[w+'x'+h]&&L.ok===1,tag+': Bühne '+Math.round(L.stage)+' px ≥ '+STAGE[w+'x'+h]+', Held steht');
    ok(L.meds.length===5&&L.empty===0&&L.meds.every((m,i)=>m.img&&m.em===Wt.meds[i].em&&m.ro===Wt.meds[i].ro&&m.ec===Wt.meds[i].ec&&m.ld===Wt.meds[i].ld)&&L.meds.filter(m=>m.ld).length===1,tag+': 5 Medaillons mit geladenem Porträt, Stufe, Rollen-Stein, Element-Ring, genau ein Anführer '+JSON.stringify(L.meds.map(m=>m.em)));
    ok(L.hbr===Wt.res&&(Wt.bands?L.hbb==='🔗'+Wt.bands:L.hbb==='')&&L.power==='⚔ '+Wt.power,tag+': Resonanz/Band wie in der Team-Zeile ('+L.hbr+' Resonanzen, '+(L.hbb||'kein Band')+', '+L.power+')');
    ok(/Team 5 von 5: .*Anführer/.test(L.lab[0])&&/Teamstärke .*Resonanz und Seelenband: /.test(L.lab[1]),tag+': Vorlesetexte');
    ok(L.anim===0||!q,tag+': '+(q?'Sparsam: keine laufende Animation im Startmenü ('+L.anim+')':'Hoch'));
    if(!q){const a=await pg.evaluate(()=>document.getAnimations().filter(x=>x.effect&&x.effect.target&&document.getElementById('hTeam').contains(x.effect.target)).length);ok(a===0,tag+': Teamzeile ohne Animation')}
    {const r=await pg.evaluate(TXT=>{const b=document.querySelector('#hTeam .htbd'),o=b.innerHTML;b.querySelector('b').textContent='⚔ '+fmtC(999.4e9);
       b.querySelector('span').innerHTML='<i class="hbr" style="--fc:#f84">3/5</i><i class="hbr" style="--fc:#4cf">2/5</i><i class="hbb" style="--tc:#fd4">🔗9</i>';const c=eval(TXT),hh=b.getBoundingClientRect().height;b.innerHTML=o;return{c,hh}},TXT);
     ok(r.c.length===0&&r.hh<=48.5,tag+': breitestes Signal (⚔ 999.400 Mio, zwei Resonanzen, 🔗9) passt in den Knopf '+JSON.stringify(r))}
    await pg.screenshot({path:path.join(require('os').tmpdir(),'tv_'+w+'x'+h+'_q'+q+'.png')}).catch(()=>{});
    await cx.close()}

  const {cx,pg}=await open(360,640);
  /* kein Neubau je Bild, kein neues Sprite, keine Zuteilung im Bild-Speicher */
  await prep(pg,0,T5);await pg.waitForTimeout(500);
  {const r=await pg.evaluate(async()=>{let k=0;const f=window.homeTeam;window.homeTeam=function(){k++;return f()};const n0=document.getElementById('hTeam').innerHTML,sp=HSPR.IMG.size,g=GUARD.defs.length;
    await new Promise(r=>setTimeout(r,1200));const same=document.getElementById('hTeam').innerHTML===n0;window.homeTeam=f;return{k,same,sp:HSPR.IMG.size===sp,g:GUARD.defs.length===g,gl:g}});
   ok(r.k===0&&r.same,'1,2 s Leerlauf: kein Neubau der Teamzeile ('+r.k+')');ok(r.sp&&r.g,'kein neues Sprite, kein neuer Wächter-Eintrag ('+r.gl+')')}
  /* leere Plätze und leeres Team */
  for(const [tm,ne] of [[[0,12,24],2],[[],5]]){await prep(pg,0,tm);await pg.waitForTimeout(300);const L=await measure(pg),Wt=await want(pg,tm);
    ok(L.empty===ne&&L.meds.length===5-ne&&L.meds.every((m,i)=>m.em===Wt.meds[i].em)&&L.team.h>=44&&L.tb.h>=44,'Team '+JSON.stringify(tm)+': '+ne+' leere Plätze, gleiche Höhe ('+Math.round(L.team.h)+')');
    if(!tm.length)ok(/Team 0 von 5: leer/.test(L.lab[0])&&L.hbr===0&&L.hbb==='','leeres Team: Vorlesetext „leer“, kein Resonanz-Signal')}
  /* Jin (Turm-Held) im Team zeigt nur Anzeige, Stufe 17 */
  await prep(pg,0,[46,16,0,12,20]);await pg.waitForTimeout(300);{const L=await measure(pg);ok(L.meds[0].em==='17★'&&L.meds[0].ld&&L.meds[0].ro==='assassine','Jin als Anführer: 17★, Rollen-Stein Assassine')}
  /* Antippen */
  await prep(pg,0,T5);await pg.waitForTimeout(300);
  await pg.click('#hTeam .htmb');await pg.waitForTimeout(400);ok(await pg.evaluate(()=>view==='vTeam'),'Antippen der Medaillons öffnet das Team');
  await pg.evaluate(()=>show('vHome'));await pg.waitForTimeout(300);
  await pg.click('#hTeam .htbd');await pg.waitForTimeout(400);
  {const m=await pg.evaluate(()=>{const s=document.getElementById('sheet');return{open:!document.getElementById('modal').hidden,h:(s.querySelector('h2')||{}).textContent,team:!!s.querySelector('[data-a=team]'),v:view}});
   ok(m.open&&/Resonanz/.test(m.h)&&m.team&&m.v==='vHome','Antippen des Band-Signals öffnet „Resonanz & Seelenband“ mit „Zum Team“')}
  await pg.click('#sheet [data-a=team]');await pg.waitForTimeout(400);ok(await pg.evaluate(()=>view==='vTeam'&&document.getElementById('modal').hidden),'„Zum Team“ schließt das Fenster und öffnet das Team');
  /* Team in der Team-Ansicht ändern → Vorschau folgt beim Zurückkehren */
  await pg.evaluate(()=>{__ae.save.team=[16,0,12,20,24];show('vHome')});await pg.waitForTimeout(300);
  {const L=await measure(pg),Wt=await want(pg,[16,0,12,20,24]);ok(L.meds[0].ld&&L.meds[0].em===Wt.meds[0].em&&L.meds[0].ro===Wt.meds[0].ro,'geändertes Team erscheint beim Zurückkehren (neuer Anführer vorn)')}
  /* Spielstand unverändert durch Startmenü */
  {const r=await pg.evaluate(()=>{const a=JSON.stringify(__ae.save);show('vHome');show('vHome');return a===JSON.stringify(__ae.save)});ok(r,'Startmenü öffnen ändert den Spielstand nicht')}
  await cx.close();
  /* alle Regionen und langer Titel auf den schmalen Größen */
  for(const [w,h] of [[280,520],[320,568],[360,640]]){const {cx,pg}=await open(w,h);await prep(pg,0,T5);
    const r=await pg.evaluate(async TXT=>{const S=__ae.save,out=[];const clip=()=>eval(TXT);
      const tr=e=>{const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect()},nav=()=>document.querySelector('.nav').getBoundingClientRect().top;
      let k=0;for(const t of [null].concat(ACH.map(a=>a[0])))for(let ri=0;ri<REGIONS.length;ri++){S.title=t;S.cleared=Math.min(MAXST-1,ri*PER+5);show('vHome');k++;
        const c=clip(),H=document.getElementById('hProf').offsetHeight,bar=document.querySelector('#hProf .hmbar'),em=tr(bar.querySelector('em')),br=bar.getBoundingClientRect(),
          hb=Math.max(...[...document.querySelectorAll('#vHome .hbtn')].map(e=>e.getBoundingClientRect().bottom));
        if(c.length||H>48||em.left<br.left-.5||em.right>br.right+.5||hb>nav()+1)out.push([t,REGIONS[ri][0],H,c,Math.round(hb),Math.round(nav())])}
      const t=[];for(const x of ['Unbezwingbarer Schlachtenmeister','Unbezwingbarerschlachtenmeister','Hüter der zerbrochenen Himmelskathedrale']){S.title=x;S.cleared=87;show('vHome');
        const hb=Math.max(...[...document.querySelectorAll('#vHome .hbtn')].map(e=>e.getBoundingClientRect().bottom));t.push([x.length,document.getElementById('hProf').offsetHeight,clip(),hb<=nav()+1])}S.title=null;
      return{out,t,k}},TXT);
    ok(r.out.length===0&&r.k===450,w+'x'+h+': '+r.k+' Kombinationen (30 Regionen × alle Erfolgs-Titel und ohne Titel): Spange ≤ 48 px, Fortschritt im Balken, nichts abgeschnitten, Hauptknöpfe über der Navigation '+JSON.stringify(r.out.slice(0,4)));
    ok(r.t.every(x=>x[1]<=50&&!x[2].length&&x[3]),w+'x'+h+': frei gesetzte lange Titel (32, 31 Zeichen ohne Leerzeichen, 40 Zeichen) kleiner statt umbrochen: Spange ≤ 50 px, Text in der Spange, Hauptknöpfe über der Navigation '+JSON.stringify(r.t));
    await cx.close()}
  ok(errs.length===0,'keine Seitenfehler '+JSON.stringify(errs.slice(0,3)));
  }catch(e){bad++;console.log('FEHLER (Ablauf):',e.stack||e)}
  await br.close();console.log(`Team-Vorschau (Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})();
