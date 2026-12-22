# Regeln für die Laptop-Version (laptop/)

Gilt für alles in laptop/. Für den Rest des Repos gilt ../AGENTS.md, von dort gilt hier nur "Git".
Auftrag: ../docs/prompt-laptop.md. Stand: 13.12.2026, Startwerte aus dem Auftrag.
Michelles Antworten vom 13.12. sind eingetragen (Abschnitt "Michelles Entscheidungen").

## Zielgerät

- Laptop im Browser (Chrome, Edge oder Firefox, aktuell), Bild 1920x1080, auch am Fernseher per HDMI.
- Michelles und Lucas' Laptop sind die Messgeräte. Der Fire TV Stick spielt hier keine Rolle.
- Eingabe: Tastatur (Spieler 1 WASD, Leertaste, E, Kamera Q und R; Spieler 2 Pfeile, Enter,
  Umschalt, Kamera Komma und Punkt), Gamepads über die Gamepad API (1. Controller Spieler 1,
  2. Controller Spieler 2) und Handys als Controller wie in der TV-Version (Michelles Wunsch vom
  13.12. abends, vorher stand hier "Kein Handy-Controller"): QR-Code auf dem Startbild, das Handy
  öffnet laptop/pad.html.
- Solo und zu zweit an einem Laptop.

## Michelles Entscheidungen (13.12.2026)

- Licht: sonniger Spätsommer-Nachmittag wie im Konzeptbild, warmes Licht, weiche Schatten,
  Schäfchenwolken, am Wiesenrand Rotpelz' Schnee.
- Figuren: selbst im Code gebaut nach figuren.jpg. Erst ein Probebild für Michelle, dann weiter.
- Dazu gegenüber der TV-Version: lebendiges Wasser (Wellen, Glitzern, Spritzer, Seerosen, Wasserfall),
  Wind und Natur (Gras, Blumen, Bäume, Schmetterlinge, Blätter), Gemüsegarten (Kürbisse, Möhren,
  Sonnenblumen, Heuwagen), Schnee am Rand, Schwimmen und Tauchen mit Blechhecht.
- Wichtigste Stelle: Blick vom Start über den Teich mit Holzbrücke und Steg, dahinter Windmühle und
  rote Scheune. Daran wird zuerst und am liebevollsten gearbeitet.
- Umfang (von Lucas am 13.12. um 18:36 geklärt): erst der Mühlenhof, danach der Boss Kikeriki-Kaiser.
  Weitere Welten werden hier nicht angefangen. Die 8 Welten entstehen in der Hauptversion (../docs/auftrag-spiel.md).

## Stil

- Gemütlich, rund und freundlich wie die Konzeptbilder (../docs/konzeptmappe/bilder/hub-muehlenhof.jpg,
  figuren.jpg). Kein Realismus, nichts Gruseliges.
- Emmi bleibt eine gelbe Ente (blaues Halstuch mit Kompass, Rucksack), Hugo ein cremefarbener Hase
  (orange Weste, orange Turnschuhe). Dunkle Knopfaugen mit Glanzpunkten, rosa Wangen, knuffige Proportionen
  (großer Kopf, kurzer Körper). Große Augen mit viel Weiß und offene Münder fand Michelle am 13.12. "creepy".
- Geschichte, Namen und Sätze kommen aus ../docs/konzeptmappe/ und ../content/story.md und bleiben gleich.
- Figuren und Bauten werden selbst gebaut (Michelle, 13.12.): im Code aus runden, weichen Formen mit Knochen
  und Animationen, nach den Konzeptbildern. Fertige Modellpakete (Quaternius, Kenney) hat Michelle am
  13.12. als unpassend verworfen; neue Fremdmodelle nur nach ihrem OK.

## Grafik: erlaubt und erwünscht

- Volle Auflösung (devicePixelRatio bis 2), Kantenglättung.
- Echtzeit-Schatten (weich), MeshStandardMaterial / MeshPhysicalMaterial, Texturen bis 2048 px.
- .glb-Modelle oder Code-Modelle mit Knochen und Animationen (Stehen, Laufen, Springen, Flattern, Schwimmen).
- Wasser mit Shader, Partikel (Staub, Blätter, Schnee am Wiesenrand), Wind in Gras und Bäumen.
- Post-Processing in Maßen: Bloom für leuchtende Dinge (goldene Eier, Sonnenblume), leichte Tiefenunschärfe.

## Budget

- 60 Bilder pro Sekunde bei 1920x1080 auf beiden Laptops. Unter 50 wird abgespeckt.
- `?debug=1` zeigt FPS, Draw Calls und Dreiecke. `?q=low` schaltet Schatten und Post-Processing ab.
- Laden: Der Mühlenhof steht im WLAN nach höchstens 10 Sekunden, mit Ladebalken.
- laptop/assets/ zusammen unter 60 MB, einzelne Datei unter 8 MB.
- Nur CC0 oder selbst gemacht. Jede fremde Datei mit Quelle, Paketname und Lizenz in ../assets/LIZENZEN.md.

## Ordner

| Ordner | Inhalt |
|---|---|
| laptop/index.html | Einstieg, Import-Map auf ../vendor/, `<meta name="robots" content="noindex">` |
| laptop/pad.html | Controller-Seite für das Handy (Kopie aus der TV-Version) |
| laptop/src/ | Code (Spielschleife, Kollision, Eingabe, Kamera, Figuren, Welt, Gegner ...) |
| laptop/content/ | Level, Dialoge, Figurenwerte als JSON |
| laptop/assets/ | Modelle, Texturen, Sounds, Musik, LIZENZEN.md |
| laptop/PLAN.md | Schritte bis "Mühlenhof fertig" zum Abhaken |
| laptop/SPAETER.md | Ideen für spätere Welten (nicht anfangen) |

- Außerhalb von laptop/ wird nichts geändert. Ausnahmen: fehlende Three.js-Zusätze (r170) in
  ../vendor/three-addons/ ergänzen (nichts ersetzen), Notizen in ../docs/.
- Kein Import aus ../src/ oder ../content/. Was gebraucht wird, wird kopiert und hier weiterentwickelt.
- Three.js r170 per Import-Map aus ../vendor/. Kein CDN zur Laufzeit, kein Build-Schritt.

## Umfang

Nur der Mühlenhof, dafür vollständig. Sonnenblumenfeld, Kikeriki-Kaiser und alle weiteren Welten
kommen später. Ideen dafür nur in laptop/SPAETER.md.

## Fertig heißt (Mühlenhof)

1. Startbildschirm: 1 oder 2 Spieler, QR-Code für die Handys. Danach die Figurenwahl wie in der
   TV-Version: wer spielt Emmi und wer Hugo, Farbe und Accessoire.
2. Anfangsszene in 3 Bildern (../docs/konzeptmappe/welten/00-prolog-muehlenhof.md).
3. Der Hof komplett: Scheune, Windmühle, Teich mit Insel, Bach mit Holzbrücke, Wege, Felder, Zäune.
4. Alle 5 Käfige (Bruno, Mila, Quentin, Tilda, Flitz) an den Orten aus der Konzeptmappe.
   Milas Käfig erreicht nur Hugo, Quentins nur Emmi.
5. Drei Blechhühner, Herzen, die 5 Hinweistafeln und Opa Buddel mit seinen Sätzen.
6. Schluss-Szene mit Rotpelz, die Sonnenblume leuchtet, dann "Nochmal spielen".
7. Musik und Sounds: Sprung, Landen, Flattern, Käfig auf, Jubel, Herz, Treffer.
8. Von Anfang bis Ende durchspielbar, solo und zu zweit, ohne Fehler in der Konsole, mit 60 FPS.
9. laptop/README.md: Start, Steuerung, was noch fehlt.

## Arbeitsweise

- Kleine Commits direkt auf main, vorher `git pull --rebase`, nie force-pushen.
  Commit-Nachricht: ein deutscher Satz, beginnt mit "Laptop: ".
- Vor jedem Push im Browser testen (Repo-Ordner als Webserver starten, /laptop/ öffnen).
- Nach jedem Schritt Michelle in zwei Sätzen sagen, was sie sich ansehen kann.
- Fragen an Lucas in ../docs/hinweise-fuer-lucas.md unter "Laptop-Version".
- Lieber den Mühlenhof kleiner und fertig als groß und halb.
