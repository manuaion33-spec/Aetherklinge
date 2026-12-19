/* Aetherklingen – Übergänge zwischen Menü, Kampf, Boss und Sieg/Niederlage (CLAUDE.md §119).
   Reine Regeln: kein DOM, kein Spielstand, keine Uhr, kein Zufall. game.js fragt hier nur, welche Art von Übergang ein Wechsel
   der Musik-Stimmung (AUD.moodOf: menu, battle, boss, jingle) bekommt und wie lange er dauert. Gezeigt wird nur über die Deckkraft
   der festen Deckschicht #tx (transit.css); die Ansicht selbst wechselt sofort, nichts wartet und nichts sperrt Eingaben.
   Die Dauer hängt an der Musik-Überblendung (AUD.fadeOf), damit Bild und Ton im selben Takt wechseln.
   Sparsam (Grafikstufe 2) und „weniger Bewegung“: Dauer 0, also keine Deckschicht. */
const TRX=(()=>{
  const fz=Object.freeze;
  /* Art des Übergangs. a = Deckkraft am Anfang (fällt danach auf 0), k = Anteil der Musik-Überblendung, cls = Form und Farbe in transit.css. */
  const KIND=fz({
    none:fz({a:0,k:0,cls:''}),           /* Menü ↔ Menü: wie bisher nur das Einblenden der Ansicht (.view.enter) */
    dark:fz({a:.92,k:.75,cls:'tdk'}),    /* → Kampf: Abdunkeln, der Kampf hellt auf */
    out:fz({a:.6,k:.5,cls:'tdk'}),       /* Kampf, Sieg oder Niederlage → Menü */
    boss:fz({a:.9,k:.55,cls:'tbs'}),     /* Boss erscheint (Kampfbeginn oder Welle): kurzer Vorhang von den Seiten */
    win:fz({a:.7,k:1.6,cls:'twn'}),      /* Sieg-Jingle: goldener Rand */
    lose:fz({a:.8,k:2,cls:'tls'})        /* Niederlage-Jingle: dunkler Rand */
  });
  const KINDS=fz(Object.keys(KIND));
  /* Grenzen der Dauer (s): nie kürzer als ein sichtbares Aufhellen, nie länger als eine knappe Sekunde */
  const CFG=fz({min:.2,max:.9,fall:.6});
  /* a = bisherige Stimmung (null = noch keine), b = neue Stimmung, scene = neue Szene (unterscheidet Sieg und Niederlage) */
  function kindOf(a,b,scene){
    if(!b||a===b)return 'none';   /* gleiche Stimmung (auch gleiches Ziel): nichts, kein Flackern */
    if(b==='jingle')return scene==='defeat'?'lose':'win';
    if(b==='boss')return 'boss';
    if(b==='battle')return a==='boss'?'none':'dark';   /* Boss-Welle vorbei: die Musik blendet, das Bild bleibt */
    if(b==='menu')return a?'out':'none';               /* Spielstart: kein Übergang */
    return 'none'}
  /* Dauer in s, 0 = keine Deckschicht. q = Grafikstufe (save.opt.q), rm = „weniger Bewegung“ des Systems */
  function dur(k,a,b,q,rm){const K=KIND[k];if(!K||!K.a||(q|0)>=2||rm)return 0;
    const f=typeof AUD!=='undefined'&&AUD.fadeOf?AUD.fadeOf(a,b):CFG.fall;
    return Math.round(Math.max(CFG.min,Math.min(CFG.max,f*K.k))*100)/100}
  /* Prüfung der Tabelle (für Tests): leere Liste = in Ordnung */
  function check(){const e=[];
    for(const k of KINDS){const K=KIND[k];if(!(K.a>=0&&K.a<=1))e.push(k+': Deckkraft');if(!(K.k>=0&&K.k<=3))e.push(k+': Anteil');if(k!=='none'&&!/^t[a-z]{2}$/.test(K.cls))e.push(k+': Klasse')}
    if(KIND.none.a||KIND.none.cls)e.push('none zeigt etwas');
    const M=['menu','battle','boss','jingle',null];
    for(const a of M)for(const b of M){const k=kindOf(a,b,'victory');if(!KIND[k])e.push('unbekannte Art '+k);if(a===b&&k!=='none')e.push('gleiche Stimmung '+a+' zeigt '+k)}
    if(!(CFG.min>0&&CFG.min<CFG.max&&CFG.max<=1))e.push('Grenzen');
    return e}
  return fz({KIND,KINDS,CFG,kindOf,dur,check})
})();
if(typeof module!=='undefined')module.exports=TRX;
