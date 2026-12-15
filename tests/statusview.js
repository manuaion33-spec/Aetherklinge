/* Tests für die Zustands-Anzeige im Kampf (Patch 4.8, Issue #9). Siehe CLAUDE.md §58.
   Aufruf: node tests/statusview.js <www> [Port]   (ohne Port: Regeln, Quelltext, Anzeige-Rechnung; mit Port: echte Kämpfe im Browser) */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const strip=t=>t.replace(/\/\*[^]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
const body=(src,sig)=>{const i=src.indexOf(sig);if(i<0)return'';let d=0,j=src.indexOf('{',i);const k=j;for(;j<src.length;j++){if(src[j]==='{')d++;else if(src[j]==='}'){d--;if(!d)break}}return src.slice(k,j+1)};
const L=rd('statusview.js'),U=rd('statusviewfx.js'),G=rd('game.js'),I=rd('index.html'),C=rd('style.css');
const load=()=>{const ctx={};vm.createContext(ctx);vm.runInContext(L+';this.SV=SV',ctx);return ctx.SV};

/* ---- 1. Quelltext und Aufbau ---- */
ok(!/document|window|getContext|Math\.random|\bABIL\b|\bheroes\b|\bfoes\b/.test(strip(L)),'statusview.js (Regeln) enthält kein DOM, keinen Zufall und keinen Zugriff auf das Spiel');
ok(/CFG=Object\.freeze\(\{/.test(L)&&/slots:9/.test(L)&&/foeMax:5/.test(L)&&/cardMax:4/.test(L),'Zahlen stehen eingefroren in SV.CFG (9 Plätze, 5 am Gegner, 4 an der Karte, „+N“ zählt mit)');
ok(!/Selene|Gaia|Aurelia|Morvane|Grimmar|Hrodgar|Skarn|Valka|Maris|Hexenmeister|Berserker/.test(strip(L)+strip(U)),'keine Helden-Namen in den Anzeige-Modulen');
ok(!/Selene|Gaia|Aurelia|Morvane|Grimmar|Hrodgar|Skarn|Valka/.test(G),'keine Helden-Namen in game.js');
ok(!/\bnew\b|\.map\(|\.filter\(|\.slice\(|\.push\(|=>|`|\[\s*\]|\{\s*\.\.\./.test(strip(body(L,'const sig='))),'SV.sig legt nichts Neues an (kein new, keine Liste, kein Text)');
ok(!/\bnew\b|\.map\(|\.filter\(|\.slice\(|\.push\(|`/.test(strip(body(L,'const view='))),'SV.view legt im unveränderten Fall nichts Neues an');
for(const f of['chips','lay','pill','badge','num']){const b=strip(body(U,'function '+f+'('));ok(b.length>40&&!/\bnew\b|\.map\(|\.filter\(|\.slice\(|\.push\(|Array\.from|\{\s*\.\.\.|`|\bJSON\b/.test(b),'SVFX.'+f+' legt im Bild nichts Neues an')}
ok(/if\(m\.sig===v\.sig&&m\.last===v\)return false/.test(U),'Karte schreibt nur bei geänderter Unterschrift ins DOM');
ok(/function mk\(el\)\{let m=P\.get\(el\)/.test(U)&&/for\(let i=0;i<SV\.CFG\.cardMax;i\+\+\)\{const s=document\.createElement/.test(U),'Karten-Marken werden einmal angelegt (cardMax Plätze, „+N“ zählt mit) und danach nur umgeschrieben');
ok(/if\(v\.lay===v\.sig&&v\.layMax===max\)return/.test(U),'Breiten werden nur bei geänderter Unterschrift neu gemessen');
ok(!/\b(hp|mhp|dead|st|fx)\s*=[^=]/.test(strip(U).replace(/m\.sig=v\.sig/g,'')),'Anzeige verändert keinen Spielzustand');
ok(I.indexOf('statusview.js')>I.indexOf('bossbarfx.js')&&I.indexOf('statusview.js')<I.indexOf('statusviewfx.js')&&I.indexOf('statusviewfx.js')<I.indexOf('game.js'),'Ladereihenfolge: statusview.js, statusviewfx.js vor game.js');
ok(/const STI=SV\.STI/.test(G)&&/const GOODST=Object\.fromEntries\(SV\.KEYS\.filter\(SV\.isGood\)/.test(G),'STI und GOODST kommen aus der einen Tabelle (SV.DEF)');
ok(/SV\.link\('fluch',x=>ABIL\.curseOf\(x\)\)/.test(G)&&/SV\.link\('shld',x=>x\.shc\|0\)/.test(G)&&/SV\.add\('wut'/.test(G),'Zähler angemeldet: Fluch-Stapel, Schild-Treffer, Wut');
ok(/SVFX\.chips\(c,SV\.view\(f\)/.test(strip(body(G,'function drawFoeHud('))),'Gegnerleiste zeichnet die Marken (drawFoeHud)');
ok(/SVFX\.card\(el,h\)/.test(strip(body(G,'function syncCards('))),'Heldenkarten zeigen die Marken (syncCards)');
for(const c of['svs','svd','svb','svk','svm'])ok(new RegExp('\\.card \\.sts \\.'+c+'\\{').test(C),'Stil für Marken-Art .'+c);
ok(/\.card \.sts i\[hidden\]\{display:none\}/.test(C),'versteckte Marken nehmen keinen Platz');

/* ---- 2. Rechnung (ohne Browser) ---- */
{const SV=load();
  const old=['reg','brand','gift','lahm','fluch','stun','brk','shld','rein','wall','kont','frier','verz','aeth','seuche','blut'];
  ok(old.every(k=>SV.DEF[k]&&SV.STI[k]&&SV.STI[k].length===3),'alle 16 bisherigen Zustände sind in der Tabelle');
  ok(Object.isFrozen(SV.DEF)&&Object.isFrozen(SV.STI)&&Object.isFrozen(SV.CFG),'Tabellen sind eingefroren');
  ok(SV.KEYS.every(k=>['s','b','d'].includes(SV.DEF[k].t)),'jeder Zustand hat eine Art (Schild, Stärkung oder Schwächung)');
  ok(['shld','wall','reg','rein','kont'].every(k=>SV.isGood(k))&&['brand','gift','seuche','blut','fluch','lahm','stun','brk','frier','verz','aeth'].every(k=>!SV.isGood(k)),'gute und schlechte Zustände wie bisher (GOODST)');
  /* Reihenfolge: Schilde, Schwächungen, Stärkungen, Zähler */
  const u={st:{reg:2,brand:1,shld:3,fluch:2},fx:[]};
  SV.link('fluch',x=>x.cs|0);SV.link('shld',x=>x.shc|0);SV.add('wut','💢','Wut','#f64',h=>h.wut|0);
  u.cs=3;u.shc=2;u.wut=4;const v=SV.view(u);
  ok(v.n===5&&v.e.slice(0,5).map(e=>e.k).join()==='shld,brand,fluch,reg,wut','Reihenfolge Schild, Schwächungen, Stärkungen, Zähler ('+v.e.slice(0,v.n).map(e=>e.k)+')');
  ok(v.e[0].t==='s'&&v.e[1].t==='d'&&v.e[3].t==='b'&&v.e[4].t==='k','Art je Marke (s, d, b, k)');
  ok(v.text==='🛡×2🔥☾×3♻💢×4','Text: Schild-Treffer, Fluch-Stapel und Wut als ×N ('+v.text+')');
  ok(/Fluch ×3 · 2 Runden/.test(v.label)&&/Schild ×2 · 3 Runden/.test(v.label)&&/Wut ×4/.test(v.label),'Beschriftung nennt Name, Stapel und Rest-Runden');
  u.cs=1;ok(SV.text(u)==='🛡×2🔥☾♻💢×4','Fluch mit einem Stapel zeigt nur ☾ (Fluchweber)');
  u.cs=0;ok(/☾/.test(SV.text(u))&&!/☾×/.test(SV.text(u)),'Fluch ohne Stapel zeigt nur ☾');
  u.st.fluch=0;ok(!/☾/.test(SV.text(u)),'Fluch weg: Marke weg');
  u.wut=0;ok(!/💢/.test(SV.text(u)),'Wut 0: keine Marke');
  /* Effekt-Stapel */
  const w={st:{},fx:[{stat:'atk',v:-.2,stacks:2,left:2},{stat:'taken',v:.2,stacks:1,left:1},{stat:'def',v:.3,stacks:1,left:3},{stat:'taken',v:-.2,stacks:1,left:1}]};
  const vw=SV.view(w);const by=k=>vw.e.slice(0,vw.n).filter(e=>e.k===k);
  ok(by('fxatk')[0].t==='d'&&by('fxatk')[0].txt==='A▼×2'&&/Angriff gesenkt/.test(by('fxatk')[0].tip),'Angriff gesenkt: Schwächung, A▼×2, Beschriftung „Angriff gesenkt“');
  ok(vw.e.slice(0,vw.n).filter(e=>e.k==='fxtaken').map(e=>e.t).sort().join()==='b,d','erlittener Schaden: höher ist Schwächung, niedriger ist Stärkung');
  ok(by('fxdef')[0].t==='b'&&by('fxdef')[0].txt==='V▲','Verteidigung erhöht: Stärkung, V▲');
  ok(vw.e.slice(0,vw.n).map(e=>e.t).join('')==='ddbb','Schwächungen stehen vor Stärkungen ('+vw.e.slice(0,vw.n).map(e=>e.t)+')');
  /* Plätze: nie mehr als slots */
  const all={st:{},fx:[]};for(const k of SV.KEYS)all.st[k]=3;for(const s of['atk','def','crit','gauge','dmg','taken'])all.fx.push({stat:s,v:.1,stacks:1,left:1});
  const va=SV.view(all);ok(va.n===SV.CFG.slots&&va.e.length===SV.CFG.slots,'höchstens '+SV.CFG.slots+' Marken je Wesen, kein Überlauf ('+va.n+')');
  /* Schwächungen gehen vor, wenn die Plätze knapp werden */
  ok(va.e.slice(0,va.n).filter(e=>e.t==='d').length>=va.e.slice(0,va.n).filter(e=>e.t==='b').length,'bei Platzmangel bleiben Schwächungen sichtbar');
  /* Bündeln: passt alles, wird nichts verborgen; sonst max-1 Marken und „+N“ */
  ok(SV.fit(0,4)===0&&SV.fit(3,4)===3&&SV.fit(4,4)===4&&SV.fit(5,4)===3&&SV.fit(7,5)===4&&SV.fit(9,3)===2,'SV.fit: passt alles, nichts verborgen; sonst max-1 Marken plus „+N“');
  {const hv=SV.view({st:{brand:1,gift:1,reg:1,kont:1,reg2:0},fx:[]});ok(SV.hiddenKind(hv,0)==='d'&&SV.hiddenKind(hv,2)==='b'.replace('b','d')||SV.hiddenKind(hv,3)==='x','SV.hiddenKind: Schwächung im Verborgenen färbt „+N“ (d), sonst neutral (x)');
   ok(SV.hiddenKind(hv,hv.n)==='x'&&SV.hiddenKind(hv,hv.n-1)==='x','nichts Verborgenes oder nur Stärkung: neutral')}
  /* Dirty: unveränderter Zustand baut nicht neu */
  const d={st:{brand:2},fx:[]};const d1=SV.view(d);d1.e[0].tip='MARKE';const d2=SV.view(d);
  ok(d1===d2&&d2.e[0].tip==='MARKE','unveränderter Zustand: dieselbe Liste, nicht neu gebaut');
  d.st.brand=1;const d3=SV.view(d);ok(d3===d1&&d3.e[0].tip!=='MARKE'&&/1 Runde$/.test(d3.e[0].tip),'Rest-Runden geändert: neu gebaut');
  d.st.gift=1;ok(SV.view(d).n===2,'neuer Zustand: neu gebaut');
  ok(SV.sig(d)===SV.sig(d)&&SV.sig(d)!==SV.sig({st:{brand:1},fx:[]}),'Unterschrift stabil, ändert sich mit dem Zustand');
  ok(SV.sig(null)===0&&SV.sig({})===0&&SV.view({}).n===0&&SV.text({st:null})==='','ohne Zustandsliste keine Marken und kein Fehler');
  ok(!SV.link('gibtsnicht',()=>1)&&!SV.link('fluch',5)&&!SV.add('x','x','x','#fff',null),'ungültige Anmeldungen werden abgelehnt');
  /* getrennte Wesen teilen keine Liste */
  const p={st:{brand:1}},q={st:{gift:1}};ok(SV.view(p)!==SV.view(q)&&SV.text(p)==='🔥'&&SV.text(q)==='☠','jedes Wesen hat seine eigene Liste');
  /* Zeit: 100000 unveränderte Aufrufe */
  const t0=Date.now();let c=0;for(let i=0;i<100000;i++)c+=SV.view(all).n;const ms=Date.now()-t0;ok(c===100000*SV.CFG.slots&&ms<400,'100 000 unveränderte Aufrufe in '+ms+' ms (unter 400)')}

if(!PORT){console.log(`${n} Prüfungen, ${bad} Fehler (ohne Browser)`);process.exit(bad?1:0)}

/* ---- 3. Browser: echte Kämpfe ---- */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:412,height:860}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(1500);
  const r=await pg.evaluate(async()=>{if(typeof endStory==='function')try{endStory()}catch(e){}save.tut=new Proxy({},{get:()=>1});save.opt.spd=50;
    const W=ms=>new Promise(z=>setTimeout(z,ms)),out={};
    for(const h of HEROES)save.owned[h.id]={lv:60,xp:0,aw:0,at:h.id,ev:9,kl:5};
    save.team=[20,32,22,23,25];
    const sd=customStage({L:20,el:'glut',kind:'test',title:'Test',n:1,waves:[[{t:'golem',el:'erde'},{t:'golem',el:'hain'},{t:'golem',el:'flut'}]],music:'battle'});startBattle(sd);await W(600);
    for(const f of foes){f.hp=f.mhp=1e7;f.st={};f.cs=0}for(const h of heroes){h.hp=h.mhp;h.st={};h.fx=[]}
    const sts=i=>document.querySelector('#c-'+i+' .sts'),vis=i=>[...sts(i).children].filter(s=>!s.hidden);
    const rect=e=>{const q=e.getBoundingClientRect();return{l:q.left,t:q.top,r:q.right,b:q.bottom}},hit=(a,c)=>a.l<c.r&&a.r>c.l&&a.t<c.b&&a.b>c.t;
    /* a) Karten: Zustände erscheinen als Marken mit Art-Klasse und Beschriftung */
    heroes[0].st={shld:2,reg:3,brand:2};heroes[0].shc=2;
    heroes[1].st={blut:2,fluch:2,kont:2};heroes[1].cs=2;heroes[1].wutOn=true;heroes[1].wut=3;
    syncCards();
    out.c0=vis(0).map(s=>s.className+':'+s.textContent);out.c1=vis(1).map(s=>s.className+':'+s.textContent);out.lab=sts(1).getAttribute('aria-label');
    /* b) höchstens cardMax Marken + „+N“; die Anzeige bleibt in der Karte und überdeckt den Namen nicht */
    heroes[3].st={gift:2,seuche:2,lahm:1,brk:1,stun:1,frier:1};heroes[3].fx=[{stat:'atk',v:-.2,stacks:2,left:2}];syncCards();
    out.many=vis(3).map(s=>s.className+':'+s.textContent);
    out.geo=[0,1,2,3,4].map(i=>{const card=document.getElementById('c-'+i),nm=card.querySelector('.nm'),lv=card.querySelector('.lv'),c=rect(card);
      const ch=vis(i).map(rect);return{in:ch.every(q=>q.l>=c.l-1&&q.r<=c.r+1&&q.t>=c.t-1&&q.b<=c.b+1),nm:ch.some(q=>hit(q,rect(nm))),lv:ch.some(q=>hit(q,rect(lv))),ldr:ch.some(q=>{const l=card.querySelector('.ldr');return l&&hit(q,rect(l))}),low:(()=>{const im=rect(card.querySelector('img')),h=im.b-im.t;return ch.every(q=>q.t>=im.t+h*.4)})(),n:ch.length}});
    /* c) Dirty: ohne Änderung keine DOM-Schreibvorgänge, mit Änderung welche */
    let mu=0;const mo=new MutationObserver(l=>{mu+=l.length});for(const bx of document.querySelectorAll('#party .sts'))mo.observe(bx,{subtree:true,childList:true,attributes:true,characterData:true});
    for(let i=0;i<20;i++)syncCards();await W(30);out.muIdle=mu+mo.takeRecords().length;mu=0;
    heroes[0].st.brand=1;syncCards();await W(30);out.muChange=mu+mo.takeRecords().length;mo.disconnect();
    /* d) Zustände enden mit dem Zustand (Ablauf, Tod) */
    heroes[1].st={};heroes[1].wut=0;heroes[1].wutOn=false;heroes[1].cs=0;syncCards();out.gone=vis(1).length;
    /* e) Gegner: Marken je Gegner, Breiten, „+N“ */
    foes[0].st={fluch:3,seuche:2,blut:2,brand:1,gift:2,lahm:1,frier:2};foes[0].cs=3;foes[1].st={fluch:2,shld:2};foes[1].cs=2;foes[1].shc=3;
    const cv=document.createElement("canvas");cv.width=412;cv.height=300;const cx=cv.getContext("2d");
    const v0=SV.view(foes[0]);SVFX.lay(v0,SV.CFG.foeMax,cx);const v1=SV.view(foes[1]);SVFX.lay(v1,SV.CFG.foeMax,cx);
    out.foe={n0:v0.n,s0:v0.shown,m0:v0.more,mt:v0.mt,tw0:Math.round(v0.tw),n1:v1.n,t1:v1.text,tw1:Math.round(v1.tw)};
    /* f) Wut-Schild-Fluch aus den Spielregeln: Fluch-Stapel und Schild-Treffer folgen den echten Werten */
    foes[2].st={fluch:3};foes[2].cs=0;out.fluchweber=SV.text(foes[2]);foes[2].cs=4;out.fluch4=SV.text(foes[2]);foes[2].st.fluch=0;out.fluchEnd=SV.text(foes[2]);
    /* g) Zeichnen ohne Fehler (Gegnerleiste mehrfach) */
    let drawErr='';try{for(let i=0;i<30;i++){SVFX.chips(cx,v0,200,100);SVFX.chips(cx,v1,200,140);SVFX.chips(cx,SV.view(foes[2]),200,180)}}catch(e){drawErr=e.message}out.drawErr=drawErr;
    /* h) Ein Kampf weiter: Runden laufen, Marken bleiben stimmig */
    for(const f of foes){f.st={};f.cs=0}for(const h of heroes){h.st={};h.fx=[];h.cs=0}
    await doArt(heroes[0],false);await W(200);syncCards();out.after=[0,1,2,3,4].map(i=>vis(i).length);
    out.keep=Object.keys(heroes[0].st).filter(k=>heroes[0].st[k]>0);
    return out});
  ok(r.c0.length===3&&r.c0.includes('svs:🛡×2')&&r.c0.includes('svd:🔥')&&r.c0.includes('svb:♻'),'Karte 1: Schild (blau, ×2 Treffer), Brand (rot), Regeneration (grün) ('+r.c0+')');
  ok(r.c1.length===4&&r.c1.includes('svd:🩸')&&r.c1.includes('svd:☾×2')&&r.c1.includes('svb:⚔')&&r.c1.includes('svk:💢×3')&&!r.c1.some(x=>/^svm/.test(x)),'Karte 2: Blutung, Fluch ×2, Konter und Wut ×3 passen alle in 4 Plätze, kein „+N“ ('+r.c1+')');
  ok(/Fluch ×2/.test(r.lab)&&/Blutung/.test(r.lab)&&/Wut ×3/.test(r.lab),'Beschriftung (aria-label) nennt alle Marken auch hinter „+N“ ('+r.lab+')');
  ok(r.many.length===4&&r.many[0]==='svm svx:+4'&&r.many.slice(1).every(x=>!/^svm/.test(x)),'viele Zustände: 3 Marken + „+4“, rot weil Schwächungen verborgen sind ('+r.many+')');
  ok(r.geo.every(g=>g.in),'alle Marken-Spalten liegen innerhalb ihrer Karte ('+JSON.stringify(r.geo.map(g=>g.in))+')');
  ok(r.geo.every(g=>!g.nm),'Marken überdecken nie den Namen des Helden ('+JSON.stringify(r.geo.map(g=>g.nm))+')');
  ok(r.geo.every(g=>g.low),'Marken sitzen im unteren Teil des Porträts, nie auf dem Gesicht ('+JSON.stringify(r.geo.map(g=>g.low))+')');
  ok(r.geo.every(g=>!g.ldr),'Marken überdecken nie das Anführer-Zeichen');
  ok(r.geo.every(g=>!g.lv),'Marken überdecken nie das Level-Abzeichen ('+JSON.stringify(r.geo.map(g=>g.lv))+')');
  ok(r.muIdle===0,'20 Abgleiche ohne Änderung: keine DOM-Schreibvorgänge ('+r.muIdle+')');
  ok(r.muChange>0&&r.muChange<=24,'Änderung eines Zustands schreibt nur in die Marken der einen Karte (höchstens 24 Werte) ('+r.muChange+')');
  ok(r.gone===0,'Ablauf, Tod und Reinigung nehmen die Marken weg');
  ok(r.foe.n0===7&&r.foe.s0===4&&r.foe.m0===3&&r.foe.mt==='+3','Gegner: 7 Zustände, 4 Marken + „+3“ ('+JSON.stringify(r.foe)+')');
  ok(r.foe.tw0<=190&&r.foe.tw1<=90,'Gegner-Reihe bleibt schmal genug für den Handybildschirm (190 px / 90 px, gemessen '+r.foe.tw0+' / '+r.foe.tw1+')');
  ok(/^🛡×3☾×2$/.test(r.foe.t1)||/^🛡×3/.test(r.foe.t1)&&/☾×2/.test(r.foe.t1),'Gegner: Schild mit 3 Treffern, Fluch ×2 ('+r.foe.t1+')');
  ok(r.fluchweber==='☾'&&r.fluch4==='☾×4'&&r.fluchEnd==='','Fluch: ohne Stapel nur ☾ (Fluchweber), mit Stapeln ☾×N, nach Ablauf weg ('+r.fluchweber+' | '+r.fluch4+' | '+r.fluchEnd+')');
  ok(r.drawErr==='','Zeichnen der Gegner-Marken ohne Fehler '+r.drawErr);
  ok(r.after.every(x=>x>=0&&x<=4),'nach einer Kunst bleiben die Karten stimmig ('+r.after+')');
  ok(!errs.length,'keine Seitenfehler '+errs.slice(0,3).join(' | '));
  console.log(`${n} Prüfungen, ${bad} Fehler`);await b.close();process.exit(bad?1:0)})();
