/* Sonder-Monster im Endlosen Turm: Zeichnen und Anzeige (Patch 4.33, CLAUDE.md §84)
   Regeln stehen in tso.js (TSO). Hier nur: Schimmer und Symbol über dem Kopf (prozedural, keine Bilder, www/img unberührt),
   die Buff-Leiste im Kampf (#tsoHud) und die Buff-Zeilen im Turm. Im Bildtakt läuft nur mark(): Pfade und der vorhandene Glow-Cache,
   keine Objekte, Listen oder Funktionen. Die Anzeige wird einmal pro Sekunde aufgefrischt (Zeitgeber, nicht im Bildtakt). */
const TSOFX=(()=>{
  const CFG=Object.freeze({
    tick:1000,       /* ms: Auffrischen der Anzeige */
    up:2.35,         /* Symbol so viele Gegner-Radien über dem Fuß (wie die Absichts-Anzeige) */
    pulse:1800       /* ms: „+10:00“ leuchtet so lange */
  });
  const TAU=Math.PI*2;
  /* ---- Symbole (nur Pfade, r = halbe Breite in Pixeln) ---- */
  function star(c,x,y,r,rot){c.beginPath();for(let i=0;i<10;i++){const a=rot+i*Math.PI/5-Math.PI/2,q=i%2?r*.45:r;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}c.closePath()}
  function sym(c,k,x,y,r,t,col,l){c.lineJoin='round';c.lineWidth=Math.max(1.2,r*.16);c.strokeStyle='#2a1500';c.fillStyle=col;
    if(k==='star'){star(c,x,y,r,Math.sin(t*2)*.18);c.fill();c.stroke();c.fillStyle=l;c.beginPath();c.arc(x,y,r*.2,0,TAU);c.fill();
      c.fillStyle=col;c.beginPath();c.moveTo(x-r*.7,y+r*1.05);c.lineTo(x-r*.7,y+r*.78);c.lineTo(x-r*.35,y+r*.96);c.lineTo(x,y+r*.7);c.lineTo(x+r*.35,y+r*.96);c.lineTo(x+r*.7,y+r*.78);c.lineTo(x+r*.7,y+r*1.05);c.closePath();c.fill();c.stroke()}   /* Stern mit Krone */
    else if(k==='rune'){c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.7,y);c.lineTo(x,y+r);c.lineTo(x-r*.7,y);c.closePath();c.fill();c.stroke();
      c.strokeStyle=l;c.lineWidth=Math.max(1,r*.12);c.beginPath();c.moveTo(x,y-r*.6);c.lineTo(x,y+r*.6);c.moveTo(x-r*.35,y-r*.1);c.lineTo(x+r*.35,y+r*.1);c.stroke()}   /* Äther-Raute mit Rune */
    else if(k==='coin'){c.beginPath();c.arc(x,y,r*.9,0,TAU);c.fill();c.stroke();c.strokeStyle=l;c.lineWidth=Math.max(1,r*.14);c.beginPath();c.arc(x,y,r*.55,0,TAU);c.stroke();
      c.beginPath();c.moveTo(x-r*.18,y+r*.22);c.lineTo(x-r*.18,y-r*.22);c.lineTo(x+r*.18,y+r*.22);c.lineTo(x+r*.18,y-r*.22);c.stroke()}   /* Münze */
    else{c.beginPath();c.moveTo(x+r*.1,y-r);c.lineTo(x+r*.62,y-r*.1);c.lineTo(x+r*.12,y-r*.1);c.lineTo(x+r*.48,y+r);c.lineTo(x-r*.55,y+r*.05);c.lineTo(x-r*.05,y+r*.05);c.closePath();c.fill();c.stroke();   /* Blitz-Klinge */
      c.strokeStyle=l;c.lineWidth=Math.max(1,r*.1);c.beginPath();c.moveTo(x+r*.1,y-r*.7);c.lineTo(x-r*.15,y);c.stroke()}}
  /* Im Bildtakt, einmal je Sonder-Monster: Schimmer, Symbol, Funken. p = Position und Maßstab des Gegners. */
  function mark(c,f,p,t){const T=TSO.T[f.sp];if(!T||f.dead)return;
    const a=f.alpha==null?1:f.alpha;if(a<.05)return;const R=f.r*p.s,pulse=.55+.25*Math.sin(t*3.2+f.i);
    c.save();c.globalAlpha=a;c.globalCompositeOperation='lighter';
    glow(c,p.x,p.y-R*.9,R*2.1,T.col,pulse);glow(c,p.x,p.y-R*.9,R*1.2,T.l,pulse*.35);
    for(let i=0;i<4;i++){const q=t*1.3+i*1.5708+f.i,sx=p.x+Math.cos(q)*R*1.15,sy=p.y-R*.9+Math.sin(q*1.3)*R*1.05,k=.5+.5*Math.sin(t*5+i*2);
      c.fillStyle=T.l;c.globalAlpha=a*(.35+.45*k);c.beginPath();c.arc(sx,sy,1.2+k*1.8,0,TAU);c.fill()}
    c.restore();
    const sy=p.y-R*CFG.up+Math.sin(t*2.6+f.i)*3,r=Math.max(11,Math.min(21,R*.5));
    c.save();c.globalAlpha=a;glow(c,p.x,sy,r*2.2,T.col,.6);sym(c,T.sym,p.x,sy,r,t,T.col,T.l);c.restore()}
  /* ---- Anzeige ---- */
  const ICON=Object.freeze({gold:'★',aether:'✦',glimmer:'◉',wut:'⚔'});
  const NAME=Object.freeze({gold:'EP',aether:'Leiste',glimmer:'Gold',wut:'ANG'});
  /* Zeilen als Text (nur für Menüs und die Sekunden-Anzeige; neue Zeichenkette, nie im Bildtakt) */
  function chips(buf,now,full){let s='';for(const k of TSO.KEYS){const r=TSO.left(buf,k,now);if(r<=0)continue;
    s+=`<span class="tso ${k}" title="${TSO.T[k].n}: +${buf[k].p} % ${TSO.T[k].txt}"><i>${ICON[k]}</i><b>+${buf[k].p} % ${NAME[k]}</b><em>${TSO.fmtT(r)}</em></span>`}
    return s}
  /* Turm-Ansicht: nur aktive Buffs, klein links und rechts neben der Ebenen-Anzeige (Symbol + Prozent, darunter die Restzeit) */
  function lines(buf,now){let s='';for(const k of TSO.KEYS){const r=TSO.left(buf,k,now);if(r<=0)continue;
    s+=`<li class="tso ${k}" title="${TSO.T[k].n}: +${buf[k].p} % ${TSO.T[k].txt}"><i>${ICON[k]}</i><b>+${buf[k].p} %</b><em>${TSO.fmtT(r)}</em></li>`}
    return s}
  let el=null,last='',timer=0,plT=0,rows=0;   /* rows: Zahl der Buff-Zeilen im Kampf (für den Phasen-Hinweis, §114), nur bei Änderung gesetzt */
  function refresh(){if(typeof save==='undefined'||!save.twr)return;if(!el)el=document.getElementById('tsoHud');
    const now=Date.now(),s=chips(save.twr.buf,now);
    if(el&&s!==last){last=s;el.innerHTML=s;el.hidden=!s;rows=s?el.childElementCount:0}
    const v=document.getElementById('twBuf');if(v&&!v.closest('[hidden]')){const q=lines(save.twr.buf,now);if(v.dataset.s!==q){v.dataset.s=q;v.innerHTML=q;v.parentNode.classList.toggle('b2',v.children.length>1)}}}
  /* Kurzes Aufleuchten „+10:00“ beim Verlängern */
  function pulse(k,ms){if(!el)el=document.getElementById('tsoHud');if(!el)return;refresh();
    const c=el.querySelector('.tso.'+k);if(!c)return;c.dataset.pl='+'+TSO.fmtT(ms);c.classList.remove('pl');void c.offsetWidth;c.classList.add('pl');
    clearTimeout(plT);plT=setTimeout(()=>{c.classList.remove('pl')},CFG.pulse)}
  function init(){if(timer)return;timer=setInterval(refresh,CFG.tick);refresh()}
  return Object.freeze({CFG,mark,sym,chips,lines,refresh,pulse,init,get rows(){return rows}})})();
if(typeof document!=='undefined')TSOFX.init();
