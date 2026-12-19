/* Menü-Anzeige (Patch 4.25, CLAUDE.md §75): Schlachtenmeister-Details und Wochenfest-Fenster. Nur Anzeige und Bedienung.
   Regeln, Werte und Belohnungen kommen aus festdiff.js (FESTD) und runFestBoss (world3.js); hier wird nichts berechnet, was den Spielstand ändert. */
const MENUV=(()=>{
  /* Ressourcen mit Namen, Bestand und Hinweis. Reine Beschreibung, die Bestände liest get() erst beim Öffnen. */
  const R=Object.freeze([
    {k:'gems',n:'Juwelen',ic:'💎',get:()=>save.gems,h:'Zum Beschwören am Tor. Gibt es durch Erstsiege, Missionen, Login-Bonus, Arena und Weltboss-Siege.'},
    {k:'gold',n:'Gold',ic:'●',get:()=>save.gold,h:'Für Evolution, Fusion und Ausrüstung. Fällt in Kämpfen, in der Schatzkammer und im Dorf an.'},
    {k:'star',n:'Sternenstaub',ic:'✦',get:()=>save.star,h:'Im Sternenstaub-Laden gegen Helden deiner Wahl.'},
    {k:'books',n:'Kunstbücher',ic:'📖',get:()=>save.books,h:'Heben die Kunst eines Helden um +1 (bis Stufe 10). Einsatz auf der Heldenseite.'},
    {k:'dust',n:'Ausrüstungsstaub',ic:'◌',get:()=>save.dust,h:'Entsteht beim Zerlegen von Ausrüstung. Für Schmieden und Aufwerten.'},
    {k:'akern',n:'Aufstiegskerne',ic:'◆',get:()=>save.akern||0,h:'Für die Ränge über Stufe 14 (Aufstieg).'},
    {k:'tsp',n:'Turm-Splitter',ic:'◆',get:()=>(save.twr&&save.twr.tsp)||0,h:'Aus dem Endlosen Turm. Für das Aufwerten von Ausrüstung.'},
    {k:'kris',n:'Aetherkristalle',ic:'◇',get:()=>(save.bag&&save.bag.kris)||0,h:'Geben einem Helden sofort EP (das 2,5-Fache der nächsten Stufe).'}]);
  /* Essenzen: eine Zeile je Element, Name aus ESSN */
  const essRows=()=>ELS.map(e=>({k:'e_'+e,n:ESSN[e],c:ELEM[e].c,get:()=>save.ess[e],h:`Für die Evolution von Helden des Elements ${ELEM[e].n}. Aus Dungeons, Wächterprüfungen und dem Wochenfest.`}));
  const row=(r,cur)=>`<li class="rrow${cur===r.k?' cur':''}" data-rk="${r.k}"><span class="rn">${r.c?`<i class="edot" style="--ec:${r.c}"></i>`:`<i class="ri">${r.ic}</i>`}<b>${r.n}</b></span><em>${fmt(r.get())}</em><small>${r.h}</small></li>`;
  /* Schlachtenmeister: Titel, Teamstärke, Bestände; key hebt eine Zeile hervor, fromMenu zeigt „‹ Abenteuer“ */
  function openRes(key,fromMenu){
    const ess=essRows();
    modal(`<h2>${esc(save.title||'Beschwörer')}</h2><p class="sub">Teamstärke ${fmt(teamPower())} · ${Object.keys(save.owned).length} Helden · Stufe ${save.cleared}/${MAXST}</p>
      <ul class="resl">${R.map(r=>row(r,key)).join('')}</ul><h3 class="rh">Essenzen</h3><ul class="resl">${ess.map(r=>row(r,key)).join('')}</ul>
      <div class="acts stick">${fromMenu?'<button class="btn alt" data-a="back" type="button">‹ Abenteuer</button>':''}<button class="btn alt" data-a="x" type="button">Schließen</button></div>`,
      {back:()=>openSub('adv')});
    if(key&&key!=='all'){const c=document.querySelector('#sheet .rrow.cur');if(c)c.scrollIntoView({block:'center'})}}
  /* Wochenfest: alle fünf Schwierigkeiten mit Gegnerstufe, Belohnung und Freischaltung */
  function openFest(){
    const fe=festEl(),E=ELEM[fe],w=wkNo3(),f=save.fest&&save.fest.w===w?save.fest:null,done=!!(f&&f.done),days=7-((dayNo3()+3)%7),B=lvBase(),A={};
    const rows=FESTD.list.map((D,i)=>{const L=Math.round(FESTD.L(i,B)),open=FESTD.open(i,save.cleared),F=FESTD.first(i),Ag=FESTD.again(i,FESTD.L(i,B)),bn=FESTD.bonus(i),gotB=!!(f&&f.x&&f.x[i]);
      const rw=done?`Wiederholung: Gold ${fmt(Math.round(Ag.gold))}, ${Ag.ess} Essenz`:`Erstsieg: ${F.gems} Juwelen, ${F.star} Sternenstaub, ${F.ess} Essenz, Ausrüstung, Talisman`;
      const bonus=bn?`<small class="fb${gotB?' got':''}">${gotB?'✓ ':''}Wochenbonus: ${bn.gems} Juwelen, ${bn.star} Sternenstaub, ${bn.ess} Essenz, Ausrüstung Stufe ${bn.itemR}</small>`:'';
      const aeNo=open&&D.ae&&!aeState().ok,pk=typeof DFV!=='undefined'?DFV.perkTxt(D.t,'fest'):'',tc=typeof DIFF!=='undefined'?DIFF.tier(D.t).c:'#fff';
      A['go'+i]=()=>{if(open){closeModal();runFestBoss(i)}};A['ae'+i]=()=>DFV.aeInfo();
      const sb=!open?UIA.bdg('lock','Gesperrt'):aeNo?UIA.bdg('lock','Voraussetzung'):done?UIA.bdg('done','Wiederholung'):UIA.bdg('new','Erstsieg offen');   /* UI-Paket B Teil 4 (§102) */
      return`<li class="frow${open&&!aeNo?' go':' lock'}${D.ae?' ae':''}" style="--tc:${tc}"><div class="fh"><b>${D.n}</b><span>Gegnerstufe ${L}</span></div><div class="fst">${sb}${bn&&open&&!aeNo&&!gotB?UIA.bdg('bon','Wochenbonus offen'):''}</div><small>${rw}</small>${bonus}${pk?`<small class="fg">Grad-Bonus: ${pk}</small>`:''}${D.ae?`<small class="fg">✦ Nur mit ${DIFF.AE.er}★ auf Max-Level</small>`:''}
        ${aeNo?`<button class="btn sm alt" data-a="ae${i}" type="button">Voraussetzung</button>`:`<button class="btn sm${i?' alt':''}" data-a="go${i}" type="button"${open?'':' disabled'}>${open?'Kämpfen':'🔒 ab Stufe '+D.need}</button>`}</li>`}).join('');
    A.back=()=>openSub('adv');
    modal(`<h2>Wochenfest</h2><p class="sub">${E.n}woche · noch ${days} Tag${days>1?'e':''} · Wirbel-Tore mit ${E.n}: Belohnungen ×1,25 (nicht mit Tagesfokus)</p>
      <ul class="fest">${rows}</ul><p class="sub fnote">${done?'Die Wochenbelohnung ist geholt.':'Der erste Sieg der Woche bringt die Wochenbelohnung.'} Extrem und Ultra schalten mit deinem Story-Fortschritt frei, Äther mit einem Team aus 20★-Helden auf Max-Level.</p>
      <div class="acts stick"><button class="btn alt" data-a="back" type="button">‹ Abenteuer</button><button class="btn alt" data-a="x" type="button">Schließen</button></div>`,A)}
  /* Antippen der Ressourcen in der Übersicht */
  function init(){const t=document.getElementById('advTop');if(t)t.addEventListener('click',e=>{const s=e.target.closest('[data-res]');if(!s)return;SFX.tap();openRes(s.dataset.res)})}
  return Object.freeze({openRes,openFest,init,R});
})();
const openRes=MENUV.openRes,openFest=MENUV.openFest;
if(typeof document!=='undefined')MENUV.init();
