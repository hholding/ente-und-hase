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
| [hof Mühlenhof](hof.jpg) | 272 | 85 | 95 (94) | 99 | 73 / 215.980 | 73 / 215.948 |
| [haus Mühlenhaus](haus.jpg) | 443 | 119 | 72 (71) | 94 | 15 / 30.729 | 15 / 30.769 |
| [w1 Sonnenblumenfeld](w1.jpg) | 267 | 84 | 85 (84) | 121 | 66 / 243.316 | 66 / 243.292 |
| [w2 Riesen-Gemüsegarten](w2.jpg) | 244 | 87 | 81 (80) | 104 | 70 / 234.330 | 70 / 234.290 |
| [w3 Korallenriff](w3.jpg) | 202 | 91 | 92 (92) | 97 | 71 / 338.572 | 71 / 338.360 |
| [w4 Mango-Dschungel](w4.jpg) | 238 | 74 | 76 (76) | 72 | 70 / 398.474 | 70 / 398.450 |
| [w5 Piratenbucht](w5.jpg) | 258 | 84 | 94 (93) | 125 | 75 / 252.244 | 75 / 252.260 |
| [w6 Flüsterwald](w6.jpg) | 242 | 71 | 84 (82) | 81 | 74 / 303.157 | 74 / 303.927 |
| [w7 Gipfel-Alm](w7.jpg) | 303 | 79 | 78 (76) | 117 | 46 / 175.556 | 46 / 175.572 |
| [w8 Fuchsopolis](w8.jpg) | 260 | 67 | 74 (73) | 87 | 57 / 189.130 | 57 / 189.154 |
| [b1 Kikeriki-Kaiser](b1.jpg) | 366 | 87 | 99 (96) | 131 | 31 / 100.596 | 31 / 100.596 |
| [b2 Kartoffelkäfer-Panzer](b2.jpg) | 362 | 88 | 97 (96) | 130 | 36 / 112.586 | 36 / 112.586 |
| [b3 Mecha-Krake](b3.jpg) | 314 | 94 | 91 (86) | 98 | 43 / 148.476 | 43 / 148.476 |
| [b4 Affenkönig](b4.jpg) | 267 | 72 | 75 (75) | 97 | 43 / 136.462 | 43 / 136.462 |
| [b5 Kapitän Pelikan](b5.jpg) | 377 | 89 | 77 (76) | 110 | 34 / 87.824 | 34 / 87.824 |
| [b6 Uhu-Wächter](b6.jpg) | 330 | 87 | 91 (90) | 103 | 40 / 110.393 | 40 / 110.393 |
| [b7 Frost-Yeti](b7.jpg) | 391 | 70 | 74 (70) | 74 | 29 / 92.828 | 29 / 92.932 |
| [b8 Rotpelz, Finale](b8.jpg) | 360 | 95 | 92 (92) | 109 | 39 / 71.048 | 39 / 71.056 |
| [nordlicht Strand von Nordlicht](nordlicht.jpg) | 294 | 104 | 93 (91) | 133 | 34 / 76.887 | 34 / 76.895 |
| Hof in laptop/ (Vergleich) | 92 | - | - | - | - | - |

Im geteilten Bild spart die Stufe "hoch" ein wenig: zweifache statt vierfache Kantenglättung, eine kleinere nahe Schattenfläche, gröbere Schritte bei Spiegelungen,
kürzere Sichtweite für kleine Deko. Die Bildrate schwankt auf dem Laptop trotzdem um bis zu ein Drittel, weil der Intel-Chip nach Minuten unter Volllast herunter taktet.
Deshalb ist die geteilte Spalte der Mittelwert aus zwei Durchgängen mit Pausen, in Klammern steht der schlechteste einzelne Messwert.

Die Spalten "hoch", "hoch, geteilt" und "ultra" sind am 24.12.2026 auf ruhigem Rechner gemessen (308 Messungen, 0 Konsolenfehler), "hoch" allein und "ultra" je einmal, geteilt zweimal.
Ein einziger Wert lag unter 60: w8, Startblick, geteilt, einmal 56 (im zweiten Durchgang 72). Danach rechnet die nasse Straße geteilt sparsamer, vier neue Durchgänge
liegen dort bei 73 bis 75, sie stehen in der Tabelle. Gemessen wird mit der Kamera-Einstellung "dreht mit", die das Bild am frühesten teilt.
Stehen die Figuren an einem Blick nah beisammen, bleibt es trotzdem ein Bild (zum Beispiel in den Arenen).
Am Fernseher schwanken die Draw Calls je nach Augenblick um eins, die Dreiecke um ein paar Partikel. Für w6 ist das in je drei Durchgängen nachgeprüft: vorher und nachher 74.

## Urteil des Prüfers

Zwei Prüfer mit frischem Blick haben am 24.12.2026 alle Level mit den Vorher-Bildern und dem Hof in laptop/ verglichen (Stand ddfdcce), ohne die früheren Urteile zu kennen.
Skala: deutlich besser, besser, knapp besser, gleich, schlechter. Alle 19 Level sind deutlich besser als vorher, und alle 19 sind besser als der Laptop-Hof: zwei deutlich, zwölf klar, fünf knapp.

| Level | gegen vorher | gegen den Hof in laptop/ | in einem Satz |
|---|---|---|---|
| hof | deutlich besser | besser | runde Felsen, Blumen und weiches Licht; Wiese, Laub und Tiefe sind reicher, der Laptop-Hof bleibt ruhiger und klarer |
| haus | deutlich besser | besser | Dielen, Tapete, Teppiche und Sonnenflecken machen aus der leeren Kiste eine Stube |
| w1 | deutlich besser | besser | Mohnwiese und Dorf am Horizont statt leerer Fläche, Dichte und Fernsicht sind stärker |
| w2 | deutlich besser | knapp besser | Kohl, Erdgrube und Gießkanne haben Material, Hänge und Hügelrand bleiben etwas kahl |
| w3 | deutlich besser | knapp besser | Sand, Lichtmuster und Korallen sind stimmig, die Kante zwischen Sand und Fels ist unruhig |
| w4 | deutlich besser | besser | echtes Laub, Moos und Felsen, dichter und tiefer als der Hof |
| w5 | deutlich besser | besser | türkises Wasser, Palmen und runde Felsen, Wasser und Fernsicht liegen klar über dem Teich |
| w6 | deutlich besser | besser | Lichtflecken und Rinde, die gemütlichste Lichtstimmung von allen |
| w7 | deutlich besser | knapp besser | verschneite Tannen und blaue Schatten, sehr schöner Startblick, die Felswände sind unruhiger |
| w8 | deutlich besser | besser | aus der blassen Kulisse wurde eine leuchtende Stadt mit Tiefe |
| b1 | deutlich besser | knapp besser | Steinmauer, Banner und Strohballen, der große Sandplatz ist eher leer |
| b2 | deutlich besser | besser | Ackerfurchen, Trockenmauer und warmes Licht, Boden und Käferpanzer sind hochwertiger |
| b3 | deutlich besser | knapp besser | Lichtmuster, Korallen und Felswand, der Sand ist recht hell |
| b4 | deutlich besser | besser | Laub, Wasserfälle und Fels, mehr Tiefe und Dichte |
| b5 | deutlich besser | besser | Planken, Segel und Inseln, Wasser und Weite schlagen den Teich am Hof |
| b6 | deutlich besser | deutlich besser | Abendlicht, Laternen und Leuchtpilze, die dichteste Stimmung der Arenen |
| b7 | deutlich besser | besser | Schneefelsen und Eishöhle, starke Bühne für den Yeti |
| b8 | deutlich besser | besser | Neon, Fenster und nasser Boden, Licht und Tiefe sind stärker |
| nordlicht | deutlich besser | deutlich besser | Brandung, Licht aus der Kate und Polarlicht gewinnen in jedem der fünf Blicke |

Zwischen den Prüfrunden schwankt das Urteil um eine Stufe: b2 und w6 lagen in den beiden Runden davor bei "deutlich", hier bei "besser".
Als auffällig nannten sie sieben Stellen. Danach behoben (in den Bildern hier schon drin): Wasserstrahl der Gießkanne (w2), Oberkante der Eisfälle (w7), Lichtring am Fenster (haus),
Knick in der Reling (b5), Zickzack im Schnee der nahen Tanne (b7), zerfallende Spiegelungen (b8). Geblieben ist eine: In b8 stecken die Wurfkörper des Bosses kurz ineinander, wenn sie erscheinen. Das ist Spielablauf und war vorher schon so.

Was sich noch lohnen würde (mittlere Befunde): die Kante zwischen Sand und Fels im Riff, kahle Hänge am Rand des Gartens, ein stärker gegliederter Sandplatz in b1,
Wurzeln und Krone des großen Baums in b4, ruhigere Schatten an den Hängen in b6, eckige Inselränder in w5.
