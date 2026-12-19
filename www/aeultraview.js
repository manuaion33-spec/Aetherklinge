/* Äther-Ultra-Bosse und Äther-Auren: Anzeige und Bedienung (Block 4, §123). Regeln in aeultra.js (AEU) und aeaura.js (AEAU), Zeichnen in aeaurafx.js.
   Einstieg: Knopf „✦ Ultra“ in der Turm-Ansicht (towerview.js, erst im Äther) und Zeile „Äther-Auren“ im Sternenstaub-Laden (meta.js openShop).
   Kein neues Spielstand-Feld: Siege und Auren als Schlüssel in save.twr.ae.k (AETH.migrate prüft sie), Tageslimit im Tageszähler (useDay 'aeu'),
   Sternenstaub wird über grant() abgebucht. Keine Bilder, kein Zwischenspeicher, nichts im Bild; gebaut wird nur beim Öffnen und nach einer Aktion.
   Fenster nutzen die vorhandenen Klassen des Ladens (.ilist.shx, shop.css), kein eigenes Stylesheet. */
const AEUV=(()=>{
  const E=s=>typeof esc==='function'?esc(s):String(s);
  const AE=()=>{const T=save.twr;if(typeof AETH!=='undefined')AETH.migrate(T);return T.ae};
  const best=()=>save.twr&&save.twr.best||0;
  const reached=()=>typeof AETH!=='undefined'&&best()>=AETH.CFG.from;   /* Äther erreicht: Knopf in der Turm-Ansicht */
  const used=()=>dayCount(AEU.CFG.dayK);
  const ic=n=>`<span class="shxi" aria-hidden="true">${n}</span>`;
  function row(a,k,dis,c,ti,sub,why,out){return`<button class="irow${out?' out':''}" type="button" data-a="${a}" data-k="${k}"${dis?' disabled':''} style="--rc:${c}">${ic('✦')}<span class="shxt"><b style="color:${c}">${E(ti)}</b><small>${sub}</small>${why?`<em class="shxw">${E(why)}</em>`:''}</span></button>`}
  /* ---- Ultra-Bosse ---- */
  function open(from){const ae=AE(),u=used(),R=AEU.rows(ae,best(),u),lv=AEU.lvOf(best()),left=Math.max(0,AEU.CFG.day-u);
    modal(`<h2>Äther-Ultra</h2><p class="sub">Die sechs Äther-Bosse in ihrer stärksten Form: Kreis X, Gegnerstufe <b class="nw">Lv ${fmt(lv)}</b>, Leben ×${String(AEU.CFG.hp).replace('.',',')}. Heute noch <b class="nw">${left}/${AEU.CFG.day}</b> Siege.</p>
      <div class="ilist shx">${R.map(r=>row('u',r.k,!r.can,r.c,'Ultra-'+r.n,E(r.tt)+(r.wins?` · ${fmt(r.wins)}× bezwungen`:r.open?' · Erstsieg: ✦ '+AEU.CFG.first.star+', ◆ Aufstiegskern, Äther-Aura':''),r.why,false)).join('')}</div>
      <div class="acts stick">${from==='hub'?'<button class="btn alt" data-a="hb" type="button">‹ Endgame</button>':''}<button class="btn alt" data-a="au" type="button">Äther-Auren</button><button class="btn alt" data-a="x" type="button" data-focus>Schließen</button></div>`,
      {u:b=>run(b.dataset.k),au:()=>auras('ultra'),hb:()=>{if(typeof EGV!=='undefined')EGV.hub()}})}
  function run(k){const ae=AE(),b=typeof AETH!=='undefined'&&AETH.get(k);if(!b||!AEU.open(ae,k)||used()>=AEU.CFG.day)return;
    const S=AEU.stage(k,best());if(!S)return;closeModal();
    const sd=customStage({L:S.L,lv:S.lv,el:S.el,kind:'aeultra',title:S.title,boss:true,back:'vTower',music:'boss',n:1,waves:S.waves,extra:{twF:S.rankF}});
    sd.ae=1;sd.aeK=k;sd.bannerT=S.title;sd.prs=typeof TOWER!=='undefined'?TOWER.press(S.F):null;   /* Turmdruck der Rekord-Etage (§114) */
    sd.win=R=>{useDay(AEU.CFG.dayK);const n=AEU.win(save.twr.ae,k),rw=AEU.reward(n===1,S.lv);R.star+=rw.star;R.gold+=rw.gold;if(rw.akern)R.akern=(R.akern||0)+rw.akern;
      R.lines.push(`<b style="color:${b.pal.c}">✦ Ultra-${E(b.n)} bezwungen${n>1?` · ${fmt(n)}×`:''}</b>`);
      if(n===1){const a=AEAU.byK(k);if(a)R.lines.push(`<b style="color:#ffe08a">Äther-Aura „${E(a.n)}“ im Sternenstaub-Laden freigeschaltet</b>`)}
      R.again=used()<AEU.CFG.day?()=>run(k):null;R.back='vTower'};
    sd.again=()=>run(k);startBattle(sd)}
  /* ---- Äther-Auren (kosmetisch) ---- */
  function auras(from){const ae=AE(),R=AEAU.rows(ae,save.star);
    modal(`<h2>Äther-Auren</h2><p class="sub">Rein kosmetisch: eine Aura am Boden hinter dem Helden, ohne Einfluss auf Werte oder Kampf. Jede öffnet sich mit dem ersten Sieg über ihren Ultra-Boss. Du hast <b class="nw" style="color:#fff">✦ ${fmt(save.star)}</b>.</p>
      <div class="ilist shx">${R.map(r=>row(r.own?'w':'b',r.k,r.own?false:!r.can,r.c,r.n,`${E('Aura von '+r.boss)} · <span class="shxc">${r.own?'anlegen':'✦ '+fmt(r.price)}</span>`,r.why,r.own)).join('')}</div>
      <div class="acts stick">${from==='ultra'?'<button class="btn alt" data-a="ul" type="button">‹ Ultra</button>':from==='hub'?'<button class="btn alt" data-a="hb" type="button">‹ Endgame</button>':from==='shop'?'<button class="btn alt" data-a="sh" type="button">‹ Laden</button>':''}<button class="btn alt" data-a="x" type="button" data-focus>Schließen</button></div>`,
      {b:b=>confirm(b.dataset.k,from),w:b=>wearSheet(b.dataset.k,from),ul:open,sh:()=>openShop(),hb:()=>{if(typeof EGV!=='undefined')EGV.hub()}})}
  function confirm(k,from){const a=AEAU.byK(k),c=AEAU.buy(AE(),k,save.star);if(!a||!c.ok)return auras(from);
    modal(`<h2>Kaufen?</h2><p class="sub">Äther-Aura „<b style="color:${a.c}">${E(a.n)}</b>“ für <b class="nw">✦ ${fmt(a.price)}</b>. Rein kosmetisch, danach kannst du sie jedem Helden im Team anlegen.</p>
      <div class="acts"><button class="btn" data-a="ok" type="button">Kaufen</button><button class="btn alt" data-a="no" type="button" data-focus>Zurück</button></div>`,
      {ok:()=>buy(k,from),no:()=>auras(from)})}
  function buy(k,from){const ae=AE(),c=AEAU.buy(ae,k,save.star);if(!c.ok)return auras(from);
    grant({gems:0,gold:0,star:-c.cost,book:0,ess:{},items:[],lines:[]});AEAU.apply(ae,c);store();if(typeof updGems==='function')updGems();if(typeof SFX!=='undefined')SFX.coin();wearSheet(k,from)}
  function wearSheet(k,from){const ae=AE(),a=AEAU.byK(k);if(!a||!AEAU.owned(ae,k))return auras(from);
    const ids=save.team.filter(id=>id!=null&&save.owned[id]&&HEROES[id]);
    modal(`<h2 style="color:${a.c}">${E(a.n)}</h2><p class="sub">Einem Helden im Team anlegen. Jeder Held trägt höchstens eine Äther-Aura; sie zeigt sich im Kampf und auf der Heldenseite.</p>
      <div class="ilist shx">${ids.length?ids.map(id=>{const h=HEROES[id],n=AEAU.on(ae,id),cur=AEAU.at(n),mine=cur&&cur.k===k;
        return`<button class="irow${mine?' out':''}" type="button" data-a="h" data-id="${id}" style="--rc:${a.c}">${tileImg(h)}<span class="shxt"><b>${E(h.name)}</b><small>${cur?'trägt '+E(cur.n):'keine Äther-Aura'}</small><em class="shxw">${mine?'Ablegen':'Anlegen'}</em></span></button>`}).join(''):'<p class="sub">Kein Held im Team.</p>'}</div>
      <div class="acts stick"><button class="btn alt" data-a="bk" type="button" data-focus>‹ Auren</button><button class="btn alt" data-a="x" type="button">Schließen</button></div>`,
      {h:b=>{const id=+b.dataset.id,cur=AEAU.on(ae,id),r=AEAU.wear(ae,id,AEAU.at(cur)&&AEAU.at(cur).k===k?0:a.i);if(AEAU.apply(ae,r)){store();if(det&&det.id===id)detAA=r.v;if(typeof detKick==='function')detKick()}wearSheet(k,from)},bk:()=>auras(from)});
    if(typeof lazyPortraits==='function')lazyPortraits($('sheet'))}
  /* Zeile im Sternenstaub-Laden: Zahl der gekauften Auren */
  function shopRow(){if(typeof AEAU==='undefined')return'';const ae=save.twr&&save.twr.ae,n=AEAU.AURAS.filter(a=>AEAU.owned(ae,a.k)).length,u=AEAU.AURAS.filter(a=>AEAU.unlocked(ae,a.k)).length;
    return`<div class="ilist"><button class="irow" type="button" data-a="aeau"><span><b>✦ Äther-Auren</b><small>${n}/${AEAU.AURAS.length} gekauft · ${u} freigeschaltet (Ultra-Bosse im Äther)</small></span></button></div>`}
  return Object.freeze({reached,open,run,auras,shopRow})})();
