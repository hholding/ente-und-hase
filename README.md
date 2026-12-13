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

Controller (Gamepad): linker Stick läuft, A springt, X oder B ist Aktion, rechter Stick dreht die Kamera.
Die Ente flattert, wenn man die Sprungtaste in der Luft gedrückt hält.

## Adress-Zusätze zum Testen

- `?debug=1` zeigt FPS und Draw Calls
- `?q=high` rendert in voller Auflösung (nur Laptop)
- `?start=ente` oder `?start=hase` startet sofort allein mit dieser Figur, `?start=2` zu zweit

Mehrere lassen sich mit `&` verbinden: `index.html?debug=1&start=hase`.

Wie man Welt, Figuren und Texte ändert, steht in `docs/datenformat.md`.

## Live

Jeder Push auf `main` geht automatisch auf Vercel live.
