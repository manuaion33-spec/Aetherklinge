/* Prüft die Platzierung großer Helden in den echten Ansichten (layout.js): nichts abgeschnitten, nichts über Schildern, nichts pro Bild neu gerechnet.
   Aufruf: node tests/layout-ansichten.js [Server-URL]   (Standard http://localhost:8765/index.html, Server muss das www-Verzeichnis ausliefern).
   Vorgehen: Die Ansicht liefert Maßstab und Fußpunkt (detLay, formLay, homeLay, altarLay, Porträt). Dieselbe Figur wird auf eine saubere Fläche gleicher Größe
   gezeichnet (zu anderen Zeitpunkten als beim Messen) und die wirklich gemalten Pixel mit der freien Fläche verglichen. Braucht Playwright (Chromium). */
const {chromium,devices}=require('playwright');
const URL=process.argv[2]||'http://localhost:8765/index.html';
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
(async()=>{
const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const pg=await ctx.newPage();
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto(URL);await pg.waitForTimeout(2500);
for(const mode of[0,1]){
 const R=await pg.evaluate(async mode=>{
  const S=__ae.save,H=__ae.HEROES,out={mode,fails:[],n:0,miss0:0,miss1:0,t:0,cache:0,lru:HLAY.CFG.lru,calls:0,usec:0};
  S.opt.hg=mode;PCACHE.clear();HVAR.clear();HLAY.clear();
  if(mode===1){loadArt();for(let k=0;k<80&&!artOn();k++)await new Promise(r=>setTimeout(r,100))}
  if(!document.getElementById('story').hidden)endStory();closeModal();
  S.login={day:1,last:today()};S.seen.intro=1;S.tut={map:1,tap:1,art:1,target:1,auto:1,summon:1,team:1,adv:1,vil:1,detail:1,intent:1,guard:1,master:1,sup:1};
  const TH=64,TOL=4,TIMES=[.9,2.2,3.1];
  /* gemalte Ausdehnung auf sauberer Fläche (W×H), Kernstreifen (±30·s) liefert die Oberkante von Kopf und Rumpf */
  function paint(h,x,y,s,W,Hh){const cv=document.createElement('canvas');cv.width=Math.ceil(W);cv.height=Math.ceil(Hh);const c=cv.getContext('2d',{willReadFrequently:true});
   const w=cv.width;let x0=1e9,x1=-1,y0=1e9,y1=-1,cy0=1e9;const c0=x-30*s,c1=x+30*s;
   for(const tt of TIMES){c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);c.save();drawHero(c,{...h,i:0},x,y,s,tt);c.restore();   // jeder Zeitpunkt einzeln, wie im echten Bild
    const d=c.getImageData(0,0,cv.width,cv.height).data;
    for(let yy=0;yy<cv.height;yy++){const r=yy*w*4+3;for(let xx=0;xx<w;xx++)if(d[r+xx*4]>TH){if(xx<x0)x0=xx;if(xx>x1)x1=xx;if(yy<y0)y0=yy;if(yy>y1)y1=yy;if(xx>=c0&&xx<=c1&&yy<cy0)cy0=yy}}}
   return{x0,x1,y0,y1,cy0}}
  const fail=(v,h,why)=>{if(out.fails.length<12)out.fails.push(v+' '+h.name+' (r'+h.r+' '+h.w+') '+why)};
  /* Prüfmenge: alle Waffen × Stufen 1..14 (nach Entwicklung), Standard und Sonder */
  const ws=[...new Set(H.map(h=>h.w))],set=[];
  for(const w of ws)for(const [rmin,ev] of[[1,0],[3,0],[5,3],[5,6],[5,9],[5,12]]){const h=H.find(q=>q.w===w&&q.r>=rmin&&!q.cat)||H.find(q=>q.w===w);if(h)set.push(formOf(h,ev))}
  for(const h of H.filter(q=>q.rst))for(const ev of[0,4,8,13])set.push(formOf(h,ev));   /* ab 0.22: jeder der 24 Roster-Helden (Sprites) auf 1/5/9/14 */
  const sondern=H.filter(h=>h.cat==='sonder'),sset=[];
  for(const k of(typeof SND!=='undefined'?SND.ARCHK:[])){const h=sondern.find(q=>q.arch===k&&q.r>=4);if(h)sset.push(formOf(h,3))}
  const all=set.concat(sset);out.n=all.length;
  /* 1) Heldenseite: freie Fläche zwischen Kopfleiste/Werten und Reitern (normal und Klarsicht) */
  const W=412,HH=839,bh=186;detTop=183;
  for(const cln of[false,true]){for(const f of all){const L=detLay(f,W,HH,bh,cln),b=HLAY.box(f),top=cln?60:Math.max(detTop,170)+8,bot=HH-bh-2;
    const p=paint(f,L.x,L.y,L.s,W,HH);
    if(p.x0<-TOL||p.x1>W+TOL)fail('Heldenseite'+(cln?'(klar)':''),f,'seitlich: '+Math.round(p.x0)+'…'+Math.round(p.x1));
    if(p.y0<top-TOL)fail('Heldenseite'+(cln?'(klar)':''),f,'oben: '+Math.round(p.y0)+' < '+Math.round(top));
    if(p.y1>bot+.7*b.b*L.s+TOL)fail('Heldenseite'+(cln?'(klar)':''),f,'unten: '+Math.round(p.y1)+' > '+Math.round(bot))}}
  /* 2) Startbild: Fußpunkt am Boden, Figur unter der Titelleiste */
  {const top=170,by=480;for(const f of all){const L=homeLay(f,W,top,by),p=paint(f,L.x,L.y,L.s,W,HH);
    if(p.x0<-TOL||p.x1>W+TOL)fail('Start',f,'seitlich '+Math.round(p.x0)+'…'+Math.round(p.x1));
    if(p.y0<top+8-TOL)fail('Start',f,'oben '+Math.round(p.y0)+' < '+(top+8))}}
  /* 3) Portal-Altar: drei Figuren, Mitte groß, Seiten kleiner */
  {const AW=378,AH=330,pos=[{x:.5,y:.93,s:1},{x:.22,y:.88,s:.72},{x:.78,y:.88,s:.72}];
   for(let i=0;i+2<all.length;i+=3){const order=[all[i],all[i+1],all[i+2]],L=altarLay(AW,AH,order,pos);
    for(let k=0;k<3;k++){const f=order[k],p=pos[k],b=HLAY.box(f),pp=paint(f,AW*p.x,AH*p.y,L.s*p.s,AW,AH);
     if(pp.x0<-TOL||pp.x1>AW+TOL)fail('Altar',f,'seitlich '+Math.round(pp.x0)+'…'+Math.round(pp.x1));
     if(pp.y0<44-TOL)fail('Altar',f,'oben '+Math.round(pp.y0)+' < 44');
     if(pp.y1>AH+TOL+.7*b.b*L.s*p.s)fail('Altar',f,'unten '+Math.round(pp.y1)+' > '+AH)}}}
  /* 4) Große Porträts (Entwicklung, Fusion, Enthüllung): ganze Figur im Quadrat */
  {const SZ=440;for(const f of all){PCACHE.clear();portraitURL(f,true);const p=paint(f,PLO.x,PLO.y,PLO.s,SZ,SZ),b=HLAY.box(f);
    if(p.x0<-TOL||p.x1>SZ+TOL)fail('Porträt',f,'seitlich '+Math.round(p.x0)+'…'+Math.round(p.x1));
    if(p.y0<-TOL)fail('Porträt',f,'oben '+Math.round(p.y0));
    if(p.y1>SZ+TOL+.15*b.b*PLO.s)fail('Porträt',f,'unten '+Math.round(p.y1))}}
  /* 5) Aufstellung: fünf Helden, Plätze 2 und 3 unter dem Schild */
  {const pick=['schild','axt','bogen','stab','buch'].map(w=>H.find(q=>q.w===w&&q.r>=5&&!q.cat)||H.find(q=>q.w===w)).filter(Boolean);
   for(const ev of[0,9,12]){S.owned={};pick.forEach((h,k)=>S.owned[h.id]={lv:30,xp:0,aw:0,at:k,ev,kl:1,eq:[]});S.team=pick.map(h=>h.id);S.cleared=60;show('vTeam');
    await new Promise(r=>setTimeout(r,300));
    const FW=Math.round(fcv.getBoundingClientRect().width),FH=Math.round(fcv.getBoundingClientRect().height),Ly=formLay(FW,FH),cr=fcv.getBoundingClientRect(),pads=document.getElementById('fplates').children;
    for(let i=0;i<5;i++){const f=Ly.f[i];if(!f)continue;const x=Ly.x[i],y=FPOS[i][1]*FH,sc=Ly.sc[i],p=paint(f,x,y,sc,FW,FH),b=HLAY.box(f);
     const nm='Aufstellung ev'+ev+' Platz'+(i+1);
     if(p.x0<-TOL||p.x1>FW+TOL)fail(nm,f,'seitlich '+Math.round(p.x0)+'…'+Math.round(p.x1)+' von '+FW);
     if(p.y0<-TOL)fail(nm,f,'oben '+Math.round(p.y0));
     if(p.y1>FH+TOL+.6*b.b*sc)fail(nm,f,'unten '+Math.round(p.y1)+' > '+FH);
     if((i===1||i===2)&&pads[i]){const r=pads[i].getBoundingClientRect(),pb=r.bottom-cr.top;if(p.cy0<pb-TOL)fail(nm,f,'Kopf unter Schild: '+Math.round(p.cy0)+' < '+Math.round(pb))}}}}
  out.miss0=HLAY.stats().miss;
  /* 6) Keine Neuberechnung pro Bild: gleiche Eingabe tausendmal, weder neue Messung noch neue Werte */
  {const f=all[3];detLay(f,W,HH,bh,false);homeLay(f,W,170,480);const b0=HLAY.stats().miss;const s0=DLAY.s,x0=DLAY.x,y0=DLAY.y,g0=DLAY.sig;
   const t0=performance.now();for(let i=0;i<5000;i++){detLay(f,W,HH,bh,false);homeLay(f,W,170,480)}out.usec=(performance.now()-t0)*1000/5000;
   out.same=DLAY.s===s0&&DLAY.x===x0&&DLAY.y===y0&&DLAY.sig===g0;out.miss1=HLAY.stats().miss-b0}
  out.cache=HLAY.stats().n;out.stats=HLAY.stats();
  return out},mode);
 const nm=mode?'Illustration':'Klassisch';
 ok(R.n>=50,nm+': Prüfmenge groß genug ('+R.n+' Figuren)');
 for(const f of R.fails)ok(false,nm+': '+f);
 ok(R.fails.length===0,nm+': keine Figur ragt aus ihrer freien Fläche ('+R.fails.length+' Verstöße)');
 ok(R.same===true,nm+': 5000 gleiche Aufrufe ändern Maßstab/Ort nicht');
 ok(R.miss1===0,nm+': keine neue Messung bei gleicher Eingabe ('+R.miss1+')');
 ok(R.usec<5,nm+': gleiche Eingabe kostet unter 5 µs ('+R.usec.toFixed(2)+' µs)');
 ok(R.cache<=R.lru,nm+': Figurenspeicher ≤ '+R.lru+' ('+R.cache+')');
 ok(R.stats.fail===0,nm+': Messung nie auf Ersatzmaß zurückgefallen ('+R.stats.fail+')');
}
ok(errs.length===0,'keine Seitenfehler '+errs.slice(0,2).join(' | '));
console.log(`${n} Prüfungen, ${bad} Fehler`);await b.close();process.exit(bad?1:0)})();
