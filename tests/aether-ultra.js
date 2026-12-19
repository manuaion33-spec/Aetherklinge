/* Tests für das Äther-Gebiet Block 4 (§123): Ultra-Bosse (www/aeultra.js, AEU) und kosmetischer Aura-Laden (www/aeaura.js, AEAU; Zeichnen aeaurafx.js),
   Anzeige und Bedienung in www/aeultraview.js (AEUV), Einstieg in der Turm-Ansicht (Kopfzeile, erst im Äther) und im Sternenstaub-Laden.
   Aufruf: node tests/aether-ultra.js <www-Ordner> [Port]  – ohne Port Regeln, Spielstand-Schlüssel, Quelltext und Leitplanken; mit Port echte Kämpfe, Laden und Layout. */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const {loadGame}=require('./lib/helfer');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3],root=path.resolve(dir,'..');
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:'"\\])\/\/[^\n]*/g,'$1');
const BASE='1f7dce8';   /* letzter Stand vor Block 4 (Klassen-Ultra, §122) */
const X=loadGame(dir,['data.js','abilities.js','rates.js','sonder.js','modes.js','roster.js','relics.js','gear.js','tower.js','aether.js','aeultra.js','aeaura.js'],['TOWER','AETH','AEU','AEAU','FOES','HEROES']);
const {TOWER,AETH,AEU,AEAU,FOES,HEROES}=X;
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const KS=AETH.ROSTER.map(b=>b.k);

console.log('1) Ultra-Bosse (Regeln)');
ok(AEU.check().length===0,'Selbstprüfung AEU.check() leer'+(AEU.check().length?': '+AEU.check().join(' | '):''));
ok(Object.isFrozen(AEU)&&Object.isFrozen(AEU.CFG),'Regeln eingefroren');
ok(AETH.rank(AEU.rankF())===AETH.CFG.rankMax,'Ultra-Bosse kämpfen auf Kreis X ('+AETH.rom(AETH.rank(AEU.rankF()))+')');
ok(AEU.lvOf(0)===TOWER.level(6000)&&AEU.lvOf(5999)===TOWER.level(6000)&&AEU.lvOf(7000)===TOWER.level(7000),'Gegnerstufe = eigener Turm-Rekord, mindestens Etage 6000 (Lv '+AEU.lvOf(6000)+' / '+AEU.lvOf(7000)+')');
{const ae={k:{}};const R0=AEU.rows(ae,6000,0);ok(R0.length===6&&R0.every(r=>!r.open&&!r.can&&/^Erst /.test(r.why)),'ohne Sieg über den Äther-Boss: alle sechs gesperrt mit Grund');
  ae.k.ae_kosmarr=1;const R1=AEU.rows(ae,6000,0);ok(R1.filter(r=>r.can).length===1&&R1.find(r=>r.k==='ae_kosmarr').can,'Sieg über Kosmarr öffnet genau Ultra-Kosmarr');
  ok(AEU.rows(ae,6000,AEU.CFG.day).every(r=>!r.can)&&/keine Ultra/.test(AEU.rows(ae,6000,AEU.CFG.day)[1].why),'Tageslimit: nach '+AEU.CFG.day+' Siegen gesperrt');
  ok(AEU.win(ae,'ae_kosmarr')===1&&AEU.win(ae,'ae_kosmarr')===2&&ae.k['u:ae_kosmarr']===2&&ae.k.ae_kosmarr===1,'Siege zählen unter „u:“+Boss, der normale Zähler bleibt');
  ok(AEU.win(ae,'xyz')===0&&!('u:xyz' in ae.k),'unbekannter Boss: nichts')}
{const S=AEU.stage('ae_umbrael',6200);ok(S&&S.waves.length===1&&S.waves[0].length===1&&S.waves[0][0].boss&&S.waves[0][0].aeu&&S.waves[0][0].ae==='ae_umbrael'&&S.L===S.lv&&S.lv===TOWER.level(6200)&&S.F===6200,'Kampfdaten: ein Boss allein, Kennzeichen ae/aeu, Stufe aus dem Rekord');
  ok(AEU.stage('nix',6000)===null,'unbekannter Boss: keine Kampfdaten')}
{const mk=()=>({mhp:1e6,atk:1000,sz:1}),a=AETH.shape(mk(),'ae_chronyx',AEU.rankF()),b=AEU.shape(AETH.shape(mk(),'ae_chronyx',AEU.rankF()));
  ok(b.aeU===1&&b.mhp===Math.round(a.mhp*AEU.CFG.hp)&&Math.abs(b.atk-a.atk*AEU.CFG.atk)<1e-6&&/Ultra-Chronyx/.test(b.name),'Ultra-Fassung: Leben ×'+AEU.CFG.hp+', Angriff ×'+AEU.CFG.atk+' gegenüber dem Äther-Boss auf Kreis X');
  ok(AEU.shape({mhp:5})&&AEU.shape({mhp:5}).mhp===5,'ohne Äther-Kennzeichen unverändert')}
{const f=AEU.reward(true,18306),a=AEU.reward(false,18306),z=AEU.reward(false,1e9);
  ok(f.star===400&&f.akern===1&&f.gold===0,'Erstsieg: ✦ 400 und 1 Aufstiegskern');ok(a.star===120&&a.akern===0&&a.gold>0,'Wiederholung: ✦ 120 und Gold, kein Aufstiegskern');
  ok(z.gold===AEU.CFG.goldMax,'Gold einer Wiederholung gedeckelt ('+AEU.CFG.goldMax+')');
  ok(AEU.CFG.day*a.star<AEAU.CFG.price&&f.star<AEAU.CFG.price,'eine Aura braucht mehr als einen Erstsieg bzw. einen Tag Wiederholungen (Preis ✦ '+AEAU.CFG.price+')')}

console.log('2) Äther-Auren (Regeln, kosmetisch)');
ok(AEAU.check().length===0,'Selbstprüfung AEAU.check() leer'+(AEAU.check().length?': '+AEAU.check().join(' | '):''));
ok(AEAU.AURAS.length===6&&AEAU.AURAS.every((a,i)=>a.k===KS[i]&&a.i===i+1),'je Äther-Boss eine Aura, gleiche Reihenfolge');
ok(AEAU.AURAS.every(a=>/^#[0-9a-f]{6}$/i.test(a.c)&&a.c===AETH.get(a.k).pal.c),'Farben aus dem Boss, als #rrggbb');
ok(AEAU.AURAS.every(a=>Object.keys(a).sort().join()==='boss,c,d,i,k,l,m,n,price,tt'),'Aura-Einträge ohne Werte (nur Name, Form, Farben, Preis)');
{const ae={k:{}};ok(AEAU.rows(ae,9999).every(r=>!r.open&&!r.can),'ohne Ultra-Sieg nicht kaufbar');
  ae.k['u:ae_ilvarys']=1;ok(AEAU.buy(ae,'ae_ilvarys',599).ok===false&&AEAU.buy(ae,'ae_ilvarys',600).ok===true&&AEAU.buy(ae,'ae_kosmarr',9999).ok===false,'Kauf nur freigeschaltet und mit genug Sternenstaub');
  const c=AEAU.buy(ae,'ae_ilvarys',600);ok(AEAU.apply(ae,c)&&ae.k['a:ae_ilvarys']===1&&AEAU.owned(ae,'ae_ilvarys'),'Kauf gespeichert unter „a:“+Boss');
  ok(AEAU.buy(ae,'ae_ilvarys',9999).ok===false,'zweiter Kauf derselben Aura abgelehnt');
  ok(AEAU.wear(ae,3,2).ok===false,'nicht gekaufte Aura lässt sich nicht anlegen');
  AEAU.apply(ae,AEAU.wear(ae,3,1));ok(AEAU.on(ae,3)===1&&ae.k['w:3']===1&&AEAU.on(ae,4)===0,'anlegen: Held 3 trägt Aura 1');
  AEAU.apply(ae,AEAU.wear(ae,3,0));ok(AEAU.on(ae,3)===0&&!('w:3' in ae.k),'ablegen entfernt den Schlüssel');
  AEAU.apply(ae,AEAU.wear(ae,3,1));ae.k['w:7']=1;ae.k['w:8']=4;AEAU.fix(ae,{3:{},8:{}});ok(ae.k['w:3']===1&&!('w:7' in ae.k)&&!('w:8' in ae.k),'Reparatur: fremde Helden und ungekaufte Auren fallen weg')}

console.log('3) Spielstand: nur Schlüssel im vorhandenen Zähler save.twr.ae.k');
{const tw={ae:{gate:1,k:{ae_ilvarys:2,'u:ae_ilvarys':3,'a:ae_ilvarys':'1','w:12':1,'u:xyz':1,'a:nix':1,'w:abc':1,'w:5':9,'w:6':1.5,'w:7':-1,foo:3,'u:ae_kosmarr':'NaN'}}};AETH.migrate(tw);
  const k=tw.ae.k;ok(k.ae_ilvarys===2&&k['u:ae_ilvarys']===3&&k['a:ae_ilvarys']===1&&k['w:12']===1,'gültige Schlüssel bleiben (Siege, Ultra-Siege, Kauf, getragene Aura)');
  ok(!['u:xyz','a:nix','w:abc','w:5','w:6','w:7','foo','u:ae_kosmarr'].some(x=>x in k),'ungültige fallen weg ('+Object.keys(k).join(',')+')');
  ok(Object.keys(tw.ae).sort().join()==='gate,k','kein neues Feld in save.twr.ae')}
{const tw={};AETH.migrate(tw);ok(tw.ae&&tw.ae.gate===0&&Object.keys(tw.ae.k).length===0,'alter Spielstand ohne Äther: leerer Stand wie bisher')}

console.log('4) Quelltext');
{const U=strip(rd('aeultra.js')),A=strip(rd('aeaura.js')),F=rd('aeaurafx.js'),V=rd('aeultraview.js'),G=rd('game.js'),M=rd('meta.js'),T=rd('towerview.js'),I=rd('index.html');
  for(const [nm,s] of [['aeultra.js',U],['aeaura.js',A]])ok(!/document|window|Math\.random|Date\b|\bsave\b|localStorage|new (Map|Set|WeakMap)/.test(s),nm+': rein (kein DOM, kein Zufall, keine Uhr, kein Spielstand, kein Zwischenspeicher)');
  const loop0=(F.split('BILD-SCHLEIFE')[1]||'').split('ENDE BILD-SCHLEIFE')[0],loop=loop0.slice(loop0.indexOf('*/')+2);   /* ab dem Ende des Marker-Kommentars */
  ok(loop.length>500&&!/\bnew\b|=>|\.(push|map|filter|slice|forEach|concat|join)\(|create(Linear|Radial)Gradient|shadowBlur|'lighter'|\+\s*'|'\s*\+|Math\.random|\bsave\b/.test(strip(loop)),'aeaurafx.js: Bild-Schleife ohne Zuteilung, Verläufe, Texte, Zufall, additives Überblenden oder Spielstand');
  ok(/q>=2/.test(F),'Sparsam: nur der Bodenring');
  const ord=['aether.js','aetherfx.js','aeultra.js','aeaura.js','aeaurafx.js','draw.js','game.js','meta.js','towerview.js','aeultraview.js'].map(f=>I.indexOf('src="'+f+'"'));
  ok(ord.every((x,i)=>x>0&&(!i||x>ord[i-1])),'Ladereihenfolge: aether, aetherfx, aeultra, aeaura, aeaurafx … game, meta, towerview, aeultraview');
  ok(/if\(d\.aeu&&typeof AEU!=='undefined'\)AEU\.shape\(f\)/.test(G)&&/b\.aeU\?'— ÄTHER-ULTRA —'/.test(G),'mkFoe: Ultra-Fassung nach AETH.shape, eigene Vorstellung');
  ok(/u\.aa=typeof AEAU!=='undefined'\?AEAU\.on\(save\.twr\.ae,id\):0/.test(G)&&(G.match(/\.aa\b/g)||[]).length===3,'Aura: einmal bei Kampfbeginn nachgeschlagen, nur im Zeichner gelesen');
  ok(/detAA=AEAU\.on\(save\.twr\.ae,det\.id\)/.test(G)&&/AEAUFX\.under\(c,fh,x,y,s,time,detAA\)/.test(G),'Heldenseite: Aura in renderDetail nachgeschlagen, nicht im Bild');
  {const dr=G.slice(G.indexOf('function drawHeroUnit'),G.indexOf('function drawHeroUnit')+6000);ok(dr.indexOf('AEAUFX.under')>0&&dr.indexOf('AEAUFX.under')<dr.indexOf('STAURFX.under'),'Kampf: Äther-Aura vor der Stufen-Aura (hinter dem Helden)')}
  ok(/AEAU\.fix\(save\.twr\.ae,save\.owned\)/.test(G),'repairSave: Reparatur der Aura-Schlüssel');
  ok(/id="twUltra"[^>]*hidden/.test(I)&&/ub\.hidden=!UV/.test(T)&&/a==='ultra'/.test(T)&&/EGV\.hub\(\)/.test(T),'Turm-Ansicht: Knopf in der Kopfzeile, nur im Äther, öffnet das Endgame (§124)');
  ok(/AEUV\.shopRow\(\)/.test(M)&&/aeau:\(\)=>AEUV\.auras\('shop'\)/.test(M),'Sternenstaub-Laden: Zeile Äther-Auren');
  ok(/grant\(\{gems:0,gold:0,star:-c\.cost/.test(V)&&!/save(\.\w+)+\s*(=[^=]|\+=|-=|\+\+)/.test(strip(V)),'Kauf bucht über grant() ab, keine direkte Zuweisung an den Spielstand');
  ok(/useDay\(AEU\.CFG\.dayK\)/.test(V)&&/kind:'aeultra'/.test(V)&&/TOWER\.press\(S\.F\)/.test(V),'Kampf: Tageszähler, eigene Kampfart, Turmdruck der Rekord-Etage')}

console.log('5) Leitplanken gegen '+BASE);
const git=c=>{try{return cp.execSync('git '+c,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']})}catch(e){return null}};
const OWN=((git('log --diff-filter=A --format=%H -- tests/aether-ultra.js')||'').trim().split('\n').pop()||'').trim(),END=OWN?' '+OWN:'';
{const d=git('diff --name-only '+BASE+END+' -- android www/guard.js tests/sim-unabhaengig.js www/img www/audio www/roster.js');
  if(d===null)console.log('   (git nicht verfügbar)');else{ok(!d.trim(),'android, guard.js, sim-unabhaengig, www/img, www/audio, roster.js unverändert '+JSON.stringify(d.trim().split('\n').filter(Boolean)));
    const css=(git('diff --name-only --diff-filter=AMD '+BASE+END+' -- "www/*.css"')||'').trim();ok(!css,'kein Stylesheet neu oder geändert (vorhandene Klassen des Ladens)');
    const add=(git('diff -U0 '+BASE+END+' -- www')||'').split('\n').filter(l=>/^\+[^+]/.test(l)).join('\n');
    ok(!/new (Map|Set|WeakMap)\b/.test(add),'kein neuer Zwischenspeicher');
    ok(!/save(\.\w+)+\s*(=[^=]|\+=|-=|\+\+)/.test(add),'keine Zuweisung an save.* (kein neues Spielstand-Feld)');
    ok(!/function (stepBattle|strike|hitFoe|enemyTurn|doArt|doUlt)\b/.test(add),'keine Änderung an Kampffunktionen')}}
{const gr=fs.readFileSync(path.join(root,'android','app','build.gradle'),'utf8');ok(/versionCode\s+95\b/.test(gr)&&/versionName\s+"3\.8\.1"/.test(gr),'versionCode 95 / versionName 3.8.1')}
{const J=HEROES.find(h=>h.id===46);ok(J&&J.name==='Jin'&&J.cat==='turm','Nachtklinge Jin (id 46) unverändert Turm-Held')}

if(!PORT){console.log(n+' Prüfungen, '+bad+' Fehler (ohne Browser)');process.exit(bad?1:0)}

(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  for(const [W,H] of [[360,640],[320,568],[280,520]]){
    const pg=await (await b.newContext({viewport:{width:W,height:H}})).newPage();const errs=[];
    pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
    await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(1800);
    await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(300);
    const R=await pg.evaluate(async(full)=>{const o={},w=t=>new Promise(r=>setTimeout(r,t));save.tut=new Proxy({},{get:()=>1});closeModal();
      const ids=HEROES.filter(h=>!h.cat).slice(0,5).map(h=>h.id);for(const id of ids){save.owned[id]={lv:1,xp:0,aw:0,at:id,ev:20-HEROES[id].r,kl:5};save.owned[id].lv=maxLv(HEROES[id])}save.team=ids;
      const head=()=>{const t=document.querySelector('#vTower .twtop'),c=[...t.children];return{h:Math.round(t.getBoundingClientRect().height),over:c.some(x=>!x.hidden&&x.scrollWidth>x.clientWidth+1),
        ub:(()=>{const u=document.getElementById('twUltra');if(!u||u.hidden)return null;const r=u.getBoundingClientRect();return[Math.round(r.width),Math.round(r.height)]})(),bot:Math.round(document.getElementById('twBot').getBoundingClientRect().bottom)}};
      save.twr.best=5999;for(let f=10;f<=6000;f+=10)save.twr.ms[f]=1;goView('vTower');await w(350);o.pre=head();
      save.twr.best=6000;goView('vTower');TWV.render();await w(150);o.ae=head();{const u=document.getElementById('twUltra'),h2=document.querySelector('#vTower .twtop h2');u.hidden=true;h2.style.paddingRight='';await w(60);o.aeNo=head();TWV.render();await w(60)}
      for(const q of [2,0]){save.opt.q=q;syncQ();TWV.render();await w(80);o['q'+q]=head()}
      if(!full)return o;
      /* Ultra-Fenster */
      save.twr.ae.k.ae_ilvarys=1;save.star=0;save.akern=0;save.opt.spd=50;document.getElementById('twUltra').click();await w(450);o.hub=!!document.querySelector('#sheet [data-a="u"]');document.querySelector('#sheet [data-a="u"]').click();await w(200);
      const rows=[...document.querySelectorAll('#sheet .shx .irow')];o.rows=rows.map(r=>[r.dataset.k,r.disabled,Math.round(r.getBoundingClientRect().height)]);
      o.close=(()=>{const c=document.querySelector('#sheet .acts.stick [data-a="x"]');const r=c&&c.getBoundingClientRect();return!!r&&r.bottom<=innerHeight+1&&r.height>=40})();
      o.over=[...document.querySelectorAll('#sheet .shx .irow *')].some(x=>x.scrollWidth>x.clientWidth+2&&getComputedStyle(x).overflow!=='visible');
      /* Kampf und Sieg */
      const ref=AETH.shape({mhp:1e6,atk:1e3},'ae_ilvarys',AEU.rankF());
      document.querySelector('#sheet [data-k="ae_ilvarys"]').click();await w(700);
      o.fight={view,kind:sd.kind,prs:!!sd.prs,lv:sd.lv,n:foes.length,aeU:foes[0].aeU,aeR:foes[0].aeR,name:foes[0].name,tag:introTag,cap:MODES.turnCap(sd)};
      const statsSame=heroes.map(h=>[h.atk,h.mhp,h.def]);
      for(const f of foes)f.hp=1;target=foes[0];await heroAct(heroes[0],'atk');await w(3600);
      o.win1={k:save.twr.ae.k['u:ae_ilvarys'],ak:save.akern,st:save.star,day:dayCount('aeu'),txt:document.getElementById('sheet').textContent};
      closeModal();for(let i=0;i<2;i++){AEUV.run('ae_ilvarys');await w(500);for(const f of foes)f.hp=1;target=foes[0];await heroAct(heroes[0],'atk');await w(3600);closeModal()}
      o.win3={k:save.twr.ae.k['u:ae_ilvarys'],ak:save.akern,st:save.star,day:dayCount('aeu')};
      AEUV.open();await w(150);o.limit=[...document.querySelectorAll('#sheet .shx .irow')].every(r=>r.disabled)&&/keine Ultra-Kämpfe/.test(document.getElementById('sheet').textContent);
      const vb=view;AEUV.run('ae_ilvarys');await w(200);o.blocked=view===vb&&dayCount('aeu')===3;closeModal();
      /* Laden: Zeile, Kauf, Doppeltipp, Anlegen */
      save.star=1250;openShop();await w(150);const sr=document.querySelector('#sheet [data-a="aeau"]');o.shopRow=sr&&sr.textContent;sr.click();await w(150);
      o.auRows=[...document.querySelectorAll('#sheet .shx .irow')].map(r=>[r.dataset.k,r.disabled]);
      document.querySelector('#sheet [data-k="ae_ilvarys"]').click();await w(100);const okb=document.querySelector('#sheet [data-a="ok"]');okb.click();okb.click();await w(100);
      document.querySelector('#sheet [data-a="bk"]')&&document.querySelector('#sheet [data-a="bk"]').click();await w(100);
      const again=document.querySelector('#sheet [data-k="ae_ilvarys"]');if(again)again.click();await w(100);
      o.buy={star:save.star,own:save.twr.ae.k['a:ae_ilvarys'],sheet:document.getElementById('sheet').textContent.slice(0,40)};
      const hb=document.querySelector('#sheet [data-a="h"]');hb&&hb.click();await w(100);o.on=AEAU.on(save.twr.ae,ids[0]);
      /* kosmetisch: gleiche Werte mit und ohne Aura */
      closeModal();const st0=JSON.stringify(stats(HEROES[ids[0]]));startBattle(customStage({L:30,el:'glut',kind:'test',title:'T',n:1,waves:[[{t:'golem',el:'erde'}]],music:'battle'}));await w(500);
      o.aa=heroes.map(h=>h.aa);const u0=heroes[0],w0=[u0.atk,u0.mhp,u0.def,u0.crit,u0.gauge];
      const k0=save.twr.ae.k['w:'+ids[0]];delete save.twr.ae.k['w:'+ids[0]];const st1=JSON.stringify(stats(HEROES[ids[0]]));startBattle(customStage({L:30,el:'glut',kind:'test',title:'T',n:1,waves:[[{t:'golem',el:'erde'}]],music:'battle'}));await w(500);
      const u1=heroes[0];o.cos=st0===st1&&[u1.atk,u1.mhp,u1.def,u1.crit,u1.gauge].every((v,i)=>v===w0[i])&&u1.aa===0;save.twr.ae.k['w:'+ids[0]]=k0;
      /* Zeichnen: Pixel nur am Boden und seitlich, Sparsam weniger */
      const cv=document.createElement('canvas');cv.width=300;cv.height=300;const c=cv.getContext('2d'),U={id:ids[0],rst:1};const px=(q,n)=>{GQ=q;c.clearRect(0,0,300,300);AEAUFX.under(c,U,150,220,1,1.3,n);const d=c.getImageData(0,0,300,300).data;
        let all=0,up=0,mid=0;for(let y=0;y<300;y++)for(let x=0;x<300;x++){if(d[(y*300+x)*4+3]>8){all++;if(y<220-75)up++;if(Math.abs(x-150)<22&&y<220-25)mid++}}return{all,up,mid}};
      o.draw=AEAU.AURAS.map(a=>({k:a.k,hi:px(0,a.i),lo:px(2,a.i)}));o.none=px(0,0).all;
      {let al=0;const t0=performance.now();GQ=0;for(let i=0;i<600;i++)AEAUFX.under(c,U,150,220,1,i/60,1+i%6);o.ms=(performance.now()-t0)/600}
      GQ=save.opt.q|0;
      /* Neuladen behält Kauf und Anlegen */
      store();o.saved={a:save.twr.ae.k['a:ae_ilvarys'],w:save.twr.ae.k['w:'+ids[0]],u:save.twr.ae.k['u:ae_ilvarys']};return o},W===360);
    const tag=W+'×'+H+': ';
    ok(R.pre.ub===null&&R.ae.ub&&R.ae.ub[0]>=44&&R.ae.ub[1]>=40,tag+'Ultra-Knopf erst im Äther, Tippfläche '+(R.ae.ub||[]).join('×'));
    ok(!R.ae.over&&!R.q2.over&&!R.q0.over&&R.ae.h===R.pre.h,tag+'Kopfzeile ohne Überlauf, gleiche Höhe ('+R.pre.h+' / '+R.ae.h+' px)');
    ok(R.ae.bot===R.aeNo.bot&&R.ae.h===R.aeNo.h,tag+'Feld unten gleich hoch mit und ohne Ultra-Knopf auf derselben Etage ('+R.aeNo.bot+' / '+R.ae.bot+')');
    if(W===360){
      ok(R.hub,'Kopfzeilen-Knopf öffnet das Endgame, dort die Zeile Ultra-Bosse');
      ok(R.rows.length===6&&R.rows.filter(r=>!r[1]).length===1&&!R.rows.find(r=>r[0]==='ae_ilvarys')[1]&&R.rows.every(r=>r[2]>=44),'Ultra-Fenster: sechs Zeilen, nur die freigeschaltete aktiv, je ≥ 44 px');
      ok(R.close&&!R.over,'Ultra-Fenster: „Schließen“ sichtbar, nichts abgeschnitten');
      const F=R.fight;ok(F.view==='vBattle'&&F.kind==='aeultra'&&F.prs&&F.n===1&&F.aeU===1&&F.aeR===10&&/Ultra-Ilvarys/.test(F.name)&&F.tag==='— ÄTHER-ULTRA —','echter Kampf: ein Ultra-Boss auf Kreis X mit Turmdruck und eigener Vorstellung (Lv '+F.lv+')');
      ok(F.cap===0,'Bosskampf ohne Rundenlimit (§15)');
      ok(R.win1.k===1&&R.win1.ak===1&&R.win1.st>=400&&R.win1.day===1&&/Ultra-Ilvarys bezwungen/.test(R.win1.txt)&&/Rissgespinst/.test(R.win1.txt),'Erstsieg: Zähler, Aufstiegskern, Sternenstaub, Freischaltung der Aura im Siegfenster');
      ok(R.win3.k===3&&R.win3.ak===1&&R.win3.day===3&&R.win3.st>R.win1.st,'zwei Wiederholungen: kein weiterer Aufstiegskern, Sternenstaub und Gold');
      ok(R.limit&&R.blocked,'Tageslimit: alle Zeilen gesperrt, Start ohne Kampf abgelehnt');
      ok(/Äther-Auren/.test(R.shopRow||'')&&R.auRows.length===6&&R.auRows.filter(r=>!r[1]).length===1,'Sternenstaub-Laden: Zeile Äther-Auren, nur die freigeschaltete kaufbar');
      ok(R.buy.star===650&&R.buy.own===1,'Kauf bucht genau ✦ 600 ab, auch bei Doppeltipp (Rest '+R.buy.star+')');
      ok(R.on===1&&R.aa[0]===1&&R.aa.slice(1).every(x=>x===0),'Anlegen: Held trägt die Aura im Kampf');
      ok(R.cos,'rein kosmetisch: Werte im Spiel und im Kampf mit und ohne Aura gleich');
      ok(R.none===0&&R.draw.every(d=>d.hi.all>200&&d.lo.all>50&&d.lo.all<=d.hi.all),'jede Aura zeichnet sichtbar, Sparsam weniger ('+R.draw.map(d=>d.hi.all+'/'+d.lo.all).join(' ')+')');
      ok(R.draw.every(d=>d.hi.mid===0),'Gesicht und Oberkörper frei (Mittelstreifen über dem Boden leer)');
      ok(R.draw.every(d=>d.hi.up===0),'nichts über dem Kopf (oberhalb 75 Einheiten über dem Fuß leer)');
      ok(R.ms<1,'Zeichenzeit je Aura '+R.ms.toFixed(3)+' ms');
      ok(R.saved.a===1&&R.saved.w===1&&R.saved.u===3,'gespeichert im vorhandenen Zähler save.twr.ae.k')}
    ok(!errs.length,tag+'keine Seitenfehler'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
    if(W===360){/* Neuladen: Kauf, Anlegen und Siege bleiben */
      await pg.reload();await pg.waitForTimeout(1500);const L=await pg.evaluate(()=>({k:save.twr.ae.k,team:save.team}));
      ok(L.k['a:ae_ilvarys']===1&&L.k['w:'+L.team[0]]===1&&L.k['u:ae_ilvarys']===3,'nach dem Neuladen: Kauf, Anlegen und Ultra-Siege erhalten')}
    await pg.context().close()}
  await b.close();console.log(n+' Prüfungen, '+bad+' Fehler (mit Browser)');process.exit(bad?1:0)})().catch(e=>{console.log('FEHLER:',e.message);process.exit(1)});
