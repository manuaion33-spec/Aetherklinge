/* Tests für die Wirbel-Tor-Map (Patch 4.19): Vollbild-Ansicht #vVortex für die drei täglichen Wirbel-Tore (CLAUDE.md §69).
   Aufruf: node tests/vortexmap.js <www> [Port]
   Ohne Port: Quelltext, Daten (Tore, Festbonus, Tagesgrenze), Bild und Freigabe.
   Mit Port (Server auf <www>, Playwright): Öffnen, Menüeintrag, alte Karte weg, Kampf starten, Rückkehr, Tagesgrenze, kleiner Bildschirm. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const src=f=>fs.readFileSync(path.join(W,f),'utf8');
const html=src('index.html'),meta=src('meta.js'),game=src('game.js'),css=src('style.css'),w3=src('world3.js'),vxv=src('vortexview.js');
const root=path.resolve(W,'..');

/* ── Aufbau ── */
ok(/<section class="view vortex" id="vVortex"/.test(html)&&/id="vxBot"/.test(html)&&/data-vxv="back"/.test(html),'Ansicht #vVortex mit Zurück-Knopf und Feld ist vorhanden');
ok(/vortexview\.js/.test(html)&&html.indexOf('vortexview.js')>html.indexOf('arenaview.js'),'vortexview.js ist eingebunden (nach den anderen Ansichten)');
ok(!/card\('aVx'/.test(w3)&&!/data-vx="\$\{g\.id\}"/.test(w3)&&!/closest\('\[data-vx\]'\)/.test(w3),'die alte Karte „Wirbel-Tore“ und ihr Klick-Zweig stehen nicht mehr im Abenteuer-Menü (world3.js)');
ok(/runFestBoss/.test(w3)&&/subTile\('fest'/.test(meta),'das Wochenfest (Festwächter) steht als Kachel im Abenteuer-Menü');
ok(/subTile\('vortex'/.test(meta)&&/vortex:\(\)=>goView\('vVortex'\)/.test(meta),'Untermenü „Abenteuer“ hat den Eintrag „Wirbel-Tore“ und öffnet die Map');
ok(/\|\|v==='vVortex'[^?]*\?'vAdv'/.test(game),'die Navigation hebt bei vVortex „Abenteuer“ hervor');
ok(/v==='vVortex'&&typeof VXV!=='undefined'\)VXV\.render\(\)/.test(game),'show() zeichnet die Map beim Öffnen');
ok(/\|\|view==='vVortex'[^)]*\)m='map'/.test(game)||/\bvVortex:'map'/.test(src('audioslots.js')),'in der Map läuft die Kartenmusik');   /* ab §105 steht die Zuordnung Ansicht → Musik in audioslots.js (AUD.VIEW) */
ok(/\.view\.vortex\{[^}]*img\/wirbel_map\.webp/.test(css)&&/\.view\.vortex\[hidden\]\{display:none/.test(css),'Hintergrund per CSS aus img/wirbel_map.webp, versteckt ist wirklich versteckt');
ok(/@media \(max-height:700px\)\{\.view\.vortex/.test(css),'Regeln für kleine Bildschirme sind da');

/* ── Logik bleibt ── */
ok(/function runVortex\(k,diff\)/.test(w3)&&/const vxToday=/.test(w3)&&/const festEl=/.test(w3)&&/const VXDIFF=MODES\.VX_DIFF\.map\(d=>d\.n\)/.test(w3),'Regeln (runVortex, vxToday, festEl, VXDIFF) stehen unverändert in world3.js');
ok((w3.match(/\{k:'(ess|gold|tal|gear|gem|book)',n:'/g)||[]).length===6,'sechs Wirbel-Arten unverändert');
ok(/R\.gems\+=Math\.round\(6\*m\)/.test(w3)&&/R\.gold\+=Math\.round\(\(2600\+L\*60\)\*m\)/.test(w3)&&/useDay\('vx'\+k\)/.test(w3)&&/dayCount\('vx'\+k\)<3/.test(w3),'Belohnungen und Tageszähler (3 pro Tor) unverändert');
ok(/kind:'vortex',boss:true,mixed:true,title:`\$\{g\.n\} \(\$\{VXDIFF\[diff\]\}\)`,back:'vVortex'\}/.test(w3),'einzige Änderung am Kampf: er kehrt in die Map zurück (back:vVortex)');
ok(!/save\.(dun|fest|gems|gold)\s*(=[^=]|\+=|-=|\+\+)/.test(vxv),'vortexview.js verändert keinen Spielstand');
ok(!/requestAnimationFrame|setInterval|getContext|new Image|createElement\('canvas'\)|new Map|new Float32Array/.test(vxv),'vortexview.js zeichnet nicht im Bild und hält keinen Zwischenspeicher (§36)');

/* ── Daten (reine Funktion) ── */
const ctx={console,Math,Object};vm.createContext(ctx);
vm.runInContext(vxv.replace("if(typeof document!=='undefined')VXV.init();",'')+'\nthis.__V=VXV',ctx);
const V=ctx.__V;
const gates=[{id:0,n:'Essenz-Wirbel',c:'#7cf3ff',d:'x',el:'glut',el2:'flut'},{id:1,n:'Gold-Wirbel',c:'#ffd34a',d:'y',el:'hain',el2:'sturm'},{id:2,n:'Talisman-Wirbel',c:'#c58cff',d:'z',el:'licht',el2:'schatten'}];
{const a=V.info(gates,'flut',[0,2,3]);
  ok(a.gates.length===3&&a.total===9&&a.left===3+1+0,'drei Tore, 9 Versuche, Rest 4 bei 0/2/3 gespielt');
  ok(a.gates[0].left===3&&!a.gates[0].full&&a.gates[1].left===1&&a.gates[2].left===0&&a.gates[2].full,'Rest je Tor 3/1/0, voll bei 3');
  ok(a.gates[0].bonus&&!a.gates[1].bonus&&!a.gates[2].bonus,'Festbonus, wenn Element oder zweites Element zur Festwoche passt');
  ok(V.info(gates,'sturm',[0,0,0]).gates[1].bonus,'Festbonus auch über das zweite Element');
  ok(V.CFG.perGate===3&&V.CFG.bonus===1.25&&a.bonusMul===1.25,'3 Versuche je Tor, Festbonus ×1,25 wie in runVortex');
  ok(V.info(gates,'flut',[9,9,9]).left===0&&V.info(gates,'flut',[-1,0,0]).gates[0].left===3,'Tagesgrenze nie negativ, nie über 3')}

/* ── Bild und Freigabe ── */
const img=path.join(root,'www/img/wirbel_map.webp'),srcPng=path.join(root,'assets/ui/wirbel-map.png');
ok(fs.existsSync(img)&&fs.existsSync(srcPng),'Bild (WebP) und Pixel-Quelle (PNG) sind vorhanden');
if(fs.existsSync(img)){const b=fs.readFileSync(img);ok(b.slice(0,4).toString()==='RIFF'&&b.slice(8,12).toString()==='WEBP','das Bild ist ein WebP');ok(b.length<=58*1024,'das Bild ist höchstens 58 KB ('+(b.length/1024).toFixed(1)+' KB)')}
if(fs.existsSync(srcPng)){const b=fs.readFileSync(srcPng);ok(b.readUInt32BE(16)===320&&b.readUInt32BE(20)===180,'Pixel-Quelle ist 320×180')}
{let tot=0;const walk=d=>{for(const f of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,f.name);if(f.isDirectory())walk(p);else tot+=fs.statSync(p).size}};walk(path.join(root,'www/img'));ok(tot<=10240*1024,'www/img bleibt unter 10240 KB ('+(tot/1024).toFixed(1)+' KB)')}
{const fr=JSON.parse(fs.readFileSync(path.join(root,'assets/FREIGABEN.json'),'utf8')).files||{};
  for(const k of ['assets/ui/wirbel-map.png','www/img/wirbel_map.webp'])ok(fr[k]&&/Eigene Arbeit/.test(fr[k].lizenz)&&/wirbel-map\.py/.test(fr[k].quelle),'Freigabe für '+k+': eigene Arbeit mit Skript als Quelle')}
{const gen=fs.readFileSync(path.join(root,'tools/wirbel-map.py'),'utf8');
  ok(!/Image\.open|urlopen|requests|\.jpg|\.jpeg/.test(gen),'das Skript öffnet kein fremdes Bild und lädt nichts');
  ok(/np\.random\.RandomState\(SEED\)/.test(gen)&&/np\.mgrid/.test(gen),'das Skript ist deterministisch (fester Zufallswert) und berechnet das Bild selbst')}

if(!PORT){console.log(`Wirbel-Tor-Map (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const pg=await(await b.newContext({viewport:{width:412,height:915},deviceScaleFactor:1})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);
  /* Kampf-Tutorials als erledigt markieren: ein Hinweisfenster würde sonst je nach Kartenhöhe über einem Knopf liegen (seit §102 sind die Tor-Karten höher) */
  await pg.evaluate(()=>{const S=__ae.save;S.tut=Object.assign(S.tut||{},{tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1})});
  const reset=(used)=>pg.evaluate((u)=>{closeModal();const S=__ae.save;S.cleared=150;S.dun={d:today(),vx0:u[0],vx1:u[1],vx2:u[2]};goView('vVortex')},used);
  /* Abenteuer-Menü: keine Karte mehr, Untermenü hat den Eintrag */
  await pg.evaluate(()=>{closeModal();goView('vAdv')});await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>!document.getElementById('aVx')&&!document.querySelector('#vAdv [data-vx]')),'Abenteuer-Liste zeigt keine Wirbel-Tor-Karte und keine Tor-Knöpfe mehr');
  ok(await pg.evaluate(()=>{openSub('adv');const t=!!document.querySelector('#sheet [data-a="fest"]');closeModal();return t}),'das Wochenfest steht als Kachel im Abenteuer-Menü');
  await pg.evaluate(()=>{openSub('adv')});await pg.waitForTimeout(250);
  const tile=await pg.evaluate(()=>{const t=document.querySelector('#sheet [data-a="vortex"]');return t?t.innerText:null});
  ok(tile&&/Wirbel-Tore/.test(tile)&&/\d\/9/.test(tile),'Untermenü „Abenteuer“ zeigt „Wirbel-Tore“ mit Rest-Versuchen ('+(tile||'').replace(/\n/g,' ')+')');
  await pg.click('#sheet [data-a="vortex"]');await pg.waitForTimeout(500);
  ok(await pg.evaluate(()=>view==='vVortex'&&document.getElementById('modal').hidden),'Tipp auf den Eintrag öffnet die Map und schließt das Fenster');
  /* Map */
  await reset([0,1,0]);await pg.waitForTimeout(400);
  const v=await pg.evaluate(()=>{const e=document.getElementById('vVortex'),q=s=>document.querySelector(s).getBoundingClientRect(),btn=[...e.querySelectorAll('[data-vx]')];
    return{vis:!e.hidden&&getComputedStyle(e).display!=='none',others:[...document.querySelectorAll('.view')].filter(x=>x!==e&&!x.hidden&&getComputedStyle(x).display!=='none').length,txt:e.innerText,bg:getComputedStyle(e).backgroundImage,
      dfc:e.querySelectorAll('[data-dfc]').length,nb:btn.length,minH:Math.min(...btn.map(x=>x.getBoundingClientRect().height)),over:btn.filter(x=>{const r=x.getBoundingClientRect();return r.right>innerWidth+1||r.left<-1}).length,
      nav:[...document.querySelectorAll('.nav button.on')].map(x=>x.dataset.v).join(),gates:e.querySelectorAll('.vxgate').length,dis:btn.filter(x=>x.disabled).length,
      botB:q('#vxBot').bottom,navT:q('.nav').top}});
  ok(v.vis&&v.others===0,'die Wirbel-Tor-Map ist die einzige sichtbare Ansicht');
  ok(/WIRBEL-TORE/.test(v.txt)&&/Wochenfest:/.test(v.txt)&&/heute noch 8\/9 Versuche/.test(v.txt),'zeigt Titel, Wochenfest und „heute noch 8/9 Versuche“ bei einem gespielten Versuch');
  ok(/wirbel_map\.webp/.test(v.bg),'Hintergrundbild ist das Wirbel-Tor-Bild');
  ok(v.gates===3&&v.nb===3&&v.dis===0&&v.dfc===6,'drei Tore mit je einem Eingang, darüber sechs Grad-Chips (§98), nichts gesperrt');
  ok(v.minH>=44&&v.over===0,'alle Knöpfe mindestens 44 px hoch und im Bild (kleinster '+v.minH+')');
  ok(v.nav==='vAdv'&&v.botB<=v.navT,'Navigation zeigt „Abenteuer“, das Feld endet über der Navigation ('+Math.round(v.botB)+' ≤ '+Math.round(v.navT)+')');
  /* Kampf */
  await pg.click('#vVortex [data-vx="1"][data-vd="0"]');await pg.waitForTimeout(1500);
  const f=await pg.evaluate(()=>({view,kind:sd&&sd.kind,back:sd&&sd.back,title:sd&&sd.title}));
  ok(f.view==='vBattle'&&f.kind==='vortex'&&f.back==='vVortex'&&/Leicht/.test(f.title||''),'Tipp auf ein Tor startet den Wirbel-Kampf und merkt sich die Map als Rückweg ('+f.title+')');
  await pg.evaluate(()=>{bseq++;phase='idle';show(sd.back)});await pg.waitForTimeout(400);
  ok(await pg.evaluate(()=>view==='vVortex'),'Rückkehr nach dem Kampf führt in die Wirbel-Tor-Map');
  /* Sieg-Fenster führt zurück */
  await reset([0,0,0]);await pg.waitForTimeout(300);
  await pg.click('#vVortex [data-vx="0"][data-vd="0"]');await pg.waitForTimeout(1500);
  await pg.evaluate(()=>{victory()});await pg.waitForTimeout(2800);
  const wb=await pg.evaluate(()=>({n:dayCount('vx0'),again:!!document.querySelector('#sheet [data-a="again"]')}));
  ok(wb.n===1&&wb.again,'nach dem Sieg zählt das Tor (1/3) und „Nochmal“ ist da ('+JSON.stringify(wb)+')');
  await pg.evaluate(()=>{closeModal();show('vVortex')});await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>/heute noch 8\/9/.test(document.getElementById('vVortex').innerText)),'die Map zeigt nach dem Sieg „8/9“');
  /* Tagesgrenze */
  await reset([3,0,2]);await pg.waitForTimeout(300);
  const d=await pg.evaluate(()=>{const b=[...document.querySelectorAll('#vVortex [data-vx]')];return{g0:b.filter(x=>x.dataset.vx==='0'&&x.disabled).length,g1:b.filter(x=>x.dataset.vx==='1'&&x.disabled).length,g2:b.filter(x=>x.dataset.vx==='2'&&x.disabled).length,t:document.getElementById('vVortex').innerText}});
  ok(d.g0===1&&d.g1===0&&d.g2===0&&/heute noch 4\/9/.test(d.t),'Tagesgrenze: Tor mit 3/3 ist gesperrt, die anderen nicht (heute noch 4/9)');
  /* Zurück */
  await pg.click('#vVortex [data-vxv="back"]');await pg.waitForTimeout(300);ok(await pg.evaluate(()=>view==='vAdv'),'Zurück führt ins Abenteuer-Menü');
  /* alter Spielstand ohne dun */
  await pg.evaluate(()=>{delete __ae.save.dun;goView('vVortex')});await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>/heute noch 9\/9/.test(document.getElementById('vVortex').innerText)),'alter Spielstand ohne Tageszähler: 9/9, kein Fehler');
  /* kleiner Bildschirm */
  const pg2=await(await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:1})).newPage();pg2.on('pageerror',e=>errs.push(e.message));
  await pg2.goto('http://localhost:'+PORT+'/index.html');await pg2.waitForTimeout(2000);await pg2.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg2.waitForTimeout(300);
  await pg2.evaluate(()=>{closeModal();__ae.save.cleared=150;goView('vVortex')});await pg2.waitForTimeout(400);
  const s=await pg2.evaluate(()=>{const e=document.getElementById('vVortex'),bt=[...e.querySelectorAll('[data-vx]')].map(x=>x.getBoundingClientRect());return{minH:Math.min(...bt.map(r=>r.height)),maxB:Math.max(...bt.map(r=>r.bottom)),over:bt.filter(r=>r.right>innerWidth+1||r.left<-1).length,navT:document.querySelector('.nav').getBoundingClientRect().top,topB:document.querySelector('#vVortex .twtop').getBoundingClientRect().bottom,botT:document.getElementById('vxBot').getBoundingClientRect().top}});
  ok(s.minH>=44&&s.over===0&&s.maxB<=s.navT,'360×640: Knöpfe mindestens 44 px, nichts abgeschnitten, alles über der Navigation ('+Math.round(s.maxB)+' ≤ '+Math.round(s.navT)+')');
  ok(s.botT>=s.topB,'360×640: das Feld überlappt die Titelzeile nicht');
  ok(errs.length===0,'keine Seitenfehler ('+errs.slice(0,2).join(' | ')+')');
  await b.close();console.log(`Wirbel-Tor-Map: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})().catch(e=>{console.log('FEHLER:',e.message);process.exit(1)});
