# Datenformat der Level, Szenen und Texte

Alles Spielbare steht als JSON in content/. x zeigt nach Osten, z nach Süden (positiv), Höhen in Metern. Winkel in Grad:
0 schaut nach +z (Süden), 90 nach +x, 180 nach -z (Norden).

| Datei | Inhalt |
|---|---|
| level1.json | Mühlenhof (Name im Spiel: hof), haus.json das Haus darin |
| welt1.json bis welt8.json | die Welten (w1 bis w8) |
| boss1.json bis boss8.json | die Arenen (b1 bis b8), Eingang über den Frostturm der Welt |
| szenen.json, dialoge.json, abspann.json | Szenen, Texte und Tipps, Abspann |
| figuren.json, aussehen.json | Werte und Aussehen der Figuren |

## Kopf eines Levels

`name`, `kurz`, `motto`, `thema` (hof, feld, garten, riff, dschungel, pirat, wald, alm, stadt, nordsee), `musik` (hof, w1 bis w8, boss, finale, `false`: keine Musik),
`zurueck` (Level dahinter), `start {x, z, blick}`, `gras` (Halme am Fernseher), `sicht` (so weit zeichnen bewegte Dinge),
`merke` (Signale, die der Spielstand behält), `speicher` (Schlüssel für Eier, wenn anders als der Levelname),
`szenen [{name, wenn, immer}]` (beim Betreten), `nachSzene` (nach dem Boss-Ei, spielt draußen in der Welt), `danach: "abspann"`,
`kamera {abstand, neigung, zonen [{x, z, b, t, y, blick}] (dort schaut sie von selbst in Richtung blick) oder [{x, z, b, t, y, h, neigung, abstand}] (Sprungpassage: steiler von oben und weiter weg, ohne Drehen, y ± h grenzt die Höhe ein), fokus (false: hält den Boss nicht im Bild)}`, `stimmung` (überschreibt das Thema: himmel, nebel, licht, schatten), `hoch` (nur Laptop-Stufe "hoch": einzelne Werte aus src/hoch/stimmungen.js überschreiben, z. B. `{"sonne": 2.8, "gras": {"hoehe": 0.4}}`), `fallHoehe`, `zaunRand`,
`unterwasser`, `luft` (Sekunden), `decke` (höher schwimmt niemand), `tau` (nur Hof: Schneeradius), `friede [[x, z, r]]` (dort greifen Gegner nicht an, gilt von selbst am Start, vor Türen und bei Tafeln, Freunden, Körben), `belaege [{belag, x, z, b, t | r}]`, `friedlich` (kein Herzverlust, keine Herzanzeige, kein Eierzähler).

## Gelände

`gelaende {breite, tiefe, raster, basis, wasserY, abgrund, palette, formen[], farben[]}`. Formen gelten nacheinander:

| typ | Angaben |
|---|---|
| wellen | h, laenge |
| huegel | x, z, r oder rx/rz, kern, h |
| plateau | x, z, b, t oder r, h (absolut), kante, ecke, dreh, wellig |
| rampe | von [x, h, z], nach, breite |
| graben | punkte, breite, kante, tiefe (relativ) |
| see | x, z, rx, rz, tiefe, kern, wellig |
| rand | ab, weite, h, zack, dx, dz, rund (Berge außen herum) |

`farben`: Wege `{punkte, breite}` oder Flecken `{x, z, r}` / `{x, z, b, t}`, mit `farbe` und `franse`.

## Feste Welt

- `bloecke {stil, x, z, h | auf, b, t | r, d, farbe, reihe {n, dx, dz, dh}, fest, luftig, einweg, glatt, belag, kletter, unsicher}`.
  h ist die Oberkante absolut, auf zählt ab dem Boden. luftig: die Kamera schaut hindurch. glatt: kein Wandsprung.
  keinBoden: seitlich fest, aber niemand kann darauf stehen (so sind auch Tafeln gebaut).
  Stile: src/game/stile.js.
- `treppen {von, nach, breite, stil}`, `bruecken {von, nach, breite, durchhang, stein, gelaender}` (entlang einer Achse).
- `bauten {art, x, z, y, dreh, gr, ...}`: src/game/bauten/ (eine Datei je Welt). Kollision dreht nur in Vierteln sauber.
- `deko {art, orte [[x, z, größe, y]]}`, `streu {art, n, x, z, b, t | r, innen, gr, saat, abstand, frei, steil, hoehe, nass}`: src/game/deko.js.
  Auf der Südseite (Kameraseite) von Eiern, Türen, Schaltern und Tafeln lässt streu hohe Bäume und dicht davor auch Felsen von selbst weg. Bäume und große Blätter zwischen Kamera und Figur ducken sich im Spiel weg.
- `wasser {x, z, breite, tiefe, y, unsichtbar}`, `faelle {x, z, oben, unten, breite, dreh, vor}`.

## Dinge

Dinge setzen Signale (`setzt`) und hören darauf (`wenn`). Sprache für `wenn`: `"signal"`, `"!signal"`, `"a|b"`, `["a", "b"]` (alle),
`"eier>=5"` (dieses Level), `"w1>=5"`, `"freunde>=5"`, `"bosse>=3"`, `"boss:w1"`, `"freund:freund1"`, `"gesehen:w2:nase"`, `"ei5"`, `"sieg"`, `"solo"`, `"duo"`.

| typ | Angaben (neben x, z, y, dreh, wenn) |
|---|---|
| schalter | art platte, stampf, ei, hebel · setzt, halten, zeit, hoch, hinweis, nurFiguren (Traglinge drücken nicht) |
| tor | b, hoch, art gitter, eis, holz, laser, bleibt, setzt (Signal beim Aufgehen) |
| plattform | weg [[x, h, z]], tempo, warte, rund, versatz, ruf, einmal, stil, b, t, r, d |
| faellt, dreh, wippe, waechst | stil, Maße, h, tief |
| feder | hoehe, weit, lahm, art feder, pilz, kissen |
| liane, kanone, aufwind | h, l · ziel [x, h, z], hoch · r, h, kraft |
| stroemung | b, t, h, schub [x, z], takt [an, aus], striche |
| schildkroete | weg, tempo, ruf (fährt, solange jemand draufsteht, schützt vor Strömung) |
| riesenmuschel, truhe | offen, solange wenn gilt |
| blasen, fische | h · hoch, r, n, farbe, links |
| floss | Ente zieht es am Seil. ziel [x, z, r] und setzt: Signal, wenn dort jemand darauf mitfährt |
| kiste | art kiste, eis, fass, fels, heu · gr, setzt, herz |
| buddel | setzt, herz (nur der Hund) |
| sammel | orte, form kern, nuss, perle, schraube, chip, muenze, flocke · name, setzt |
| rennen | ringe [[x, z, y]], sek, setzt, hinweis |
| tragling | form schluessel, kaltesei, zahnrad, hut, nuss, tomate, bombe, samen · ziel [x, z], zielR, zielY, setzt, sek (Zeit ab dem Aufheben), zuSpaet, verschwindet |
| laser, band, roller | l, hoch, takt, dreht, arme · l, b, tempo, gegen · bis, form (fass, kastanie ...), r, n, tempo, versatz |
| lianenfalle, voegel | h, wenn (Netz fällt) · n, r, hoch (Papageien kreisen, nur Zierde) |
| schwimmfass | quer, bis [x, z] und tempo (treibt hin und her), sinkt (Sekunden mit Hase drauf) |
| kran | arm, von, nach (Grad), tief, hoch, pult [x, z]: einer steuert, einer fährt mit. setzt: Signal, wenn er so oben ankommt |
| leuchtfeuer | y, l: zwei drehende Lichtkegel (nur Zierde) |
| federpilz | h, r, hoehe (so hoch federt er), mehr (dazu beim Stampfen), farbe |
| drehlampe, lichtpilz | von, nach, halb (Grad), weit, steigt · h (absolut), r, nach (Sekunden, die er offen bleibt): trägt nur im Licht einer Drehlampe. Die Lampe leuchtet nur, solange jemand sie hält (allein auch nach dem Wechseln) |
| wachuhu | weit, heim [x, z] (dorthin pustet er), lockt (Signal), lock [x, z] (dorthin schaut er dann), hort [x, z, r] (wer dort steht, wird sofort bemerkt) |
| wettlauf | wer, weg [[x, z]], tempo, setzt, text, danach: Wer ihn anspricht, muss vor ihm am Ziel sein |
| rutsche | punkte [[x, h, z]], breite, tempo, ab (Absprungtempo am Ende): oben hineinlaufen, Stick lehnt zur Seite |
| seilbahn | von [x, h, z], nach, tempo, wenn (Strom): fährt mit Fahrgast, kommt leer zurück. setzt: Signal bei Ankunft mit Fahrgast |
| echoglocke | setzt, zeit (so lange klingt sie nach), fertig (Signal, ab dem sie still bleibt) |
| drohne | pult [x, z], gebiet [x0, z0, x1, z1], saeulen [[x, z, r]]: eine Figur fliegt, die andere fährt mit. ziel [x, z, r] und setzt: Signal, wenn beide so dort ankommen |
| lautsprecher | sprueche ["@..."]: Rotpelz meldet sich beim Vorbeigehen, jeder Spruch einmal |
| ufos, lichtsaeule | n, r, hoch · r, h (nur Zierde) |
| ranke | h (absolut), unten, art ranke, tomate, stange, kratz, leiter · nur (katze) |
| zone | r, setzt, szene (einmal beim Betreten) |
| gemaelde | wie der Bau gemaelde, hängt aber nur, wenn `wenn` beim Betreten gilt |
| portal | ziel, form "tuer" (unsichtbar), r, name, eier, zuText, vorSzene, raus [x, z] (hier kommt man heraus, wenn man aus "ziel" zurückkehrt; in Boss-Arenen geht es immer am Start los), hoch, einseitig (von hinten unsichtbar, für Tore hinter dem Start), still (sagt nichts, solange es zu ist), id und bild {x, z, dreh, b, h, hoch} (Gemälde, durch das man geht: Maß wie der Bau gemaelde. Ist es offen, leuchtet es. Es nimmt nur mit, wer darauf zuläuft, nicht wer an der Wand vorbeigeht. Wer hier hineingeht, kommt auch vor diesem Bild wieder heraus) |
| tafel, figur, opabuddel | text, falsch · wer, text, nah, geste · tipps |
| kaefig | freund, dann [x, z, dreh] (sein Platz danach), ruf (sagt er im Käfig), text (danach), szene (statt des Dankes), setzt (Signal, sobald er frei ist, auch in alten Spielständen), geht (verschwindet danach, weil ein anderes Ding ihn zeigt) |
| zuhause, flugmaschine | Platz eines befreiten Freundes auf dem Hof: freund, dreh · Rotpelz schwebt und surrt, solange `wenn` gilt |
| korb, laterne, kuekenwiese | wer hund, katze (erst, wenn der Freund frei ist) |

Gegner (`gegner`): blechhuhn, moehrenrakete, panzerschnecke, plumpsballen, schnapptulpe, knallerbse, hagelkraehe, staubgespenst,
stachelkastanie, frostling, schneemann, kugelfisch, krabbe, blechhecht mit bis, r, tempo, sicht, leine, takt, hoch, gr, setzt, herz, einmal.

Eier (`eier`): nr (1 bis 12, im Hof 1 bis 24), name, mission, x, z, `y` oder `auf`, wenn, `nimmWenn` (nur dann greifbar, z. B. solange die Muschel offen ist). `frost`: Bedingung. Bis sie einmal gilt, steckt das Ei im Eisblock (`frostText` sagt, was fehlt, `frostLos: true`: nur offen, solange sie gilt). So lassen sich Zusammenspiel-Eier nicht allein erreichen. Unter Dächern immer `y` angeben. Nr. 12 ist das Boss-Ei.

## Nordlicht (content/nordlicht.json, src/game/dinge_nordsee.js)

Der Strand an der Nordsee: keine Gegner, keine Eier, die zählen, kein Scheitern. Norden (-z) ist die offene See.

| Ding | Felder |
|---|---|
| nordsee | muss als Erstes in `dinge` stehen. stufe (Wind am Anfang, 0 Brise bis 4 Sturm), warten (so viele Sekunden sitzt man bei Sturm, bis das Polarlicht kommt), gischt [[x, z]] (hier spritzen Wellen hoch), frei [[x, z, r]] (kein Strandhafer), texte.licht. Setzt das Signal polarlicht |
| windfahne | Aktion dreht den Wind eine Stufe weiter. Nach dem ersten Polarlicht gibt es hier eine sechste Stufe dafür |
| strandkorb | dreh, texte.sitzen. Zwei Plätze, Springen steht auf |
| kate | y (Fußboden), texte sessel, kandis, sahne, dank. Zwei Sessel, im Sitzen führt Aktion durch die Teestunde |
| robbe | dreh, ei (Bedingung, ab der das goldene Ei bei ihr liegt), texte kraulen, moin. Wer das Ei wärmt, setzt das Signal kueken |
| boje | ziel, text, name, r, raus [x, z, y], versunken (steht am Meeresgrund). Aktion läutet und reist, zu zweit nur zusammen |

Meer und siebte Welle: src/game/meer.js. Himmel, Regen, Strandhafer: nordwetter.js. Kate: nordkate.js. Alle Geräusche entstehen aus Code
(src/engine/geraeusche.js), `node werkzeuge/horch.mjs [ORDNER]` prüft sie ohne Browser und schreibt sie auf Wunsch als WAV.

## Boss

`boss {art, x, z, radius, schaden, siegTitel, ...}`. art steht in src/game/boss/index.js. Werkzeug: src/game/boss/basis.js, Vorbilder
kikeriki.js, kaefer.js, krake.js. Texte unter `texte.<art>` in dialoge.json, im Code als "@art.wort".
Jeder Boss hat dort `tafel` (Tafel am Eingang) und `buddel` (drei Sätze, einer je Drittel des Kampfes, nach drei verpassten Gelegenheiten).
Die Werte je Runde stehen bei Boss 1 bis 3 oben in ihrer Datei (`PHASEN`), bei 4 bis 8 im Level unter `phasen`. Zeichensprache, Hilfe und Erleichterung
stehen für alle in basis.js. Neu in `phasen`: boss4 `schwuenge` 0 (ohne Lianenschwung), boss5 ohne `guesse` (kein Wasser), boss7 `wellen` 0 (keine Lawine),
ohne `ball` (er wirft in der Pause nicht), boss8 `wende` (Sekunden, bis der Laser die Richtung wechselt).
Kniffe ab Runde 2: boss4 `klappe` [Sekunden offen, zu], boss5 `fassBeimTau` (Sekunde, in der beim Tauziehen ein Fass losrollt, dazu `fassSchaden`),
boss6 `faellt` [Nummern aus `verstecke`, nach dem ersten und zweiten Treffer], boss7 `roller` (Abstand der einzelnen Schneebälle in der Pause), boss8 `spalt` (Breite der Lücke, 0.95 normal).

## Szenen

`{figuren, ort [x, z] | "start", y (Bodenhöhe des Orts), bleibt, gegner, schritte []}`. Ein Schritt: `sagt [wer, satz]` oder `text`, `sek`, `kamera [x, y, z, zielX, zielY, zielZ]`,
`bis` (Kamerafahrt), `leute {name: {x, z, y, blick, nach [x, z], geste, weg, sitzt, gr}}`, `klang`, `musik`, `puff [art, x, y, z]`, `setze`, `wackle`, `blende`, `tau`, `wenn` (Schritt kommt nur, wenn die Bedingung beim Beginn gilt).
Namen: ente, hase, bruno, mila, quentin, tilda, flitz, buddel, rotpelz, maschine1, ei1, eikalt, kueken1 (Ziffern unterscheiden mehrere). `rollt: true` lässt ein Ei auf seinem Weg rollen statt sich zu drehen.
Schritte mit Text (`sagt` oder `text`) warten, bis jemand drückt: erster Druck zeigt den ganzen Satz, zweiter blättert. `sek` bestimmt dort nur Kamera und Wege.
abspann.json: `zeilen` und `epilog {level, szene}` (kleine Szene nach dem Abspann, danach geht es auf dem Hof weiter).
Steht dieselbe Nebenfigur schon in der Welt, ist sie während der Szene unsichtbar. Bei `ort: "start"` stehen Ente und Hase am Startpunkt, egal aus welcher Tür sie kamen.
Nach jeder Änderung an Ort oder Kamera `node werkzeuge/szenen.mjs NAME` laufen lassen: Es meldet Köpfe, die hinter Geländern, Bäumen oder anderen Figuren stecken.

## Musikdateien

assets/musik/liste.json: Dateinamen oder `{ datei, von, bis, laut }`. Der Name ist der des Stücks (`musik` im Level: hof, w1 bis w8, boss, finale, abspann).
Schreiben und prüfen: `node werkzeuge/musik.mjs`. Ohne Datei spielt die gerechnete Musik aus src/engine/musik.js. Siehe assets/musik/LIESMICH.md.

## Ziele und Funk

`ziele` in dialoge.json, benutzt von src/game/ziel.js. Je Welt `eingang`, `eier`, `turm` und, falls dort jemand im Käfig sitzt, `freund` (mit `kennung`), jeweils mit `ziel` (steht in der Pause) und `funk` (Sprüche von Opa Buddel,
wenn 150 s, danach je 120 s nichts vorangeht: erst vage, dann deutlicher). `prolog` gilt, bis `bis` erfüllt ist, sein `ort` leuchtet wie ein Eingang. Der Frostturm braucht `eier: 5` und in den Welten 2 bis 6 `wenn: "freund:..."`. `ei` baut den zweiten und dritten Spruch aus `name` und `mission` eines fehlenden Eis,
deshalb muss `mission` nach einem Doppelpunkt stehen können. Der nächste Eingang (oder die Tür auf dem Weg dorthin) leuchtet, bis man ihn betritt; die Kamera zeigt ihn beim ersten Mal
von der Seite, auf der `raus` liegt. Gemerkt wird das im Spielstand unter gesehen: `da:w2` (betreten), `blick:hof:w2:w2` (gezeigt).

## Prüfen

    node werkzeuge/schnell.mjs w1 [--nur=1,2] [--wer=solo|duo] [--spur]   (ohne Browser, wenige Sekunden je Ei)
    node werkzeuge/regeln.mjs [dialoge,blicke,ziele,...]                (ohne Browser: Dialoge warten, Kamerablicke, nächster Eingang, Funk ...)
    node werkzeuge/schau.mjs w1 ORDNER "start:spiel" "oben:0,40,40,0,0,0" [--2] [--tv] [--hase] [--eier=5] [--frei] [--szene=w1]
    node werkzeuge/pruefe.mjs w1 [--nur=1,2] [--wer=solo|duo] [--bild=ORDNER]
    node werkzeuge/probe.mjs w1 "return k.eier.gold.length"
    node werkzeuge/ablauf.mjs ORDNER [--2] [--intro]
    node werkzeuge/szenen.mjs [NAME ...] [--knapp] [--bild=ORDNER]        (sieht die Kamera in jeder Szene alle Köpfe?)
    node werkzeuge/bilder.mjs [--ohne]                                  (Bilder im Haus: zu, offen, hinein, Rückweg)
    node werkzeuge/direktlink.mjs ORDNER [LEVEL] [2|ente|hase]            (Direktlink, dann Spielstand und Neuladen)
    node werkzeuge/blicke.mjs ORDNER [w1,w2] [--stufe=hoch|ultra] [--messen] [--geteilt] [--tv]   (feste Kamerablicke aus blicke.json, mit Bildrate)
    node werkzeuge/vergleich.mjs VORHER NACHHER ZIEL                    (Tafeln vorher und nachher, siehe docs/grafik/README.md)

    node werkzeuge/flaechen.mjs [hof,w1] [--stufe=tv|hoch]               (ohne Browser: deckungsgleiche Flächen, die flackern würden)
    node werkzeuge/flackern.mjs ORDNER [dach,muehle,kate,figur,boss] [--tv]   (Bildfolgen und Flackern je Bildpunkt, über 3 Mal pro Sekunde ist ein Fehler)

    node werkzeuge/ruckler.mjs ORDNER [hof,w4] [--2] [--alt=schatten] [--sek=40]   (fährt durch die Level, schreibt Flugschreiber-Dateien und wertet sie aus)
    node werkzeuge/flugbericht.mjs flug-w4.json                          (Auswertung einer Aufzeichnung: im Spiel ?flug=1, dann F9 oder der Knopf unten links)

Zum Eingrenzen schaltet ?alt=schatten den fernen Schatten in der Laptop-Stufe auf den alten Weg zurück (alles auf einmal, alle 20 Bilder).
Bildraten messen: EH_MESSUNG=1 davor setzen, dann warten alle anderen Tests so lange.

Eier: `{nr, name, mission, x, z, y | auf | boden, wenn}`. auf zählt ab der obersten Fläche an der Stelle, boden ab dem Gelände (unter Dächern nehmen).
`gitterdach {b, t, h, glas}` deckt offene Höfe ab, damit niemand über die Mauer kommt. Tafeln sind 4,3 m hoch fest, also keine Stufe.
Bot-Schritt `feder [x, z, [zielX, zielZ, zielY]]` springt über eine Feder, `springe` kennt `spaet` (zweiter Sprung erst im Fallen).
Bot-Schritt `kette [[schritte], x, z]` versucht mehrere Schritte als Ganzes, nach einem Sturz wieder von (x, z) aus. `laser [x, z, start]` hüpft über drehende Laser.

Wege zu den Eiern: werkzeuge/loesungen/<level>.mjs, Schritte siehe werkzeuge/bot.js. Boss-Taktiken: werkzeuge/bosse.js.
