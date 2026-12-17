/* diffview.js · Anzeige der Schwierigkeitsgrade (Patch 4.47, CLAUDE.md §98): Grad-Chips, Hinweiszeile, Start-Knopf und das Fenster
   zur Äther-Voraussetzung. Nur Anzeige und Bedienung: Regeln in diff.js (DIFF), Gegnerstufe/Freischaltung in den Modus-Tabellen
   (modes.js, festdiff.js), Beute in loot.js. Gebaut wird nur beim Öffnen einer Ansicht und nach einer Aktion, nie im Bild.
   Die Auswahl je Modus (sel) ist reine Anzeige und wird nicht gespeichert. Kein Canvas, kein Zwischenspeicher. */
const DFV=(()=>{
  const sel={dun:1,vortex:0};   /* dun = eine Auswahl für Tages-Dungeon, Höhle und Schatzkammer; Mittel = bisheriger Wert der Höhle und Schatzkammer */
  const E=s=>typeof esc==='function'?esc(String(s)):String(s);
  const num=v=>String(Math.round(v*10)/10).replace('.',',');
  const get=m=>sel[m]|0;
  const set=(m,i)=>{if(m in sel)sel[m]=Math.max(0,i|0)};
  /* Zustand einer Modus-Zeile: offen (Story-Fortschritt), Äther und ob das Team passt */
  function state(row){const t=DIFF.tier(row.t),open=save.cleared>=(row.need|0),ae=!!row.ae,ok=!ae||aeState().ok;
    return{t,open,ae,ok,can:open&&ok,lock:!open?'need':!ok?'ae':''}}
  /* Zugewinn und höchste Zusatz-Chance des Grads in diesem Modus (aus DIFF.MOD und LOOT, nichts nachgerechnet) */
  function perk(k,mode){const m=DIFF.MOD[k];if(!m)return null;const mods=DIFF.mods(k,mode),g=m.gain||{},o=typeof LOOT!=='undefined'?LOOT.odds(mode,mods):[];
    let best=0;for(const x of o)if(x.pct>best)best=x.pct;return{gold:(g.gold||100)-100,xp:(g.xp||100)-100,drop:best,kinds:o.length}}
  function perkTxt(k,mode){const p=perk(k,mode);if(!p)return'';return`Gold +${p.gold}\u00a0% · EP +${p.xp}\u00a0%${p.kinds?` · Zusatz-Beute bis ${num(p.drop)}\u00a0%`:''}`}
  const aeShort=()=>`✦ Nur mit ${DIFF.AE.er}★ auf Max-Level`;
  /* Chip-Leiste (6 Grade). lo = Grafikstufe Sparsam: kein Schimmer am Äther-Chip */
  function chips(mode,rows,cur){const lo=save.opt&&save.opt.q>=2?' lo':'';
    return`<div class="dfchips${lo}" role="radiogroup" aria-label="Schwierigkeit">${rows.map((r,i)=>{const s=state(r);
      return`<button type="button" class="dfc${i===cur?' on':''}${s.lock?' lock':''}${s.ae?' ae':''}" style="--tc:${s.t.c}" data-dfm="${mode}" data-dfc="${i}" role="radio" aria-checked="${i===cur}" title="${E(r.n+(s.lock==='need'?' · ab Story-Stufe '+r.need:s.lock==='ae'?' · '+aeShort():''))}">${E(r.n)}</button>`}).join('')}</div>`}
  /* Hinweiszeile zum gewählten Grad */
  /* L = null: ohne Gegnerstufe (sie steht dann je Karte), stattdessen der Grad selbst */
  function hint(mode,row,L){const s=state(row),full=perkTxt(row.t,mode);
    const txt=s.lock==='need'?`🔒 ${row.n} ab Story-Stufe ${row.need}`:s.lock==='ae'?`${aeShort()} · Team passt nicht`:`${L==null?row.n+(full?'':' · Grundbelohnung'):'Gegnerstufe '+fmt(Math.round(L))}${full?' · '+full:''}`;
    return`<small class="dfhint${s.lock?' lock':''}" style="--tc:${s.t.c}" title="${E(full||txt)}">${E(txt)}</small>`}
  /* Start-Knopf: gesperrt (Story) oder „Voraussetzung“ (Äther, Team passt nicht) statt des Kampfs */
  function btn(row,label,attrs){const s=state(row);
    if(s.lock==='need')return`<button class="btn" type="button" disabled>🔒 ab Stufe ${row.need}</button>`;
    if(s.lock==='ae')return`<button class="btn alt dfae" type="button" data-aei="1">Voraussetzung</button>`;
    return`<button class="btn" type="button" ${attrs}>${E(label)}</button>`}
  /* Fenster: warum der Äther-Grad gesperrt ist, mit Stand jedes Helden im Team */
  function aeInfo(st){const S=st||aeState(),A=DIFF.AE,L=aeTeamList(),bad={};for(const b of S.bad)bad[b.id]=b.why;
    const rows=L.map(x=>{const w=bad[x.id],okE=x.er>=A.er,okL=!A.maxLv||(x.max>0&&x.lv>=x.max);
      return`<li class="aer${w?' no':''}"><span><b>${E(x.n)}</b><small>${okE?'✓':'✗'} ${x.er}★ · ${okL?'✓':'✗'} Lv ${x.lv}/${x.max}</small></span><em>${w==='er'?`braucht ${A.er}★`:w==='lv'?'nicht auf Max-Level':'passt'}</em></li>`}).join('');
    modal(`<h2>✦ Äther-Schwierigkeit</h2><p class="sub">Nur für ein Team, in dem <b>jeder Held Entwicklungsstufe ${A.er}★ hat und auf seinem Max-Level</b> steht (bei ${A.er}★: Lv ${RAR[A.er].max}).</p>
      ${L.length?`<ul class="aelist">${rows}</ul>`:'<p class="mut">Dein Team ist leer.</p>'}
      <p class="sub">${S.ok?'Dein Team erfüllt die Voraussetzung.':S.few?`Mindestens ${A.minTeam} Held im Team.`:`${S.bad.length} von ${S.n} Helden passen noch nicht: Team umstellen (Team-Menü, Loadouts) oder Helden auf ${A.er}★ und Max-Level bringen.`}</p>
      <div class="acts stick"><button class="btn" type="button" data-a="team">Team</button><button class="btn alt" type="button" data-a="x">Schließen</button></div>`,
      {team:()=>{closeModal();if(typeof goView==='function')goView('vTeam');else show('vTeam')}})}
  function init(){if(typeof document==='undefined')return;
    document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-aei]');if(!b||b.disabled)return;e.stopPropagation();if(typeof SFX!=='undefined')SFX.tap();aeInfo()},true)}
  return Object.freeze({get,set,state,perk,perkTxt,chips,hint,btn,aeInfo,init})})();
DFV.init();
