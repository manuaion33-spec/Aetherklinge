#!/bin/sh
# Kopiert das Spiel nach www/ und bindet die Schriften lokal ein (offline-fähig).
set -e
rm -rf www && mkdir -p www/fonts
cp ../aether/index.html ../aether/style.css ../aether/data.js ../aether/story.js ../aether/draw.js ../aether/music.js ../aether/game.js ../aether/meta.js www/
for f in cinzel-latin-700 cinzel-latin-900; do cp node_modules/@fontsource/cinzel/files/$f-normal.woff2 www/fonts/; done
for f in nunito-latin-600 nunito-latin-800 nunito-latin-900; do cp node_modules/@fontsource/nunito/files/$f-normal.woff2 www/fonts/; done
cat > www/fonts.css <<'CSS'
@font-face{font-family:Cinzel;font-weight:700;font-display:swap;src:url(fonts/cinzel-latin-700-normal.woff2) format('woff2')}
@font-face{font-family:Cinzel;font-weight:900;font-display:swap;src:url(fonts/cinzel-latin-900-normal.woff2) format('woff2')}
@font-face{font-family:Nunito;font-weight:600;font-display:swap;src:url(fonts/nunito-latin-600-normal.woff2) format('woff2')}
@font-face{font-family:Nunito;font-weight:800;font-display:swap;src:url(fonts/nunito-latin-800-normal.woff2) format('woff2')}
@font-face{font-family:Nunito;font-weight:900;font-display:swap;src:url(fonts/nunito-latin-900-normal.woff2) format('woff2')}
CSS
# Google-Fonts-Links durch lokale Schriften ersetzen
sed -i '/fonts.googleapis.com\|fonts.gstatic.com/d' www/index.html
sed -i 's#<link rel="stylesheet" href="style.css">#<link rel="stylesheet" href="fonts.css">\n<link rel="stylesheet" href="style.css">#' www/index.html
