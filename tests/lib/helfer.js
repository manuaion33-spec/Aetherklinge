/* Gemeinsame Helfer für Tests (Issue #8). Siehe CLAUDE.md §48.
   Nur für tests/, wird vom Spiel nie geladen. Benutzen:  const {seeded,chi,chiCrit,loadGame}=require('./lib/helfer');
   - seeded(seed)      wiederholbarer Zufallsgenerator mit Wert in [0,1): gleiche Zahlenfolge für denselben Seed.
                       Bauart wie bisher in tests/tor.js (lineare Kongruenz), damit bestehende Ergebnisse gleich bleiben.
   - seededInt(rnd,n)  ganze Zahl in [0,n).
   - chi(obs,exp)      Chi-Quadrat-Summe; chiCrit(df) Schranke bei p = 0,001 (Näherung nach Wilson-Hilferty, brauchbar ab df 3).
   - loadGame(dir,files,expose)  lädt Spieldateien in eine vm und gibt die Namen aus „expose“ zurück (reine Logik, kein DOM). */
const fs=require('fs'),vm=require('vm'),path=require('path');
const seeded=seed=>{let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}};
const seededInt=(rnd,n)=>Math.min(n-1,Math.floor(rnd()*n));
const chi=(obs,exp)=>obs.reduce((a,o,i)=>a+(o-exp[i])*(o-exp[i])/exp[i],0);
const chiCrit=df=>{const z=3.0902323,k=2/(9*df);return df*Math.pow(1-k+z*Math.sqrt(k),3)};
const DEF_FILES=['data.js','abilities.js','rates.js','sonder.js','modes.js','roster.js'];
function loadGame(dir,files,expose){
  const ctx={console,Math,JSON,Object,Array,Set,Map,Int16Array,Uint8Array,Float64Array};vm.createContext(ctx);
  for(const f of files||DEF_FILES)vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8')+'\n',ctx,{filename:f});
  vm.runInContext('this.__X={'+expose.join(',')+'}',ctx);return ctx.__X}
/* Ausdrücklich freigegebene Änderungen in android/ (Block 6, Freunde-APK, §125). Nur diese Pfade passieren die älteren Leitplanken
   „android/ unverändert“; was darin stehen darf (genau zwei Zeilen in styles.xml), prüft tests/freunde-apk.js. Neue Freigabe = Eintrag hier + Prüfung dort. */
const ANDROID_FREI=Object.freeze(['android/app/src/main/res/values/styles.xml']);
/* Ausdrücklich freigegebene Musikdateien (CLAUDE.md §126): ältere Prüfungen „Klänge unverändert“ lassen genau diese durch, jede andere Datei in www/audio fällt weiter auf */
const AUDIO_FREI=Object.freeze(['www/audio/bgm/home.opus','www/audio/bgm/story.opus','www/audio/bgm/endgame.opus','www/audio/bgm/aether_boss.opus']);
/* Ausdrücklich freigegebenes Bild (CLAUDE.md §127, Riss-Koloss): ältere Prüfungen „www/img unverändert“ lassen genau diese Datei durch, jede andere Datei in www/img fällt weiter auf */
const IMG_FREI=Object.freeze(['www/img/boss_risskoloss.webp','www/img/boss_risslich.webp']);
function ohneFreigabe(x){const FREI=ANDROID_FREI.concat(AUDIO_FREI,IMG_FREI),hit=l=>FREI.some(p=>String(l).trim().endsWith(p));if(Array.isArray(x))return x.filter(f=>!hit(f));return String(x).split('\n').filter(l=>!hit(l)).join('\n')}
module.exports={seeded,seededInt,chi,chiCrit,loadGame,DEF_FILES,ANDROID_FREI,AUDIO_FREI,IMG_FREI,ohneFreigabe};
