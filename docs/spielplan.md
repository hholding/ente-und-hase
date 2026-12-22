# Spielplan: das Gedächtnis des Projekts

Auftrag: docs/auftrag-spiel.md. Diese Datei sagt, was gebaut wird, was fertig ist und was als Nächstes kommt.
Neue Sitzung: erst diese Datei, dann `git log`, dann beim ersten offenen Meilenstein weitermachen.

## Stand

| Meilenstein | Stand |
|---|---|
| Phase 0: Bestandsaufnahme, Branch, beide Versionen gestartet (0 Konsolenfehler) | fertig |
| Phase A: Fundament (Bewegung, Kamera, Wechsel, Werkzeugkasten, Hub, Welt 1, Kikeriki-Kaiser) | fertig |
| Phase B: Welten 2 bis 8, Finale, Abspann | in Arbeit: Welt 2 und 3 fertig (je 12 Eier, Boss, Szenen), Welt 4 fertig bis auf Boss 4 (11 Eier) |
| Phase C: 12 Eier je Welt, 24 Hof-Eier, Hund und Katze | offen |
| Phase D: Laptop-Glow-up, Feinschliff, Messungen | offen |

Nächster Schritt: Welt 5 (Piratenbucht). Die Bosse 4 bis 7 baut Helfer 2, seine Vorlagen für gemeinsame Dateien liegen im Scratchpad unter bosse/.
Der erste Testbericht (Hof, Haus, Welt 1, Welt 2: 8 Befunde) ist abgearbeitet: Kamera hält den Boss im Bild, sechs Abkürzungen am Zusammenspiel
vorbei sind zu, Türen nehmen zu zweit nur beide mit, Dachkammer, Maulwurfsgang, Eier-Übersicht und Welt-2-Start sind überarbeitet.

## Leitung und Helfer (Ansage von Lucas, 22.12.2026)

Die Leitung baut die Welten nacheinander, bis zu 3 Subagenten arbeiten im Hintergrund. Auftrag und Ziel gelten unverändert.
Nur die Leitung ändert gemeinsame Dateien (src/main.js, src/engine/, dinge.js, gegner.js, level.js, szenen.js, deko.js, themen.js,
alle index.js, dialoge.json, szenen.json, docs/spielplan.md) und nur sie mergt in "spiel".

| Helfer | Aufgabe | Darf ändern | Branch / Worktree | Stand |
|---|---|---|---|---|
| 1 Laptop | Phase D, Punkt 10 des Auftrags | laptop/, nötige Ergänzungen in vendor/ | spiel-laptop, .claude/worktrees/laptop | läuft seit 22.12. |
| 2 Bosse | Bosse 4 bis 7 nacheinander nach bosse.md, Vorbild kikeriki.js und kaefer.js | neue Dateien in src/game/boss/, content/boss4.json bis boss7.json | spiel-bosse, .claude/worktrees/bosse | läuft seit 22.12. |
| 3 Tester | nach jeder fertigen Welt neu, zuerst Hof, Welt 1, Welt 2: solo und zu zweit spielen, Bilder mit den Konzeptbildern vergleichen, höchstens 10 Befunde nach Wichtigkeit mit Ort und Beleg | nichts am Spielcode | .claude/worktrees/test (losgelöster Schnappschuss, nur zum Lesen) | Runde 1 (Hof, Haus, W1, W2) fertig, Runde 2 (W3, W4) seit 22.12. |

- Worktrees von Hand vom lokalen "spiel" anlegen (git worktree add .claude/worktrees/NAME -b spiel-NAME spiel), nicht die automatische Isolation.
- Helfer lesen zuerst docs/auftrag-spiel.md und diese Datei, committen klein auf ihrem Branch, pushen nie.
- Jedes Ergebnis prüft die Leitung selbst im Browser, bevor sie es mergt. Schwere Befunde des Testers behebt sie vor der nächsten Welt.
- Immer nur ein schwerer Lauf gleichzeitig (Ansage von Lucas): jeder Browser-, Test- oder Renderlauf geht über die gemeinsame Warteschlange
  `node ~/.ehtools/schwer.mjs <befehl>` (Zeitlimits dahinter). Ein Zeitlimit ist kein Codefehler, erst einzeln wiederholen. Nur eigene Läufe beenden.
  Leistungswerte sind vorläufig, bis sie auf ruhigem Rechner nachgemessen sind.
- FPS nur messen, wenn kein anderer Agent Browser-Tests laufen lässt: EH_MESSUNG=1 vor den Befehl setzen (oder starte({ messung: true })), werkzeuge/browser.mjs regelt das Warten.
- Nach einer Unterbrechung hier weitermachen, nichts doppelt starten. Am Ende alles in "spiel" mergen, Worktrees entfernen.

## Welten

Zusammenspiel-Stellen brauchen zwei Figuren, allein gehen sie mit Wechseln. Alle Wege prüft werkzeuge/pruefe.mjs (solo und zu zweit).

| Level | Eier | Zusammenspiel | Gegner | Boss | Geprüft |
|---|---|---|---|---|---|
| hof, haus | 22 + 2 | Huckepack, Platten, Floß | wenige | | solo und zu zweit |
| w1 Sonnenblumenfeld | 11 + 1 | Huckepack, zwei Platten | Blechhühner, Knallerbsen | Kikeriki-Kaiser | solo und zu zweit |
| w2 Riesen-Gemüsegarten | 11 + 1 | 5 Zwei Platten, 6 Rekordkürbis | Panzerschnecken, Schnapptulpen | Kartoffelkäfer-Panzer | solo und zu zweit |
| w3 Korallenriff | 11 + 1 | 5 Tempel, 6 Riesenmuschel | Kugelfische, Krabben | Mecha-Krake | solo und zu zweit |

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
