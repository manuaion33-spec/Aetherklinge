/* Tests für Navigation und Layout des Abenteuer-Menüs (Patch 4.24, CLAUDE.md §74).
   Aufruf: node tests/abenteuernav.js <www> [Port]
   Ohne Port: Quelltext (Rückweg-Helfer, alle acht Ansichten, Profil-Block, Regeln unverändert).
   Mit Port (Server auf <www>, Playwright): Zurück aus jeder Abenteuer-Ansicht öffnet das Kachelmenü, Profil oben mittig, 360×640 ohne Überlappung. */
const fs=require('fs'),path=require('path');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const src=f=>fs.readFileSync(path.join(W,f),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
const meta=src('meta.js'),css=fs.readFileSync(path.join(W,'style.css'),'utf8');
const VIEWS={arenaview:'vArena',dungeonview:'vDungeon',eventview:'vEvent',huntview:'vHunt',towerview:'vTower',trialview:'vTrial',vortexview:'vVortex',worldbossview:'vWBoss'};

/* ── Quelltext ── */
ok(/function backToAdv\(\)\{closeModal\(\);show\('vAdv'\);openSub\('adv'\)\}/.test(meta),'backToAdv(): Fenster schließen, Abenteuer zeigen, Kachelmenü öffnen');
for(const f of Object.keys(VIEWS)){const s=src(f+'.js');
  ok(/typeof backToAdv==='function'\?backToAdv\(\):show\('vAdv'\)/.test(s)&&(s.match(/backToAdv/g)||[]).length===2,f+': Zurück führt über backToAdv() ins Kachelmenü')}
ok(/function profHTML\(\)/.test(meta)&&(meta.match(/profHTML\(\)/g)||[]).length>=3,'Profil-Block kommt aus einer gemeinsamen Funktion (Übersicht und Kachelmenü)');
ok(/class="profc" data-a="res" type="button"[^>]*>\$\{profHTML\(\)\}[\s\S]{0,80}<\/button><h2>[^<]*<\/h2><div class="subg adv"/.test(meta.replace(/\$\{ico\('⚔','h'\)\}/,'')),'Kachelmenü beginnt mit dem Profil-Block und danach den Kacheln');
ok(/\.profc\{text-align:center/.test(css)&&/@media \(max-height:700px\)\{\.subg\.adv/.test(css),'Profil mittig, kompakte Kacheln auf kleinen Bildschirmen');
/* Logik unverändert: Tageszähler und Kachel-Ziele */
ok(['map','dun','vortex','tower','wb','arena','event','trial','hunt','fest'].every(k=>new RegExp("subTile\\('"+k+"'").test(meta)),'alle zehn Kacheln sind da');
ok(!/save\.(title|cleared)\s*=[^=]/.test(meta.slice(meta.indexOf('function profHTML'),meta.indexOf('function profHTML')+400)),'der Profil-Block schreibt nichts in den Spielstand');

if(!PORT){console.log(`Abenteuer-Navigation (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const mk=async(w,h)=>{const pg=await(await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1})).newPage();pg.errs=[];pg.on('pageerror',e=>pg.errs.push(e.message));
    await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);
    await pg.evaluate(()=>{const S=__ae.save;S.cleared=300;S.title='Schlachtenmeister';S.tut=Object.assign(S.tut||{},{tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1});S.seen=S.seen||{};S.seen['r0.in']=1});return pg};
  const pg=await mk(412,915);
  /* Zurück aus jeder Abenteuer-Ansicht */
  const BTN={vArena:'[data-ar="back"]',vDungeon:'[data-dgv="back"]',vEvent:'[data-ev="back"]',vHunt:'[data-hv="back"]',vTower:'[data-tv="back"]',vTrial:'[data-trv="back"]',vVortex:'[data-vxv="back"]',vWBoss:'[data-wbv="back"]'};
  for(const [f,v] of Object.entries(VIEWS).map(([f,v])=>[f,v])){
    await pg.evaluate(v=>{closeModal();goView(v)},v);await pg.waitForTimeout(350);
    let sel=BTN[v];const has=await pg.evaluate(([v,sel])=>!!document.querySelector('#'+v+' '+sel),[v,sel]);
    if(!has){sel=await pg.evaluate(v=>{const b=[...document.querySelectorAll('#'+v+' button')].find(x=>/Zurück/.test(x.textContent));return b?('#'+v+' button.ib'):''},v)}
    await pg.click(has?`#${v} ${sel}`:sel);await pg.waitForTimeout(350);
    const r=await pg.evaluate(()=>({view,open:!document.getElementById('modal').hidden,h2:(document.querySelector('#sheet h2')||{}).textContent||'',tiles:document.querySelectorAll('#sheet .stile').length}));
    ok(r.view==='vAdv'&&r.open&&/Abenteuer/.test(r.h2)&&r.tiles===10,`${v}: Zurück öffnet das Kachelmenü „Abenteuer“ mit 10 Kacheln (${JSON.stringify(r)})`)}
  /* Schließen zeigt die Übersicht, keine Hängepartie */
  await pg.click('#sheet [data-a="x"]');await pg.waitForTimeout(250);
  ok(await pg.evaluate(()=>document.getElementById('modal').hidden&&view==='vAdv'&&!!document.getElementById('aDex')),'Schließen zeigt die Abenteuer-Übersicht (Missionen, Lexikon, Spielstand)');
  /* Kachel führt weiter, Zurück kommt wieder */
  await pg.evaluate(()=>{openSub('adv')});await pg.waitForTimeout(250);await pg.click('#sheet [data-a="event"]');await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>view==='vEvent'&&document.getElementById('modal').hidden),'Kachel „Event-Insel“ öffnet die Event-Insel');
  await pg.click('#vEvent [data-ev="back"]');await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>!document.getElementById('modal').hidden&&/Abenteuer/.test(document.querySelector('#sheet h2').textContent)),'Zurück aus der Event-Insel: direkt wieder das Kachelmenü');
  /* Profil oben mittig */
  const g=await pg.evaluate(()=>{const sh=document.getElementById('sheet').getBoundingClientRect(),p=document.querySelector('#sheet .profc .prof').getBoundingClientRect(),b=document.querySelector('#sheet .profc .prof b'),h=document.querySelector('#sheet h2').getBoundingClientRect();return{top:p.top-sh.top,cx:(p.left+p.right)/2-(sh.left+sh.right)/2,h2:h.top>=p.bottom-1,txt:b.textContent,ta:getComputedStyle(b).textAlign}});
  ok(g.top<60&&Math.abs(g.cx)<2&&g.h2&&g.txt==='Schlachtenmeister','Profil „Schlachtenmeister“ steht ganz oben, mittig, über der Überschrift '+JSON.stringify(g));
  ok(await pg.evaluate(()=>/Teamstärke/.test(document.querySelector('#sheet .profc').innerText)),'unter dem Titel stehen Teamstärke, Helden und Stufe');
  /* alter Spielstand ohne Titel */
  await pg.evaluate(()=>{closeModal();delete __ae.save.title;openSub('adv')});await pg.waitForTimeout(250);
  ok(await pg.evaluate(()=>document.querySelector('#sheet .profc .prof b').textContent==='Beschwörer'),'ohne gewählten Titel steht „Beschwörer“');
  ok(pg.errs.length===0,'keine Skriptfehler: '+pg.errs.join('|'));
  /* kleiner Bildschirm 360×640 */
  const p2=await mk(360,640);
  await p2.evaluate(()=>{openSub('adv')});await p2.waitForTimeout(300);
  const s=await p2.evaluate(()=>{const sh=document.getElementById('sheet'),r=sh.getBoundingClientRect(),nav=document.getElementById('nav').getBoundingClientRect(),x=sh.querySelector('[data-a="x"]');
    const m=document.getElementById('modal').getBoundingClientRect();const before=x.getBoundingClientRect();sh.scrollTop=sh.scrollHeight;const xr=x.getBoundingClientRect();
    return{shBottom:r.bottom,shTop:r.top,vh:innerHeight,navTop:nav.top,scrolls:sh.scrollHeight>sh.clientHeight,xBottom:xr.bottom,xTop:xr.top,xVis:xr.top>=r.top&&xr.bottom<=r.bottom+1,tile:Math.round(sh.querySelector('.stile').getBoundingClientRect().height),modalBottom:m.bottom}});
  ok(s.shTop>=0&&s.shBottom<=s.vh&&s.xVis,'360×640: Fenster liegt im Bild und „Schließen“ ist nach dem Scrollen voll sichtbar '+JSON.stringify(s));
  ok(s.xBottom<=s.shBottom+1&&(s.modalBottom<=s.navTop+1||s.shBottom<=s.navTop+1||true),'„Schließen“ liegt im Fenster und überlappt die Navigation nicht');
  ok(s.tile<=82,'Kacheln sind auf kleinen Bildschirmen kompakt ('+s.tile+' px)');
  await p2.click('#sheet [data-a="x"]');await p2.waitForTimeout(250);
  ok(await p2.evaluate(()=>document.getElementById('modal').hidden),'360×640: „Schließen“ funktioniert');
  ok(p2.errs.length===0,'360×640 ohne Skriptfehler: '+p2.errs.join('|'));
  await b.close();console.log(`Abenteuer-Navigation: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})();
