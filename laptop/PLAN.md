# Plan: Mühlenhof für den Laptop

Stand 13.12.2026. Zum Abhaken, wird nach jedem Schritt aktualisiert.

## Schritt 0: Regeln und Plan
- [x] Auftrag, AGENTS.md, Spielidee, Story und Konzeptmappe gelesen
- [x] laptop/AGENTS.md und laptop/PLAN.md angelegt
- [x] Michelles Antworten eingetragen (Spätsommer-Nachmittag, Figuren selbst bauen mit Probebild, Teich mit Brücke zuerst)

## Schritt 1: Grundgerüst
- [x] laptop/index.html mit Import-Map auf ../vendor/, noindex, Ladebalken
- [x] Renderer: Kantenglättung, Pixelverhältnis bis 2, weiche Schatten, Farbabstimmung (Neutral), Himmel und Sonne (licht.js)
- [x] Spielschleife, Kollision, Eingabe (Tastatur 2 Spieler, Gamepads) aus der TV-Version kopiert
- [x] `?debug=1` (FPS, Draw Calls, Dreiecke), `?q=low` (ohne Schatten und Post-Processing)

## Schritt 2: Der Hof
- [ ] Gelände mit Wiese, Wegen, sanften Hügeln am Rand, Schnee am Wiesenrand
- [ ] Teich mit Wasser-Shader, Insel, Steg, Seerosen
- [ ] Bach mit Holzbrücke, Scheune (mit Dach für Milas Käfig), Windmühle mit drehenden Flügeln
- [ ] Gemüsegarten, Felder, Zäune, Bäume, Büsche, Blumen, Steine
- [ ] Gras und Bäume im Wind, Himmel mit Wolken, Licht und Stimmung nach Michelles Wahl

## Schritt 3: Emmi und Hugo
- [x] Emmi nach figuren.jpg: Halstuch mit Kompass, Rucksack, große Augen (2. Fassung mit Knopfaugen nach Michelles Rückmeldung "creepy", wartet auf ihr OK)
- [x] Hugo nach figuren.jpg: orange Weste, orange Turnschuhe, lange Ohren (2. Fassung mit Knopfaugen nach Michelles Rückmeldung "creepy", wartet auf ihr OK)
- [ ] Gelenke und Animationen: Stehen, Laufen, Springen, Flattern, Schwimmen sind da (animation.js), Feinschliff offen
- [x] Probebühne auf Michelles Laptop: 100 FPS (13.12.). Lucas' Laptop und der fertige Hof stehen noch aus.

## Schritt 4: Spielen
- [ ] Laufen, Springen, Flattern, Hochsprung, Schwimmen und Tauchen
- [ ] Kamera solo und zu zweit, ab 14 m geteiltes Bild
- [ ] Staub beim Landen, Wasserringe, Spritzer

## Schritt 5: Freunde und Käfige
- [ ] Bruno, Mila, Quentin, Tilda, Flitz als Figuren
- [ ] 5 Käfige an den Orten aus der Konzeptmappe, Befreien mit Aktionstaste, Sätze, Zähler

## Schritt 6: Gegner, Herzen, Tafeln, Opa Buddel
- [ ] 3 Blechhühner (draufspringen), Blechhecht im Teich
- [ ] Herzen (50, Treffer, Einsammeln, Ohnmacht)
- [ ] 5 Hinweistafeln (eine von Rotpelz übermalt)
- [ ] Opa Buddel mit Maulwurfshügel, Sätzen und Buddelfunke-Tipps

## Schritt 7: Start und Anfangsszene
- [ ] Startbildschirm: 1 oder 2 Spieler, wer spielt wen
- [ ] Anfangsszene in 3 Bildern (Nacht am Teich, Rotpelz' Flugmaschine, Morgen mit Schnee)

## Schritt 8: Schluss
- [ ] Rotpelz in der Flugmaschine über der Windmühle, die Sonnenblume leuchtet, "Nochmal spielen"

## Schritt 9: Klang
- [ ] Sounds: Sprung, Landen, Flattern, Käfig auf, Jubel, Herz, Treffer
- [ ] Musik (fröhlich, Ukulele, Akkordeon, Glockenspiel), Lizenzen in assets/LIZENZEN.md

## Schritt 10: Feinschliff und Abnahme
- [ ] Bloom für leuchtende Dinge, Partikel, leichte Tiefenunschärfe
- [ ] 60 FPS auf beiden Laptops, Ladezeit unter 10 s
- [ ] Durchgespielt solo und zu zweit ohne Konsolenfehler
- [ ] laptop/README.md
