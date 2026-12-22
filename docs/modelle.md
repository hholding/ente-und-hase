# 3D-Modelle (.glb) für Emmi und Hugo: Absprachen

Stand 13.12.2026. Antwort auf die vier Fragen von Michelles Calzifer. Wer davon abweichen will,
ändert diese Datei und sagt der anderen Seite Bescheid.

## Stand 22.12.2026: Figuren im Code

Beide Versionen bauen ihre Figuren selbst im Code (Michelles Entscheidung vom 13.12., docs/auftrag-spiel.md). Es gibt keine
.glb-Modelle und keine Modellpakete, der Schalter `?modelle=1` ist ausgebaut. Vom Rest dieser Datei gilt nur noch das
Budget: höchstens 5.000 Dreiecke pro Figur am Fernseher. Stand der Figuren: 3.848 (Pelikan) bis 4.852 (Hugo), je ein
Draw Call. Am Laptop rundet die Stufe "hoch" feiner und darf darüber liegen. Der Text darunter bleibt als Verlauf stehen.

## Stand 13.12., 17:15 Uhr: vorerst einfache Figuren

Michelles Seite hat 5 CC0-Modelle geprüft, keins passt ins Budget (zu viele Dreiecke oder Knochen,
Textur-Atlas, keine Ente). Wir bleiben bei den einfachen Figuren, bis der Stick 30 Bilder schafft.
Der Schalter `?modelle=1` und die Animationen (Paket A) sind gebaut und bleiben liegen.
Paket B (Anker und Skins für .glb) ist zurückgestellt. Nichts nach assets/ hochladen.
Detaillierte Modelle mit Knochen und Animationen gehören in die Laptop-Version
(docs/prompt-laptop.md), dort gilt dieses Budget nicht.

## Die vier Antworten

1. **Animationen:** Der erste Test läuft ohne. Das Modell bewegt sich wie bisher als Ganzes
   (hüpfen, wippen, neigen). Das Abspielen baut Lucas' Seite danach ein. Die Clip-Namen aus dem
   Modell bitte gleich mit eintragen, dann fehlt später nichts:
   `"animationen": { "stehen": "Idle", "laufen": "Walk", "springen": "Jump" }`
   Was das Modell nicht hat, weglassen.
2. **Ankerpunkte:** Ja, leere Punkte im Modell. Namen klein und ohne Umlaute:
   `anker_kopf`, `anker_hals`, `anker_ruecken`. Bei Modellen mit Knochen hängt der Punkt am
   passenden Knochen, damit der Hut beim Laufen mitwackelt. Hat ein Paket-Modell keine solchen
   Punkte, geht es auch ohne Blender, mit Maßen in figuren.json (Meter ab den Füßen, nach dem
   Skalieren, vorne ist +z): `"anker": { "kopf": [0, 0.95, 0.05], "hals": [0, 0.6, 0.1], "ruecken": [0, 0.5, -0.25] }`
   Punkte im Modell gehen vor, die Maße sind der Ersatz.
3. **Skins:** Ja, über Materialnamen. Skins bleiben dabei für einfache Formen und Modelle gleich
   (`farbe`, `akzentfarbe`). figuren.json sagt nur, welches Material welche Farbe bekommt:
   `"modellFarben": { "farbe": "Main", "akzentfarbe": "Beak" }`
   Bedingung: einfarbige Materialien, höchstens 4 pro Modell. Hat ein Modell nur eine gemeinsame
   Farbtextur für alles (Atlas), lässt es sich so nicht umfärben. Dann lieber ein anderes Modell.
4. **Test:** Erst hinter dem Schalter `?modelle=1`. Ohne den Schalter bleiben die einfachen
   Figuren, auch wenn in figuren.json schon ein Modell steht. Sobald der Stick mit Modellen stabil
   30 Bilder schafft, drehen wir es um (Modelle sind an, `?modelle=0` schaltet sie ab).
   Lucas misst am Fire TV Stick mit `?debug=1&modelle=1&start=2`.

## Budget pro Figuren-Modell

- Datei unter 500 KB, ohne Draco, Texturen höchstens 512 Pixel
- höchstens 5.000 Dreiecke, höchstens 4 Materialien (jedes kostet einen Draw Call), höchstens 30 Knochen
- Das zwischenzeitliche Limit von 1.500 Dreiecken ist zurückgenommen. Der Messlauf am Stick
  (13.12., 17:21 Uhr) zeigt: Dreiecke bremsen dort nicht, es sind Pixel und HTML-Anzeigen
  (Zahlen in AGENTS.md unter "Zielgerät und Budget").

## Teil Michelle

- Modelle nach `assets/` legen, in figuren.json mit `modell`, `modellHoehe`, `modellDrehung`
  eintragen (steht in docs/datenformat.md), dazu `animationen`, `modellFarben` und bei Bedarf `anker`.
- `assets/LIZENZEN.md` anlegen: pro Datei Quelle, Paketname, Lizenz. Das Repo ist gerade
  öffentlich, also nur CC0 oder Eigenes hochladen.
- In docs/hinweise-fuer-lucas.md pro Modell notieren: Dateigröße, Dreiecke, Materialnamen,
  Clip-Namen, ob Knochen drin sind.
- Bitte `src/game/modelle.js` und `src/game/figuren.js` gerade nicht anfassen, dort bauen Lucas'
  Agenten parallel (Schalter, Animationen, Anker, Skins).

## Teil Lucas

**Paket A (sofort, nur src/game/modelle.js plus ein Aufruf):**
- Schalter `?modelle=1`: ohne ihn lädt tauscheModell nichts.
- Animationen: AnimationMixer pro Modell, Clips nach `animationen` aus figuren.json. Zustand aus
  dem Spieler: in der Luft = springen, am Boden mit Tempo = laufen, sonst stehen. Weiche Übergänge
  (0,15 s). Fehlt ein Clip oder der ganze Eintrag, bleibt die Bewegung als Ganzes wie bisher.
- Mit ?debug=1 in der Konsole ausgeben: Clip-Namen, Materialnamen, Dreiecke, Knochen des Modells.

**Paket B (nach der Figurenwahl, gleiche Sitzung wie Skins und Anker):**
- Anker am Modell: erst Knoten `anker_kopf`, `anker_hals`, `anker_ruecken` suchen, sonst `anker`
  aus figuren.json. Accessoires hängen dort genauso wie an den einfachen Figuren.
- Skins am Modell: Materialien nach `modellFarben` einfärben.
- Die Regel "jede Figur ein Draw Call" gilt für einfache Formen. Modell-Figuren dürfen bis zu 4 kosten.
- docs/datenformat.md um die neuen Felder ergänzen.
