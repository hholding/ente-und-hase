# Ente und Hase

3D-Jump'n'Run mit einer Ente und einem Hasen. Springen, Freunde befreien, allein oder zu zweit.
Couple-Projekt von Michelle und Lucas, Start 13.12.2026.

- Spiel (TV): `index.html`
- Handy-Controller: `pad.html`
- Gerätetest für Fire TV Stick und Co.: `test.html`

Regeln für uns und unsere Coding-Agenten stehen in `AGENTS.md`.
Die Spielidee steht in `docs/spielidee.md`.

## Lokal starten

Im Projektordner `npx serve .` ausführen (oder in VS Code die Erweiterung "Live Server" nutzen)
und die angezeigte Adresse im Browser öffnen. Ein Doppelklick auf index.html reicht nicht,
weil der Browser Module nur über einen Webserver lädt.

## Steuerung

| | Ente (Spieler 1) | Hase (Spieler 2) |
|---|---|---|
| Laufen | W A S D | Pfeiltasten |
| Springen | Leertaste | Enter |
| Aktion | E | Umschalt |
| Kamera drehen | Q und R | Komma und Punkt |

Handy als Controller: Auf dem Startbildschirm den QR-Code scannen (oder `pad.html` öffnen und die vier
Buchstaben des Raums eingeben). Das erste Handy steuert die Ente, das zweite den Hasen. Das Handy quer halten:
links der Stick, rechts Springen und Aktion, oben rechts die Kamera. Beim lokalen Testen erreicht das Handy
die Adresse 127.0.0.1 nicht, dann die Vercel-Adresse nehmen oder die IP des Laptops im WLAN.

Controller (Gamepad): linker Stick läuft, A springt, X oder B ist Aktion, rechter Stick dreht die Kamera.
Die Ente flattert, wenn man die Sprungtaste in der Luft gedrückt hält.

## Adress-Zusätze zum Testen

- `?debug=1` zeigt FPS und Draw Calls
- `?q=high` rendert in voller Auflösung (nur Laptop)
- `?tv=1` verhält sich wie auf dem Fernseher (30 Bilder pro Sekunde), `?fps=60` hebt die Grenze dort auf
- `?start=ente` oder `?start=hase` überspringt den Startbildschirm und startet allein mit dieser Figur, `?start=2` zu zweit
- `?mess=1` startet den Messlauf für das geteilte Bild: rund eine Minute ohne Eingabe, danach steht eine Tabelle
  auf dem Bildschirm, welche Variante (ohne Gras, halbe Auflösung, ein Bild statt geteilt ...) wie viel Bildzeit spart

Mehrere lassen sich mit `&` verbinden: `index.html?debug=1&start=hase`.

Wie man Welt, Figuren und Texte ändert, steht in `docs/datenformat.md`.

## Live

Jeder Push auf `main` geht automatisch auf Vercel live.
