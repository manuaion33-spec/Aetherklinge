/* Beschwörungs-Karten zeigen die gezogene Stufe, nicht die beste Form des Besitzes (Fehler Gorm, siehe CLAUDE.md §54).
   Reine Quelltext-Prüfung, kein Browser. Aufruf: node tests/beschwoerung-karte.js <www> */
const fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),g=fs.readFileSync(path.join(dir,'game.js'),'utf8');
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const sm=g.slice(g.indexOf('function summon('),g.indexOf("$('s1').addEventListener"));
ok(sm.length>200,'summon() gefunden');
ok(/tierEv\(x\.h,x\.tier\)/.test(sm),'Karte bildet die Form der gezogenen Stufe ab (tierEv)');
ok(!/portraitURL\(fm\(x\.h\)/.test(sm),'Karte nutzt nicht mehr die beste Form des Besitzes (fm)');
ok(/portraitURL\(formOf\(x\.h,tierEv\(x\.h,x\.tier\)\)\)/.test(sm),'gleicher Zoom/Ausschnitt wie bisher (kein big)');
ok(/tileImg\(h,0\)/.test(g),'Beschwör-Übersicht zeigt die Grundform (ev 0), nicht die beste Form des Besitzes');
ok(/stars\(x\.tier\)/.test(sm)&&/rn\(x\.tier\)/.test(sm),'Sterne und Seltenheitsname kommen aus der gezogenen Stufe');
ok(/const tierEv=/.test(g)&&/function gainHero\(h,tier\)\{[^}]*tierEv\(h,tier\)/.test(g),'gainHero und Karte nutzen dieselbe Entwicklungs-Formel');
console.log(bad?`\n${bad} von ${n} Prüfungen FEHLGESCHLAGEN`:`Alle ${n} Karten-Tests bestanden`);process.exit(bad?1:0);
