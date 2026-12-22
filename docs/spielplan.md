# Spielplan: das Gedächtnis des Projekts

Auftrag: docs/auftrag-spiel.md. Diese Datei sagt, was gebaut wird, was fertig ist und was als Nächstes kommt.
Neue Sitzung: erst diese Datei, dann `git log`, dann beim ersten offenen Meilenstein weitermachen.

## Stand

| Meilenstein | Stand |
|---|---|
| Phase 0: Bestandsaufnahme, Branch, beide Versionen gestartet (0 Konsolenfehler) | fertig |
| Phase A: Fundament (Bewegung, Kamera, Wechsel, Werkzeugkasten, Hub, Welt 1, Kikeriki-Kaiser) | fertig |
| Phase B: Welten 2 bis 8, Finale, Abspann | in Arbeit: Welt 2 fertig (12 Eier, Boss, Szenen) |
| Phase C: 12 Eier je Welt, 24 Hof-Eier, Hund und Katze | offen |
| Phase D: Laptop-Glow-up, Feinschliff, Messungen | offen |

Nächster Schritt: Welt 3 (Korallenriff) mit Mecha-Krake.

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

Noch keine aus der neuen Fassung.
