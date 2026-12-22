# Plan: Mühlenhof für den Laptop

Stand 22.12.2026. Zum Abhaken, wird nach jedem Schritt aktualisiert.
Umfang (Lucas, 13.12.): der Mühlenhof und danach der Boss Kikeriki-Kaiser. Weitere Welten werden nicht angefangen.
Die Nummern in Klammern sind die Punkte aus "Fertig heißt" in docs/prompt-laptop.md.

## Schritt 0: Regeln und Plan
- [x] Auftrag, AGENTS.md, Spielidee, Story und Konzeptmappe gelesen
- [x] laptop/AGENTS.md und laptop/PLAN.md angelegt
- [x] Michelles Antworten eingetragen (Spätsommer-Nachmittag, Figuren selbst bauen mit Probebild, Teich mit Brücke zuerst)

## Schritt 1: Grundgerüst
- [x] laptop/index.html mit Import-Map auf ../vendor/, noindex, Ladebalken
- [x] Renderer: Kantenglättung, Pixelverhältnis bis 2, weiche Schatten, Farbabstimmung (Neutral), Himmel und Sonne (licht.js)
- [x] Spielschleife, Kollision, Eingabe (Tastatur 2 Spieler, Gamepads) aus der TV-Version kopiert
- [x] `?debug=1` (FPS, Draw Calls, Dreiecke), `?q=low` (ohne Schatten)

## Schritt 2: Der Hof (Punkt 3)
- [x] Gelände mit Wiese, Wegen, sanften Hügeln am Rand, Schnee im Nordosten (gelaende.js)
- [x] Teich mit Wasser-Shader (Wellen, Glitzern, Schaumrand), Insel, Steg, Seerosen, Schilf
- [x] Bach mit Holzbrücke, Scheune mit Anbau (für Milas Käfig) und Silo, Windmühle mit drehenden Flügeln und Plattform (hof.js)
- [x] Gemüsegarten mit Heuwagen und Sonnenblumen, Zäune, Bäume, Büsche, Blumen, Steine, Laternen, Wolken
- [x] Wasserfall, weitere Felder, mehr Liebe im Detail (Fässer, Blumenkübel, Rosenbogen wie im Konzeptbild) (deko.js, bewuchs.js, 22.12.)
- [x] Gras und Bäume im Wind, Schmetterlinge, fallende Blätter, Schneeflocken am Rand (engine/wind.js, bewuchs.js, laub.js, natur.js, 22.12.). Das Gras weicht den Füßen aus.

## Schritt 3: Emmi und Hugo
- [x] Emmi nach figuren.jpg: Halstuch mit Kompass, Rucksack (2. Fassung mit Knopfaugen, von Michelle am 13.12. abgenommen)
- [x] Hugo nach figuren.jpg: orange Weste, orange Turnschuhe, lange Ohren (2. Fassung mit Knopfaugen, von Michelle am 13.12. abgenommen)
- [x] Gelenke und Animationen: Stehen, Laufen, Springen, Flattern, Schwimmen (animation.js)
- [x] Feinschliff der Animationen (Landen, Umdrehen, in die Kurve legen) (22.12.)

## Schritt 4: Spielen
- [x] Laufen, Springen, Flattern, Hochsprung, Schwimmen und Tauchen mit Luftblasen (spieler.js). Hugo geht im tiefen Wasser unter und steht wieder am Ufer.
- [x] Kamera solo und zu zweit, ab 14 m geteiltes Bild (kamera.js, spiel.js)
- [x] Wasserringe beim Schwimmen und Hineinplatschen
- [x] Allein: mit X (Gamepad: Y) zwischen Emmi und Hugo wechseln, weil Mila nur Hugo und Quentin nur Emmi erreicht
- [x] Staub beim Landen und Laufen, Spritzer beim Platschen und Paddeln, Funken am Käfig (engine/partikel.js, 22.12.)

## Schritt 5: Freunde und Käfige (Punkt 4)
- [x] Bruno, Mila, Quentin, Tilda, Flitz als selbst gebaute Figuren (tiere.js)
- [x] 5 Käfige an den Orten aus der Konzeptmappe, Befreien mit Aktionstaste, Sätze in Sprechblasen, Zähler "Freunde 0 / 5" (freunde.js)

## Schritt 6: Gegner, Herzen, Tafeln, Opa Buddel (Punkt 5)
- [x] 3 Blechhühner (draufspringen), 2 Blechhechte im Teich (gegner.js)
- [x] Herzen: 50, Treffer, Einsammeln, Ohnmacht (leben.js)
- [x] 5 Hinweistafeln, eine von Rotpelz übermalt (tafeln.js)
- [x] Opa Buddel mit Maulwurfshügel, Sätzen und Buddelfunke-Tipps (buddel.js)

## Schritt 7: Start und Anfangsszene (Punkte 1 und 2)
- [x] Startauswahl über dem Rundblick: Emmi, Hugo oder beide, mit Tastenübersicht
- [x] Anfangsszene in 3 Bildern: Nacht am Teich, Rotpelz' Flugmaschine, Morgen mit Hugo (szenen.js)
- [x] Zu zweit wählen, wer Emmi und wer Hugo spielt (erst Knopf "Tauschen", seit 13.12. spätabends die Figurenwahl)
- [x] Startbild wie in der TV-Version: 1 oder 2 Spieler, QR-Code für die Handys (start.js)
- [x] Figurenwahl wie in der TV-Version: Podeste, Figur, Farbe, Accessoire, "Bereit", Countdown (lobby.js), am Laptop per Maus, Tastatur, Gamepad, am Handy auf dem Handy
- [x] Aussehen: 3 Farben je Figur, 7 Accessoires für den Kopf, die Freunde schalten sie frei (aussehen.js, accessoires.js, content/aussehen.json)

## Schritt 7b: Handy als Controller (Michelles Wunsch, 13.12. spätabends)
- [x] Handys steuern wie am Fernseher: Raum mit vier Buchstaben, QR-Code, pad.html (engine/netz.js, engine/eingabe.js, pad.html als Kopien aus der TV-Version)
- [x] Allein am Handy: Aktion lange halten wechselt die Figur
- [x] Levelwechsel zum Boss: Raum, Platz, Figur und Aussehen bleiben, das Handy verbindet sich von selbst wieder (getestet, rund 3 Sekunden)
- [ ] Mit zwei echten Handys im WLAN durchspielen (bisher nur mit einem nachgestellten Handy im Browser getestet)

## Schritt 8: Schluss (Punkt 6)
- [x] Rotpelz in der Flugmaschine vor der Windmühle, die Maschine stottert, die Sonnenblume leuchtet
- [x] Schlussbild mit "Zum Kikeriki-Kaiser", "Nochmal spielen" und "Figuren wechseln", bedienbar mit Maus, Tasten, Gamepad und Handy

## Schritt 9: Klang (Punkt 7)
- [x] Sounds: Sprung, Landen, Flattern, Platschen, Käfig auf, Jubel, Herz, Treffer und mehr (klang.js)
- [x] Musik für Hof und Arena, M schaltet den Ton aus
- [x] Alles im Browser erzeugt (WebAudio), keine Dateien, also auch keine Lizenzen nötig
- [ ] Schönere Musik aus echten Instrumenten (Ukulele, Akkordeon, Glockenspiel), dann mit assets/LIZENZEN.md

## Schritt 10: Boss Kikeriki-Kaiser (Punkt 9)
- [x] Knopf "Zum Kikeriki-Kaiser" nach dem Mühlenhof (und als Link auf dem Startbild)
- [x] Arena mit Strohballen, Zaun, Wimpeltor, zwei Blechhühnern und Herzen (arena.js, content/boss1.json)
- [x] Kampf wie in der TV-Version: Kräh-Wellen, Sturmlauf, Schnabel steckt fest, drei Treffer von oben (boss.js)
- [x] Schlussbild mit dem goldenen Ei, "Nochmal gegen den Kaiser" und "Zurück: Mühlenhof"

## Schritt 11: Feinschliff und Abnahme (Punkte 8 und 10)
- [x] Solo und zu zweit von der Startauswahl bis zum Schlussbild getestet, ohne Fehler in der Konsole (13.12.)
- [x] laptop/README.md
- [x] Michelles Laptop: 80 FPS im geteilten Bild (13.12., Stand: begehbarer Hof ohne Käfige und Gegner)
- [x] FPS auf Lucas' Laptop mit dem fertigen Level gemessen (22.12., Tabelle unten)
- [ ] FPS auf Michelles Laptop mit dem neuen Look messen (wird es zu langsam, sinkt die Auflösung von selbst)
- [x] Bloom für leuchtende Dinge, Partikel, leichte Tiefenunschärfe (engine/nachbild.js, 22.12.)
- [x] Die Kamera schaut nicht mehr durch Wände (engine/sicht.js und kamera.js, 22.12.): Sie schaut steiler von oben, rückt näher
      oder dreht sich zur freien Seite. Laub zwischen Kamera und Figur wird durchsichtig. Geprüft an 118 Stellen rund um
      Scheune, Anbau, Silo und Mühle, allein und im geteilten Bild: nie in der Wand, die Figur immer zu sehen.
- [x] `?klassisch=1` zeigt den alten Look zum Vergleichen
