/* Tests für den Turm-Einzelhelden Nachtklinge Jin (ab Patch 4.59, CLAUDE.md §110): genau ein Schatten-Held mit cat 'turm' (id 46),
   nicht im Aethertor und in keinem Standard-Pool, einmal als Turm-Geschenk (ohne neues Spielstand-Feld), Kunst/Meister/Ultra über Bausteine
   (Bedingung kind statt Sonderfall in game.js), Angriffstempo mit festem Deckel, Beschwörungen nur als Anzeige (summonfx.js),
   Sprite zur Laufzeit aus Nyx abgeleitet (keine Bilddatei), blaue Augen ab 14★ als Überlagerung, Speicher-Budget unverändert.
   Aufruf: node tests/nachtklinge.js <www-Ordner> [Port]   – ohne Port Daten und Quelltext, mit Port (Playwright) echte Kämpfe, Sparsam, Ansichten. */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const {loadGame,seeded}=require('./lib/helfer');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3];
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8'),strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:\\])\/\/[^\n]*/g,'$1');
const X=loadGame(dir,['data.js','abilities.js','rates.js','sonder.js','modes.js','roster.js','heldsprites.js','abysprites.js','weaponfxdata.js','statusview.js'],
  ['HEROES','RST','ABIL','HSD','HSDX','WFX','MODES','SV','gatePool','gatePull','gateHero','bondOf']);
const {HEROES:H,RST,ABIL,HSD,HSDX,WFX,MODES,SV,gatePool,gatePull,bondOf}=X;
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const J=H[46];

console.log('1) Identität und Pools');
ok(J&&J.name==='Jin'&&J.epi==='Nachtklinge des Abgrunds'&&J.el==='schatten'&&J.w==='dolche'&&J.cat==='turm'&&J.role==='spd','Jin: id 46, Schatten, Dolche, Assassine, cat turm');
ok(H.filter(h=>h.cat).length===1&&H.filter(h=>h.name==='Jin').length===1,'genau ein Turm-Held, genau ein Jin (keine Duplikate)');
ok(H.slice(0,46).every(h=>!h.cat)&&RST.DEF.slice(0,46).every((d,i)=>d===RST.DEF[i]),'ids 0–45 unverändert regulär');
ok(RST.OLDN===1069&&[0,100,500,865,1068].every(i=>RST.oldMap(i)>=0&&RST.oldMap(i)<40),'Umwandlung alter Spielstände zielt weiter nur auf ids 0–39');
{const P=gatePool();ok(P.length===46&&!P.includes(J)&&P.every((h,i)=>h===H[i]),'Aethertor-Pool: 46 reguläre Helden, ohne Jin, gleiche Reihenfolge')}
{const rnd=seeded(4646);let c=0,t=0;for(let i=0;i<4000;i++)for(const x of gatePull({gems:45,pity:0,free:''},10,false,'2026-01-01',rnd)){t++;if(x.h===J)c++}ok(t===40000&&c===0,'40 000 Züge am Tor: nie Jin')}
ok(!RST.byGroup(4).includes(J)&&RST.byGroup(4,true).includes(J),'Rollen-Liste ohne Jin (mit all: mit)');
ok(!RST.ofEl('schatten').includes(J)&&ELS_ok(),'Element-/Insel-Pools ohne Jin');
function ELS_ok(){for(const el of['glut','flut','hain','sturm','licht','schatten','frost','erde','zeit','aether','seuche'])for(let k=0;k<12;k++){const h=RST.heroForEl(el,k);if(!h||h.cat)return false}return true}
ok(MODES.NSTD===46,'Lexikon zählt 46 Standard-Helden');
ok(['glut','schatten','licht'].every(el=>MODES.trialPool(el).every(h=>!h.cat)),'Prüfungs-Pool ohne Jin');
ok(/const BYR=\[null,1,2,3,4,5\]\.map\(r=>r&&HEROES\.filter\(h=>!h\.ex&&!h\.cat\)\)/.test(rd('game.js')),'Belohnungs-/Laden-Pools (BYR) ohne Jin');
ok(bondOf(J)==null,'kein Seelenbund (Partner-id 47 gibt es nicht)');
{const old=w=>H[(w*5+3)%46],nw=w=>{const P=RST.pool();return P[(w*5+3)%P.length]};let same=true;for(let w=0;w<3000;w++)if(old(w)!==nw(w))same=false;
 ok(same,'Wochenheld: Rotation über 3000 Wochen identisch zu vorher, nie Jin');
 const M=rd('meta.js');ok(/const evHero=w=>\{const P=typeof RST!=='undefined'\?RST\.pool\(\):HEROES;return P\[\(w\*5\+3\)%P\.length\]\};/.test(M)&&/return\{h:evHero\(w\),c:save\.evc\.c,left\}/.test(M),'evInfo nutzt evHero (Standard-Pool)')}

console.log('2) Turm-Geschenk (ohne neues Spielstand-Feld)');
{const g0=RST.towerGift(999,{}),g1=RST.towerGift(1000,{}),g2=RST.towerGift(5000,{46:1}),g3=RST.towerGift(1e6,{}),g4=RST.towerGift(100,{}),g5=RST.towerGift(500,{});   /* Schwelle seit Patch 4.65 (§116): Turm-Rekord 1000 */
 ok(g0===null&&g4===null&&g5===null,'Rekord 100, 500, 999: noch kein Geschenk (Schwelle 1000)');ok(g1&&g1.h===J&&g1.tier===5&&g1.from===1000,'ab Rekord 1000: Jin auf 5★');ok(g2===null,'schon im Lexikon (dex): kein zweites Mal');ok(g3&&g3.h===J,'hoher Rekord (alter Spielstand): Geschenk wird nachgereicht')
 ok(RST.giftOf(J)&&RST.giftOf(J).from===1000&&!RST.giftOf(H[0]),'giftOf nur für Jin, Schwelle 1000')}
{const M=rd('meta.js'),l=M.split('\n').find(x=>/RST\.towerGift\(T\.best,save\.dex\)/.test(x))||'';
 ok(!!l&&/R\.hero=g\.h;R\.heroTier=g\.tier/.test(l)&&!/save(\.\w+)+\s*(=[^=]|\+=|-=|\+\+)/.test(l),'runTower: Geschenk über R.hero/R.heroTier (gainHero, Lexikon), keine neue Zuweisung an save');
 ok(/H\.cat/.test(M.split('function sfTarget')[1].slice(0,300)),'Sternenfusion ohne Turm-Helden')}

console.log('3) Fähigkeiten über Bausteine');
const S=ABIL.stepsOf(J),ctx=(kind,st)=>({c:J,t:{st:st||{},hp:1,mhp:1},heroes:[],foes:[],turn:1,chain:0,mult:1,rnd:()=>0,kind});
ok(S.pat&&S.pat.n==='Schattenruf','Kunst-Muster Schattenruf (PATX, nur über spec.pat)');
{const kinds=['art','sig','leg','ms'],on=k=>S.extra.filter(e=>ABIL.ok(e,ctx(k))).map(e=>e.op+':'+(e.k||e.stat)).join();
 ok(on('art')==='dmg:1.2,status:frier,fx:def'&&on('sig')===on('art')&&on('leg')===on('art'),'Kunst/Signatur/Legendär: Eisritter Igron (Hieb, Erstarren, Team-Verteidigung)');
 ok(on('ms')==='dmg:0.3,status:gift,status:sog','Meisterkunst: Schwarmfürst Vex (Schwarm auf alle, Gift, Leerensog)');
 ok(on('ult')==='','Bedingung kind: in der Ultra greift keine Kunst-Ergänzung');
 ok(ABIL.CONDS.kind('ms',{kind:'ms'})&&!ABIL.CONDS.kind('ms',{kind:'art'})&&ABIL.CONDS.kind(['art','sig'],{kind:'sig'})&&!ABIL.CONDS.kind(null,{kind:'art'}),'CONDS.kind: Text oder Liste')}
ok(ABIL.nameOf(J,'art')==='Eisritter Igron'&&ABIL.nameOf(J,'sig')==='Eisritter Igron'&&ABIL.nameOf(J,'ms')==='Schwarmfürst Vex'&&ABIL.nameOf(J,'ult')==='Abyss Marschall'&&!ABIL.nameOf(H[0],'ult')&&!ABIL.nameOf(H[16],'art'),'Namen je Kunstart (nameOf), andere Helden ohne');
ok(ABIL.summonOf(J,'art')==='igron'&&ABIL.summonOf(J,'leg')==='igron'&&ABIL.summonOf(J,'ms')==='vex'&&ABIL.summonOf(J,'ult')==='marschall'&&!ABIL.summonOf(H[16],'ult')&&!ABIL.summonOf(H[0],'art'),'Beschwörung je Kunstart (summonOf)');
{const ue=ABIL.ultExtra(J);ok(ue.length===2&&ue[0].op==='fx'&&ue[0].stat==='aspd'&&ue[0].v===200&&ue[0].n===3&&ue[0].to==='self'&&ue[0].stack.mode==='refresh'&&ue[0].stack.max===1&&ue[1].op==='status'&&ue[1].k==='sog'&&ue[1].to==='foeAll','Ultra: +200 % Angriffstempo (selbst, 3 Runden, kein Stapeln) und Leerensog auf alle');
 ok(H.slice(0,46).every(h=>ABIL.ultExtra(h).length===0),'alle anderen Helden: keine Ultra-Ergänzung (Verhalten unverändert)');
 ok(ABIL.ultBonus(J,ctx('ult',{sog:2}))>0&&ABIL.ultBonus(J,ctx('ult',{sog:2}))<=ABIL.LIM.ultMax,'Ultra-Bonus gegen Leerensog, unter dem Deckel')}
ok(ABIL.passivesOf(J).length>0&&ABIL.leadOf(J).some(b=>!b.to)&&ABIL.leadOf(J).some(b=>b.to)&&J.leadN==='Abgrundpakt','Passiv und Anführer (Team-Basis + Förderung)');

console.log('4) Angriffstempo mit Deckel');
{const L=ABIL.LIM.aspd;ok(L.max===2&&L.hits===2&&L.k===.55&&L.gap===90,'LIM.aspd: höchstens +200 %, höchstens 2 Nachschläge zu 55 %, 90 ms Abstand');
 const u=v=>{const x={fx:[]};if(v)for(const e of v)ABIL.addFx(x,e,'t');ABIL.refresh(x);return x};
 ok(ABIL.aspdHits(u())===0&&ABIL.aspdHits({})===0&&ABIL.aspdHits(null)===0,'ohne Angriffstempo keine Nachschläge');
 ok(ABIL.aspdHits(u([{stat:'aspd',v:100,n:3}]))===1&&ABIL.aspdHits(u([{stat:'aspd',v:200,n:3}]))===2,'+100 % → 1, +200 % → 2');
 const big=u([{stat:'aspd',v:400,n:3,id:'a'},{stat:'aspd',v:900,n:3,id:'b'},{stat:'aspd',v:200,n:3,id:'c'}]);ok(big.m.aspd<=L.max&&ABIL.aspdHits(big)<=L.hits,'gestapelt +1500 %: gedeckelt auf '+big.m.aspd+' → '+ABIL.aspdHits(big)+' Nachschläge');
 const G=rd('game.js'),l=G.split('\n').find(x=>/ABIL\.aspdHits\(h\)/.test(x))||'';
 ok(/for\(let i=0;i<xa&&pickTarget\(\);i\+\+\)/.test(l)&&/ABIL\.LIM\.aspd\.gap/.test(l)&&/ABIL\.LIM\.aspd\.k/.test(l),'heroAct: feste Schleife bis xa, Abstand und Stärke aus LIM');
 ok(!/gain\(/.test(l)&&!/heroAct|doArt|doUlt/.test(l),'Nachschläge laden keine Kunstleiste und lösen keine Fähigkeit aus (keine Endlosschleife)')}

console.log('5) Keine Sonderfälle, Anzeige getrennt');
{const G=strip(rd('game.js')),M=strip(rd('meta.js'));ok(!/Jin|Igron|Vex|Marschall|igron|marschall/.test(G)&&!/Jin|Igron|Marschall/.test(M),'game.js/meta.js nennen Jin und seine Beschwörungen nicht');
 ok(/ABIL\.nameOf\(h,kd\)/.test(G)&&/SUMFX\.cast\(h,ABIL\.summonOf\(h,artKind\),T\)/.test(G)&&/SUMFX\.cast\(h,ABIL\.summonOf\(h,'ult'\),null\)/.test(G)&&/ABIL\.ultExtra\(h\)/.test(G),'Haken: Name, Beschwörung, Ultra-Ergänzung');
 ok(/kind:artKind/.test(G),'artCtx reicht die Kunstart als kind weiter')}
{const F=rd('summonfx.js'),I=rd('index.html'),K=rd('skillfx.js'),B=F.split('BILD-SCHLEIFE')[1].split('ENDE BILD-SCHLEIFE')[0];
 ok(I.indexOf('atkfx.js')>0&&I.indexOf('summonfx.js')>I.indexOf('atkfx.js')&&I.indexOf('summonfx.js')<I.indexOf('vfx.js"'),'summonfx.js lädt direkt nach atkfx.js (vor vfx.js)');
 ok(/SUMFX\.has\(f\.k\)\)\{SUMFX\.draw\(c,f\)/.test(K),'skillfx.js zeichnet sx_sum über SUMFX');
 ok(!/\bnew |=>|\.push\(|\.map\(|\.filter\(|\.slice\(|Math\.random|createLinearGradient|createRadialGradient|shadowBlur|\[\s*\]|\{\s*\}/.test(strip(B)),'Bild-Schleife: keine Objekte, Listen, Pfeile, Zufall, Verläufe');
 ok(!/Math\.random|new Map|new Set|WeakMap|localStorage|save\./.test(strip(F)),'summonfx.js: kein Zufall, kein Zwischenspeicher, kein Spielstand');
 ok(/lo\)return|if\(lo\|\|!T\)/.test(F)&&/GQ>=2/.test(F),'Sparsam: nur die Gestalt')}
ok(SV.FXN.aspd==='T'&&SV.FXT.aspd==='Angriffstempo','Zustands-Marke Angriffstempo');

console.log('6) Sprite, Augen, Waffe, Speicher');
const D=HSDX.list[46-HSDX.from];
ok(HSDX.n===11&&D&&D.src===16&&D.flip===1&&!D.orb&&D.sc>0&&D.sc<1,'HSDX: Jin aus Nyx (16), gespiegelt, verkleinert, keine Bilddatei');
ok(D.dg&&/^#[0-9a-f]{6}$/.test(D.dg.c1)&&/^#[0-9a-f]{6}$/.test(D.dg.c2)&&D.dg.c1==='#c81828'&&D.dg.c2==='#ffd36a','Reliktdolch: Klinge rot, Kern gold');
ok(D.eye&&D.eye.from===14&&D.eye.p.length===2&&D.eye.p.every(p=>p[0]>0&&p[0]<HSD.w&&p[1]<HSD.h*D.neck)&&/^#[0-9a-f]{6}$/.test(D.eye.c),'Augen: zwei Punkte über dem Hals, ab 14★');
{const Dr=rd('draw.js'),fn=Dr.split('function heroEyes')[1].split('\nfunction ')[0];
 ok(/SGLFX\.front\(c,h,im,ix,iy,iw,ih,t\);\n\s*\{const e=h\.r>=14\?hsdE\(h\.id\):null;if\(e&&e\.eye&&h\.r>=e\.eye\.from\)heroEyes\(/.test(Dr),'drawHero: Augen nach Rüstung und Glanz, nur ab 14★, nur mit Sprite');
 ok(!/\bnew |=>|\.push\(|\[\s*\]|\{\s*\}|Math\.random/.test(strip(fn))&&/!lowQ/.test(fn),'heroEyes: keine Zuteilung, Sparsam ohne Leuchten');
 ok(/DG&&py>=DG\.y0/.test(Dr)&&/EY\.pr\*EY\.pr/.test(Dr),'heroTint: Dolch umfärben, Augen der Basis schützen')}
ok(WFX.A[46]&&WFX.A[46].length===2&&WFX.C&&WFX.C[46]&&WFX.C[46].c==='#d81f2a'&&WFX.C[46].l==='#ffd36a'&&/WFX\.C&&WFX\.C\[id\]/.test(rd('weaponfx.js')),'Waffen-Glow rot-gold am Reliktdolch');
{const full=HSD.w*HSD.h*4,P=HSDX.list[4].sc,pw=Math.round(HSD.w*P),ph=Math.round(HSD.h*P),jw=Math.round(HSD.w*D.sc),jh=Math.round(HSD.h*D.sc),tot=40*full+6*pw*ph*4+jw*jh*4,cap2=9*1048576*.99;
 ok(tot<=cap2,'47 Sprites passen ins unveränderte Budget bei 2 GB ('+tot+' ≤ '+Math.round(cap2)+')');
 ok(40*full+6*pw*ph*4+Math.round(HSD.w*.8)*Math.round(HSD.h*.8)*4>cap2,'mit Pack-Maßstab .8 passte Jin nicht (darum .58)')}
{const D2=rd('draw.js');ok(/function heroOrder\(X\)/.test(D2)&&/d&&d\.sc<1/.test(D2),'heroOrder: verkleinerte Sprites (Packs, Jin) zuerst verdrängt')}

console.log('7) Leitplanken');
{let s='';try{s=cp.execSync('git status --porcelain -- img',{cwd:dir,encoding:'utf8'})+cp.execSync('git status --porcelain -- android www/guard.js tests/sim-unabhaengig.js',{cwd:path.join(dir,'..'),encoding:'utf8'})}catch(e){s='?'}s=require('./lib/helfer').ohneFreigabe(s);
 ok(s.trim()==='','www/img, android/, guard.js und sim-unabhaengig unverändert '+s.trim().slice(0,100))}
{const G=rd('guard.js');ok(/\['Helden-Sprites',\(\)=>HSPR\.IMG,9,40\]/.test(G),'guard.js: Helden-Sprites 9 MB, 40 bleiben')}
{const A=fs.readFileSync(path.join(dir,'..','android','app','build.gradle'),'utf8');ok(/versionCode 95/.test(A)&&/versionName "3\.8\.1"/.test(A),'Android 95 / 3.8.1')}

(async()=>{
if(PORT){console.log('8) Im Browser');
  const {chromium}=require('playwright');const b=await chromium.launch();
  const page=async(w,h)=>{const pg=await(await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1})).newPage();pg.errs=[];pg.on('pageerror',e=>pg.errs.push(String(e)));
    await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(900);await pg.evaluate(()=>{try{endStory()}catch(e){}});
    await pg.waitForFunction(()=>typeof HSPR!=='undefined'&&HSPR.dv===HSDX.n,null,{timeout:30000}).catch(()=>{});await pg.waitForTimeout(400);return pg};
  const pg=await page(360,640);
  const S=await pg.evaluate(()=>{const im=HSPR.IMG.get(46),g=GUARD.defs.find(d=>d.name==='Helden-Sprites');let by=0;for(const v of HSPR.IMG.values())by+=v.naturalWidth*v.naturalHeight*4;GUARD.trim(true);
    return{w:im&&im.naturalWidth,h:im&&im.naturalHeight,data:!!im&&/^data:image\/png/.test(im.src),size:HSPR.IMG.size,after:HSPR.IMG.size,keys:[...HSPR.IMG.keys()].slice(0,7).join(),by,keep:g.keep}});
  ok(S.w===155&&S.h===115&&S.data,'Jins Sprite 155×115 (Datenbild)');ok(S.size===47&&S.after===47&&S.keep===40,'47 Sprites, Wächter entfernt nichts');ok(S.keys==='40,41,42,43,44,45,46','verkleinerte Sprites vorn (zuerst verdrängt)');
  /* Augen und Dolch: Pixel an den Augenpunkten bei 13★ und 14★ */
  const E=await pg.evaluate(()=>{const cv=document.createElement('canvas');cv.width=HSD.w*2;cv.height=HSD.h*2;const c=cv.getContext('2d',{willReadFrequently:true}),e=HSDX.list[10].eye,out={};GQ=0;
    for(const r of[13,14,20]){c.clearRect(0,0,cv.width,cv.height);c.save();c.translate(HSD.w,HSD.h*1.5);drawHero(c,formOf(HEROES[46],r-1),0,0,1,1);c.restore();
      const im=HSPR.IMG.get(46),K=HSPR.K;let bl=0,rd2=0;for(const p of e.p){const x=Math.round(HSD.w+(p[0]-HSD.ax)*K),y=Math.round(HSD.h*1.5+(p[1]-HSD.ay)*K);const d=c.getImageData(x-1,y-1,3,3).data;for(let i=0;i<d.length;i+=4){if(d[i+2]>d[i]+40&&d[i+2]>120)bl++;if(d[i]>d[i+2]+40&&d[i]>90)rd2++}}
      out[r]={bl,rd:rd2}}return out});
  ok(E[13].bl===0&&E[14].bl>0&&E[20].bl>0,'blaue Augen erst ab 14★ (13★: '+E[13].bl+', 14★: '+E[14].bl+', 20★: '+E[20].bl+')');
  /* echter Kampf: Kunst, Meister, Ultra, Angriffstempo */
  const R=await pg.evaluate(async()=>{let q=4646;Math.random=()=>{q=(q*16807)%2147483647;return q/2147483647};const out={};
    save.opt.spd=50;save.owned[46]={lv:60,xp:0,aw:0,at:46,ev:19,kl:5};for(const id of[0,4,8,12])save.owned[id]=save.owned[id]||{lv:60,xp:0,aw:0,at:id,ev:9,kl:5};save.team=[46,0,4,8,12];closeModal();
    startBattle(customStage({L:20,el:'glut',kind:'test',title:'Jin',n:1,waves:[[{t:'golem',el:'erde'},{t:'golem',el:'hain'},{t:'golem',el:'flut',boss:1}]],music:'battle'}));await new Promise(z=>setTimeout(z,900));
    const J=heroes.find(h=>h.id===46),reset=()=>{buffT=buffA=critT=0;shield=0;chain=0;for(const f of foes){f.dead=false;f.hp=f.mhp=1e7;f.st={};f.sp={};f.cs=0}for(const x of heroes){x.hp=x.mhp;x.dead=false;x.fx=[];x.st={};x.gauge=0;ABIL.refresh(x)}},
      sts=()=>foes.map(f=>Object.keys(f.st||{}).filter(k=>f.st[k]>0).sort().join('+')),dmg=()=>foes.reduce((s,f)=>s+1e7-f.hp,0);let cast=[];const PU=fx.push,NM=['igron','vex','marschall'];fx.push=function(o){if(o&&o.k==='sx_sum')cast.push(NM[o.m]);return PU.apply(this,arguments)};
    out.er=J.er;reset();await doArt(J,false);out.art={st:sts(),d:dmg(),def:heroes.every(h=>(h.fx||[]).some(e=>e.stat==='def')),sum:cast.join()};cast=[];
    reset();await doArt(J,true);out.ms={st:sts(),d:dmg(),sum:cast.join()};cast=[];
    reset();await doUlt(J);out.ult={st:sts(),d:dmg(),sum:cast.join(),aspd:J.m.aspd,hits:ABIL.aspdHits(J),fx:(J.fx||[]).filter(e=>e.stat==='aspd').length};
    /* zweite Ultra: kein Stapeln über den Deckel */
    await doUlt(J);out.ult2={aspd:J.m.aspd,n:(J.fx||[]).filter(e=>e.stat==='aspd').length};
    /* Normalangriff mit Angriffstempo: 1 + 2 Nachschläge, keine Kunstleiste daraus */
    let hc=0,gc=0;const HF=window.hitFoe,GN=window.gain;window.hitFoe=function(a,b,c,d){if(a===J)hc++;return HF(a,b,c,d)};window.gain=function(a,b){if(a===J&&!/applyOrb/.test(new Error().stack))gc++;return GN(a,b)};
    try{phase='player';J.acted=false;J.gauge=0;const r0=Math.random;Math.random=()=>.9;await heroAct(J,0);Math.random=r0;out.atk={hits:hc,g:gc}}finally{window.hitFoe=HF;window.gain=GN}
    /* ohne Angriffstempo: 1 Treffer */
    reset();hc=0;gc=0;window.hitFoe=function(a,b,c,d){if(a===J)hc++;return HF(a,b,c,d)};window.gain=function(a,b){if(a===J&&!/applyOrb/.test(new Error().stack))gc++;return GN(a,b)};try{phase='player';J.acted=false;const r0=Math.random;Math.random=()=>.9;await heroAct(J,0);Math.random=r0;out.atk0={hits:hc,g:gc}}finally{window.hitFoe=HF;window.gain=GN}
    /* Rundenende: Angriffstempo läuft nach 3 Runden ab */
    reset();ABIL.addFx(J,ABIL.ultExtra(J)[0],'ult');ABIL.refresh(J);for(let i=0;i<4;i++){ABIL.tickFx(J,1);ABIL.refresh(J)}out.tick=J.m.aspd;
    fx.push=PU;out.chip=SV.view(heroes.find(h=>h.id===46)).n>=0;return out});
  if(process.env.DBG)console.log(JSON.stringify(R));
  ok(R.er===20,'Jin kämpft auf 20★');
  ok(R.art.d>0&&/frier/.test(R.art.st[0])&&R.art.def&&R.art.sum==='igron','Kunst: Eisritter Igron (Schaden, vorderster erstarrt, Team-Verteidigung, Beschwörung igron)');
  ok(R.ms.d>0&&R.ms.st.every(s=>/gift/.test(s)&&/sog/.test(s))&&R.ms.sum==='vex','Meisterkunst: Schwarmfürst Vex (alle vergiftet und im Leerensog)');
  ok(R.ult.d>0&&R.ult.st.every(s=>/sog/.test(s))&&R.ult.sum==='marschall'&&R.ult.aspd===2&&R.ult.hits===2&&R.ult.fx===1,'Ultra: Abyss Marschall (Fläche, Leerensog, +200 % Angriffstempo → 2 Nachschläge)');
  ok(R.ult2.aspd===2&&R.ult2.n===1,'zweite Ultra: Angriffstempo erneuert, nicht gestapelt (+'+R.ult2.aspd*100+' %)');
  ok(R.atk.hits===3&&R.atk0.hits===1,'Normalangriff: mit Angriffstempo 3 Treffer, ohne 1 ('+R.atk.hits+'/'+R.atk0.hits+')');
  ok(R.atk.g===1&&R.atk0.g===1,'Nachschläge laden die Kunstleiste nicht selbst (gain einmal je Angriff, Lichtkugeln wie bei jedem Treffer ausgenommen: '+R.atk.g+'/'+R.atk0.g+')');
  ok(R.tick===0,'Angriffstempo läuft nach 3 Runden ab');
  /* Zeichnen: Beschwörungen in allen Grafikstufen, Zeit je Bild */
  const Z=await pg.evaluate(()=>{const out={};const J=heroes.find(h=>h.id===46),cv=document.createElement('canvas');cv.width=360;cv.height=400;const c=cv.getContext('2d');
    for(const gq of[0,1,2]){GQ=gq;let ms=0,err=0;for(const k of['igron','vex','marschall']){fx.length=0;SUMFX.cast(J,k,foes[0]);const f=fx[fx.length-1];const t0=performance.now();
      for(let i=0;i<=40;i++){f.t=f.d*i/40;c.save();const r=SKX.drawFx(c,f,360,400);c.restore();if(r===false)err++}ms+=performance.now()-t0;
      out['m'+k+gq]=(f.n|0)}out[gq]={ms:ms/123,err}}GQ=0;fx.length=0;return out});
  ok([0,1,2].every(g=>Z[g].err===0),'Beschwörungen zeichnen in Hoch/Mittel/Sparsam ohne Fehler');
  ok(Z.mvex0===12&&Z.mvex1===8&&Z.mvex2===0,'Schwarm je Grafikstufe 12/8/0');
  ok([0,1,2].every(g=>Z[g].ms<2),'Zeit je Bild unter 2 ms ('+[0,1,2].map(g=>Z[g].ms.toFixed(3)).join(' / ')+' ms)');
  /* Sparsam und 1-GB-Ersatz: Kampf läuft ohne Sprite weiter */
  const F=await pg.evaluate(async()=>{save.opt.q=2;syncQ();const J=heroes.find(h=>h.id===46);await doUlt(J);await new Promise(z=>requestAnimationFrame(()=>requestAnimationFrame(z)));
    const im=HSPR.IMG.get(46);HSPR.IMG.delete(46);let ok1=true;try{const cv=document.createElement('canvas');cv.width=300;cv.height=300;const c=cv.getContext('2d');GQ=2;for(const r of[13,14,20])drawHero(c,formOf(HEROES[46],r-1),150,250,1,1);GQ=0;for(const r of[14,20])drawHero(c,formOf(HEROES[46],r-1),150,250,1,1)}catch(e){ok1=String(e)}
    await doArt(J,false);await doUlt(J);await new Promise(z=>setTimeout(z,300));HSPR.IMG.set(46,im);save.opt.q=0;syncQ();return ok1});
  ok(F===true,'Sparsam und ohne Sprite (1-GB-Ersatz): Zeichnen und Fähigkeiten ohne Fehler ('+F+')');
  ok(!pg.errs.length,'keine Seitenfehler im Kampf '+pg.errs.slice(0,2).join(' | '));
  /* Ansichten: Heldenseite und Lexikon auf 360×640, 320×568, 280×520 */
  for(const [w,h] of[[360,640],[320,568],[280,520]]){const p2=w===360?pg:await page(w,h);
    const V=await p2.evaluate(async()=>{save.owned[46]=save.owned[46]||{lv:60,xp:0,aw:0,at:46,ev:13,kl:5};save.dex[46]=1;closeModal();show('vTeam');await new Promise(z=>setTimeout(z,200));
      openDetail(HEROES[46]);await new Promise(z=>setTimeout(z,700));const d=document.getElementById('detail');let txt='';
      for(const b of['art','ult']){detBand=b;renderDetBands();await new Promise(z=>setTimeout(z,150));txt+=d.textContent}
      const over=[...d.querySelectorAll('*')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+1||r.left<-1)}).length,sc=document.documentElement.scrollWidth>innerWidth;
      document.getElementById('dBack').click();await new Promise(z=>setTimeout(z,200));
      dexF='turm';openDex();await new Promise(z=>setTimeout(z,300));const sh=document.getElementById('sheet'),ch=[...sh.querySelectorAll('[data-f]')].map(e=>e.textContent),jin=/Jin/.test(sh.textContent),
        r=sh.getBoundingClientRect(),ov2=[...sh.querySelectorAll('*')].filter(e=>{if(e.closest('.chips'))return false;const q=e.getBoundingClientRect();return q.width>0&&(q.right>r.right+1||q.left<r.left-1)}).length;dexF='alle';closeModal();
      return{over,igr:/Eisritter Igron/.test(txt),vex:/Schwarmfürst Vex/.test(txt),mar:/Abyss Marschall/.test(txt),tmp:/Angriffstempo/.test(txt),sc,chip:ch.some(t=>/Turm/.test(t)),jin,ov2}});
    if(process.env.DBG)console.log(JSON.stringify(V));
    ok(V.over===0&&!V.sc,w+'×'+h+': Heldenseite ohne Überlauf');ok(V.igr&&V.mar,w+'×'+h+': Heldenseite nennt Eisritter Igron und Abyss Marschall');ok(V.tmp,w+'×'+h+': Ultra-Text nennt das Angriffstempo');
    ok(V.chip&&V.jin&&V.ov2===0,w+'×'+h+': Lexikon-Chip „Turm“ zeigt Jin, nichts läuft über');
    ok(!p2.errs.length,w+'×'+h+': keine Seitenfehler '+p2.errs.slice(0,2).join(' | '))}
  await b.close()}
console.log(bad?`nachtklinge: ${n} Prüfungen, ${bad} Fehler${PORT?'':' (ohne Browser)'}`:`nachtklinge: ${n} Prüfungen, 0 Fehler${PORT?'':' (ohne Browser)'}`);process.exit(bad?1:0)})();
