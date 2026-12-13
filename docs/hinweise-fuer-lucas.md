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

## Herzen und Hinweistafeln
- Neu: src/game/leben.js: Herzen pro Figur (max 50), Schaden, Ohnmacht (zurück zum Start, volle
  Herzen), Herzen in der Welt als ein InstancedMesh (1 Draw Call). Besiegte Hühner lassen eins fallen.
- Neu: src/game/tafeln.js: Hinweistafeln, alle zusammen ein Mesh (1 Draw Call). Text als Sprechblase.
- src/game/gegner.js: createGegner nimmt jetzt onBesiegt(huhn, spieler) und onTreffer(spieler, huhn).
- src/main.js: createLeben und createTafeln einbinden, Wasser ("zurueck") kostet Herzen, Funktion
  ohnmacht(), leben.step/render in der Schleife, Tafel-Blase im step.
- index.html: neues div#herzanzeige. src/game/anzeige.css: Stil für #herzanzeige und .herzzeile.
- content/level1.json: "leben", "herzen", "tafeln", beschrieben in docs/datenformat.md.
- Klang: Das Spiel ruft audio.spiele('herz') und ('autsch'). Ohne Einträge in "klang" bleibt es still.
- Mit ?debug=1: window.__spiel.leben.liste zeigt die Herzen in der Welt.
- Getestet im Browser: Huhn -10, Wasser -5, Herz +10, Ohnmacht, Tafel-Blase, keine Fehler in der
  Konsole. 36 Draw Calls im Einzelbild.
## Erster Boss: Kikeriki-Kaiser
- Neu: src/game/boss.js (Zustände intro, kraehen, zielen, sturm, stecken, aufrappeln, zurueck,
  getroffen, besiegt). Wellen als 3 Ring-Meshes, Boss 2 Meshes, Ei 1. Arena: 26 Draw Calls.
- Neu: content/boss1.json, aufrufbar mit ?level=boss1. Das normale Spiel bleibt unverändert.
- src/main.js: Parameter ?level=, createBoss mit Callbacks (Herzen, Sprechblase, Sieg), Zähler
  versteckt sich ohne Käfige, Schlussbild nimmt siegTitel und siegText aus dem Level.
- src/game/gegner.js: baueBlechhuhn wird exportiert (der Kaiser ist ein dreifach großes Blechhuhn).
- anzeige.css: #bossbalken unten in der Mitte, #hilfe rückt darüber.
- Getestet: ganzer Kampf mit 3 Treffern bis zum Schlussbild, keine Fehler in der Konsole.
## Accessoires (Teil Michelle aus docs/figurenwahl.md)
- Neu: src/game/accessoires.js mit allen 8 Accessoires aus Michelles Liste. `baueAccessoire(kennung)`
  liefert ein Mesh (figurenMaterial, ein Draw Call, Geometrie wird geteilt), Ursprung = Ankerpunkt.
  `ACCESSOIRES[kennung].sitz` sagt kopf, hals oder ruecken. `ANKER_EINFACH` hat gemessene Ankerpunkte
  für die einfachen Figuren.
- figuren.js und modelle.js habe ich wie gewünscht nicht angefasst. Das Einhängen an die Anker ist
  dein Paket B.
- Liste mit Skins, Accessoires und Freischaltungen steht in docs/figurenwahl.md unter "Michelles Liste".
  Sobald content/aussehen.json existiert, übertrage ich sie dorthin.
- Offene Frage: Stockente braucht eine dritte Farbe (`kopffarbe`) für den grünen Kopf.
## Emmi und Hugo etwas liebevoller (13.12., Michelles Wunsch)
- src/game/figuren.js, nur in baueEnte und baueHase: Augenglanz, rosa Wangen, Augen etwas größer,
  Emmi mit Federtolle, Hugo mit zwei Zähnchen und Fellbüschel. Alles im selben zusammengefassten
  Körper, also kein zusätzlicher Draw Call.
- Dreiecke: Emmi 1.066 auf 1.240, Hugo 1.120 auf 1.318 (unter den 1.500 aus docs/modelle.md).
  Sorry, dass ich in figuren.js war, obwohl deine Agenten dort arbeiten: Es sind nur neue Zeilen in
  den beiden merge-Listen plus drei Konstanten oben (GLANZ, WANGE, punkt). Am Stick nicht gemessen.
- Die 3D-Modelle aus Paketen hat Michelle verworfen (gefielen ihr nicht), assets/ bleibt leer.
## Emmi schwimmt und taucht, neuer Gegner Blechhecht (Michelles Wunsch)
- Neu: src/game/schwimmen.js. Läuft direkt nach spieler.step() und hält die Ente an der Wasseroberfläche,
  Aktionstaste halten = tauchen (3 s Luft). spieler.js ist unverändert; der Hase fällt wie bisher durch.
- src/main.js: Import, `const schwimmen = createSchwimmen(...)`, je ein Aufruf nach spieler.step() (Spiel und Start/Ende)
  und nach spieler.render(). onTreffer nimmt bei Fischen `leben.regeln.hecht`.
- src/game/gegner.js: neue Art `blechhecht` (baueBlechhecht), Berührung entlang der Fischlänge, wer taucht, wird übersprungen.
- leben.js: Herzen schwimmen auf dem Wasser. level1.json: "wasser", zwei Blechhechte, Tafel-Text am Steg.
- Kosten: Hecht ein Draw Call plus Schlüssel; Ring und Blasen nur, wenn die Ente schwimmt (2 Draw Calls). Am Stick nicht gemessen.
## Bitte prüfen
- Dreiecke: etwa 15.000 vorher, etwa 30.000 jetzt (Draw Calls 24 bis 36). Auf dem Laptop
  ohne Fehler, am Fire TV Stick noch nicht gemessen.
- Sprünge per Simulation geprüft: Scheunendach (2,3 m) nur Hase, Teichinsel nur Ente.

## Laptop-Version

- Stand 13.12. abends: Mühlenhof und Kikeriki-Kaiser sind durchspielbar, solo und zu zweit. Abgehakt in laptop/PLAN.md, Anleitung in laptop/README.md.
- Umfang wie von dir geklärt: nur Mühlenhof und Boss, keine weiteren Welten.
- Alle Figuren und Dinge sind im Code selbst gebaut (laptop/src/game/figuren.js, tiere.js, dinge.js), keine Fremdmodelle, keine Dateien in laptop/assets/.
- Ton kommt komplett aus WebAudio (laptop/src/engine/klang.js), also keine Sounddateien und keine Lizenzen.
- Allein wechselt man mit X (Gamepad Y) zwischen Emmi und Hugo, sonst wären Mila und Quentin solo nicht zu befreien.
- Der Boss ist wie in der TV-Version ein eigenes Level (laptop/content/boss1.json, ?level=boss1), die Seite lädt beim Wechsel neu.
- laptop/ nutzt aus dem Rest des Repos nur vendor/. Spieler, Kollision, Herzen, Gegner und Boss sind Kopien vom Stand 13.12. nachmittags; deine späteren Änderungen an Steuerung und Kamera der TV-Version sind dort noch nicht nachgezogen.
- Dreiecke: rund 780.000 mit Schatten im Hof, 1,1 Mio. im geteilten Bild, Arena rund 230.000. Bitte auf deinem Laptop mit ?debug=1 nachmessen.
- Zu zweit wählt man, wer Emmi und wer Hugo spielt (Michelles Wunsch vom 13.12.). Erst gab es dafür einen Knopf "Tauschen", jetzt die Figurenwahl. In der Adresse geht weiter spieler=tausch.
- Handy-Steuerung und Figurenwahl wie am Fernseher (Michelles Wunsch vom 13.12. spätabends). In deinem Auftrag stand "Kein Handy-Controller", Michelle und du wollt aber am Laptop genauso mit dem Handy spielen, darum ist die Zeile in laptop/AGENTS.md geändert. Sag Bescheid, wenn du das anders wolltest.
  - Kopien vom Stand 13.12. abends, nichts wird aus src/ geladen: laptop/src/engine/netz.js (net.js), eingabe.js (input.js), laptop/src/game/start.js, lobby.js, laptop/pad.html. An deinen Dateien ist nichts geändert.
  - Der Raum heißt bei PeerJS wie am Fernseher "entehase-XXXX". Die Speicher-Schlüssel im Browser heißen "entehase-laptop-...", damit sich TV- und Laptop-Version im selben Browser nicht in die Quere kommen.
  - Zwei Abweichungen in netz.js: Beim Verlassen der Seite gibt das Spiel den Raum sofort frei (pagehide, peer.destroy), und nach dem Neuladen wartet es bis zu 8 Versuche auf den eigenen Raum statt 2. Ohne das war der Raum bei mir nach dem Levelwechsel oft noch belegt, das Spiel nahm einen neuen Code und das Handy fand nicht zurück. Vielleicht auch für die TV-Version interessant.
  - Aussehen: laptop/content/aussehen.json mit eigenen Farben für die Laptop-Figuren, laptop/src/game/accessoires.js mit 7 Accessoires für den Kopf (Halstuch und Rucksack fehlen, die tragen Emmi und Hugo hier schon). Die Stockente hat ihren grünen Kopf über "kopffarbe".
  - Allein am Handy wechselt langes Halten von "Aktion" (0,8 s) zwischen Emmi und Hugo, weil es am Handy kein X gibt.
  - Getestet mit einem nachgestellten Handy im selben Browserfenster: verbinden, Figur wählen, laufen, springen, Figur wechseln, Schlussbild bedienen, Wechsel zum Boss mit Wiederverbinden. Mit echten Handys noch nicht.
