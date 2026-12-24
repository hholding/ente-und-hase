# Eigene Musikstücke

Hier liegen fertige Musikdateien. Fehlt eine, spielt das Spiel an dieser Stelle weiter seine eingebaute Musik.

1. Datei hier ablegen, als `.ogg` (klein, bevorzugt) oder `.wav`. Der Name sagt, wo sie spielt:
   `hof`, `w1` bis `w8`, `boss`, `finale`, `abspann`, zum Beispiel `hof.ogg`.
2. `node werkzeuge/musik.mjs` ausführen. Das trägt die Dateien in `liste.json` ein und prüft Namen und Größe.
3. Herkunft in `assets/LIZENZEN.md` eintragen.

Das Stück läuft als Schleife, das Ende sollte also direkt in den Anfang übergehen (ohne Ausblenden, ohne Stille).
Gibt es ein Vorspiel oder einen Schluss, stehen die Schleifenpunkte in `liste.json`, in Sekunden:
`{ "datei": "w5.ogg", "von": 4.2, "bis": 98.6, "laut": 0.8 }`. Es beginnt vorn und springt dann immer von `bis` nach `von`.
`laut` ist freiwillig (1 = unverändert). Safari kennt kein `.ogg`. Liegt daneben eine `.wav`, nimmt das Spiel dort diese.
