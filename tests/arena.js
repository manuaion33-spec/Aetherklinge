/* Arena: Gegner-Helden haben gültige Positionen und sind sichtbar. Aufruf: node tests/arena.js [Port] (Server auf www) */
const {chromium,devices}=require('playwright');const PORT=+process.argv[2]||8080;
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({...devices['Pixel 7']})).newPage();const errs=[];pg.on('pageerror',e=>{if(!/drawStory/.test(e.stack||''))errs.push(e.message)});
await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(1500);
await pg.evaluate(()=>{const st=document.getElementById('story');if(st)st.remove();openArena();runArena()});await pg.waitForTimeout(2500);
const r=await pg.evaluate(()=>foes.map(f=>{const p=foePos(f);return[p.x,p.y,p.s].every(Number.isFinite)&&p.x>0&&p.x<innerWidth&&f.alpha>0.5}));
let bad=0;if(r.length!==5){bad++;console.log('FEHLER: 5 Gegner erwartet, da sind',r.length)}r.forEach((v,i)=>{if(!v){bad++;console.log('FEHLER: Gegner',i,'nicht sichtbar')}});
if(errs.length){bad++;console.log('FEHLER:',errs)}console.log(`${r.length+2} Prüfungen, ${bad} Fehler`);await b.close();process.exit(bad?1:0)})();
