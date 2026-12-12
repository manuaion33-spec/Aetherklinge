/* Siehe CLAUDE.md · Prüft Beschwörungsraten und Garantie ohne Browser.  Start: node tests/raten.js */
const vm=require('vm'),fs=require('fs');const ctx={Math,console};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..','www','rates.js'),'utf8')+';this.X={SUMMON,rollWeighted,pullTier,rateTotal,ratePct,rateCheck}',ctx);const {SUMMON,rollWeighted,pullTier,rateTotal,ratePct,rateCheck}=ctx.X;
let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log('FEHLER:',m)}};
const W=SUMMON.weights,T=rateTotal(W);console.log('Summe',T,'rateCheck',JSON.stringify(rateCheck()));
/* 1) lückenlos: jeder ganzzahlige Würfelwert 0..T-1 ergibt genau die Gewichte */
const cnt={};for(let k=0;k<T;k++){const t=rollWeighted(W,1,()=>(k+.5)/T);cnt[t]=(cnt[t]||0)+1}
for(const t in W)ok(cnt[t]===W[t],'Stufe '+t+': '+cnt[t]+' statt '+W[t]);
console.log('1) alle',T,'Würfelwerte: Anzahl je Stufe == Gewicht:',Object.keys(W).every(t=>cnt[t]===W[t]));
/* 2) Ränder */
ok(rollWeighted(W,1,()=>0)===1,'rnd=0');ok(rollWeighted(W,1,()=>1-2**-53)===14,'rnd=max');ok(rollWeighted(W,1,()=>1)===14,'rnd=1 (nicht konform) darf nicht überlaufen');
ok(rollWeighted(W,1,()=>.9999999999999999)===14,'rnd knapp unter 1');
/* 3) Untergrenze: nur Stufen >=min, Verhältnisse bleiben */
for(const min of[3,5,6,10]){const sub=Object.keys(W).map(Number).filter(t=>t>=min),S=sub.reduce((a,t)=>a+W[t],0),c={};for(let k=0;k<S;k++){const t=rollWeighted(W,min,()=>(k+.5)/S);c[t]=(c[t]||0)+1}
  ok(sub.every(t=>c[t]===W[t])&&Object.keys(c).every(t=>+t>=min),'min '+min);}
console.log('3) Untergrenzen 3/5/6/10 exakt');
/* 4) Mythisch bleibt wie vorher: 70/24/6 und bei min 4: 20 % auf 5 */
{const M=SUMMON.myth,S=rateTotal(M);const c={};for(let k=0;k<S;k++){const t=rollWeighted(M,3,()=>(k+.5)/S);c[t]=(c[t]||0)+1}ok(c[3]===70&&c[4]===24&&c[5]===6,'myth');
 const c2={};for(let k=0;k<30;k++){const t=rollWeighted(M,4,()=>(k+.5)/30);c2[t]=(c2[t]||0)+1}ok(c2[5]===6&&c2[4]===24,'myth min4 = 20% auf 5');console.log('4) Mythisch 70/24/6 und min4 = 20 % Stufe 5')}
/* 5) Pity: nie mehr als pityAfter Züge ohne Stufe>=5; Jackpots werden nicht herabgestuft; Reset bei jeder Stufe>=5 */
function mk(s){let a=s>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
{const st={pity:0},R=mk(7);let run=0,maxRun=0,forced=0,N=2000000;const hist={};
 for(let i=0;i<N;i++){const t=pullTier(st,W,1,R);hist[t]=(hist[t]||0)+1;if(t>=5)run=0;else{run++;if(run>maxRun)maxRun=run}}
 ok(maxRun<=SUMMON.pityAfter-1,'Garantie überschritten: '+maxRun);console.log('5) längste Serie ohne Stufe>=5 in',N,'Zügen:',maxRun,'(Grenze',SUMMON.pityAfter-1+')');
 /* Verteilung gegen Soll (Chi-Quadrat, Pity wirkt kaum, weil Stufe>=5 mit ~11 % fällt) */
 let chi=0;for(const t in W){const e=N*W[t]/T;chi+=(hist[t]-e)**2/e}console.log('   Chi² (13 Freiheitsgrade, Grenze 95 %: 22.4):',chi.toFixed(1));ok(chi<40,'Chi² zu groß '+chi)}
/* 5b) erzwungene Garantie: Gewichte nur Stufe 1 -> nach 60 Zügen genau Stufe 5, danach Zähler 0 */
{const st={pity:0},only={1:1};const out=[];for(let i=0;i<130;i++)out.push(pullTier(st,only,1,()=>0.5));
 const idx=out.map((t,i)=>t>=5?i+1:0).filter(Boolean);ok(JSON.stringify(idx)===JSON.stringify([60,120]),'Garantie bei 60/120: '+idx);ok(out.filter(t=>t>=5).every(t=>t===5),'Garantie hebt nur auf 5');console.log('5b) Garantie greift bei Zug',idx.join(', '),'und hebt auf Stufe 5')}
/* 5c) ein gewürfelter Jackpot bei pity>=60 wird NICHT auf 5 gesenkt */
{const st={pity:59};const t=pullTier(st,{14:1},1,()=>0);ok(t===14&&st.pity===0,'Jackpot bei Garantie');console.log('5c) Jackpot bei fälliger Garantie bleibt Stufe',t,'Zähler',st.pity)}
/* 6) 10er-Garantie über rollWeighted min */
{const R=mk(3),n=200000;let low=0;for(let i=0;i<n;i++){const t=rollWeighted(W,3,R);if(t<3)low++}ok(low===0,'min3');console.log('6) 10er-Untergrenze 3: 0 Ausreißer in',n,'Würfen')}
/* 7) Wahrscheinlichkeiten */
const P=t=>ratePct(t).toFixed(3);console.log('7) Wahrscheinlichkeit Stufe >=6 je Zug:',(Object.keys(W).filter(t=>t>=6).reduce((a,t)=>a+W[t],0)/T*100).toFixed(3),'%  >=10:',(Object.keys(W).filter(t=>t>=10).reduce((a,t)=>a+W[t],0)/T*100).toFixed(3),'%');
console.log(bad?'ERGEBNIS: '+bad+' FEHLER':'ERGEBNIS: alle Ratentests bestanden')
