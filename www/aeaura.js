/* Äther-Auren: kosmetischer Aura-Laden (Block 4, §123). Reine Regeln: kein DOM, kein Zeichnen, schreibt nur in das übergebene Objekt (apply, wie AETH.win), kein Zufall, keine Uhr, kein Zwischenspeicher.
   Sechs Auren, eine je Äther-Boss (Farben und Zeichen aus AETH.ROSTER). Eine Aura öffnet sich im Laden, sobald ihr Ultra-Boss (aeultra.js) einmal bezwungen ist,
   wird mit Sternenstaub gekauft und einem Helden angelegt. Sie ist rein kosmetisch: keine Werte, kein Kampf, kein Zustand.
   Stand ohne neues Spielstand-Feld, nur Schlüssel im vorhandenen Zähler save.twr.ae.k (AETH.migrate prüft sie):
     'a:'+Boss = 1       Aura gekauft
     'w:'+Held-id = n    der Held trägt Aura n (Index + 1 in AURAS)
   Zeichnen: aeaurafx.js (AEAUFX), Anzeige und Kauf: aeultraview.js (AEUV). */
const AEAU=(()=>{
  const FZ=Object.freeze;
  const CFG=FZ({price:600,top:900});   /* Preis in Sternenstaub; Solvarion (Kaiser des Äthers) kostet mehr */
  /* je Boss: Name der Aura, Form (m) für den Zeichner. Farben kommen aus dem Boss (pal: c Hauptfarbe, d dunkel, l hell). */
  const T=FZ({ae_ilvarys:['Rissgespinst','web'],ae_kosmarr:['Sternenesse','ember'],ae_umbrael:['Leerenschlund','void'],
    ae_chronyx:['Zeitenkreis','clock'],ae_zephiraal:['Himmelsriss','wind'],ae_solvarion:['Kaiserglanz','throne']});
  const A=()=>typeof AETH!=='undefined'?AETH:null;
  const AURAS=(()=>{const a=A();if(!a)return FZ([]);return FZ(a.ROSTER.map((b,i)=>{const t=T[b.k]||[b.n,'web'];
    return FZ({k:b.k,i:i+1,n:t[0],m:t[1],boss:b.n,tt:b.tt,c:b.pal.c,d:b.pal.d,l:b.pal.l,price:i===a.ROSTER.length-1?CFG.top:CFG.price})}))})();
  const BYK=k=>{for(let i=0;i<AURAS.length;i++)if(AURAS[i].k===k)return AURAS[i];return null};
  const at=n=>AURAS[(n|0)-1]||null;
  const kOf=ae=>ae&&ae.k&&typeof ae.k==='object'?ae.k:{};
  const ok=(ae,key)=>{const v=+kOf(ae)[key];return v>0&&isFinite(v)};
  const unlocked=(ae,k)=>ok(ae,'u:'+k);            /* Ultra-Boss bezwungen */
  const owned=(ae,k)=>ok(ae,'a:'+k);
  /* Aura eines Helden: Index 1 … 6 oder 0; nur gekaufte zählen */
  function on(ae,id){const n=Math.floor(+kOf(ae)['w:'+(id|0)])||0,a=at(n);return a&&owned(ae,a.k)?n:0}
  /* Zeilen für den Laden (star = Sternenstaub) */
  function rows(ae,star){return AURAS.map(a=>{const u=unlocked(ae,a.k),o=owned(ae,a.k);
    return{k:a.k,n:a.n,boss:a.boss,c:a.c,price:a.price,open:u,own:o,can:u&&!o&&star>=a.price,lack:u&&!o?Math.max(0,a.price-(Math.floor(+star)||0)):0,
      why:o?'gekauft':!u?'Erst Ultra-'+a.boss+' bezwingen':star<a.price?'fehlt ✦ '+Math.max(0,a.price-(Math.floor(+star)||0)):''}})}
  /* Kauf prüfen (verändert nichts): Kosten oder Grund */
  function buy(ae,k,star){const a=BYK(k);if(!a)return{ok:false,why:'unbekannt'};if(owned(ae,k))return{ok:false,why:'gekauft'};
    if(!unlocked(ae,k))return{ok:false,why:'gesperrt'};if(!(star>=a.price))return{ok:false,why:'Sternenstaub'};return{ok:true,cost:a.price,key:'a:'+k}}
  /* Anlegen prüfen: Aura n (0 = ablegen) für Held id */
  function wear(ae,id,n){n=n|0;if(n===0)return{ok:true,key:'w:'+(id|0),v:0};const a=at(n);if(!a||!owned(ae,a.k))return{ok:false};return{ok:true,key:'w:'+(id|0),v:n}}
  /* Ergebnis von buy/wear übernehmen: schreibt nur in das übergebene Objekt (wie AETH.win), das Spiel speichert danach */
  function apply(ae,r){if(!ae||!r||!r.ok||!r.key)return false;if(!ae.k||typeof ae.k!=='object')ae.k={};if(r.key.slice(0,2)==='a:')ae.k[r.key]=1;else if(r.v)ae.k[r.key]=r.v;else delete ae.k[r.key];return true}
  /* Spielstand-Reparatur (nach AETH.migrate): Trage-Schlüssel für ungekaufte Auren oder fremde Helden fallen weg */
  function fix(ae,ownedHeroes){if(!ae||!ae.k)return ae;const k=ae.k;
    for(const key of Object.keys(k)){if(key.slice(0,2)!=='w:')continue;const id=key.slice(2),a=at(k[key]);
      if(!a||!owned(ae,a.k)||(ownedHeroes&&!ownedHeroes[id]))delete k[key]}
    return ae}
  function check(){const bad=[];if(AURAS.length!==6)bad.push('sechs Auren erwartet');
    for(const a of AURAS){if(!/^#[0-9a-f]{6}$/i.test(a.c)||!/^#[0-9a-f]{6}$/i.test(a.d)||!/^#[0-9a-f]{6}$/i.test(a.l))bad.push(a.k+': Farbe nicht #rrggbb');
      if(!(a.price>0))bad.push(a.k+': Preis')}
    {const seen={};for(const a of AURAS){if(seen[a.m])bad.push('Formen nicht verschieden');seen[a.m]=1}}return bad}
  return FZ({CFG,AURAS,at,byK:BYK,unlocked,owned,on,rows,buy,wear,apply,fix,check})})();
if(typeof module!=='undefined')module.exports=AEAU;
