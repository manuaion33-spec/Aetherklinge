/* Helden-Roster (ab Patch 0.22): 4 Helden je Rolle; seit Patch 4.44 sind es 10 Rollen (Abyss-Magier als 10.), seit 4.57 46 Helden (2er-Packs, §108). Reine Daten + Regeln, kein DOM, kein Zeichnen.
   Lädt nach modes.js: alle alten Helden (0–1068) sind dann erzeugt. Daraus entsteht einmal die Umwandlungs-Tabelle für alte Spielstände
   (alte id → neue id), danach wird HEROES durch die 24 ersetzt (ids 0–23). Jeder Held kann auf jeder Stufe 1–14 gezogen werden (r = 1, ev = Stufe − 1).
   Fähigkeiten sind Bausteine aus abilities.js (Muster, Twists, Passiv, Anführer), registriert über ABIL.setSpec. Neuer Held = Eintrag in DEF. */
const RST=(()=>{
  /* ── Rollen: Reihenfolge = Gruppen-Index (ids 4·g … 4·g+3) ── */
  const GROUPS=Object.freeze([
    {k:'tank',n:'Krieger (Tank)',kurz:'Tank',role:'tank',ws:['schild'],d:'Schwert und Schild'},
    {k:'krieger',n:'Krieger (DPS)',kurz:'Krieger',role:'atk',ws:['grossschwert','axt'],d:'Breitschwert & Axt'},
    {k:'schuetze',n:'Astral-Bogenschütze',kurz:'Schütze',role:'bal',ws:['bogen','armbrust'],d:'Bogen & Armbrust'},
    {k:'magier',n:'Magier (DPS)',kurz:'Magier',role:'mag',ws:['stab'],d:'Zauberstab'},
    {k:'assassine',n:'Assassine (DPS)',kurz:'Assassine',role:'spd',ws:['dolche'],d:'Dolch'},
    {k:'hexenmeister',n:'Hexenmeister (Flüche & DoTs)',kurz:'Hexenmeister',role:'hex',ws:['buch'],d:'Zauberbuch'},
    {k:'alchemist',n:'Alchemist (Mixturen)',kurz:'Alchemist',role:'alc',ws:['flasche'],d:'Katalysator-Gürtel'},
    {k:'fluchweber',n:'Fluchweber (Puppenspieler)',kurz:'Fluchweber',role:'flu',ws:['puppenstab'],d:'Puppenstab'},
    {k:'berserker',n:'Berserker (Blutrausch)',kurz:'Berserker',role:'ber',ws:['doppelaxt'],d:'Doppeläxte'},
    {k:'abyss',n:'Abyss-Magier (Raumrisse)',kurz:'Abyss',role:'aby',ws:['rissfokus'],d:'Riss-Fokus'}].map(Object.freeze));
  const ROLE_OF=Object.fromEntries(GROUPS.map(g=>[g.role,g]));
  /* Klassen-Schlüssel (GROUPS[].k) → Index. Die Klasse eines Helden steht ab dem Vor-Patch 4.56 als Feld g im DEF-Eintrag (§107), nie mehr aus der id (id>>2). */
  const GK=Object.freeze(GROUPS.reduce((o,g,i)=>(o[g.k]=i,o),Object.create(null)));
  /* Grundwerte auf Stufe 1 je Rolle (HP, ANG, VER, Krit). Stufe 1–14 wächst über grow(ev). */
  const BASE={tank:[640,52,48,.08],atk:[470,82,26,.12],bal:[450,76,26,.16],mag:[400,90,20,.12],spd:[420,80,22,.25],hex:[430,86,22,.12],alc:[460,74,28,.12],flu:[430,84,24,.12],ber:[520,88,26,.12],aby:[410,92,20,.14]};
  const SC=Object.freeze({from:1,per:.04,max:1.52});   /* Anführer-Skalierung: Stufe 1 = ×1, Stufe 14 = ×1,52 */
  const L=(stat,v,to,ifc)=>{const b={t:'aura',stat,v,to:to||null,sc:SC};if(ifc)b.if=ifc;return b};

  /* ── Die Roster-Helden (heute 46). g = Klasse (Schlüssel aus GROUPS, Pflicht), cat = Kategorie (nur für Helden außerhalb des Tors, z. B. 'turm'; reguläre Helden haben KEIN cat), f = Schwerpunkt (Anzeige), t = Kunstart, pat = Muster aus ABIL.PAT, bonus/extra = Twists, pas = Passiv (Rundenende), lead = Anführer. ── */
  const DEF=[  /* id = Position in DEF. Die ersten 24 folgen dem Bogen raw_assets/heroes_sheet_24.png (hero_01 … hero_24), danach je Klasse angehängt. Die Klasse kommt aus g, nicht aus der Position. */
    /* Zeile 1: Krieger (Tank) – Schwert und Schild */
    {n:'Isgrim',g:'tank',epi:'der Frostwall',el:'frost',w:'schild',f:'Konter',t:'guard',pat:'Gegenwehr',an:'Eiskonter',
      bonus:[{if:{foesN:{gte:3}},k:.3}],extra:[{op:'status',k:'frier',n:1,to:'foeT',if:{weak:true}}],pas:[{op:'fx',stat:'def',v:10,n:1,to:'self',stack:{mode:'refresh',max:1}}],
      lead:[L('taken',-8),L('eva',5),L('def',12,{el:'frost'})],look:['#f3cba6','#c0c4cf','spike','#3fb6d8','silver','winghelm']},
    {n:'Brann',g:'tank',epi:'der Glutwall',el:'glut',w:'schild',f:'Dauerschild',t:'guard',pat:'Felsenwall',an:'Glutwall',
      bonus:[{if:{hpLt:.5},k:.4}],extra:[{op:'fx',stat:'def',v:20,n:2,to:'team',stack:{mode:'refresh',max:1}}],pas:[{op:'heal',base:.03,to:'self'}],
      lead:[L('hp',14),L('def',14,{role:'tank'})],look:['#d39b6e','#6b4424','short','#8a5a2a','dark','helm']},
    {n:'Gorm',g:'tank',epi:'der Steinhüter',el:'erde',w:'schild',f:'Schutz + Heilung',t:'guard',pat:'Bollwerk',an:'Wurzelwall',
      bonus:[{if:{allyLow:.4},k:.3}],extra:[{op:'heal',base:.08,to:'allyLow',if:{allyLow:.5}}],pas:[{op:'heal',base:.03,to:'allyLow'}],
      lead:[L('regen',3),L('hp',10,{el:'erde'})],look:['#eebc94','#2f6fd6','tail','#2b4d7a','silver','none']},
    {n:'Solenne',g:'tank',epi:'Sonnenschild',el:'licht',w:'schild',f:'Rüstungsbruch',t:'guard',pat:'Schildbruch',an:'Sonnenbruch',
      bonus:[{if:{boss:true},k:.5}],extra:[{op:'status',k:'brk',n:3,to:'foeT',if:{boss:true}}],pas:[{op:'gauge',v:5,to:'team'}],
      lead:[L('def',12),L('atk',10,{role:'atk'})],look:['#f6d6b8','#f2c230','long','#e8c46a','gold','none']},
    /* Zeile 2: Krieger (DPS) – Breitschwert & Axt */
    {n:'Thorvald',g:'krieger',epi:'Sturmspalter',el:'sturm',w:'axt',f:'Kettenschlag',t:'single',pat:'Kettenblitz',an:'Donnerspalter',
      bonus:[{if:{chain:{gte:4}},k:.4}],extra:[{op:'gauge',v:15,to:'self',if:{chain:{gte:4}}}],pas:[{op:'gauge',v:6,to:'self'}],
      lead:[L('gauge',10),L('crit',6,{el:'sturm'})],look:['#d39b6e','#f4ecd2','spike','#c0c4cf','silver','horns']},
    {n:'Morrek',g:'krieger',epi:'der Mondhenker',el:'schatten',w:'grossschwert',f:'Hinrichtung',t:'single',pat:'Hinrichtung',an:'Mondhenker',
      bonus:[{if:{tHpLt:.3},k:.5}],extra:[{op:'fx',stat:'crit',v:15,n:2,to:'self',stack:{mode:'refresh',max:1}}],pas:[{op:'fx',stat:'crit',v:5,n:1,to:'self',stack:{mode:'add',max:3}}],
      lead:[L('crit',6),L('dmg',10,{role:'spd'})],look:['#a8704a','#1d1a24','long','#2a2238','dark','hood']},
    {n:'Kael',g:'krieger',epi:'der Glutbrecher',el:'glut',w:'axt',f:'Nachbar-Schaden',t:'single',pat:'Kreuzschlag',an:'Glutspalter',
      bonus:[{if:{foeSt:'brand'},k:.4}],extra:[{op:'status',k:'brand',n:2,to:'foeAdj'}],pas:[{op:'fx',stat:'atk',v:6,n:1,to:'self',stack:{mode:'add',max:3}}],
      lead:[L('atk',12),L('atk',12,{role:'atk'})],look:['#eebc94','#d8431c','wild','#7a2b2b','dark','none']},
    {n:'Sylvar',g:'krieger',epi:'die Windklinge',el:'hain',w:'grossschwert',f:'Risiko (HP-Einsatz)',t:'aoe',pat:'Blutsturm',an:'Blattsturm',
      bonus:[{if:{hpGt:.6},k:.3}],extra:[{op:'status',k:'gift',n:2,to:'foeAll'}],pas:[{op:'heal',base:.04,to:'self'}],
      lead:[L('dmg',8),L('hp',12,{el:'hain'})],look:['#6e452b','#2fa67a','short','#5a3d2a','dark','helm']},
    /* Zeile 3: Astral-Bogenschütze – Bogen & Armbrust */
    {n:'Astraea',g:'schuetze',epi:'Sternenschützin',el:'aether',w:'bogen',f:'Treffer auf alle + Leiste',t:'multi',pat:'Wirbelsturm',an:'Sternenregen',
      bonus:[{if:{foesN:{gte:3}},k:.25}],extra:[{op:'gauge',v:10,to:'team'}],pas:[{op:'gauge',v:4,to:'team'}],
      lead:[L('gauge',8),L('atk',14,{art:'multi'})],look:['#f6d6b8','#7d3cc8','long','#9a68ff','gold','none']},
    {n:'Zephyr',g:'schuetze',epi:'Donnerbolzen',el:'sturm',w:'armbrust',f:'Rüstung durchschlagen',t:'single',pat:'Schwachstelle',an:'Blitzbolzen',
      bonus:[{if:{foeAnySt:true},k:.3}],extra:[{op:'status',k:'lahm',n:1,to:'foeLow'}],pas:[{op:'gauge',v:7,to:'self'}],
      lead:[L('start',20),L('gauge',8,{role:'bal'})],look:['#eebc94','#3fb6d8','spike','#c0c4cf','silver','winghelm']},
    {n:'Frija',g:'schuetze',epi:'Eisschützin',el:'frost',w:'bogen',f:'Boss-Jäger',t:'multi',pat:'Stoßtrupp',an:'Eissalve',
      bonus:[{if:{boss:true},k:.4}],extra:[{op:'fx',stat:'atk',v:12,n:2,to:'self',stack:{mode:'refresh',max:1},if:{boss:true}}],pas:[{op:'fx',stat:'dmg',v:5,n:1,to:'self',stack:{mode:'add',max:3}}],
      lead:[L('def',8),L('dmg',12,{el:'frost'})],look:['#f6d6b8','#f2c230','short','#e8c46a','gold','helm']},
    {n:'Lyria',g:'schuetze',epi:'Waldfalke',el:'hain',w:'bogen',f:'Jagd auf das schwächste Ziel',t:'multi',pat:'Jagdschwarm',an:'Falkenschwarm',
      bonus:[{if:{tHpLt:.5},k:.35}],extra:[{op:'status',k:'gift',n:2,to:'foeLow'}],pas:[{op:'fx',stat:'crit',v:5,n:1,to:'self',stack:{mode:'refresh',max:1}}],
      lead:[L('crit',5),L('atk',12,{role:'bal'})],look:['#f3cba6','#2fa67a','tail','#2fa67a','silver','hood']},
    /* Zeile 4: Magier (DPS) – Zauberstab */
    {n:'Nivara',g:'magier',epi:'Wasserwirkerin',el:'flut',w:'stab',f:'Kontrolle (Lähmung)',t:'aoe',pat:'Sogwelle',an:'Gezeitensog',
      bonus:[{if:{foeAnySt:true},k:.25}],extra:[{op:'status',k:'lahm',n:1,to:'foeT',if:{foesN:{lte:2}}}],pas:[{op:'gauge',v:5,to:'self'}],
      lead:[L('gauge',12,{role:'mag'}),L('def',8)],look:['#f6d6b8','#c0c4cf','long','#3fb6d8','silver','hood']},
    {n:'Pyra',g:'magier',epi:'Flammenmeisterin',el:'glut',w:'stab',f:'Flächenbrand',t:'aoe',pat:'Bebenwelle',an:'Feuersturm',
      bonus:[{if:{foeSt:'brand'},k:.35}],extra:[],pas:[{op:'fx',stat:'atk',v:5,n:1,to:'self',stack:{mode:'add',max:3}}],
      lead:[L('atk',8),L('atk',16,{el:'glut'})],look:['#f3cba6','#d8431c','twin','#d98b2b','gold','none']},
    {n:'Solon',g:'magier',epi:'Sonnenweber',el:'licht',w:'stab',f:'Tempo für das Team',t:'single',pat:'Durchbruch',an:'Sonnenbruch',
      bonus:[{if:{turn:{gte:3}},k:.3}],extra:[{op:'gauge',v:20,to:'team'}],pas:[{op:'gauge',v:8,to:'self'}],
      lead:[L('gauge',14),L('crit',4),L('atk',15,{el:'licht'})],look:['#d39b6e','#f4ecd2','short','#c0c4cf','gold','none']},
    {n:'Orpheon',g:'magier',epi:'Leerenrufer',el:'schatten',w:'stab',f:'Flanken-Nuker',t:'aoe',pat:'Flankensturm',an:'Leerenflanke',
      bonus:[{if:{er:{gte:10}},k:.4}],extra:[{op:'status',k:'fluch',n:2,to:'foeFlank'}],pas:[{op:'fx',stat:'crit',v:4,n:1,to:'self',stack:{mode:'add',max:3}}],
      lead:[L('crit',5),L('dmg',12,{art:'aoe'})],look:['#eebc94','#9a68ff','wild','#4a4a6a','dark','none']},
    /* Zeile 5: Assassine (DPS) – Dolch */
    {n:'Nyx',g:'assassine',epi:'Nachtklinge',el:'schatten',w:'dolche',f:'Krit-Kombo',t:'multi',pat:'Klingenreigen',an:'Nachtreigen',
      bonus:[{if:{tHpLt:.4},k:.4}],extra:[],pas:[{op:'fx',stat:'crit',v:6,n:1,to:'self',stack:{mode:'add',max:3}}],
      lead:[L('eva',6),L('crit',10,{role:'spd'})],look:['#f3cba6','#1d1a24','tail','#2a2238','dark','hood']},
    {n:'Vespera',g:'assassine',epi:'Giftdorn',el:'seuche',w:'dolche',f:'Gift und Seuche',t:'multi',pat:'Klingenhagel',an:'Giftreigen',
      bonus:[{if:{foeSt:'seuche'},k:.45}],extra:[{op:'status',k:'seuche',n:3,to:'foeT'}],pas:[{op:'status',k:'gift',n:1,to:'foeRand'}],
      lead:[L('atk',8),L('dmg',12,{el:'seuche'})],look:['#a8704a','#2fa67a','bun','#5a3d2a','dark','hood']},
    {n:'Kirin',g:'assassine',epi:'Blitzschatten',el:'sturm',w:'dolche',f:'Tempo-Kette',t:'multi',pat:'Stoßtrupp',an:'Blitzsturm',
      bonus:[{if:{chain:{gte:3}},k:.3}],extra:[{op:'gauge',v:15,to:'self'}],pas:[{op:'gauge',v:6,to:'team'}],
      lead:[L('start',25),L('atk',8,{role:'spd'})],look:['#eebc94','#46c463','short','#2fa67a','silver','none']},
    {n:'Tempra',g:'assassine',epi:'Sekundenklinge',el:'zeit',w:'dolche',f:'Zugleiste',t:'multi',pat:'Wirbelsturm',an:'Sekundentanz',
      bonus:[{if:{turn:{lte:2}},k:.35}],extra:[{op:'gauge',v:20,to:'self'}],pas:[{op:'gauge',v:10,to:'self'}],
      lead:[L('gauge',10,{role:'spd'}),L('eva',5)],look:['#f6d6b8','#e46aa6','twin','#c0c4cf','silver','winghelm']},
    /* Zeile 6: Hexenmeister (Patch 4.7, Fluch-Stapel): legen mit jeder Kunst und jedem Rundenende Fluch-Stapel (op:'curse', Deckel POW.curse.cap) auf die Gegner;
       Gift, Brand und Seuche wirken auf verfluchten Zielen je Stapel stärker (ABIL.curseMul im DoT-Tick). Die DoTs legen die Helden selbst (extra), der Fluchweber bleibt davon getrennt (st.fluch ohne Stapel). Sprites und Zauberbuch unverändert (hero_21–24). */
    {n:'Selene',g:'hexenmeister',epi:'Gezeitenhexe',el:'flut',w:'buch',f:'Seuche + Fluch-Stapel',t:'single',pat:'Seelenfäule',an:'Gezeitenfluch',
      bonus:[{if:{cursedN:{gte:2}},k:.4}],extra:[{op:'status',k:'seuche',n:3,to:'foeT'}],pas:[{op:'curse',n:1,to:'foeFront'}],
      ult:{bonus:[{if:{cursedN:{gte:3}},k:.6},{if:{cursedN:{gte:1}},k:.3}],curse:1},
      lead:[L('dmg',10),L('atk',12,{role:'hex'}),L('hp',10,{el:'flut'})],look:['#f3cba6','#3fb6d8','long','#2b4d7a','silver','none']},
    {n:'Gaia',g:'hexenmeister',epi:'Waldseherin',el:'hain',w:'buch',f:'Gift + Fluch-Stapel',t:'multi',pat:'Dornenfluch',an:'Dornenhain',
      bonus:[{if:{cursedN:{gte:2}},k:.35},{if:{foesN:{gte:3}},k:.2}],extra:[{op:'status',k:'gift',n:3,to:'foeLow'}],pas:[{op:'curse',n:1,to:'foeLow'}],
      ult:{bonus:[{if:{cursedN:{gte:3}},k:.55},{if:{foeSt:'gift'},k:.3}],curse:1},
      lead:[L('def',10),L('dmg',12,{role:'hex'}),L('hp',10,{el:'hain'})],look:['#d39b6e','#6b4424','bun','#8a5a2a','gold','hood']},
    {n:'Aurelia',g:'hexenmeister',epi:'Lichtbeschwörerin',el:'licht',w:'buch',f:'Brand + Fluch-Stapel',t:'aoe',pat:'Strafbrand',an:'Sonnenurteil',
      bonus:[{if:{cursedN:{gte:2}},k:.4},{if:{foesN:{gte:3}},k:.2}],extra:[{op:'status',k:'brand',n:3,to:'foeAll'}],pas:[{op:'curse',n:1,to:'foeFront'}],
      ult:{bonus:[{if:{cursedN:{gte:3}},k:.6},{if:{foeSt:'brand'},k:.3}],curse:1},
      lead:[L('crit',6),L('atk',12,{role:'hex'}),L('atk',10,{el:'licht'})],look:['#f6d6b8','#f4ecd2','long','#e8c46a','gold','none']},
    {n:'Morvane',g:'hexenmeister',epi:'die Seelenlaterne',el:'aether',w:'buch',f:'Gift + 3 Fluch-Stapel',t:'single',pat:'Seelenernte',an:'Laternenfluch',
      bonus:[{if:{cursedN:{gte:3}},k:.5},{if:{boss:true},k:.3}],extra:[{op:'status',k:'gift',n:3,to:'foeT'}],pas:[{op:'curse',n:1,to:'foeHigh'}],
      ult:{bonus:[{if:{cursedN:{gte:3}},k:.6},{if:{cursedN:{gte:1}},k:.3}],curse:2},
      lead:[L('gauge',10),L('dmg',12,{role:'hex'}),L('atk',8,{el:'aether'})],look:['#a8704a','#7d3cc8','wild','#2a2238','dark','hood']},
    /* Zeile 7: Alchemist – Katalysator-Gürtel (Phiolen) und Destillierkolben mit Druckdüse. Sprites hero_25–28 aus tools/alchemist.py (Basis: vorhandene Helden-Bilder). */
    {n:'Vesna',g:'alchemist',epi:'die Glutbrauerin',el:'glut',w:'flasche',f:'Brandmischung',t:'aoe',pat:'Brandmischung',an:'Brandsatz',
      bonus:[{if:{foesN:{gte:3}},k:.3}],extra:[{op:'fx',stat:'atk',v:12,n:2,to:'self',stack:{mode:'refresh',max:1}}],pas:[{op:'status',k:'brand',n:1,to:'foeLow'}],
      lead:[L('dmg',10),L('atk',12,{role:'alc'}),L('atk',10,{el:'glut'})],look:['#eebc94','#d8431c','wild','#c0c4cf','gold','none']},
    {n:'Maris',g:'alchemist',epi:'die Gezeitenmischerin',el:'flut',w:'flasche',f:'Heiltrank + Regeneration',t:'heal',pat:'Lebenselixier',an:'Elixier',
      bonus:[{if:{allyLow:.4},k:.3}],extra:[{op:'shield',n:1}],pas:[{op:'heal',base:.02,to:'team'}],
      lead:[L('regen',3),L('hp',10,{role:'alc'}),L('hp',10,{el:'flut'})],look:['#f6d6b8','#3fb6d8','long','#c0c4cf','silver','none']},
    {n:'Orlok',g:'alchemist',epi:'der Seuchenbrenner',el:'seuche',w:'flasche',f:'Säure + Gift',t:'single',pat:'Ätzsäure',an:'Ätzguss',
      bonus:[{if:{boss:true},k:.4},{if:{tHpLt:.5},k:.3}],extra:[],pas:[{op:'status',k:'gift',n:1,to:'foeFront'}],
      lead:[L('crit',6),L('dmg',12,{role:'alc'}),L('dmg',10,{el:'seuche'})],look:['#a8704a','#2fa67a','short','#2a2238','dark','hood']},
    {n:'Iridia',g:'alchemist',epi:'die Katalysatorin',el:'aether',w:'flasche',f:'Team-Buffs',t:'buff',pat:'Katalysator',an:'Katalysator',
      bonus:[],extra:[{op:'status',k:'aeth',n:2,to:'foeT'}],pas:[{op:'gauge',v:6,to:'team'}],
      lead:[L('gauge',10),L('start',15,{role:'alc'}),L('atk',8,{el:'aether'})],look:['#f6d6b8','#7d3cc8','long','#e46aa6','silver','none']},
    /* Zeile 8: Fluchweber – Puppenstab mit Begleiter-Puppe. Sprites hero_29–32 aus tools/fluchweber.py: ÜBERGANGSLÖSUNG (abgeleitet aus vorhandenen Helden-Bildern), bis eigene Bilder vorliegen. Muster steht in abilities.js (PATX); der Ultra-Bonus gegen Verfluchte steht hier als ult. */
    {n:'Sibylla',g:'fluchweber',epi:'die Fadenzieherin',el:'schatten',w:'puppenstab',f:'Flächenfluch',t:'aoe',pat:'Fluchwelle',an:'Fluchwelle',
      bonus:[{if:{foeSt:'fluch'},k:.35},{if:{foesN:{gte:3}},k:.2}],extra:[{op:'fx',stat:'atk',v:10,n:2,to:'self',stack:{mode:'refresh',max:1}}],pas:[{op:'status',k:'fluch',n:1,to:'foeFront'}],
      ult:{bonus:[{if:{foeSt:'fluch'},k:.5}]},
      lead:[L('dmg',10),L('atk',12,{role:'flu'}),L('atk',10,{el:'schatten'})],look:['#d9b8c8','#6a2aa0','long','#2a2238','dark','hood']},
    {n:'Tamsin',g:'fluchweber',epi:'die Nadelhexe',el:'seuche',w:'puppenstab',f:'Fadenstiche + Gift',t:'multi',pat:'Fadenhagel',an:'Fadenhagel',
      bonus:[{if:{foeSt:'gift'},k:.4},{if:{tHpLt:.5},k:.3}],extra:[],pas:[{op:'status',k:'gift',n:1,to:'foeLow'}],
      ult:{bonus:[{if:{foeSt:'gift'},k:.4},{if:{foeSt:'fluch'},k:.3}]},
      lead:[L('crit',6),L('dmg',12,{role:'flu'}),L('dmg',10,{el:'seuche'})],look:['#a8c890','#2fa67a','short','#3a5a2a','dark','hood']},
    {n:'Kalder',g:'fluchweber',epi:'der Frostschnitzer',el:'frost',w:'puppenstab',f:'Verderben',t:'single',pat:'Verderben',an:'Verderben',
      bonus:[{if:{foeSt:'fluch'},k:.5},{if:{boss:true},k:.3}],extra:[{op:'status',k:'frier',n:2,to:'foeT'}],pas:[{op:'status',k:'frier',n:1,to:'foeFront'}],
      ult:{bonus:[{if:{foeSt:'fluch'},k:.6}]},
      lead:[L('atk',8),L('dmg',12,{role:'flu'}),L('dmg',10,{el:'frost'})],look:['#d8ecf6','#5aa6e0','long','#7fc8e8','silver','none']},
    {n:'Vireth',g:'fluchweber',epi:'die Zeitpuppenspielerin',el:'zeit',w:'puppenstab',f:'Puppenwacht',t:'guard',pat:'Puppenwacht',an:'Puppenwacht',
      bonus:[{if:{foeSt:'fluch'},k:.25}],extra:[{op:'gauge',v:8,to:'team'}],pas:[{op:'fx',stat:'def',v:8,n:1,to:'team'}],
      ult:{bonus:[{if:{foeSt:'fluch'},k:.4}]},
      lead:[L('def',10),L('hp',12,{role:'flu'}),L('hp',10,{el:'zeit'})],look:['#f6d6b8','#e46aa6','long','#e8b0d0','gold','none']},
    /* Zeile 9: Berserker – Doppeläxte, Blutung, Wut und Lebensraub (Patch 4.6, Issue #14). Sprites hero_33–36 aus tools/berserker.py: ÜBERGANGSLÖSUNG (abgeleitet aus vorhandenen Helden-Bildern). ls = Lebensraub (Anteil des Schadens), wut = {max Stufen, Schaden je Stufe, Kunstladung je Stufe und Runde}; beides lesen ABIL.lsOf/ABIL.wutOf. */
    {n:'Grimmar',g:'berserker',epi:'der Blutschlächter',el:'glut',w:'doppelaxt',f:'Schlächterhieb + Blutung',t:'single',pat:'Schlächterhieb',an:'Schlächterhieb',
      bonus:[{if:{tHpLt:.3},k:.6},{if:{foeSt:'blut'},k:.25},{if:{hpLt:.5},k:.3}],extra:[{op:'cost',v:.04},{op:'status',k:'brand',n:2,to:'foeT',if:{weak:true}}],pas:[{op:'status',k:'blut',n:1,to:'foeFront'}],
      ult:{bonus:[{if:{tHpLt:.4},k:.5},{if:{foeSt:'blut'},k:.3}]},ls:.07,wut:{max:5,dmg:.07,tempo:3},
      lead:[L('atk',8),L('dmg',12,{role:'ber'}),L('atk',10,{el:'glut'})],look:['#d39b6e','#e8501c','short','#7a1a10','dark','helm']},
    {n:'Hrodgar',g:'berserker',epi:'der Erdspalter',el:'erde',w:'doppelaxt',f:'Spaltschlag + Blutung',t:'aoe',pat:'Erdspalter',an:'Erdspalter',
      bonus:[{if:{foesN:{gte:3}},k:.3},{if:{foeSt:'blut'},k:.3}],extra:[{op:'fx',stat:'def',v:10,n:2,to:'self',stack:{mode:'refresh',max:1}}],pas:[{op:'heal',base:.02,to:'self'}],
      ult:{bonus:[{if:{foeSt:'blut'},k:.5},{if:{foesN:{gte:3}},k:.2}]},ls:.05,wut:{max:5,dmg:.06,tempo:3},
      lead:[L('hp',10),L('dmg',12,{role:'ber'}),L('def',10,{el:'erde'})],look:['#c08a62','#8a5a2a','wild','#3a2a1a','dark','helm']},
    {n:'Skarn',g:'berserker',epi:'der Sturmwirbler',el:'sturm',w:'doppelaxt',f:'Wirbelhiebe + Blutung',t:'multi',pat:'Wirbelhieb',an:'Wirbelhieb',
      bonus:[{if:{tHpLt:.5},k:.35},{if:{foeSt:'blut'},k:.3}],extra:[{op:'fx',stat:'atk',v:10,n:2,to:'self',stack:{mode:'add',max:3}}],pas:[{op:'status',k:'blut',n:1,to:'foeLow'}],
      ult:{bonus:[{if:{foeSt:'blut'},k:.5},{if:{tHpLt:.4},k:.3}]},ls:.06,wut:{max:6,dmg:.05,tempo:4},
      lead:[L('crit',6),L('dmg',12,{role:'ber'}),L('crit',6,{el:'sturm'})],look:['#f3cba6','#f2c230','spike','#e8d44a','gold','helm']},
    {n:'Valka',g:'berserker',epi:'die Kriegsrufende',el:'schatten',w:'doppelaxt',f:'Team-Antrieb',t:'buff',pat:'Kriegsruf',an:'Kriegsruf',
      bonus:[{if:{foeSt:'blut'},k:.25}],extra:[{op:'gauge',v:6,to:'team'}],pas:[{op:'fx',stat:'atk',v:6,n:1,to:'team'}],
      ult:{bonus:[{if:{foeSt:'blut'},k:.4},{if:{hpLt:.5},k:.3}]},ls:.08,wut:{max:5,dmg:.06,tempo:3},
      lead:[L('atk',12),L('dmg',12,{role:'ber'}),L('atk',10,{el:'schatten'})],look:['#d9b8c8','#a01c2c','long','#2a2238','dark','helm']},
    /* Zeile 10: Abyss-Magier – Riss-Fokus (Stab mit Leerenkristall), Spezial-Schaden über Raumrisse (Patch 4.44). Raumriss (riss) ist eine Markierung ohne Schaden über Zeit,
       der Baustein pop reißt sie auf (Zusatzschlag), Leerensog (sog) schwächt Gegner, Rüstungsbruch durch die Leere. Keine Flüche, keine DoTs, kein Schatten-Element (das legt Flüche).
       Sprites: zur Laufzeit aus vorhandenen Helden-Bildern abgeleitet (abysprites.js, keine neuen Bilddateien). */
    {n:'Zerath',g:'abyss',epi:'der Leerenrufer',el:'aether',w:'rissfokus',f:'Riss-Sturm',t:'aoe',pat:'Riss-Sturm',an:'Riss-Sturm',
      bonus:[{if:{foeSt:'riss'},k:.3},{if:{foesN:{gte:3}},k:.2}],extra:[{op:'fx',stat:'atk',v:10,n:2,to:'self',stack:{mode:'refresh',max:1}}],pas:[{op:'status',k:'riss',n:2,to:'foeHigh'}],
      ult:{bonus:[{if:{foeSt:'riss'},k:.5},{if:{foesN:{gte:3}},k:.2}]},
      lead:[L('dmg',10),L('atk',12,{role:'aby'}),L('atk',10,{el:'aether'})],look:['#d8c8f0','#5b3dff','long','#5cf0ff','silver','none']},
    {n:'Kassia',g:'abyss',epi:'die Strudelhüterin',el:'zeit',w:'rissfokus',f:'Leerenstrudel + Sog',t:'aoe',pat:'Leerenstrudel',an:'Leerenstrudel',
      bonus:[{if:{foeSt:'sog'},k:.25},{if:{foeSt:'riss'},k:.25}],extra:[{op:'gauge',v:6,to:'team'}],pas:[{op:'status',k:'riss',n:1,to:'foeFront'}],
      ult:{bonus:[{if:{foeSt:'sog'},k:.4},{if:{foeSt:'riss'},k:.3}]},
      lead:[L('def',8),L('dmg',12,{role:'aby'}),L('gauge',10,{el:'zeit'})],look:['#e8d4c0','#2fc8c0','long','#1a2a3a','dark','hood']},
    {n:'Brontis',g:'abyss',epi:'der Weltenbrecher',el:'erde',w:'rissfokus',f:'Leerenkollaps + Rüstungsbruch',t:'single',pat:'Leerenkollaps',an:'Leerenkollaps',
      bonus:[{if:{foeSt:'riss'},k:.4},{if:{boss:true},k:.3}],extra:[],pas:[{op:'status',k:'riss',n:2,to:'foeHigh'}],
      ult:{bonus:[{if:{foeSt:'riss'},k:.6},{if:{foeSt:'brk'},k:.2}]},
      lead:[L('atk',8),L('crit',6,{role:'aby'}),L('def',10,{el:'erde'})],look:['#d8b898','#8a6a3a','short','#3a2a1a','dark','none']},
    {n:'Ysolde',g:'abyss',epi:'die Splitterseherin',el:'sturm',w:'rissfokus',f:'Splitterhagel',t:'multi',pat:'Splitterhagel',an:'Splitterhagel',
      bonus:[{if:{tHpLt:.5},k:.3},{if:{foeSt:'riss'},k:.3}],extra:[{op:'pop',st:'riss',k:.4,to:'foeT'}],pas:[{op:'status',k:'riss',n:1,to:'foeLow'}],
      ult:{bonus:[{if:{foeSt:'riss'},k:.5},{if:{tHpLt:.4},k:.3}]},
      lead:[L('crit',6),L('dmg',12,{role:'aby'}),L('crit',6,{el:'sturm'})],look:['#f0d8e8','#9a5cff','long','#7cf0ff','silver','none']},
    /* 2er-Packs (Patch 4.57, §108), ids 40–45: hinten angehängt, Klasse aus g, reguläre Helden (kein cat). Sprites abgeleitet (abysprites.js). */
    /* P1 Seuche & Tektonik */
    {n:'Nerys',g:'hexenmeister',epi:'die Pestweberin',el:'seuche',w:'buch',f:'Seuche + Fluch verlängern',t:'multi',pat:'Pestkeim',an:'Pestschleier',
      bonus:[{if:{cursedN:{gte:2}},k:.3},{if:{foeSt:'seuche'},k:.2}],extra:[{op:'status',k:'seuche',n:3,to:'foeHigh'}],pas:[{op:'curse',n:1,to:'foeHigh',if:{foeSt:'fluch'}}],
      ult:{bonus:[{if:{cursedN:{gte:3}},k:.5},{if:{foeSt:'seuche'},k:.3}],curse:1},
      lead:[L('dmg',10),L('atk',12,{role:'hex'}),L('dmg',10,{el:'seuche'})],look:['#e8c8a8','#a8d02a','long','#5f7a14','dark','hood']},
    {n:'Tektor',g:'magier',epi:'der Bebenrufer',el:'erde',w:'stab',f:'Beben-Kontrolle',t:'aoe',pat:'Druckwelle',an:'Erdbeben',
      bonus:[{if:{foeSt:'brk'},k:.25}],extra:[],pas:[{op:'fx',stat:'def',v:6,n:1,to:'team',stack:{mode:'refresh',max:1}}],
      ult:{bonus:[{if:{foeSt:'brk'},k:.4},{if:{foesN:{gte:3}},k:.2}]},
      lead:[L('def',10),L('atk',12,{role:'mag'}),L('hp',10,{el:'erde'})],look:['#e8c4a0','#8a5a2a','long','#5a3518','silver','none']},
    /* P2 Prisma & Klinge */
    {n:'Lumira',g:'schuetze',epi:'Prismenauge',el:'licht',w:'bogen',f:'Fokus-Krit',t:'single',pat:'Fokusschuss',an:'Prismenpfeil',
      bonus:[{if:{tHpGt:.7},k:.3},{if:{boss:true},k:.2}],extra:[],pas:[{op:'fx',stat:'crit',v:4,n:1,to:'self',stack:{mode:'add',max:3}}],
      ult:{bonus:[{if:{tHpGt:.7},k:.4},{if:{boss:true},k:.3}]},
      lead:[L('crit',6),L('crit',8,{role:'bal'}),L('atk',10,{el:'licht'})],look:['#f6d6b8','#f4ecd2','tail','#e8c46a','gold','winghelm']},
    {n:'Hjalmar',g:'krieger',epi:'der Reifbrecher',el:'frost',w:'grossschwert',f:'Kältefenster',t:'single',pat:'Frostbruch',an:'Reifbrecher',
      bonus:[{if:{foeSt:'frier'},k:.5}],extra:[],pas:[{op:'gauge',v:6,to:'self',if:{foeSt:'frier'}}],
      ult:{bonus:[{if:{foeSt:'frier'},k:.6},{if:{tHpLt:.5},k:.2}]},
      lead:[L('atk',10),L('atk',10,{role:'atk'}),L('def',10,{el:'frost'})],look:['#f3cba6','#c0c4cf','wild','#5fc8f0','silver','none']},
    /* P3 Pendel & Dorn */
    {n:'Pendrik',g:'tank',epi:'der Pendelwall',el:'zeit',w:'schild',f:'Zeitverzug',t:'guard',pat:'Zeitschleife',an:'Pendelwacht',
      bonus:[{if:{boss:true},k:.3}],extra:[],pas:[{op:'fx',stat:'taken',v:-6,n:1,to:'self',stack:{mode:'refresh',max:1}}],
      lead:[L('taken',-6),L('gauge',8,{role:'tank'}),L('def',10,{el:'zeit'})],look:['#d39b6e','#0e5a50','short','#7ff5e0','gold','none']},
    {n:'Thessa',g:'assassine',epi:'die Dornklinge',el:'hain',w:'dolche',f:'Gift-Finisher',t:'multi',pat:'Dornenkombo',an:'Dornenstoß',
      bonus:[{if:{tHpLt:.4},k:.4},{if:{foeSt:'gift'},k:.2}],extra:[],pas:[{op:'status',k:'gift',n:1,to:'foeLow'}],
      ult:{bonus:[{if:{tHpLt:.4},k:.5},{if:{foeSt:'gift'},k:.3}]},
      lead:[L('eva',5),L('atk',12,{role:'spd'}),L('crit',6,{el:'hain'})],look:['#eebc94','#46c463','short','#1f5a22','dark','hood']},
    /* Turm-Einzelheld (Patch 4.59, §110), id 46: Kategorie 'turm' (nicht im Tor, in keinem Pool, kein Wochenheld, kein Seelenbund), einmalig als Turm-Belohnung (tw: ab Turm-Rekord from, Stufe tier).
       Schatten-Beschwörungen als Daten: Kunst = Eisritter Igron, Meisterkunst = Schwarmfürst Vex (Twists mit Bedingung kind), Ultra = Abyss Marschall (spec.ult.extra: Angriffstempo +200 %, Deckel ABIL.LIM.aspd).
       nm = Namen je Kunstart (Einblendung), sum = optische Beschwörung je Kunstart (summonfx.js). */
    {n:'Jin',g:'assassine',cat:'turm',epi:'Nachtklinge des Abgrunds',el:'schatten',w:'dolche',f:'Schatten-Beschwörungen',t:'multi',pat:'Schattenruf',an:'Eisritter Igron',
      nm:{art:'Eisritter Igron',ms:'Schwarmfürst Vex',ult:'Abyss Marschall'},sum:{art:'igron',ms:'vex',ult:'marschall'},tw:{from:1000,tier:5},
      bonus:[{if:{foeSt:'frier'},k:.3},{if:{tHpLt:.4},k:.2}],
      extra:[{op:'dmg',k:1.2,to:'foeFront',shake:8,if:{kind:['art','sig','leg']}},{op:'status',k:'frier',n:1,to:'foeFront',if:{kind:['art','sig','leg']}},
        {op:'fx',stat:'def',v:12,n:2,to:'team',stack:{mode:'refresh',max:1},if:{kind:['art','sig','leg']}},
        {op:'dmg',k:.3,to:'foeAll',hits:{base:3,perEr:0},nofx:1,gap:70,shake:3,if:{kind:'ms'}},{op:'status',k:'gift',n:2,to:'foeAll',if:{kind:'ms'}},{op:'status',k:'sog',n:2,to:'foeAll',if:{kind:'ms'}}],
      pas:[{op:'gauge',v:5,to:'self'}],
      ult:{bonus:[{if:{foeSt:'sog'},k:.4},{if:{foesN:{gte:3}},k:.2}],extra:[{op:'fx',stat:'aspd',v:200,n:3,to:'self',stack:{mode:'refresh',max:1}},{op:'status',k:'sog',n:2,to:'foeAll'}]},
      lead:[L('crit',6),L('atk',10,{role:'spd'}),L('dmg',10,{el:'schatten'})],look:['#e8c4a0','#141228','short','#3a1020','dark','hood']}];
  const N=DEF.length;
  /* Namen der Anführerfähigkeiten (Anzeige), in DEF-Reihenfolge */
  const LN=['Eiswacht','Glutschwur','Felsenschwur','Sonnengelübde','Donnerruf','Mondurteil','Glutbanner','Waldbund',   /* Reihenfolge wie DEF */
    'Sternenband','Blitzstart','Frostblick','Falkenblick','Gezeitenpakt','Flammenkrone','Sonnenfluss','Leerenbund',
    'Schattentanz','Giftpakt','Sturmlauf','Sekundenpakt','Lebensquell','Blätterwehr','Sonnensegen','Laternenschwur',
    'Feuertaufe','Elixierfluss','Säurepakt','Katalysatorband',
    'Fluchbund','Fadenzug','Eisgelübde','Zeitenband',
    'Blutpakt','Bebenpakt','Sturmrausch','Schlachtruf',
    'Leerenpakt','Strudelband','Bruchgelübde','Splitterschwur',
    'Pestgelübde','Erdenruf','Prismenblick','Reifschwur','Pendelwacht','Dornenpakt',
    'Abgrundpakt'];

  /* ── Wachstum über die Stufe (ev = Stufe − 1): Stufe 5 = ×2,5, danach +40 % je Stufe wie früher bei 5★-Helden, Stufe 14 = ×11,5, 15–20 aus STAGE_HI (data.js) ── */
  const grow=ev=>{const s=Math.max(1,Math.min(20,(ev|0)+1));if(s>14)return typeof STAGE_HI!=='undefined'&&STAGE_HI[s]?STAGE_HI[s].grow:2.5*(1+.4*(14-5));return s<=5?1+.375*(s-1):2.5*(1+.4*(s-5))};
  /* Kunstkraft über die Stufe (wie früher die Grundstufe: +18 % je Stern bis 5★) */
  const artP=er=>1+.18*(Math.max(1,Math.min(5,er|0))-1);

  /* ── Umwandlungs-Tabelle der alten Helden: Rolle aus Waffe/Rolle, dann gleiches Element in der Gruppe, sonst fest verteilt ── */
  const WG={schild:0,grossschwert:1,axt:1,hammer:1,sense:1,glefe:1,anker:1,schwert:1,speer:1,bogen:2,armbrust:2,buechse:2,chakram:2,angel:2,
    stab:3,harfe:3,orgel:3,glocke:3,schirm:3,dolche:4,klauen:4,zwillinge:4,katana:4,kette:4,peitsche:4,faecher:4,schluessel:4,buch:5,laterne:5};
  const grpOld=h=>h.role==='tank'?0:h.role==='sup'?5:h.role==='spd'?4:(WG[h.w]!=null?WG[h.w]:1);
  /* Alte Spielstände (vor 0.22): Ziel sind bewusst nur die ersten 4 Standard-Helden je Klasse in DEF-Reihenfolge (eingefroren),
     damit die Umwandlung gleich bleibt, auch wenn später Helden derselben Klasse dazukommen. */
  const MIG=GROUPS.map(G=>{const l=[];DEF.forEach((d,i)=>{if(d.g===G.k&&!d.cat&&l.length<4)l.push(i)});return l});
  const newIdFor=(g,el,oid)=>{const l=MIG[g];for(const i of l)if(DEF[i].el===el)return i;return l[(oid|0)%l.length]};
  const OLD=new Int16Array(HEROES.length),OLDR=new Uint8Array(HEROES.length);
  for(const h of HEROES){OLD[h.id]=newIdFor(grpOld(h),h.el,h.id);OLDR[h.id]=h.r}
  const OLDN=HEROES.length;

  /* ── HEROES ersetzen (gleiches Array, andere Inhalte) ── */
  const mk=(d,i)=>{const g=GROUPS[GK[d.g]];if(!g)throw new Error('roster.js: Held '+d.n+' (id '+i+') ohne gültige Klasse g');const b=BASE[g.role],lk=d.look;
    const h={id:i,name:d.n,epi:d.epi,el:d.el,r:1,w:d.w,role:g.role,grp:g.k,focus:d.f,rst:1,
      hp:b[0],atk:b[1],def:b[2],crit:b[3],lead:null,leadN:LN[i],art:{t:d.t,n:d.an,p:1},
      look:{skin:lk[0],hair:lk[1],hs:lk[2],acc:lk[3],cape:true,eye:ELEM[d.el].c,metal:lk[4],gear:lk[5],wings:false}};
    if(d.cat)h.cat=d.cat;return h};
  HEROES.length=0;DEF.forEach((d,i)=>HEROES.push(mk(d,i)));
  const SPECS=DEF.map(d=>Object.freeze({name:d.n,pat:d.pat,lead:Object.freeze(d.lead),art:Object.freeze({bonus:d.bonus,extra:d.extra}),passive:d.pas,ult:d.ult?Object.freeze({bonus:Object.freeze(d.ult.bonus),curse:d.ult.curse|0,extra:d.ult.extra?Object.freeze(d.ult.extra.map(Object.freeze)):null}):null,ls:d.ls||0,wut:d.wut?Object.freeze(d.wut):null,
    nm:d.nm?Object.freeze(d.nm):null,sum:d.sum?Object.freeze(d.sum):null}));
  if(typeof ABIL!=='undefined'&&ABIL.setSpecs)ABIL.setSpecs(SPECS);

  /* ── Abfragen ── */
  /* Standard-Held = ohne Kategorie. Helden mit cat (z. B. 'turm') stehen in HEROES (Besitz, gainHero), aber nicht im Aethertor,
     in den Rollen-Listen oder in Element-Pools (Inseln). Wochenheld und Lexikon-Chip sind noch offen (§107). Ohne cat-Helden liefert pool() HEROES selbst (gleiche Liste, gleiche Reihenfolge). */
  const isStd=h=>!!h&&!h.cat;
  /* Turm-Geschenk (Patch 4.59, §110): erster Held mit tw, dessen Schwelle der Turm-Rekord erreicht hat und der noch nie entdeckt wurde (dex = save.dex, wird von gainHero gesetzt
     und nie gelöscht). Liefert {h,tier,from} oder null. Reine Abfrage, schreibt nichts: so gibt es ihn genau einmal, auch für Spieler, die schon über der Schwelle sind.
     Schwelle für Jin ab Patch 4.65 (§116): Turm-Rekord 1000 (vorher 100). Wer ihn schon hat, behält ihn: hier wird nichts entzogen, owned und dex bleiben. */
  const towerGift=(best,dex)=>{for(let i=0;i<DEF.length;i++){const t=DEF[i].tw;if(t&&(best|0)>=t.from&&!(dex&&dex[i])&&HEROES[i])return{h:HEROES[i],tier:t.tier,from:t.from}}return null};
  const giftOf=h=>h&&DEF[h.id]&&DEF[h.id].tw||null;   /* Anzeige: ab welcher Turm-Etage ein Turm-Held kommt */
  const pool=()=>{for(let i=0;i<HEROES.length;i++)if(HEROES[i].cat)return HEROES.filter(isStd);return HEROES};
  const byGroup=(g,all)=>{const G=GROUPS[g];return G?HEROES.filter(h=>h.grp===G.k&&(all||isStd(h))):[]};
  /* Klasse aus dem Klassenfeld grp (Held, Form, Kampf-Einheit), sonst über den Helden mit derselben id; unbekannt = null, nie GROUPS[id>>2] */
  const groupOf=h=>{if(!h)return null;let i=GK[h.grp];if(i==null){const o=HEROES[h.id];if(o&&o.id===h.id)i=GK[o.grp]}return i==null?null:GROUPS[i]};
  const ofEl=(el,all)=>HEROES.filter(h=>h.el===el&&(all||isStd(h)));
  const heroForEl=(el,k)=>{const l=ofEl(el);if(l.length)return l[(k|0)%l.length];const P=pool();return P[(ELS.indexOf(el)*5+(k|0))%P.length]};

  /* ── Spielstand umwandeln (einmal, Marke s.rst). Gibt eine Zusammenfassung zurück; null = nichts zu tun. ── */
  const VER=1;
  function migrate(s){if(!s||!s.owned||s.rst>=VER)return null;
    const best={},sum={moved:0,merged:0,dust:0,ess:0},stage=(id,o)=>Math.min(14,(OLDR[id]||1)+((o&&o.ev)|0));
    const score=(id,o)=>stage(id,o)*1e6+(((o.asc|0))*1e5)+((o.lv|0)*100)+(o.kl|0);
    for(const k in s.owned){const id=+k,o=s.owned[k];if(!o||!(id>=0&&id<OLDN))continue;const nid=OLD[id];sum.moved++;
      const cur=best[nid];if(!cur||score(id,o)>score(cur.id,cur.o)){if(cur)comp(cur);best[nid]={id,o}}else comp({id,o})}
    function comp(x){const st=stage(x.id,x.o);sum.merged++;sum.dust+=10*st;const e=ELS[(x.id|0)%ELS.length];s.ess=s.ess||{};
      const n=Math.ceil(st/2);s.ess[e]=(s.ess[e]||0)+n;sum.ess+=n;if(x.o.eq)x.o.eq=null}
    const owned={};for(const nid in best){const {id,o}=best[nid];const st=stage(id,o);o.ev=st-1;if(!o.ev)delete o.ev;owned[nid]=o}
    s.owned=owned;s.dust=(s.dust|0)+sum.dust;
    const dex={};for(const k in s.dex||{}){const id=+k;if(id>=0&&id<OLDN)dex[OLD[id]]=1}for(const k in owned)dex[k]=1;s.dex=dex;
    const hs={};for(const k in s.hs||{}){const id=+k;if(id>=0&&id<OLDN){const n=OLD[id];hs[n]=Math.max(hs[n]||0,s.hs[k]|0)}}s.hs=hs;
    const team=[];for(const id of s.team||[]){const n=OLD[id];if(id>=0&&id<OLDN&&owned[n]&&!team.includes(n))team.push(n)}
    if(!team.length){const k=Object.keys(owned)[0];if(k!=null)team.push(+k)}s.team=team.slice(0,5);
    if(s.arena)s.arena.opp=null;s.rst=VER;return sum}

  return{GROUPS,ROLE_OF,GK,BASE,DEF,N,SC,grow,artP,pool,isStd,towerGift,giftOf,byGroup,groupOf,ofEl,heroForEl,migrate,VER,oldMap:id=>id>=0&&id<OLDN?OLD[id]:-1,OLDN}})();
if(typeof module!=='undefined')module.exports={RST};
