/* Fusion-Fenster: "Alle 1–2★" wählt nur bezahlbare Helden bis zum Max. Level, zweites Tippen leert,
   Öffnen ohne Porträt-Stau, Verschmelzen funktioniert. Aufruf: node tests/fusion.js [Port] (Server auf www) */
const {chromium,devices}=require('playwright');
const PORT=+process.argv[2]||8080;let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
async function run(N,G,lv){const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7']});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>{if(!/drawStory/.test(e.stack||''))errs.push(e.message)});
  await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(1500);
  const r=await pg.evaluate(([N,G,lv])=>{const st=document.getElementById('story');if(st)st.remove();save.gold=G;let k=0;
    for(const h of HEROES){if(k>=N)break;if(!save.owned[h.id]&&!h.cat){save.owned[h.id]={lv:lv===99?40:5,xp:0,aw:0,ev:0};k++}}
    const h=HEROES.find(x=>!save.team.includes(x.id)&&!x.cat);save.owned[h.id]={lv,xp:0,aw:0,ev:5-h.r};store();openDetail(h);
    const t=performance.now();openFusion(h);return{id:h.id,ms:performance.now()-t,rest:fusXPtoMax(h),per:100*effR(h)}},[N,G,lv]);
  const st=()=>pg.evaluate(()=>({sel:[...document.querySelectorAll('#sheet .tile.sel')].map(t=>+t.dataset.h),go:document.querySelector('#sheet [data-a="go"]').disabled,hint:$('fusHint').textContent}));
  await pg.waitForTimeout(600);await pg.locator('#sheet [data-a="low"]').tap();await pg.waitForTimeout(200);const s1=await st();
  const chk=await pg.evaluate(([ids,hid])=>{const h=HEROES[hid];let xp=0;for(const id of ids)xp+=fodXP(HEROES[id],h);const last=ids.length?fodXP(HEROES[ids[ids.length-1]],h):0;return{low:ids.every(id=>effR(HEROES[id])<=2),xp,last}},[s1.sel,r.id]);
  await pg.locator('#sheet [data-a="low"]').tap();await pg.waitForTimeout(200);const s2=await st();
  await pg.locator('#sheet [data-a="low"]').tap();await pg.waitForTimeout(200);
  const before=await pg.evaluate(id=>({lv:save.owned[id].lv,gold:save.gold}),r.id);
  if(s1.sel.length)await pg.locator('#sheet [data-a="go"]').tap();await pg.waitForTimeout(300);
  const after=await pg.evaluate(id=>({lv:save.owned[id].lv,gold:save.gold,gone:0}),r.id);
  await b.close();return{r,s1,s2,chk,before,after,errs}}
(async()=>{
  let x=await run(400,3000,1);
  ok(x.r.ms<1500,`Öffnen mit 400 Helden dauert ${Math.round(x.r.ms)} ms`);
  ok(x.s1.sel.length===Math.floor(3000/x.r.per),`wählt so viele wie Gold reicht (${x.s1.sel.length})`);
  ok(x.chk.low,'nur 1–2★ gewählt');ok(!x.s1.go,'Verschmelzen aktiv');ok(x.s2.sel.length===0,'zweites Tippen leert');
  ok(x.after.lv>x.before.lv&&x.after.gold===x.before.gold-x.s1.sel.length*x.r.per,'Verschmelzen hebt Level und zieht Gold ab');ok(!x.errs.length,'keine Fehler '+x.errs);
  x=await run(30,500000,99);
  ok(x.chk.xp>=x.r.rest&&x.chk.xp-x.chk.last<x.r.rest,`kurz vor Max.: nur so viele wie gebraucht (${x.s1.sel.length}, ${x.chk.xp} EP für ${x.r.rest})`);ok(x.after.lv===100,'erreicht Max. Level');ok(!x.errs.length,'keine Fehler '+x.errs);
  x=await run(30,100,1);
  ok(x.s1.sel.length===0&&/Zu wenig Gold/.test(x.s1.hint),'Hinweis bei zu wenig Gold');ok(!x.errs.length,'keine Fehler '+x.errs);
  console.log(`${n} Prüfungen, ${bad} Fehler`);process.exit(bad?1:0)})();
