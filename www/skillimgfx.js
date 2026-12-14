/* Skill-Effektbilder zeichnen (ab Patch 4.1, Issue #24). Siehe CLAUDE.md §42.
   Nur Anzeige: Welches Bild, steht in skillimg.js (SKIM); Lage im Atlas in skillimgs.js (SKI).
   Feste Plätze (Typed Arrays, einmal angelegt), ein Atlas-Bild, kein neues Bild und kein neues Objekt im Bild. Fehlt der Atlas, wird nichts gezeichnet
   (die bestehenden Effekte laufen allein weiter). */
const SKIF=(()=>{
  const C=SKIM.CFG,N=C.pool,NI=SKIM.LIST.length;
  const A=new Float32Array(N*9);   /* je Platz: 0 t, 1 d, 2 x0, 3 y0, 4 x1, 5 y1, 6 Größe, 7 Winkel, 8 Deckkraft */
  const ID=new Int16Array(N),ON=new Uint8Array(N);
  const SX=new Float32Array(NI*4),KD=new Uint8Array(NI),BL=new Uint8Array(NI);   /* Atlas-Ausschnitt, Art, Blend je Bild */
  for(let i=0;i<NI;i++){const n=SKIM.LIST[i],r=SKI.it[n];SX[i*4]=r[0];SX[i*4+1]=r[1];SX[i*4+2]=r[2];SX[i*4+3]=r[3];KD[i]=SKIM.KIND[SKIM.IMG[n].k];BL[i]=SKIM.IMG[n].b==='add'?1:0}
  let img=null,fail=false,live=0;
  function load(){if(img||fail||typeof Image==='undefined')return;img=new Image();img.onerror=()=>{fail=true;img=null};img.src=SKI.f}
  const ready=()=>!!img&&img.complete&&img.naturalWidth>0;
  /* Platz belegen; ohne freien Platz wird das Bild ausgelassen (nie ein neues Objekt) */
  function spawn(i,x0,y0,x1,y1,size,ang,delay,d){
    for(let s=0;s<N;s++){if(ON[s])continue;const o=s*9;ON[s]=1;ID[s]=i;A[o]=-delay;A[o+1]=d;A[o+2]=x0;A[o+3]=y0;A[o+4]=x1;A[o+5]=y1;A[o+6]=size;A[o+7]=ang;A[o+8]=C.alpha;live++;return true}
    return false}
  /* ---- BILD-SCHLEIFE: keine neuen Objekte, keine Pfeilfunktionen, kein push/map/filter/slice ---- */
  function draw(c,dt){
    if(!live)return;const rd=ready();
    for(let s=0;s<N;s++){
      if(!ON[s])continue;const o=s*9;A[o]+=dt;
      if(A[o]>=A[o+1]){ON[s]=0;live--;continue}
      if(A[o]<0||!rd)continue;
      const i=ID[s],t=A[o],d=A[o+1],k=t/d,kd=KD[i],sw=SX[i*4+2],sh=SX[i*4+3],q=A[o+6]/(sw>sh?sw:sh);
      let x=A[o+4],y=A[o+5],sc=1,al=A[o+8]*(k>.6?(1-k)/.4:1),rot=0,fl=1;
      if(kd===0){const p=t/C.pop;sc=p>=1?1+.06*k:p*(2-p)*1.1}
      else if(kd===1){const p=t/(C.pop*.7);sc=p>=1?1:p*(2-p)}
      else{const p=t/C.fly;if(p<1){const e=p*p;x=A[o+2]+(A[o+4]-A[o+2])*e;y=A[o+3]+(A[o+5]-A[o+3])*e;al=A[o+8]*(p<.2?p/.2:1)}else sc=1+.25*(t-C.fly)/(d-C.fly);
        if(kd===2)fl=-1;else rot=A[o+7]}
      const w=sw*q*sc,h=sh*q*sc;
      c.save();c.globalAlpha=al;c.globalCompositeOperation=BL[i]?'lighter':'source-over';c.translate(x,y);if(rot)c.rotate(rot);if(fl<0)c.scale(-1,1);
      if(kd===1)c.drawImage(img,SX[i*4],SX[i*4+1],sw,sh,-w/2,-h,w,h);else c.drawImage(img,SX[i*4],SX[i*4+1],sw,sh,-w/2,-h/2,w,h);
      c.restore()}}
  /* ---- ENDE BILD-SCHLEIFE ---- */
  function reset(){for(let s=0;s<N;s++)ON[s]=0;live=0}
  /* Fähigkeit ausgelöst (einmal je Fähigkeit, nicht im Bild): Bild wählen und an den Zielen starten. Liest nur Kampfdaten, ändert keine. */
  function cast(h,kind,T){
    if(typeof GQ!=='undefined'&&GQ>=2)return;
    const nm=SKIM.pick(h,kind);if(!nm||fail)return;load();
    const i=SKIM.IDX[nm],tier=SKIM.tierOf(kind),m=(typeof GQ!=='undefined'&&GQ===1?C.mid:1);
    let n=0;const all=tier===2||!T||T.dead?alive(foes):null;
    const cnt=all?Math.min(all.length,C.maxT):1;
    for(let j=0;j<cnt;j++){const f=all?all[j]:T,p=foePos(f),hq=heroPos(h),sz=C.size[tier]*m*p.s,
        ty=p.y-(f.r||34)*.5*p.s,kd=KD[i],gy=kd===1?p.y:ty;
      let x0=hq.x+20*hq.s,y0=hq.y-40*hq.s,ang=0;
      if(kd===2){x0=p.x-150*p.s;y0=ty-190*p.s}
      else if(kd===3)ang=Math.atan2(ty-y0,p.x-x0);
      if(spawn(i,x0,y0,p.x,gy,sz,ang,C.delay+j*C.stagger,C.life[tier]))n++}
    return n}
  return Object.freeze({draw,reset,cast,spawn,ready,load,get live(){return live},N})
})();
