/* Waffen-Glow und Teilchen: reine Daten (Patch 4.4, Issue-frei). Siehe CLAUDE.md §45. Kein DOM, kein Zeichnen, alles eingefroren.
   Gezeichnet wird in weaponfx.js (WFXR). Die Waffen selbst (WEAP/WEAP0 in data.js) bleiben unverändert: alte Spielstände sind nicht betroffen.
   Einheiten: Spieleinheiten (1 Bildpixel des Helden-Sprites = HSPR.K Einheiten), Zeiten in Sekunden, Farben über das Element des Helden ('c' kräftig, 'l' hell). */
const WFX=(()=>{
  const F=Object.freeze;
  /* Teilchen-Arten: life = Lebensdauer (s), rise = Aufstieg (Einheiten/s, negativ = fällt), drift = seitliches Pendeln, size = Kantenlänge,
     col = 'c' (Elementfarbe) oder 'l' (hell), a = Deckkraft, shape = 'dot' | 'ring' | 'dia' (Raute) */
  const TYPE=F({
    spark:F({life:.7,rise:16,drift:9,size:1.8,col:'l',a:.9,shape:'dot'}),
    ember:F({life:1.4,rise:19,drift:6,size:2,col:'c',a:.85,shape:'dot'}),
    mote:F({life:1.9,rise:9,drift:12,size:1.6,col:'l',a:.8,shape:'dot'}),
    bubble:F({life:1.6,rise:17,drift:5,size:2.2,col:'l',a:.75,shape:'ring'}),
    wisp:F({life:2.2,rise:12,drift:8,size:2.6,col:'c',a:.7,shape:'dot'}),
    rune:F({life:1.8,rise:6,drift:10,size:2.4,col:'l',a:.85,shape:'dia'})});
  /* Je Waffe (nur die 11 im Kampf sichtbaren; die übrigen 16 bekommen später einen einfachen Element-Standard, siehe DEFAULT).
     glow = {r: Radius, a: Deckkraft, pulse: Schwankung (0–1)}, fx = {t: Teilchen-Art, n: Anzahl je Ankerpunkt, spread: Streuung in Einheiten},
     boost = {ready: Zuschlag bei voller Leiste, act: Zuschlag während des Angriffs}, sheet = optionales Bild (null = keins; die Asset-Prüfung verlangt die Datei, sobald ein Pfad steht) */
  const W=F({
    schild:F({n:'Schild und Schwert',glow:F({r:26,a:.30,pulse:.18}),fx:F({t:'spark',n:5,spread:9}),boost:F({ready:.35,act:.8}),sheet:null}),
    grossschwert:F({n:'Breitschwert',glow:F({r:30,a:.34,pulse:.2}),fx:F({t:'spark',n:6,spread:10}),boost:F({ready:.35,act:.9}),sheet:null}),
    axt:F({n:'Axt',glow:F({r:28,a:.32,pulse:.2}),fx:F({t:'ember',n:6,spread:9}),boost:F({ready:.35,act:.9}),sheet:null}),
    bogen:F({n:'Bogen',glow:F({r:30,a:.26,pulse:.15}),fx:F({t:'mote',n:5,spread:14}),boost:F({ready:.3,act:.7}),sheet:null}),
    armbrust:F({n:'Armbrust',glow:F({r:24,a:.28,pulse:.15}),fx:F({t:'spark',n:4,spread:8}),boost:F({ready:.3,act:.8}),sheet:null}),
    stab:F({n:'Zauberstab',glow:F({r:24,a:.38,pulse:.25}),fx:F({t:'mote',n:6,spread:10}),boost:F({ready:.4,act:.9}),sheet:null}),
    dolche:F({n:'Dolche',glow:F({r:16,a:.32,pulse:.2}),fx:F({t:'spark',n:3,spread:6}),boost:F({ready:.35,act:.9}),sheet:null}),
    buch:F({n:'Zauberbuch',glow:F({r:26,a:.34,pulse:.2}),fx:F({t:'rune',n:4,spread:10}),boost:F({ready:.4,act:.8}),sheet:null}),
    flasche:F({n:'Katalysator-Gürtel',glow:F({r:20,a:.30,pulse:.2}),fx:F({t:'bubble',n:5,spread:7}),boost:F({ready:.35,act:.8}),sheet:null}),
    puppenstab:F({n:'Puppenstab',glow:F({r:24,a:.38,pulse:.25}),fx:F({t:'wisp',n:5,spread:8}),boost:F({ready:.4,act:.9}),sheet:null}),
    doppelaxt:F({n:'Doppeläxte',glow:F({r:30,a:.34,pulse:.24}),fx:F({t:'ember',n:7,spread:10}),boost:F({ready:.4,act:1}),sheet:null}),
    rissfokus:F({n:'Riss-Fokus',glow:F({r:26,a:.36,pulse:.22}),fx:F({t:'rune',n:5,spread:11}),boost:F({ready:.4,act:.9}),sheet:null})});   /* Abyss-Magier: Splitter (Rauten) um den Leerenkristall */
  /* Standard für alle übrigen Waffen (kommen im Kampf heute nicht vor): nur ein dezenter Glow in der Elementfarbe, keine Teilchen. */
  const DEFAULT=F({n:'Standard',glow:F({r:22,a:.22,pulse:.12}),fx:null,boost:F({ready:.3,act:.6}),sheet:null});
  /* Ankerpunkte im Helden-Sprite (267×198 Bildpixel, Fußpunkt ax=133, ay=193) je Held-id 0–39: 1 oder 2 Punkte an der Waffe (Klinge, Kopf, Wirkmitte).
     Die Punkte sind von Hand gesetzt und mit der Vorschau (tools/waffenfx-vorschau.js) geprüft. */
  const A=F([
    F([F([232,72])]),F([F([228,70])]),F([F([228,75])]),F([F([226,70])]),                       /* 0–3  Schild und Schwert */
    F([F([45,118])]),F([F([190,46])]),F([F([50,110])]),F([F([100,92])]),                         /* 4–7  Breitschwert und Axt */
    F([F([120,128])]),F([F([100,135])]),F([F([200,95])]),F([F([205,85])]),                      /* 8–11 Bogen und Armbrust */
    F([F([60,50])]),F([F([52,52])]),F([F([62,50])]),F([F([62,55])]),                            /* 12–15 Zauberstab */
    F([F([48,138]),F([205,145])]),F([F([65,105]),F([190,115])]),F([F([62,135]),F([205,130])]),F([F([55,145]),F([220,130])]),   /* 16–19 Dolche */
    F([F([65,50])]),F([F([65,60])]),F([F([78,95])]),F([F([46,75])]),                            /* 20–23 Zauberbuch */
    F([F([86,116])]),F([F([86,116])]),F([F([86,116])]),F([F([86,116])]),                        /* 24–27 Alchemist (Kolben) */
    F([F([85,62])]),F([F([87,62])]),F([F([91,62])]),F([F([87,62])]),
    F([F([66,61]),F([29,140])]),F([F([200,61]),F([237,140])]),F([F([44,96]),F([212,96])]),F([F([65,102]),F([230,102])]),
    F([F([200,50])]),F([F([216,71])]),F([F([191,55])]),F([F([201,50])]),
    F([F([188,95])]),F([F([206,50])]),F([F([146,128])]),F([F([166,92])]),F([F([38,75])]),F([F([204,135]),F([61,130])]),
    F([F([218,138]),F([61,145])])]);   /* 46 Nachtklinge Jin (§110): gespiegelte Dolchpunkte der Basis Nyx (16) */   /* 40–45 2er-Packs (§108): gespiegelte Punkte der Basen 22, 12, 8, 7, 2, 18 (x' = 266 − x) */   /* 36–39 Abyss-Magier: Leerenkristall an der Stabspitze (gespiegelte Basen 15, 23, 14, 20; siehe abysprites.js) */   /* 32–35 Berserker (Doppeläxte: Grimmar und Hrodgar ein Doppelblatt am langen Schaft (oberes und unteres Blatt), Skarn und Valka je Hand eine Axt; aus tools/berserker.py) */
  /* Glow-Stärke je Held (Standard 1): Sprites mit eigenem eingebackenem Leuchten (Sonnenstab, Goldschwert, Buch-Aura, Blitz-Axt …) bekommen weniger, damit die Details erhalten bleiben. */
  const G=F({1:.8,3:.7,4:.75,6:.75,14:.55,19:.65,22:.55,32:.7,33:.7,34:.7,35:.7,40:.55,46:.6});   /* 40: Basis 22 mit Buch-Aura; 46: Reliktdolch, schon rot-gold gefärbt */
  /* Eigene Waffenfarbe je Held statt der Elementfarbe (c Glow, l Kern), #rrggbb: Jins Reliktdolch des Abgrunds ist rot-gold, nicht schattenviolett. */
  const C=F({46:F({c:'#d81f2a',l:'#ffd36a'})});
  return F({TYPE,W,DEFAULT,A,G,C,MAXP:8,GQ_PART:2})})();   /* MAXP = höchste Teilchenzahl je Ankerpunkt, GQ_PART = ab dieser Qualitätsstufe keine Teilchen */
