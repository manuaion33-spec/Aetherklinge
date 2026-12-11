# Aetherklingen – Android-App

Das Spiel als installierbare Android-App (APK), verpackt mit Capacitor.

## Weg 1: APK automatisch von GitHub bauen lassen (ohne eigenen PC-Aufwand)

1. Auf github.com ein neues, leeres Repository anlegen (z. B. `aetherklingen`).
2. Den Inhalt dieses Ordners hochladen (ohne `node_modules`).
3. Unter **Actions** startet „APK bauen“ automatisch (oder dort auf **Run workflow** tippen).
4. Nach ca. 5 Minuten erscheint die APK unter **Releases** (rechts auf der Repository-Seite).
   Fester Link zum Weitergeben: `https://github.com/manuaion33-spec/aetherklinge/releases/latest/download/Aetherklingen.apk`
5. Die Datei `Aetherklingen.apk` auf dem Handy öffnen.
   Android fragt einmalig, ob Apps aus dieser Quelle installiert werden dürfen – erlauben.

## Weg 2: Selbst bauen mit Android Studio

1. Node.js (ab Version 20) und Android Studio installieren.
2. In diesem Ordner: `npm install` und danach `npx cap sync android`
3. `npx cap open android` öffnet das Projekt in Android Studio.
4. Handy per USB verbinden (USB-Debugging aktiv) und auf ▶ tippen – oder
   **Build → Build App Bundle(s) / APK(s) → Build APK(s)**.

## Spiel aktualisieren

Die Spieldateien liegen in `www/`. Nach Änderungen `npx cap sync android` ausführen und neu bauen.

## Hinweise

- Die App läuft komplett offline, die Schriften sind eingebaut.
- Der Spielstand wird auf dem Gerät gespeichert. Beim Deinstallieren geht er verloren.
- Es ist eine Debug-APK zum Selbstinstallieren. Für den Google Play Store braucht es eine signierte Release-Version.
