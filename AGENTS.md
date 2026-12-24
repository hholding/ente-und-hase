# Regeln für dieses Projekt

Diese Datei gilt für alle, die hier Code oder Inhalte anfassen, auch für Coding-Agenten.

## Was wir bauen

Ein 3D-Jump'n'Run im Browser: eine Ente und ein Hase befreien ihre Freunde und holen in acht Welten 120 goldene Eier
zurück. Der Auftrag dazu steht in docs/auftrag-spiel.md, der Stand in docs/spielplan.md.
Vorbilder: Super Mario 64 (Bewegung, kleine offene Welt), Yoshi's Island (Flattersprung, Sammeln),
Luigi's Mansion (Freunde aus Käfigen befreien). Look: Low-Poly, gemütlich wie Stardew Valley.
Solo oder zu zweit an einem Bildschirm. Details: docs/spielidee.md.

## Zwei Versionen (seit 13.12.2026)

| | TV-Version | Laptop-Version |
|---|---|---|
| Ordner | alles außerhalb von laptop/ | laptop/ |
| Adresse | ente-und-hase.vercel.app | ente-und-hase.vercel.app/laptop/ |
| Zielgerät | Fire TV Stick, Handy als Controller | Laptop im Browser, Tastatur und Gamepad |
| Umfang | Mühlenhof, 8 Welten, 8 Bosse, Finale, Abspann | nur Mühlenhof mit Boss |
| Grafik | sparsam am Fernseher, am Laptop Stufe "hoch", Budget siehe unten | detailliert, Regeln in laptop/AGENTS.md |
| Zuständig | Lucas (Technik), Michelle (Inhalte) | Michelle und ihr Agent |

- Alle Abschnitte ab "Technik" gelten für die TV-Version. Für laptop/ gilt laptop/AGENTS.md,
  nur der Abschnitt "Git" gilt für beide.
- Beide Versionen teilen sich Geschichte, Figuren und Namen (docs/spielidee.md, docs/konzeptmappe/),
  aber keinen Code. laptop/ importiert nichts aus src/ oder content/ und umgekehrt. Übernehmen heißt
  kopieren. Gemeinsam genutzt wird nur vendor/.
- Die Laptop-Version bleibt beim Mühlenhof, dafür vollständig. Der Auftrag steht in docs/prompt-laptop.md.
  Alle 8 Welten entstehen nur in der Hauptversion.
- Michelles Stil-Entscheidungen (laptop/AGENTS.md) gelten für beide Versionen: Figuren selbst im Code gebaut, keine
  fertigen Modellpakete, dunkle Knopfaugen mit Glanzpunkt, keine großen weißen Augen, keine offenen Münder.
  figuren.jpg ist Vorlage für Kleidung, Farben und Proportionen.

## Technik

- Statische Website ohne Build-Schritt. Nur HTML, CSS und JavaScript-Module.
- Three.js r170 liegt lokal in vendor/ und wird per Import-Map eingebunden. Zur Laufzeit kein CDN.
- Keine Physik-Engine. Eigene einfache Kollision (Boden, Boxen, Kreise).
- Hosting: Vercel, jeder Push auf main geht live.

## Zielgerät und Budget

Zielgerät ist unser neuerer Fire TV Stick (Grafikchip Mali-G310, Silk-Browser auf Chromium 156,
Bild 1920x1080). Gemessen am 13.12.2026 mit test.html: 400 Objekte und rund 250 Draw Calls
laufen mit mindestens 30 Bildern pro Sekunde, die Rate springt aber zwischen 30 und 60.
Der ältere Stick (3. Generation, PowerVR GE8300, 1 GB RAM) ist nur noch Kür.

Messlauf am Stick (13.12.2026, 17:21 Uhr, geteiltes Bild, 66 Draw Calls, 79.000 Dreiecke, ?mess=1):
33,4 ms pro Bild, davon nur 8,2 ms Skript. Halbe Auflösung spart 6,9 ms, ohne HTML-Anzeigen über dem
Bild 5,6 ms, ein Bild statt geteilt 2,1 ms. Ohne Bäume, Büsche, Gras, Nebel oder mit Lambert statt
Toon ändert sich nichts. Am Stick bremsen also Pixel und HTML-Anzeigen, nicht Dreiecke. Das Bild
rastet auf 33 oder 50 ms ein, deshalb kippt schon eine kleine Mehrlast von 30 auf 20 Bilder.

Zweiter Messlauf am Stick (13.12.2026, 17:57 Uhr, 70 Draw Calls, 82.000 Dreiecke): 960x540 zusammen mit
sparsamen HTML-Anzeigen schafft 23,5 statt 31,3 ms, und nur 1 statt 47 von rund 160 Bildern braucht länger
als 40 ms. Jedes für sich reicht nicht (960x540: 27,8 ms, sparsam: 28,8 ms). Seitdem ist beides am
Fernseher Standard. Für 30 stabile Bilder zählt die Zahl der Bilder über 40 ms, nicht der Mittelwert.

- Auf dem Fernseher fest 30 Bilder pro Sekunde rendern (jedes zweite requestAnimationFrame),
  damit das Bild gleichmäßig läuft. Die Logik bleibt bei 60 Schritten. ?fps=60 hebt die Grenze auf,
  auf Laptops gilt sie nicht (Erkennung: "Silk" oder "AFT" im User-Agent, oder ?tv=1).
- Interne Renderauflösung am Fernseher 960x540 (wird auf 1920x1080 genau verdoppelt), per CSS auf Vollbild
  skaliert, pixelRatio fest 1. Auf dem Laptop volle Fenstergröße mit Kantenglättung: Fällt es dabei unter
  rund 52 Bilder pro Sekunde, senkt der Renderer die Auflösung von selbst (renderer.js). ?q=720 stellt den
  Laptop auf feste 1280x720.
- Jede Schrift über dem Bild rechnet mit --s (Textgröße Normal, Groß, Sehr groß in der Pause): font-size: calc(var(--u) * var(--s) * Größe).
  Ganze Bildschirme passen sich mit passeEin() ein (anzeige.js). Geprüft mit werkzeuge/schrift.mjs.
- HTML-Anzeigen über dem Bild am Fernseher sparsam (body.sparsam, src/game/anzeige.js und anzeige.css):
  keine box-shadow, text-shadow, filter oder backdrop-filter, keine halbtransparenten Flächen, Bewegung nur
  per transform, ins DOM schreiben nur bei Änderung, nichts pro Bild anfassen, was sich nicht bewegt.
- Am Fernseher keine Echtzeit-Schatten (runder Fake-Schatten unter Figuren) und kein Post-Processing.
- Am Fernseher MeshToonMaterial oder MeshLambertMaterial, flat shading. MeshStandardMaterial nur in src/hoch/.
- Höchstens 150 Draw Calls. Gleiche Objekte als InstancedMesh, statische Welt zusammenfassen.
- Höchstens 5.000 Dreiecke pro Figur am Fernseher (mitFeinheit in src/game/bau.js rundet einzelne Figuren gröber).
- Laptop-Stufe "hoch" (von selbst an, wenn kein Fernseher erkannt wird, ?stufe=tv schaltet sie ab, ?stufe=hoch erzwingt sie):
  Himmelslicht, zwei Schattenkarten, dichtes Gras, Laub, Fell, Wasser, Nachbild. Der ganze Code dazu liegt in src/hoch/ und
  wird nur in dieser Stufe geladen. Sie muss bei 1920x1080 auch geteilt mindestens 60 FPS halten (gemessen auf Intel Arc 140T).
  Alles, was sie zusätzlich zeigt, hängt im Code an HOCH, hoch oder kunst (bau.js). Der TV-Pfad bleibt davon unberührt.
- Stufe "ultra" (?stufe=ultra) für starke Grafikkarten: mehr Gras, Fellschalen, Schattenauflösung und Lichtschritte.
- Licht, Dunst, Gras, Felsen und Pflanzen je Welt stehen in src/hoch/stimmungen.js (alle Felder sind dort oben erklärt). Das Meer von Nordlicht liegt in src/hoch/nordmeer.js. Netze in "hoch" immer mit Index (schweissen.js):
  Ohne Index kosteten die Ecken 12 von 18 ms je Bild. Deko nur dort durchsichtig, wo sie die Sicht stört.
- Texturen höchstens 512 px, lieber Vertex-Farben. Alle Assets zusammen unter 20 MB, Herkunft in assets/LIZENZEN.md.
- URL-Parameter: ?debug=1 zeigt FPS und Draw Calls, ?q=high erzwingt volle Auflösung (ohne das automatische Absenken).
  ?mess=1 startet den Messlauf für das geteilte Bild (src/game/messlauf.js) und zeigt am Ende eine Tabelle,
  zusammen mit ?level=w4 für jede Welt.
  Zum Vergleichen auf jedem Gerät: ?q=720 oder ?q=540, ?anzeigen=voll oder ?anzeigen=sparsam.

## Nichts flackert

- Nichts blitzt, blinkt oder springt öfter als 3 Mal pro Sekunde. In der Familie ist jemand lichtempfindlich. Das gilt für Figuren,
  Bosse, Lichter, Warnungen, Schatten, Anzeigen und das ganze Bild. Statt an/aus: weich mit puls, mische und trefferlicht (src/game/bau.js).
- Zwei Flächen liegen nie in derselben Ebene, sonst streiten sie um jeden Bildpunkt. node werkzeuge/flaechen.mjs muss 0 Stellen melden.
- Kleine schnelle Bewegungen (Flügelschlag, Zittern um ein paar Zentimeter) sind erlaubt, solange nichts dabei hell und dunkel wird.

## Bedienung am Fernseher (gemessen)

- Im Silk-Browser kommen die Tasten der Fernbedienung NICHT bei der Seite an. Das Steuerkreuz
  bewegt nur einen Mauszeiger, die Mitteltaste klickt. Zurück und Home verlassen den Browser.
- Deshalb: Jeder Bildschirm (Start, Spielerwahl, Nochmal spielen) muss per Mausklick auf große
  Knöpfe UND vom Handy-Controller aus bedienbar sein. Nichts darf eine Tastatur voraussetzen.
- Gespielt wird am Fernseher mit dem Handy als Controller. WebRTC-Datenkanal und die
  PeerJS-Vermittlung funktionieren auf dem Stick (getestet).
- Die öffentliche PeerJS-Vermittlung (0.peerjs.com) sperrt ein ganzes Netz für eine Weile aus (Fehler 429),
  wenn von dort zu viele Verbindungen in kurzer Zeit kommen (erlebt am 13.12.2026 beim Testen mit mehreren
  simulierten Handys). Deshalb: Handy-Seite und Spiel bauen keine neue Leitung zur Vermittlung auf, solange
  die alte steht, und warten nach Fehlern jedes Mal doppelt so lange (pad.html, src/engine/net.js).
  Automatische Tests mit Handys nicht in Serie gegen den öffentlichen Dienst laufen lassen.
- Das Fenster ist in Silk nur 1920x980 groß (Adressleiste). Wichtige Anzeigen nicht an den
  äußersten Rand setzen, 5 % Abstand halten.
- Tasten der Fernbedienung gibt es erst in der eigenen TV-App (docs/prompt-tv-app.md).

## Ordner und wer was anfasst

| Ordner | Inhalt | Zuständig |
|---|---|---|
| src/engine/ | Renderer, Spielschleife, Eingabe, Kamera, Kollision, Netz | Lucas |
| src/game/ | Spieler, Freunde, Käfige, Nebenfiguren, Anzeige | Lucas, Michelle nach Absprache |
| content/ | level1.json (Hof), haus.json, welt1 bis welt8, boss1 bis boss8, szenen.json, dialoge.json, abspann.json, figuren.json, aussehen.json, story.md | Michelle |
| werkzeuge/ | Prüfbot, Bilder und Messungen, siehe docs/datenformat.md "Prüfen" | Lucas |
| assets/ | Modelle (.glb), Sounds, Musik | Michelle |
| vendor/ | Fremdbibliotheken | Lucas |
| docs/ | Spielidee, Prompts, Notizen | beide |
| laptop/ | Laptop-Version, eigene Regeln in laptop/AGENTS.md | Michelle |

Level, Dialoge und Figurenwerte stehen als Daten in content/, nie fest im Code.
Wer ein neues Feld in einer content-Datei braucht, schreibt es in docs/datenformat.md.

## Eingabe

Das Spiel liest pro Spieler nur einen Eingabezustand: { moveX, moveY, jump, action, duck, wechsel, pause, camX }.
Quellen dafür, alle gleichzeitig möglich:

1. Handy als Controller (pad.html, Verbindung über PeerJS/WebRTC, Raumcode und QR-Code auf dem TV)
2. Tastatur (Belegung in src/engine/input.js und in der Hilfe im Spiel)
3. Gamepad API, bis zu zwei Controller. Jeder behält seinen Platz, auch wenn der andere abgesteckt wird (src/engine/input.js, plaetze).
   Auf Xbox und Switch gilt der Buchstabe: A springt und heißt ja, B ist Aktion und zurück, obwohl A und B dort vertauscht liegen.
   Texte mit Sprungtaste, Aktionstaste oder Wechseltaste zeigen den Namen der Taste dazu (mitTasten in main.js).

Dazu merkt sich die Eingabe jeden neuen Druck auf Springen und Aktion schon beim Ereignis (jumpDruck,
actionDruck) und gibt ihn an genau einen Logikschritt weiter. So geht kein kurzer Druck zwischen zwei
Bildern verloren. Das Handy zählt seine Drücke in jedem Paket mit, weil der Datenkanal Pakete verlieren darf.

## Kamera

Der Code dazu steht in src/engine/camera.js.

- Standard ist die ruhige Kamera (Pausenmenü, Einstellung "kamera"): Sie schaut nach Norden und dreht sich nicht von selbst hinter
  die Figur, das Bild teilt sich erst ab 20 m und wächst unter 13 m zusammen, im Bosskampf teilt es sich nie. b4 und b5 haben eine
  feste Blickrichtung ("zonen" in der Level-Datei). Die Werte unten gelten für "dreht mit" und für ?mess=1.

- In der Luft dreht sich die Kamera nie von selbst, auch nicht zwischen zwei Sprüngen und nicht auf kleinen oder bewegten Trittflächen (punkt.steht
  und punkt.frei in spieler.js). In schweren Sprungpassagen schaut sie steiler von oben (zonen mit neigung und abstand). Welche das sind, misst
  werkzeuge/spruenge.mjs. Ein Fleck mit hellem Rand zeigt die Landestelle, über einem Abgrund ein gestrichelter Ring.

- Solo: eine Kamera von schräg hinten, mit camX drehbar. Das Bild teilt sich nie.
- Folgt die Kamera einer einzelnen Figur (solo und in jeder Hälfte des geteilten Bildes), dreht sie sich
  nach 1 s ohne Kameraeingabe langsam hinter die Figur (nicht, wenn die Figur auf sie zuläuft).
- Der Blickpunkt liegt 0,8 m in Laufrichtung vor der Figur und bleibt bei Sprüngen auf der Höhe,
  auf der sie zuletzt stand (erst ab 2 m Unterschied geht er mit).
- Verdeckt ein Gebäude die Sicht, rückt die Kamera davor (schnell heran, langsam zurück). Bäume, Käfige
  und Zäune zählen nicht ("luftig" in collision.js).
- Zu zweit, Figuren näher als 12 m: eine gemeinsame Kamera auf die Mitte der beiden. Der Zoom ist
  gedeckelt, weiter raus als bei 12 m Abstand geht sie nicht. camX von beiden dreht dieselbe Kamera.
- Zu zweit, Figuren weiter als 14 m auseinander: Das Bild teilt sich senkrecht in zwei Hälften
  (wie in den LEGO-Spielen). Jede Figur hat ihre eigene Kamera von schräg hinten, camX dreht nur
  die eigene. Unter 12 m wächst das Bild wieder zusammen. Die Lücke zwischen 12 und 14 m
  verhindert Flackern.
- Links ist die Figur, die im Moment der Teilung im gemeinsamen Bild links steht. Das bleibt so,
  bis das Bild wieder zusammengewachsen ist.
- Der Übergang dauert 0,4 s und hat keinen harten Schnitt: Die Kameras gleiten von der gemeinsamen
  Position zu ihren eigenen, die Trennlinie (4 px, hell) blendet ein.
- Technik: ein Renderer, ein Canvas, zwei Durchläufe mit setViewport und setScissor, jede Hälfte
  halb so breit (am Fernseher 480x540, auf dem Laptop 640x720) mit passendem Seitenverhältnis.
  Kein zweites Canvas, keine Render-Targets.
- Anzeige: Der Zähler der befreiten Freunde bleibt oben in der Mitte über beiden Hälften.
  In jeder Hälfte steht oben klein der Name der Figur.
- Sprechblasen und der Hinweis "Aktion drücken!" erscheinen in der Hälfte der Figur, zu der sie
  gehören. Jede Figur hat ihren eigenen Hinweis. Stehen beide am selben Käfig, reicht einer.
- Budget: Die 150 Draw Calls gelten für beide Durchläufe zusammen. ?debug=1 zählt sie zusammen
  und färbt die Anzeige rot, wenn es mehr sind.
- ?split=0 schaltet die Teilung zum Vergleichen ab.

## Git

- Das komplette Spiel entsteht auf dem Branch "spiel" (docs/auftrag-spiel.md). Gepusht oder nach main gebracht wird er erst,
  wenn Lucas es freigibt: main geht sofort live. Neues von main per git merge holen, nicht per rebase.
- Kleine Änderungen am Live-Stand gehen weiter direkt auf main. Kleine Commits, vor jedem Push git pull --rebase.
- Nie force-pushen.
- Nicht in den Ordnern der anderen Person aufräumen oder umformatieren.
- Commit-Nachrichten auf Deutsch, ein Satz, was sich für Spieler ändert.

## Fertig heißt

Die Änderung läuft lokal im Browser ohne Fehler in der Konsole, und die FPS-Anzeige (?debug=1)
bleibt auf dem Laptop über 55. Für Level heißt es außerdem: node werkzeuge/pruefe.mjs LEVEL holt jedes Ei solo und zu zweit.
