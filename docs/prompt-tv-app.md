# Prompt für die TV-App (Fire TV Stick, eigene Kachel auf dem Startbildschirm)

Erst angehen, wenn Schritt 1 aus prompt-lucas.md spielbar ist. Zum Einfügen in den Coding-Agenten.

---

Lies AGENTS.md. Baue im Ordner tv-app/ eine minimale Android-App für den Fire TV Stick
3. Generation (Fire OS 7, Android 9, API 28), die unser Spiel im Vollbild zeigt.

- Eine einzige Activity mit einer WebView, die https://ente-und-hase.vercel.app/ lädt.
  So ist nach jedem Push automatisch die neueste Version auf dem Fernseher, ohne Neuinstallation.
- WebView: JavaScript an, DOM-Storage an, Hardware-Beschleunigung an,
  mediaPlaybackRequiresUserGesture aus (Musik startet ohne Klick), Bildschirm bleibt an,
  Querformat, immersiver Vollbildmodus, keine Adressleiste.
- Fernbedienung: Steuerkreuz und Auswahltaste kommen als Pfeiltasten und Enter in der Seite an.
  Zurück-Taste: einmal drücken zeigt "Nochmal drücken zum Beenden".
- Kein Netz: einfache Seite "Keine Verbindung" mit "Nochmal versuchen".
- Manifest: Intent-Filter mit android.intent.category.LEANBACK_LAUNCHER, Banner 320x180
  (android:banner) mit dem Schriftzug "Ente und Hase", uses-feature android.software.leanback
  und android.hardware.touchscreen jeweils required=false. minSdk 25, targetSdk 34.
  App-ID site.vercel.enteundhase, Name "Ente und Hase".
- .github/workflows/tv-app.yml: baut bei jedem Push, der tv-app/ ändert, und auf Knopfdruck
  (workflow_dispatch) die Debug-APK und hängt sie als Artefakt "ente-und-hase-tv" an den Lauf.
  Kein Android Studio auf unseren Laptops nötig.
- tv-app/INSTALLIEREN.md: Schritt für Schritt auf Deutsch:
  1. Am Stick: Einstellungen > Mein Fire TV > Info > siebenmal auf den Gerätenamen drücken,
     dann Entwickleroptionen > ADB-Debugging an. IP-Adresse steht unter Info > Netzwerk.
  2. Am Laptop: winget install Google.PlatformTools
  3. adb connect <IP-des-Sticks>:5555 und die Abfrage am Fernseher bestätigen
  4. adb install -r ente-und-hase-tv.apk
  Die App steht danach unter "Meine Apps" und lässt sich nach vorne auf den Startbildschirm legen.

Prüfe, dass der GitHub-Lauf grün ist, und sag mir, wo ich die APK herunterlade.
