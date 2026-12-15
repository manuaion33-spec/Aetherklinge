/* Tests für die Kampf-Choreografie (animfx.js, ab Patch 0.28): Animationszustände, Fuß-Pivot, Hit-Stop je Stufe,
   Partikel-Pool und Zeitleiste. Rein Anzeige. Siehe CLAUDE.md §31.
   Aufruf: node tests/anim.js <www> [Port]   (ohne Port: Quelltext und reine Logik; mit Port: im echten Kampf) */
const fs=require('fs'),path=require('path'),vm=require('vm');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const A=rd('animfx.js'),G=rd('game.js'),S=rd('skillfx.js'),T=rd('atkfx.js'),I=rd('index.html');
const strip=t=>t.replace(/\/\*[^]*?\*\//g,'');
const fn=(name)=>{const i=A.indexOf('function '+name);if(i<0)return'';let d=0,j=A.indexOf('{',i);const k0=j;for(;j<A.length;j++){if(A[j]==='{')d++;else if(A[j]==='}'){d--;if(!d)break}}return A.slice(k0,j+1)};

/* ---- 1. Quelltext ---- */
ok(I.indexOf('animfx.js')>-1&&I.indexOf('animfx.js')<I.indexOf('atkfx.js')&&I.indexOf('animfx.js')<I.indexOf('game.js'),'animfx.js lädt vor atkfx.js und game.js');
ok(/const CFG=F\(\{/.test(A)&&/const F=Object\.freeze/.test(A),'alle Zahlen stehen in der eingefrorenen Konfiguration CFG');
ok(!/Math\.random/.test(strip(A)),'animfx.js verwendet kein Math.random (feste Zahlenfolge)');
ok(!/document|window|getContext/.test(strip(A)),'animfx.js enthält keinen DOM-Code');
ok(/new Float32Array\(N\)/.test(A)&&/new Uint8Array\(N\)/.test(A),'Partikel liegen in festen Puffern');
for(const f of['pose','apply','frame','step','emit']){const b=fn(f);ok(b.length>40,f+' vorhanden');ok(!/new Array|\.map\(|\.filter\(|\.slice\(|\{\.\.\.|\[\.\.\./.test(b),f+': keine neuen Listen im Bildlauf')}
ok(/ANIM\.start\(h,1\);h\.lean=-\.12/.test(G)&&/ANIM\.start\(h,1\);h\.lean=-\.2/.test(G)&&/ANIM\.start\(h,rg\?3:2\)/.test(G),'Standardangriff: Ausholen, dann Angriff oder Zauber');
ok(/ANIM\.start\(h,1\);await doCut\(h,false,ms\)/.test(G)&&/ANIM\.start\(h,3\);h\.jz=/.test(G)&&/ANIM\.start\(h,1\);await doCut\(h,true\);ANIM\.start\(h,3\)/.test(G),'Kunst, Meisterkunst und Ultra: Ausholen, dann Zauber');
ok(/h\.hp-=r\.d;ANIM\.start\(h,4\)/.test(G),'Treffer auf Helden löst Rückstoß aus');
ok(/ANIM\.step\(h,bdt\)/.test(G)&&/ANIM\.frame\(c,bdt\)/.test(G),'Zustände und Pool laufen in Kampfzeit (stehen bei Hit-Stop still)');
ok(/ANIM\.apply\(c,h,time,p\.s(,dq)?\)/.test(G)&&/ANIM\.flt\(h\)/.test(G),'Heldenfigur nutzt Pose und Treffer-Blinken');
ok(/ANIM\.hit\(SKX\.kind\(\),r\.crit\)/.test(G)&&/ANIM\.shake\(SKX\.kind\(\),r\.crit\)/.test(G)&&/ANIM\.spark\(now-lastHit\)/.test(G),'Hit-Stop, Wackeln und Gleichklang-Fenster aus animfx.js');
ok(/ANIM\.foeFlash\(SKX\.kind\(\),r\.crit\)/.test(G)&&/ANIM\.kick\(SKX\.kind\(\),r\.crit\)/.test(G),'Gegner: Blinken und Rückstoß je Stufe aus animfx.js');
ok(/ANIM\.cam\('sig'\)/.test(G)&&/ANIM\.cam\('ms'\)/.test(G)&&/ANIM\.cam\('ult'\)/.test(G)&&/ANIM\.cam\('art'\)/.test(G),'Kamera-Zoom je Stufe aus animfx.js');
ok(!/camPunch\(fc\.x,fc\.y-40\*fc\.s,1\.1[258]/.test(G),'keine festen Zoom-Zahlen mehr für Kunst/Meister/Ultra/Signatur');
ok(/ANIM\.clear\(\)/.test(G),'Pool wird bei Kampfbeginn geleert');
ok(/ANIM\.begin\(\)/.test(S)&&/ANIM\.later\(BR\.t0\+i\*BR\.gap,'bolt'/.test(S)&&/ANIM\.later\(MR\.t0\+i\*MR\.gap\+MR\.fall,'meteor'/.test(S)&&/ANIM\.later\(C\.t0\+i\*C\.gap\+C\.fly,'dark'/.test(T)&&/ANIM\.power\(S&&S\.kind\)/.test(S),'Blitzruf, Meteorruf und Dunkelexplosion planen ihre Einschläge in Spielzeit');

/* ---- 2. reine Logik (ohne Browser) ---- */
const ctx={GQ:0,console};vm.createContext(ctx);vm.runInContext(A+';this.ANIM=ANIM',ctx);const N=ctx.ANIM,C=N.CFG,S0=N.S;
const mk=()=>({i:0});
{const u=mk();ok(N.state(u)===0,'neue Einheit steht im Ruhezustand');
 N.start(u,S0.windup);for(let i=0;i<60;i++)N.step(u,.016);ok(N.state(u)===S0.windup,'Ausholen hält, bis der Angriff beginnt');
 for(let i=0;i<100;i++)N.step(u,.016);ok(N.state(u)===0,'Ausholen löst sich nach der Sicherheitszeit von selbst');
 for(const s of[S0.attack,S0.cast,S0.recoil]){N.start(u,s);for(let i=0;i<40;i++)N.step(u,.016);ok(N.state(u)===0,'Zustand '+s+' endet nach seiner Dauer')}
 N.start(u,S0.recoil);ok(N.pose(u,1).f>.99,'Rückstoß startet das Treffer-Blinken');N.step(u,C.flash.d+.01);ok(N.flash(u)===0&&N.flt(u)===null,'Treffer-Blinken endet nach '+C.flash.d+' s');
 N.start(u,S0.recoil);ok(typeof N.flt(u)==='string','Blinken nutzt vorbereitete Filter (kein Neubau)')}
{let finite=true,feet=true,pos=true;for(const s of[0,1,2,3,4])for(let k=0;k<=30;k++){const u=mk();N.start(u,s);for(let i=0;i<k;i++)N.step(u,.01);const P=N.pose(u,k*.05);
   if(![P.x,P.y,P.sx,P.sy,P.r,P.f].every(Number.isFinite))finite=false;if(P.sx<=0||P.sy<=0)pos=false;if(s!==S0.cast&&P.y!==0)feet=false}
 ok(finite,'Pose liefert immer endliche Werte');ok(pos,'Skalierung bleibt positiv');ok(feet,'Fuß-Pivot: außer beim Zauber-Sprung bleibt die Höhe 0 (Verformung um die Füße)')}
{const u=mk();N.start(u,S0.cast);for(let i=0;i<9;i++)N.step(u,.01);ok(N.pose(u,0).y<0,'Zauber hebt den Helden an (Höhe nach oben)');
 const a=mk(),b=mk();N.start(b,S0.windup);for(let i=0;i<30;i++)N.step(b,.01);ok(N.pose(b,0).x<N.pose(a,0).x,'Ausholen zieht den Helden zurück');
 const d=mk();N.start(d,S0.attack);for(let i=0;i<8;i++)N.step(d,.01);ok(N.pose(d,0).x>N.pose(a,0).x,'Angriff schiebt den Helden nach vorn');
 const r=mk();N.start(r,S0.recoil);N.step(r,.03);ok(N.pose(r,0).x<N.pose(a,0).x,'Rückstoß schiebt den Helden nach hinten')}
/* Hit-Stop: Kunst < Meister < Ultra, Budget je Fähigkeit */
{const h=(k,c)=>{N.begin();return N.hit(k,c)};
 ok(h('art')<h('ms')&&h('ms')<h('ult'),'Hit-Stop steigt mit der Stufe (Kunst < Meister < Ultra): '+[h('art'),h('ms'),h('ult')].join(' < '));
 ok(h('sig')>h('art')&&h('leg')>h('ms'),'Signatur über Kunst, Legendär über Meister');
 ok(h(null,false)===C.hs.hit&&h(null,true)===C.hs.crit,'normaler Treffer: kurzer Stopp, kritischer Treffer: längerer Stopp');
 for(const k of['art','sig','ms','leg','ult']){N.begin();let sum=0;for(let i=0;i<40;i++)sum+=N.hit(k,false);ok(sum<=C.hsBudget[k]+1e-9,k+': Summe der Stopps liegt im Budget ('+sum.toFixed(3)+' ≤ '+C.hsBudget[k]+')')}
 ok(Object.values(C.hs).every(v=>v<=C.hsMax),'kein einzelner Stopp über dem Höchstwert');
 N.begin();const x1=N.hit('ult',false);for(let i=0;i<10;i++)N.hit('ult',false);N.begin();ok(N.hit('ult',false)===x1,'begin() setzt das Budget zurück')}
{const up=(T)=>['art','sig','ms','leg','ult'].every((k,i,a)=>i===0||T[k]>T[a[i-1]]);
 ok(up(C.shake)&&up(C.kick)&&up(C.foeFlash)&&up(C.power),'Wackeln, Rückstoß, Blinken und Einschlag-Größe steigen mit der Stufe');
 ok(C.shake.crit>C.shake.hit&&C.kick.crit>C.kick.hit&&C.foeFlash.crit>C.foeFlash.hit,'Kritisch wirkt stärker als ein normaler Treffer');
 ok(N.shake('ult',false)===C.shake.ult&&N.shake(null,true)===C.shake.crit&&N.shake(null,false)===0&&N.kick('ms',false)===C.kick.ms,'Nachschlagen: Stufe, Kritisch, normaler Treffer');
 ok(C.cam.art[0]<C.cam.ms[0]&&C.cam.ms[0]<C.cam.ult[0]&&N.cam('unbekannt')===C.cam.art,'Kamera-Zoom: Kunst < Meister < Ultra, unbekannte Stufe = Kunst');
 ok(N.power('ult')>N.power('ms')&&N.power(null)===1&&N.power('heal')===1,'Einschlag-Größe: Ultra > Meister, sonst 1')}
ok(!N.spark(10)&&N.spark(100)&&N.spark(379)&&!N.spark(400),'Gleichklang-Fenster: 20 bis 380 ms');
/* Partikel-Pool und Zeitleiste */
const cv=()=>{const calls=[],stk=[];return new Proxy({calls,globalAlpha:1,globalCompositeOperation:'source-over'},{get:(t,k)=>{if(k==='save')return()=>{stk.push([t.globalAlpha,t.globalCompositeOperation])};if(k==='restore')return()=>{const v=stk.pop();if(v){t.globalAlpha=v[0];t.globalCompositeOperation=v[1]}};return k in t?t[k]:(...a)=>{t.calls.push(k)}},set:(t,k,v)=>{t[k]=v;return true}})};
{N.reset();const c=cv();ctx.GQ=0;const orig=Math.random;let used=0;Math.random=()=>{used++;return .5};
 for(let i=0;i<30;i++)N.impact('meteor',100,100,120,1);const st=N.stats();ok(st.live<=st.n,'Pool überschreitet seine Größe nie ('+st.live+' ≤ '+st.n+')');
 N.frame(c,.05);ok(used===0,'Zeichnen und Schritt rufen kein Math.random auf');Math.random=orig;
 for(let i=0;i<40;i++)N.frame(c,.05);ok(N.stats().live===0,'alle Partikel enden von selbst');
 N.reset();let acc=0;for(let i=0;i<40;i++)if(N.later(.1,'bolt',1,1,1,1))acc++;ok(acc===N.stats().laterMax&&N.stats().later===acc,'Zeitleiste ist begrenzt ('+acc+')');
 N.frame(c,.2);ok(N.stats().later===0&&N.stats().live>0,'Zeitleiste löst die Einschläge aus');
 N.reset();N.later(.1,'dark',1,1,1,1);N.frame(c,0);ok(N.stats().later===1,'bei Hit-Stop (Zeit 0) verschiebt sich nichts');
 N.reset();ctx.GQ=0;N.impact('meteor',1,1,1,1);const base=N.stats().live;N.reset();N.impact('meteor',1,1,1,1,C.power.ult);ok(N.stats().live>base,'stärkere Fähigkeit erzeugt mehr Partikel ('+base+' < '+N.stats().live+')');N.reset();N.impact('meteor',1,1,1,1);const hi=N.stats().live;N.reset();ctx.GQ=2;N.impact('meteor',1,1,1,1);const lo=N.stats().live;ok(lo<hi,'Sparsame Stufe erzeugt weniger Partikel ('+lo+' < '+hi+')');ctx.GQ=0;
 const run=()=>{N.reset();const c=cv();for(let k=0;k<3;k++)N.impact('bolt',50+k,60,80,1);for(let i=0;i<8;i++)N.frame(c,.03);return c.calls.join().length+':'+N.stats().live};ok(run()===run(),'gleicher Ablauf gibt gleiche Zeichenfolge (deterministisch)');
 N.reset();const c2=cv();N.impact('dark',10,10,20,1);N.frame(c2,.05);ok(c2.globalAlpha===1&&c2.globalCompositeOperation==='source-over','Zeichenzustand bleibt sauber')}

/* ---- 3. im echten Kampf ---- */
if(PORT){(async()=>{
  const {chromium,devices}=require('playwright');const b=await chromium.launch(),pg=await(await b.newContext({...devices['Pixel 7']})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
  await pg.clock.install();await pg.goto('http://localhost:'+PORT+'/index.html');await pg.clock.runFor(1200);await pg.evaluate(()=>localStorage.clear());await pg.reload();await pg.clock.runFor(1500);
  await pg.evaluate(()=>{const S=__ae.save;S.owned[0]={lv:60,xp:0,aw:0,at:1,ev:5,kl:3,eq:[]};S.team=[0,1,2,3,5,6];S.cleared=60;S.tut={map:1,tap:1,art:1,target:1,auto:1,summon:1,team:1,adv:1,vil:1,detail:1,intent:1};S.seen=S.seen||{};S.seen.intro=1});
  await pg.reload();await pg.clock.runFor(1500);await pg.evaluate(()=>{try{endStory()}catch(e){}try{closeModal()}catch(e){}__ae.startStage(30)});await pg.clock.runFor(2500);
  const r=await pg.evaluate(()=>{const o={},h0=__ae.heroes[0],f=foes.find(x=>!x.dead);ANIM.reset();
    const hs=(kind)=>{let m=9;for(let i=0;i<14;i++){f.hp=f.mhp=1e12;f.dead=false;hitstop=0;SKX.begin(Object.assign({},h0),kind,'x');hitFoe(h0,f,1,{nost:1});if(hitstop<m)m=hitstop;SKX.end();SKX.reset()}return m};
    o.art=hs('art');o.ms=hs('ms');o.ult=hs('ult');o.basic=(()=>{let m=9;for(let i=0;i<14;i++){f.hp=f.mhp=1e12;hitstop=0;hitFoe(h0,f,1,{nost:1});if(hitstop<m)m=hitstop}return m})();
    const sk=(id,w,el)=>{ANIM.reset();const h=Object.assign({},h0,{w,el,id,art:{t:'aoe',p:1}});SKX.begin(h,'ult','x');SKX.main(h,null);const l=ANIM.stats().later;SKX.end();SKX.reset();return l};
    const al=foes.filter(x=>!x.dead).length;o.al=al;o.bolt=sk(4,h0.w,h0.el);o.meteor=sk(13,'stab','glut');o.dark=sk(15,'stab','schatten');
    {const t=(kd)=>{f.hp=f.mhp=1e12;f.dead=false;shake=0;SKX.begin(Object.assign({},h0),kd,'x');hitFoe(h0,f,1,{nost:1});const o2={sk:shake,ff:f.flash,kx:Math.abs(f.kx||0)};SKX.end();SKX.reset();return o2};o.tArt=t('art');o.tUlt=t('ult')}
    ANIM.reset();const fo=foes.find(x=>!x.dead);o.recoil=0;o.flash=false;for(let i=0;i<40&&!o.flash;i++){h0.an=null;h0.hp=h0.mhp;h0.dead=false;const rr=strike(fo,h0,1);dmgHero(h0,rr,fo);if(h0.an&&h0.an.s===4){o.recoil=4;o.flash=ANIM.flash(h0)>0}}
    ANIM.reset();ANIM.start(h0,1);o.wait=h0.an.s;return o});
  ok(r.art>0&&r.art<r.ms&&r.ms<r.ult,'im Kampf: Hit-Stop Kunst < Meister < Ultra ('+[r.art,r.ms,r.ult].map(x=>x.toFixed(3)).join(' < ')+')');
  ok(Math.abs(r.basic-0.035)<1e-6,'im Kampf: normaler Treffer hält kurz an ('+r.basic+')');
  ok(r.tUlt.sk>=13&&r.tArt.sk>=5&&r.tUlt.sk>r.tArt.sk,'im Kampf: Wackeln wächst mit der Stufe ('+r.tArt.sk+' < '+r.tUlt.sk+')');
  ok(r.tUlt.ff>=.24-1e-6&&r.tArt.ff>=.15-1e-6&&r.tUlt.ff>r.tArt.ff,'im Kampf: Gegner blinkt bei Ultra länger ('+r.tArt.ff.toFixed(2)+' < '+r.tUlt.ff.toFixed(2)+')');
  ok(r.tUlt.kx>r.tArt.kx,'im Kampf: Gegner wird bei Ultra weiter zurückgestoßen ('+r.tArt.kx.toFixed(1)+' < '+r.tUlt.kx.toFixed(1)+')');
  ok(r.bolt>0&&r.bolt<=6&&r.meteor>0&&r.meteor<=6&&r.dark>0&&r.dark<=6,'Blitzruf, Meteorruf, Dunkelexplosion planen Einschläge je Ziel (gesamt '+[r.bolt,r.meteor,r.dark]+', Gegner '+r.al+')');
  ok(r.recoil===4,'Treffer auf Helden löst Rückstoß aus');ok(r.flash===true,'Treffer auf Helden löst Blinken aus');ok(r.wait===1,'Ausholen setzt den Zustand');
  /* Einschläge laufen ab und enden */
  await pg.evaluate(()=>{ANIM.reset();const fo=foes.filter(x=>!x.dead);for(const k of['bolt','meteor','dark'])for(const f of fo.slice(0,6)){const p=foePos(f);ANIM.later(.05,k,p.x,p.y-20,p.y,p.s)}});
  await pg.clock.runFor(400);const mid=await pg.evaluate(()=>ANIM.stats());ok(mid.live>0&&mid.later===0,'Einschläge erscheinen in Spielzeit ('+mid.live+' Partikel)');
  await pg.clock.runFor(4000);const end=await pg.evaluate(()=>ANIM.stats());ok(end.live===0,'alle Einschlag-Partikel enden von selbst');ok(end.peak<=end.n,'Pool-Spitze bleibt im Limit ('+end.peak+' ≤ '+end.n+')');
  for(const q of[0,1,2]){await pg.evaluate(q=>{save.opt.q=q;GQ=q;ANIM.reset();for(const f of foes.filter(x=>!x.dead).slice(0,6)){const p=foePos(f);ANIM.impact('meteor',p.x,p.y-20,p.y,p.s)}},q);await pg.clock.runFor(1500)}
  const st=await pg.evaluate(()=>({gc:ctx.globalCompositeOperation,ga:ctx.globalAlpha,d:CD}));ok(st.gc==='source-over'&&st.ga===1&&st.d===0,'Zeichenzustand nach allen Grafikstufen sauber');
  ok(errs.length===0,'keine Seitenfehler '+errs.slice(0,2).join(' | '));
  await b.close();console.log(bad?`\n${bad} von ${n} Prüfungen FEHLGESCHLAGEN`:`Alle ${n} Choreografie-Tests bestanden (mit Browser)`);process.exit(bad?1:0)})()}
else{console.log(bad?`\n${bad} von ${n} Prüfungen FEHLGESCHLAGEN`:`Alle ${n} Choreografie-Tests bestanden (ohne Browser)`);process.exit(bad?1:0)}
