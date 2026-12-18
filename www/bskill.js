/* Boss-Fähigkeiten (Patch 4.34). Reine Regeln: kein DOM, kein Zeichnen, kein Spielstand, kein Math.random (Zufall kommt als Zahl herein).
   Ausführung und Effekte: game.js (bossSkill, bossPhase). Neue Bosse tragen sich nur hier ein (BYTYPE), nicht im Kampfcode.
   Zustand liegt nur am Kampf-Gegner (f.skN, f.ph, f.phQ), nie im Spielstand. */
const BSKL=(()=>{
  const F=Object.freeze;
  const CFG=F({
    chance:.30,          /* Fähigkeit statt Normalangriff (Anteil), bisher fest 30 % */
    chanceRage:.40,      /* ab der Wut, bisher fest 40 % */
    bonus2x:.12,         /* Zuschlag bei 2× Tempo: weniger Züge je Sekunde, also öfter Fähigkeiten */
    phases:F([.75,.5,.25]),  /* Phasen-Angriff beim Unterschreiten dieser Lebensanteile (je einmal) */
    phaseMul:1.1,        /* Wucht des Phasen-Angriffs auf alle Helden */
    phaseDrain:.2,       /* Anteil der Kunstleiste, den der Phasen-Angriff nimmt */
    holdMs:260,          /* Lesezeit in Echtzeit je Tempo-Stufe über 1× (Fähigkeit bleibt lesbar, ohne den Fluss zu bremsen) */
    minGauge:10          /* Ätherentzug nimmt mindestens so viel */
  });
  /* fx = Name der vorhandenen Bild-Wirkung (bossSkill in game.js), tg = Ziele, st/stT = Zustand und Dauer, drain = Kunstleiste */
  const SK=F({
    cleave:F({n:'Kreuzhieb',mul:1.25,tg:'two',fx:'blades',st:'blut',stT:2,big:1.5}),
    sunder:F({n:'Schädelspalter',mul:1.9,tg:'weak',fx:'blades',big:2}),
    drain:F({n:'Ätherentzug',mul:.7,tg:'all',fx:'tide',drain:.25}),
    /* Äther-Riege ab Etage 6000 (Patch 4.40, aether.js): je Boss eine Kennfähigkeit, nur Bild-Wirkungen ohne eigene Nebenwirkung */
    ae_weave:F({n:'Rissfaden',mul:1.2,tg:'two',fx:'blades',st:'brk',stT:2,big:1.5}),
    ae_forge:F({n:'Sternenschmiede',mul:.85,tg:'all',fx:'meteor',st:'brand',stT:1}),
    ae_void:F({n:'Leerensog',mul:.75,tg:'all',fx:'tide',drain:.15}),
    ae_time:F({n:'Zeitenschnitt',mul:1.35,tg:'two',fx:'blades',big:1.6}),
    ae_storm:F({n:'Himmelsspalt',mul:.9,tg:'all',fx:'breath',st:'blut',stT:1}),
    ae_edict:F({n:'Ätherdekret',mul:1,tg:'all',fx:'quake',st:'brk',stT:1})
  });
  /* 'sig' = die bisherige Kennfähigkeit des Typs (BSK in game.js). Reihum, ohne Zufall. */
  const GEN=F(['cleave','sunder','drain']);
  const BYTYPE=F({
    golem:F(['sig','sunder']),titan:F(['sig','cleave']),drache:F(['sig','sunder']),hydra:F(['sig','drain']),
    ritter:F(['sig','cleave']),daemon:F(['sig','drain']),kraken:F(['sig','cleave']),
    /* die sechs Namens-Bosse: bereit zum Eintragen, sobald sie ins Spiel kommen */
    vaelgor:F(['cleave','sunder']),nyxara:F(['drain','cleave']),korvak:F(['sunder','cleave']),
    thalor:F(['drain','sunder']),malakor:F(['cleave','drain']),azraelon:F(['sunder','drain']),
    /* Äther-Riege (aether.js): Kennfähigkeit zuerst, dann eine allgemeine; der Kaiser hat drei */
    ae_ilvarys:F(['ae_weave','drain']),ae_kosmarr:F(['ae_forge','sunder']),ae_umbrael:F(['ae_void','cleave']),
    ae_chronyx:F(['ae_time','sunder']),ae_zephiraal:F(['ae_storm','cleave']),ae_solvarion:F(['ae_edict','drain','sunder'])
  });
  const PHN=F(['Zorn','Raserei','Letzter Atem']);
  const pool=t=>BYTYPE[t]||GEN;
  const has=()=>true;                                      /* jeder Boss hat Fähigkeiten (Rückfall: GEN) */
  const pick=(t,n)=>{const p=pool(t);return p[((n|0)%p.length+p.length)%p.length]};
  const chance=(rage,spd)=>(rage?CFG.chanceRage:CFG.chance)+(spd>1?CFG.bonus2x:0);
  const hold=spd=>spd>1?Math.round(CFG.holdMs*(spd-1)):0;
  /* Welche Phase wurde neu unterschritten? -1 = keine. mask = schon ausgelöste Phasen (Bits). */
  const crossed=(hp,mhp,mask)=>{if(!(mhp>0)||!(hp>0))return -1;const a=hp/mhp;
    for(let i=0;i<CFG.phases.length;i++)if(a<=CFG.phases[i]&&!((mask|0)>>i&1))return i;return -1};
  /* Ziele als Plätze (Index in der Heldenliste), nur Lebende. r = Zufall 0..1 von außen. */
  const targets=(tg,hs,r)=>{const o=[];for(let i=0;i<hs.length;i++)if(!hs[i].dead)o.push(i);
    if(tg==='all'||o.length<=1)return o;
    if(tg==='weak'){let b=o[0],bv=2;for(const i of o){const v=hs[i].mhp>0?hs[i].hp/hs[i].mhp:1;if(v<bv){bv=v;b=i}}return [b]}
    const a=Math.min(o.length-1,Math.floor((r>=0&&r<1?r:0)*o.length)),b2=(a+1)%o.length;return [o[a],o[b2]]};
  /* Telegraphing (Patch 4.63, §114): Text für die angekündigte Fähigkeit, dieselbe Wahl wie pick() beim Ausführen. sig = [Name, Bild-Wirkung] der Kennfähigkeit. */
  const TGN=F({all:'alle',two:'2 Ziele',weak:'Schwächster'});
  const tele=(t,n,sig)=>{const k=pick(t,n),d=k==='sig'?null:SK[k],nm=d?d.n:sig?sig[0]:'Fähigkeit';return '✦ '+nm+' · '+(d?TGN[d.tg]||'':'alle')};
  const drain=(g,k)=>{g=g>0?g:0;return Math.max(0,g-Math.max(CFG.minGauge,Math.round(g*(k||CFG.phaseDrain))))};
  return F({CFG,SK,GEN,BYTYPE,PHN,TGN,pool,has,pick,tele,chance,hold,crossed,targets,drain});
})();
