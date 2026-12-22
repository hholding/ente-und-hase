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
| Phase D: Feinschliff, Balancing, Messungen, Schlussbeweis | in Arbeit |

Nächster Schritt: Schlussbeweis. Offen sind, in dieser Reihenfolge:

1. Testrunde 3 (Welt 5 bis 8, Boss 8), schwere Befunde beheben, danach Durchlauf wiederholen
2. Messtabelle auf ruhigem Rechner (werkzeuge/messen.mjs)
3. Worktrees entfernen, letzte Sicherung

Belegt am 22.12.2026:

- Durchlauf vom Prolog bis zum Abspann im Browser (werkzeuge/ganz.mjs): solo 120 von 120 Eiern, 8 Bosse, 5 Freunde, 63 Minuten Spielzeit
  (Bot), 0 Konsolenfehler. Zu zweit genauso. Szenen, Türen und Frosttürme laufen dabei echt mit.
- Handy-Controller mit zwei Handy-Seiten (werkzeuge/handy.mjs): verbinden, Figurenwahl, Spielstand, Sticks zugleich, geteiltes Bild,
  alle Knöpfe, Pause, Neuladen der Handy-Seite.

## Leitung und Helfer (Ansage von Lucas, 22.12.2026)

Die Leitung baut, bis zu 3 Subagenten arbeiten im Hintergrund. Nur die Leitung ändert gemeinsame Dateien (src/main.js, src/engine/,
dinge.js, gegner.js, level.js, szenen.js, deko.js, themen.js, alle index.js, dialoge.json, szenen.json, docs/spielplan.md) und nur sie mergt in "spiel".

| Helfer | Aufgabe | Branch / Worktree | Stand |
|---|---|---|---|
| 1 Laptop | Phase D, Punkt 10 des Auftrags | spiel-laptop, .claude/worktrees/laptop | fertig, gemergt |
| 2 Bosse | Bosse 4 bis 7 | spiel-bosse, .claude/worktrees/bosse | fertig, gemergt |
| 3 Tester | spielt solo und zu zweit, vergleicht Bilder, höchstens 10 Befunde | .claude/worktrees/test (nur zum Lesen) | Runde 1 (Hof, Haus, W1, W2) und Runde 2 (W3, W4) abgearbeitet, Runde 3 (W5 bis W8) offen |

- Helfer lesen zuerst docs/auftrag-spiel.md und diese Datei, committen klein auf ihrem Branch, pushen nie.
- Jedes Ergebnis prüft die Leitung selbst im Browser, bevor sie es mergt.
- Immer nur ein schwerer Lauf gleichzeitig (Ansage von Lucas): jeder Browser-, Test- oder Renderlauf geht über die gemeinsame Warteschlange
  `node ~/.ehtools/schwer.mjs <befehl>` (Zeitlimits dahinter). Ein Zeitlimit ist kein Codefehler, erst einzeln wiederholen. Nur eigene Läufe beenden.
  Leistungswerte sind vorläufig, bis sie auf ruhigem Rechner nachgemessen sind (EH_MESSUNG=1 vor dem Befehl).
- Nach einer Unterbrechung hier weitermachen, nichts doppelt starten. Am Ende die Worktrees entfernen.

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

Prüfen: `node werkzeuge/schnell.mjs LEVEL` (ohne Browser, Sekunden), `node werkzeuge/pruefe.mjs LEVEL` (im Browser),
`node werkzeuge/ganz.mjs solo|duo [--ohne]` (ganzes Spiel am Stück), `node werkzeuge/handy.mjs ORDNER` (zwei Handys, Figurenwahl, geteiltes Bild),
`node werkzeuge/ablauf.mjs` (Speichern, Laden, Pause, Lautstärke), `node werkzeuge/messen.mjs` (Messtabelle).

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
  wartende Figur ist unverwundbar und kann Schalter halten. Zu zweit ist Wechseln ein Ruf.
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

Dreiecke und Draw Calls mit ?tv=1, zu zweit am Start (ein Bild), 22.12.2026: hof 70 / 269.000, w1 74 / 446.000, w2 73 / 368.000,
w3 77 / 636.000. Am Fernseher zeichnet welt.js nur Deko, die im Bild und vor dem Nebel liegt. Geteiltes Bild: noch messen.
Laptop (1280x720, hoch): 95 bis 120 Bilder pro Sekunde in allen Leveln.
