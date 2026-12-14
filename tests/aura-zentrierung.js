/* Aura und Boden-Siegel auf der Heldenseite sitzen auf der Figurenmitte (CLAUDE.md §51), nicht am Fußpunkt.
   Aufruf: node tests/aura-zentrierung.js <www> [Port]   (ohne Port: nur Quelltext und reine Rechnung; mit Port zusätzlich im echten Spiel, braucht Playwright). */
const fs=require('fs'),path=require('path'),vm=require('vm');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const src=f=>fs.readFileSync(path.join(W,f),'utf8');
const lay=src('layout.js'),game=src('game.js'),draw=src('draw.js');

/* ── reine Rechnung (ohne Browser): gx/gy begrenzt, vorzeichenrichtig, ohne Zeichnen ── */
const ctx={window:{},console};vm.createContext(ctx);vm.runInContext(lay+';this.HLAY=HLAY',ctx);const L=ctx.HLAY;
ok(typeof L.gx==='function'&&typeof L.gy==='function','HLAY.gx und HLAY.gy vorhanden');
ok(L.gx({l:54,r:72})===9,'gx: Schild links, Schwert rechts → +9 (Mitte der Breite)');
ok(L.gx({l:68,r:56})===-6,'gx: breiter links → negativ');
ok(L.gx({l:50,r:50})===0,'gx: symmetrisch → 0');
ok(L.gx({l:10,r:200})===L.CFG.gxMax&&L.gx({l:200,r:10})===-L.CFG.gxMax,'gx begrenzt auf ±gxMax ('+L.CFG.gxMax+')');
ok(L.gy({ct:100,t:130},50)===0,'gy: Kernhöhe 100 → Mitte 50 → Versatz 0');
ok(L.gy({ct:124,t:130},50)===10&&L.gy({ct:60,t:60},50)===-10,'gy begrenzt auf ±gyMax ('+L.CFG.gyMax+')');
ok(L.gy({ct:0,t:96},50)===-2,'gy: ohne Kernstreifen gilt die Gesamthöhe');
ok(!/document|getContext|drawImage|new Array|\.map\(/.test(lay.slice(lay.indexOf('const gx='),lay.indexOf('const gx=')+400)),'gx/gy rechnen nur (kein Zeichnen, keine Speicherzuteilung)');

/* ── Quelltext: Versatz kommt aus detLay (nur bei Layout-Änderung), nicht pro Bild gemessen ── */
ok(/DLAY\.gx=HLAY\.gx\(b\);DLAY\.gy=HLAY\.gy\(b,/.test(game),'detLay setzt gx/gy nur beim Layout');
ok(/const DLAY=\{[^}]*gx:0,gy:0\}/.test(game),'DLAY hat gx/gy von Anfang an (keine Form-Änderung im Bild)');
const dd=game.slice(game.indexOf('function drawDetail'),game.indexOf('function drawDetail')+6000);
ok(/gx=LY\.gx\*s,gy=LY\.gy\*s/.test(dd),'drawDetail rechnet den Versatz aus dem Layout (keine Messung)');
ok(/AURFX\.under\(c,fh,x\+gx,y-gy,s,/.test(dd),'Entwicklungs-Aura auf der Figurenmitte');
ok(/ASCFX\.under\(c,DASC,x\+gx,y,s,/.test(dd),'Aufstiegs-Siegel waagrecht auf der Figurenmitte');
ok(/drawHero\(c,\{\.\.\.fh,i:0,gx:LY\.gx\},x,y,s,time\)/.test(dd),'drawHero bekommt gx für das Prestige-Siegel');
ok(!/HLAY\.box\(/.test(dd),'drawDetail ruft HLAY.box nicht im Bild auf');
ok(/if\(PR\)\{if\(h\.gx\)\{c\.translate\(h\.gx,0\);TFX\.under\(c,h,t\);c\.translate\(-h\.gx,0\)\}else TFX\.under\(c,h,t\)\}/.test(draw),'drawHero verschiebt nur die Hintergrund-Schicht (TFX.under), Flügel und Aufbau bleiben am Körper');
ok(/bs:cln\?1:\.3/.test(game),'Saubere Ansicht lässt das Boden-Siegel ganz im Bild');
ok(!/gx/.test(game.slice(game.indexOf('function heroPos'),game.indexOf('function heroPos')+400)),'Kampf-Platzierung unverändert');

if(!PORT){console.log(n+' Prüfungen, '+bad+' Fehler (ohne Browser)');process.exit(bad?1:0)}

/* ── im echten Spiel: Seitenmitte, Begrenzung, Zeichnung der Siegel-Mitte ── */
const {chromium,devices}=require('playwright');
(async()=>{
const b=await chromium.launch(),pg=await(await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1})).newPage();
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(900);
await pg.evaluate(()=>{try{endStory()}catch(e){}});await pg.waitForTimeout(1900);await pg.evaluate(()=>{try{closeModal()}catch(e){}});
const out=[];
for(const [id,ev] of [[0,4],[0,9],[0,13],[31,9],[31,13],[5,13],[12,13],[18,13]]){
  await pg.evaluate(([id,ev])=>{const h=HEROES[id];if(!save.owned[id])gainHero(h,0);save.owned[id].ev=ev;openDetail(h)},[id,ev]);
  await pg.waitForTimeout(1100);try{await pg.getByText('Verstanden').click({timeout:600})}catch(e){}
  await pg.evaluate(()=>{try{setClean(true)}catch(e){}});await pg.waitForTimeout(800);
  out.push(await pg.evaluate(([id,ev])=>{const h=HEROES[id],fh=formOf(h,ev),bx=HLAY.box(fh),Wd=dcv.clientWidth;
    /* Mitte der Seiten: Fußpunkt + gx·s muss die Mitte der Fläche sein (fit zentriert die gemessene Breite) */
    const mid=DLAY.x+DLAY.gx*DLAY.s;
    /* Siegel-Mitte: Prestige-Siegel (ab 12) auf einer sauberen Fläche zeichnen, Schwerpunkt der Pixel nahe der Fußlinie */
    const cv=document.createElement('canvas');cv.width=500;cv.height=300;const c=cv.getContext('2d',{willReadFrequently:true});
    drawHero(c,{...fh,i:0,gx:DLAY.gx},250,200,1,1.2);const d=c.getImageData(0,0,500,300).data;let a=500,z=-1;
    for(let y=196;y<216;y++)for(let x=0;x<500;x++)if(d[(y*500+x)*4+3]>40){if(x<a)a=x;if(x>z)z=x}
    return{n:h.name,id,ev,r:h.r,Wd,mid:+mid.toFixed(1),s:DLAY.s,gx:DLAY.gx,gy:DLAY.gy,box:[bx.l,bx.r],seal:z<0?null:[a-250,z-250],clipped:DLAY.x-bx.l*DLAY.s<-.5||DLAY.x+bx.r*DLAY.s>Wd+.5}},[id,ev]));
  await pg.evaluate(()=>{$('dBack').click()});await pg.waitForTimeout(200)}
for(const r of out){const t=r.n+' ev'+r.ev;
  const rest=Math.max(0,Math.abs((r.box[1]-r.box[0])/2)-12)*r.s;   /* Begrenzung auf ±12 lässt bei sehr einseitigen Figuren einen Rest */
  ok(Math.abs(r.mid-r.Wd/2)<=1.5+rest,t+': Figurenmitte liegt in der Seitenmitte ('+r.mid+' / '+r.Wd/2+', Rest '+rest.toFixed(1)+')');
  ok(Math.abs(r.gx)<=12&&Math.abs(r.gy)<=10,t+': Versatz begrenzt (gx '+r.gx+', gy '+r.gy+')');
  ok(!r.clipped,t+': Figur bleibt vollständig im Bild');
  if(r.seal&&r.ev>=13)ok(Math.abs((r.seal[0]+r.seal[1])/2-r.gx)<=6,t+': Prestige-Siegel mittig auf der Figurenmitte (Siegel '+r.seal+', gx '+r.gx+')')}
const isg=out.find(r=>r.id===0&&r.ev===13),vir=out.find(r=>r.id===31&&r.ev===13);
ok(isg&&isg.gx>=6,'Isgrim (Schild und Schwert): deutlich nach rechts versetzt, gx '+(isg&&isg.gx));
ok(vir&&Math.abs(vir.gx)<=3,'Vireth (schmal): kaum Versatz, gx '+(vir&&vir.gx));
ok(errs.length===0,'keine Seitenfehler '+errs.join('|').slice(0,80));
await b.close();
console.log(n+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0)})();
