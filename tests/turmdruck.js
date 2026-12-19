/* Turmdruck bis Etage 6000 (Patch 4.63, CLAUDE.md §114): Kurve, 250er-Meilensteine, Modifier-Kombos, Telegraphing, Flanke, Boss-Phasen.
   Aufruf: node tests/turmdruck.js <www> [Port]
   Ohne Port (reine Rechnung, unter einer Sekunde):
     1) Kurve: kein Druck unter 250, Stützpunkte 100/397/800/1500/3000/6000 endlich und gerundet, Leben und Angriff steigen nie, kleine Sprünge an den 250er-Marken, Deckel, ab 6000 gleich.
     2) 250er-Meilensteine und Modifier-Kombos (je Band mindestens ein Modifier, ab 1000 zwei, Tempo-Druck immer gegen „Rausch“).
     3) Gegnerwerte an den Stützpunkten (wie mkFoe): endlich, keine Überläufe, unter 250 unverändert.
     4) Endgame-Vergleich Ebene 397+ (Anker: Team mit 850.000 Stärke, 13★–17★): Treffer vorher/nachher, VER- und LP-Stapel stärker gefordert, kein One-Shot.
     5) Freischaltungen (Jin ab Rekord 1000 seit §116, Urgewalt-Kern ab 800), Telegraphing-Text = ausgeführte Fähigkeit.
     6) Quelltext und Leitplanken (Android, guard.js, Bilder, sim-unabhaengig, kein Zwischenspeicher, kein Spielstand-Feld, kein Zufall in tower.js).
   Mit Port (Playwright): echte Etagen 100/397/500/1000/1500/3000/6000, Gegner-Leben und Treffer mit/ohne Druck, Deckel 70 % und Schutz-Boden 25 %,
     Flanke auf die Hinterreihe, Telegraphing, Phasen-Ankündigung und Phasenwechsel (Schildbruch, Tempo-Druck, Todeswut), Tempo-Druck und „Rausch“,
     Kampfrunden ohne NaN, Turm-Ansicht und Checkpoint auf 360×640, 320×568, 280×520 in Hoch und Sparsam. */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const {loadGame}=require('./lib/helfer');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3];
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const X=loadGame(dir,['data.js','abilities.js','rates.js','sonder.js','modes.js','roster.js','sboss.js','relics.js','gear.js','tower.js','bskill.js'],
  ['TOWER','BSKL','RST','RAR','growth','foeAtkK','FOES','HEROES','TMAT','tmatSpot']);
const T=X.TOWER,P=T.CFG.press,fin=x=>typeof x==='number'&&isFinite(x);
const SP=[100,397,800,1500,3000,6000];

console.log('1) Kurve bis 6000');
{ok(T.press(1)===null&&T.press(249)===null&&T.press(100)===null,'unter Etage 250 kein Druck (alte Werte unverändert)');
 let mono=1,cap=1,fins=1,step=0,prev=null;
 for(let F=250;F<=6100;F++){const p=T.press(F);if(!p){fins=0;break}
   for(const k of['hp','atk','pen','wnd','flank','phK','shk','gk','start'])if(!fin(p[k]))fins=0;
   if(Math.round(p.hp*1e4)!==p.hp*1e4&&Math.abs(Math.round(p.hp*1e4)-p.hp*1e4)>1e-6)fins=0;
   if(p.pen>P.pen.cap+1e-12||p.wnd>P.wnd.cap+1e-12||p.flank>P.flank.cap+1e-12||p.phK>P.phK.max+1e-12||p.hp>1+P.hp.flat+P.hp.step*P.mMax+1e-9)cap=0;
   if(prev){if(p.hp<prev.hp||p.atk<prev.atk||p.phK<prev.phK)mono=0;step=Math.max(step,p.hp-prev.hp,p.atk-prev.atk)}prev=p}
 ok(fins,'alle Etagen 250–6100: Werte endlich, auf 4 Stellen gerundet');ok(mono,'Gegner-Leben, Angriff und Phasen-Wucht steigen nie');
 ok(cap,'Deckel: Durchschlag ≤ '+P.pen.cap+', Wundstoß ≤ '+P.wnd.cap+', Flanke ≤ '+P.flank.cap+', Phasen-Wucht ≤ '+P.phK.max);
 ok(step<=.0125,'kein Treppen-Sprung: größter Schritt von Etage zu Etage '+step.toFixed(4)+' (an den 250er-Marken nur +1 % Leben, +0,5 % Angriff)');
 const a=T.press(6000),b=T.press(9999),c=T.press(1e9);ok(a.hp===b.hp&&a.atk===c.atk&&a.pen===c.pen&&a.wnd===c.wnd,'ab 6000 gedeckelt: '+a.hp+' / '+a.atk);
 ok(a.hp===1.6&&a.atk===1.35,'Etage 6000: Leben ×1,60, Angriff ×1,35');
 const p=T.press(397);ok(p.hp>1.1&&p.hp<1.13&&p.atk>1.06&&p.atk<1.09&&p.pen>.13&&p.pen<.16,'Etage 397: Leben ×'+p.hp+', Angriff ×'+p.atk+', Durchschlag '+p.pen);
 console.log('   Etage  m  Leben  Angriff Durchschl. Wundstoß Flanke Phase  Modifier');
 for(const F of[250,397,500,750,800,1000,1250,1500,2000,2500,3000,3500,4000,4500,5000,5500,6000]){const q=T.press(F);console.log('   '+String(F).padStart(5)+String(q.m).padStart(3)+'  ×'+q.hp.toFixed(3)+'  ×'+q.atk.toFixed(3)+'   '+(q.pen*100).toFixed(1).padStart(5)+' %   '+(q.wnd*100).toFixed(2)+' %  '+(q.flank*100).toFixed(0).padStart(3)+' %  ×'+q.phK.toFixed(3)+'  '+q.txt)}}

console.log('2) 250er-Meilensteine und Modifier-Kombos');
{ok(T.band(249)===0&&T.band(250)===1&&T.band(499)===1&&T.band(500)===2&&T.band(6000)===24&&T.band(99999)===24,'Band = Etage/250, höchstens 24');
 let all=1,two=1,known=1;for(let m=1;m<=24;m++){const C=T.comboOf(m);if(!C.length)all=0;if(m>=4&&C.length<2)two=0;for(const k of C)if(!T.MODS[k])known=0}
 ok(all&&two&&known,'jedes Band hat eine Kombination aus bekannten Modifiern, ab Band 4 (Etage 1000) zwei');
 const sw=[];for(let F=251;F<6000;F++)if(T.floor(F).rule.k==='swift'){sw.push(F);if(sw.length>40)break}
 ok(sw.length&&sw.every(F=>T.floor(F).press.mods.indexOf('tmp')>=0&&T.floor(F).press.start===70),'„Rausch“ bekommt immer Tempo-Druck als Gegen-Modifier (Start 70 statt 100), z. B. Etage '+sw[0]);
 const t5=T.press(500),s4=T.press(260);ok(t5.gk===.85&&s4.shb===true&&s4.shk===.6&&t5.shb===false,'Tempo-Druck: Leiste ×0,85; Schildbruch: Schild ×0,6, Block hält einen Treffer');
 ok(T.press(1000).mods.length===2&&T.press(1000).phK>1&&T.press(999).phK===1,'ab Band 4: zwei Modifier und stärkere Phasen-Angriffe');
 ok(T.PHX.length===3&&T.PHX.every(s=>typeof s==='string'),'drei Phasenwechsel: '+T.PHX.join(', '))}

console.log('3) Gegnerwerte an den Stützpunkten');
const foe=(F,t,boss,pr)=>{const L=T.level(F),g=X.growth(L),B=X.FOES[t],ez=boss?Math.min(1,.55+.45*(g-1)/3):1,nh=boss?800/B.hp:1,na=boss?90/B.atk:1,m=(boss?2.4:1)*nh*ez;
  let hp=Math.round(B.hp*g*m),atk=B.atk*g*1.2*(boss?.85:1)*X.foeAtkK(g)*na*ez;const p=pr?T.press(F):null;if(p){hp=Math.round(hp*p.hp);atk*=p.atk}return{L,hp,atk,def:B.def*Math.sqrt(g)}};
for(const F of SP){const a=foe(F,'imp',0,1),b=foe(F,'golem',1,1),o=foe(F,'golem',1,0);
  ok([a.hp,a.atk,a.def,b.hp,b.atk].every(fin)&&b.hp<Number.MAX_SAFE_INTEGER&&Number.isInteger(b.hp),'Etage '+F+': Gegnerstufe '+a.L+', Boss-Leben '+b.hp.toLocaleString('de')+' (ohne Druck '+o.hp.toLocaleString('de')+'), Angriff '+Math.round(b.atk).toLocaleString('de')+' – endlich, ganzzahlig')}
ok(foe(100,'golem',1,1).hp===foe(100,'golem',1,0).hp,'Etage 100 unverändert');

console.log('4) Endgame-Vergleich Ebene 397+ (Anker 850.000 Stärke, 13★–17★)');
const team=[['tank',15],['alc',14],['mag',13],['spd',17],['flu',16]].map(([ro,t])=>{const k=(1+.06*(X.RAR[t].max-1))*X.RST.grow(t-1),B=X.RST.BASE[ro];return{ro,t,hp:B[0]*k,atk:B[1]*k,def:B[2]*k}});
{const pw=u=>u.atk+u.def+u.hp/6,s=850000/team.reduce((a,u)=>a+pw(u),0);for(const u of team){u.hp*=s;u.atk*=s;u.def*=s}
 /* wie strike(): ohne Druck d0; mit Druck Durchschlag + Wundstoß, höchstens 70 % LP, aber nie unter d0 (der Druck erzeugt keinen One-Shot, schwächt aber auch keinen ab) */
 const hit=(F,f,u,k,pr)=>{const p=pr?T.press(F):null,a0=p?f.atk/p.atk:f.atk,d0=a0*k*(a0/(a0+u.def));if(!p)return d0;const dd=u.def*(1-p.pen);let d=f.atk*k*(f.atk/(f.atk+dd))+u.hp*p.wnd*k;return Math.max(d0,Math.min(d,u.hp*p.cap))};
 console.log('   Ausbau ×'+s.toFixed(2)+' über die Grundwerte; Tank '+Math.round(team[0].hp).toLocaleString('de')+' LP / '+Math.round(team[0].def).toLocaleString('de')+' VER');
 const vs=[];for(const F of[397,500,800,1000,1500,3000,6000]){const f=foe(F,'imp',0,0),fp=foe(F,'imp',0,1),bp=foe(F,'golem',1,1),bo=foe(F,'golem',1,0);
   const rows=[['Ausgewogen',team[0]],['VER-Stapel',Object.assign({},team[0],{def:team[0].def*3})],['LP-Stapel',Object.assign({},team[0],{hp:team[0].hp*2.5})],['Hinterreihe',team[2]]];
   const R=rows.map(([nm,u])=>{const a=hit(F,f,u,1,0),b=hit(F,fp,u,1,1),c=hit(F,bo,u,1.7,0),e=hit(F,bp,u,1.7,1);return{nm,a,b,c,e,inc:b/a,hk:Math.ceil(u.hp/b),hk0:Math.ceil(u.hp/a),mx:e/u.hp,mx0:c/u.hp}});
   vs.push({F,R,ttk:fp.hp/f.hp});
   if(F===397||F===1000||F===6000){console.log('   Etage '+F+' (Gegner-Leben ×'+(fp.hp/f.hp).toFixed(3)+'):');for(const r of R)console.log('     '+r.nm.padEnd(11)+' Treffer '+Math.round(r.a).toLocaleString('de').padStart(9)+' → '+Math.round(r.b).toLocaleString('de').padStart(9)+' (+'+((r.inc-1)*100).toFixed(0)+' %), bis K.O. '+r.hk0+' → '+r.hk+' Treffer, Boss-Wutschlag '+(r.mx*100).toFixed(1)+' % LP')}}
 const v=vs[0].R;ok(v[0].inc>1.1&&v[0].inc<1.6,'Ebene 397, ausgewogenes Team: spürbar mehr Schaden (+'+((v[0].inc-1)*100).toFixed(0)+' %), kein Kippen');
 ok(v[1].inc>v[0].inc+.05,'VER-Stapel wird stärker gefordert (+'+((v[1].inc-1)*100).toFixed(0)+' % gegen +'+((v[0].inc-1)*100).toFixed(0)+' %)');
 ok(v[2].b-v[2].a>v[0].b-v[0].a,'LP-Stapel: Wundstoß wächst mit den LP (Zuwachs '+Math.round(v[2].b-v[2].a)+' gegen '+Math.round(v[0].b-v[0].a)+')');
 ok(vs.every(x=>x.R.every(r=>r.mx<=Math.max(.7,r.mx0)+1e-9&&r.e>=r.c-1e-6&&fin(r.b)&&fin(r.e))),'Modell: Treffer höchstens 70 % der Max-LP oder wie ohne Druck, alle Werte endlich (397–6000; die echte Prüfung steht im Browser-Teil)');
 ok(vs.every(x=>x.R.every(r=>r.hk>=Math.min(2,r.hk0))),'Modell: wer ohne Druck zwei Treffer aushielt, hält weiter mindestens zwei aus');
 ok(vs.every((x,i)=>!i||x.ttk>=vs[i-1].ttk),'Gegner-Leben wächst mit der Etage (×'+vs.map(x=>x.ttk.toFixed(2)).join(' / ')+')')}

console.log('5) Freischaltungen und Telegraphing');
{ok(X.RST.towerGift(999,{})===null&&X.RST.towerGift(1000,{})&&X.RST.towerGift(1000,{}).h.id===46,'Jin ab Turm-Rekord 1000 (seit Patch 4.65, §116)');
 ok(X.tmatSpot('tm15').core===800,'Urgewalt-Kern weiter Kern ab Etage 800');
 const B=X.BSKL;let same=1;for(const t of['golem','titan','hydra','ritter','ae_ilvarys','ae_solvarion','greif','unbekannt'])for(let k=0;k<6;k++){const key=B.pick(t,k),tx=B.tele(t,k,['Kennung','x']),nm=key==='sig'?'Kennung':B.SK[key].n;if(tx.indexOf(nm)<0||tx.indexOf('✦ ')!==0)same=0}
 ok(same,'Telegraphing nennt genau die Fähigkeit, die bossSkill danach ausführt (gleiche Wahl pick(typ, skN))');
 ok(B.tele('golem',1,null)==='✦ Schädelspalter · Schwächster'&&B.tele('titan',1,null)==='✦ Kreuzhieb · 2 Ziele','Ziele im Text: „Schwächster“, „2 Ziele“, „alle“');
 const hs=[{role:'tank',hp:50,mhp:100,dead:false,art:{t:'aoe'}},{role:'mag',hp:90,mhp:100,dead:false,art:{t:'aoe'}},{role:'alc',hp:40,mhp:100,dead:false,art:{t:'heal'}},{role:'atk',hp:10,mhp:100,dead:false,art:{t:'one'}}];
 ok(T.flankTarget(hs)===hs[2]&&T.flankTarget([hs[0],hs[3]])===null,'Flanke: angeschlagenster Held der Hinterreihe (Heiler/Magier …), nie die Front')}

console.log('6) Quelltext und Leitplanken');
const strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'');
{const G=rd('game.js'),M=rd('meta.js'),TW=strip(rd('tower.js'));
 ok(!/Math\.random|Date\.now|new Date|document|window|\bsave\b|new (Map|Set)/.test(TW),'tower.js: kein Zufall, keine Uhr, kein DOM, kein Spielstand, kein Zwischenspeicher');
 ok(/sd\.prs=fl\.press;/.test(M)&&/press:press\(F,ru\.k\)/.test(rd('tower.js')),'runTower setzt den Druck aus TOWER.floor (eine Quelle)');
 ok(/if\(sd\.prs&&!metal\)\{f\.mhp=Math\.round\(f\.mhp\*sd\.prs\.hp\);f\.atk\*=sd\.prs\.atk;f\.prsA=sd\.prs\.atk\}/.test(G),'mkFoe: Leben und Angriff aus dem Druck');
 const S=G.slice(G.indexOf('function strike('),G.indexOf('function spawnOrb'));
 ok(/\(PR\?1-PR\.pen:1\)/.test(S)&&/w=def\.mhp\*PR\.wnd\*k;/.test(S)&&/d\+=w\}/.test(S)&&S.indexOf('PR.wnd')<S.indexOf('BONDS.CFG.drFloor'),'strike: Durchschlag und Wundstoß vor dem Schutz (75-%-Deckel aus §113 gilt weiter)');
 ok(S.indexOf('d*=def.isHero?Math.max(BONDS.CFG.drFloor,rf):rf;')>0&&/d=Math\.max\(def\.shbX>0\?0:d\*ps\*Math\.max\(fl,rf\*sq\)\/Math\.max\(fl,rf\),Math\.min\(d,def\.mhp\*PR\.cap\)\)/.test(S)&&S.indexOf('def.mhp*PR.cap')>S.indexOf('BONDS.CFG.drFloor')&&/\/PKX;d\+=w\}/.test(S)&&/function foeAttack\(f,h,k,pk\)\{PKX=pk\|\|1;const r=strike\(f,h,k\);PKX=1;/.test(G)&&/sq=\(1-sc\)\/\(1-sc\*sk\)/.test(S),'strike: One-Shot-Schutz nach dem Schutz-Boden; Referenz ohne jeden Druck (Angriff prsA, Flanke/Phase pk, voller Schild sq)');
 const PI=G.slice(G.indexOf('function planIntents'),G.indexOf('const BSK='));ok(/TOWER\.flankTarget\(hs\)/.test(PI)&&/BSKL\.tele\(f\.type,f\.skN\|0,BSK\[f\.type\]\)/.test(PI),'planIntents: Flanke und Telegraphing-Text (Text entsteht hier, nicht im Bild)');
 const DH=G.slice(G.indexOf('function drawFoeHud'),G.indexOf('function drawChain'));ok(/f\._tnn!==tn/.test(DH)&&/f\._phn!==f\._phx/.test(DH)&&!/tele\(|'⚠ '\+/.test(DH),'drawFoeHud: Texte nur gelesen, Breite nur bei Textwechsel gemessen, am Rand festgeklemmt');
 ok(/lo\?1:\.75\+\.25\*Math\.sin/.test(DH),'Sparsam: Phasen-Hinweis ohne Pulsieren');
 const BP=G.slice(G.indexOf('async function bossPhase'),G.indexOf('function tickSt'));ok(/TOWER\.PHX/.test(BP)&&/sd\.prsShb=1/.test(BP)&&!/shield=0/.test(BP)&&/PR\.tmpDrain/.test(BP)&&/f\.atk\*=PR\.wut/.test(BP),'bossPhase: Schildbruch, Tempo-Druck, Todeswut');
 ok(/if\(!f\.boss\|\|f\.dead\)continue;const pi=BSKL\.crossed/.test(G)&&/phMark\(f\)\}\}/.test(G)&&/await bossPhase\(f,pi\);phMark\(f\)/.test(G),'Phasen-Ankündigung für jeden Boss, Hinweis nach jeder ausgeführten Phase neu (nächste offene Phase)');
 ok(/if\(sd\.prs&&!f\.sb&&k==='atk'&&Math\.random\(\)<sd\.prs\.flank\)/.test(PI)&&/else if\(f\.boss&&phPend\(f\)\)\{k='phase';phMark\(f\)\}/.test(PI),'Flanke nur aus Normalangriffen (Wutschlag bleibt), offene Phase ersetzt die Absicht');
 ok(/if\(rule\.k==='swift'\)u\.gauge=sd\.prs\?Math\.max\(u\.gauge,sd\.prs\.start\):100;/.test(G),'„Rausch“ unter Tempo-Druck senkt keine höhere Startleiste (Ausrüstung, Talisman)');
 const git=a=>{try{return cp.execSync('git '+a,{cwd:dir,encoding:'utf8',stdio:['ignore','pipe','ignore']})}catch(e){return null}};
 const base=(git('merge-base HEAD origin/main')||'').trim();
 if(base){const ch=require('./lib/helfer').ohneFreigabe((git('diff --name-only '+base+' -- . ../android ../tests/sim-unabhaengig.js')||'')+(git('status --porcelain -- . ../android ../tests/sim-unabhaengig.js')||''));
   ok(!/android\/|www\/guard\.js|www\/img\/|sim-unabhaengig/.test(ch),'Android, guard.js, Bilder und sim-unabhaengig unverändert');
   const add=(git('diff -U0 '+base+' -- tower.js bskill.js game.js meta.js')||'').split('\n').filter(l=>/^\+[^+]/.test(l)&&/press|prs|PR\b|PHX|tele|flank|_phx|_tnn/.test(l)).join('\n');
   ok(!/new (Map|Set|WeakMap)\b/.test(add)&&!/save(\.\w+)+\s*(=[^=]|\+=|-=|\+\+)/.test(add),'kein Zwischenspeicher, kein neues Spielstand-Feld in den Druck-Zeilen')}
 else console.log('   (git nicht verfügbar: Leitplanken übersprungen)');
 ok(X.HEROES.length===47,'Helden 0–46 unverändert (47)')}

(async()=>{
if(PORT)try{console.log('7) Im Browser');
  const {chromium}=require('playwright');const b=await chromium.launch();const errs=[];
  const open=async(w,h)=>{const pg=await(await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1})).newPage();pg.on('pageerror',e=>errs.push(w+': '+e.message));
    await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(1600);await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click();try{endStory()}catch(e){}});await pg.waitForTimeout(400);
    await pg.evaluate(()=>{const S=__ae.save;closeModal();S.opt.q=0;S.opt.qMan=1;S.tut=Object.assign(S.tut||{},{tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1});
      for(const [id,r] of [[0,15],[25,14],[12,13],[16,17],[30,16]]){if(!S.owned[id])gainHero(HEROES[id],1);S.owned[id].ev=r-HEROES[id].r;S.owned[id].lv=RAR[r].max}S.team=[0,25,12,16,30];S.twr.best=6100;S.cleared=600;syncQ()});return pg};
  const pg=await open(360,640);
  /* Etage starten, Riss/Intro überspringen, Zufall für die Messung festsetzen */
  const go=(F,bw)=>pg.evaluate(async([F,bw])=>{closeModal();runTower(F,true);if(typeof AEFX!=='undefined'){AEFX.gateSkip();AEFX.gateSkip()}await new Promise(r=>setTimeout(r,350));if(bw){wave=sd.waves.length-1;spawnWave();intro=0;await new Promise(r=>setTimeout(r,150))}return{prs:sd.prs,F:sd.twF}},[F,bw]);
  {const r=await go(100);ok(r.prs===null&&r.F===100,'Etage 100: kein Druck')}
  for(const F of[397,1500,3000,6000]){const r=await go(F);
    const R=await pg.evaluate(()=>{const mr=Math.random;Math.random=()=>.5;const f=foes[0],w=sd.waves[0][0],P=sd.prs;sd.prs=null;const o=mkFoe(w,0);sd.prs=P;const nf=mkFoe(w,0);
      const h=heroes[0];sd.prs=null;const a0=strike(o,h,1).d;sd.prs=P;const a1=strike(f,h,1).d;Math.random=mr;return{hp0:o.mhp,hp1:nf.mhp,at0:o.atk,at1:nf.atk,a0,a1,mhp:h.mhp,ok:[h.hp,h.mhp,f.hp,f.mhp,f.atk].every(Number.isFinite),m:P.m}});
    ok(R.ok&&R.hp1===Math.round(R.hp0*r.prs.hp)&&Math.abs(R.at1/R.at0-r.prs.atk)<1e-9,'Etage '+F+' (Band '+R.m+'): Gegner-Leben ×'+r.prs.hp+' und Angriff ×'+r.prs.atk+' im echten mkFoe, Werte endlich');
    ok((R.a1>R.a0&&R.a1<=R.mhp*.7+1)||(F>397&&R.a1===R.a0&&R.a0>R.mhp*.7),'Etage '+F+': Gegnertreffer ohne/mit Druck '+R.a0+' → '+R.a1+' von '+R.mhp+' LP (Durchschlag + Wundstoß; über 70 % nur, wenn der Treffer schon ohne Druck so hoch war)')}
  /* Deckel und Schutz-Boden im echten strike(): Referenz ohne Druck = derselbe Gegner mit Angriff ÷ Druck */
  {await go(397);const R=await pg.evaluate(()=>{const mr=Math.random;Math.random=()=>.5;const f=foes[0],h=heroes[0],at=f.atk,P=sd.prs,hit=(A,pr)=>{f.atk=pr?A*P.atk:A;sd.prs=pr?P:null;const d=strike(f,h,1).d;sd.prs=P;return d};
      const big0=hit(1e12,0),big=hit(1e12,1);let A=at/P.atk;for(let i=0;i<40;i++){const v=hit(A,0);A*=Math.pow(.6*h.mhp/v,.7)}const mid0=hit(A,0),mid=hit(A,1);
      let lim=1;for(let i=0;i<30;i++){const A2=at/P.atk*Math.pow(1.3,i),v0=hit(A2,0),v1=hit(A2,1);if(v1<v0||(v1>Math.round(.7*h.mhp)&&v1!==v0))lim=0}f.atk=at;
      h.guard=1;h.st.wall=2;shield=3;shieldPw=9;const lo=hit(at/P.atk,1),raw=hit(at/P.atk,0);h.guard=0;h.st.wall=0;shield=0;sd.prs=P;f.atk=at;Math.random=mr;return{big,big0,mid,mid0,lim,mhp:h.mhp,lo,raw}});
   ok(R.big===R.big0&&R.big>0,'Riesentreffer (Angriff 10¹²): schon ohne Druck tödlich, der Druck ändert ihn nicht ('+R.big0+' → '+R.big+')');
   ok(R.mid0<.62*R.mhp&&R.mid>R.mid0&&R.mid<=Math.round(R.mhp*.7)+1,'Grenzfall: ohne Druck '+Math.round(R.mid0/R.mhp*100)+' % LP, mit Druck '+Math.round(R.mid/R.mhp*100)+' % (höchstens 70 %, kein neuer One-Shot)');
   ok(R.lim,'30 Angriffsstärken: mit Druck nie schwächer als ohne, über 70 % nur, wenn der Treffer ohne Druck schon so hoch war');
   ok(R.lo>=R.raw,'mit Abwehr, Mauer und Schild: Druck bleibt spürbar, Schutz-Boden 25 % greift weiter ('+R.raw+' → '+R.lo+')')}
  /* Flanke und Telegraphing */
  {await go(397);const R=await pg.evaluate(()=>{const mr=Math.random,P=sd.prs;Math.random=()=>.5;sd.prs=Object.assign({},P,{flank:1});heroes[1].hp=Math.round(heroes[1].mhp*.3);planIntents();sd.prs=P;Math.random=mr;
      const fl=foes.filter(f=>!f.dead&&f.intent&&f.intent.k==='flank');return{n:fl.length,tg:fl.map(f=>f.intent.tg.id),txt:fl.map(f=>f.intent.n),back:heroes.filter(h=>TOWER.isBack(h)).map(h=>h.id)}});
   ok(R.n>0&&R.tg.every(id=>id===25)&&R.txt.every(t=>t==='Flankenstoß'),'Flanke: Gegner zielen auf den angeschlagensten Helden der Hinterreihe (Maris), Text „Flankenstoß“ '+JSON.stringify(R))
   const D=await pg.evaluate(async()=>{const h=heroes.find(x=>x.id===25),f=foes.find(x=>x.intent&&x.intent.k==='flank');const b4=h.hp;phase='enemy';const mr=Math.random;Math.random=()=>.99;
      const P=sd.prs;const d=strike(f,h,P.flankK).d,d1=strike(f,h,1).d;Math.random=mr;phase='player';return{d,d1,k:P.flankK}});
   ok(D.d>D.d1,'Flankenstoß trifft mit ×'+D.k+' ('+D.d1+' → '+D.d+')')}
  {await go(6010,1);const R=await pg.evaluate(async()=>{const f=foes.find(x=>x.boss);const mr=Math.random;Math.random=()=>.0;f.cd=5;planIntents();Math.random=mr;const it=f.intent;
      const key=BSKL.pick(f.type,f.skN|0),nm=key==='sig'?BSK[f.type][0]:BSKL.SK[key].n;await new Promise(r=>setTimeout(r,120));return{k:it.k,n:it.n,nm,sb:!!f.sb,w:f._tnw,FW,t:f.type}});
   ok(R.k==='skill'&&!R.sb&&R.n&&R.n.indexOf(R.nm)>0,'Boss-Fähigkeit wird vorher angekündigt ('+R.t+'): „'+R.n+'“');
   ok(R.w>0&&R.w<R.FW-6,'Telegraph-Text passt auf das Feld ('+Math.round(R.w)+' px von '+R.FW+')')}
  {await go(400,1);const R=await pg.evaluate(async()=>{const f=foes.find(x=>x.boss);if(!f.sb)return{sb:0};const mr=Math.random,P=sd.prs;sd.prs=Object.assign({},P,{flank:1});let hit=null;
      for(let i=0;i<8&&!hit;i++){f.cd=5;f.sbN=i;Math.random=()=>.5;planIntents();Math.random=mr;if(f.intent.k==='skill'||f.intent.k==='strong')hit={k:f.intent.k,n:f.intent.n,mv:SBOSS.plan(f.type,f.sbMv,sd.L).n}}
      const fl=foes.filter(x=>x.sb&&x.intent.k==='flank').length;sd.prs=P;return{sb:1,hit,fl}});
   ok(!R.sb||(R.hit&&R.hit.n==='✦ '+R.hit.mv&&R.fl===0),'Bild-Boss (Etage 400): schwerer Zug wird angekündigt („'+(R.hit&&R.hit.n)+'“), keine Flanke über seine eigenen Züge')}
  /* Phasen-Ankündigung und Phasenwechsel */
  {await go(1000,1);const R=await pg.evaluate(async()=>{const f=foes.find(x=>x.boss);f.hp=Math.round(f.mhp*.7);await new Promise(r=>setTimeout(r,200));const ann=f._phx,pend=(f.phW|0)&~(f.ph|0);
      shield=3;for(const h of heroes){h.st.shld=2;h.shc=2;h.shbX=0;h.gauge=100}await bossPhase(f,0);const al=heroes.filter(h=>!h.dead),s0={shield,shb:sd.prsShb,shc:al.every(h=>h.shbX===1&&(h.st.shld>0?h.shc===1:true)),pst:f.pst};
      const g0=heroes.filter(h=>!h.dead).map(h=>h.gauge);f.cdM=4;f.cd=4;await bossPhase(f,1);const g1=heroes.filter(h=>!h.dead).map(h=>h.gauge),cd=f.cd;const a0=f.atk;await bossPhase(f,2);
      return{ann,pend,s0,g0,g1,cd,ar:f.atk/a0,pst:f.pst,ok:heroes.every(h=>Number.isFinite(h.hp))}});
   ok(R.ann==='⚠ Zorn · Schildbruch'&&R.pend===1,'Phase wird angekündigt, bevor der Boss am Zug ist: „'+R.ann+'“');
   ok(R.s0.shield===3&&R.s0.shb===1&&R.s0.shc&&R.s0.pst===1,'Phase 1 (Schildbruch): bis Kampfende Schild ×0,6 und Block-Schilde halten nur einen Treffer (nichts gelöscht, genommene Treffer in shbX)');
   ok(R.g1.every((g,i)=>g<=R.g0[i])&&R.cd===3,'Phase 2 (Tempo-Druck): Kunstleiste gesenkt, Verheerung einen Zug früher');
   ok(Math.abs(R.ar-1.12)<1e-9&&R.pst===3&&R.ok,'Phase 3 (Todeswut): Boss-Angriff ×1,12')}
  /* mehrere Schwellen auf einmal, Betäubung, Phasen-Absicht */
  {await go(1000,1);const R=await pg.evaluate(async()=>{const f=foes.find(x=>x.boss);for(const x of foes)if(x!==f){x.hp=0;x.dead=true}f.hp=Math.round(f.mhp*.2);await new Promise(r=>setTimeout(r,250));
      const a={phx:f._phx,k:f.intent.k};f.st.stun=1;for(const h of heroes){h.hp=h.mhp=1e12;h.eva=0}await enemyTurn();const b={phx:f._phx,ph:f.ph,phQ:f.phQ,k:f.intent.k};f.st={};await enemyTurn();
      const c={phx:f._phx,ph:f.ph,phQ:f.phQ,k:f.intent.k};return{a,b,c}});
   ok(R.a.phx==='⚠ Zorn · Schildbruch'&&R.a.k==='phase','Treffer über drei Schwellen: Hinweis nennt die Phase, die zuerst kommt („'+R.a.phx+'“), Absicht wird zur Phase');
   ok(R.b.phQ===1&&R.b.phx==='⚠ Zorn · Schildbruch'&&R.b.k==='phase','Boss betäubt: Phase bleibt vorgemerkt und angekündigt '+JSON.stringify(R.b));
   ok(R.c.phx==='⚠ Raserei · Tempo-Druck'&&(R.c.ph&1)===1&&R.c.phQ!==1,'nach der Phase: Hinweis springt auf die nächste offene Phase ('+R.c.phx+')')}
  /* kein neuer One-Shot über alle Druck-Quellen: Angriff, Todeswut, Flanke, Schildbruch, Durchschlag, Wundstoß */
  {await go(397);const R=await pg.evaluate(()=>{const mr=Math.random;Math.random=()=>.5;const P=sd.prs,f=foes[0],h=heroes[0],at=f.atk,pa=f.prsA;h.guard=0;h.st.wall=0;shield=3;shieldPw=9;
      const ref=A=>{sd.prs=null;f.atk=A;const d=strike(f,h,1).d;sd.prs=P;return d},prs=A=>{f.prsA=P.atk*P.wut;f.atk=A*f.prsA;PKX=P.flankK;const d=strike(f,h,P.flankK).d;PKX=1;f.prsA=pa;return d};
      let bad=[],n70=0;for(let i=0;i<40;i++){const A=at*Math.pow(1.35,i-12),v0=ref(A),v1=prs(A);if(v1<v0-1||(v1>Math.round(.7*h.mhp)+1&&Math.abs(v1-v0)>1))bad.push([i,v0,v1]);if(v0<.7*h.mhp&&v1>=.69*h.mhp)n70++}
      f.atk=at;shield=0;Math.random=mr;return{bad,n70,shb:P.shb}});
   ok(R.shb&&R.bad.length===0&&R.n70>0,'40 Angriffsstärken mit Schild, Schildbruch, Flanke und Todeswut: nie schwächer als ohne Druck, über 70 % LP nur wie ohne Druck '+JSON.stringify(R.bad.slice(0,3)))}
  /* Block-Schild, den Schildbruch genommen hat: zählt als geblockt, kein neuer One-Shot */
  {await go(397);const R=await pg.evaluate(()=>{const mr=Math.random;Math.random=()=>.5;const f=foes[0],h=heroes[0],at=f.atk;h.guard=0;h.st={};h.eva=0;shield=0;
      h.st.shld=1;h.shc=3;const sb=sd.prs.shb;f.atk=at*1e6;const b4=h.hp;dmgHero(h,strike(f,h,1),f);const blocked=h.hp===b4,x=h.shbX;const d=strike(f,h,1).d;f.atk=at;Math.random=mr;return{sb,blocked,x,d,mhp:h.mhp}});
   ok(R.sb&&R.blocked&&R.x===2&&R.d<=Math.round(R.mhp*.7)+1,'Schildbruch: Block hält einen Treffer, die zwei genommenen zählen als geblockt, der nächste Riesentreffer nimmt höchstens 70 % ('+R.d+' von '+R.mhp+')')}
  /* Aufladung hat Vorrang vor einer offenen Phase */
  {await go(1000,1);const R=await pg.evaluate(()=>{const f=foes.find(x=>x.boss);f.cdM=4;f.cd=1;f.charge=0;f.st={};f.phQ=0;f.ph=0;f.phW=3;planIntents();const r={k:f.intent.k,ch:f.charge};f.charge=0;return r});
   ok(R.k==='blast'&&R.ch===1,'offene Phase und fällige Verheerung: die Aufladung startet zuerst (§85), Phase bleibt vorgemerkt')}
  /* Tempo-Druck und „Rausch“ */
  {const sw=await pg.evaluate(()=>{for(let F=251;F<1000;F++)if(TOWER.floor(F).rule.k==='swift'&&!TOWER.floor(F).boss)return F;return 0});await go(sw);
   const R=await pg.evaluate(()=>{const h=heroes.find(x=>!x.dead&&x.er<6);const g=heroes.map(x=>x.gauge);if(!h)return{g};h.st={};h.gauge=0;gain(h,10);return{g,inc:h.gauge,gm:h.gm*(h.m?h.m.gm:1),k:sd.prs.gk}});
   ok(R.g.some(x=>x===70)&&!R.g.some(x=>x===100),'„Rausch“ unter Tempo-Druck (Etage '+sw+'): Start mit 70 statt 100 ('+R.g+')');
   if(R.inc!=null)ok(Math.abs(R.inc-10*R.gm*R.k)<1e-9,'Tempo-Druck: Kunstleiste lädt ×'+R.k)}
  /* echte Kampfrunden ohne Abbruch */
  for(const F of[397,1500,6000]){await go(F);const R=await pg.evaluate(async()=>{let bad=0;for(let i=0;i<4&&alive(heroes).length&&alive(foes).length;i++){planIntents();await enemyTurn();for(const x of[...heroes,...foes])if(!Number.isFinite(x.hp)||!Number.isFinite(x.atk))bad++}return{bad,al:alive(heroes).length}});
    ok(R.bad===0,'Etage '+F+': vier Gegnerrunden, keine ungültigen Werte (noch '+R.al+' Helden stehen)')}
  /* Mobile Ansichten */
  for(const [w,h] of[[360,640],[320,568],[280,520]])for(const q of[0,2]){const p2=w===360?pg:await open(w,h);
    const R=await p2.evaluate(async q=>{const S=__ae.save;closeModal();S.opt.q=q;syncQ();S.twr.best=396;goView('vTower');await new Promise(r=>setTimeout(r,700));const v=document.getElementById('vTower'),b=v.querySelector('.twprev b'),nav=document.querySelector('.nav').getBoundingClientRect();
      let mb=0;for(const x of v.querySelectorAll('.twbot *'))if(x.offsetParent)mb=Math.max(mb,x.getBoundingClientRect().bottom);
      const tg=b.textContent;b.textContent=tg.replace(/ · Druck \d+/,'');let mb0=0;for(const x of v.querySelectorAll('.twbot *'))if(x.offsetParent)mb0=Math.max(mb0,x.getBoundingClientRect().bottom);b.textContent=tg;
      const r={mb0,bh:b.getBoundingClientRect().height,tag:b?b.textContent:'',tip:b?b.title:'',sx:v.scrollWidth-v.clientWidth,sy:v.scrollHeight-v.clientHeight,mb,nav:nav.top,anim:[...v.querySelectorAll('*')].filter(e=>getComputedStyle(e).animationName!=='none').length};
      openTowerCP(410);await new Promise(r2=>setTimeout(r2,300));const sh=document.querySelector('#sheet');r.cp=sh?sh.textContent.indexOf('Turmdruck')>=0:false;r.cpx=sh?sh.scrollWidth-sh.clientWidth:9;closeModal();S.twr.best=6100;return r},q);
    const L=w+'×'+h+(q?' Sparsam':' Hoch')+': ';
    ok(/Druck 1/.test(R.tag)&&/Durchschlag/.test(R.tip),L+'Vorschau zeigt „'+R.tag+'“, Werte im Tooltip');
    ok(R.bh<24,L+'Kopf der Vorschau bleibt einzeilig ('+Math.round(R.bh)+' px)');
    if(w>=320)ok(R.sx<=0&&R.sy<=0&&R.mb<=R.nav+1,L+'Turm-Ansicht ohne Scrollen und über der Navigation ('+R.sx+'/'+R.sy+', '+Math.round(R.mb)+' ≤ '+Math.round(R.nav)+')');
    else ok(R.sx<=0&&Math.abs(R.mb-R.mb0)<1,L+'nichts breiter, gleiche Höhe wie ohne Druck-Kennzeichen ('+Math.round(R.mb)+'; die Ansicht scrollt auf 280×520 schon vor 4.63)');
    ok(R.cp&&R.cpx<=0,L+'Checkpoint nennt den Turmdruck, nichts ragt heraus');
    if(q)ok(R.anim===0,L+'keine Animation in der Turm-Ansicht');
    /* Telegraph im Kampf auf dieser Breite */
    const K=await p2.evaluate(async q=>{closeModal();__ae.save.opt.q=q;syncQ();runTower(6010,true);AEFX.gateSkip();AEFX.gateSkip();await new Promise(r=>setTimeout(r,400));wave=sd.waves.length-1;spawnWave();intro=0;await new Promise(r=>setTimeout(r,150));const f=foes.find(x=>x.boss);const mr=Math.random;Math.random=()=>0;f.cd=5;f.phW=f.ph=0;f.phQ=0;f._tnn=null;planIntents();Math.random=mr;await new Promise(r=>setTimeout(r,150));const tnw=f._tnw;
      f.hp=Math.round(f.mhp*.7);const now=Date.now();__ae.save.twr.buf={gold:{p:50,u:now+6e5},aether:{p:15,u:now+6e5}};TSOFX.refresh();await new Promise(r=>setTimeout(r,250));
      const ct=cv.getBoundingClientRect().top,th=document.getElementById('tsoHud'),tb=th&&!th.hidden?th.getBoundingClientRect().bottom-ct:0,bb=document.getElementById('bossBar').getBoundingClientRect().bottom-ct;
      let ri=0;for(let k=0;k<BBAR.ROWS.length;k++)if(BBAR.ROWS[k].f===f)ri=k;const wy=PHY.top+PHY.row*BBAR.COL.n+PHY.gap+PHY.line*ri+TSOFX.rows*PHY.tso;__ae.save.twr.buf={};TSOFX.refresh();
      return{tn:tnw,ph:f._phw,FW,lo:GQ>=2,top:wy-12,tb,bb,rows:TSOFX.rows,k:f.intent.k}},q);
    ok(K.top>=K.bb&&K.top>=K.tb-1,L+'Phasen-Hinweis liegt unter Boss-Leiste und Sonder-Buffs (Oberkante '+Math.round(K.top)+', Leiste '+Math.round(K.bb)+', Buffs '+Math.round(K.tb)+')');
    ok(K.tn>0&&K.tn<K.FW-6&&K.ph>0&&K.ph<K.FW-6&&K.k==='phase',L+'Telegraph und Phasen-Hinweis passen auf das Kampffeld ('+Math.round(K.tn)+'/'+Math.round(K.ph)+' px von '+K.FW+')');
    if(q)ok(K.lo,L+'Kampf zeichnet in Sparsam');
    if(p2!==pg)await p2.context().close()}
  ok(errs.length===0,'keine Seitenfehler '+JSON.stringify(errs.slice(0,3)));
  await b.close()}catch(e){ok(0,'Browser: '+e.stack)}
console.log('turmdruck: '+n+' Prüfungen, '+bad+' Fehler'+(PORT?'':' (ohne Browser)'));process.exit(bad?1:0)})();
