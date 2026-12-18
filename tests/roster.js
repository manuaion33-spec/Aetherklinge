/* Tests für den Roster (ab Patch 0.22, ab 4.2 mit Alchemist, ab Abyss-Magier 10 Rollen, ab 4.57 2er-Packs): 46 Helden, mindestens 4 je Rolle (10 Rollen), eigene Schwerpunkte, alle Fähigkeiten wirksam,
   Umwandlung alter Spielstände ohne verwaiste ids, Skill-Kurven, Ausrüstung/Wächterstein.
   Aufruf: node tests/roster.js <www> [Port]   (ohne Port: ohne Browser; mit Port: jeder Held im echten Kampf) */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const ctx={console,Math,JSON,Object,Array,Set,Map,Int16Array,Uint8Array};vm.createContext(ctx);
for(const f of['data.js','abilities.js','rates.js','sonder.js','modes.js','roster.js'])vm.runInContext(rd(f)+'\n',ctx,{filename:f});
vm.runInContext('this.X={gatePull,HEROES,RST,ABIL,ELS,ELEM,WK,ROLE,ROLEN,MODES,SND,maxEv,bondOf}',ctx);
const {gatePull,HEROES:H,RST,ABIL,ELS,ELEM,WK,ROLE,ROLEN,MODES,SND,maxEv,bondOf}=ctx.X;

console.log('1) Anzahl und Rollen');
ok(H.length===47&&H.every((h,i)=>h.id===i),'genau 47 Helden (46 regulär + Turm-Held Jin, §110), id = Position');
ok(RST.GROUPS.length===10,'10 Rollen');
const WANT=[['tank',['schild']],['atk',['grossschwert','axt']],['bal',['bogen','armbrust']],['mag',['stab']],['spd',['dolche']],['hex',['buch']],['alc',['flasche']],['flu',['puppenstab']],['ber',['doppelaxt']],['aby',['rissfokus']]];
RST.GROUPS.forEach((g,i)=>{const l=RST.byGroup(i);ok(l.length>=4,g.n+': mindestens 4 Helden (§107)');
  ok(l.every(h=>h.role===WANT[i][0]&&WANT[i][1].includes(h.w)),g.n+': Rolle '+WANT[i][0]+' und Waffe '+WANT[i][1].join('/'));
  ok(WANT[i][1].every(w=>l.some(h=>h.w===w)),g.n+': jede Waffe der Rolle kommt vor');
  ok(new Set(l.map(h=>h.el)).size===l.length,g.n+': lauter verschiedene Elemente');
  ok(new Set(l.map(h=>ABIL.patOf(h).n)).size===l.length,g.n+': lauter verschiedene Kunst-Muster');
  ok(new Set(l.map(h=>h.focus)).size===l.length,g.n+': lauter verschiedene Schwerpunkte');
  ok(l.every(h=>ROLE[h.role]&&ROLEN[h.role]),g.n+': Rollenwerte und Name vorhanden')});
ok(RST.byGroup(3).every(h=>h.art.t!=='heal')&&RST.byGroup(5).every(h=>h.art.t!=='heal'&&h.role==='hex'),'Magier und Hexenmeister machen Schaden (Hexenmeister: Flüche und DoTs, keine Heiler mehr)');
ok(ELS.every(e=>H.some(h=>h.el===e)),'alle 11 Elemente vertreten');
ok(new Set(H.map(h=>h.name)).size===H.length,'Namen eindeutig');
ok(H.every(h=>h.r===1&&maxEv(h)===19),'jeder Held kann von Stufe 1 bis 20 wachsen (Beschwören bleibt bei 14)');
ok(H.every(h=>!h.ex&&(!h.cat||h.cat==='turm'))&&H.filter(h=>h.cat).map(h=>h.id).join()==='46','keine Sonder-/Event-Helden mehr, genau ein Turm-Held (Jin, id 46)');
ok(H.every(h=>{const b=bondOf(h);return!b||(H[b.p]&&bondOf(H[b.p]).p===h.id&&(h.id>=40||RST.groupOf(H[b.p])===RST.groupOf(h)))}),'Seelenbund-Partner existiert und ist gegenseitig (bis id 39 dieselbe Rolle, ab 40 der Pack-Partner)');

console.log('2) Fähigkeiten');
const OPS=new Set(['dmg','status','fx','heal','gauge','shield','tbuff','cost','curse','pop']),CK=new Set(Object.keys(ABIL.CONDS)),TGK=new Set(Object.keys(ABIL.TG)),STATS=new Set(ABIL.LEAD.keys);
const condsOk=b=>!b.if||Object.keys(b.if).every(k=>CK.has(k));
const toOk=t=>!t.to||typeof t.to!=='string'||TGK.has(t.to);
for(const h of H){const s=ABIL.stepsOf(h),L=ABIL.leadOf(h),P=ABIL.passivesOf(h);
  ok(ABIL.isShow(h),h.name+': eigene Spezifikation');
  ok(s.pat&&s.steps.length>0,h.name+': Kunst-Muster '+(s.pat&&s.pat.n));
  ok([...s.steps,...s.extra].every(t=>OPS.has(t.op)&&toOk(t)&&condsOk(t)),h.name+': nur bekannte Bausteine/Ziele/Bedingungen');
  ok(s.bonus.every(condsOk)&&s.extra.length+s.bonus.length>0,h.name+': Twist vorhanden');
  ok(P.length>0&&P.every(t=>OPS.has(t.op)&&toOk(t)),h.name+': Passiv vorhanden');
  ok(L.length>=2&&L.every(b=>b.t==='aura'&&STATS.has(b.stat)&&b.sc&&condsOk(b)),h.name+': Anführer mit 2+ Bausteinen und Skalierung');
  ok(L.some(b=>!b.to)&&L.some(b=>b.to),h.name+': Anführer = Team-Basis + Förderung');
  ok(!!h.leadN&&ABIL.leadRows(h).length>0&&ABIL.artRows(h).some(r=>r.chip==='MUSTER'),h.name+': Anzeige (Anführer-Name, Zeilen, Muster)')}
{const sig=JSON.stringify(H.map(h=>ABIL.leadOf(h).map(b=>b.stat+(b.to?JSON.stringify(b.to):'')).join()));ok(new Set(JSON.parse(sig)).size===H.length,H.length+' verschiedene Anführerfähigkeiten')}
ok(ABIL.skMul('art',1)<ABIL.skMul('ms',1)&&ABIL.skMul('ms',1)<ABIL.skMul('ult',1),'Kunst < Meister < Ultra (Grundwert)');
for(const k of['art','ms','ult'])for(let l=1;l<10;l++)ok(ABIL.skMul(k,l+1)>ABIL.skMul(k,l),k+': Level '+(l+1)+' stärker als '+l);
ok(ABIL.skMul('ult',10)/ABIL.skMul('ult',1)>ABIL.skMul('ms',10)/ABIL.skMul('ms',1)&&ABIL.skMul('ms',10)/ABIL.skMul('ms',1)>ABIL.skMul('art',10)/ABIL.skMul('art',1),'Wachstum je Level: Ultra > Meister > Kunst');

console.log('3) Wachstum über die Stufen');
let prev=0;for(let ev=0;ev<14;ev++){const g=RST.grow(ev);ok(g>prev,'Stufe '+(ev+1)+' stärker');prev=g}
ok(Math.abs(RST.grow(4)-2.5)<1e-9&&Math.abs(RST.grow(13)-11.5)<1e-9,'Stufe 5 = ×2,5, Stufe 14 = ×11,5 (wie früher 5★ auf 14)');
ok(RST.artP(1)===1&&Math.abs(RST.artP(5)-1.72)<1e-9&&RST.artP(14)===RST.artP(5),'Kunstkraft wie früher (bis 5★ +18 % je Stern)');

console.log('4) Umwandlung alter Spielstände');
ok(RST.OLDN===1069,'Tabelle kennt alle 1069 alten Helden');
{let all=true;for(let i=0;i<RST.OLDN;i++){const m=RST.oldMap(i);if(!(m>=0&&m<24))all=false}ok(all,'jede alte id zeigt auf einen der ersten 24 (Alchemisten sind neu)');ok(RST.oldMap(5000)===-1,'unbekannte id → -1')}
{const s={owned:{48:{lv:42,xp:0,aw:0,at:1,eq:[1,2]},93:{lv:38,xp:0,aw:1,at:2,ev:2},119:{lv:24,xp:0,aw:0,at:3},239:{lv:35,xp:0,aw:0,at:4},271:{lv:22,xp:0,aw:0,at:5},900:{lv:10,xp:0,aw:0,at:6},1066:{lv:5,xp:0,aw:0,at:7}},
   team:[239,119,48,93,271],dex:{9:1,48:1,1066:1},hs:{48:2},arena:{opp:{n:'x',list:[{id:700}]}},dust:0,ess:{}};
  const r=RST.migrate(s);ok(r&&r.moved===7,'7 alte Helden umgewandelt');
  ok(Object.keys(s.owned).every(k=>+k>=0&&+k<24),'nur noch ids 0–23 im Besitz');
  ok(s.team.length>0&&s.team.every(id=>s.owned[id])&&new Set(s.team).size===s.team.length,'Team gültig, ohne Doppelte');
  ok(Object.keys(s.dex).every(k=>+k<24)&&Object.keys(s.owned).every(k=>s.dex[k]),'Lexikon nur mit gültigen ids, Besitz entdeckt');
  ok(Object.keys(s.hs).every(k=>+k<24),'Heldengeschichten umgewandelt');
  ok(s.arena.opp===null,'alter Arena-Gegner zurückgesetzt');
  ok(r.merged===7-Object.keys(s.owned).length&&s.dust===r.dust,'Doppelte als Sternenstaub/Essenz ausgezahlt');
  ok(Object.values(s.owned).every(o=>(o.ev|0)<=13),'Stufen bleiben bis 14');
  const k93=RST.oldMap(93);ok(s.owned[k93]&&((s.owned[k93].ev|0)+1)>=3,'beste Stufe bleibt erhalten');
  const snap=JSON.stringify(s);ok(RST.migrate(s)===null&&JSON.stringify(s)===snap,'zweiter Aufruf ändert nichts (Marke rst)')}
{const s={owned:{0:{lv:1,xp:0,aw:0,at:0}},team:[0],rst:RST.VER};ok(RST.migrate(s)===null,'neuer Spielstand wird nicht umgewandelt')}

console.log('5) Pools, Tor, Modi');
ok(MODES.NSTD===46,'Lexikon zählt 46');
ok(ELS.every(e=>MODES.trialPool(e).length>0&&MODES.trialPool(e).every(h=>h.el===e)),'Prüfungs-Belohnung: Roster-Held des Elements');
ok(MODES.ISLANDS.every(I=>H[I.hero]&&H[I.hero].el===I.el),'Inseln vergeben Roster-Helden ihres Elements');
ok(SND.list().length===0,'keine Sonder-Helden mehr');
{const st={gems:500,pity:0};const r=gatePull(st,10,false,'2026-12-13',()=>.5);ok(r&&r.length===10&&r.every(x=>x.h&&x.h.rst)&&r.some(x=>x.tier>=3),'Das eine Tor zieht nur Roster-Helden, im 10er mindestens ein 3★+')}

console.log('6) Quelltext');
const G=rd('game.js'),D=rd('draw.js'),I=rd('index.html'),M=rd('meta.js'),W3=rd('world3.js'),P3=rd('portal3.js');
const ord=['modes.js','roster.js','tbosses.js','game.js'].map(f=>I.indexOf('src="'+f+'"'));ok(ord.every((v,i)=>v>0&&(i===0||v>ord[i-1])),'Ladereihenfolge modes → roster → … → game');
ok(/RST\.migrate\(save\)/.test(G)&&G.indexOf('RST.migrate(save)')<G.indexOf('if(!HEROES[id]||!o'),'Umwandlung läuft vor dem Aussortieren unbekannter ids');
ok(/RST\.grow\(ev\)/.test(G),'Werte wachsen über RST.grow');
ok(/BYR=\[null,1,2,3,4,5\]\.map\(r=>r&&HEROES\.filter\(h=>!h\.ex&&!h\.cat\)\)/.test(G),'jeder Held in jedem Beschwörungs-Pool');
ok(/RST\.artP\(er\)/.test(D),'Kunstkraft mit der Stufe (formOf)');
ok(!/EVH\[/.test(M)&&!/h\.r>=rMin&&h\.r<=rMax/.test(M),'keine alten Pools in meta.js');
ok(/RST\.groupOf\(h\)\.k/.test(W3)&&/RST\.byGroup/.test(P3),'Filter und Portal nach Rollen');
ok(!/HEROES\[\d{3,}\]/.test(G+M+D+W3+P3),'keine festen alten Helden-ids');
ok(rd('roster.js').indexOf('document')<0&&!/ctx\.|getContext/.test(rd('roster.js')),'roster.js ohne DOM und Zeichnen');

if(!PORT){console.log(`${n} Prüfungen, ${bad} Fehler (ohne Browser)`);process.exit(bad?1:0)}

/* 7) Browser: jeder Held führt Kunst, Meisterkunst, Ultra und Passiv im echten Kampf aus; Ausrüstung wirkt */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:412,height:860}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(1500);
  const r=await pg.evaluate(async()=>{if(typeof endStory==='function')try{endStory()}catch(e){}save.tut=new Proxy({},{get:()=>1});
    save.opt.spd=50;const out=[];const W=ms=>new Promise(z=>setTimeout(z,ms));
    for(const h of HEROES){save.owned[h.id]={lv:60,xp:0,aw:0,at:h.id,ev:9,kl:5}}
    for(const [g,ids] of RST.GROUPS.flatMap((G0,g)=>{const a=RST.byGroup(g).map(x=>x.id),o=[];for(let i=0;i<a.length;i+=4)o.push([g,a.slice(i,i+4)]);return o})){save.team=[...ids,g===5?0:20];   /* höchstens 4 je Team, dazu ein Helfer (5er-Klassen in zwei Kämpfen) */
      const sd=customStage({L:20,el:'glut',kind:'test',title:'Test',n:1,waves:[[{t:'golem',el:'erde'},{t:'golem',el:'hain'},{t:'golem',el:'flut'}]],music:'battle'});startBattle(sd);await W(400);
      for(const u of heroes.filter(x=>ids.includes(x.id))){for(const f of foes){f.dead=false;f.hp=f.mhp=1e7}for(const x of heroes){x.hp=Math.max(1,Math.round(x.mhp*.4));x.dead=false}
        const f0=foes.reduce((s,f)=>s+f.hp,0),h0=heroes.reduce((s,x)=>s+x.hp,0),g0=heroes.reduce((s,x)=>s+(x.gauge||0),0),st0=foes.reduce((s,f)=>s+Object.values(f.st||{}).filter(v=>v>0).length,0);
        let e1='',e2='',e3='';try{await doArt(u,false)}catch(e){e1=e.message}try{await doArt(u,true)}catch(e){e2=e.message}try{await doUlt(u)}catch(e){e3=e.message}
        const f1=foes.reduce((s,f)=>s+f.hp,0),h1=heroes.reduce((s,x)=>s+x.hp,0),g1=heroes.reduce((s,x)=>s+(x.gauge||0),0),st1=foes.reduce((s,f)=>s+Object.values(f.st||{}).filter(v=>v>0).length,0);
        /* Passiv einzeln ausführen wie am Rundenende */
        for(const x of heroes){x.hp=Math.max(1,Math.round(x.mhp*.4));x.gauge=0}for(const f of foes)f.st={};u.fx=[];let pe='';const before=JSON.stringify([u.hp,u.gauge,(u.fx||[]).length,heroes.map(x=>x.hp+'/'+(x.gauge|0)).join(),foes.map(f=>JSON.stringify(f.st)).join()]);
        try{for(const ps of ABIL.passivesOf(u))await runStep(u,ps,artCtx(u,null),1,1,null,false,0)}catch(e){pe=e.message}
        const after=JSON.stringify([u.hp,u.gauge,(u.fx||[]).length,heroes.map(x=>x.hp+'/'+(x.gauge|0)).join(),foes.map(f=>JSON.stringify(f.st)).join()]);
        out.push({id:u.id,n:u.name,t:u.art.t,er:u.er,dmg:f0-f1,heal:h1-h0,gauge:g1-g0,st:st1-st0,pas:before!==after,err:[e1,e2,e3,pe].filter(Boolean).join('|')})}
      sd.endModal&&0;await W(100)}
    /* Ausrüstung und Wächterstein wirken auf die Werte */
    const h=HEROES[0];const s0=stats(h);const it=makeItem(40,5,++save.iu);it.t='hp';it.v=20;save.items.push(it);save.owned[0].eq=[it.u];const s1=stats(h);
    return{out,eq:{hp0:s0.hp,hp1:s1.hp,ghp:s1.ghp}}});
  for(const x of r.out){ok(!x.err,x.n+': Kunst/Meister/Ultra/Passiv ohne Fehler '+x.err);
    ok(x.dmg>0||x.t==='heal'&&x.heal>0,x.n+': Kunst wirkt ('+(x.t==='heal'?'Heilung '+x.heal:'Schaden '+x.dmg)+')');
    ok(x.er===10,x.n+': Stufe 10 im Kampf');ok(x.pas,x.n+': Passiv verändert etwas')}
  ok(r.out.length===46,'alle 46 regulären Helden im Kampf geprüft (Turm-Held Jin: tests/nachtklinge.js)');
  ok(r.eq.hp1>r.eq.hp0&&r.eq.ghp>0,'Ausrüstung erhöht die Werte (grüner Bonus '+r.eq.ghp+')');
  ok(!errs.length,'keine Seitenfehler '+errs.slice(0,3).join(' | '));
  console.log(`${n} Prüfungen, ${bad} Fehler`);await b.close();process.exit(bad?1:0)})();
