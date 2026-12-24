# Grafik am Laptop: vorher und nachher

Je Level ein Bild: links der Stand vor dem Umbau (Commit 2b6d0f8), rechts der heutige, vier feste Kamerablicke in 1920x1080.
Nordlicht kam später dazu: fünf Blicke (Brise, Sturm mit der siebten Welle, Kate, Teestunde, Polarlicht), "vorher" ist dort Commit 23c0b98.
Zum Vergleich der Hof der Laptop-Version bei Tageslicht: [laptop.jpg](laptop.jpg). Er war die Untergrenze.

## So entstehen Bilder und Zahlen

- Blicke: `werkzeuge/blicke.json` (nach diesem Umbau nicht mehr ändern, sonst passen alte und neue Bilder nicht zusammen).
- Bilder und Messung: `node werkzeuge/blicke.mjs ORDNER [LEVEL] --stufe=hoch --messen`, dazu `--geteilt`, `--tv` oder `--stufe=ultra --nvidia`.
- Tafeln: `node werkzeuge/vergleich.mjs VORHER NACHHER ZIEL`, Tabelle: `node werkzeuge/grafikbericht.mjs`.
- Weiße Eier in den Bildern sind Absicht: So zeigt das Spiel schon geholte Eier. Golden sind die, die noch fehlen.

## Was wo liegt (alles in src/hoch/, am Fernseher nie geladen)

| Thema | Datei |
|---|---|
| Licht, Farben, Dunst, Gras, Pflanzen und Ferne je Welt | stimmungen.js (hier stellt man eine Welt ein) |
| Himmel und Umgebungslicht, Sonne mit zwei Schattenkarten, Wolkenschatten, Lichtstrahlen | himmel.js, gemeinsam.js, nachbild.js |
| Boden, Felswände, nasse Ufer, Spiegelung nasser Straßen | boden.js, nachbild.js |
| Gras, Blumen, Laub, Pflanzen | gras.js, wiese.js, laub.js, pflanzen.js, gemuese.js, felsen.js |
| Wasser, Wasserfälle | wasser.js |
| Nordsee mit Dünung, Schaum, Gischt, nassem Strand; Licht der Kate, Scheibe mit Tropfen | nordmeer.js, nordlicht.js |
| Echte Felsen an steilen Wänden | simse.js |
| Das Haus von innen | innen.js |
| Holz, Stein, Metall, Stoff, Fell | stoffe.js, fell.js |
| Ferne hinter der Welt, Kulissen am Rand (Leuchtturm, Sandburg, Bohlenweg), Schwärme | fern.js, kulisse.js, schwarm.js |
| Bauteile am Laptop (Mauern, Dächer, Plattformen) | bloecke.js |
| Reaktion auf die Figuren: Spuren, biegendes Gras, Blätter, rollende Dinge | spuren.js, kleinkram.js |
| Nachschwingen, Blinzeln, Ruhe-Animationen | schwung.js |
| Weniger Dreiecke in der Ferne | stufen.js, vereinfachen.js, haufen.js, schweissen.js |

## Messwerte

Intel Arc 140T (vorher, hoch) und NVIDIA RTX 5060 Laptop (ultra), 1920x1080, Bildrate ohne Deckel. Je Level zählt der schlechteste der festen Blicke.

| Level | FPS vorher | FPS hoch | FPS hoch, geteilt | FPS ultra | TV vorher (Draw Calls / Dreiecke) | TV jetzt |
|---|---|---|---|---|---|---|
| [hof Mühlenhof](hof.jpg) | 272 | 100 | 100 (90) | 113 | 73 / 215.980 | 73 / 215.948 |
| [haus Mühlenhaus](haus.jpg) | 443 | 113 | 71 (69) | 98 | 15 / 30.729 | 15 / 30.769 |
| [w1 Sonnenblumenfeld](w1.jpg) | 267 | 112 | 92 (77) | 132 | 66 / 243.316 | 66 / 243.292 |
| [w2 Riesen-Gemüsegarten](w2.jpg) | 244 | 96 | 90 (87) | 123 | 70 / 234.330 | 70 / 234.290 |
| [w3 Korallenriff](w3.jpg) | 202 | 95 | 85 (76) | 106 | 71 / 338.572 | 71 / 338.360 |
| [w4 Mango-Dschungel](w4.jpg) | 238 | 81 | 79 (78) | 92 | 70 / 398.474 | 70 / 398.450 |
| [w5 Piratenbucht](w5.jpg) | 258 | 85 | 95 (94) | 110 | 75 / 252.244 | 75 / 252.260 |
| [w6 Flüsterwald](w6.jpg) | 242 | 84 | 87 (85) | 84 | 74 / 303.157 | 74 / 303.927 |
| [w7 Gipfel-Alm](w7.jpg) | 303 | 99 | 85 (84) | 135 | 46 / 175.556 | 46 / 175.572 |
| [w8 Fuchsopolis](w8.jpg) | 260 | 76 | 72 (71) | 86 | 57 / 189.130 | 57 / 189.154 |
| [b1 Kikeriki-Kaiser](b1.jpg) | 366 | 110 | 100 (99) | 135 | 31 / 100.596 | 31 / 100.596 |
| [b2 Kartoffelkäfer-Panzer](b2.jpg) | 362 | 94 | 101 (101) | 143 | 36 / 112.586 | 36 / 112.586 |
| [b3 Mecha-Krake](b3.jpg) | 314 | 115 | 91 (91) | 148 | 43 / 148.476 | 43 / 148.476 |
| [b4 Affenkönig](b4.jpg) | 267 | 102 | 81 (79) | 138 | 43 / 136.462 | 43 / 136.462 |
| [b5 Kapitän Pelikan](b5.jpg) | 377 | 107 | 91 (88) | 159 | 34 / 87.824 | 34 / 87.824 |
| [b6 Uhu-Wächter](b6.jpg) | 330 | 100 | 105 (103) | 132 | 40 / 110.393 | 40 / 110.393 |
| [b7 Frost-Yeti](b7.jpg) | 391 | 85 | 80 (77) | 114 | 29 / 92.828 | 29 / 92.932 |
| [b8 Rotpelz, Finale](b8.jpg) | 360 | 100 | 89 (88) | 107 | 39 / 71.048 | 39 / 71.056 |
| [nordlicht Strand von Nordlicht](nordlicht.jpg) | 294 | 135 | 95 (94) | 138 | 34 / 76.887 | 34 / 76.895 |
| Hof in laptop/ (Vergleich) | 92 | - | - | - | - | - |

Im geteilten Bild spart die Stufe "hoch" ein wenig: zweifache statt vierfache Kantenglättung, eine kleinere nahe Schattenfläche, gröbere Schritte bei Spiegelungen,
kürzere Sichtweite für kleine Deko. Die Bildrate schwankt auf dem Laptop trotzdem um bis zu ein Drittel, weil der Intel-Chip nach Minuten unter Volllast herunter taktet.
Deshalb ist die geteilte Spalte der Mittelwert aus zwei Durchgängen mit Pausen, in Klammern steht der schlechteste einzelne Messwert.

Abschlussmessung des geteilten Bildes am 24.12.2026 auf ruhigem Rechner (154 Messungen, 0 Konsolenfehler): Kein einziger Wert liegt unter 69. Gemessen wird mit der Kamera-Einstellung
"dreht mit", die das Bild am frühesten teilt. Stehen die Figuren an einem Blick nah beisammen, bleibt es trotzdem ein Bild (zum Beispiel in den Arenen).
Die Spalten "hoch" und "ultra" sind vom 23.12.2026. Im normalen Spiel mit Bildraten-Grenze war im Mühlenhaus und in Fuchsopolis die längste Lücke zwischen zwei Bildern 19 ms, der schwächste Blick (w8, Start, allein) lief dabei mit 63 FPS.
Am Fernseher schwanken die Draw Calls je nach Augenblick um eins, die Dreiecke um ein paar Partikel. Für w6 ist das in je drei Durchgängen nachgeprüft: vorher und nachher 74.

## Urteil des Prüfers

Ein Prüfer mit frischem Blick hat jedes Level mit den Vorher-Bildern, den Konzeptbildern und dem Hof in laptop/ verglichen (23.12.2026). Schwere Befunde gibt es keine mehr.

| Level | besser als vorher | besser als der Hof in laptop/ | in einem Satz |
|---|---|---|---|
| hof | ja | ja | Gras, Wegränder, Laub, Schnee und Schatten sind viel reicher, die Fernsicht ist in laptop/ aufgeräumter |
| haus | ja | ja | warmes Licht, Dielen, Teppiche und Tapete ergeben einen geschlossenen Raum |
| w1 | ja | ja | dichtes Gras, Mohn, Sonnenblumen und gestaffelte Hügel |
| w2 | ja | ja (nach einer Nachbesserung, davor gleich) | Kohl, Dorf, felsige Hänge und eine geblümte Riesenkanne |
| w3 | ja | ja | Lichtnetze, Farbtiefe und bewachsene Riffhänge |
| w4 | ja | ja | Blattwerk, Lichtflecken und der Tempel im Dunst |
| w5 | ja | ja | Wasser, Palmen, Schiff und Inseln, sofort Urlaub |
| w6 | ja | ja | Abendlicht und Baumschatten, das stimmungsvollste Level |
| w7 | ja | ja | Schneetannen, Eisfälle und blaue Schatten |
| w8 | ja | ja | der größte Sprung: aus leerem Rosa wurde eine leuchtende Stadt |
| b1 | ja | ja | Steinmauer, Banner, Gras und Lehmboden |
| b2 | ja | ja, knapp | Ackerfurchen und Kohlköpfe, der Käfer selbst ist schlichter |
| b3 | ja | ja | Lichtnetze, Korallen und Fischschwärme |
| b4 | ja | ja, deutlich | Tiefe, Wasserfälle und Ruine |
| b5 | ja | ja | Decksplanken, Lichterketten und Wasser |
| b6 | ja | ja, knapp | schönes Gras und Pilze, das Licht könnte mutiger sein |
| b7 | ja | ja | verschneite Felsen, Höhlentor und Glitzerschnee |
| b8 | ja | ja, deutlich | Neonringe, nasser Boden und Dunst |
| nordlicht | ja (alle fünf Blicke) | ja (alle fünf) | Sturm und Kate auf Höhe der besten Welten, Brise, Teestunde und Polarlicht fast; danach noch nachgebessert: grüne Spiegelung, grauere Brise, Leuchtturm im Sturm |

Was sich noch lohnen würde (alles mittlere oder kleine Befunde): Fels mit mehr Schichtung und Kanten, Übergänge vom Spielfeld zur Ferne (w1, w4, w5),
gröbere Bosse (Käfer, Uhu), Laternenlicht in b6, flachere Falten im Vorhang der Kate.
