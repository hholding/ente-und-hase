# Ente und Hase

3D-Jump'n'Run mit einer Ente und einem Hasen. Springen, Freunde befreien, allein oder zu zweit.
Couple-Projekt von Michelle und Lucas, Start 13.12.2026.

- Spiel (TV): `index.html`
- Handy-Controller: `pad.html`
- Gerätetest für Fire TV Stick und Co.: `test.html`

Regeln für uns und unsere Coding-Agenten stehen in `AGENTS.md`.
Die Spielidee steht in `docs/spielidee.md`.

## Zwei Versionen

- **TV-Version** (dieser Ordner): für den Fire TV Stick, Handy als Controller. Adresse: ente-und-hase.vercel.app
- **Laptop-Version** (Ordner `laptop/`): detaillierter, für den Browser am Laptop. Adresse: ente-und-hase.vercel.app/laptop/. Vorerst nur der Mühlenhof. Auftrag: `docs/prompt-laptop.md`.

Beide teilen sich die Geschichte, aber keinen Code. Mehr dazu in `AGENTS.md` unter "Zwei Versionen".

## Lokal starten

Im Projektordner `npx serve .` ausführen (oder in VS Code die Erweiterung "Live Server" nutzen)
und die angezeigte Adresse im Browser öffnen. Ein Doppelklick auf index.html reicht nicht,
weil der Browser Module nur über einen Webserver lädt.

## Steuerung

| | Spieler 1 | Spieler 2 |
|---|---|---|
| Laufen | W A S D | Pfeiltasten |
| Springen | Leertaste | Enter |
| Aktion | E | Umschalt |
| Kamera drehen | Q und R | Komma und Punkt |

Wer welche Figur spielt, entscheidet die Figurenwahl vor dem Spiel: Jeder sucht sich Ente oder Hase, eine
Farbe und ein Accessoire aus und drückt "Bereit". Zu zweit gibt es jede Figur nur einmal. Am Laptop geht das
mit Pfeiltasten und Enter oder mit der Maus (zurück mit E).

Sind alle Freunde frei, steht im Schlussbild der Knopf "Zum Kikeriki-Kaiser": Er startet die Boss-Arena mit
denselben Figuren, Farben und Accessoires. Die Knöpfe dort gehen mit der Maus oder mit dem Controller
(Stick wählt aus, Springen bestätigt). Die Handys verbinden sich beim Wechsel von selbst wieder.

Handy als Controller: Auf dem Startbildschirm den QR-Code scannen (oder `pad.html` öffnen und die vier
Buchstaben des Raums eingeben). Das erste Handy ist Spieler 1, das zweite Spieler 2. Die Figur wählt man auf
dem Handy (hochkant), zum Spielen hält man es quer:
links der Stick, rechts Springen und Aktion, oben rechts die Kamera. Beim lokalen Testen erreicht das Handy
die Adresse 127.0.0.1 nicht, dann die Vercel-Adresse nehmen oder die IP des Laptops im WLAN.

Controller (Gamepad): linker Stick läuft, A springt, X oder B ist Aktion, rechter Stick dreht die Kamera.
Die Ente flattert, wenn man die Sprungtaste in der Luft noch einmal drückt und hält. Kurz tippen gibt einen kleinen Hüpfer.
Wer beim Sprung auf ein Blechhuhn die Sprungtaste hält, federt höher ab.

## Adress-Zusätze zum Testen

- `?debug=1` zeigt FPS und Draw Calls
- Auf dem Laptop läuft das Spiel in voller Auflösung mit Kantenglättung (sie sinkt von selbst, wenn es ruckelt).
  `?q=720` stellt auf feste 1280x720, `?q=high` erzwingt die volle Auflösung überall.
- `?tv=1` verhält sich wie auf dem Fernseher (30 Bilder pro Sekunde), `?fps=60` hebt die Grenze dort auf
- `?start=ente` oder `?start=hase` überspringt Startbildschirm und Figurenwahl und startet allein mit dieser Figur, `?start=2` zu zweit (Spieler 1 die Ente), `?start=lobby` springt direkt in die Figurenwahl.
  Mit `&level=w1` (oder `nordlicht`, `haus`, `b1` ...) geht es direkt in dieses Level. Gespeichert wird dort nicht: Wer das Level verlässt,
  wählt Figur und Spielstand und spielt normal weiter. Mit `debug=1`, `mess=1` oder `test=1` bleibt es beim Spiel ohne Spielstand
- `?alles=1` schaltet in der Figurenwahl alle Farben und Accessoires frei (zum Anschauen, wird nicht gespeichert)
- `?mess=1` startet den Messlauf für das geteilte Bild: knapp anderthalb Minuten ohne Eingabe, danach steht eine Tabelle
  auf dem Bildschirm, welche Variante (ohne Gras, andere Auflösung, ein Bild statt geteilt ...) wie viel Bildzeit spart
- Am Fernseher rendert das Spiel intern 960x540 und nimmt sparsame HTML-Anzeigen (ohne Schatten und halbtransparente
  Flächen). Zum Vergleichen: `?q=720` oder `?q=540` und `?anzeigen=voll` oder `?anzeigen=sparsam`, auf jedem Gerät

Mehrere lassen sich mit `&` verbinden: `index.html?debug=1&start=hase`.

Wie man Welt, Figuren und Texte ändert, steht in `docs/datenformat.md`.

## Live

Jeder Push auf `main` geht automatisch auf Vercel live.
