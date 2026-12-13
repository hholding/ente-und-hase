# Regeln für dieses Projekt

Diese Datei gilt für alle, die hier Code oder Inhalte anfassen, auch für Coding-Agenten.

## Was wir bauen

Ein 3D-Jump'n'Run im Browser: eine Ente und ein Hase befreien ihre Freunde.
Vorbilder: Super Mario 64 (Bewegung, kleine offene Welt), Yoshi's Island (Flattersprung, Sammeln),
Luigi's Mansion (Freunde aus Käfigen befreien). Look: Low-Poly, gemütlich wie Stardew Valley.
Solo oder zu zweit an einem Bildschirm. Details: docs/spielidee.md.

## Technik

- Statische Website ohne Build-Schritt. Nur HTML, CSS und JavaScript-Module.
- Three.js r170 liegt lokal in vendor/ und wird per Import-Map eingebunden. Zur Laufzeit kein CDN.
- Keine Physik-Engine. Eigene einfache Kollision (Boden, Boxen, Kreise).
- Hosting: Vercel, jeder Push auf main geht live.

## Zielgerät und Budget

Das schwächste Gerät ist ein Fire TV Stick 3. Generation (PowerVR GE8300, 1 GB RAM, Silk-Browser).
Alles muss dort mit 30 Bildern pro Sekunde laufen.

- Interne Renderauflösung 1280x720, per CSS auf Vollbild skaliert. pixelRatio fest 1.
- Keine Echtzeit-Schatten (runder Fake-Schatten unter Figuren), kein Post-Processing.
- MeshToonMaterial oder MeshLambertMaterial, flat shading. Kein MeshStandardMaterial.
- Höchstens 100 Draw Calls. Gleiche Objekte als InstancedMesh, statische Welt zusammenfassen.
- Texturen höchstens 512 px, lieber Vertex-Farben. Alle Assets zusammen unter 20 MB.
- URL-Parameter: ?debug=1 zeigt FPS und Draw Calls, ?q=high erlaubt volle Auflösung auf dem Laptop.

## Ordner und wer was anfasst

| Ordner | Inhalt | Zuständig |
|---|---|---|
| src/engine/ | Renderer, Spielschleife, Eingabe, Kamera, Kollision, Netz | Lucas |
| src/game/ | Spieler, Freunde, Käfige, Nebenfiguren, Anzeige | Lucas, Michelle nach Absprache |
| content/ | level1.json, dialoge.json, figuren.json, story.md | Michelle |
| assets/ | Modelle (.glb), Sounds, Musik | Michelle |
| vendor/ | Fremdbibliotheken | Lucas |
| docs/ | Spielidee, Prompts, Notizen | beide |

Level, Dialoge und Figurenwerte stehen als Daten in content/, nie fest im Code.
Wer ein neues Feld in einer content-Datei braucht, schreibt es in docs/datenformat.md.

## Eingabe

Das Spiel liest pro Spieler nur einen Eingabezustand: { moveX, moveY, jump, action, camX }.
Quellen dafür, alle gleichzeitig möglich:

1. Handy als Controller (pad.html, Verbindung über PeerJS/WebRTC, Raumcode und QR-Code auf dem TV)
2. Tastatur (Spieler 1: WASD + Leertaste + E, Spieler 2: Pfeiltasten + Enter + Umschalt)
3. Gamepad API (falls ein Controller erkannt wird)

## Git

- Wir arbeiten beide direkt auf main. Kleine Commits, oft pushen.
- Vor jedem Push: git pull --rebase. Nie force-pushen.
- Nicht in den Ordnern der anderen Person aufräumen oder umformatieren.
- Commit-Nachrichten auf Deutsch, ein Satz, was sich für Spieler ändert.

## Fertig heißt

Die Änderung läuft lokal im Browser ohne Fehler in der Konsole, und die FPS-Anzeige (?debug=1)
bleibt auf dem Laptop über 55. Erst dann pushen.
