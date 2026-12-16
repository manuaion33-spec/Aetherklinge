/* Test für die Kopfleiste der Heldenansicht (Patch 4.29, CLAUDE.md §79): Rand rechts und links, nichts abgeschnitten, nichts überlappt.
   Aufruf: node tests/kopfleiste.js <www> [Port]
   Ohne Port: Regeln im Stylesheet (Innenabstand mit Safe-Area, schrumpfende Spalten, Auslassungspunkte). Mit Port (Playwright): Messung bei fünf Handy-Größen mit kleinen und sehr großen Werten. */
const fs=require('fs'),path=require('path');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const css=fs.readFileSync(path.join(W,'style.css'),'utf8').replace(/\/\*[\s\S]*?\*\//g,''),html=fs.readFileSync(path.join(W,'index.html'),'utf8');
const last=css.slice(css.lastIndexOf('.dhud{grid-template-columns:minmax'));
ok(/\.dhud\{grid-template-columns:minmax\(0,1fr\) auto minmax\(0,1fr\)/.test(css),'Spalten dürfen schrumpfen (minmax(0,1fr) auto minmax(0,1fr))');
ok(/padding-left:max\(8px,env\(safe-area-inset-left\)\)/.test(css)&&/padding-right:max\(8px,env\(safe-area-inset-right\)\)/.test(css),'seitlicher Innenabstand mindestens 8 px, mit Safe-Area');
ok(/\.dhud \.hres b\{[^}]*text-overflow:ellipsis/.test(css)&&/\.dhud \.hr\{[^}]*flex-wrap:wrap/.test(css),'Werte mit Auslassungspunkten, Rang-Zeile darf umbrechen');
ok(/@media\(max-width:340px\)\{\.dhud \.hr/.test(css),'eigene Regel für sehr schmale Anzeigen');
ok(/viewport-fit=cover/.test(html),'viewport-fit=cover, damit die Safe-Area greift');
ok(!/requestAnimationFrame|animation/.test(last),'Kopfleisten-Regeln ohne Animation');
if(!PORT){console.log(`Kopfleiste (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const SZ=[[360,640],[320,568],[412,915],[390,844],[280,520]],VAL=[[91,680945,1152],[99999999,999999999,99999999]];
  for(const [w,h] of SZ){const pg=await(await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1})).newPage();pg.errs=[];pg.on('pageerror',e=>pg.errs.push(e.message));
    await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(1800);await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(250);
    for(const [g,o,s] of VAL){
      const r=await pg.evaluate(([g,o,s])=>{const S=__ae.save;S.tut=Object.assign(S.tut||{},{tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1});S.gems=g;S.gold=o;S.star=s;closeModal();openDetail(HEROES[S.team[0]]);
        const hud=document.getElementById('dHud'),k=[...hud.children].map(e=>{const q=e.getBoundingClientRect();return[q.left,q.right,q.top,q.bottom]}),dt=document.querySelector('.dtop').getBoundingClientRect();
        return{k,vw:innerWidth,clip:[...hud.querySelectorAll('b,span,small')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent),hudB:Math.max(...k.map(x=>x[3])),dtopT:dt.top,vals:[...hud.querySelectorAll('.hres b')].map(e=>e.textContent)}},[g,o,s]);
      const tag=`${w}×${h} ${g>1e6?'große Werte':'kleine Werte'}`;
      ok(r.k.length===3&&r.k[0][0]>=8-.5&&r.vw-r.k[2][1]>=8-.5,tag+': links und rechts mindestens 8 px Abstand ('+Math.round(r.k[0][0])+'/'+Math.round(r.vw-r.k[2][1])+')');
      ok(r.k[1][0]>=r.k[0][1]-.5&&r.k[2][0]>=r.k[1][1]-.5,tag+': linker Block, Wappen und rechter Block überlappen nicht');
      ok(r.clip.length===0,tag+': nichts abgeschnitten '+JSON.stringify(r.clip));
      ok(r.hudB<=r.dtopT+1,tag+': Leiste ragt nicht in die Titelzeile darunter');
      if(g<1e6)ok(JSON.stringify(r.vals)==='["91","680.945","1.152"]',tag+': Werte 91 / 680.945 / 1.152 unverändert angezeigt');
    }
    ok(pg.errs.length===0,`${w}×${h}: keine Skriptfehler`+pg.errs.join('|'));await pg.context().close()}
  await b.close();console.log(`Kopfleiste: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})();
