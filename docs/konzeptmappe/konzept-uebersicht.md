# Konzept: das große Bild (Michelle, Stand 13.12.2026)

Für später, nicht für den ersten spielbaren Stand. Die Bilder in docs/konzeptmappe/bilder/ zeigen Stimmung und
Ideen, nicht den fertigen Look (der bleibt Low-Poly, siehe AGENTS.md).

Vorbilder: Bewegung wie Super Mario 64 (Springen, Ducken, Stampfen, Weitsprung, Wandsprung),
Figurenwechsel und Eier wie Yoshi's Island, liebevoll gestaltete Welten wie Luigi's Mansion 3.
Stimmung sonnig und fröhlich wie Super Mario 64.

## Story

Professor Rotpelz hasst den Sommer. Jeden Sommer wechselt er das Fell, und von seinem prächtigen
Winterpelz bleibt nur ein zerrupfter Rest. Seit ihn beim Sommerfest als Welpe alle ausgelacht haben,
will er ewigen Winter.

Die goldenen Eier der Ente speichern Sonnenwärme und halten das Tal warm. Sein Frostomat 3000 saugt
die Wärme aus den Eiern und dreht sie um: Aus Sonne wird Frost, eine Kanone schießt Schneewolken in
den Himmel. Ohne Eier keine Energie.

Zeitdruck: Je länger die Eier in der Maschine stecken, desto kälter werden sie, und kalte Eier
schlüpfen nicht. Rotpelz hat sie auf Frosttürme in 8 Welten verteilt. Jedes gerettete Ei schlüpft,
das Küken watschelt der Ente hinterher.

Fortschritt sichtbar: Der Mühlenhof ist am Anfang halb eingeschneit und taut mit jedem geretteten Ei
ein Stück auf. Neue Eingänge öffnen sich. 8 Welten mit je 12 goldenen Eiern plus 24 versteckte auf
dem Hof, zusammen 120 (Gruß an die 120 Sterne aus Super Mario 64).

Bilder: bilder/story.jpg, bilder/fuchs.jpg, bilder/frostomat.jpg

## Figuren

- Ente: wirft Eier, flattert und gleitet, schwimmt und taucht.
- Hase: springt am höchsten und weitesten, rennt schnell.
- Hund (wird befreit, später spielbar): buddelt und erschnüffelt Geheimnisse.
- Katze (wird befreit, später spielbar): klettert an Wänden, schleicht.
- Grundsteuerung für alle: Springen, Doppelsprung, Ducken, Stampfattacke, Weitsprung, Wandsprung.

Zwei Sorten Eier: goldene Eier sind die geretteten Kinder (Sammelziel, wie die Sterne bei Mario).
Wurfeier mit Punkten sind die Waffe gegen Gegner, sie laufen der Ente hinterher wie bei Yoshi.

Bilder: bilder/figuren.jpg, bilder/gameplay-eierwurf.jpg

## Tipp-Figur

Opa Buddel (Maulwurf) und Hinweistafeln, siehe figuren.md.

## Hub: Mühlenhof

Frei begehbar wie das Schloss in Super Mario 64. Eingänge in die Welten: Seerosen im Teich,
Gemälde im Flur des Bauernhauses, eine Riesen-Sonnenblume, die Gießkanne, ein Ruderboot,
eine Baumhöhle, eine Schneekugel und der Fernseher.

Bilder: bilder/hub-muehlenhof.jpg, bilder/hub-gemaelde-flur.jpg

## Die 8 Welten (Schwerpunkt Wasser und Pflanzen)

| # | Welt | Eingang | Herausforderungen | Gegner | Boss am Frostturm |
|---|---|---|---|---|---|
| 1 | Sonnenblumenfeld (Pflanzen) | Riesen-Sonnenblume im Hofgarten | Einstiegswelt: Springen, Ducken, Stampfen, Eier werfen lernen; Sonnenblumen als Plattformen | Blechhühner, Plumpsballen, Möhrenraketen | Kikeriki-Kaiser (Riesen-Blechhahn) |
| 2 | Riesen-Gemüsegarten (Pflanzen) | Gießkanne | Alles ist riesig: an Tomatenstangen klettern, über den Gartenschlauch balancieren, Maulwurfstunnel | Panzerschnecken, Schnapptulpen | Kartoffelkäfer-Panzer |
| 3 | Korallenriff (unter Wasser) | Blaue Seerose im Teich | Tauchen mit Luftblasen, durch Blasenringe schwimmen, auf Schildkröten reiten, Schatzsuche | Kugelfisch-Minen, Zangenkrabben | Mecha-Krake |
| 4 | Mango-Dschungel (Pflanzen und Wasserfälle) | Gemälde im Flur | Lianen schwingen, Tempelrätsel, Wasserfälle, Hängebrücken | Stachelkastanien, Schnapptulpen | Affenkönig-Automat |
| 5 | Piratenbucht (über Wasser) | Ruderboot am Steg | Fass-Hüpfen auf Wellen, Kanonen, Leuchtturm-Aufstieg | Möhrenraketen aus Schiffskanonen, Hagelkrähen | Kapitän Pelikan |
| 6 | Flüsterwald (Pflanzen und Bach) | Baumhöhle der alten Eiche | Pilz-Trampoline, Baumwipfelpfade, Trittsteine im Bach, Buddelstellen für den Hund | Stachelkastanien, Schnapptulpen | Uhu-Wächter |
| 7 | Gipfel-Alm (Schnee, gefrorener See) | Schneekugel auf dem Kaminsims | Seilbahn, Eisrutschen, Schlittschuh-See, Lawinen-Schneebälle | Frostlinge, Schneemänner | Frost-Yeti (Roboter) |
| 8 | Fuchsopolis (High-Tech-City, Finale) | Fernseher, erst wenn alle anderen Welten geschafft sind | Laserschranken, Fließbänder, Schwebeplattformen | Alle Gegnerarten, Frostlinge | Professor Rotpelz im Frostomat 3000 |

Bilder: bilder/welt1-sonnenblumenfeld.jpg bis bilder/welt8-fuchsopolis.jpg

Parkplatz (gestrichen, vielleicht als Bonus): Honigstock, Das Große Haus, Zuckerbäckerei,
Wolkenkuppel, Kaktus-Canyon, Grillvulkan, Spukscheune, Seerosen-Sumpf (Wasser und Pflanzen).

## Gegner

| Gegner | Vorbild bei Mario | So funktioniert er |
|---|---|---|
| Blechhuhn | Gumba | Draufspringen, dann fliegt der Aufziehschlüssel weg |
| Möhrenrakete | Kugelwilli | Fliegt geradeaus aus Möhrenkanonen, man kann draufspringen und kurz mitreiten |
| Panzerschnecke | Koopa | Draufspringen, dann das Haus wegkicken |
| Plumpsballen | Steinblock | Grummeliger Heuballen, der auf Wege knallt |
| Schnapptulpe | Piranha-Pflanze | Schnappt aus Blumentöpfen |
| Knallerbse | Bob-omb | Läuft hinterher und knallt; man kann sie werfen und Wände sprengen |
| Hagelkrähe | Lakitu | Sitzt auf einer Wolke und wirft Hagelkörner |
| Staubgespenst | Buu Huu | Bewegt sich nur, wenn man wegschaut |
| Stachelkastanie | Stachi | Nicht draufspringen, mit einem Ei abschießen |
| Frostling | Fußsoldaten des Fuchses | Werfen Schneebälle und frieren Plattformen ein |

Bild: bilder/gegner.jpg
