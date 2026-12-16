/* Stufen-Glanz 14★–20★ und Klassen-Handschrift Tank, Krieger, Berserker (Patch 4.42, CLAUDE.md §93).
   Aufruf: node tests/stufenglanz.js <www> [port]
   Ohne Port: Daten (Stufen-Leiter, Klassen, Pläne, Grafikstufen), Quelltext (Bild-Schleife, Einbindung, Speicher, Ladereihenfolge).
   Mit Port (Playwright, 360×640): Rand, Glanz und Funkeln je Stufe gegen dasselbe Bild ohne Glanz gemessen, nichts über dem Kopf,
   Klassen-Aura lässt Gesicht und Oberkörper frei, Karten (Team, Kampf), Heldenseite (freie Spalte), Zwischenspeicher, Zeit, Grafikstufen. */
const fs=require('fs'),vm=require('vm'),W=process.argv[2]||'www',PORT=process.argv[3];let ok_=0,bad=0;
const ok=(c,n)=>{if(c){ok_++}else{bad++;console.log('✗ '+n)}};
const src=n=>fs.readFileSync(W+'/'+n,'utf8');
const strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:'"\\])\/\/[^\n]*/g,'$1');
const sb={Math,Object,Array,Number,String,JSON,parseInt};vm.createContext(sb);
vm.runInContext(src('stufenaura.js').replace(/\bconst STAUR=/,'var STAUR='),sb);
vm.runInContext(src('stufenglanz.js').replace(/\bconst SGLZ=/,'var SGLZ='),sb);
const G=sb.SGLZ,S=sb.STAUR,R=[14,15,16,17,18,19,20];

/* ── 1. Stufen-Leiter: jede Stufe bringt eine NEUE Form, einmal eingeschaltet bleibt sie ── */
ok(G&&G.MINR===14&&G.MAXR===20&&Object.isFrozen(G.LADDER),'Daten: Stufen 14 bis 20, eingefroren');
ok(R.every(r=>G.LADDER[r]&&Object.isFrozen(G.LADDER[r].rim)&&Object.isFrozen(G.LADDER[r].card)),'jede Stufe hat eingefrorene Bausteine');
const NUM=[['rim','w'],['rim','glow'],['rim','lines'],['rim','run'],['rim','prism'],['rim','spike'],['sheen','n'],['sheen','cross'],
  ['spark','n'],['spark','z'],['spark','pts'],['spark','x'],['spark','prism'],['spark','mote'],['spark','flare'],['motif','lv'],
  ['card','bw'],['card','glow'],['card','ring'],['card','gems'],['card','halo'],['card','pulse'],['card','crest']];
/* neue Formen: Schalter oder Anzahl, die eine sichtbar andere Gestalt ergibt (nicht nur Größe oder Helligkeit) */
const FORM=[['rim','lines'],['rim','run'],['rim','prism'],['sheen','n'],['sheen','cross'],['spark','pts'],['spark','x'],['spark','prism'],['spark','flare'],
  ['card','ring'],['card','gems'],['card','halo'],['card','pulse'],['card','crest']];
const on=(r,[a,b])=>a==='rim'&&b==='glow'?(G.LADDER[r].rim.glow>0?1:0):a==='rim'&&b==='spike'?(G.LADDER[r].rim.spike>0?1:0):a==='spark'&&b==='mote'?(G.LADDER[r].spark.mote>0?1:0):G.LADDER[r][a][b];
for(let i=1;i<R.length;i++){const p=R[i-1],r=R[i];
  const down=NUM.filter(([a,b])=>G.LADDER[r][a][b]<G.LADDER[p][a][b]).map(x=>x.join('.'));
  ok(!down.length,r+'★: keine Form fällt gegenüber '+p+'★ weg ('+down.join(',')+')');
  const neu=FORM.concat([['rim','glow'],['rim','spike'],['spark','mote']]).filter(k=>on(r,k)>on(p,k)).map(x=>x.join('.'));
  ok(neu.length>=1,r+'★: mindestens eine neue Form ('+neu.join(',')+')');
  ok(G.score(r)>G.score(p),r+'★: Wertung steigt ('+G.score(p).toFixed(2)+' → '+G.score(r).toFixed(2)+')');
  ok(G.LADDER[r].motif.lv===G.LADDER[p].motif.lv+1,r+'★: Klassen-Aura eine Ausbaustufe höher')}
ok(new Set(R.map(r=>JSON.stringify(G.LADDER[r]))).size===7,'alle sieben Stufen sind verschieden');
ok(R.every(r=>G.LADDER[r].sheen.prism===0),'kein Regenbogen-Glanz auf der Figur (den zeichnet ARMFX ab 18)');
ok(R.every(r=>G.LADDER[r].spark.n<=14&&G.LADDER[r].spark.mote<=8&&G.LADDER[r].rim.lines<=3&&G.LADDER[r].sheen.n+G.LADDER[r].sheen.cross<=4),'Mengen gedeckelt (Funken ≤ 14, Teilchen ≤ 8, Linien ≤ 3, Bänder ≤ 4)');
ok(R.every(r=>typeof G.LADDER[r].n==='string'&&G.LADDER[r].neu.length>8),'jede Stufe hat Namen und Text für das Evolutionsfenster');
ok(G.clampR(13)===0&&G.clampR(5)===0&&G.clampR(25)===20&&G.clampR(17)===17&&G.plan(13,'tank',0)===null,'unter 14 nichts, über 20 gilt 20');

/* ── 2. Klassen-Handschrift ── */
const K=['tank','atk','ber'];
ok(K.every(k=>G.CLS[k]&&G.CLS[k].motif)&&G.CLS.base&&!G.CLS.base.motif,'drei Klassen mit eigener Aura, Standard ohne Aura');
for(const f of['motif','spark','sheen','card','n2'])ok(new Set(K.concat('base').map(k=>G.CLS[k][f])).size===4,'Klassen unterscheiden sich in '+f);
ok(K.every(k=>G.CLS[k].n.length===7&&G.CLS[k].n.every((v,i,a)=>!i||v>=a[i-1])),'Zahl der Formen steigt mit der Ausbaustufe');
ok(G.CLS.tank.n[6]<=6&&G.CLS.atk.n[6]<=6,'höchstens 6 Begleiter (Schilde, Klingen, §7)');
ok(G.CLS.ber.beat===1&&G.CLS.tank.beat===0&&G.CLS.atk.beat===0,'nur der Berserker pulsiert im Herzschlag');
ok(G.kindOf({role:'tank'})==='tank'&&G.kindOf({role:'atk'})==='atk'&&G.kindOf({role:'ber'})==='ber'&&G.kindOf({role:'mag'})==='base'&&G.kindOf(null)==='base','Klasse aus der Rolle');
{const hx=/^#[0-9a-f]{6}$/;let good=true,same=true,gq=true;
  for(const r of R)for(const k of K.concat('base'))for(let q=0;q<3;q++){const p=G.plan(r,k,q);
    for(const c in p.col)if(!hx.test(p.col[c]))good=false;if(G.plan(r,k,q)!==p)same=false;if(!Object.isFrozen(p)||!Object.isFrozen(p.rim))same=false;
    if(q===2&&(p.rim.glow||p.rim.run||p.rim.spike||p.spark.n||p.sheen.n||p.motif.ext))gq=false;
    if(q===1&&(p.spark.n>G.plan(r,k,0).spark.n||p.spark.mote||p.sheen.cross||p.motif.ext>3))gq=false}
  ok(good,'alle Farben #rrggbb (für hexA und CSS)');ok(same,'Pläne eingefroren und nur einmal gebaut');ok(gq,'Grafikstufe Mittel weniger, Sparsam nur Rand');
  ok(R.every(r=>G.plan(r,'tank',0).col.main===S.COL[r][0]),'Stufenfarbe aus STAUR.COL (eine Quelle)')}
ok(/Bollwerk/.test(G.neuText(16,{role:'tank'}))&&/Klinge/.test(G.neuText(17,{role:'atk'}))&&/Blutrausch/.test(G.neuText(20,{role:'ber'}))&&G.neuText(13,{role:'ber'})==='','Text für das Evolutionsfenster je Klasse');
{let fine=true;for(let i=0;i<200;i++){const v=G.rnd(i,3),b=G.beat(i*.013);if(!(v>=0&&v<1)||G.rnd(i,3)!==v||!(b>=0&&b<1.7))fine=false}ok(fine,'feste Zahlenfolge und Herzschlag ohne Zufall')}

/* ── 3. Quelltext ── */
const FX=src('stufenglanzfx.js'),D=src('draw.js'),GM=src('game.js'),MT=src('meta.js'),IX=src('index.html'),GU=src('guard.js'),DA=src('stufenglanz.js');
const a0=FX.indexOf('---- BILD-SCHLEIFE'),a1=FX.indexOf('---- ENDE BILD-SCHLEIFE'),LOOP=strip(FX.slice(a0,a1));
ok(a0>0&&a1>a0,'Bild-Schleife markiert');
ok(!/\bnew\b|=>|\.(push|pop|shift|unshift|splice|map|filter|slice|concat|forEach|reduce|join|split|toFixed)\(/.test(LOOP),'Bild-Schleife: kein new, keine Pfeile, keine Listen-Funktionen');
ok(!/`|'\s*\+|\+\s*'|create(Radial|Linear|Conic)Gradient|createPattern|getImageData|createImageData|Math\.random|performance\.now|Date\.now/.test(LOOP),'Bild-Schleife: keine Texte, Verläufe, Bilddaten, Uhr oder Zufall');
ok(!/lighter/.test(FX)&&!/Math\.random/.test(FX+DA),'kein additives Weiß und kein Zufall (§7)');
ok(/^\s*const RIMC=new Map\(\);/m.test(FX)&&/\['Stufen-Glanz',\(\)=>SGLFX\.RIMC,\d+,\d+\]/.test(GU),'Zwischenspeicher RIMC im Wächter angemeldet');
ok(!/\bconst mult=|\bBEATS\b|\bPAIRED\b/.test(FX+DA),'keine fremden Spiel-Tabellen nachgebaut');
{const sp=D.slice(D.indexOf('if(SP){const K=HSPR.K'),D.indexOf('else if(isArt)')),b=sp.indexOf('SGLFX.back(c,h,im,ix,iy,iw,ih,t)'),i=sp.indexOf('c.drawImage(im,ix,iy,iw,ih)'),
  ar=sp.indexOf('ARMFX.draw(c,h,im,dx,dy,dw,dh,t,HSD.list[h.id].neck)'),f=sp.indexOf('SGLFX.front(c,h,im,ix,iy,iw,ih,t)'),w=sp.indexOf('WFXR.draw(c,h,t,dx,dy,K)');
  ok(b>0&&b<i&&i<ar&&ar<f&&f<w,'drawHero: Rand vor dem Bild, Glanz nach der Rüstung, vor dem Waffen-Glow');
  ok(/const GZ=t>0&&h\.r>=14&&typeof SGLFX!=='undefined'/.test(sp),'nur ab 14★ und nur bewegt (t>0: Standbilder und Messungen bleiben unberührt)');
  ok(!/new |createElement|=>|\.push\(|Math\.random|getImageData/.test(sp),'Sprite-Zweig ohne Zuteilung (auch in Kommentaren)')}
ok(/STAURFX\.under\(c,h,p\.x,p\.y,p\.s,time\);[^\n]*\n\s*if\(!h\.dead&&typeof SGLFX!=='undefined'\)SGLFX\.under\(c,h,p\.x,p\.y,p\.s,time\)/.test(GM),'Kampf: Klassen-Aura direkt nach der Stufen-Aura');
ok(/STAURFX\.under\(c,fh,x,y,s,time\);[^\n]*\n\s*if\(typeof SGLFX!=='undefined'\)SGLFX\.under\(c,fh,x,y,s,time,/.test(GM),'Heldenseite: Klassen-Aura mit freier Breite');
ok(/function sharpWarm\(\)\{[^\n]*SGLFX\.warm\(h,im\)/.test(GM)&&/buildParty\(\);sharpWarm\(\);/.test(GM),'Vorwärmen vor dem Kampf (sharpWarm)');
ok(/function fxFlush\(\)\{[^\n]*SGLFX\.flush\(\)/.test(GM),'Effektstil leert den Zwischenspeicher');
ok(/const gzTag=\(er,h\)=>/.test(GM)&&/style="--rc:\$\{RAR\[er\]\.c\}">\$\{gzTag\(er,h\)\}\$\{tileImg\(h\)\}/.test(GM),'Team-Kachel: Rahmen als erstes Kind');
ok(/angreifen">\$\{gzTag\(h\.er,h\)\}/.test(GM)&&/class="card\$\{h\.er>=10\?' tp'\+h\.er:''\}\$\{isL\?' isl':''\}"/.test(GM),'Kampfkarte: Rahmen als erstes Kind, Klassen-Attribut unverändert');
ok(/cursor:pointer">\$\{gzTag\(x\.tier,x\.h\)\}/.test(GM)&&/\$\{gzTag\(effR\(f\),f\)\}\$\{tileImg\(f\)\}/.test(MT),'Beschwörung und Fusion: Rahmen');
ok(/SGLZ\.neuText\(nx,h\)/.test(MT),'Evolutionsfenster nennt den neuen Glanz');
ok(!/Grimmar|Hrodgar|Skarn|Valka|Isgrim|Thorvald|role===.(ber|atk)./.test(GM)&&!/Blutrausch|kind==='(shield|flame|blade)'/.test(GM+MT),'keine Helden-, Rollen- oder Klassen-Namen in game.js/meta.js (Handschrift nur in stufenglanz.js)');
{const o=n=>IX.indexOf('src="'+n+'"');ok(o('stufenaurafx.js')>0&&o('stufenaurafx.js')<o('stufenglanz.js')&&o('stufenglanz.js')<o('stufenglanzfx.js')&&o('stufenglanzfx.js')<o('game.js')&&o('game.js')<o('guard.js'),'Ladereihenfolge: stufenaura → stufenglanz → stufenglanzfx → game → guard')}
ok(!fs.readdirSync(W+'/img').some(f=>/glanz|gz_/i.test(f)),'keine neuen Bilder (alles gezeichnet)');

if(!PORT){console.log('Stufen-Glanz (ohne Browser): '+ok_+'/'+(ok_+bad)+' Prüfungen bestanden');process.exit(bad?1:0)}

/* ── 4. Im Browser ── */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const TUT={tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1};
  const pg=await (await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:2})).newPage();const errs=[];pg.on('pageerror',x=>errs.push(x.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2200);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(300);
  await pg.evaluate(t=>{const S=__ae.save;S.tut=Object.assign(S.tut||{},t);S.seen=S.seen||{};S.seen['r0.in']=1;closeModal()},TUT);
  await pg.waitForFunction(()=>typeof HSPR!=='undefined'&&HSPR.ok>=36,null,{timeout:15000}).catch(()=>{});

  /* 4a. Rand/Glanz/Funkeln: gleiches Bild mit und ohne Glanz, über mehrere Zeitpunkte. Abstand zum Fuß in Bildschirm-Pixeln. */
  const A=await pg.evaluate(()=>{const cw=320,ch=300,X=160,Y=270,SC=1.5,T=[.4,1.1,1.9,2.6,3.3];const o={};
    const cv=document.createElement('canvas');cv.width=cw;cv.height=ch;const c=cv.getContext('2d',{willReadFrequently:true});
    const shot=(h,t,onx)=>{SGLFX.on=onx;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cw,ch);drawHero(c,h,X,Y,SC,t);SGLFX.on=true;return c.getImageData(0,0,cw,ch).data};
    /* Kopfzone wie beim Bauen (stufenglanzfx make): Hals aus HSD, Kopfmitte = Figur über dem Hals nahe der Mitte; je Spalte alles über dem Hals */
    const head=(base,id)=>{let x0=cw,x1=0,sx=0,sn=0;for(let i=3;i<base.length;i+=4)if(base[i]>=110){const x=((i-3)/4)%cw;if(x<x0)x0=x;if(x>x1)x1=x;sx+=x;sn++}
      const cx=sx/sn,K=HSPR.K*SC,yN=Y+(HSD.list[id].neck*HSD.h-HSD.ay)*K;let hx=0,hn=0;
      for(let i=3;i<base.length;i+=4)if(base[i]>=110){const p=(i-3)/4,x=p%cw,y=(p/cw)|0;if(y<yN&&Math.abs(x-cx)<(x1-x0)*.3){hx+=x;hn++}}
      hx=hn?hx/hn:cx;const hh=Math.max(4,Math.min((x1-x0)*.3,(x1-x0)*.17+3)),top=[];
      for(let x=Math.round(hx-hh);x<=Math.round(hx+hh);x++)top.push([x,Math.round(yN)]);return top};
    for(const id of[0,4,32,9]){o[id]={};for(let r=13;r<=20;r++){const h=Object.assign({},formOf(HEROES[id],r-HEROES[id].r),{i:0});let cov=0,above=0,col=[0,0,0],cn=0;
        const base=shot(h,1,false),HT=head(base,id),pl=SGLZ.plan(Math.max(14,r),h,GQ).rim,band=(pl.lines*pl.w+(pl.lines-1)*pl.gap+.9)*1.7*HSPR.K*SC+3;
        for(const t of T){const off=shot(h,t,false),onp=shot(h,t,true);
          for(let i=0;i<onp.length;i+=4){const d=Math.abs(onp[i]-off[i])+Math.abs(onp[i+1]-off[i+1])+Math.abs(onp[i+2]-off[i+2])+Math.abs(onp[i+3]-off[i+3]);
            if(d>40){cov++;col[0]+=onp[i];col[1]+=onp[i+1];col[2]+=onp[i+2];cn++}}
          /* Kopfzone: jedes neue Pixel muss innerhalb der Randbreite an der Figur liegen (kein Funkeln, kein Lichthof, keine Zacken über dem Kopf) */
          const b2=Math.ceil(band);for(const [x,yN] of HT)for(let y=0;y<yN;y++){const i=(y*cw+x)*4;if(!(onp[i+3]>24&&Math.abs(onp[i+3]-off[i+3])>24))continue;let near=false;
            for(let yy=Math.max(0,y-b2);yy<=y+b2&&!near;yy++)for(let xx=x-b2;xx<=x+b2;xx++){const dx=xx-x,dy=yy-y;if(dx*dx+dy*dy<=band*band&&off[(yy*cw+xx)*4+3]>=60){near=true;break}}
            if(!near)above++}}
        o[id][r]={cov:cov/T.length,above,col:cn?col.map(v=>Math.round(v/cn)):[0,0,0]}}}
    /* gleiche Zeit, zweimal gezeichnet: identisch (keine Uhr, kein Zufall, kalter Speicher zeichnet sofort voll) */
    SGLFX.flush();const h=Object.assign({},formOf(HEROES[33],7),{i:0}),p1=shot(h,1.7,true),p2=shot(h,1.7,true);let diff=0;for(let i=0;i<p1.length;i++)if(p1[i]!==p2[i])diff++;o.det=diff;
    return o});
  for(const id of[0,4,32,9]){const T=A[id];ok(T[13].cov===0,'#'+id+' 13★: kein Glanz');
    for(let r=14;r<=20;r++){ok(T[r].cov>150,'#'+id+' '+r+'★: Glanz sichtbar ('+Math.round(T[r].cov)+' Pixel)');ok(T[r].above===0,'#'+id+' '+r+'★: über dem Kopf nur der Rand, kein Funkeln, kein Lichthof ('+T[r].above+')')}
    const g=T[20].cov/T[14].cov;ok(g>1.6,'#'+id+': 20★ deutlich mehr Glanz als 14★ (×'+g.toFixed(2)+')');
    for(let r=15;r<=20;r++){const a=T[r-1].col,z=T[r].col,dc=Math.abs(a[0]-z[0])+Math.abs(a[1]-z[1])+Math.abs(a[2]-z[2]),dv=T[r].cov/T[r-1].cov;
      ok(dc>24||dv>1.12,'#'+id+' '+(r-1)+'★ → '+r+'★: sichtbarer Sprung (Farbe Δ'+dc+', Fläche ×'+dv.toFixed(2)+')')}}
  ok(A.det===0,'zweimal gleiche Zeit gezeichnet: identisch ('+A.det+' abweichende Werte)');

  /* 4b. Klassen-Aura allein: zeichnet je Stufe, mehr Formen mit der Stufe, Gesicht und Oberkörper (um die Körpermitte) bleiben frei */
  const M=await pg.evaluate(()=>{const o={};const cv=document.createElement('canvas');cv.width=300;cv.height=320;const c=cv.getContext('2d',{willReadFrequently:true});
    const mx=(x0,y0,w,h)=>{const d=c.getImageData(Math.round(x0),Math.round(y0),w,h).data;let m=0;for(let i=3;i<d.length;i+=4)if(d[i]>m)m=d[i];return m};
    for(const id of[0,1,4,5,32,34]){o[id]={};const H=HEROES[id];for(let r=13;r<=20;r++){const u=Object.assign({},formOf(H,r-H.r),{i:0}),A=heroAnchor(u),ax=150+A.x;let any=0,face=0,body=0,px=0;
        for(let k=0;k<10;k++){c.clearRect(0,0,300,320);SGLFX.under(c,u,150,290,1,k*.41);const d=c.getImageData(0,0,300,320).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>30)n++;px+=n;any=Math.max(any,n);
          face=Math.max(face,mx(ax-15,290-94,30,36));body=Math.max(body,mx(ax-22,290-58,44,36))}
        o[id][r]={any,face,body,px:px/10}}}
    return o});
  for(const id of[0,1,4,5,32,34]){const T=M[id];ok(T[13].any===0,'#'+id+' 13★: keine Klassen-Aura');
    for(let r=14;r<=20;r++){ok(T[r].any>40,'#'+id+' '+r+'★: Klassen-Aura sichtbar');ok(T[r].face===0&&T[r].body===0,'#'+id+' '+r+'★: Gesicht und Oberkörper frei ('+T[r].face+'/'+T[r].body+')')}
    ok(T[20].px>T[14].px*1.4,'#'+id+': Aura wächst von 14★ bis 20★ (×'+(T[20].px/T[14].px).toFixed(2)+')')}

  /* 4c. Grafikstufen: Sparsam zeichnet nur den Rand (weniger als Hoch), keine Aura */
  const Q=await pg.evaluate(()=>{const o={};const cv=document.createElement('canvas');cv.width=320;cv.height=300;const c=cv.getContext('2d',{willReadFrequently:true});const g0=GQ;
    const cnt=()=>{const d=c.getImageData(0,0,320,300).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>30)n++;return n};
    for(const q of[0,2]){GQ=q;const h=Object.assign({},formOf(HEROES[32],19),{i:0});let a=0,u=0;for(let k=0;k<6;k++){c.clearRect(0,0,320,300);drawHero(c,h,160,270,1.4,k*.5+.3);a+=cnt();c.clearRect(0,0,320,300);SGLFX.under(c,h,160,270,1.4,k*.5);u+=cnt()}o[q]={a,u}}
    GQ=g0;SGLFX.flush();return o});
  ok(Q[2].a<Q[0].a&&Q[2].u===0,'Grafikstufe Sparsam: weniger Glanz, keine Klassen-Aura ('+Q[0].a+' → '+Q[2].a+', Aura '+Q[2].u+')');

  /* 4d. Stufe 14 bleibt dunkler als Stufe 9 (schwarze Rüstung, wie tests/helden-sprites.js) */
  const Dk=await pg.evaluate(()=>{const cv=document.createElement('canvas');cv.width=300;cv.height=300;const c=cv.getContext('2d',{willReadFrequently:true}),out=[];
    const mean=()=>{const d=c.getImageData(0,0,300,300).data;let s=0,n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>40){s+=(d[i]+d[i+1]+d[i+2])/3;n++}return n?s/n:0};
    for(const id of[0,9,22,4,32]){const m=[];for(const ev of[8,13]){c.clearRect(0,0,300,300);drawHero(c,formOf(HEROES[id],ev),150,220,1.6,.5);m.push(mean())}out.push([id,m[0],m[1]])}return out});
  ok(Dk.every(([,a,z])=>z<a),'Stufe 14 bleibt dunkler als Stufe 9 ('+Dk.map(([i,a,z])=>i+':'+Math.round(a)+'→'+Math.round(z)).join(' ')+')');

  /* 4e. Team-Kacheln 360×640: Rahmen als erstes Kind, deckt die Kachel genau, fängt keine Tipps ab */
  const TM=await pg.evaluate(async()=>{const S=__ae.save,ids=[0,1,4,5,32,33,34,9];for(const id of ids){if(!S.owned[id])gainHero(HEROES[id],1)}
    ids.forEach((id,i)=>{const o=S.owned[id];o.ev=Math.min(maxEv(HEROES[id]),13+i);o.lv=maxLv(HEROES[id])});S.owned[9].ev=5;closeModal();show('vTeam');await new Promise(r=>setTimeout(r,700));
    const out=[];for(const id of ids){const t=document.querySelector('#grid .tile[data-h="'+id+'"]');if(!t){out.push({id,miss:1});continue}t.scrollIntoView({block:'center'});await new Promise(r=>setTimeout(r,60));
      const g=t.querySelector('.gz'),tr=t.getBoundingClientRect(),gr=g&&g.getBoundingClientRect(),lv=t.querySelector('.lv').getBoundingClientRect(),cs=g&&getComputedStyle(g);
      const hit=document.elementFromPoint(tr.left+tr.width/2,tr.top+tr.height*.4);
      out.push({id,er:effR(HEROES[id]),gz:!!g,first:!!g&&t.firstElementChild===g,cls:g?g.className:'',fit:!!g&&Math.abs(gr.left-tr.left-t.clientLeft)<1.5&&Math.abs(gr.width-t.clientWidth)<1.5&&Math.abs(gr.height-t.clientHeight)<1.5,
        pe:cs?cs.pointerEvents:'',z:cs?cs.zIndex:'',shadow:cs?cs.boxShadow!=='none':false,hit:!!hit&&t.contains(hit),lvIn:lv.left>=tr.left&&lv.right<=tr.right,w:tr.width,ow:getComputedStyle(t).boxShadow})}
    return out});
  for(const r of TM){if(r.miss){ok(false,'Kachel #'+r.id+' fehlt');continue}
    if(r.er>=14){ok(r.gz&&r.first&&r.fit,'Kachel #'+r.id+' ('+r.er+'★): Rahmen als erstes Kind, deckt die Kachel');ok(new RegExp('\\bg'+r.er+'\\b').test(r.cls)&&/\bk(tank|atk|ber|base)\b/.test(r.cls),'Kachel #'+r.id+': Stufe und Klasse am Rahmen ('+r.cls+')');
      ok(r.pe==='none'&&r.z==='auto'&&r.shadow,'Kachel #'+r.id+': ohne Tipp-Fang, unter den Abzeichen, mit Ring');ok(r.hit&&r.lvIn,'Kachel #'+r.id+': Tippen trifft die Kachel, Level-Abzeichen sichtbar')}
    else ok(!r.gz,'Kachel #'+r.id+' ('+r.er+'★): kein Rahmen unter 14')}
  {const cls=TM.filter(r=>r.gz).map(r=>r.cls.split(' ').find(x=>/^k/.test(x)));ok(new Set(cls).size>=3,'drei Klassen-Rahmen in der Team-Liste ('+[...new Set(cls)].join(',')+')')}
  {const sh=new Set(TM.filter(r=>r.gz).map(r=>r.ow));ok(sh.size>=4,'Außenleuchten je Stufe verschieden ('+sh.size+' Varianten)')}

  /* 4f. Kampf 360×640: Karten mit Rahmen, Zustände bleiben sichtbar, keine Neuberechnung im Kampf, Speicher in der Grenze */
  await pg.evaluate(()=>{const S=__ae.save;S.team=[0,4,32,1,33];[[0,20],[4,17],[32,19],[1,15],[33,14]].forEach(([id,r])=>{S.owned[id].ev=r-HEROES[id].r});const T=S.twr;T.best=9;closeModal();runTower(10)});
  await pg.waitForTimeout(2600);
  const BT=await pg.evaluate(async()=>{const o={};const cards=[...document.querySelectorAll('#party .card')];o.n=cards.length;
    o.cards=cards.map(c=>{const g=c.querySelector('.gz'),r=c.getBoundingClientRect(),img=c.querySelector('img').getBoundingClientRect();return{gz:!!g,first:!!g&&c.firstElementChild===g,cls:g?g.className:'',h:Math.round(r.height),
      ins:r.left>=-.5&&r.right<=360.5&&r.bottom<=640.5,imgH:Math.round(img.height),hit:c.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))}});
    const c0=cards[0];o.plain=getComputedStyle(c0).borderTopColor;c0.classList.add('ready');o.ready=getComputedStyle(c0).borderTopColor;c0.classList.remove('ready');
    c0.classList.add('ko');o.ko=getComputedStyle(c0,'::after').content;c0.classList.remove('ko');
    const b0=SGLFX.stats().build;await new Promise(r=>setTimeout(r,2000));const s=SGLFX.stats();o.built=s.build-b0;o.cache=s.cache;o.lim=s.lim;o.front=s.front;o.under=s.under;
    o.guard=GUARD.defs.some(d=>d.name==='Stufen-Glanz'&&d.map===SGLFX.RIMC);GUARD.measure();const d=GUARD.defs.find(d=>d.name==='Stufen-Glanz');o.mb=d?d.bytes/1048576:0;o.cap=d?d.mb*GUARD.K:0;
    return o});
  ok(BT.n===5&&BT.cards.every(c=>c.gz&&c.first&&c.ins&&c.hit),'Kampfkarten: alle fünf mit Rahmen, im Bild, Tippen trifft die Karte');
  ok(new Set(BT.cards.map(c=>c.h)).size===1&&new Set(BT.cards.map(c=>c.imgH)).size===1,'Kampfkarten gleich hoch, Porträt unverändert ('+BT.cards.map(c=>c.h).join('/')+')');
  ok(/\bg20\b/.test(BT.cards[0].cls)&&/\bktank\b/.test(BT.cards[0].cls)&&/\bkatk\b/.test(BT.cards[1].cls)&&/\bkber\b/.test(BT.cards[2].cls),'Kampfkarten: Stufe und Klasse ('+BT.cards.map(c=>c.cls.replace('gz ','')).join(' | ')+')');
  ok(BT.ready==='rgb(232, 196, 106)'&&BT.ready!==BT.plain,'bereit-Zustand bleibt auf 20★-Karte sichtbar (Goldrand '+BT.ready+' statt '+BT.plain+')');
  ok(/K\.O\./.test(BT.ko),'K.O.-Anzeige bleibt auf 20★-Karte ('+BT.ko+')');
  ok(BT.built===0&&BT.front>100&&BT.under>100,'Kampf: 2 s ohne Neuberechnung (vorgewärmt), Glanz und Aura laufen ('+BT.built+' neu, '+BT.front+'/'+BT.under+')');
  ok(BT.cache<=BT.lim&&BT.guard&&BT.mb<=BT.cap*1.05+1,'Zwischenspeicher in der Grenze und angemeldet ('+BT.cache+'/'+BT.lim+', '+BT.mb.toFixed(2)+' MB)');

  /* 4g. Zeit: Mehrkosten des Glanzes je Held (Stufe 20, Kampfgröße) */
  const P=await pg.evaluate(()=>{const cv=document.createElement('canvas');cv.width=360;cv.height=300;const c=cv.getContext('2d');c.canvas._d=2;const h=Object.assign({},formOf(HEROES[33],19),{i:0}),o={};
    for(const v of[false,true]){SGLFX.on=v;for(let k=0;k<30;k++){drawHero(c,h,180,260,.6,k*.03);SGLFX.under(c,h,180,260,.6,k*.03)}const t0=performance.now();
      for(let k=0;k<300;k++){c.clearRect(0,0,360,300);SGLFX.under(c,h,180,260,.6,k*.016);drawHero(c,h,180,260,.6,k*.016)}o[v]=(performance.now()-t0)/300}SGLFX.on=true;return o});
  ok(P.true-P.false<1.2,'Mehrkosten je Held (20★) '+(P.true-P.false).toFixed(3)+' ms (< 1,2 ms)');

  /* 4h. Heldenseite 360×640: alle Stufen ohne Fehler, Klassen-Aura bleibt in der freien Spalte zwischen Leiste und Knöpfen */
  const HD=await pg.evaluate(async()=>{const out=[];closeModal();let cap=null;const orig=SGLFX.under;
    SGLFX.under=function(c,u,x,y,s,t,wm){if(c===dctx)cap={u,x,y,s,t,wm};return orig(c,u,x,y,s,t,wm)};
    for(const id of[0,4,32]){const H=HEROES[id];openDetail(H);await new Promise(r=>setTimeout(r,500));
      for(let r=14;r<=20;r+=3){detForm=r-H.r;renderDetForms();detKick();cap=null;await new Promise(r=>setTimeout(r,260));if(!cap){out.push({id,r,miss:1});continue}
        const cv=document.createElement('canvas');cv.width=360;cv.height=640;const c=cv.getContext('2d',{willReadFrequently:true});let L=360,R=0;
        for(let k=0;k<6;k++){c.clearRect(0,0,360,640);orig(c,cap.u,cap.x,cap.y,cap.s,k*.4,cap.wm);const d=c.getImageData(0,0,360,640).data;
          for(let y=0;y<640;y++)for(let x=0;x<360;x++)if(d[(y*360+x)*4+3]>30){if(x<L)L=x;if(x>R)R=x}}
        out.push({id,r,wm:cap.wm,L,R,fl:detFreeL,fr:detFreeR})}}
    SGLFX.under=orig;closeModal();return out});
  for(const r of HD){if(r.miss){ok(false,'Heldenseite #'+r.id+' '+r.r+'★: Klassen-Aura nicht gezeichnet');continue}
    ok(r.wm>0&&r.fl>0&&r.fr>r.fl,'Heldenseite #'+r.id+' '+r.r+'★: freie Spalte gemessen ('+Math.round(r.fl)+'–'+Math.round(r.fr)+')');
    ok(r.L>=r.fl-3&&r.R<=r.fr+3,'Heldenseite #'+r.id+' '+r.r+'★: Klassen-Aura in der freien Spalte ('+r.L+'–'+r.R+')')}

  ok(errs.length===0,'keine Seitenfehler '+errs.join(' | ').slice(0,200));
  await b.close();console.log('Stufen-Glanz (Browser): '+ok_+'/'+(ok_+bad)+' Prüfungen bestanden');process.exit(bad?1:0)})().catch(e=>{console.log('✗ '+e.message);process.exit(1)});
