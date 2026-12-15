/* Prüft die gemeinsamen Test-Helfer (tests/lib/helfer.js). Siehe CLAUDE.md §48.  Aufruf: node tests/seed-helfer.js */
const {seeded,seededInt,chi,chiCrit}=require('./lib/helfer');let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
console.log('1) Wiederholbar');
{const a=seeded(42),b=seeded(42),c=seeded(43);let same=true,diff=false;for(let i=0;i<1000;i++){const x=a(),y=b(),z=c();if(x!==y)same=false;if(x!==z)diff=true}
 ok(same,'gleicher Seed → gleiche 1000 Zahlen');ok(diff,'anderer Seed → andere Zahlen')}
{const a=seeded(7);const first=[a(),a(),a()];const b=seeded(7);ok(first.every(v=>v===b()),'Folge beginnt bei jedem Neustart gleich')}
ok(seeded(0)()!==seeded(1)(),'Seed 0 und 1 unterscheiden sich');
console.log('2) Wertebereich und Verteilung');
{const r=seeded(2026);let lo=1,hi=0,sum=0,okR=true;const N=200000,bins=new Array(20).fill(0);
 for(let i=0;i<N;i++){const v=r();if(!(v>=0&&v<1))okR=false;if(v<lo)lo=v;if(v>hi)hi=v;sum+=v;bins[Math.min(19,Math.floor(v*20))]++}
 ok(okR,'alle Werte in [0, 1)');ok(lo<.001&&hi>.999,'deckt den Bereich ab ('+lo.toFixed(5)+' … '+hi.toFixed(5)+')');ok(Math.abs(sum/N-.5)<.005,'Mittelwert nahe 0,5 ('+(sum/N).toFixed(4)+')');
 const c=chi(bins,bins.map(()=>N/20));ok(c<chiCrit(19),'gleichmäßig über 20 Fächer: χ² '+c.toFixed(1)+' < '+chiCrit(19).toFixed(1))}
{const r=seeded(5),cnt=new Array(7).fill(0);for(let i=0;i<70000;i++)cnt[seededInt(r,7)]++;
 ok(cnt.every((v,i)=>i<7&&v>0),'seededInt trifft alle Werte 0–6');const c=chi(cnt,cnt.map(()=>10000));ok(c<chiCrit(6),'seededInt gleichmäßig: χ² '+c.toFixed(1));
 ok(seededInt(()=>0,5)===0&&seededInt(()=>1-2**-53,5)===4&&seededInt(()=>1,5)===4,'seededInt: Ränder 0, knapp unter 1 und 1 bleiben im Bereich')}
console.log('3) Aufeinanderfolgende Werte sind unabhängig genug');
{const r=seeded(99),N=100000,grid=new Array(16).fill(0);let prev=r();for(let i=0;i<N;i++){const v=r();grid[Math.min(3,Math.floor(prev*4))*4+Math.min(3,Math.floor(v*4))]++;prev=v}
 const c=chi(grid,grid.map(()=>N/16));ok(c<chiCrit(15),'Paare (vorher, nachher) gleichmäßig: χ² '+c.toFixed(1)+' < '+chiCrit(15).toFixed(1))}
console.log('4) Chi-Quadrat-Helfer');
ok(chi([10,10],[10,10])===0,'χ² bei perfekter Übereinstimmung = 0');ok(Math.abs(chi([12,8],[10,10])-.8)<1e-12,'χ² Rechenbeispiel (12/8 gegen 10/10) = 0,8');
{const ref={3:16.27,6:22.46,13:34.53,19:43.82,31:61.10,42:76.08};
 for(const df in ref)ok(Math.abs(chiCrit(+df)-ref[df])/ref[df]<.02,'Schranke für df='+df+': '+chiCrit(+df).toFixed(2)+' (Tabelle '+ref[df]+', Abweichung < 2 %)')}
console.log(bad?`\n${bad} von ${n} Prüfungen FEHLGESCHLAGEN`:`Alle ${n} Helfer-Tests bestanden`);process.exit(bad?1:0);
