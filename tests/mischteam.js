/* Test für Patch 4.5: fester Deckel für den Ultra-Bonus (+100 %) und das Mischteam-Simulationswerkzeug (tools/sim-mischteam.js).
   Aufruf: node tests/mischteam.js <www-Ordner>. Läuft ohne Browser, die Simulation ist mit n=4 in unter einer Sekunde fertig. */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const dir=path.resolve(process.argv[2]||'www'),tool=path.join(dir,'..','tools','sim-mischteam.js');
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const run=o=>JSON.parse(cp.execFileSync('node',[tool,dir,JSON.stringify({n:4,floors:[60,120],json:1,...o})],{encoding:'utf8',timeout:120000}));
console.log('1) Deckel im Quelltext');
const ab=fs.readFileSync(path.join(dir,'abilities.js'),'utf8');
ok(/ultMax:1\b/.test(ab)&&/const ultCap=/.test(ab)&&/return ultCap\(k\)/.test(ab),'abilities.js: LIM.ultMax=1, ultCap und ultBonus gibt den gedeckelten Wert zurück');
ok(/ultHeal,ultBonus,ultCap,/.test(ab),'ultCap ist ausgeliefert (ABIL.ultCap)');
console.log('2) Simulation läuft, ist wiederholbar und der Deckel verändert die heutigen Werte nicht');
ok(fs.existsSync(tool),'tools/sim-mischteam.js existiert');
const a=run({}),b=run({}),c=run({cap:1});
ok(JSON.stringify(a.res)===JSON.stringify(b.res),'gleiche Eingabe gibt gleiche Zahlen (fester Zufallsstart)');
ok(JSON.stringify(a.res)===JSON.stringify(c.res),'Deckel +100 % ändert kein Ergebnis (größter Ultra-Bonus liegt darunter)');
for(const L of ['60','120']){const r=a.res[L].roles;
  ok(['atk','mag','spd','alc','flu','bal','hex','aby'].every(k=>r[k]&&r[k].win>=0&&r[k].win<=100&&r[k].rounds>0),'Etage '+L+': alle acht Rollen (mit Abyss-Magier) haben sinnvolle Werte');
  ok(r.flu.ubMax<=100,'Etage '+L+': größter Ultra-Bonus des Fluchwebers '+r.flu.ubMax+' % liegt im Deckel');
  ok(a.res[L].roles.flu.rounds<80&&a.res[L].S>0&&a.res[L].A>0,'Etage '+L+': Kalibrierung ergibt endliche Gegnerwerte und Kämpfe unter 80 Runden')}
console.log(n+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0);
