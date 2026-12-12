/* Sprite-Bosse zeichnen (Patch 0.14). Nur Darstellung: liest f.sbA/f.sbT (Animation und Startzeit, optische Zähler,
   gesetzt von sbossTurn), f.flash, f.rage und f.alpha. Verändert keinen Spielzustand.
   Bilder werden erst bei Bedarf geladen (warm), liegen im begrenzten Speicher IMG (guard.js). Bild-Schleife ohne neue Objekte. */
const SBR=(()=>{
  const IMG=new Map(),LOADING=new Map(),FAILED=new Set();
  const Q=[0,0,0,0];const st={draws:0,fallback:0,loads:0};
  const has=t=>SBOSS.has(t);
  function img(t){const im=IMG.get(t);if(im)return im;if(LOADING.has(t)||FAILED.has(t)||!has(t))return null;const x=new Image();LOADING.set(t,x);
    x.onload=()=>{LOADING.delete(t);IMG.set(t,x);st.loads++};x.onerror=()=>{LOADING.delete(t);FAILED.add(t)};x.src=SBOSS.DEF[t].spr.src;return null}
  const warm=t=>{img(t)},ready=t=>IMG.has(t);
  /* Ersatz, solange das Bild lädt: gezeichneter Gegner des verwandten Typs (Stellvertreter einmal je Gegner) */
  function fallback(f){if(!f.__fb||f.__fb.__of!==f)f.__fb=Object.create(f,{type:{value:SBOSS.DEF[f.type].fb},__of:{value:f}});st.fallback++;return f.__fb}
  /* Welche Animation gerade läuft und seit wann; einmalige Animationen gehen danach in die Ruhe über */
  let A='idle',AT=0;
  function pick(f,t){const a=f.sbA||'idle',dt=t-(f.sbT||0);if(a!=='idle'&&dt>=0&&dt<SBOSS.dur(f.type,a)){A=a;AT=dt}else{A='idle';AT=t}}
  function draw(c,f,x,y,s,t){const d=SBOSS.DEF[f.type];if(!d)return false;const im=img(f.type);if(!im)return false;st.draws++;
    const sp=d.spr,pr=d.proc,k=sp.h/sp.fh;pick(f,t);
    const isProc=!sp.anim[A],fr=isProc?0:SBOSS.frame(f.type,A,AT);SBOSS.src(f.type,isProc?'idle':A,fr,Q);
    /* prozedurale Bewegung: Atmen, Schweben, Vorstoß (Richtung Helden = nach links) */
    let dx=0,dy=0,sx=1,sy=1,rot=0,wu=0;const p=isProc?Math.min(1,AT/SBOSS.dur(f.type,A)):0;
    if(pr){if(pr.breath)sy=1+pr.breath*Math.sin(t*pr.breathHz*6.283);if(pr.bob)dy=-pr.bob*(.5+.5*Math.sin(t*pr.bobHz*6.283));
      if(pr.sq){const q=pr.sq*Math.sin(t*pr.sqHz*6.283);sx=1+q;sy*=1-q}                                   /* Schleim: Wabern */
      if(A==='lunge'&&pr.lunge){const e=Math.sin(Math.PI*Math.min(1,p*1.25));dx=-pr.lunge*e;rot=-pr.tilt*e}
      else if(isProc&&A==='windup'){wu=Math.sin(Math.PI*.5*Math.min(1,p*1.6));dx=pr.lunge*.2*wu;rot=pr.tilt*.8*wu;sy*=1-.08*wu;sx*=1+.05*wu}   /* Ausholen: zurücklehnen, ducken */
      else if(isProc&&A==='move'){const e=Math.sin(Math.PI*p);rot=-pr.tilt*.5*e;dy-=4*Math.abs(Math.sin(p*9.42))}                              /* Anlauf: vorbeugen, federn */
      else if(isProc&&A==='jump'){const e=Math.sin(Math.PI*p);sy*=1+.12*e;sx*=1-.08*e}                                                          /* Sprung: strecken */
      if(pr.kb&&f.flash>0)dx+=pr.kb*Math.min(1,f.flash*4)}                                                                                       /* Rückstoß bei Treffer */
    const al=f.alpha==null?1:f.alpha;c.save();c.globalAlpha=al;c.translate(x,y);c.scale(s,s);
    /* Schatten am Boden (wird bei Schweben kleiner) */
    const hv=sp.hover||0,sh=1-Math.min(.45,(hv-dy)/90);c.fillStyle='#0008';ell(c,dx,2,sp.h*.26*sh,sp.h*.05*sh);
    if(f.named&&al>.5&&typeof drawAura==='function')drawAura(c,f.el,t,1.5);
    if(f.rage){c.globalAlpha=al*(.25+.15*Math.sin(t*6));c.fillStyle=ELEM[f.el]?ELEM[f.el].c:'#ff4a4a';ell(c,dx,-sp.h*.42-hv,sp.h*.36,sp.h*.46);c.globalAlpha=al}
    /* Ausholen: Elementring zieht sich zusammen, 8 Strahlen laufen zur Körpermitte (Signal vor Spezialzügen) */
    if(wu>0){const cy=-sp.h*.45-hv+dy,R0=sp.h*(.66-.36*p);c.strokeStyle=ELEM[f.el]?ELEM[f.el].c:'#fff';c.globalAlpha=al*(.3+.55*p);c.lineWidth=3;
      c.beginPath();c.arc(dx,cy,R0,0,6.283);c.stroke();c.lineWidth=2;
      for(let i=0;i<8;i++){const a=i*.785+t*2.2,r0=R0*1.3,r1=R0*(1.3-.55*p);c.beginPath();c.moveTo(dx+Math.cos(a)*r0,cy+Math.sin(a)*r0);c.lineTo(dx+Math.cos(a)*r1,cy+Math.sin(a)*r1);c.stroke()}
      c.globalAlpha=al}
    c.translate(dx,-hv+dy);if(rot)c.rotate(rot);c.scale(sp.face?-sx:sx,sy);
    const sm=c.imageSmoothingEnabled;c.imageSmoothingEnabled=false;
    c.drawImage(im,Q[0],Q[1],Q[2],Q[3],-sp.ax*k,-sp.ay*k,sp.fw*k,sp.fh*k);c.imageSmoothingEnabled=sm;
    /* Klingen-Glanz beim Vorstoß (Rotmantel): drei helle Striche entlang der Schwertlinie */
    if(A==='lunge'&&pr&&pr.glint&&p>.2&&p<.85){c.globalCompositeOperation='lighter';c.strokeStyle='#ffe8c0';c.lineCap='round';
      for(let i=0;i<3;i++){c.globalAlpha=al*(.55-.15*i)*(1-Math.abs(p-.5)*1.6);c.lineWidth=3-i*.8;c.beginPath();c.moveTo(40*k+i*6,-112*k+i*4);c.lineTo(132*k+i*10,-150*k+i*6);c.stroke()}
      c.globalCompositeOperation='source-over'}
    /* Ausholen: Figur lädt sich hell auf */
    if(wu>0){c.globalAlpha=.35*wu*p*al;c.globalCompositeOperation='lighter';c.drawImage(im,Q[0],Q[1],Q[2],Q[3],-sp.ax*k,-sp.ay*k,sp.fw*k,sp.fh*k);c.globalCompositeOperation='source-over';c.globalAlpha=al}
    /* Treffer-Aufblitzen */
    if(f.flash>0){c.globalAlpha=Math.min(.5,f.flash*3)*al;c.globalCompositeOperation='lighter';c.drawImage(im,Q[0],Q[1],Q[2],Q[3],-sp.ax*k,-sp.ay*k,sp.fw*k,sp.fh*k);c.globalCompositeOperation='source-over'}
    c.restore();return true}
  /* Kopfhöhe für Anzeigen (Absicht, HP-Leiste) in Gegner-Einheiten */
  const top=t=>{const d=SBOSS.DEF[t];return d?d.spr.h*.9+(d.spr.hover||0):0};
  return{IMG,has,warm,ready,draw,fallback,top,stats:()=>({...st,imgs:IMG.size,loading:LOADING.size,failed:FAILED.size})}})();
