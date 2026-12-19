/* uia.js · UI-Paket A (Patch 4.48, CLAUDE.md §99): Startmenü, Story-Karte, Lexikon.
   Reine Daten und Bausteine für Anzeige-Texte: kein DOM-Zugriff, kein Spielstand, kein Zufall, keine Uhr.
   Die Bausteine liefern fertige HTML-Zeichenketten; sie werden nur beim Aufbau einer Ansicht gerufen, nie im Bild. */
const UIA=(()=>{
  /* Elementar-Ebenen der Story-Karte: Name, Stimmung und Atmosphäre-Art (fx = CSS-Schicht .atmo.a-<fx> in uia.css) */
  const LAYER=Object.freeze({
    glut:Object.freeze({n:'Vulkan-Ebene',m:'Lava, Asche und glühender Fels',fx:'lava'}),
    flut:Object.freeze({n:'Meeres-Ebene',m:'Gezeiten über versunkenen Ruinen',fx:'sea'}),
    seuche:Object.freeze({n:'Sumpf-Ebene',m:'Giftnebel über fauligem Moor',fx:'swamp'}),
    hain:Object.freeze({n:'Wald-Ebene',m:'Uralte Bäume und Glühwürmchen',fx:'forest'}),
    sturm:Object.freeze({n:'Gewitter-Ebene',m:'Blitze über zerrissenen Gipfeln',fx:'storm'}),
    licht:Object.freeze({n:'Licht-Ebene',m:'Sonnenstrahlen über weißen Hallen',fx:'sun'}),
    schatten:Object.freeze({n:'Schatten-Ebene',m:'Nebel und flackernde Irrlichter',fx:'shade'}),
    frost:Object.freeze({n:'Eis-Ebene',m:'Schneetreiben und Eiskristalle',fx:'snow'}),
    erde:Object.freeze({n:'Fels-Ebene',m:'Staub, Granit und Beben',fx:'dust'}),
    zeit:Object.freeze({n:'Zeit-Ebene',m:'Zahnräder und stillstehende Sekunden',fx:'clock'}),
    aether:Object.freeze({n:'Äther-Ebene',m:'Sternenstaub zwischen den Welten',fx:'stars'})});
  const LAYER0=Object.freeze({n:'Unbekannte Ebene',m:'',fx:'shade'});
  const layer=el=>LAYER[el]||LAYER0;

  /* Karte: dieselbe Geometrie wie bisher (Straße in mapArt, Knoten, Wächter, Anführer) – Zahlen nur hier */
  const MAP=Object.freeze({step:80,top:50,mid:50,amp:30,freq:.95,pad:50});
  const nx=i=>MAP.mid+MAP.amp*Math.sin(i*MAP.freq),ny=i=>i*MAP.step+MAP.top;
  const mapH=per=>per*MAP.step+MAP.pad;
  /* Stand einer Region: geschaffte Knoten, Index des nächsten Knotens (-1 = keiner in dieser Region) */
  function region(first,cleared,per){const done=Math.max(0,Math.min(per,cleared-first+1)),cur=cleared+1>=first&&cleared+1<=first+per-1?cleared+1-first:-1;
    return{done,cur,full:done>=per,end:cur>=0?cur:done-1}}
  const pts=(a,b)=>{let s='';for(let i=a;i<=b;i++)s+=(i>a?' ':'')+nx(i).toFixed(2)+','+ny(i);return s};
  /* Gegnerstärke wie stageData (growth aus data.js), eine Nachkommastelle */
  const danger=L=>Math.round((typeof growth==='function'?growth(typeof storyLv==='function'?storyLv(L):L):1)*10)/10;
  const KN=Object.freeze({boss:'Boss',elite:'Elite'});
  const kindOf=L=>L%10===0?'boss':L%10===5?'elite':'';
  /* Weg: dunkle Unterlage, gestrichelter Rest, goldener Fortschritt bis zum nächsten Knoten, fließendes letztes Stück */
  function pathSVG(per,R){const H=mapH(per),all=pts(0,per-1);
    let s=`<svg class="trail" viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><polyline class="tr0" points="${all}"/><polyline class="tr1" points="${all}"/>`;
    if(R.end>0)s+=`<polyline class="tr2" points="${pts(0,R.end)}"/><polyline class="tr3" points="${pts(0,R.end)}"/>`;
    if(R.cur>0)s+=`<polyline class="tr4" points="${pts(R.cur-1,R.cur)}"/>`;
    return s+'</svg>'}
  /* Zahlen mit Komma wie im übrigen Spiel */
  const f1=v=>v.toFixed(1).replace('.',',');
  function nodesHTML(first,cleared,per){let s='';
    for(let i=0;i<per;i++){const L=first+i,k=kindOf(L),done=L<=cleared,cur=L===cleared+1,lock=L>cleared+1,st=done?'done':cur?'cur':'lock';
      s+=`<button class="node ${st}${k?' '+k:''}" type="button" data-l="${L}"${lock?' disabled':''} style="left:${nx(i)}%;top:${ny(i)}px" aria-label="Stufe ${L}${k?' · '+KN[k]:''} · Gegnerstärke ×${f1(danger(L))}${done?' · geschafft':lock?' · gesperrt':' · als Nächstes'}"><span class="nn">${L}</span>${st==='done'?'<i class="nk" aria-hidden="true"></i>':st==='lock'?'<i class="nk lk" aria-hidden="true"></i>':''}</button>`}
    return s}
  /* Atmosphäre: drei feste Schichten je Karte (CSS-Animation nur über transform/opacity, Sparsam statisch) */
  const atmoHTML=el=>`<div class="atmo a-${layer(el).fx}" aria-hidden="true"><i class="a1"></i><i class="a2"></i><i class="a3"></i></div>`;
  /* Kopf: Ebenen-Name, Gegnerstärke der Region */
  const rangeTxt=(first,per)=>`Gegnerstärke ×${f1(danger(first))} – ×${f1(danger(first+per-1))}`;

  /* Startbild: Lichtstrahlen und Schwebeteilchen (nur Zahlen; gezeichnet in drawHome, Sparsam aus) */
  const HOME=Object.freeze({rays:5,rayA:.06,raySpd:.35,rayW:.07,motes:14,moteA:.55,moteSpd:.045,moteS:2});

  /* Lexikon: Reiter und Kopf */
  const TABS=Object.freeze([Object.freeze({k:'h',a:'th',n:'Helden'}),Object.freeze({k:'f',a:'tf',n:'Gegner'}),Object.freeze({k:'w',a:'tw',n:'Elementrad'})]);
  const pct=(a,b)=>b>0?Math.max(0,Math.min(100,Math.round(a/b*100))):0;
  /* cnt: {h:[gesehen,alle], f:[gesehen,alle]}; esc kommt vom Aufrufer nicht nötig: nur Zahlen und feste Texte */
  function cdxHead(tab,cnt){return`<div class="cdxh"><span class="cdxk">Kodex der Aetherklingen</span><h2>Lexikon</h2></div><div class="cdxt" role="tablist" aria-label="Lexikon">`+
    TABS.map(T=>{const c=cnt[T.k],on=T.k===tab;return`<button type="button" role="tab" aria-selected="${on}" class="${on?'on':''}" data-a="${T.a}"><b>${T.n}</b><small>${c?c[0]+'/'+c[1]:'3 Kreise'}</small><i class="cbar"><i style="width:${c?pct(c[0],c[1]):100}%"></i></i></button>`}).join('')+'</div>'}
  /* Detail-Zeilen: Titel über dem Text (kein Überlappen bei langen Texten) */
  const cdl=rows=>`<div class="cdl">${rows.map(r=>`<div class="cdr"><b>${r[0]}</b><p>${r[1]}</p></div>`).join('')}</div>`;
  /* Elementrad: Beschriftung außen am Kreis, damit Pfeile und Namen sich nicht überdecken */
  /* seitlich: Text beginnt bzw. endet am Kreis; oben/unten: mittig mit mehr Abstand (Schrifthöhe) */
  function lblPos(cx,cy,x,y,r,off){const dx=x-cx,dy=y-cy,L=Math.hypot(dx,dy)||1,ux=dx/L,side=ux>.3?'start':ux<-.3?'end':'middle',o=r+off+(side==='middle'?8:0);return[cx+ux*o,cy+dy/L*o,side]}

  /* Selbstprüfung (Tests): Ebenen vollständig und eindeutig */
  function check(els){const e=[],ns={},fx={};let nf=0;for(const k of els){const l=LAYER[k];if(!l){e.push('keine Ebene: '+k);continue}if(ns[l.n])e.push('Name doppelt: '+l.n);ns[l.n]=1;if(!fx[l.fx]){fx[l.fx]=1;nf++}}
    if(nf!==els.length)e.push('Atmosphäre nicht eindeutig');return e}
  /* UI-Paket B Teil 3/4 (§102): Status-Badge und Versuchs-Leiste für Dorf, Dungeons und Modus-Übersichten. Rein HTML, keine Uhr, kein Spielstand.
     k: 'go' (verfügbar), 'done' (heute erledigt), 'lock' (gesperrt), 'new' (Erstbelohnung offen), 'win' (bestanden), 'rw' (Belohnung), 'bon' (Bonus) */
  const BDG=Object.freeze(['go','done','lock','new','win','rw','bon']);
  const ATT_MAX=5;   /* höchstens 5 Segmente; mehr Versuche werden anteilig gefüllt */
  function bdg(k,txt){return`<em class="ubdg ${BDG.indexOf(k)<0?'rw':k}">${txt}</em>`}
  function att(left,max){max=Math.max(1,max|0);left=Math.max(0,Math.min(max,left|0));const n=Math.min(ATT_MAX,max),f=Math.round(left/max*n);let s='';for(let i=0;i<n;i++)s+=`<i${i<f?' class="on"':''}></i>`;
    return`<span class="ubatt" role="img" aria-label="Noch ${left} von ${max} Versuchen">${s}</span>`}
  /* Zustand eines Modus nach Rest-Versuchen: 'go', 'done' */
  const stOf=left=>left>0?'go':'done';
  return Object.freeze({BDG,ATT_MAX,bdg,att,stOf,LAYER,layer,MAP,nx,ny,mapH,region,pts,danger,kindOf,pathSVG,nodesHTML,atmoHTML,rangeTxt,HOME,TABS,pct,cdxHead,cdl,lblPos,check})
})();
