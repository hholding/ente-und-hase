# Prompt für die Laptop-Version (Michelles Calzifer)

Zum Einfügen in den Coding-Agenten in VS Code, im geklonten Repo. Stand 13.12.2026.

---

Hol zuerst den neuesten Stand (git pull --rebase). Lies dann AGENTS.md (vor allem "Zwei Versionen"
und "Git"), docs/spielidee.md, content/story.md und aus docs/konzeptmappe/ die Dateien
00-roter-faden.md, figuren.md und welten/00-prolog-muehlenhof.md.

## Auftrag

Bau eine zweite Version von "Ente und Hase" für den Laptop. Sie läuft im Browser, muss nicht auf
dem Fire TV Stick laufen und darf deutlich detaillierter und grafisch anspruchsvoller sein als die
TV-Version. Geschichte, Figuren, Namen und Sätze bleiben dieselben.

**Umfang (von Lucas bestätigt am 13.12.): erst das erste Level, der Mühlenhof (in der Konzeptmappe der
Prolog), dazu der Boss, der Kikeriki-Kaiser. Beides vollständig, in dieser Reihenfolge.**
Vorbild für den Boss ist die TV-Version (src/game/boss.js, content/boss1.json): Arena, drei Treffer,
Schlussbild. Wie in der TV-Version führt nach dem Mühlenhof ein Knopf "Zum Kikeriki-Kaiser" in die
Arena, und von dort "Zurück: Mühlenhof" wieder zurück. Das Sonnenblumenfeld und alle weiteren Welten
und Bosse kommen an einem anderen Abend. Fang sie nicht an, auch nicht "schon mal vorbereitend".
Ideen dafür sammelst du in laptop/SPAETER.md.

## Wo du arbeitest

- Alles liegt im neuen Ordner `laptop/`: laptop/index.html, laptop/src/, laptop/content/,
  laptop/assets/. Live steht es nach jedem Push unter ente-und-hase.vercel.app/laptop/.
- Außerhalb von laptop/ änderst du nichts. Zwei Ausnahmen: In vendor/three-addons/ darfst du
  fehlende Three.js-Zusätze (r170) ergänzen, aber nichts ersetzen. In docs/ darfst du Notizen schreiben.
- Die TV-Version (src/, content/, index.html, pad.html) bleibt unberührt. Dort arbeiten Lucas'
  Agenten, jede Änderung von dir führt zu Konflikten.
- Kein Import aus ../src/ oder ../content/. Was du brauchst (Spielschleife, Kollision, Eingabe,
  Figuren, Käfige, Herzen, Hühner, Tafeln, geteiltes Bild), kopierst du nach laptop/ und
  entwickelst es dort weiter. So kann keine Seite die andere kaputt machen.
- Three.js r170 kommt per Import-Map aus ../vendor/. Kein CDN zur Laufzeit, kein Build-Schritt.
- In laptop/index.html steht `<meta name="robots" content="noindex">`.

## Schritt 0: Regeln und Plan, noch kein Spielcode

1. Stell Michelle höchstens 5 kurze Fragen, jede mit einem Vorschlag zum Annehmen: Wie soll der
   Mühlenhof aussehen (Tageszeit, Licht, Stimmung)? Was soll gegenüber der TV-Version dazukommen?
   Welche Stelle aus den Konzeptbildern ist ihr am wichtigsten?
2. Leg laptop/AGENTS.md an: Zielgerät, Grafik-Regeln, Budget, Ordner, "Fertig heißt". Die Punkte
   unten sind der Startwert.
3. Leg laptop/PLAN.md an: die Schritte bis "Mühlenhof fertig" als Liste zum Abhaken. Halte sie aktuell.

## Grafik: was hier erlaubt ist

In der TV-Version verboten, hier ausdrücklich erwünscht:
- volle Auflösung (devicePixelRatio bis 2) und Kantenglättung
- Echtzeit-Schatten, MeshStandardMaterial, Texturen bis 2048 Pixel
- .glb-Modelle mit Knochen und Animationen (Laufen, Springen, Stehen)
- Wasser mit Shader, Partikel (Staub, Blätter, Schnee am Wiesenrand), Wind in Gras und Bäumen
- Post-Processing in Maßen (zum Beispiel Bloom für die goldenen Eier, leichte Tiefenunschärfe)

Der Stil bleibt gemütlich, rund und freundlich wie in den Konzeptbildern. Emmi bleibt eine gelbe
Ente, Hugo ein cremefarbener Hase. Kein Realismus, nichts Gruseliges.

## Budget

- 60 Bilder pro Sekunde bei 1920x1080 auf Michelles und auf Lucas' Laptop. Stand 13.12.: der Rundblick
  über den Hof (rund 600.000 Dreiecke, 82 Draw Calls) läuft auf Lucas' Laptop mit 110 FPS. `?debug=1` zeigt FPS,
  Draw Calls und Dreiecke. Fällt es auf einem der beiden unter 50, wird abgespeckt.
- `?q=low` ist der Notschalter: ohne Schatten und ohne Post-Processing.
- Laden: Der Mühlenhof steht im WLAN nach höchstens 10 Sekunden, mit Ladebalken.
- Dateien: laptop/assets/ zusammen unter 60 MB, einzelne Datei unter 8 MB.
- Lizenzen: nur CC0 oder selbst gemacht, das Repo ist öffentlich. Jede Datei steht mit Quelle,
  Paketname und Lizenz in laptop/assets/LIZENZEN.md.

## Steuerung und Kamera

- Tastatur wie in der TV-Version: Spieler 1 WASD, Leertaste, E, Kamera Q und R. Spieler 2 Pfeile,
  Enter, Umschalt, Kamera Komma und Punkt.
- Gamepads über die Gamepad API: erster Controller Spieler 1, zweiter Spieler 2.
- Solo und zu zweit an einem Laptop. Das Handy als Controller ist hier nicht nötig.
- Kamera zu zweit wie in AGENTS.md unter "Kamera": gemeinsames Bild, ab 14 m Abstand geteilt.

## Fertig heißt für den Mühlenhof

1. Startbildschirm: 1 oder 2 Spieler wählen und wer Emmi und wer Hugo spielt.
2. Anfangsszene in 3 Bildern wie in welten/00-prolog-muehlenhof.md.
3. Der Hof komplett: Scheune, Windmühle, Teich mit Insel, Bach mit Holzbrücke, Wege, Felder, Zäune.
4. Alle 5 Käfige mit Bruno, Mila, Quentin, Tilda und Flitz an den Orten aus der Konzeptmappe.
   Milas Käfig erreicht nur Hugo, Quentins nur Emmi.
5. Drei Blechhühner, Herzen, die 5 Hinweistafeln und Opa Buddel mit seinen Sätzen.
6. Schluss-Szene mit Rotpelz, die Sonnenblume leuchtet, dann "Nochmal spielen".
7. Musik und Sounds: Sprung, Landen, Flattern, Käfig auf, Jubel, Herz, Treffer.
8. Von Anfang bis Ende durchspielbar, solo und zu zweit, ohne Fehler in der Konsole, mit 60 FPS.
9. Boss Kikeriki-Kaiser: Knopf "Zum Kikeriki-Kaiser" nach dem Mühlenhof, Arena, drei Treffer,
   Schlussbild, "Zurück: Mühlenhof". Dieselben Figuren wie im Mühlenhof.
10. laptop/README.md: wie man startet, Steuerung, was noch fehlt.

## Arbeitsweise

- Kleine Commits direkt auf main, vorher git pull --rebase, nie force-pushen. Jede Commit-Nachricht
  ist ein deutscher Satz und beginnt mit "Laptop: ".
- Vor jedem Push selbst im Browser testen: im Repo-Ordner `npx serve .` starten und /laptop/ öffnen.
- Sag Michelle nach jedem Schritt in zwei Sätzen, was sie sich jetzt ansehen kann.
- Fragen an Lucas schreibst du in docs/hinweise-fuer-lucas.md unter "Laptop-Version".
- Wenn etwas länger dauert als gedacht: lieber den Mühlenhof kleiner und fertig als groß und halb.
