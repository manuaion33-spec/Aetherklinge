/* Speicherwächter: begrenzt die Bild-Zwischenspeicher, damit Android-Geräte mit wenig Arbeitsspeicher nicht überlaufen.
   Gemessen wird in Bytes (Leinwand = Breite × Höhe × 4, Datenbild = Textlänge). Ältester Eintrag zuerst, der neueste bleibt immer erhalten. */
const GUARD=(()=>{
  const MB=1048576,dm=Math.max(.5,Math.min(8,navigator.deviceMemory||2)),
        K=Math.max(.6,Math.min(1.8,.55+dm*.22));              /* 0,5 GB → 0,66 · 2 GB → 0,99 · 4 GB → 1,43 */
  let lowMem=1,evicts=0,runs=0,peak=0,lastTrim=0;
  const defs=[];
  const bytesOf=(v,d)=>{
    if(!v)return 0;
    if(typeof v==='string')return v.length;
    if(v instanceof HTMLCanvasElement)return v.width*v.height*4;
    if(v instanceof HTMLImageElement)return(v.naturalWidth||0)*(v.naturalHeight||0)*4+(v.src&&v.src.length>200?0:0);
    if(typeof v==='object'&&(d||0)<2){let s=0;for(const k in v){const x=v[k];if(x&&(typeof x==='object'||typeof x==='string'))s+=bytesOf(x,(d||0)+1)}return s}
    return 0};
  /* name, Map, Budget in MB bei Normalgerät, Mindestzahl Einträge, die immer bleiben */
  function reg(name,map,mb,keep){if(map&&typeof map.size==='number')defs.push({name,map,mb,keep:keep||1,bytes:0,n:0})}
  function sizeOf(d){let b=0;for(const v of d.map.values())b+=bytesOf(v);d.bytes=b;d.n=d.map.size;return b}
  function trim(force){
    const t=performance.now();if(!force&&t-lastTrim<900)return;lastTrim=t;runs++;
    const f=lowMem*K;let tot=0;
    for(const d of defs){let b=sizeOf(d);const cap=d.mb*MB*f;
      if(b>cap&&d.map.size>d.keep){
        for(const k of Array.from(d.map.keys())){if(b<=cap*.8||d.map.size<=d.keep)break;const v=d.map.get(k);b-=bytesOf(v);d.map.delete(k);evicts++}
        d.bytes=b;d.n=d.map.size}
      tot+=d.bytes}
    if(tot>peak)peak=tot;
    /* Notbremse: Heap fast voll → alle Speicher leeren (die Bilder werden bei Bedarf neu gezeichnet) */
    const m=performance.memory;
    if(m&&m.jsHeapSizeLimit&&m.usedJSHeapSize/m.jsHeapSizeLimit>.82){lowMem=Math.max(.35,lowMem*.7);for(const d of defs){for(const k of Array.from(d.map.keys())){if(d.map.size<=d.keep)break;d.map.delete(k);evicts++}}}
    else if(m&&m.jsHeapSizeLimit&&m.usedJSHeapSize/m.jsHeapSizeLimit<.5&&lowMem<1)lowMem=Math.min(1,lowMem*1.05)}
  const measure=()=>{let b=0;for(const d of defs)b+=sizeOf(d);return b};
  const info=()=>{let b=0;for(const d of defs)b+=d.bytes;return{mb:(b/MB).toFixed(0),evicts,peak:(peak/MB).toFixed(0)}};
  const report=()=>{const L=[`Zwischenspeicher: ${info().mb} MB (Spitze ${info().peak} MB) · ${evicts} Einträge entfernt · Grenze ×${(lowMem*K).toFixed(2)} (RAM ${navigator.deviceMemory||'?'} GB)`];
    L.push('  '+defs.map(d=>`${d.name} ${d.n}/${(d.bytes/MB).toFixed(1)} MB`).join(' · '));return L};
  return{reg,trim,info,report,measure,K,defs}})();
const guardInfo=()=>GUARD.info(),guardReport=()=>GUARD.report();
/* Zwischenspeicher anmelden (Budgets in MB für ein Gerät mit ca. 2 GB RAM, ältester Eintrag fliegt zuerst raus) */
for(const [name,get,mb,keep] of [
   ['Figuren',()=>SPR,20,6],['Heldenbilder',()=>HVAR,18,6],['Heldenebenen',()=>HLC,8,5],['Waffen',()=>WSPR,4,4],['Hintergrund',()=>BGC,10,1],['Pixel-Hintergrund',()=>PBC,10,1],
   ['Edelsteine',()=>GEMS,2,8],['Platten',()=>PLC,2,8],['Leuchten',()=>GLC,2,8],['Glanz',()=>GSP,3,8],['Porträts',()=>PCACHE,12,24],['Karten',()=>MAPC,8,2],
   ['Karten-Gegner',()=>MFC,3,8],['Bilder',()=>PIM,8,6],['Ausrüstung',()=>ICACHE,2,12],['Gegnerbilder',()=>FCACHE,2,10],['Prestige',()=>TSPR,8,40],['Aufstieg-Siegel',()=>ASCFX.SEAL,2,16],['Auren',()=>AURFX.IMG,6,4],['Auren-Farben',()=>AURFX.TINT,8,4],['Flügel',()=>WINGFX.WCACHE,4,6],['Rüstungs-Schimmer',()=>ARMFX.ARMC,10,6],['Stufen-Glanz',()=>SGLFX.RIMC,6,8],['Helden-Sprites',()=>HSPR.IMG,9,40],['Hintergrund-Bilder',()=>PBI,6,2],['Helden scharf',()=>HSC,6,24],['Farbtöne',()=>HXC,.3,64],['Layout',()=>HLAY.cache,.1,8],['Effekt-Glyphen',()=>VFX.VGLY,.2,11],['Sprite-Bosse',()=>SBR.IMG,6,1],['Dorf-Gebäude',()=>VILFX.IMG,8,5],['Dorf-Hintergrund',()=>VILFX.VBG,6,2]]){
  try{GUARD.reg(name,get(),mb,keep)}catch(e){}}
setInterval(()=>GUARD.trim(),1500);
document.addEventListener('visibilitychange',()=>{if(document.hidden)GUARD.trim(true)});
