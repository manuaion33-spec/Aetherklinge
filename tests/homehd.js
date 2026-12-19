/* Großer HD-Homescreen (Patch 4.49, CLAUDE.md §100): homehd.js (HHD), homehdfx.js (HHDFX), homehd.css, Startbild in meta.js.
   Aufruf: node tests/homehd.js <www> [Port]
   Ohne Port: Einbindung und Reihenfolge, HHD rein und eingefroren, Quelltext der Bild-Schleife (keine Zuteilung, keine Verläufe, ein Vorzeichen-Leinwand),
   drawHome/homeCheck in meta.js, homehd.css nur #vHome, Markup, Zeichner in einer Attrappe (Stufen, Zustand, keine neuen Farben je Bild).
   Mit Port (Playwright, Server auf www): Layout und Held auf 7 Bildschirmen, Vorzeichen-Auslöser, Speicher, Zuteilung je Bild (CDP), Zeit,
   Grafikstufen mit Pixelvergleich, reduzierte Bewegung, 11 Ebenen, Antippen, CSS-Zustände, keine Seitenfehler. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(W,f),'utf8'),strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:'"`])\/\/.*$/gm,'$1');
const body=(src,sig)=>{const i=src.indexOf(sig);if(i<0)return'';let d=0,j=src.indexOf('{',i);const k=j;for(;j<src.length;j++){if(src[j]==='{')d++;else if(src[j]==='}'){d--;if(!d)break}}return src.slice(k,j+1)};
const exprAt=(src,sig)=>{const i=src.indexOf(sig);if(i<0)return'';return src.slice(i,i+sig.length-1)+body(src,sig)};
const html=rd('index.html'),hhdSrc=rd('homehd.js'),fxSrc=rd('homehdfx.js'),css=rd('homehd.css'),meta=rd('meta.js'),game=rd('game.js'),guard=rd('guard.js'),style=rd('style.css'),uiaSrc=rd('uia.js');
const ELS=['glut','flut','hain','sturm','licht','schatten','frost','erde','zeit','aether','seuche'];

/* ---------- 1) Einbindung ---------- */
const pos=s=>html.indexOf(s);
ok(pos('src="uia.js"')>0&&pos('src="uia.js"')<pos('src="homehd.js"')&&pos('src="homehd.js"')<pos('src="homehdfx.js"')&&pos('src="homehdfx.js"')<pos('src="game.js"'),'Skripte: uia.js < homehd.js < homehdfx.js < game.js');
ok(pos('href="homehd.css"')>pos('href="uia.css"')&&pos('href="uia.css"')>0,'homehd.css wird nach uia.css geladen');
ok(!/homehd/.test(style),'style.css bleibt unberührt (kein homehd)');
ok(!/HHD|homehd/.test(guard),'guard.js unverändert (kein HHD/homehd)');
ok(!/new Map|new Set|new Image|img\//.test(strip(hhdSrc)+strip(fxSrc)),'homehd*.js ohne Map/Set/Image und ohne Bilddateien');
{let g='';try{g=fs.readFileSync(path.join(W,'..','android','app','build.gradle'),'utf8')}catch(e){}ok(/versionCode 95\b/.test(g),'android/app/build.gradle: versionCode 95')}
{let st=null;try{st=require('child_process').execSync('git status --porcelain -- img',{cwd:path.resolve(W),encoding:'utf8',stdio:['ignore','pipe','ignore']})}catch(e){}
  if(st!==null)st=require('./lib/helfer').ohneFreigabe(st);if(st!==null)ok(st.trim()==='','www/img unverändert (git status leer) '+st.trim().slice(0,120))}

/* ---------- 2) HHD rein ---------- */
const HS=strip(hhdSrc);
ok(!/document|window|localStorage|\bsave\b|Math\.random|Date|performance|setTimeout|requestAnimationFrame/.test(HS),'homehd.js ohne DOM, Spielstand, Zufall, Uhr');
const ctx0={Math,JSON,Object,Array,growth:L=>1+.06*(L-1)};vm.createContext(ctx0);
vm.runInContext(uiaSrc+'\nthis.UIA=UIA',ctx0);vm.runInContext(hhdSrc+'\nthis.HHD=HHD',ctx0);const U=ctx0.UIA,H=ctx0.HHD;
ok(Object.isFrozen(H)&&Object.isFrozen(H.EL)&&Object.keys(H.EL).every(k=>Object.isFrozen(H.EL[k])&&Object.isFrozen(H.EL[k].stone)&&Object.isFrozen(H.EL[k].floor))&&Object.isFrozen(H.Q)&&H.Q.every(Object.isFrozen)&&Object.isFrozen(H.GEO)&&Object.isFrozen(H.GEO.cel)&&Object.isFrozen(H.HERO)&&Object.isFrozen(H.CFG),'HHD, Ebenen, Q, GEO, HERO, CFG eingefroren');
const LK=Object.keys(U.LAYER);
ok(LK.length===11&&Object.keys(H.EL).length===11,'11 Elementar-Ebenen ('+LK.length+')');
ok(JSON.stringify(H.check(LK))==='[]','HHD.check über alle Ebenen ohne Verstoß '+JSON.stringify(H.check(LK)));
ok(ELS.every(e=>LK.includes(e)&&H.EL[e]),'jede Ebene aus UIA.LAYER hat HD-Daten');
{const old=hr=>(hr>=21||hr<6)?3:hr>=18?2:hr<9?1:0;let d=0;for(let h=0;h<24;h++)if(H.tod(h)!==old(h))d++;ok(d===0,'Tageszeit tod(0..23) wie die alte Regel ('+d+' Abweichungen)')}
ok(JSON.stringify(H.TINT)===JSON.stringify([null,['#ffd8a8',.1],['#ff7a3a',.16],['#0a0f3a',.45]]),'Tönungen wie bisher');
{const Q=H.Q,f=Object.keys(Q[0]);ok(f.every(k=>Q[2][k]===0),'Sparsam: alle Ebenen 0');
  ok(['ban','isl','rib','motes','glints','stars','win'].every(k=>Q[1][k]===0),'Mittel: Banner, Inseln, Bänder, Teilchen, Glanz, Sterne, Fenster aus');
  ok(f.every(k=>Q[1][k]<=Q[0][k]&&Q[2][k]<=Q[1][k]),'Budget steigt nie mit sinkender Grafikstufe');
  ok(Q[1].aura===1&&Q[1].ring===1,'Mittel: eine Aura, ein Puls')}
ok(H.bakeD(2.625,0,360,522)===1.75&&H.bakeD(2.625,0,412,797)===1.5&&H.bakeD(1,0,360,522)===1&&H.bakeD(3,2,412,797)===1,'Vorzeichen-Dichte: 1,75 / 1,5 (Speicherdeckel) / 1 / 1 (Sparsam)');
{let e=0;for(const [d,q,w,h] of [[2.625,0,360,522],[2.625,0,412,797],[3,0,412,797],[3,1,412,915],[3,0,600,1200],[2,0,800,1300]]){const bd=H.bakeD(d,q,w,h);if(bd>1&&H.bytes(w,h,bd)>H.CFG.memMax)e++}ok(e===0,'Vorzeichen-Leinwand ≤ 3 MB, solange d > 1')}
ok(Math.abs(H.maxS(1.75,.6)-1.4285714)<1e-4&&H.maxS(1,.6)===1.6,'Schärfe-Deckel maxS(1,75)≈1,4286, maxS(1)=1,6');
ok(Object.keys(H.EL).every(k=>{const I=H.IX[k];return I&&['roof','cel','isl','mote','glyph'].every(f=>Number.isInteger(I[f])&&I[f]>=0&&I[f]<=10)}),'IX: ganze Zahlen 0…10 je Ebene');

/* ---------- 3) homehdfx.js Quelltext ---------- */
const a=fxSrc.indexOf('BILD-SCHLEIFE:'),b=fxSrc.indexOf('ENDE BILD-SCHLEIFE');
ok(a>0&&b>a,'Marken BILD-SCHLEIFE: und ENDE BILD-SCHLEIFE vorhanden');
const LOOP=strip(fxSrc.slice(fxSrc.indexOf('*/',a)+2,b).replace(/\/\*\s*$/,''));
{const RX=/\bnew\b|=>|create(Linear|Radial|Conic)Gradient|createPattern|getImageData|shadowBlur|\.filter\s*=|\.(push|map|filter|slice|concat|forEach|splice)\(|`|'\s*\+|\+\s*'|Math\.random|\bDate\b|document|[=(,:]\s*\[|[=(,:]\s*\{|\{\.\.\./;
  const m=LOOP.match(RX);ok(LOOP.length>2000&&!m,'Bild-Schleife ohne Zuteilung, Verläufe, Texte, Zufall'+(m?' (Treffer: '+LOOP.slice(Math.max(0,m.index-40),m.index+30)+')':''))}
ok(!/case\s+\d+\s*:\s*\{/.test(LOOP),'kein case n:{ in der Bild-Schleife');
ok((LOOP.match(/\.save\(/g)||[]).length===(LOOP.match(/\.restore\(/g)||[]).length&&(LOOP.match(/\.save\(/g)||[]).length>=3,'save( und restore( gleich oft');
ok((strip(fxSrc).match(/createElement\('canvas'\)/g)||[]).length===1,'genau ein createElement(\'canvas\') (eine feste Vorzeichen-Leinwand)');
ok(!/\b(paintScene|lg|range|rng)\(/.test(LOOP)&&/paintScene\(/.test(fxSrc.slice(0,a)),'paintScene, lg, range, rng nur außerhalb der Bild-Schleife');
ok(/function back\(/.test(LOOP)&&/function under\(/.test(LOOP)&&/function over\(/.test(LOOP)&&/function islDraw\(/.test(LOOP)&&/function banDraw\(/.test(LOOP),'back, under, over, islDraw, banDraw liegen in der Bild-Schleife');
ok(!/function (bake|need|init|drop|flush)\(/.test(LOOP),'bake, need, init, drop, flush stehen außerhalb');

/* ---------- 4) meta.js ---------- */
const M=strip(meta),G=strip(game);
const dh=body(M,'function drawHome('),hc=body(M,'function homeCheck('),hh=body(M,'function homeHero('),hm=body(M,'function homeMeasure(');
ok(dh.length>200&&!/new |\{\.\.\.|=>|create(Radial|Linear)Gradient|getBoundingClientRect|querySelector|offset(Top|Height|Left|Width)|\.find\(|drawBg\(|_hero|Date/.test(dh),'drawHome ohne Objekte, Verläufe, DOM-Messung, drawBg, Uhr');
ok(/if\(save\.opt\.q<2\)\{drawWeather\(c,time,el,W,H\);homeRays\(c,W,H,ELEM\[el\]\.l,time\)\}/.test(dh),'die Zeile mit Wetter und Strahlen steht wörtlich in drawHome');
{const s=M.slice(M.indexOf('function homeRays('),M.indexOf('function drawHome('));ok(s.length>50&&(s.match(/function /g)||[]).length===1,'zwischen homeRays und drawHome keine weitere Funktion')}
ok(M.indexOf('const HHS=')>0&&M.indexOf('const HHS=')<M.indexOf('function homeRays(')&&M.indexOf('function homeCheck(')<M.indexOf('function homeRays(')&&M.indexOf('function drawHomeBase(')>M.indexOf('function drawHome('),'HHS/homeCheck vor homeRays, drawHomeBase nach drawHome');
{const calls=(M.match(/homeMeasure\(/g)||[]).length-1,other=fs.readdirSync(W).filter(f=>/\.js$/.test(f)&&f!=='meta.js').filter(f=>/homeMeasure\(/.test(rd(f)));
  ok(calls===1&&/if\(cw!==[^{]*\)\{[^}]*homeMeasure\(\)/.test(hc)&&!other.length,'homeMeasure wird nur in homeCheck hinter if(cw!==… gerufen')}
ok(/function homeLay\(fh,W,top,by,x0,x1,maxS\)/.test(M),'homeLay(fh,W,top,by,x0,x1,maxS), mit 4 Argumenten weiter aufrufbar');
ok(/GQ=q/.test(dh),'drawHome setzt GQ=q');
ok(/function startBattle\(d\)\{if\(typeof HHDFX!=='undefined'\)HHDFX\.drop\(\);/.test(G),'startBattle gibt die Vorzeichen-Leinwand frei (typeof-Prüfung, erste Anweisung)');
{const SW=/save(\.[a-zA-Z_$][\w$]*|\[[^\]]+\])+\s*(=[^=]|\+=|-=|\+\+|--)|\bdelete\s+save\b|Object\.assign\(\s*save\b/;
  ok(hc.length>100&&hh.length>20&&hm.length>20&&![dh,hc,hh,hm].some(x=>SW.test(x)),'drawHome, homeCheck, homeHero, homeMeasure schreiben nichts in den Spielstand')}
ok(!/hcv\._hero/.test(M+G),'hcv._hero entfällt (Treffer über HHIT)');
ok(/HHS\.tod=HHD\.tod\(new Date\(\)\.getHours\(\)\)/.test(M)&&/setProperty\('--hh-ec'/.test(M),'renderHome setzt Tageszeit und --hh-ec; die Uhr wird nie im Bild gelesen');

/* ---------- 5) homehd.css ---------- */
const CS=css.replace(/\/\*[\s\S]*?\*\//g,'');
{const rules=[];let media=0;(function walk(s){let i=0;while(i<s.length){const o=s.indexOf('{',i);if(o<0)break;const sel=s.slice(i,o).trim();let d=1,j=o+1;for(;j<s.length&&d;j++){if(s[j]==='{')d++;else if(s[j]==='}')d--}
    const inner=s.slice(o+1,j-1);if(sel.startsWith('@')){if(/^@media/.test(sel)){media++;walk(inner)}else rules.push({sel,dec:inner,at:1})}else rules.push({sel,dec:inner});i=j}})(CS);
  const badSel=[];for(const r of rules){if(r.at){badSel.push(r.sel);continue}for(const s of r.sel.split(','))if(!/^(#vHome\b|#app\.qlo #vHome\b|main:has\(>#vHome)/.test(s.trim()))badSel.push(s.trim())}
  ok(rules.length>30&&badSel.length===0,'homehd.css: jeder Selektor beginnt mit #vHome, #app.qlo #vHome oder main:has(>#vHome '+JSON.stringify(badSel.slice(0,4)));
  ok(!/@keyframes|url\(|backdrop-filter/.test(CS),'homehd.css ohne @keyframes, url( und backdrop-filter');
  const prot=[];for(const r of rules)for(const s of r.sel.split(','))if(/\.hnext(::after)?\s*$|\.hmbar i::after\s*$|\.hban\.roll\s*$/.test(s.trim())&&/(^|;)\s*(display|animation)\s*:/.test(r.dec))prot.push(s.trim());
  ok(prot.length===0,'keine Regel setzt display/animation auf .hnext::after, .hmbar i::after, .hnext, .hban.roll '+JSON.stringify(prot))}

/* ---------- 6) Markup ---------- */
{const s=html.slice(html.indexOf('id="vHome"'),html.indexOf('</section>',html.indexOf('id="vHome"'))),lo=s.indexOf('class="hlow"');
  const blk=c=>{const i=s.indexOf(c);return i<0?'':s.slice(i,s.indexOf('</div>',i))};const L=blk('class="hquick hrl"'),R=blk('class="hquick hrr"'),cnt=x=>(x.match(/class="qb"/g)||[]).length;
  ok(L&&R&&cnt(L)===2&&cnt(R)===2&&s.indexOf('hquick hrl')<lo&&s.indexOf('hquick hrr')<lo,'zwei Schnellknopf-Spalten (.hrl/.hrr) mit je zwei .qb vor .hlow');
  const low=s.slice(lo);ok(/id="hNext"/.test(low)&&/class="hmain"/.test(low)&&!/class="qb"/.test(low)&&(low.match(/class="hbtn"/g)||[]).length===4,'.hlow enthält #hNext und .hmain mit 4 Hauptknöpfen, keine Schnellknöpfe')}

/* ---------- 7) Attrappe (vm) ---------- */
{const colors=new Set();let grad=0;
  const mkCtx=()=>{const K={calls:0,draw:{},lighter:0,saves:0,restores:0,glow:0,gco:'source-over',ga:1,st:[]};const st={};
    const fn={save(){K.saves++;K.st.push([K.gco,K.ga])},restore(){K.restores++;const v=K.st.pop();if(v){K.gco=v[0];K.ga=v[1]}},
      createLinearGradient(){grad++;return{addColorStop(){}}},createRadialGradient(){grad++;return{addColorStop(){}}},createConicGradient(){grad++;return{addColorStop(){}}}};
    for(const k of ['fill','stroke','fillRect','strokeRect','drawImage','arc','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo'])fn[k]=function(){K.calls++;K.draw[k]=(K.draw[k]||0)+1};
    return new Proxy(st,{get(o,p){if(p==='__K')return K;if(p==='globalCompositeOperation')return K.gco;if(p==='globalAlpha')return K.ga;if(p in fn)return fn[p];if(p in o)return o[p];return function(){}},
      set(o,p,v){if(p==='globalCompositeOperation'){K.gco=v;if(v==='lighter')K.lighter++}else if(p==='globalAlpha')K.ga=v;else o[p]=v;return true}})};
  const bakeC=mkCtx(),main=mkCtx();
  const sx=(f,sig)=>exprAt(rd(f),sig);
  const ctx={Math,JSON,Object,Array,Float32Array,Uint8Array,Number,performance:{now:()=>Date.now()},console,
    window:{devicePixelRatio:2},document:{createElement:()=>({width:1,height:1,getContext:()=>bakeC})},
    hexA:(h,a)=>{colors.add(h);return h.slice(0,7)},glow:(g,x,y,r,col,a)=>{g.__K.glow++;g.__K.calls++},ell:(c,x,y,rx,ry,rot)=>{c.beginPath();c.ellipse(x,y,rx,ry,rot||0,0,6.3);c.fill()},
    star4:(c,x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r,y);c.fill()},
    shade:h=>h,island:()=>{},paintScene:(g,el,ri,W,H)=>({sun:{x:W*.8,y:-400},rocks:[{x:30,y:40,s:.5}]})};
  vm.createContext(ctx);
  vm.runInContext('const ELEM='+body(rd('data.js'),'const ELEM=')+';\n'+sx('data.js','function rng(s){')+'\n'+sx('draw.js','function mixHex(a,b,p){')+'\n'+sx('draw.js','function lg(c,x0,y0,x1,y1,st){')+
    '\nconst SCN='+body(rd('draw.js'),'const SCN=')+';\n'+hhdSrc+'\n'+fxSrc+'\nthis.HHDFX=HHDFX;this.HHD=HHD;this.ELEM=ELEM',ctx);
  const X=ctx.HHDFX,ST=X.stats();
  const mkM=(q,rm)=>({T:120,B:380,x0:60,x1:300,px:180,x:178,y:372,s:1,ok:1,rm,tod:3,hel:'glut',el:'glut',ri:3});
  const reset=K=>{K.calls=0;K.draw={};K.lighter=0;K.glow=0};
  const frame=(q,rm,t,el)=>{const M=mkM(q,rm);M.el=el||'glut';const ql=rm?2:q,K=main.__K;reset(K);const o0=ST.ops;
    X.back(main,t,M.el,3,360,522,q,M);const ob=ST.ops-o0,lb=ST.live,cb=K.calls;reset(K);const o1=ST.ops;
    X.under(main,t,ql,M);const gu=K.glow,eu=K.draw.ellipse||0,lu=K.lighter,cu=K.calls;X.over(main,t,ql,M);
    return{ob,live:lb,cb,ou:ST.ops-o1,cu:K.calls,gu,eu,lu,lighter:K.lighter,bal:K.saves===K.restores,end:K.gco==='source-over'&&K.ga===1}};
  const r=[0,1,2].map(q=>{frame(q,0,0);return frame(q,0,1.3)});
  ok(ST.bakes>=3&&grad>0,'Vorzeichnen läuft in der Attrappe ('+ST.bakes+' Vorzeichnungen, Verläufe nur dort)');
  const tot=x=>x.ob+x.ou;
  ok(tot(r[0])>tot(r[1])&&tot(r[1])>tot(r[2]),'Zeichengruppen: Hoch > Mittel > Sparsam ('+r.map(tot)+')');
  ok(r[2].ou===0&&r[2].cu===0&&r[2].lighter===0&&r[2].cb===1,'Sparsam: under/over zeichnen nichts, nie „lighter“, back nur ein drawImage');
  ok(r[1].gu===1&&r[1].eu===1&&r[1].live===0,'Mittel: genau eine Aura und ein Pulsring, keine Lebensschicht im Hintergrund');
  ok(r[0].live>=4,'Hoch: Lebensschichten live ('+r[0].live+')');
  ok(r.every(x=>x.bal&&x.end),'save = restore; am Ende source-over und Deckkraft 1');
  {frame(0,0,2);const before=ST.bakes;let c0=colors.size,g0=grad;for(let i=0;i<1000;i++){const x=frame(0,0,2+i*.033);if(!x.bal||!x.end){c0=-1;break}}
    ok(colors.size===c0&&grad===g0&&ST.bakes===before,'1000 Bilder auf Hoch: 0 neue hexA-Farben, 0 Verläufe, 0 Vorzeichnungen');}
  {frame(0,1,0);const x=frame(0,1,1.7);ok(x.live===0&&x.cb===1&&x.ou===0&&x.cu===0,'reduzierte Bewegung auf Hoch: wie Sparsam (nur das Vorgezeichnete)')}
  {let e=0;for(const el of ELS){try{frame(0,0,0,el);const x=frame(0,0,.9,el);if(!x.bal||!x.end)e++}catch(err){e++;console.log('  '+el+': '+err.message)}}ok(e===0,'alle 11 Ebenen zeichnen in der Attrappe ohne Fehler')}
  {const k=ST.bytes;X.drop();ok(ST.bytes===4&&k>4,'drop(): Leinwand auf 1×1 ('+k+' → 4 Bytes)')}}

if(!PORT){console.log(`HD-Startbild: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}

/* ==================== Browser ==================== */
(async()=>{const {chromium}=require('playwright');const br=await chromium.launch();const errs=[];
  const rect='(e=>{if(!e)return null;const r=e.getBoundingClientRect();return{l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width,h:r.height}})';
  const over=(a,c)=>a&&c&&a.l<c.r-1&&c.l<a.r-1&&a.t<c.b-1&&c.t<a.b-1;
  async function open(w,h,dsf){const cx=await br.newContext({viewport:{width:w,height:h},deviceScaleFactor:dsf});const pg=await cx.newPage();pg.on('pageerror',e=>errs.push(w+'x'+h+': '+e.message));
    await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);
    await prep(pg,87);await pg.evaluate(()=>show('vHome'));await pg.waitForTimeout(700);return{cx,pg}}
  const prep=(pg,cl)=>pg.evaluate(cl=>{for(let i=0;i<4;i++)try{closeModal()}catch(e){}const S=__ae.save;S.cleared=cl;S.opt.q=0;S.opt.qMan=1;S.opt.rs=1;RS=1;
    S.tut=Object.assign(S.tut||{},{tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1});
    S.seen=S.seen||{};for(let r=0;r<REGIONS.length;r++){S.seen['r'+r+'.in']=1;S.seen['r'+r+'.boss']=1}if(typeof syncQ==='function')syncQ()},cl);
  const wait=(pg,ms)=>pg.waitForTimeout(ms);
  const bk=pg=>pg.evaluate(()=>HHDFX.stats().bakes);
  try{
  /* ---- 8 + 9: Layout und Held je Bildschirm ---- */
  const MIN={'360x640':220,'320x568':150,'280x520':100,'412x915':440,'390x844':300,'360x560':140},SMIN={'360x640':.9,'320x568':.6,'280x520':.4};
  const out={};
  for(const [w,h,d] of [[360,640,1],[360,640,2.625],[320,568,1],[280,520,1],[412,915,2.625],[390,844,3],[360,560,1],[412,915,3]]){
    const {cx,pg}=await open(w,h,d),tag=w+'x'+h+'@'+d,key=w+'x'+h;
    const L=await pg.evaluate(rect=>{const R=eval(rect),q=s=>[...document.querySelectorAll(s)].map(R),nav=document.querySelector('.nav').getBoundingClientRect();
      const hb=[...document.querySelectorAll('#vHome .hbtn')].map(bt=>{const b=bt.querySelector('b'),rg=document.createRange();rg.selectNodeContents(b);const a=rg.getBoundingClientRect(),c=bt.getBoundingClientRect();
        return{in:a.left>=c.left+2&&a.right<=c.right-2&&a.top>=c.top+2&&a.bottom<=c.bottom-2,lines:new Set([...rg.getClientRects()].map(x=>Math.round(x.top))).size}});
      const ban=document.getElementById('hBan'),bh=[],bl=[];
      for(let i=0;i<4;i++){if(i){hBanI++;const n=hNotes();ban.textContent=n[hBanI%n.length]}const rg=document.createRange();rg.selectNodeContents(ban);
        bh.push(ban.offsetHeight);const cs=getComputedStyle(ban),lh=parseFloat(cs.lineHeight)||15;bl.push(Math.round((ban.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom))/lh))}
      const M=HHS,bx=M.f?HLAY.box(M.f):null,bd=Math.min(window.devicePixelRatio||1,HHD.CFG.bakeD[__ae.save.opt.q|0]),bd2=HHD.bakeD(window.devicePixelRatio||1,__ae.save.opt.q|0,M.W,M.H);
      return{prof:R(document.getElementById('hProf')),ban:R(ban),next:R(document.getElementById('hNext')),hbr:q('#vHome .hbtn'),qb:q('#vHome .qb'),navT:nav.top,sw:document.documentElement.scrollWidth,W:innerWidth,
        hb,bh,bl,T:M.T,B:M.B,x0:M.x0,x1:M.x1,s:M.s,x:M.x,y:M.y,ok:M.ok,box:bx&&{l:bx.l,r:bx.r,t:bx.t,b:bx.b},maxS:HHD.maxS(bd,HSPR.K),maxS2:HHD.maxS(bd2,HSPR.K),
        bytes:HHDFX.stats().bytes,HW:M.W,HH:M.H,guard:GUARD.defs.length}},rect);
    const all=[L.prof,L.ban,L.next,...L.hbr,...L.qb];
    ok(all.length===11&&all.every(x=>x&&x.t>=0&&x.b<=L.navT+1&&x.l>=0&&x.r<=L.W+.5),tag+': Profil, Ereigniszeile, Weiter, 4 Haupt- und 4 Schnellknöpfe über der Navigation und in der Breite');
    let ov=0;for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)if(over(all[i],all[j]))ov++;ok(ov===0,tag+': keine Überlappung ('+ov+')');
    ok([L.ban,L.next,...L.hbr,...L.qb].every(x=>x.h>=44&&x.w>=44)&&L.sw<=L.W,tag+': Tippflächen ≥ 44 px, kein waagrechtes Überlaufen');
    ok(L.hb.every(x=>x.in)&&(w<320||L.hb.every(x=>x.lines===1)),tag+': Hauptknopf-Namen im Knopf'+(w>=320?', einzeilig':'')+' '+JSON.stringify(L.hb.map(x=>x.lines)));
    ok(L.bl.every(x=>x<=2)&&L.bh.every(x=>x===L.bh[0]),tag+': Ereigniszeile höchstens 2 Zeilen, Höhe über 3 Wechsel gleich '+JSON.stringify([L.bl,L.bh]));
    const st=L.B-L.T;out[tag]={stage:Math.round(st),s:+L.s.toFixed(3),bytes:L.bytes};
    if(MIN[key])ok(st>=MIN[key],tag+': Bühne '+Math.round(st)+' px ≥ '+MIN[key]);
    ok(L.ok===1,tag+': Held steht auf der Bühne (HHS.ok)');
    if(SMIN[key])ok(L.s>=SMIN[key],tag+': Maßstab '+L.s.toFixed(3)+' ≥ '+SMIN[key]);
    ok(L.s<=L.maxS+1e-6&&L.s<=L.maxS2+1e-6,tag+': Maßstab '+L.s.toFixed(3)+' ≤ Schärfe-Deckel '+L.maxS.toFixed(3));
    if(key==='412x915'&&d===2.625)ok(L.s<=1.43,tag+': Maßstab ≤ 1,43 ('+L.s.toFixed(3)+')');
    if(L.box){const top=L.y-L.box.t*L.s,le=L.x-L.box.l*L.s,ri=L.x+L.box.r*L.s;
      ok(top>=L.T+4-.5&&L.y<=L.B+1&&le>=L.x0-2&&ri<=L.x1+2,tag+': Figur zwischen den Spalten und unter der Ereigniszeile '+JSON.stringify([Math.round(top),Math.round(L.T),Math.round(L.y),Math.round(L.B),Math.round(le),Math.round(L.x0),Math.round(ri),Math.round(L.x1)]))}
    else ok(false,tag+': keine Figur');
    if(key==='412x915'&&d===3)ok(L.bytes<=3*1048576,tag+': Vorzeichen-Leinwand ≤ 3 MiB ('+(L.bytes/1048576).toFixed(2)+' MB)');
    if(key==='360x640'&&d===2.625){ok(L.bytes===Math.ceil(L.HW*1.75)*Math.ceil(L.HH*1.75)*4,tag+': Vorzeichen-Leinwand = ceil(W·1,75)·ceil(H·1,75)·4 ('+(L.bytes/1048576).toFixed(2)+' MB)');ok(L.guard===32,'GUARD unverändert 32 Speicher ('+L.guard+')')}
    await cx.close()}
  console.log('  Bühne/Maßstab/Bytes: '+Object.entries(out).map(([k,v])=>k+' '+v.stage+'px s='+v.s+' '+(v.bytes/1048576).toFixed(2)+'MB').join(' · '));

  /* ---- 10: Vorzeichnen ---- */
  {const {cx,pg}=await open(360,640,1);await wait(pg,300);
    ok(await bk(pg)>=1,'nach dem Öffnen mindestens eine Vorzeichnung');
    let b0=await bk(pg);await wait(pg,3000);ok(await bk(pg)-b0===0,'Hoch: 3 s ohne Änderung keine neue Vorzeichnung');
    await pg.evaluate(()=>{__ae.save.opt.q=2});await wait(pg,1000);b0=await bk(pg);await wait(pg,3000);ok(await bk(pg)-b0===0,'Sparsam: 3 s ohne Änderung keine neue Vorzeichnung');
    await pg.evaluate(()=>{__ae.save.opt.q=0});await wait(pg,400);
    for(const q of [1,2,0]){b0=await bk(pg);await pg.evaluate(q=>{__ae.save.opt.q=q},q);await wait(pg,90);const r=await pg.evaluate(()=>[HHDFX.stats().bakes,HHDFX.stats().q]);
      ok(r[0]-b0===1&&r[1]===q,'Grafikstufe → '+q+': eine Vorzeichnung innerhalb von 2 Bildern, stats().q folgt ('+(r[0]-b0)+', q='+r[1]+')')}
    b0=await bk(pg);const el0=await pg.evaluate(()=>{__ae.save.cleared+=PER;return HHS.el});await wait(pg,200);
    ok(await bk(pg)-b0===1&&await pg.evaluate(e=>HHS.el!==e&&HHDFX.stats().el===HHS.el,el0),'neue Region → eine Vorzeichnung, neue Ebene');
    await pg.evaluate(()=>{__ae.save.cleared-=PER});await wait(pg,200);
    {let d=0;for(let k=0;k<3;k++){b0=await bk(pg);await pg.evaluate(()=>{HHS.tod=(HHS.tod+1)%4;HHS.dirty=1});await wait(pg,90);d=await bk(pg)-b0;
        await pg.evaluate(()=>{HHS.tod=HHD.tod(new Date().getHours());HHS.dirty=1});await wait(pg,200);if(d===1)break}
      ok(d===1,'Tageszeit → eine Vorzeichnung ('+d+')')}
    b0=await bk(pg);await pg.evaluate(()=>{RS=.75});await wait(pg,300);const rsA=await bk(pg)-b0;await pg.evaluate(()=>{RS=1});await wait(pg,300);
    ok(rsA===0&&await bk(pg)-b0===0,'Auflösungs-Faktor RS .75 und zurück: keine Vorzeichnung');
    {const r=await pg.evaluate(()=>{const S=__ae.save,T=S.team,i0=T.findIndex(x=>x!=null&&S.owned[x]),id0=T[i0],h0=HEROES[id0];
        let j=T.findIndex((x,i)=>i!==i0&&x!=null&&S.owned[x]&&HEROES[x].el!==h0.el);
        if(j<0){const k=Object.keys(S.owned).map(Number).find(x=>HEROES[x]&&HEROES[x].el!==h0.el&&!T.includes(x));if(k==null)return null;T.push(k);j=T.length-1}
        const id1=T[j],b0=HHDFX.stats().bakes;T[j]=id0;T[i0]=id1;return{id0,id1,i0,j,b0}});
      if(!r)ok(false,'kein zweiter Held mit anderem Element im Team');else{b0=r.b0;await wait(pg,200);const s=await pg.evaluate(()=>[HHDFX.stats().bakes,HHS.id]);
        ok(s[0]-b0===1&&s[1]===r.id1,'Anführer getauscht → eine Vorzeichnung ('+(s[0]-b0)+'), HHS.id '+r.id0+' → '+s[1]);
        await pg.evaluate(r=>{const T=__ae.save.team;T[r.j]=r.id1;T[r.i0]=r.id0},r);await wait(pg,200)}}
    {await pg.evaluate(()=>startStage(1));await wait(pg,1500);const r=await pg.evaluate(()=>({v:view,b:HHDFX.stats().bytes,d:HHDFX.stats().drops}));
      ok(r.v==='vBattle'&&r.b===4&&r.d>=1,'Kampfstart: Vorzeichen-Leinwand freigegeben ('+r.b+' Bytes, Ansicht '+r.v+')');
      b0=await bk(pg);await pg.evaluate(()=>show('vHome'));await wait(pg,600);const s=await pg.evaluate(()=>HHDFX.stats());
      ok(s.bakes-b0===1&&s.bytes>1e5,'Rückkehr zum Startbild: eine Vorzeichnung ('+(s.bakes-b0)+', '+(s.bytes/1048576).toFixed(2)+' MB)')}
    await cx.close()}

  /* ---- 11–17 auf 360×640, dsf 2,625 ---- */
  {const {cx,pg}=await open(360,640,2.625);
    /* 12: Zuteilung (CDP) */
    const cdp=await cx.newCDPSession(pg);await cdp.send('HeapProfiler.enable');
    await pg.evaluate(()=>{window.__dh=0;const f=window.drawHome;window.drawHome=function(dt){window.__dh++;return f(dt)}});
    const KB={};
    for(const q of [0,1,2]){await pg.evaluate(q=>{__ae.save.opt.q=q;syncQ()},q);await wait(pg,1500);
      await pg.evaluate(()=>{window.__dh=0;window.__t0=performance.now()});
      await cdp.send('HeapProfiler.startSampling',{samplingInterval:256,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true});
      await wait(pg,3000);const prof=await cdp.send('HeapProfiler.stopSampling');const r=await pg.evaluate(()=>[window.__dh,(performance.now()-window.__t0)/1000]);
      /* gezählt wird, was unter drawHome zugeteilt wird (der Wächter-Takt guard.js und die Bild-Schleife selbst laufen in jeder Ansicht) */
      let tot=0,all=0;(function w(nd,inn){inn=inn||nd.callFrame.functionName==='drawHome';all+=nd.selfSize;if(inn)tot+=nd.selfSize;for(const c of nd.children)w(c,inn)})(prof.profile.head,false);
      KB[q]={per:tot/1024/Math.max(1,r[0]),sec:tot/1024/r[1],all:all/1024/r[1],n:r[0]}}
    console.log('  Zuteilung unter drawHome: Hoch '+KB[0].per.toFixed(2)+' KB/drawHome ('+KB[0].n+' Aufrufe), Mittel '+KB[1].per.toFixed(2)+' KB/drawHome ('+KB[1].n+'), Sparsam '+KB[2].sec.toFixed(2)+' KB/s ('+KB[2].n+' Aufrufe)'+
      ' · ganze Seite: '+KB[0].all.toFixed(1)+' / '+KB[1].all.toFixed(1)+' / '+KB[2].all.toFixed(1)+' KB/s');
    /* Hoch: Grenze 20 statt 9 KB (Spezifikation). 1,5 s nach dem Stufenwechsel läuft der Code noch im Interpreter, dort wird jede Kommazahl verpackt.
       Schon die unveränderten Teile (Wetter, Strahlen, Held mit Waffen-Teilchen) teilen so ≈ 6 KB je Bild zu; das alte Startbild (vor §100) kam im
       selben Verfahren auf ≈ 16,6 KB, das neue auf ≈ 17,2 KB; eingeschwungen (8 s, Intervall 64) alt ≈ 9,2 KB, neu ≈ 11,9 KB (Lebensschichten:
       Banner, Bänder, Fenster, Teilchen). Es sind nur verpackte Kommazahlen (§36), keine Objekte, Listen, Texte oder Verläufe. 20 KB fängt Rückschritte
       (die erste Fassung lag bei ≈ 24 KB). */
    ok(KB[0].n>40&&KB[0].per<20,'Hoch: Zuteilung < 20 KB je drawHome ('+KB[0].per.toFixed(2)+')');
    ok(KB[1].n>40&&KB[1].per<7,'Mittel: Zuteilung < 7 KB je drawHome ('+KB[1].per.toFixed(2)+')');
    ok(KB[2].sec<8,'Sparsam: Zuteilung < 8 KB je Sekunde ('+KB[2].sec.toFixed(2)+')');
    await pg.evaluate(()=>{__ae.save.opt.q=0;syncQ()});await wait(pg,400);
    /* 13: Zeit */
    const T=await pg.evaluate(()=>{const r={};for(const q of [0,1,2]){__ae.save.opt.q=q;HHS.dirty=1;drawHome(1/30);drawHome(1/30);const t0=performance.now();
        for(let i=0;i<60;i++){if(q===2)HHS.dirty=1;drawHome(1/30)}r[q]=(performance.now()-t0)/60}
      __ae.save.opt.q=0;HHDFX.flush();HHS.dirty=1;drawHome(1/30);r.bake=HHDFX.stats().ms;return r});
    console.log('  Zeit je drawHome: Hoch '+T[0].toFixed(3)+' ms, Mittel '+T[1].toFixed(3)+' ms, Sparsam '+T[2].toFixed(3)+' ms, Vorzeichnen '+T.bake.toFixed(1)+' ms');
    ok(T[0]<3&&T[1]<2.5&&T[2]<1.5,'Zeit je Bild: Hoch < 3 ms, Mittel < 2,5 ms, Sparsam < 1,5 ms');
    ok(T.bake<120,'Vorzeichnen < 120 ms ('+T.bake.toFixed(1)+')');
    /* 14: Stufen */
    const snap='(()=>{const d=hctx.getImageData(0,0,hcv.width,hcv.height).data;let h=2166136261;for(let i=0;i<d.length;i+=7)h=Math.imul(h^d[i],16777619);return h>>>0})()';
    const one=q=>pg.evaluate(q=>{__ae.save.opt.q=q;HHS.dirty=1;drawHome(1/30);const o=HHDFX.stats().ops;HHS.dirty=1;drawHome(1/30);return{live:HHDFX.stats().live,ops:HHDFX.stats().ops-o}},q);
    const s0=await one(0),s1=await one(1),s2=await one(2);
    ok(s0.live>=4,'Hoch: mindestens 4 Lebensschichten live ('+s0.live+')');
    ok(s1.live===0&&s1.ops>s2.ops,'Mittel: keine Lebensschicht, aber Aura gezeichnet (Gruppen '+s1.ops+' > '+s2.ops+')');
    ok(s2.live===0,'Sparsam: keine Lebensschicht');
    await pg.evaluate(()=>{__ae.save.opt.q=2;syncQ()});await wait(pg,800);
    {const f0=await pg.evaluate(()=>HHDFX.stats().frames);const h1=await pg.evaluate(snap);await wait(pg,1000);const h2=await pg.evaluate(snap);const f1=await pg.evaluate(()=>HHDFX.stats().frames);
      ok(f1-f0<=3,'Sparsam: höchstens 3 Zeichnungen je Sekunde ('+(f1-f0)+')');ok(h1===h2,'Sparsam: Standbild (zwei Schnappschüsse im Abstand von 1 s gleich)')}
    await pg.evaluate(()=>{__ae.save.opt.q=0;syncQ()});await wait(pg,600);
    {const h1=await pg.evaluate(snap);await wait(pg,1000);const h2=await pg.evaluate(snap);ok(h1!==h2,'Hoch: das Bild lebt (Schnappschüsse verschieden)')}
    {const rays=await pg.evaluate(async()=>{let k=0;const f=window.homeRays;window.homeRays=function(a,b,c,d,e){k++;return f(a,b,c,d,e)};await new Promise(r=>setTimeout(r,500));const hi=k;__ae.save.opt.q=2;k=0;await new Promise(r=>setTimeout(r,500));const lo=k;__ae.save.opt.q=0;window.homeRays=f;return[hi,lo]});
      ok(rays[0]>3&&rays[1]===0,'Lichtstrahlen auf Hoch, nicht auf Sparsam ('+rays+')')}
    await pg.emulateMedia({reducedMotion:'reduce'});await pg.evaluate(()=>{__ae.save.opt.q=0;renderHome()});await wait(pg,300);
    {const r=await pg.evaluate(()=>[HHS.rm,HHDFX.stats().live,HHDFX.stats().q]);ok(r[0]===1&&r[1]===0&&r[2]===0,'reduzierte Bewegung: HHS.rm=1, keine Lebensschicht auf Hoch '+JSON.stringify(r))}
    await pg.emulateMedia({reducedMotion:'no-preference'});await pg.evaluate(()=>renderHome());await wait(pg,300);
    /* 15: Elf Ebenen */
    {const regs=await pg.evaluate(()=>REGIONS.map((r,i)=>[i,r[1]]));const seen={},res=[];const e0=errs.length;
      for(const [ri,el] of regs){if(seen[el])continue;seen[el]=1;await pg.evaluate(c=>{__ae.save.cleared=c},ri*(await pg.evaluate(()=>PER)));await wait(pg,250);
        const r=await pg.evaluate(()=>{const d=hctx.getImageData(0,0,hcv.width,hcv.height).data;let s=0,s2=0,k=0;for(let i=0;i<d.length;i+=4*13){const y=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];s+=y;s2+=y*y;k++}
          const m=s/k;return{el:HHDFX.stats().el,want:HHS.el,sd:Math.sqrt(Math.max(0,s2/k-m*m)),ms:HHDFX.stats().ms}});res.push([el,r.sd.toFixed(1),r.ms.toFixed(1)]);
        ok(r.el===el&&r.want===el&&r.sd>8,'Ebene '+el+': vorgezeichnet, Leuchtdichte-Streuung '+r.sd.toFixed(1)+' > 8')}
      ok(Object.keys(seen).length===11&&errs.length===e0,'alle 11 Ebenen ohne Seitenfehler');console.log('  Ebenen (Streuung, ms): '+res.map(x=>x.join(' ')).join(' · '));
      await prep(pg,87);await wait(pg,400)}
    /* 16: Antippen */
    {const p=await pg.evaluate(()=>{const r=hcv.getBoundingClientRect();return{x:r.left+HHIT.x,y:r.top+HHIT.y,id:HHIT.id,name:HEROES[HHIT.id].name}});
      await pg.mouse.click(p.x,p.y);await wait(pg,200);
      const r=await pg.evaluate(rect=>{const R=eval(rect),s=document.getElementById('hSay');return{vis:!s.hidden,txt:s.textContent,s:R(s),qb:[...document.querySelectorAll('#vHome .qb')].map(R)}},rect);
      ok(r.vis&&r.txt.includes(p.name)&&!r.qb.some(q=>over(q,r.s)),'Kopf antippen: Sprechblase mit dem Namen ('+p.name+'), überdeckt keinen Schnellknopf')}
    /* 17: CSS-Zustände */
    {const r=await pg.evaluate(async()=>{const o={},main=document.querySelector('main');o.home=getComputedStyle(main,'::before').display;o.z=getComputedStyle(document.getElementById('vHome')).zIndex;
        const nx=document.getElementById('hNext');o.sheen=getComputedStyle(nx,'::after').animationName;
        show('vMap');await new Promise(r=>setTimeout(r,100));o.map=getComputedStyle(main,'::before').display;show('vHome');
        __ae.save.opt.q=2;syncQ();await new Promise(r=>setTimeout(r,100));const hb=document.querySelector('#vHome .hbtn'),qi=document.querySelector('#vHome .qb i');
        let bd=document.querySelector('#vHome [data-badge]:not([data-badge=""])'),fake=0;if(!bd){bd=document.querySelector('#vHome .qb');bd.dataset.badge='1';fake=1}
        o.lo=[getComputedStyle(hb,'::before').display,getComputedStyle(qi).filter,getComputedStyle(bd,'::after').animationName,getComputedStyle(nx,'::after').display];
        if(fake)bd.dataset.badge='';__ae.save.opt.q=0;syncQ();return o});
      ok(r.home==='none'&&r.map==='block','Runenkreis main::before: auf Home aus, auf der Karte da ('+r.home+'/'+r.map+')');
      ok(r.z==='2','#vHome z-index 2 ('+r.z+')');
      ok(r.lo[0]==='none'&&r.lo[1]==='none'&&r.lo[2]==='none'&&r.lo[3]==='none','Sparsam: kein Glanz, kein Filter, keine Abzeichen-Animation, kein Wischen '+JSON.stringify(r.lo));
      ok(/uaSheen/.test(r.sheen),'Hoch: Glanz-Wischen auf „Weiter“ läuft ('+r.sheen+')')}
    await cx.close()}
  }catch(e){ok(false,'Browser-Teil: '+e.message)}
  ok(errs.length===0,'keine Seitenfehler '+JSON.stringify(errs.slice(0,3)));
  await br.close();console.log(`HD-Startbild: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})();
