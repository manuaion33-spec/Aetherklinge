/* Elementrad (Issue #8): BEATS, PAIRED und mult in www/data.js. Rein Logik, ändert kein Spielverhalten. Siehe CLAUDE.md §48.
   Aufruf: node tests/elementrad.js <www> */
const fs=require('fs'),path=require('path');
const {seeded,seededInt,loadGame}=require('./lib/helfer');
const dir=path.resolve(process.argv[2]||'www');let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const {ELS,ELEM,BEATS,PAIRED,mult}=loadGame(dir,['progression.js','data.js'],['ELS','ELEM','BEATS','PAIRED','mult']);
const strip=t=>t.replace(/\/\*[^]*?\*\//g,'').replace(/(^|[^:])\/\/.*$/gm,'$1');
/* Der Soll-Aufbau, unabhängig vom Code aufgeschrieben: drei Kreise und ein Paar */
const RING6=['glut','hain','erde','sturm','flut','frost'],RING3=['zeit','aether','seuche'],PAIR=['licht','schatten'];
const expected=(a,d)=>{if(a===d)return 1;
  for(const R of[RING6,RING3]){const i=R.indexOf(a),j=R.indexOf(d);if(i>=0&&j>=0){if((i+1)%R.length===j)return 1.5;if((j+1)%R.length===i)return .75;return 1}}
  if(PAIR.includes(a)&&PAIR.includes(d))return 1.5;return 1};

console.log('1) Die 11 Elemente und der Aufbau von BEATS');
ok(ELS.length===11&&new Set(ELS).size===11,'11 verschiedene Elemente ('+ELS.join(', ')+')');
ok([...RING6,...RING3,...PAIR].sort().join()===[...ELS].sort().join(),'Soll-Aufbau (6er-Kreis, 3er-Kreis, Paar) deckt genau die 11 Elemente ab');
ok(Object.keys(BEATS).sort().join()===[...ELS].sort().join(),'BEATS hat zu jedem Element genau einen Eintrag');
ok(ELS.every(e=>ELS.includes(BEATS[e])&&BEATS[e]!==e),'jedes Ziel ist ein Element, keines schlägt sich selbst');
ok(new Set(Object.values(BEATS)).size===11,'jedes Element wird von genau einem anderen geschlagen (BEATS ist eine Zuordnung 1:1)');
{const seen=new Set(),lens=[];for(const e of ELS){if(seen.has(e))continue;let c=e,len=0;do{seen.add(c);c=BEATS[c];len++}while(c!==e&&c!==undefined&&len<=11);lens.push(c===e?len:-1)}   /* Schutz gegen Endlosschleife bei kaputtem BEATS */
 ok(lens.sort((a,b)=>a-b).join()==='2,3,6','Kreise der Längen 2, 3 und 6 ('+lens.join(', ')+')')}
for(const R of[RING6,RING3])R.forEach((e,i)=>ok(BEATS[e]===R[(i+1)%R.length],'Kreis: '+e+' schlägt '+R[(i+1)%R.length]));
ok(BEATS.licht==='schatten'&&BEATS.schatten==='licht','Licht und Schatten schlagen sich gegenseitig');
ok(Object.keys(PAIRED).sort().join()==='licht,schatten'&&PAIRED.licht&&PAIRED.schatten,'PAIRED enthält genau Licht und Schatten');
ok(ELS.filter(e=>PAIRED[e]).length===2,'kein weiteres Element ist „gepaart“');

console.log('2) mult: alle 121 Paarungen gegen den Soll-Wert');
{let wrong=0;for(const a of ELS)for(const d of ELS){const m=mult(a,d);if(m!==expected(a,d)){wrong++;console.log('  abweichend:',a,'→',d,m,'statt',expected(a,d))}}
 ok(wrong===0,'jede der 121 Paarungen stimmt mit dem Soll-Wert überein ('+wrong+' Abweichungen)')}
{const cnt={1.5:0,.75:0,1:0,other:0};for(const a of ELS)for(const d of ELS){const m=mult(a,d);if(m in cnt)cnt[m]++;else cnt.other++}
 ok(cnt.other===0,'nur die Werte 1,5 / 0,75 / 1 kommen vor');ok(cnt[1.5]===11,'11 Vorteile (6 + 3 im Kreis, 2 bei Licht/Schatten): '+cnt[1.5]);
 ok(cnt[.75]===9,'9 Nachteile (6 + 3 im Kreis): '+cnt[.75]);ok(cnt[1]===101,'101 neutrale Paarungen (darunter 11 gleiche Elemente): '+cnt[1])}
ok(ELS.every(e=>mult(e,e)===1),'gleiches Element gegen gleiches: immer 1');

console.log('3) Gegenseitigkeit (Symmetrie)');
{let sym=true,why='';for(const a of ELS)for(const d of ELS){if(a===d)continue;const x=mult(a,d),y=mult(d,a);
  const paired=PAIRED[a]&&PAIRED[d]&&BEATS[a]===d;
  if(x===1.5&&!(paired?y===1.5:y===.75)){sym=false;why=a+'/'+d}
  if(x===.75&&y!==1.5){sym=false;why=a+'/'+d}
  if(x===1&&y!==1){sym=false;why=a+'/'+d}}
 ok(sym,'Vorteil des einen ist Nachteil des anderen, neutral bleibt neutral'+(why?' (Fehler bei '+why+')':''))}
ok(ELS.every(a=>ELS.filter(d=>mult(a,d)===1.5).length===1),'jedes Element hat genau einen Gegner, den es um ×1,5 übertrifft');
ok(ELS.every(a=>ELS.filter(d=>mult(d,a)===1.5).length===1),'jedes Element wird von genau einem Gegner um ×1,5 übertroffen');
ok(ELS.filter(a=>ELS.some(d=>mult(a,d)===.75)).length===9,'9 Elemente haben einen Gegner, gegen den sie ×0,75 machen (alle außer Licht und Schatten)');
ok(ELS.every(a=>ELS.some(d=>mult(d,a)>1)),'zu jedem Element gibt es einen, der es schlägt (der Schild-Wechsel im Kampf findet immer einen)');

console.log('4) Licht und Schatten');
ok(mult('licht','schatten')===1.5&&mult('schatten','licht')===1.5,'gegeneinander beide ×1,5 (kein Nachteil)');
ok(mult('licht','schatten')===mult('schatten','licht'),'Licht/Schatten genau gleich in beide Richtungen');
for(const e of['licht','schatten']){const rest=ELS.filter(x=>x!==e&&!PAIR.includes(x));
  ok(rest.length===9&&rest.every(x=>mult(e,x)===1&&mult(x,e)===1),e+': gegen die 9 anderen Elemente weder Vorteil noch Nachteil, in beide Richtungen')}
ok(!ELS.some(e=>!PAIR.includes(e)&&(BEATS[e]==='licht'||BEATS[e]==='schatten')),'kein anderes Element ist auf Licht oder Schatten ausgerichtet');
ok(!ELS.some(e=>PAIR.includes(e)&&!PAIR.includes(BEATS[e])),'Licht und Schatten zielen nur aufeinander');

console.log('5) Kreise bleiben unter sich');
{const ring=e=>RING6.includes(e)?'a':RING3.includes(e)?'b':'c';let cross=true;for(const a of ELS)for(const d of ELS)if(ring(a)!==ring(d)&&mult(a,d)!==1)cross=false;
 ok(cross,'zwischen verschiedenen Kreisen (Glut-Kreis, Zeit-Kreis, Licht/Schatten) immer ×1')}
ok(['glut','flut','hain','erde','sturm','frost'].every(e=>RING6.includes(e))&&mult('glut','hain')===1.5&&mult('hain','glut')===.75&&mult('frost','glut')===1.5,'Beispiele: Glut > Hain, Hain unterliegt Glut, Frost > Glut');
ok(mult('zeit','aether')===1.5&&mult('aether','seuche')===1.5&&mult('seuche','zeit')===1.5&&mult('aether','zeit')===.75,'Beispiele: Zeit > Äther > Seuche > Zeit');

console.log('6) Zufallsproben mit festem Seed');
{const rnd=seeded(8),N=20000;let good=0,sym=0;for(let i=0;i<N;i++){const a=ELS[seededInt(rnd,11)],d=ELS[seededInt(rnd,11)];if(mult(a,d)===expected(a,d))good++;
  const x=mult(a,d),y=mult(d,a);if(a===d||(x===1.5&&(PAIRED[a]&&PAIRED[d]?y===1.5:y===.75))||(x===.75&&y===1.5)||(x===1&&y===1))sym++}
 ok(good===N,N+' zufällige Paarungen stimmen mit dem Soll-Wert ('+good+')');ok(sym===N,N+' zufällige Paarungen sind gegenseitig stimmig ('+sym+')')}

console.log('7) Unbekannte Werte und Reinheit');
ok(mult('x','y')===1&&mult('glut','x')===1&&mult('x','glut')===1,'unbekanntes Element: neutral (×1)');
ok(mult(undefined,'glut')===1&&mult('glut',undefined)===1&&mult(null,'licht')===1,'fehlendes Element auf einer Seite: neutral');
{const before=JSON.stringify([BEATS,PAIRED]);for(let i=0;i<5000;i++)mult(ELS[i%11],ELS[(i*7)%11]);ok(JSON.stringify([BEATS,PAIRED])===before,'mult verändert BEATS und PAIRED nicht')}
{let same=true;for(let i=0;i<200;i++)if(mult('glut','hain')!==mult('glut','hain'))same=false;ok(same,'mult liefert immer dasselbe (kein Zufall, kein Zustand)')}

console.log('8) Einbindung im Spiel (Quelltext)');
{const g=strip(fs.readFileSync(path.join(dir,'game.js'),'utf8')),d=strip(fs.readFileSync(path.join(dir,'data.js'),'utf8'));
 ok(/const m=mult\(elem\|\|att\.el,def\.el\)/.test(g),'game.js: Trefferberechnung nutzt mult(Angreifer, Verteidiger)');
 ok((g.match(/\bmult\(/g)||[]).length>=2,'game.js benutzt mult an mehr als einer Stelle');
 ok(!/BEATS\s*=|PAIRED\s*=/.test(g),'game.js definiert BEATS und PAIRED nicht noch einmal');
 ok(/const BEATS=/.test(d)&&/const PAIRED=/.test(d)&&/const mult=/.test(d),'data.js ist die einzige Quelle für BEATS, PAIRED und mult');
 for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.js')&&f!=='data.js')){const t=strip(fs.readFileSync(path.join(dir,f),'utf8'));ok(!/const BEATS|let BEATS|var BEATS|const PAIRED|const mult=/.test(t),f+': keine zweite Elementtabelle')}}

console.log(bad?`\n${bad} von ${n} Prüfungen FEHLGESCHLAGEN`:`Alle ${n} Elementrad-Tests bestanden`);process.exit(bad?1:0);
