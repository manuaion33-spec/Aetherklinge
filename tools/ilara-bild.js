/* Ilara, Seherin des Lichts – Story-Bild (siehe CLAUDE.md §103).
   Eigene Arbeit: das Bild wird vollständig per Canvas-Pfaden berechnet (keine Vorlage, kein Zufall).
   Aufruf: NODE_PATH=$(npm root -g) node tools/ilara-bild.js [repo]
   Schreibt assets/ui/ilara.png (Quelle, verlustfrei) und www/img/ilara.webp (Spielbild, über python3/Pillow).
   Format: transparenter Hintergrund, Blick nach rechts, Fußpunkt unten mittig (unterste Zeile = Sohle, waagrechte Mitte = Fuß). */
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const root=path.resolve(process.argv[2]||'.');
const W=360,H=560;   // Zeichenfläche in Bildpixeln; Fußpunkt (W/2, H-2)

/* Läuft im Browser: zeichnet die Figur und gibt PNG-Daten zurück. */
function paint(W,H){
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
  const OUT='#24162e',fx=W/2,fy=H-2;
  c.lineJoin='round';c.lineCap='round';
  const P=(pts,fill,lw)=>{c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=6)c.bezierCurveTo(pts[i],pts[i+1],pts[i+2],pts[i+3],pts[i+4],pts[i+5]);c.closePath();
    if(fill){c.fillStyle=fill;c.fill()}if(lw){c.strokeStyle=OUT;c.lineWidth=lw;c.stroke()}};
  const lin=(x0,y0,x1,y1,st)=>{const g=c.createLinearGradient(x0,y0,x1,y1);for(const [o,col] of st)g.addColorStop(o,col);return g};
  const rad=(x,y,r,st)=>{const g=c.createRadialGradient(x,y,0,x,y,r);for(const [o,col] of st)g.addColorStop(o,col);return g};

  /* 1. Umhang hinten, weht nach links (Blick nach rechts) */
  P([200,206, 150,230, 70,380, 58,548, 120,552, 200,552, 250,548, 246,420, 240,300, 200,206],
    lin(0,200,0,552,[[0,'#5d6fb8'],[.55,'#3e4a8e'],[1,'#2c2f66']]),4);
  P([196,232, 150,280, 92,420, 84,540, 120,544, 160,546, 186,540, 190,400, 196,300, 196,232],
    lin(0,230,0,546,[[0,'#8fa6e8'],[1,'#5463a8']]),0);   // Innenfutter

  /* 2. Haare hinten: lang, hell, fließen über den Rücken */
  P([176,122, 130,150, 112,260, 96,390, 128,402, 150,330, 168,270, 190,230, 200,200, 176,122],
    lin(0,120,0,400,[[0,'#fbf4dc'],[.6,'#eadfb8'],[1,'#cfbf8e']]),4);

  /* 3. Gewand: A-Linie, Elfenbein mit Goldsaum */
  P([186,214, 160,300, 128,452, 112,548, 160,552, 250,552, 266,548, 254,452, 232,300, 222,214],
    lin(120,0,268,0,[[0,'#d9cfb6'],[.45,'#fbf7ea'],[1,'#e4d8bb']]),4);
  P([120,520, 170,528, 220,528, 262,520, 264,540, 266,548, 210,552, 150,552, 112,548, 116,534, 118,526, 120,520],
    lin(0,520,0,552,[[0,'#f1cf6e'],[1,'#b98a2c']]),3);   // Goldsaum
  c.strokeStyle='#c99a3c';c.lineWidth=3;c.beginPath();c.moveTo(204,230);c.bezierCurveTo(206,330,204,430,198,522);c.stroke();   // Mittelborte
  c.strokeStyle='#bfb293';c.lineWidth=2;for(const [a,b,d] of [[176,320,150],[230,330,246],[160,400,136],[240,410,252]]){c.beginPath();c.moveTo(a,b);c.quadraticCurveTo((a+d)/2,b+60,d,b+120);c.stroke()}   // Falten
  /* Gürtel */
  P([172,286, 190,292, 220,292, 238,286, 240,300, 220,306, 190,306, 170,300, 172,292, 172,288, 172,286, 172,286],'#c9963a',3);
  c.fillStyle='#4fb3ff';c.strokeStyle=OUT;c.lineWidth=2.5;c.beginPath();c.ellipse(205,297,7,9,0,0,6.3);c.fill();c.stroke();

  /* 4. Schultern, Arm vorne hält den Stab (rechts) */
  P([184,206, 196,196, 224,196, 240,210, 246,230, 230,240, 200,236, 182,226, 184,206, 184,206, 184,206, 184,206],
    lin(0,196,0,240,[[0,'#ffe29a'],[1,'#c8942e']]),4);   // goldener Schulterkragen
  P([226,226, 250,250, 262,296, 266,330, 252,338, 240,330, 236,300, 222,262, 226,226, 226,226, 226,226, 226,226],
    lin(220,0,268,0,[[0,'#e8dfc6'],[1,'#fbf7ea']]),4);   // Ärmel
  /* 5. Stab */
  c.strokeStyle=OUT;c.lineWidth=11;c.beginPath();c.moveTo(286,100);c.lineTo(282,552);c.stroke();
  c.strokeStyle=lin(0,100,0,552,[[0,'#f6deb0'],[1,'#a6764a']]);c.lineWidth=6;c.beginPath();c.moveTo(286,100);c.lineTo(282,552);c.stroke();
  /* Hand am Stab */
  c.fillStyle='#f6d6b8';c.strokeStyle=OUT;c.lineWidth=3.5;c.beginPath();c.ellipse(276,328,13,11,-.3,0,6.3);c.fill();c.stroke();
  /* Stabkopf: Sichel-Fassung und Lichtkugel (dezenter Schein, kein harter Glanz) */
  c.fillStyle=rad(287,78,56,[[0,'rgba(255,248,214,.85)'],[.35,'rgba(255,232,150,.35)'],[1,'rgba(255,232,150,0)']]);c.beginPath();c.arc(287,78,56,0,6.3);c.fill();
  P([262,104, 258,70, 276,46, 300,46, 318,62, 314,92, 302,104, 310,88, 304,62, 288,56, 272,62, 268,84, 262,104, 262,104],
    lin(0,46,0,104,[[0,'#ffe9a8'],[1,'#c8902a']]),3.5);
  c.fillStyle=rad(286,80,18,[[0,'#ffffff'],[.45,'#d8f0ff'],[1,'#6fc0ff']]);c.strokeStyle=OUT;c.lineWidth=3;c.beginPath();c.arc(286,80,15,0,6.3);c.fill();c.stroke();
  c.fillStyle='#ffffff';c.beginPath();c.arc(281,75,4,0,6.3);c.fill();

  /* 6. Hals und Kopf (Dreiviertel nach rechts) */
  c.fillStyle='#ecc6a4';c.strokeStyle=OUT;c.lineWidth=3.5;c.beginPath();c.moveTo(196,188);c.lineTo(198,206);c.lineTo(216,206);c.lineTo(214,186);c.closePath();c.fill();c.stroke();
  P([174,140, 172,108, 196,88, 220,92, 244,98, 254,124, 250,150, 244,172, 226,186, 204,188, 182,178, 174,140],
    lin(170,0,252,0,[[0,'#ecc4a0'],[.5,'#f8dcc0'],[1,'#f6d6b8']]),4);
  /* Auge (rechts, Blickrichtung), Braue, Mund, Wange */
  c.fillStyle='#ffffff';c.strokeStyle=OUT;c.lineWidth=2.5;c.beginPath();c.ellipse(228,140,9,7,0,0,6.3);c.fill();c.stroke();
  c.fillStyle='#3a9cff';c.beginPath();c.arc(231,140,5,0,6.3);c.fill();c.fillStyle='#16345c';c.beginPath();c.arc(232,140,2.4,0,6.3);c.fill();
  c.fillStyle='#fff';c.beginPath();c.arc(229,138,1.6,0,6.3);c.fill();
  c.strokeStyle=OUT;c.lineWidth=3;c.beginPath();c.moveTo(218,128);c.quadraticCurveTo(229,122,240,127);c.stroke();
  c.lineWidth=2.4;c.beginPath();c.moveTo(232,168);c.quadraticCurveTo(238,171,243,167);c.stroke();
  c.beginPath();c.moveTo(247,146);c.lineTo(251,156);c.lineTo(246,158);c.stroke();   // Nase im Profil
  c.fillStyle='rgba(240,140,140,.35)';c.beginPath();c.ellipse(222,160,8,5,0,0,6.3);c.fill();
  /* Haare vorne: Pony und Strähne vor dem Ohr */
  P([170,140, 162,96, 196,70, 232,74, 252,92, 256,112, 240,104, 222,112, 204,104, 196,126, 188,150, 180,176, 172,170, 170,140],
    lin(0,70,0,176,[[0,'#fffaea'],[1,'#e6d8ae']]),4);
  c.strokeStyle='#cdbb86';c.lineWidth=2;for(const [a,b,d,e] of [[196,80,180,130],[214,78,204,104],[236,84,240,100]]){c.beginPath();c.moveTo(a,b);c.quadraticCurveTo((a+d)/2-6,(b+e)/2,d,e);c.stroke()}
  /* Diadem: schmales Goldband mit blauem Stein auf der Stirn (keine Krone über dem Kopf) */
  c.strokeStyle=OUT;c.lineWidth=7;c.beginPath();c.moveTo(178,104);c.quadraticCurveTo(212,86,250,102);c.stroke();
  c.strokeStyle='#e8c46a';c.lineWidth=4;c.beginPath();c.moveTo(178,104);c.quadraticCurveTo(212,86,250,102);c.stroke();
  c.fillStyle='#4fb3ff';c.strokeStyle=OUT;c.lineWidth=2.5;c.beginPath();c.moveTo(236,90);c.lineTo(242,98);c.lineTo(236,106);c.lineTo(230,98);c.closePath();c.fill();c.stroke();

  /* 7. Füße unter dem Saum (Sohle auf fy) */
  c.fillStyle='#c9963a';c.strokeStyle=OUT;c.lineWidth=3;
  c.beginPath();c.ellipse(fx-18,fy-6,16,6,0,0,6.3);c.fill();c.stroke();c.beginPath();c.ellipse(fx+20,fy-6,17,6,0,0,6.3);c.fill();c.stroke();
  return cv.toDataURL('image/png');
}

(async()=>{const {chromium}=require('playwright');const b=await chromium.launch(),pg=await b.newPage();
  const data=await pg.evaluate(`(${paint.toString()})(${W},${H})`);await b.close();
  const png=path.join(root,'assets/ui/ilara.png'),webp=path.join(root,'www/img/ilara.webp');
  fs.mkdirSync(path.dirname(png),{recursive:true});fs.writeFileSync(png,Buffer.from(data.split(',')[1],'base64'));
  /* Verlustbehaftetes WebP mit verlustfreiem Alpha: schlank (Ziel unter 60 KB), Kanten bleiben sauber */
  execFileSync('python3',['-I','-c',`import sys
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGBA')
bb=im.getchannel('A').getbbox()
assert bb and bb[3]>=im.height-3, 'Sohle liegt nicht auf der untersten Zeile'
im.save(sys.argv[2],'WEBP',quality=90,alpha_quality=100,method=6,exact=False)`,png,webp]);
  console.log('ilara.png',fs.statSync(png).size,'B · ilara.webp',fs.statSync(webp).size,'B');
})().catch(e=>{console.error(e);process.exit(1)});
