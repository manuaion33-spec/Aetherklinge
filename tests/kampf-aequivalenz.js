/* Vergleicht denselben Kampf (gleicher Zufalls-Seed) zwischen zwei gebauten Ständen: Ergebnis muss identisch sein.
   Aufruf: LV=9 node tests/kampf-aequivalenz.js <Port neu> 35,42,50 <Port alt>   (zwei http-Server auf den www-Ordnern; braucht playwright) */
/* Leitplanke: Spielregeln laufen unabhängig von Zeichnen und Effekten.
   Gleiche Kämpfe mit Zeichnen (A) und ohne Zeichnen (B) müssen gleich ausgehen. */
const {chromium,devices}=require('playwright');
const PORT=process.argv[2]||8765,PORT2=process.argv[4]||8768, STAGES=(process.argv[3]||'5,22,45,78').split(',').map(Number);
async function run(b,variant,L,PORT){
  const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.clock.install();await pg.goto('http://localhost:'+PORT+'/index.html');await pg.clock.runFor(1500);
  await pg.evaluate(([variant,L,LV])=>{
    const S=__ae.save,H=__ae.HEROES;if(!document.getElementById('story').hidden)endStory();closeModal();
    const pick=H.filter(h=>h.r>=3).slice(0,6);S.owned={};pick.forEach((h,i)=>S.owned[h.id]={lv:LV,xp:0,aw:1,at:i,ev:1,kl:1,eq:[]});S.team=pick.slice(0,5).map(h=>h.id);S.cleared=300;
    S.login={day:1,last:today()};S.tut={map:1,tap:1,art:1,target:1,auto:1,summon:1,team:1,adv:1,vil:1,detail:1,intent:1,guard:1,master:1,sup:1};S.seen.intro=1;for(let i=0;i<40;i++)S.seen['r'+i+'.in']=1;
    const mk=s=>{let a=s>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};
    const RL=mk(1000+L),RD=mk(77);window.__real=Math.random;Math.random=RL;
    /* Zeichen-Funktionen dürfen den Spiel-Zufallsstrom nicht verbrauchen: eigener Strom RD */
    const wrapDraw=n=>{const f=window[n];window[n]=variant==='B'?function(){}:function(...a){const o=Math.random;Math.random=RD;try{return f.apply(this,a)}finally{Math.random=o}}};
    ['drawBattle','drawHome','drawFormation','drawVil','drawAltar'].forEach(wrapDraw);
    S.opt.auto=true;S.opt.spd=2;
  },[variant,L,+(process.env.LV||25)]);
  await pg.evaluate(L=>{startStage(L)},L).catch(()=>{});
  let done=false;for(let i=0;i<140&&!done;i++){await pg.clock.runFor(1000);done=await pg.evaluate(()=>phase==='end'&&!document.getElementById('modal').hidden)}
  await pg.clock.runFor(1500);
  const r=await pg.evaluate(()=>({txt:document.getElementById('sheet').innerText.slice(0,14).replace(/\n/g,' '),turn,heroes:heroes.map(h=>[Math.round(h.hp),h.dead?1:0]),foes:foes.map(f=>[Math.round(f.hp),f.dead?1:0]),gold:sd&&sd.goldGain,dmg:Math.round(dmgDone),chain:chainMax,spark:sparkN,cleared:__ae.save.cleared,gems:__ae.save.gems,xp:Object.values(__ae.save.owned).map(o=>o.xp+':'+o.lv).join(',')}));
  await ctx.close();return{r,errs,done}}
(async()=>{const b=await chromium.launch();let bad=0;
 for(const L of STAGES){const A=await run(b,'B',L,PORT),B=await run(b,'B',L,PORT2);const same=JSON.stringify(A.r)===JSON.stringify(B.r);if(!same)bad++;
  console.log('Stufe',L,same?'GLEICH':'ABWEICHUNG',A.done?'beendet':'NICHT beendet','|',A.r.txt,'Runde',A.r.turn,JSON.stringify(A.r.heroes.map(x=>x[0])),A.errs.length||B.errs.length?('Fehler:'+A.errs.concat(B.errs)):'');
  if(!same){console.log(' A:',JSON.stringify(A.r));console.log(' B:',JSON.stringify(B.r))}}
 console.log(bad?'ERGEBNIS: '+bad+' Abweichung(en)':'ERGEBNIS: alle gleich');await b.close()})();
