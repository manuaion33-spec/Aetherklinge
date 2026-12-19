/* Test für die Heldenseite (Patch 4.58, CLAUDE.md §109): Werte-Kacheln, Form-Kapsel, linke Spalte und Aktions-Knöpfe sind für jeden Helden,
   jede Stufe und jede Ausrüstung gleich groß; nichts wird abgeschnitten oder überlappt.
   Aufruf: node tests/heldenseite.js <www> [Port]
   Ohne Port: Einbindung von uie.css, Regeln im Stylesheet, Markup der Kacheln, Hook-Punkte in game.js (detFitVals, fitSide), Kurzform fmtC, Leitplanken gegen 340120c.
   Mit Port (Playwright): Kalder 13★ gegen Solenne 15★, die sechs Pack-Helden (40–45) und weitere, mit und ohne Ausrüstung, bei 360×640, 320×568, 280×520, 360×800 und 412×915. */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const W=process.argv[2]||'www',PORT=process.argv[3],BASE='340120c';
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(W,f),'utf8'),strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'');
const git=a=>{try{return cp.execSync('git '+a,{cwd:W,stdio:['ignore','pipe','ignore']}).toString()}catch(e){return null}};
const html=rd('index.html'),G=rd('game.js'),C=strip(rd('uie.css'));

console.log('1) Einbindung und Stylesheet');
{const L=[...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map(m=>m[1]);
  ok(L.filter(x=>x==='uie.css').length===1&&L[L.length-1]==='uie.css'&&L.indexOf('uie.css')>L.indexOf('uid.css'),'uie.css genau einmal eingebunden, als letztes Stylesheet ('+L.join(', ')+')')}
const rules=[];{let s=C.replace(/@media[^{]*\{/g,'');const re=/([^{}]+)\{([^{}]*)\}/g;let m;while((m=re.exec(s)))rules.push([m[1].trim(),m[2]])}
const bads=rules.filter(([s])=>s.split(',').some(x=>!/^#detail\b/.test(x.trim())));
ok(rules.length>=15&&!bads.length,'uie.css: jeder Selektor beginnt mit #detail ('+rules.length+' Regeln) '+JSON.stringify(bads.slice(0,3)));
ok(!/@keyframes|animation|transition|url\(|filter:/.test(C),'uie.css: keine Keyframes, keine Animation, kein Übergang, keine Bilder, kein Filter');
const has=(re,b)=>rules.some(([h,d])=>h.split(',').some(x=>re.test(x.trim()))&&(!b||b.test(d)));
ok(has(/^#detail #dStats \.st$/,/height:36px/)&&has(/^#detail #dStats \.st$/,/overflow:hidden/),'Werte-Kachel mit fester Höhe 36 px');
ok(has(/^#detail #dStats \.st \.kr$/,/flex-wrap:nowrap/)&&has(/^#detail #dStats \.st \.kr \.kx$/,/min-width:0/)&&has(/^#detail #dStats \.st \.kr \.kx b$/,/text-overflow:ellipsis/),'Zusatzwerte brechen nie um: min-width:0 und Auslassung');
ok(has(/^#detail #dStats \.st \.kr \.kx b\.hd$/,/display:none/)&&has(/^#detail #dStats \.st \.kr \.kx b\.gd$/,/flex-shrink:0/),'zu eng: Zusatzwerte entfallen nach Rang, der Wächterstein-Wert wird nie gekürzt');
ok(has(/^#detail \.btabs$/,/grid-template-rows:repeat\(3,minmax\(28px,auto\)\)/),'Reiterleiste hält immer Platz für drei Reiterzeilen frei');
ok(has(/^#detail \.dstip$/,/position:absolute/)&&has(/^#detail \.dstip$/,/pointer-events:none/),'Hinweis beim Antippen einer Kachel liegt über der Seite und fängt keine Tipps ab');
ok(has(/^#detail \.dforms$/,/height:38px/)&&has(/^#detail \.dforms$/,/width:min\(260px/)&&has(/^#detail \.dforms span b$/,/height:15px/)&&has(/^#detail \.dforms span em$/,/height:13px/),'Form-Kapsel mit fester Höhe, Breite und Zeilenhöhen');
ok(has(/^#detail \.dforms span b$/,/text-overflow:ellipsis/)&&has(/^#detail \.dforms span em$/,/text-overflow:ellipsis/),'Form-Kapsel: lange Namen mit Auslassung');
ok(has(/^#detail \.dside\.dscr$/,/overflow-y:auto/),'linke Spalte scrollt, wenn auch die einzeilige Größe nicht reicht');
ok(/@media\(max-width:300px\)/.test(rd('uie.css')),'eigene Regeln für sehr schmale Bildschirme');

console.log('2) Markup und Hook-Punkte in game.js');
ok(/<i class="kl">\$\{k\}<\/i>/.test(G)&&/<span class="kx">/.test(G)&&/<b class="eqb" data-p="2">/.test(G)&&/<b class="eqb gd" data-p="3">/.test(G)&&/<b data-p="1">/.test(G),'Kachel: Name (.kl) und Zusatzwerte (.kx) mit Rang: Bonus 1, Ausrüstung 2, Wächterstein 3');
ok(/\$\('dStats'\)\.addEventListener\('click',e=>\{const t=e\.target\.closest\('\.st'\);if\(t&&t\.title\)detStatTip\(t\)\}\)/.test(G),'Antippen einer Kachel zeigt ihre volle Angabe (detStatTip)');
ok(/class="st \$\{cls\|\|''\}" title="\$\{esc\(tt\)\}"/.test(G),'Kachel trägt die volle Angabe als Tooltip');
ok(/detFitVals\(\);fitSide\(\)\}\);\}/.test(G),'detFitVals läuft im gebündelten detMeasure vor fitSide (nur beim Aufbau)');
ok(/const HDET=Object\.freeze\(\{vMin:8,lineMin:7\.5,chipGap:2,sideMin:3,tipMs:3200\}\)/.test(G),'Zahlen als benannte Konstante HDET (§5)');
{const f=G.slice(G.indexOf('function detFitVals'),G.indexOf('function fitSide'));
  ok(/style\.fontSize=''/.test(f)&&/classList\.remove\('hd'\)/.test(f)&&/classList\.add\('hd'\)/.test(f),'detFitVals setzt zuerst zurück, dann lesen, dann schreiben');
  ok(!/new (Map|Set|WeakMap)|save\./.test(f),'detFitVals: kein Zwischenspeicher, kein Spielstand')}
{const f=G.slice(G.indexOf('function fitSide'),G.indexOf('let detMeasureRaf'));
  ok(/HDET\.sideMin/.test(f)&&/classList\.add\('dscr'\)/.test(f)&&/\['','d2','d1'\]/.test(f),'fitSide: drei Größen, danach Scrollen statt Überlauf, mindestens HDET.sideMin Karten sichtbar');
  ok(!/save\./.test(f),'fitSide liest keinen Spielstand')}
{const m=G.match(/const fmtC=n=>\{[^\n]*\};/),fmt=n=>Math.round(n).toLocaleString('de-DE');let fmtC=null;try{fmtC=eval('('+m[0].replace(/^const fmtC=/,'').replace(/;$/,'')+')')}catch(e){}
  const T=[[999,'999'],[9999,'9.999'],[19965,'20k'],[155700,'156k'],[1234567,'1,2 Mio'],[999950,'1 Mio'],[999499,'999k'],[-8,'-8']];
  ok(fmtC&&T.every(([a,b])=>fmtC(a)===b),'fmtC: Kurzform '+(fmtC?T.map(([a])=>a+'→'+fmtC(a)).join(', '):'fehlt'))}
{const d=G.slice(G.indexOf('function renderDetForms'),G.indexOf('function detMeasure'));ok(/<em title="/.test(d),'Form-Kapsel: Name und Form zusätzlich als Tooltip');
  ok(/detTipHide\(\);if\(!detFormRaf\)detFormRaf=requestAnimationFrame\(\(\)=>\{detFormRaf=0;for\(const e of \$\('dForms'\)\.querySelectorAll\('span b,span em'\)\)fitLine\(e\)\}\)/.test(d),'Formwechsel: Zeilen werden im nächsten Bild eingepasst (kein Layout im Tipp), Kachel-Hinweis schließt')}
ok(/\$\('dSide'\)\.addEventListener\('scroll',sideEnd,\{passive:true\}\)/.test(G)&&has(/^#detail \.dside\.dscr\.dend$/,/mask-image:none/),'Scroll-Spalte: unten nur ausgeblendet, solange noch etwas folgt');
ok(/\$\('dEye'\)\.addEventListener\('click',\(\)=>\{detTipHide\(\);setClean/.test(G),'Augen-Taste schließt den Kachel-Hinweis');

console.log('3) Leitplanken gegen '+BASE);
{const d=git('diff --name-only '+BASE+' -- . ../tests ../android ../tools');
  if(d!==null){const ch=d.trim().split('\n').filter(Boolean);
    ok(!ch.some(f=>/www\/(style|uia|homehd|uib|uic|uid|audio)\.css$/.test(f)),'bestehende Stylesheets unverändert '+JSON.stringify(ch.filter(f=>/\.css$/.test(f))));
    ok(!require('./lib/helfer').ohneFreigabe(ch).some(f=>/www\/guard\.js$|www\/img\/|www\/audio\/|sim-unabhaengig|android\//.test(f)),'guard.js, Bilder, Klänge, sim-unabhaengig und Android unverändert');
    const add=(git('diff -U0 '+BASE+' -- .')||'').split('\n').filter(l=>/^\+[^+]/.test(l)).join('\n');
    ok(!/new (Map|Set|WeakMap)\b/.test(add),'kein neuer Zwischenspeicher (Map/Set)');
    ok(!/save(\.\w+)+\s*(=[^=]|\+=|-=|\+\+)/.test(add.replace(/^\+\s*save\.star-=b\.cost;m\.wc\[b\.key\]=b\.used;\s*(\/\*[^*]*\*\/)?\s*$/m,'')),   /* einzige Ausnahme: genau diese eine Zeile (Kauf im Sternenstaub-Laden, §112), höchstens mit Kommentar dahinter */
    'keine Zuweisung an den Spielstand');
    ok(!/function (stepBattle|strike|hitFoe|enemyTurn|doArt|doUlt|startBattle|makeHeroes|stats|gearInfo|eqBonus|power)\b/.test(add),'keine Änderung an Kampf- oder Werte-Funktionen')}
  else ok(true,'kein git: Leitplanken übersprungen')}
try{ok(/versionCode 95\b/.test(fs.readFileSync(path.join(W,'..','android','app','build.gradle'),'utf8'))&&/versionName "3\.8\.1"/.test(fs.readFileSync(path.join(W,'..','android','app','build.gradle'),'utf8')),'Android-Version unverändert (95 / 3.8.1)')}catch(e){ok(false,'build.gradle lesbar')}

if(!PORT){console.log(`\nHeldenseite (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}

/* ── Browser ── */
const VPS=[[360,640],[320,568],[280,520],[360,800],[412,915],[640,360]];
/* [id, Entwicklung (Stufe-1), Ausrüstung] – Kalder 13★ und Solenne 15★ zuerst */
const CASES=[[30,12,1],[3,14,1],[30,12,0],[3,14,0],[40,12,1],[41,12,1],[42,12,1],[43,12,1],[44,12,1],[45,12,1],[30,19,1],[0,0,0],[12,9,1],[3,19,2]];   /* letzter Fall: Solenne 20★ mit Äther-Ausrüstung 17–20 (Block 2, §120) */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
 for(const [VW,VH] of VPS){const T=VW+'×'+VH+': ';const ctx=await b.newContext({viewport:{width:VW,height:VH},deviceScaleFactor:1});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(300);
  await pg.evaluate(()=>{const S=__ae.save;S.tut=Object.assign(S.tut||{},{tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1});S.seen=S.seen||{};S.seen['r0.in']=1;S.books=3;closeModal()});
  const res=[];
  for(const [id,ev,gear] of CASES){
   await pg.evaluate(([id,ev,gear])=>{const S=__ae.save,h=HEROES[id];const o=S.owned[id]=S.owned[id]||{lv:1,xp:0,aw:0,at:++S.n};o.ev=ev;o.lv=maxLv(h);o.aw=3;
     if(!S.team.includes(id))S.team=[id].concat(S.team.filter(x=>x!==id)).slice(0,5);
     if(gear){const mk=(t,r)=>{const x=GEAR.make(t,r,600,++S.iu);S.items.push(x);return x.u};o.eq=gear===2?[mk('def',20),mk('hp',19),mk('atk',18),mk('crit',17),mk('def',20)]:[mk('def',14),mk('hp',13),mk('atk',12),mk('crit',11),mk('def',14)];const t={e:'guard',r:5,v:8,u:++S.tu};S.tals.push(t);o.tal=t.u}
     else{o.eq=[null,null,null,null,null];o.tal=null}
     closeModal();openDetail(h)},[id,ev,gear]);
   await pg.waitForTimeout(400);
   const r=await pg.evaluate(()=>{const R=e=>{const q=e.getBoundingClientRect();return{x:q.left,y:q.top,w:q.width,h:q.height,r:q.right,b:q.bottom}},ov=e=>e.scrollWidth>e.clientWidth+.5;
     const st=[...document.querySelectorAll('#dStats .st')].map(t=>{const T=R(t),kr=t.querySelector('.kr'),kx=t.querySelector('.kx'),v=t.querySelector('.v'),vis=kx?[...kx.children].filter(c=>c.offsetParent):[];
       return{k:t.querySelector('.kl').textContent,h:T.h,vOver:ov(v),krOut:R(kr).r>T.r+.5||R(kr).b>T.b+.5,kxIn:!kx||R(kx).r<=T.r+.5,gdOk:!kx||!kx.querySelector('.gd')||(kx.querySelector('.gd').offsetParent!==null&&!ov(kx.querySelector('.gd'))),lastVis:!kx||vis.length>0,chips:vis.length,title:t.title}});
     const f=document.getElementById('dForms'),sd=document.getElementById('dSide'),ac=document.getElementById('dAct'),bd=document.getElementById('dBands'),F=R(f),SD=R(sd),A=R(ac),B=R(bd);
     const hit=(a,c)=>a.w>0&&c.w>0&&!(a.r<=c.x||c.r<=a.x||a.b<=c.y||c.b<=a.y);
     return{st,stB:R(document.getElementById('dStats')).b,forms:{h:F.h,w:F.w,y:F.y,bOver:ov(f.querySelector('span b'))&&false,emH:R(f.querySelector('span em')).h},
       bandsH:B.h,sideH:SD.h,card:sd.firstElementChild?R(sd.firstElementChild).h:0,side:{cls:sd.className.replace(/\b(dside|dscr)\b/g,'').trim(),scr:sd.classList.contains('dscr'),pills:[...sd.children].map(p=>R(p).h),w:SD.w,vis:SD.b,max:sd.style.maxHeight},bandsT:B.y,
       act:{btn:[...ac.querySelectorAll('.go')].map(x=>R(x).h),w:A.w,cutNoTitle:[...ac.querySelectorAll('.go')].filter(x=>ov(x)&&!x.title).map(x=>x.textContent)},
       hitFA:hit(F,A),hitFS:hit(F,SD),hitSA:hit(SD,A),docOver:document.documentElement.scrollWidth>innerWidth+.5}});
   r.id=id;r.ev=ev;r.gear=gear;res.push(r)}
  const K=res[0],S=res[1];
  ok(Math.abs(K.stB-S.stB)<.5&&K.st.every((x,i)=>Math.abs(x.h-S.st[i].h)<.5),T+'Kalder 13★ und Solenne 15★: Werte-Reihe gleich hoch (Unterkante '+K.stB.toFixed(1)+' / '+S.stB.toFixed(1)+')');
  ok(Math.abs(K.forms.h-S.forms.h)<.5&&Math.abs(K.forms.w-S.forms.w)<.5&&Math.abs(K.forms.y-S.forms.y)<.5,T+'Kalder und Solenne: Form-Kapsel gleich groß und an derselben Stelle ('+K.forms.w.toFixed(0)+'×'+K.forms.h.toFixed(0)+')');
  ok(K.side.cls===S.side.cls&&K.side.pills.every((h,i)=>Math.abs(h-S.side.pills[i])<.5),T+'Kalder und Solenne: linke Spalte in derselben Größe ('+K.side.cls+', '+K.side.pills[0]+' px)');
  ok(res.every(r=>r.st.every(s=>Math.abs(s.h-36)<.5)),T+'alle Werte-Kacheln 36 px hoch, mit und ohne Ausrüstung');
  ok(res.every(r=>Math.abs(r.stB-K.stB)<.5),T+'Werte-Reihe endet für jeden Helden an derselben Stelle (kein Aufblähen)');
  ok(res.every(r=>r.st.every(s=>!s.vOver)),T+'kein Hauptwert abgeschnitten '+JSON.stringify(res.flatMap(r=>r.st.filter(s=>s.vOver).map(s=>r.id+':'+s.k))));
  ok(res.every(r=>r.st.every(s=>!s.krOut&&s.kxIn)),T+'Zusatzwerte bleiben in ihrer Kachel (keine Kollision, kein Umbruch)');
  ok(res.every(r=>r.st.every(s=>s.gdOk&&s.lastVis)),T+'Wächterstein „−8 %“ immer ganz sichtbar, mindestens ein Zusatzwert bleibt');
  ok(res.every(r=>Math.abs(r.bandsH-K.bandsH)<.5),T+'Reiterleiste für jeden Helden gleich hoch ('+[...new Set(res.map(r=>r.bandsH.toFixed(0)))].join()+' px), auch mit vier statt fünf Reitern');
  ok(res.every(r=>Math.abs(r.sideH-K.sideH)<.5),T+'linke Spalte zeigt für jeden Helden gleich viel ('+[...new Set(res.map(r=>r.sideH.toFixed(0)))].join()+' px)');
  ok(res.every(r=>r.sideH>=Math.min(9,3)*r.card-.5),T+'linke Spalte zeigt mindestens drei Karten');
  ok(res.filter(r=>r.gear).every(r=>r.st.filter(s=>/^(HP|Ang|Ver)$/.test(s.k)).every(s=>/Ausrüstung/.test(s.title))),T+'Tooltip nennt die volle Angabe samt Ausrüstung');
  ok(res.every(r=>Math.abs(r.forms.h-38)<.5&&Math.abs(r.forms.w-K.forms.w)<.5&&Math.abs(r.forms.emH-13)<.5),T+'Form-Kapsel für jede Stufe 1★–20★ gleich groß');
  ok(res.every(r=>r.side.cls===K.side.cls&&r.side.pills.every(h=>Math.abs(h-K.side.pills[0])<.5)),T+'linke Spalte: gleiche Größe und Kartenhöhe für jeden Helden ('+[...new Set(res.map(r=>r.side.cls||'normal'))].join()+')');
  ok(res.every(r=>r.side.vis<=r.bandsT+1||(r.side.scr&&r.sideH<=3*r.card+.5)),T+'linke Spalte endet über der Reiterleiste (scrollt, wenn nötig; nur bei sehr wenig Höhe drei Karten)');
  ok(res.every(r=>r.act.btn.every(h=>Math.abs(h-K.act.btn[0])<.5)&&Math.abs(r.act.w-K.act.w)<.5),T+'Aktions-Knöpfe gleich hoch und gleich breit');
  ok(res.every(r=>!r.act.cutNoTitle.length),T+'gekürzte Knöpfe tragen den vollen Text als Tooltip');
  ok(res.every(r=>!r.hitFA&&!r.hitFS&&!r.hitSA),T+'Form-Kapsel, linke Spalte und Knöpfe überlappen nicht');
  ok(res.every(r=>!r.docOver),T+'kein waagrechtes Scrollen');
  /* Antippen: volle Angabe der Ver-Kachel (Kalder mit Ausrüstung und Wächterstein) */
  {await pg.evaluate(()=>{closeModal();openDetail(HEROES[30])});await pg.waitForTimeout(400);
   const t1=await pg.evaluate(()=>{const t=[...document.querySelectorAll('#dStats .st')].find(x=>x.querySelector('.kl').textContent==='Ver');t.click();const e=document.getElementById('dStTip'),q=e.getBoundingClientRect();return{vis:!e.hidden,txt:e.textContent,inside:q.left>=0&&q.right<=innerWidth}});
   const t2=await pg.evaluate(()=>{const t=[...document.querySelectorAll('#dStats .st')].find(x=>x.querySelector('.kl').textContent==='Ver');t.click();return!document.getElementById('dStTip').hidden});
   ok(t1.vis&&/Ver: /.test(t1.txt)&&/Ausrüstung \+/.test(t1.txt)&&/Wächterstein −8 % Schaden/.test(t1.txt)&&t1.inside,T+'Antippen der Ver-Kachel zeigt alle Werte ('+t1.txt+')');
   ok(!t2,T+'zweites Antippen schließt den Hinweis')}
  /* Alle Formen 1★–20★ (Vorschau) in der Kapsel: nichts gekürzt, Kapsel bleibt gleich groß; Formwechsel schließt den Hinweis */
  {const fr=await pg.evaluate(async()=>{const S=__ae.save,w=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));S.owned[30].ev=0;closeModal();openDetail(HEROES[30]);await w();
     const out={cut:[],size:new Set(),n:0,minF:99,tipAfter:null};const t=[...document.querySelectorAll('#dStats .st')].find(x=>x.querySelector('.kl').textContent==='HP');t.click();
     for(let k=0;k<20;k++){const f=document.getElementById('dForms'),r=f.getBoundingClientRect();out.size.add(Math.round(r.width)+'x'+Math.round(r.height));out.n++;
       for(const e of f.querySelectorAll('span b,span em')){if(e.scrollWidth>e.clientWidth+.5)out.cut.push(e.textContent);out.minF=Math.min(out.minF,parseFloat(getComputedStyle(e).fontSize))}
       const nx=f.querySelector('[data-f="1"]');if(k===0)nx&&nx.click();else if(nx&&!nx.disabled)nx.click();else break;await w();if(k===0)out.tipAfter=!document.getElementById('dStTip').hidden}
     S.owned[30].ev=12;out.size=[...out.size];return out});
   ok(!fr.cut.length&&fr.n>=19,T+'alle '+fr.n+' Formen ohne Kürzung in der Kapsel (kleinste Schrift '+fr.minF+' px) '+JSON.stringify(fr.cut.slice(0,3)));
   ok(fr.size.length===1,T+'Kapsel bei jeder Form gleich groß ('+fr.size.join()+')');
   ok(fr.tipAfter===false,T+'Formwechsel schließt den Kachel-Hinweis')}
  /* Scroll-Spalte: ganz unten keine Ausblendung mehr */
  {const m=await pg.evaluate(async()=>{closeModal();openDetail(HEROES[30]);await new Promise(r=>setTimeout(r,300));const sd=document.getElementById('dSide');if(!sd.classList.contains('dscr'))return{scr:false};
     const a=getComputedStyle(sd).maskImage||getComputedStyle(sd).webkitMaskImage;sd.scrollTop=1e4;sd.dispatchEvent(new Event('scroll'));await new Promise(r=>setTimeout(r,50));const b=getComputedStyle(sd).maskImage||getComputedStyle(sd).webkitMaskImage;return{scr:true,a,b}});
   ok(!m.scr||(m.a!=='none'&&m.b==='none'),T+'Scroll-Spalte: unten ausgeblendet, ganz unten nicht mehr ('+(m.scr?'scrollt':'scrollt nicht')+')')}
  ok(!errs.length,T+'keine Seitenfehler '+JSON.stringify(errs.slice(0,2)));
  await ctx.close()}
 await b.close();console.log(`\nHeldenseite: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})().catch(e=>{console.log('FEHLER:',e.message);process.exit(1)});
