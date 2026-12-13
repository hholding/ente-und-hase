# Prompt für Lucas (Technik)

Zum Einfügen in den Coding-Agenten in VS Code, im geklonten Repo.

---

Lies zuerst AGENTS.md und docs/spielidee.md und halte dich an beide. Du baust das technische
Grundgerüst des Spiels. Michelle arbeitet parallel in content/ und assets/, diese Ordner
legst du nur mit Beispieldateien an und fasst sie danach nicht mehr an.

Arbeite in dieser Reihenfolge und committe und pushe nach jedem Schritt (vorher git pull --rebase):

**Schritt 1: Laufen und Springen (Ziel: nach 45 Minuten spielbar)**
- index.html: Vollbild-Canvas, Import-Map für three auf vendor/three.module.min.js. Den Link zum
  Gerätetest (test.html) klein in einer Ecke behalten.
- src/engine/renderer.js (720p intern, pixelRatio 1, CSS-Vollbild), loop.js (feste 60 Schritte
  Logik pro Sekunde, Rendern entkoppelt), input.js, camera.js, collision.js.
- Eingabezustand pro Spieler { moveX, moveY, jump, action, camX }. Erst nur Tastatur
  (Spieler 1 WASD/Leertaste/E, Spieler 2 Pfeile/Enter/Umschalt) und Gamepad API.
- Figuren aus einfachen Formen: Ente (gelber Körper, oranger Schnabel), Hase (heller Körper,
  lange Ohren). Werte aus content/figuren.json (Tempo, Sprunghöhe, Farbe, Besonderheit).
  Ente: Sprungtaste in der Luft halten bremst den Fall (Flattern, höchstens 1,5 s).
  Hase: springt 60 % höher. Beide: Coyote-Time 0,1 s, Sprungpuffer 0,1 s, runder Fake-Schatten.
- Kamera: folgt der Mitte beider Figuren von schräg hinten, zoomt bei Abstand heraus,
  mit camX drehbar. Im Solo-Modus folgt sie einer Figur.
- content/level1.json: graue Testwelt mit Boden, 10 Plattformen in verschiedenen Höhen,
  5 Käfig-Positionen, Startpunkten. Welt wird komplett aus dieser Datei gebaut.
- docs/datenformat.md: jedes Feld von level1.json, figuren.json und dialoge.json mit Beispiel,
  so erklärt, dass Michelle die Dateien ohne Code-Kenntnis ändern kann.
- ?debug=1 zeigt FPS und Draw Calls.

**Schritt 2: Handy als Controller**
- src/engine/net.js: Das Spiel öffnet mit PeerJS (vendor/peerjs.min.js, globales Peer) einen Raum
  mit 4 Buchstaben, Peer-ID "entehase-XXXX". Auf dem TV stehen Raumcode und ein QR-Code zur
  Adresse pad.html?room=XXXX (QR-Bibliothek qrcode-generator nach vendor/ legen).
- pad.html: Querformat, links virtueller Stick, rechts zwei große Knöpfe (Springen, Aktion),
  touch-action none, kein Zoomen, kein Scrollen, kurze Vibration beim Drücken. Sendet den
  Eingabezustand 30-mal pro Sekunde über den Datenkanal. Zeigt groß an, ob verbunden ist und
  welche Figur man spielt.
- Erstes Handy steuert die Ente, zweites den Hasen. Verbindung weg: Figur bleibt stehen,
  Handy verbindet sich von selbst neu.
- Startbildschirm: "1 Spieler" oder "2 Spieler", wartet auf die Controller, Start mit Springen.

**Schritt 3: Freunde befreien**
- Käfige aus level1.json. Steht eine Figur am Käfig und drückt Aktion, öffnet er sich,
  der Freund hüpft heraus und sagt seinen Satz aus content/dialoge.json (Sprechblase, 3 s).
- Anzeige oben: befreite Freunde von gesamt. Sind alle frei: Schluss-Szene mit Text aus
  content/story.md und "Nochmal spielen".
- Fällt eine Figur aus der Welt, erscheint sie am letzten sicheren Standpunkt neu.

**Schritt 4, nur wenn Zeit bleibt:** Modelle aus assets/ laden, falls dort ente.glb oder hase.glb
liegen (sonst die Formen behalten), Musik und Sounds aus assets/, sanft wippendes Gras als
InstancedMesh, Verlaufshimmel.

Prüfe nach jedem Schritt im Browser, dass die Konsole fehlerfrei ist. Halte das Budget aus
AGENTS.md ein und sag mir nach jedem Schritt in zwei Sätzen, was ich jetzt testen kann.
