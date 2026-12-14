/* flow.js · Leitplanken für „wenig Arbeit pro Bild“
   1) Vorwärmen:     Porträts und Hintergründe werden im Leerlauf erzeugt, nicht erst mitten im Kampf.
   2) Dirty-Flags:   Listen-Ansichten bauen nur neu, wenn sich Spielstand oder Filter wirklich geändert haben.
   3) Etappen:       Lange Listen werden in Stücken eingefügt, damit kein einzelnes Bild lange blockiert.
   4) Ruhige Ansichten (Start, Dorf, Portal, Team) zeichnen mit 30 statt 60 Bildern pro Sekunde.
   Diese Datei ändert keine Spielregeln: sie liest nur den Spielstand und steuert, WANN gezeichnet wird. */

/* ── Zahlen an einer Stelle (keine Magic Numbers im Code verstreut) ── */
const FLOW={
  AMB_STEP:.030,        // ruhige Ansichten: mindestens so viele Sekunden zwischen zwei Zeichnungen
  CHUNK_FIRST:30,       // so viele Kacheln sofort
  CHUNK_STEP:30,        // so viele Kacheln pro Folgebild
  ADV_REFRESH_MS:30000, // Abenteuer-Ansicht enthält Uhrzeiten: höchstens alle 30 s neu bauen, wenn sonst nichts ändert
  WARM_TIMEOUT:2000     // spätestens nach so vielen ms wird ein Vorwärm-Schritt ausgeführt
};

/* ── 1) Vorwärmen ── */
const WARM={q:[],on:0,done:0,skipped:0};
function warmKick(){if(WARM.on||!WARM.q.length)return;WARM.on=1;
  const run=()=>{WARM.on=0;warmStep()};
  if('requestIdleCallback' in window)requestIdleCallback(run,{timeout:FLOW.WARM_TIMEOUT});else setTimeout(run,150)}
function warmStep(){
  /* Im Kampf, in Geschichten und bei verstecktem Fenster nichts Schweres erzeugen; show() startet später neu. */
  if(document.hidden||view==='vBattle'||story){return}
  const it=WARM.q.shift();if(!it)return;
  try{
    if(it.k==='p'){if(!portraitCached(it.h,it.big)){portraitURL(it.h,it.big);WARM.done++}else WARM.skipped++}
    else if(it.k==='b'){pbImg(it.i);WARM.done++}
  }catch(e){}
  warmKick()}
function warmHas(k,h,big){return WARM.q.some(x=>x.k===k&&x.h&&x.h.id===h.id&&(x.h.ev||0)===(h.ev||0)&&x.big===big)}
function warmTeam(){
  if(typeof portraitCached!=='function'||!save||!Array.isArray(save.team))return;
  for(const id of save.team){const B=HEROES[id];if(!B)continue;const b=fm(B);
    for(const big of[false,true])if(!portraitCached(b,big)&&!warmHas('p',b,big))WARM.q.push({k:'p',h:b,big})}
  warmKick()}
function warmStageArt(d){try{const i=pbgIdx(d);pbImg(i)}catch(e){}
  /* Sprite-Bosse (sboss.js) vor dem Kampf laden */
  try{if(typeof SBR!=='undefined'&&d&&d.waves)for(const w of d.waves)for(const e of w)if(e&&SBR.has(e.t))SBR.warm(e.t)}catch(e){}}

/* ── 2) Dirty-Flags ── */
function hash32(s){let h=2166136261>>>0;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)+':'+s.length}
const VSIG=Object.create(null),VSTAT={skip:0,build:0};
/* true = Neuaufbau nötig. extra: alles außerhalb des Spielstands, das die Ansicht verändert (Filter, Datum, Bildgröße …) */
function viewDirty(key,extra){let s;try{s=JSON.stringify(save)}catch(e){return true}
  const sig=hash32(s)+'|'+extra;if(VSIG[key]===sig){VSTAT.skip++;return false}VSIG[key]=sig;VSTAT.build++;return true}
function viewForce(key){if(key)delete VSIG[key];else for(const k in VSIG)delete VSIG[k]}
function dirtyWrap(name,extraFn){const f=window[name];if(typeof f!=='function'||f.__dirty)return;
  const w=function(...a){let ex='';try{ex=extraFn()}catch(e){ex=Math.random()}if(!viewDirty(name,ex))return;return f.apply(this,a)};w.__dirty=1;w.__orig=f;window[name]=w}

/* ── 3) Etappen für lange Listen ── */
function fillChunked(el,items,opt){opt=opt||{};const first=opt.first||FLOW.CHUNK_FIRST,step=opt.step||FLOW.CHUNK_STEP,tok=(el._tok=(el._tok||0)+1);
  const lazy=()=>{if(typeof lazyPortraits==='function')lazyPortraits(el,opt.viewport);if(opt.after)opt.after(el)};
  el.innerHTML=items.slice(0,first).join('');lazy();let i=first;
  const next=()=>{if(el._tok!==tok||!el.isConnected)return;if(i>=items.length)return;
    el.insertAdjacentHTML('beforeend',items.slice(i,i+step).join(''));i+=step;lazy();requestAnimationFrame(next)};
  if(items.length>first)requestAnimationFrame(next)}

/* ── 4) Ruhige Ansichten ── */
const AMB={vHome:1,vVil:1,vSummon:1,vTeam:1};let ambAcc=0;
/* true, wenn gerade etwas Schnelles passiert und die volle Bildrate sinnvoll ist */
function ambBusy(){return tw.length>0||(typeof gate!=='undefined'&&gate!=null)||(typeof altarFlash!=='undefined'&&altarFlash>0)}
/* Gibt die Zeit zurück, mit der gezeichnet werden soll, oder 0 = dieses Bild auslassen. */
function ambStep(dt){if(!AMB[view]||ambBusy()){ambAcc=0;return dt}
  ambAcc+=dt;if(ambAcc<FLOW.AMB_STEP-.002)return 0;const d=ambAcc;ambAcc=0;return d}

/* Heldenseite mit 30 Bildern/s (ab Patch 3.1): sie ist ruhig, Wechsel zeichnen sofort (`detStep(-1)`). Nicht bei der Entwicklungs-Animation. */
let detAcc=0;
function detStep(dt){if(dt<0){detAcc=FLOW.AMB_STEP;return 0}detAcc+=dt;if(detAcc<FLOW.AMB_STEP-.002)return 0;const d=detAcc;detAcc=0;return d}

/* ── Anschluss ── */
function flowInit(){
  dirtyWrap('renderTeam',()=>[filt,sortBy,JSON.stringify(HQ3),HIMG_OK,artOn()?1:0].join('|'));
  dirtyWrap('renderGear',()=>[typeof gfilt!=='undefined'?gfilt:'',HIMG_OK].join('|'));
  dirtyWrap('renderMap',()=>{const p=document.getElementById('path');return [mapReg,p?p.clientWidth:0,HIMG_OK].join('|')});
  dirtyWrap('renderAdv',()=>[new Date().getDay(),Math.floor(Date.now()/FLOW.ADV_REFRESH_MS)].join('|'));
  setTimeout(warmTeam,1200)}
function flowReport(){return `Vorwärmen: ${WARM.done} erzeugt, ${WARM.skipped} schon da, ${WARM.q.length} offen · Ansichten: ${VSTAT.skip} übersprungen, ${VSTAT.build} gebaut`}
flowInit();
