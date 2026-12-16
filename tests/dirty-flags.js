/* Siehe CLAUDE.md §1/§2. Start: Server im Ordner www (python3 -m http.server 8765), dann: node tests/dirty-flags.js [Port] (Standard 8765) */
const {chromium,devices}=require('playwright');
const PORT=process.argv.slice(2).find(a=>/^\d+$/.test(a))||8765;
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const pg=await ctx.newPage();const errs=[],reqs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('request',r=>{if(/img\/(h_|bg_)/.test(r.url()))reqs.push(r.url().split('/').pop())});
await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(1800);
const R={};
R.reqStart=[...reqs];
/* Seit Patch 0.22 (§25) haben alle Roster-Helden h.r=1 (Stufe über ev), es gibt 36 Helden.
   Besitz: die ersten 30, damit für Prüfung 5 noch Helden ohne Besitz übrig bleiben. */
R.set=await pg.evaluate(()=>{const S=__ae.save,H=__ae.HEROES;if(!document.getElementById('story').hidden)endStory();closeModal();
 const pick=H.slice(0,30);S.owned={};pick.forEach((h,i)=>S.owned[h.id]={lv:10+i,xp:0,aw:0,at:i,ev:0,kl:1,eq:[]});S.team=pick.slice(0,5).map(h=>h.id);S.cleared=40;
 S.login={day:1,last:today()};S.tut={map:1,tap:1,art:1,target:1,auto:1,summon:1,team:1,adv:1,vil:1,detail:1,intent:1,guard:1,master:1,sup:1};S.seen.intro=1;for(let i=0;i<40;i++)S.seen['r'+i+'.in']=1;viewForce();
 return[pick.length,S.team.length,H.filter(h=>!S.owned[h.id]).length]});
const q=f=>pg.evaluate(f);
/* 1) Sammlung: Stufe ändern OHNE store() -> muss sich im DOM zeigen */
await q(()=>show('vTeam'));await pg.waitForTimeout(600);
R.t1=await q(async()=>{const id=__ae.save.team[2];const tile=()=>{const e=document.querySelector(`#grid .tile[data-h="${id}"] .lv`);return e?e.textContent:'(fehlt)'};const a=tile();__ae.save.owned[id].lv=99;renderTeam();await new Promise(r=>setTimeout(r,400));return[a,tile()]});
/* 2) unveränderter Stand -> übersprungen */
R.t2=await q(()=>{const s0=VSTAT.skip;renderTeam();renderTeam();return VSTAT.skip-s0});
/* 3) Filter */
R.t3=await q(async()=>{const n0=document.querySelectorAll('#grid .tile').length;const el=ELS.find(e=>__ae.HEROES.some(h=>__ae.save.owned[h.id]&&h.el===e));document.querySelector(`#chips [data-f="${el}"]`).click();await new Promise(r=>setTimeout(r,400));const n1=document.querySelectorAll('#grid .tile').length;return[n0,n1,n1>0&&n1<n0]});
await q(()=>document.querySelector('#chips [data-f="alle"]').click());await pg.waitForTimeout(400);
/* 4) Suche */
R.t4=await q(async()=>{HQ3.q='zzzzzzz';renderTeam();const n=document.querySelectorAll('#grid .tile').length;const txt=document.getElementById('grid').textContent.includes('Keine Helden');HQ3.q='';renderTeam();await new Promise(r=>setTimeout(r,400));return[n,txt,document.querySelectorAll('#grid .tile').length>0]});
/* 5) Neuer Held kommt dazu (Zähler „n/1000“, §60) */
R.t5=await q(()=>{const n0=Object.keys(__ae.save.owned).length;const h=__ae.HEROES.find(h=>!__ae.save.owned[h.id]);__ae.save.owned[h.id]={lv:1,xp:0,aw:0,at:999,ev:0,kl:1,eq:[]};renderTeam();return[n0,document.getElementById('colN').textContent]});
await pg.waitForTimeout(500);
R.t5b=await q(()=>document.querySelectorAll('#grid .tile').length);
/* 6) Karte: Region wechseln */
R.m=await q(()=>{show('vMap');const a=document.getElementById('rName').textContent;document.getElementById('rNext').click();const b=document.getElementById('rName').textContent;document.getElementById('rPrev').click();return[a,b,document.getElementById('rName').textContent]});
/* 7) Ausrüstung */
R.g=await q(()=>{show('vGear');const n0=document.querySelectorAll('#igrid .tile').length;__ae.save.items.push({u:9001,t:'atk',r:3,L:5,v:5,n:'Test'});__ae.save.iu=9001;renderGear();return[n0,document.querySelectorAll('#igrid .tile').length]});
/* 8) Abenteuer: Edelsteine ändern (Anzeige über fmt, §75) */
R.a=await q(()=>{show('vAdv');const t=()=>document.getElementById('advTop').textContent;const a=t();__ae.save.gems+=777;renderAdv();return[a!==t(),t().includes(fmt(__ae.save.gems))]});
/* 9) Illustrationen nur bei Bedarf */
R.reqBefore=[...reqs];
R.art=await q(async()=>{const s=__ae.save;const b0=artOn();s.opt.hg=1;loadArt();await new Promise(r=>setTimeout(r,1500));return{before:b0,after:artOn(),ok:HIMG_OK}});
R.reqAfter=[...reqs].length;
R.errs=errs;console.log(JSON.stringify(R));
/* Auswertung */
let ok=0,bad=0;const chk=(n,c)=>{if(c)ok++;else{bad++;console.log('FEHLER: '+n)}};
chk('Aufbau: 30 Helden, Team 5, Helden ohne Besitz übrig',R.set[0]===30&&R.set[1]===5&&R.set[2]>0);
chk('1) Stufe ohne store() sichtbar',R.t1[0]!==R.t1[1]&&/\b99\b/.test(R.t1[1]));
chk('2) unveränderter Stand zweimal übersprungen',R.t2===2);
chk('3) Element-Filter verkleinert die Liste',R.t3[2]===true);
chk('4) Suche leer mit Hinweis, danach wieder Kacheln',R.t4[0]===0&&R.t4[1]===true&&R.t4[2]===true);
chk('5) neuer Held: Kachel und Zähler',R.t5b===R.t5[0]+1&&R.t5[1].startsWith((R.t5[0]+1)+'/'));
chk('6) Karte: Region wechselt und zurück',R.m[0]!==R.m[1]&&R.m[2]===R.m[0]);
chk('7) Ausrüstung: neues Teil erscheint',R.g[1]===R.g[0]+1);
chk('8) Abenteuer: Edelsteine aktualisiert',R.a[0]===true&&R.a[1]===true);
chk('9) keine Illustrationen/Hintergründe vor Bedarf',R.reqStart.length===0&&R.reqBefore.length===0);
chk('9) Illustrationen nach Einschalten geladen',R.art.before===false&&R.art.after===true&&R.art.ok>0&&R.reqAfter>R.reqBefore.length);
chk('keine Seitenfehler',R.errs.length===0);
console.log(`dirty-flags: ${ok}/${ok+bad} ok`+(bad?` · ${bad} FEHLER`:''));
await b.close();process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
