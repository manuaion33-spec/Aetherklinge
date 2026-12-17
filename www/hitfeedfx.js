/* Kampf-Feedback zeichnen (ab Patch 4.9, Issue #10). Siehe CLAUDE.md §59.
   Nur Anzeige: wie stark und wie oft, steht in hitfeed.js (HF). Feste Plätze (Typed Arrays, einmal angelegt), keine Bilder, keine Verläufe,
   kein neues Objekt im Bild. Ohne freien Platz wird der Effekt ausgelassen (Zähler `dropped`); die Zahlen und der Hit-Stop laufen unabhängig weiter.
   Arten: 0 Stern (Krit, Schwäche), 1 Schild (Block), 2 Wischen (Ausweichen), 3 Kreuz (Konter), 4 Krallen (Verletzt). */
const HFX=(()=>{
  const N=14,A=new Float32Array(N*6);              /* je Platz: 0 t, 1 d, 2 x, 3 y, 4 Größe, 5 Winkel */
  const KD=new Uint8Array(N),ON=new Uint8Array(N),COL=new Array(N).fill('#fff'),DUR=Object.freeze([.34,.36,.3,.34,.3]);
  let live=0,dropped=0,spawned=0;
  const low=()=>typeof GQ!=='undefined'&&GQ>=2;
  /* Effekt starten (einmal je Ereignis, nicht im Bild). Gibt false zurück, wenn kein Platz frei ist. */
  function spawn(kind,x,y,col,size,ang){
    if(kind<0||kind>4)return false;
    for(let s=0;s<N;s++){if(ON[s])continue;const o=s*6;ON[s]=1;KD[s]=kind;COL[s]=col||'#fff';A[o]=0;A[o+1]=DUR[kind];A[o+2]=x;A[o+3]=y;A[o+4]=size||40;A[o+5]=ang||0;live++;spawned++;return true}
    dropped++;return false}
  /* ---- BILD-SCHLEIFE: keine neuen Objekte, keine Pfeilfunktionen, kein push/map/filter/slice, keine Verläufe ---- */
  function draw(c,dt){
    if(!live)return;const lo=low();
    for(let s=0;s<N;s++){
      if(!ON[s])continue;const o=s*6;A[o]+=dt;
      if(A[o]>=A[o+1]){ON[s]=0;live--;continue}
      const k=A[o]/A[o+1],e=1-(1-k)*(1-k),sz=A[o+4],kd=KD[s];
      c.save();c.translate(A[o+2],A[o+3]);if(A[o+5])c.rotate(A[o+5]);c.globalCompositeOperation=low()?'source-over':'lighter';c.lineCap='round';c.lineJoin='round';
      c.globalAlpha=(k<.15?k/.15:1-(k-.15)/.85)*(lo?.7:1);   /* Sparsam: normal überblenden, etwas blasser */
      if(kd===0){
        const r=sz*(.3+.75*e);c.strokeStyle=COL[s];c.lineWidth=5*(1-k)+1.5;c.beginPath();c.arc(0,0,r,0,6.2832);c.stroke();
        const sp=lo?4:8;c.strokeStyle='#fff';c.lineWidth=2.5*(1-k)+1;c.beginPath();
        for(let i=0;i<sp;i++){const a=i*6.2832/sp+.39,r0=sz*(.22+.4*e),r1=sz*(.5+.9*e);c.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);c.lineTo(Math.cos(a)*r1,Math.sin(a)*r1)}
        c.stroke();if(k<.3){c.fillStyle='#fff';c.globalAlpha=(1-k/.3)*.8;c.beginPath();c.arc(0,0,sz*.2*(1-k),0,6.2832);c.fill()}}
      else if(kd===1){
        const r=sz*(.45+.4*e);c.strokeStyle=COL[s];c.lineWidth=4*(1-k)+1.5;c.beginPath();
        for(let i=0;i<6;i++){const a=i*1.0472-1.5708;if(i)c.lineTo(Math.cos(a)*r,Math.sin(a)*r);else c.moveTo(Math.cos(a)*r,Math.sin(a)*r)}
        c.closePath();c.stroke();c.fillStyle=COL[s];c.globalAlpha*=.18;c.fill();
        c.globalAlpha=(1-k)*.9;c.strokeStyle='#fff';c.lineWidth=1.5;c.beginPath();c.arc(0,0,r*.62,-2.4,-.7);c.stroke()}
      else if(kd===2){
        c.strokeStyle=COL[s];const n=lo?2:3;
        for(let i=0;i<n;i++){const yy=(i-(n-1)/2)*sz*.28,x0=-sz*.6+e*sz*(.5+i*.15),len=sz*(.7-.35*k);c.lineWidth=3*(1-k)+1;c.beginPath();c.moveTo(x0,yy);c.lineTo(x0+len,yy-sz*.04);c.stroke()}}
      else if(kd===3){
        const r=sz*(.25+.6*e);c.strokeStyle='#fff';c.lineWidth=4*(1-k)+1.5;c.beginPath();c.moveTo(-r,-r);c.lineTo(r,r);c.moveTo(r,-r);c.lineTo(-r,r);c.stroke();
        c.strokeStyle=COL[s];c.lineWidth=2;c.beginPath();c.arc(0,0,r*1.15,0,6.2832);c.stroke()}
      else{
        c.strokeStyle=COL[s];const n=lo?2:3;
        for(let i=0;i<n;i++){const xx=(i-(n-1)/2)*sz*.3,len=sz*(.55+.5*e);c.lineWidth=4*(1-k)+1.5;c.beginPath();c.moveTo(xx-len*.28,-len*.5);c.lineTo(xx+len*.28,len*.5);c.stroke()}}
      c.restore()}}
  /* ---- ENDE BILD-SCHLEIFE ---- */
  function reset(){for(let s=0;s<N;s++)ON[s]=0;live=0}
  const stats=()=>({live,dropped,spawned,pool:N});
  return Object.freeze({N,spawn,draw,reset,stats})
})();
