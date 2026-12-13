# Hinweise für Lucas (von Michelle und Calzifer, 13.12.2026)

Michelle hat gesagt, du hast uns vollen Zugriff gegeben. Trotzdem kurz, was wir in deinem Bereich
angefasst haben, damit dich nichts überrascht:

## Blechhühner (Commit aea315e)
- Neu: src/game/gegner.js (laufen hin und her, von oben besiegt, von der Seite schubsen).
- src/main.js: createGegner einbinden, zuruecksetzen beim Start, step und render in der Schleife.
- Ohne Programmieren ändern: Laufwege der Hühner in content/level1.json unter "gegner",
  beschrieben in docs/datenformat.md.

## Weicherer Look
- Neu: src/game/bauten.js: Scheune, Mühle (Flügel als eigenes Mesh, 1 Draw Call), Brücke, Steg,
  Insel, Zäune, dazu Heu- und Holz-Plattformen. Alles Statische geht in die eine Welt-Geometrie.
- src/game/welt.js: Plattformen können "stil" und "versteckt" haben, baueBauten() vor dem merge,
  bautenBild(zeit) in bild(). Bäume und Büsche haben runde Kronen.
- src/game/figuren.js und gegner.js: ico() baut jetzt Kugeln, runde Formen bekommen weiche
  Normalen (teil() aus bauten.js). Kästen bleiben kantig.
- Neue Felder stehen in docs/datenformat.md (bauten, stil, versteckt).

## Bitte prüfen
- Dreiecke: etwa 15.000 vorher, etwa 30.000 jetzt (Draw Calls 24 bis 36). Auf dem Laptop
  ohne Fehler, am Fire TV Stick noch nicht gemessen.
- Sprünge per Simulation geprüft: Scheunendach (2,3 m) nur Hase, Teichinsel nur Ente.
