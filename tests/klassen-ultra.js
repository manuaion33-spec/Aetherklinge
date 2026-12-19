/* Tests für die Klassen-Ultra (Block 3, Rollen-Ultra-Patch, §122): je Rolle eine eigene Ultra-Handschrift aus www/ultrarole.js (ULTR),
   ausgeführt in doUlt nach dem Ultra-Zusatz mit den vorhandenen Bausteinen. Stufen I–V nach Entwicklungsstufe (6/10/14/17/20★), alle Deckel in ULTR.CFG.
   Aufruf: node tests/klassen-ultra.js <www-Ordner> [Port]  – ohne Port Daten, Deckel, Quelltext, Werkzeug und Leitplanken; mit Port echte Ultra je Rolle. */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const {loadGame}=require('./lib/helfer');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3],root=path.resolve(dir,'..');
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:'"\\])\/\/[^\n]*/g,'$1');
const BASE='b46eb82';   /* letzter Stand vor Block 3 (Gegnerstufen-Ausgleich, §121) */
const X=loadGame(dir,['data.js','abilities.js','rates.js','sonder.js','modes.js','roster.js','statusview.js','ultrarole.js'],['HEROES','RST','ABIL','SV','ULTR']);
const {HEROES:H,RST,ABIL,SV,ULTR}=X;
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const ROLES=RST.GROUPS.map(g=>g.role),STD=H.filter(h=>!h.cat);
const OPS=['dmg','status','curse','pop','fx','gauge'];

console.log('1) Rollen und Stufen');
ok(ROLES.length===10&&ULTR.ROLES.length===10&&ROLES.every(r=>ULTR.ROLES.includes(r)),'jede der 10 Rollen hat eine Klassen-Ultra ('+ULTR.ROLES.join(', ')+')');
ok(ULTR.check(ROLES).length===0,'Selbstprüfung ULTR.check() leer'+(ULTR.check(ROLES).length?': '+ULTR.check(ROLES).join(' | '):''));
ok(new Set(ULTR.ROLES.map(r=>ULTR.PLAN[r][0].n)).size===10,'zehn verschiedene Namen');
ok([[1,0],[5,0],[6,1],[9,1],[10,2],[13,2],[14,3],[16,3],[17,4],[19,4],[20,5],[25,5]].every(([er,t])=>ULTR.tier(er)===t),'Stufen: I ab 6★, II ab 10★, III ab 14★, IV ab 17★, V ab 20★, darunter keine');
ok(STD.every(h=>!ULTR.of(h,5)&&ULTR.steps(h,5).length===0),'unter 6★ (ohne Ultra) keine Klassen-Ultra');
ok(STD.every(h=>{const p=ULTR.of(h,20);return p&&p.role===h.role&&p.tier===5}),'alle '+STD.length+' Standard-Helden: Klassen-Ultra ihrer Rolle auf 20★');
{const J=H.find(h=>h.id===46);ok(J&&J.name==='Jin'&&ABIL.ultExtra(J).length>0&&!ULTR.of(J,20)&&ULTR.label(J,20)==='','Nachtklinge Jin (id 46) behält seine eigene Ultra-Erweiterung, keine Klassen-Ultra')}
ok(STD.every(h=>ABIL.ultExtra(h).length===0),'ABIL.ultExtra unverändert: kein Standard-Held bekommt dort etwas (die Klassen-Ultra ist ein eigener Weg)');
ok(ULTR.label({role:'aby',er:17})==='Leerenriss IV'&&ULTR.label({role:'tank',er:6})==='Bollwerk-Schwur I','Anzeige-Name mit Stufe (z. B. „Leerenriss IV“)');
ok(!ULTR.of(null)&&!ULTR.of({role:'xyz',er:20}),'unbekannte Rolle oder kein Held: nichts');
ok(Object.isFrozen(ULTR)&&Object.isFrozen(ULTR.PLAN)&&ULTR.ROLES.every(r=>Object.isFrozen(ULTR.PLAN[r])&&ULTR.PLAN[r].every(p=>Object.isFrozen(p)&&Object.isFrozen(p.steps)&&p.steps.every(s=>Object.isFrozen(s)))),'Plan-Tabelle eingefroren');
ok(ULTR.steps({role:'mag',er:12})===ULTR.steps({role:'mag',er:13}),'Nachschlagen liefert dieselbe Liste (keine Zuteilung im Kampf)');

console.log('2) Bausteine, Ziele, Deckel');
{const all=[];for(const r of ULTR.ROLES)for(const p of ULTR.PLAN[r])for(const s of p.steps)all.push([r,p.tier,s]);
 ok(all.every(([,,s])=>OPS.includes(s.op)),'nur vorhandene Bausteine ('+[...new Set(all.map(a=>a[2].op))].join(', ')+'), keine Heilung über Fremdwerte, keine feste Zahl');
 const fake={c:{id:0,el:'glut'},t:null,heroes:[{hp:5,mhp:10,dead:false,isHero:1},{hp:9,mhp:10,dead:false,isHero:1}],foes:[{hp:5,mhp:9,dead:false},{hp:8,mhp:9,dead:false}],turn:1,chain:0,mult:()=>1};
 ok(all.every(([,,s])=>{try{return ABIL.targets(s,fake).length>=1}catch(e){return false}}),'jedes Ziel ist ein vorhandenes ABIL-Ziel und findet etwas');
 const KN=Object.keys(SV.DEF||{});ok(all.filter(a=>a[2].op==='status').every(([,,s])=>s.k==='@el'||KN.includes(s.k)),'nur vorhandene Zustände aus SV.DEF (kein neuer Zustand)');
 ok(all.filter(a=>a[2].op==='pop').every(([,,s])=>KN.includes(s.st)&&KN.includes(s.then.k)),'Aufreißen nur vorhandener Zustände');
 ok(!all.some(([,,s])=>/hp|mhp/i.test(JSON.stringify(s))),'kein Anteil an Gegner- oder Helden-HP (Verhältnis bleibt auf Lv 1.600 bis 6000+ gleich)');
 ok(!all.some(([,,s])=>s.op==='fx'&&(s.stat==='crit'||s.stat==='aspd'||s.stat==='gauge')),'keine Krit-, Tempo- oder Ladungs-Wirkung (frei für Crit-Nuke; Nachschläge §110 unverändert)');
 ok(!all.some(([,,s])=>s.op==='status'&&s.k==='shld'&&s.to==='team')&&!all.some(([,,s])=>s.op==='shield'),'kein Team-Schild (der Schildstatus geht nur an den schwächsten Verbündeten; Platz für den Paladin-Schild)');
 ok(all.filter(a=>a[2].op==='fx').every(([,,s])=>/^ultr\|/.test(s.id)&&s.stack&&(s.stack.mode==='replace'||s.stack.max===1)),'Wirkungen mit eigener Kennung und ohne Stapeln (zwei gleiche Rollen verdoppeln nichts)');
 for(const r of ULTR.ROLES){const a=ULTR.PLAN[r][0].steps,b=ULTR.PLAN[r][4].steps;const num=v=>typeof v==='number'?Math.abs(v):0,w=s=>num(s.k)+num(s.v)+num(s.n);ok(b.reduce((x,s)=>x+w(s),0)>a.reduce((x,s)=>x+w(s),0),r+': Stufe V stärker als Stufe I')}
 const C=ULTR.CFG;let one=0,area=0;for(const [,,s] of all){if(s.op==='dmg'&&s.to!=='foeAll')one=Math.max(one,s.k*(s.hits?s.hits.base:1));if((s.op==='dmg'&&s.to==='foeAll')||s.op==='pop')area=Math.max(area,s.k)}
 ok(one<=C.dmgOne&&area<=C.dmgAll,'Zusatzschaden: Einzelziel höchstens ×'+C.dmgOne+' (größter '+one.toFixed(2)+'), Fläche höchstens ×'+C.dmgAll+' je Ziel (größter '+area.toFixed(2)+') der Ultra-Kraft');
 ok(all.filter(a=>a[2].op==='gauge').every(([,,s])=>s.v<=C.gaugeMax)&&all.filter(a=>a[2].n!=null&&a[2].op!=='curse').every(([,,s])=>s.n<=C.durMax),'Leiste ≤ '+C.gaugeMax+', Dauer ≤ '+C.durMax+' Runden');
 ok(all.filter(a=>a[2].op==='curse').every(([,,s])=>s.n<=2),'Fluch-Stapel je Ultra höchstens 2 (Deckel '+ABIL.POW.curse.cap+' bleibt)');
 {const t=ULTR.PLAN.tank[4].steps.find(s=>s.stat==='taken');ok(t&&t.v>=-15&&ABIL.LIM.mul.taken[0]<=1+t.v/100,'Tank: erlittener Schaden höchstens −15 %, innerhalb von ABIL.LIM (Schutz-Deckel 75 % in strike bleibt, §113)')}
 {const b=ULTR.PLAN.ber[4].steps.find(s=>s.stat==='dmg');ok(b&&1+b.v/100<=ABIL.LIM.mul.dmg[1],'Berserker: Schaden +'+b.v+' % innerhalb von ABIL.LIM.mul.dmg')}
 ok(STD.every(h=>ULTR.steps(h,20).every(s=>{try{return typeof ABIL.descStep(s)==='string'&&!/undefined|NaN/.test(ABIL.descStep(s))}catch(e){return false}})),'Beschreibung jedes Bausteins (ABIL.descStep) ohne „undefined“')}

console.log('3) Reine Regeln, Einbindung');
{const U=strip(rd('ultrarole.js'));
 ok(!/document|window|localStorage|\bsave\b|Math\.random|Date\.|performance|new (Map|Set|WeakMap)|requestAnimationFrame|setTimeout/.test(U),'ultrarole.js: kein DOM, kein Spielstand, kein Zufall, keine Uhr, kein Zwischenspeicher');
 const ix=rd('index.html'),S=[...ix.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]);
 ok(S.indexOf('ultrarole.js')===S.indexOf('relics.js')+1&&S.indexOf('ultrarole.js')>S.indexOf('abilities.js')&&S.indexOf('ultrarole.js')<S.indexOf('game.js'),'Ladereihenfolge: abilities … relics, ultrarole, … game');
 const G=rd('game.js'),i0=G.indexOf('async function doUlt(h)'),i1=G.indexOf('async function after()'),du=G.slice(i0,i1);
 ok(/ABIL\.ultExtra\(h\)[\s\S]*ULTR\.of\(h\)[\s\S]*relicCast\(h,'ult'\)/.test(du),'doUlt: Ultra-Zusatz, dann Klassen-Ultra, dann Relikt');
 ok(/for\(const s of ru\.steps\)\{if\(!alive\(foes\)\.length\)break;await runStep\(h,s,artCtx\(h,pickTarget\(\)\),p,1,null,sd\.rule&&sd\.rule\.k==='noheal',0\)\}/.test(du),'Bausteine laufen über runStep mit der Ultra-Kraft p (kein Sonderfall je Rolle in game.js)');
 ok(/typeof ULTR!=='undefined'/.test(du),'abgesichert, falls ultrarole.js fehlt');
 ok(!/\b(tank|krieger|schuetze|magier|assassine|hexenmeister|alchemist|fluchweber|berserker|abyss)\b|role===/.test(du.slice(du.indexOf('ULTR.of(h)'),du.indexOf('relicCast'))),'kein Rollen-Name im Kampfcode');
 const fns=['drawBattle','drawHero','drawHeroUnit','drawFoe','stepBattle','loop'];ok(fns.every(f=>{const a=G.indexOf('function '+f+'(');if(a<0)return true;const b=G.indexOf('\nfunction ',a+10);return!/ULTR\./.test(G.slice(a,b<0?a+5000:b))}),'keine Klassen-Ultra im Zeichner oder in der Bild-Schleife');
 ok(/Klassen-Ultra „'\+esc\(ULTR\.label\(h,er\)\)\+'“: '\+ULTR\.steps\(h,er\)\.map\(s=>ABIL\.descStep\(s\)\)/.test(G),'Heldenseite (Reiter Ultra): Name und Bausteine der Klassen-Ultra aus denselben Daten')}

console.log('4) Balance-Messung (tools/sim-mischteam.js, rult)');
{const tool=path.join(root,'tools','sim-mischteam.js');
 const run=o=>JSON.parse(cp.execFileSync('node',[tool,dir,JSON.stringify(Object.assign({n:24,floors:[120,600],kl:5,json:1},o))],{encoding:'utf8',timeout:300000}));
 for(const er of[8,20]){const j=run({er,rult:1,rref:1});const w=[];for(const L in j.res)for(const r in j.res[L].roles)if(r!=='tank')w.push(j.res[L].roles[r].win);
  const lo=Math.min(...w),hi=Math.max(...w);console.log('   '+er+'★, mit Klassen-Ultra kalibriert: Siege der neun Rollen (ohne Tank) '+lo+'–'+hi+' %');
  ok(lo>=25&&hi<=80,er+'★: keine Rolle fällt heraus ('+lo+'–'+hi+' %, erwartet 25–80)')}
 let oldSrc=null;try{oldSrc=cp.execSync('git show '+BASE+':tools/sim-mischteam.js',{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']})}catch(e){}
 if(oldSrc===null)console.log('   (alter Stand des Werkzeugs nicht vorhanden: Vergleich übersprungen)');
 else{const tmp=path.join(require('os').tmpdir(),'sim-mischteam-vor-block3-'+process.pid+'.js');fs.writeFileSync(tmp,oldSrc);
  try{const arg=JSON.stringify({n:4,floors:[60,120],json:1}),a0=cp.execFileSync('node',[tmp,dir,arg],{encoding:'utf8'}),a1=cp.execFileSync('node',[tool,dir,arg],{encoding:'utf8'});
   ok(a0===a1,'Werkzeug ohne rult rechnet byte-gleich wie vor Block 3 (Vergleich mit '+BASE+')')}finally{fs.unlinkSync(tmp)}}}

console.log('5) Leitplanken gegen den Stand vor Block 3 ('+BASE+')');
const git=a=>{try{return cp.execSync('git '+a,{cwd:root,stdio:['ignore','pipe','ignore'],encoding:'utf8'})}catch(e){return null}};
const OWN=((git('log --diff-filter=A --format=%H -- tests/klassen-ultra.js')||'').trim().split('\n').pop()||'').trim(),END=OWN?' '+OWN:'';
{let ch=git('cat-file -e '+BASE)===null?null:(git('diff --name-only '+BASE+END+' -- .')||'').split('\n').filter(Boolean);
 if(ch===null)console.log('   (Basis-Commit nicht vorhanden, Leitplanken übersprungen)');else{
  const untracked=OWN?[]:(git('ls-files --others --exclude-standard')||'').split('\n').filter(Boolean),all=ch.concat(untracked);
  ok(!all.some(f=>f.startsWith('android/')),'android/ unverändert');ok(!all.includes('www/guard.js'),'guard.js unverändert');ok(!all.includes('tests/sim-unabhaengig.js'),'tests/sim-unabhaengig.js unverändert');
  ok(!all.some(f=>f.startsWith('www/img/')||f.startsWith('www/audio/')),'www/img und www/audio unverändert');ok(!all.includes('www/roster.js'),'roster.js unverändert (Nachtklinge Jin, id 46)');
  ok(!all.some(f=>/\.css$/.test(f)),'keine Stylesheets geändert');
  const sv=git('diff '+BASE+END+' -- www/game.js www/meta.js')||'',add=sv.split('\n').filter(l=>/^\+[^+]/.test(l));
  ok(!add.some(l=>/\bsave\.[a-zA-Z_.]+/.test(l)),'kein neuer Zugriff auf den Spielstand (kein neues Feld)');
  ok(!add.some(l=>/new (Map|Set|WeakMap)\b/.test(l)),'kein neuer Zwischenspeicher')}}
{const gr=fs.readFileSync(path.join(root,'android','app','build.gradle'),'utf8');ok(/versionCode\s+95\b/.test(gr)&&/versionName\s+"3\.8\.1"/.test(gr),'versionCode 95 / versionName 3.8.1')}

if(!PORT){console.log(n+' Prüfungen, '+bad+' Fehler (ohne Browser)');process.exit(bad?1:0)}

(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const pg=await (await b.newContext({viewport:{width:360,height:640}})).newPage();const errs=[];
  pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
  await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(300);
  await pg.evaluate(()=>{save.tut=new Proxy({},{get:()=>1});save.seen=save.seen||{};save.seen['r0.in']=1;if(typeof closeModal==='function')closeModal()});
  const R=await pg.evaluate(async()=>{const out={roles:{},err:[]};const pick=r=>HEROES.find(h=>h.role===r&&!h.cat).id;
    const teams=[['tank','atk','bal','mag','spd'],['hex','alc','flu','ber','aby']];
    for(const tm of teams){const ids=tm.map(pick);save.opt.spd=50;for(const h of HEROES)save.owned[h.id]={lv:60,xp:0,aw:0,at:h.id,ev:9,kl:5};
      for(const id of ids){save.owned[id].ev=20-HEROES[id].r;save.owned[id].lv=maxLv(HEROES[id])}save.team=ids;closeModal();
      startBattle(customStage({L:20,el:'glut',kind:'test',title:'Test',n:1,waves:[[{t:'golem',el:'erde'},{t:'golem',el:'hain'},{t:'golem',el:'flut'}]],music:'battle'}));
      await new Promise(r=>setTimeout(r,600));let q=77;Math.random=()=>{q=(q*16807)%2147483647;return q/2147483647};
      const U=id=>heroes.find(h=>h.id===id);
      const reset=()=>{buffT=buffA=critT=0;shield=0;chain=0;for(const f of foes){f.dead=false;f.hp=f.mhp=1e7;f.st={};f.sp={};f.cs=0}for(const x of heroes){x.hp=x.mhp;x.dead=false;x.fx=[];x.st={};x.gauge=0;x.m0=null}};
      for(let i=0;i<5;i++){const r=tm[i],u=U(ids[i]);if(!u){out.err.push('kein Held '+r);continue}
        reset();if(r==='aby')foes[0].st={riss:3};heroes[(i+1)%5].hp=Math.round(heroes[(i+1)%5].mhp*.3);const s0=foes.reduce((s,f)=>s+f.hp,0);
        let e='';try{await doUlt(u)}catch(x){e=x.message}
        const low=heroes[(i+1)%5];
        out.roles[r]={id:u.id,er:u.er,lbl:ULTR.label(u),err:e,dmg:s0-foes.reduce((s,f)=>s+f.hp,0),
          st:foes.map(f=>Object.keys(f.st).filter(k=>f.st[k]>0)),cs:foes.map(f=>ABIL.curseOf(f)),
          fxTeam:heroes.map(x=>(x.fx||[]).filter(z=>/^ultr\|/.test(z.id)).map(z=>z.stat+':'+z.v)),
          lowSt:Object.keys(low.st).filter(k=>low.st[k]>0),selfG:u.gauge,
          nan:foes.some(f=>!isFinite(f.hp))||heroes.some(x=>!isFinite(x.hp))}}}
    /* Heldenseite: Text der Klassen-Ultra im Reiter Ultra */
    {const h=HEROES.find(x=>x.role==='mag'&&!x.cat);closeModal();openDetail(h);await new Promise(r=>setTimeout(r,200));const bt=document.querySelector('#dBands [data-bt="ult"]');if(bt)bt.click();await new Promise(r=>setTimeout(r,200));out.page=(document.getElementById('dBands')||{}).textContent||''}
    return out});
  const S=R.roles,has=(r,k)=>S[r]&&S[r].st.every(l=>l.includes(k));
  ok(!R.err.length&&Object.values(S).every(x=>!x.err&&!x.nan),'zehn echte Ultras ohne Fehler, keine NaN-Werte'+(R.err.concat(Object.values(S).map(x=>x.err).filter(Boolean)).join(' | ')));
  ok(Object.values(S).every(x=>/ V$/.test(x.lbl)&&x.er===20),'alle zehn auf 20★ mit Stufe V ('+Object.entries(S).map(([r,x])=>x.lbl).join(', ')+')');
  ok(S.tank&&S.tank.fxTeam.every(l=>l.includes('taken:-15'))&&S.tank.lowSt.includes('shld'),'Tank: Team −15 % erlittener Schaden, Schildstatus am schwächsten Verbündeten');
  ok(has('atk','brk')&&S.atk.fxTeam.every(l=>l.includes('atk:16')),'Krieger: Rüstungsbruch auf allen Gegnern, Team-Angriff +16 %');
  ok(S.bal&&S.bal.st.some(l=>l.includes('aeth')),'Schütze: Aetherbruch auf dem stärksten Gegner');
  ok(S.mag&&S.mag.st.every(l=>l.length>0),'Magier: Elementstatus auf allen Gegnern ('+S.mag.st.map(l=>l.join('+')).join(' | ')+')');
  ok(S.spd&&S.spd.selfG>=26,'Assassine: Kunstladung nach dem Todesstoß ('+S.spd.selfG+')');
  ok(S.hex&&S.hex.cs.every(c=>c>=2),'Hexenmeister: Fluch-Stapel auf allen Gegnern ('+S.hex.cs.join('/')+')');
  ok(has('alc','gift'),'Alchemist: Gift auf allen Gegnern');
  ok(has('flu','fluch')&&S.flu.lowSt.includes('kont'),'Fluchweber: Fluch auf allen Gegnern, Puppe (Konter) am schwächsten Verbündeten');
  ok(has('ber','blut')&&S.ber.fxTeam.some(l=>l.includes('dmg:30')),'Berserker: Blutung auf allen Gegnern, eigener Schaden +30 %');
  ok(has('aby','riss')&&S.aby.st[0].includes('sog'),'Abyss: Raumriss aufgerissen (Leerensog), neue Risse auf allen Gegnern');
  ok(/Klassen-Ultra „Arkane Nachwelle/.test(R.page),'Heldenseite: Klassen-Ultra im Reiter Ultra');
  ok(!errs.length,'keine Seitenfehler'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
  await b.close();console.log(n+' Prüfungen, '+bad+' Fehler (mit Browser)');process.exit(bad?1:0)})().catch(e=>{console.log('FEHLER:',e.message);process.exit(1)});
