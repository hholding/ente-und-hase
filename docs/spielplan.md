# Spielplan: das Gedächtnis des Projekts

Auftrag: docs/auftrag-spiel.md. Diese Datei sagt, was gebaut wird, was fertig ist und was als Nächstes kommt.
Neue Sitzung: erst diese Datei, dann `git log`, dann beim ersten offenen Meilenstein weitermachen.

## Stand

| Meilenstein | Stand |
|---|---|
| Phase 0: Bestandsaufnahme, Branch, beide Versionen gestartet (0 Konsolenfehler) | fertig |
| Phase A: Fundament (Bewegung, Kamera, Wechsel, Werkzeugkasten, Hub, Welt 1, Kikeriki-Kaiser) | fertig |
| Phase B: Welten 2 bis 8, 8 Bosse, Finale, Abspann, Epilog | fertig |
| Phase C: 12 Eier je Welt, 24 Hof-Eier, Hund und Katze | fertig, 120 Eier |
| Phase D: Laptop-Glow-up | fertig und gemergt |
| Phase D: Feinschliff, Balancing, Messungen, Schlussbeweis | fertig (22.12.2026) |
| Schönere Grafik am Laptop (alle 19 Level, Stufen "hoch" und "ultra") | fertig, siehe docs/grafik/README.md |

Das Spiel ist seit dem 23.12.2026 live (main auf 5dbe464). Danach hat Lucas gespielt und drei Schwächen gefunden, sie sind auf "spiel" behoben
(Abschnitt "Nach dem ersten Spielen"). Nächster Schritt: Freigabe von Lucas zum Veröffentlichen, danach die Messliste unten am echten Stick und mit echten Handys.
Die schönere Grafik für den Laptop (Branch t3/upgrade-world-visuals) ist gemergt: Vorher-Nachher-Bilder, Messtabelle und Urteil des Prüfers stehen in
[docs/grafik/README.md](grafik/README.md). Der Code liegt in src/hoch/ und wird am Fernseher nie geladen, die TV-Bilder und Draw Calls sind gleich geblieben.

Feedback der Familie (Zweig familie-feedback, 24.12.2026): alle 13 Punkte sind gebaut, aber noch nicht im Browser geprüft. Ohne Browser belegt:
ganz.mjs solo und duo je 120 Eier, 8 Bosse, 5 Freunde, 0 Fehler, regeln.mjs 217 von 217, flaechen.mjs 0 Stellen. Es fehlen flackern, ruckler, messen, schrift,
ablauf, handy und ganz im Browser. Alles unter "Belegt" gilt für den Stand davor (3f216b7).

Belegt am 23. und 24.12.2026:

- Durchlauf vom Prolog bis zum Abspann im Browser (werkzeuge/ganz.mjs), solo und zu zweit: je 120 von 120 Eiern (8 x 12 + 24), 8 Bosse,
  5 Freunde, 0 Konsolenfehler, 61 und 63 Minuten Spielzeit (Bot). Szenen, Türen und Frosttürme laufen dabei echt mit.
  Nach dem Grafik-Umbau in Stufe "hoch" wiederholt (`--stufe=hoch`), zuletzt am 24.12.2026 auf dem endgültigen Stand (Commit 02888f3):
  dasselbe Ergebnis, je 62 Minuten Spielzeit.
- Ladetest in Stufe "hoch" (Hof, w1, w4, w6, Nordlicht, allein und geteilt): 0 Konsolenfehler, kein Standbild, längste Lücke zwischen zwei Bildern 44 ms.
- Vor dem Grafik-Umbau geprüft und seitdem nicht wiederholt: Handy-Controller mit zwei Handy-Seiten (werkzeuge/handy.mjs): verbinden, Figurenwahl, Spielstand, Sticks zugleich, geteiltes Bild,
  alle Knöpfe, Pause, Neuladen der Handy-Seite.
- Speichern, Laden, Pause und Lautstärke, solo und zu zweit (werkzeuge/ablauf.mjs), am 24.12.2026 wiederholt.
- Bilder aller Welten und Bosse angesehen und mit den Konzeptbildern verglichen.
- Messtabelle unten.

## Nach dem ersten Spielen (23.12.2026)

- **Szenen:** Opa Buddel erzählt vor der Windmühle statt hinter dem Brückengeländer. werkzeuge/szenen.mjs prüft alle 32 Szenen an 292 Kamerastellen:
  kein Kopf ist verdeckt. Steht eine Szene am Start, stehen Ente und Hase jetzt auch wirklich dort, wo die Kamera hinschaut.
- **Laufen:** An Brücken, Stegen und Zäunen im Hof verdeckt das Geländer den Kopf an 1 von 584 Stellen (genau hinter dem Eckpfosten). Steckt die Kamera
  dicht hinter der Figur in einer Wand, lässt sie die Rückseite von Kletterwänden weg (SICHT_ENG in camera.js).
- **Bilder im Haus** führen nach w1, w3, w4 und w7, leuchten, wenn sie offen sind, und nehmen nur mit, wer darauf zuläuft. Der Rückweg endet vor
  demselben Bild (herkunft in main.js). Prüfen: werkzeuge/bilder.mjs.
- **Direktlink** ohne Spielstand: Beim Verlassen des Levels kommt die Auswahl von Figur und Spielstand, danach wird normal gespeichert. Mit test=1, mess=1
  oder debug=1 bleibt es beim direkten Einstieg. Prüfen: werkzeuge/direktlink.mjs.
- **Zähler** im Hof und im Haus heißt "alle Welten".

## Leitung und Helfer (Ansage von Lucas, 22.12.2026)

Die Leitung baut, bis zu 3 Subagenten arbeiten im Hintergrund. Nur die Leitung ändert gemeinsame Dateien (src/main.js, src/engine/,
dinge.js, gegner.js, level.js, szenen.js, deko.js, themen.js, alle index.js, dialoge.json, szenen.json, docs/spielplan.md) und nur sie mergt in "spiel".

| Helfer | Aufgabe | Branch / Worktree | Stand |
|---|---|---|---|
| 1 Laptop | Phase D, Punkt 10 des Auftrags | spiel-laptop, .claude/worktrees/laptop | fertig, gemergt |
| 2 Bosse | Bosse 4 bis 7 | spiel-bosse, .claude/worktrees/bosse | fertig, gemergt |
| 3 Tester | spielt solo und zu zweit, vergleicht Bilder, höchstens 10 Befunde | .claude/worktrees/test (nur zum Lesen) | fertig: Runde 1 (Hof, Haus, W1, W2), Runde 2 (W3, W4), Runde 3 (W5 bis W8) abgearbeitet |

- Helfer lesen zuerst docs/auftrag-spiel.md und diese Datei, committen klein auf ihrem Branch, pushen nie.
- Jedes Ergebnis prüft die Leitung selbst im Browser, bevor sie es mergt.
- Immer nur ein schwerer Lauf gleichzeitig (Ansage von Lucas): jeder Browser-, Test- oder Renderlauf geht über die gemeinsame Warteschlange
  `node ~/.ehtools/schwer.mjs <befehl>` (Zeitlimits dahinter). Ein Zeitlimit ist kein Codefehler, erst einzeln wiederholen. Nur eigene Läufe beenden.
  Leistungswerte sind vorläufig, bis sie auf ruhigem Rechner nachgemessen sind (EH_MESSUNG=1 vor dem Befehl).
- Alle Helfer sind fertig, ihre Worktrees und Branches sind entfernt.
- Aus Testrunde 3: Alle Zusammenspiel-Eier in W5 bis W8 gingen anfangs auch mit einer Figur. Seitdem stecken sie im Eisblock (Feld `frost`),
  der nur taut, wenn beide die Aufgabe wirklich lösen. Dazu friedliche Zonen an Türen, Tafeln, Glocken und Kran, und Bäume, die sich vor der Kamera ducken.

## Welten

Zusammenspiel-Stellen brauchen zwei Figuren, allein gehen sie mit Wechseln. Die Zahl davor ist die Nummer des Eis. Ei 12 ist immer der Boss.

| Level | Eier | Zusammenspiel | Gegner | Boss |
|---|---|---|---|---|
| hof, haus | 22 + 2 | Huckepack, Platten, Floß | wenige | |
| w1 Sonnenblumenfeld | 11 + 1 | 5 Der Zweite hält das Tor, 6 Huckepack-Felsen | Blechhuhn, Plumpsballen, Möhrenrakete | Kikeriki-Kaiser |
| w2 Riesen-Gemüsegarten | 11 + 1 | 5 Zwei Platten, 6 Rekordkürbis | Panzerschnecke, Schnapptulpe, Blechhuhn | Kartoffelkäfer-Panzer |
| w3 Korallenriff | 11 + 1 | 5 Der versunkene Tempel, 6 Riesenmuschel | Kugelfisch, Krabbe | Mecha-Krake |
| w4 Mango-Dschungel | 11 + 1 | 4 Geben und Nehmen, 5 Wippenflug | Stachelkastanie, Schnapptulpe | Affenkönig |
| w5 Piratenbucht | 11 + 1 | 5 Floßfahrt, 6 Hoch hinaus (Ladekran) | Möhrenrakete, Krabbe, Hagelkrähe, Blechhuhn | Kapitän Pelikan |
| w6 Flüsterwald | 11 + 1 | 9 Einer leuchtet, einer hüpft, 10 Wach-Uhu | Stachelkastanie, Schnapptulpe, Plumpsballen, Knallerbse | Uhu-Wächter |
| w7 Gipfel-Alm | 11 + 1 | 5 Seilbahn mit Strom, 6 Echo-Glocken | Frostling, Schneemann, Hagelkrähe | Frost-Yeti |
| w8 Fuchsopolis | 11 + 1 | 5 Laserschleuse, 6 Drohnentaxi | alle Sorten | Professor Rotpelz, Finale |

Dazu kommt **Nordlicht** (content/nordlicht.json), ein Strand an der Nordsee zum Ausruhen, für Maven. Keine Gegner, keine Herzen, keine Eier,
die zählen (es bleibt bei 120). Eingänge: das graue Bild im Mühlenhaus (hängt erst nach dem Abspann) und die versunkene Glockenboje im
Korallenriff hinten links (immer offen). An der Windfahne dreht man den Wind von Brise bis Sturm. Wer bei Sturm eine Weile warm sitzt
(Strandkorb oder Kate mit Teestunde), sieht das Polarlicht. Nach dem Abspann liegt bei der Robbe ein goldenes Ei, daraus schlüpft ein
Möwenküken im Friesennerz. Noch nicht gebaut: Watt mit Fußspuren, Leuchtturm mit Nebelhorn, echte Tonaufnahmen.

Prüfen: `node werkzeuge/schnell.mjs LEVEL` (ohne Browser, Sekunden), `node werkzeuge/pruefe.mjs LEVEL` (im Browser),
`node werkzeuge/ganz.mjs solo|duo [--ohne]` (ganzes Spiel am Stück), `node werkzeuge/handy.mjs ORDNER` (zwei Handys, Figurenwahl, geteiltes Bild),
`node werkzeuge/spruenge.mjs LEVEL` (die schwersten Sprünge, ohne Browser), `node werkzeuge/regeln.mjs` (Spielregeln, ohne Browser),
`node werkzeuge/schrift.mjs ORDNER` (Textgrößen: nichts abgeschnitten, auch im geteilten Bild),
`node werkzeuge/ablauf.mjs` (Speichern, Laden, Pause, Lautstärke), `node werkzeuge/messen.mjs` (Messtabelle),
`node werkzeuge/szenen.mjs --alles` (freie Köpfe in Szenen), `node werkzeuge/bilder.mjs` (Bilder im Haus), `node werkzeuge/direktlink.mjs ORDNER` (Direktlink),
`node werkzeuge/blicke.mjs ORDNER` und `node werkzeuge/vergleich.mjs VORHER NACHHER ZIEL` (Bilder und Bildrate am Laptop, siehe docs/grafik/README.md).

## Entscheidungen

- **Eine Seite, viele Level.** main.js hält Renderer, Eingabe, Handys, Klang und Menüs, die Level (content/*.json) werden im
  Spiel geladen und wieder freigegeben. So verbinden sich Handys beim Levelwechsel nicht neu.
- **Jedes Level hat seine eigene THREE.Scene**, beim Verlassen wird alles freigegeben.
- **Level-Dateien:** level1.json (Mühlenhof), welt1.json bis welt8.json, boss1.json bis boss8.json (Arenen, Eingang über
  den Frostturm der Welt). Speicherschlüssel: hof, w1 bis w8.
- **Dinge und Gegner sind gestapelt:** src/game/stapel.js zeichnet alle gleichen Teile in einem Draw Call. Nur Figuren
  (SkinnedMesh, je 1 Draw Call) und Bosse sind eigene Meshes.
- **Signale:** Dinge setzen Namen ("setzt") und hören auf Namen ("wenn"). Damit verbinden sich Schalter, Tore, Eier ohne Code.
- **Allein stehen beide Figuren in der Welt.** Wechseln (kurz) steuert die andere, Wechseln (halten) holt sie her. Die
  wartende Figur ist unverwundbar und kann Schalter halten. Zu zweit heißt die Taste "Winken" und ruft den anderen, am Freundeskorb heißt sie "Tauschen".
- **Huckepack:** Aktion neben der anderen Figur hebt sie auf den Kopf, sie springt mit Springen ab.
  Sprunghöhen: Ente 1,6 m (doppelt 2,85), Hase 2,56 m (doppelt 3,8). Zusammenspiel-Stufen sind 5,2 bis 6,5 m hoch und "glatt".
- **Hund und Katze:** an einem Freundeskorb tauscht man die gesteuerte Figur gegen Hund oder Katze.
- **Eier sind von Anfang an alle da** (kein Missionsmenü), in Missionen gruppiert. Eingesammelte Eier stehen beim nächsten
  Besuch blass da und lassen sich noch einmal nehmen.
- **Frostturm:** öffnet sich ab 5 Eiern der Welt. Das Boss-Ei ist immer Ei 12.
- **Prüfung:** werkzeuge/ spielt das echte Spiel im Headless-Edge mit einem Bot (Wegpunkte je Ei).

## Offen für Lucas

- Messliste (siehe unten) am echten Stick und mit echten Handys.
- Freigabe zum Pushen.

## Messliste für Stick und Handys

1. `?mess=1` am Stick: unter 2 % der Bilder über 40 ms.
2. Je Welt einmal zu zweit mit weit getrennten Figuren (geteiltes Bild) laufen: ruckelt es?
3. Handy: die neuen Tasten Ducken, Wechseln, Pause gut erreichbar? Weitsprung (Ducken halten, dann Springen) im Laufen machbar?
4. Handy bleibt beim Wechsel Hof → Welt → Boss verbunden.
5. Musik am Stick: startet nach dem ersten Druck, kein Knacken.

## Messwerte

Gemessen am 22. und 23.12.2026 mit werkzeuge/messen.mjs auf dem Entwicklungsrechner (Intel Arc 140T, Bildschirm 120 Hz), schlechtester Wert
über mehrere Stellen je Level. TV: `?tv=1`, zu zweit weit auseinander (geteiltes Bild), Grenze 150 Draw Calls. Laptop: Stufe "hoch", 1920x1080, ohne Bildraten-Grenze,
mit werkzeuge/blicke.mjs an festen Blicken (Einzelheiten in docs/grafik/README.md), Grenze 60 FPS. Die FPS-Spalten sind vom 24.12.2026,
geteilt ist der Mittelwert aus zwei Durchgängen (w8: vier). Alle Werte liegen über 60, den einen Ausreißer in w8 erklärt docs/grafik/README.md.

| Level | Draw Calls TV, geteilt | Dreiecke TV | FPS Laptop, allein | FPS Laptop, geteilt | Draw Calls Laptop |
|---|---|---|---|---|
| hof Mühlenhof | 90 | 236.332 | 85 | 95 | 258 |
| haus Mühlenhaus | 16 | 39.558 | 119 | 72 | 51 |
| w1 Sonnenblumenfeld | 112 | 399.122 | 84 | 85 | 251 |
| w2 Riesen-Gemüsegarten | 117 | 365.876 | 87 | 81 | 238 |
| w3 Korallenriff | 115 | 521.523 | 91 | 92 | 245 |
| w4 Mango-Dschungel | 103 | 533.098 | 74 | 76 | 283 |
| w5 Piratenbucht | 119 | 406.032 | 84 | 94 | 261 |
| w6 Flüsterwald | 118 | 454.385 | 71 | 84 | 299 |
| w7 Gipfel-Alm | 72 | 271.918 | 79 | 78 | 221 |
| w8 Fuchsopolis | 102 | 357.794 | 67 | 74 | 377 |
| b1 Kikeriki-Kaiser | 57 | 151.664 | 87 | 99 | 159 |
| b2 Kartoffelkäfer-Panzer | 59 | 191.696 | 88 | 97 | 147 |
| b3 Mecha-Krake | 79 | 253.390 | 94 | 91 | 195 |
| b4 Affenkönig | 45 | 142.154 | 72 | 75 | 200 |
| b5 Kapitän Pelikan | 55 | 140.986 | 89 | 77 | 103 |
| b6 Uhu-Wächter | 74 | 189.399 | 87 | 91 | 193 |
| b7 Frost-Yeti | 53 | 169.348 | 70 | 74 | 146 |
| b8 Rotpelz, Finale | 67 | 119.840 | 95 | 92 | 204 |
| nordlicht Strand (Brise, Sturm, Polarlicht) | 53 | 122.987 | 104 | 93 | 141 |
| laptop/ (eigene Laptop-Version) | - | - | 92 | - | - |

0 Konsolenfehler in allen Läufen. Auf dem Rechner liefen nebenher andere Agenten, ruhiger wird es also eher schneller. Am Fernseher baut maler.js runde
Formen gröber (`new Maler(true)`), das spart je Welt rund ein Drittel der Dreiecke. `?mess=1&level=w4` (Messlauf für den Stick) läuft durch. Am echten Fire TV Stick ist noch nichts davon gemessen.

## Bekannte Lücken

- Bildrate am echten Stick und Bedienung mit echten Handys sind ungeprüft (Messliste oben). Die Dreiecke liegen im geteilten Bild bei bis zu
  533.000 (Mango-Dschungel), am Stick gemessen wurden bisher nur Szenen mit rund 80.000. Das ist das größte Risiko. Bremst es dort,
  zuerst Deko ausdünnen (Dschungel, Riff) und Formen in grob() (maler.js) weiter vereinfachen.
- Fuchsopolis ist weniger dicht bebaut als auf dem Konzeptbild.
- Der Bot beweist, dass jedes Ei erreichbar ist, nicht wie schwer es sich für Menschen anfühlt.
