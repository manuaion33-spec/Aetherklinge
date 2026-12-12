/* Tests für die Platzierung großer Helden (layout.js): reine Rechnung, Speichergrenze, Ersatzmaß, Änderungs-Zahl.
   Aufruf: node tests/layout.js <www-Ordner>   – braucht keinen Browser. */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www');
const ctx={console,Math};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(dir,'layout.js'),'utf8')+'\nthis.__L=HLAY;',ctx,{filename:'layout.js'});
const L=ctx.__L;
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const seeded=seed=>{let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}};
const R=seeded(7),rnd=(a,b)=>a+(b-a)*R();
const randBox=()=>{const t=rnd(60,230),b=rnd(10,40);return{l:rnd(30,130),r:rnd(30,130),t,b,ct:Math.min(t,rnd(80,200)),cb:rnd(10,b)}};
const EPS=1e-6;

/* 1) fit: Figur liegt vollständig in der Fläche, mittig, unten verankert */
for(let i=0;i<500;i++){
  const b=randBox(),x0=rnd(0,100),y0=rnd(0,200),x1=x0+rnd(120,420),y1=y0+rnd(150,600),o={};
  const out=L.fit({},b,x0,y0,x1,y1);
  ok(out.s>0&&isFinite(out.s)&&isFinite(out.x)&&isFinite(out.y),'fit liefert endliche Werte '+i);
  const left=out.x-b.l*out.s,right=out.x+b.r*out.s,top=out.y-b.t*out.s,bot=out.y+b.b*out.s;
  ok(left>=x0-EPS&&right<=x1+EPS,'fit: links/rechts innerhalb '+i);
  ok(top>=y0-EPS&&bot<=y1+EPS,'fit: oben/unten innerhalb '+i);
  ok(Math.abs((left+right)/2-(x0+x1)/2)<1e-6,'fit: mittig '+i);
  /* größtmöglich: entweder Breite oder Höhe voll ausgenutzt (abzüglich Sicherheitsrand) */
  const mx=(x1-x0)*L.CFG.pad,my=(y1-y0)*L.CFG.pad;
  const fullW=Math.abs((right-left)-(x1-x0-2*mx))<1e-6,fullH=Math.abs((bot-top)-(y1-y0-2*my))<1e-6;
  ok(fullW||fullH,'fit: nutzt die Fläche aus '+i);
  ok(Math.abs(bot-(y1-my))<1e-6,'fit: unten verankert '+i);
}
/* Bezugsfigur begrenzt den Maßstab, ohne ihn zu vergrößern */
{const b={l:40,r:40,t:80,b:20},ref={l:50,r:50,t:107,b:25};
 const a=L.fit({},b,0,0,400,600),c=L.fit({},b,0,0,400,600,{ref});
 ok(c.s<=a.s+EPS,'ref vergrößert nie');
 const big={l:120,r:120,t:200,b:30},d=L.fit({},big,0,0,400,600,{ref}),e=L.fit({},big,0,0,400,600);
 ok(Math.abs(d.s-e.s)<EPS,'große Figur: ref ändert nichts (Fläche begrenzt)');
 const f=L.fit({},b,0,0,2000,3000,{ref}),g=L.fit({},ref,0,0,2000,3000,{ref});
 ok(f.s>=g.s-EPS,'kleine Figur wird nicht kleiner als die Bezugsfigur');
 const h=L.fit({},b,0,0,400,600,{maxS:1.25});ok(h.s<=1.25+EPS,'maxS begrenzt');
}
/* va: oben statt unten */
{const b={l:50,r:50,t:100,b:20},up=L.fit({},b,0,0,400,800,{va:0,maxS:1});
 ok(Math.abs((up.y-b.t*up.s)-800*L.CFG.pad)<1e-6,'va=0: oben bündig am Sicherheitsrand ('+(up.y-b.t*up.s).toFixed(1)+')')}
/* bs: Bodensiegel darf anteilig abgeschnitten werden, nie mehr als vorgesehen */
{const b={l:50,r:50,t:100,b:30},a=L.fit({},b,0,0,400,300,{bs:1}),c=L.fit({},b,0,0,400,300,{bs:.3});
 ok(c.s>=a.s-EPS,'bs<1 ergibt nicht kleineren Maßstab');
 ok(c.y+b.b*.3*c.s<=300-300*L.CFG.pad+EPS,'bs: Anteil innerhalb der Fläche')}
/* Fläche kleiner als jede Figur: keine NaN, kein Absturz */
{const o=L.fit({},{l:100,r:100,t:200,b:20},0,0,0,0);ok(isFinite(o.s)&&isFinite(o.x)&&isFinite(o.y),'leere Fläche bleibt endlich');
 const p=L.fit({},{l:0,r:0,t:0,b:0},0,0,100,100);ok(isFinite(p.s)&&p.s>0,'leere Figur bleibt endlich')}
/* fit schreibt nur in out (keine neue Zuteilung) */
{const out={s:0,x:0,y:0};const r=L.fit(out,{l:50,r:50,t:100,b:20},0,0,300,500);ok(r===out,'fit gibt das übergebene Objekt zurück')}

/* 2) maxScale */
for(let i=0;i<500;i++){
  const b=randBox(),x0=rnd(0,50),y0=rnd(0,50),x1=x0+rnd(150,400),y1=y0+rnd(200,700),ax=rnd(x0+20,x1-20),ay=rnd(y0+60,y1-10),bs=R()<.5?1:.3;
  const s=L.maxScale(b,ax,ay,x0,y0,x1,y1,bs);
  ok(s>=0&&isFinite(s),'maxScale endlich '+i);
  if(s>0&&isFinite(s)){
    ok(ax-b.l*s>=x0-1e-6&&ax+b.r*s<=x1+1e-6&&ay-b.t*s>=y0-1e-6&&ay+b.b*bs*s<=y1+1e-6,'maxScale: Figur innerhalb '+i);
    const s2=s*1.001;
    ok(ax-b.l*s2<x0||ax+b.r*s2>x1||ay-b.t*s2<y0||ay+b.b*bs*s2>y1,'maxScale: größtmöglich '+i)}
}
ok(L.maxScale({l:0,r:0,t:0,b:0},5,5,0,0,10,10)===Infinity,'leere Figur: unbegrenzt');
ok(L.maxScale({l:50,r:50,t:100,b:20},0,50,0,0,300,300)===0,'Fußpunkt am Rand: 0');

/* 3) coreScale: Kopf und Rumpf bleiben unter der Oberkante */
for(let i=0;i<200;i++){
  const b=randBox(),ay=rnd(300,700),yTop=rnd(50,250),s=L.coreScale(b,ay,yTop);
  ok(s>=0&&isFinite(s),'coreScale endlich '+i);
  ok(ay-b.ct*s>=yTop-1e-6,'coreScale: Kern unter der Oberkante '+i);
}
ok(L.coreScale({l:1,r:1,t:100,b:1,ct:0},300,100)===2,'coreScale: ohne Kern gilt die ganze Höhe');
ok(L.coreScale({l:1,r:1,t:100,b:1,ct:80},50,100)===0,'coreScale: Oberkante unter dem Fußpunkt ergibt 0');

/* 4) sig: gleiche Eingabe = gleiche Zahl, jede Änderung = andere Zahl, keine Zuteilung der Argumente */
{const a=[1,5,3,412,839,60,100,170,0,1,1,0];
 const base=L.sig(...a);ok(L.sig(...a)===base,'sig stabil');
 let diff=0;for(let k=0;k<a.length;k++){const c=a.slice();c[k]+=1;if(L.sig(...c)!==base)diff++}
 ok(diff===a.length,'sig reagiert auf jeden der 12 Werte ('+diff+'/12)');
 ok(L.sig(...a)===L.sig(...a.map(v=>v+.001)),'sig ignoriert Rauschen unter 1/16 Pixel');
 ok(typeof base==='number'&&base>=0&&base<4294967296,'sig ist eine 32-Bit-Zahl');
 ok(L.sig.length===12,'sig nimmt 12 feste Parameter (keine Restparameter)');
 ok(!/\.\.\./.test(L.sig.toString()),'sig ohne Restparameter im Quelltext');
}

/* 5) Speicher: ohne Zeichner gilt das großzügige Ersatzmaß, der Speicher bleibt begrenzt */
{L.clear();let all=true;
 for(let i=0;i<500;i++){const b=L.box({id:i,r:1+i%14,path:'a'});
   if(!(b.l>=L.FALL[0].l&&b.t>=L.FALL[0].t))all=false}
 ok(all,'Ersatzmaß ist mindestens so groß wie gemessene Figuren (Modus 0)');
 const st=L.stats();
 ok(st.n<=L.CFG.lru,'Speicher ≤ lru ('+st.n+' ≤ '+L.CFG.lru+')');
 ok(st.miss===500&&st.fail===500,'jede neue Figur zählt als Fehlgriff/Ersatz ('+st.miss+'/'+st.fail+')');
 L.box({id:499,r:1+499%14,path:'a'});ok(L.stats().hit===1,'zuletzt benutzte Figur wird gefunden');
 L.box({id:0,r:1,path:'a'});ok(L.stats().miss===501,'älteste Figur wurde verdrängt');
 /* LRU: oft benutzte bleibt */
 L.clear();const hot={id:9999,r:5,path:''};
 for(let i=0;i<300;i++){L.box({id:i,r:1,path:''});if(i%10===0)L.box(hot)}
 const m0=L.stats().miss;L.box(hot);ok(L.stats().miss===m0,'oft benutzte Figur bleibt im Speicher');
 ok(L.stats().n<=L.CFG.lru,'Speicher bleibt begrenzt');
 L.clear();ok(L.stats().n===0,'clear leert');
 const f0=L.FALL[0],f1=L.FALL[1];
 ok(f1.l>=f0.l&&f1.t>=f0.t,'Ersatzmaß Illustration ≥ gezeichnet');
}

/* 6) Konfiguration: benannte Konstanten, plausible Werte */
{const C=L.CFG;ok(C.lru>=24&&C.lru<=256,'lru plausibel');ok(C.thr>0&&C.thr<255,'Alpha-Schwelle plausibel');
 ok(C.pad>=0&&C.pad<.2,'Sicherheitsrand plausibel');ok(C.k>0&&C.k<=1,'Messmaßstab plausibel');
 ok(C.ax<C.cw&&C.ay<C.ch,'Fußpunkt liegt in der Probefläche');ok(C.times.length>=2,'mehrere Messzeitpunkte');
 for(const m of[0,1]){const r=L.REF[m];ok(r.l>0&&r.r>0&&r.t>0&&r.b>0,'REF Modus '+m)}}

console.log(`${n} Prüfungen, ${bad} Fehler`);process.exit(bad?1:0);
