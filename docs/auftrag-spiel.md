Du arbeitest möglichst autonom über viele Sitzungen an diesem Ziel. Frag mich nur bei Schritten, die sich nicht rückgängig machen lassen (z. B. jeder Push, Löschen fremder Dateien). Sonst selbst entscheiden und in docs/spielplan.md festhalten.

ZIEL
"Ente und Hase" ist ein komplettes 3D-Jump'n'Run nach Michelles Konzeptmappe: Mühlenhof als Hub, 8 Welten mit 8 Bossen, Finale gegen Professor Rotpelz im Frostomat 3000, Abspann. 120 goldene Eier (8 x 12 in den Welten + 24 versteckt auf dem Hof). Solo oder zu zweit, am Fire TV Stick (Handy als Controller) und am Laptop. Dazu ein grafischer Glow-up der Laptop-Version (laptop/).

ZUERST LESEN
AGENTS.md, laptop/AGENTS.md, docs/spielidee.md, docs/datenformat.md, docs/prompt-laptop.md, docs/konzeptmappe/ komplett (00-roter-faden.md, figuren.md, bosse.md, konzept-uebersicht.md, alle welten/). Die Konzeptmappe ist die Grundlage für Story, Namen, Welten, Eingänge, Gegner und Bosse. Du darfst alle Ordner bearbeiten (auch content/, assets/, laptop/) und Lücken selbst füllen. Entscheidungen kurz in docs/spielplan.md festhalten.

BESTANDSAUFNAHME (geprüft am 22.12.2026, Commit 6a81199, vor dem Start selbst gegenprüfen)
Vorhanden:
- Story, Dialogideen, Welten, Gegner und alle 8 Bosse als Text, dazu 16 Konzeptbilder (docs/konzeptmappe/bilder/). Bilder wirklich ansehen, nicht nur die Texte lesen.
- Hauptversion: Mühlenhof mit 5 Freunden, Blechhühner, Blechhecht, Kikeriki-Kaiser (?level=boss1), Flattern, Hochsprung, Schwimmen und Tauchen, Herzen, Hinweistafeln, Figurenwahl, Handy-Controller, geteiltes Bild.
- laptop/: Mühlenhof und Boss, dazu Opa Buddel, Rotpelz mit Flugmaschine, Anfangs- und Schluss-Szene, die 5 Freunde als Figuren, Figurenwechsel solo und ein WebAudio-Klangsystem (laptop/src/engine/klang.js). Das darf in die Hauptversion kopiert und angepasst werden.
Fehlt und wird von dir gebaut:
- Es gibt weder assets/ noch laptop/assets/: keine Modelle, keine Texturen, keine Musik, keine Sounds. Die Hauptversion ist stumm (kein "klang" in content/level1.json). Das ist kein Blocker: Figuren und Welten im Code bauen, Klang per WebAudio erzeugen.
- Doppelsprung, Ducken, Stampfattacke, Weitsprung, Wandsprung, Sprint, Eier werfen, Figurenwechsel in der Hauptversion, Spielstand, Pause-Menü.
- Die Dateien zu Welt 1 bis 8 enthalten nur Story, keine Level-Pläne. Missionen, Karte, Ei-Positionen und Zusammenspiel-Stellen entwirfst du in docs/spielplan.md, bevor du die Welt baust.
- Für die Bosse 2 bis 7 gibt es kein eigenes Bild, nur den Text in bosse.md. Entwurf aus Text, Weltbild und Stil von gegner.jpg ableiten.
- In vendor/three-addons/ liegen nur GLTFLoader und BufferGeometryUtils. Für Bloom die passenden Three.js-Zusätze in Version r170 ergänzen und in vendor/README.md eintragen.

VORRANG BEI WIDERSPRÜCHEN (dieser Auftrag gilt, die Regeldateien entsprechend anpassen)
- AGENTS.md sagt "direkt auf main arbeiten": gilt hier nicht. "Nie force-pushen" gilt weiter.
- Die Umfangsgrenze "keine weiteren Welten" gilt nur noch für laptop/. Alle 8 Welten entstehen in der Hauptversion.
- Michelles Stil-Entscheidungen in laptop/AGENTS.md gelten für beide Versionen: Figuren selbst im Code gebaut, keine fertigen Modellpakete, dunkle Knopfaugen mit Glanzpunkt, keine großen weißen Augen und keine offenen Münder. figuren.jpg ist Vorlage für Kleidung, Farben und Proportionen, nicht für Augen und Mund.
- Zielgerät ist der neuere Fire TV Stick (Mali-G310). Der alte Stick mit 1 GB RAM ist Kür.
- Modell-Budget: 5.000 Dreiecke pro Figur (docs/modelle.md). Der Wert 1.500 in src/game/modelle.js ist veraltet.
- Quellen fremder Dateien stehen in assets/LIZENZEN.md, nicht in QUELLEN.md.
- Das Ei vom Boss zählt zu den 12 Eiern seiner Welt.

INHALT
1. Hub Mühlenhof: Prolog (5 Freunde befreien). Danach ist der Hof halb eingeschneit und taut mit jedem goldenen Ei sichtbar auf. Die Welten öffnen sich nach und nach über ihre Eingänge (Sonnenblume, Gießkanne, Seerose, Gemälde, Ruderboot, Baumhöhle, Schneekugel, Fernseher erst nach allen anderen). Opa Buddel als Tipp-Figur, Hinweistafeln inkl. übermalter Fuchs-Tafeln. 24 versteckte Eier auf dem Hof.
2. 8 Welten laut konzept-uebersicht.md, jede mit eigenem Thema, eigenen Gegnern, 12 goldenen Eiern in mehreren Missionen (Mario-64-Prinzip) und einem Boss nach bosse.md. Gerettete Eier schlüpfen, die Küken laufen der Ente hinterher.
3. Alle 10 Gegnerarten aus der Konzeptmappe.
4. Bewegung für alle: Doppelsprung, Ducken, Stampfattacke, Weitsprung, Wandsprung. Ente: Flattern/Gleiten, Wurfeier (laufen ihr hinterher), Schwimmen und Tauchen. Hase: Hochsprung, weitester Sprung, Sprint. Tasten: Der Eingabezustand kennt bisher nur Springen, Aktion und Kamera. Ergänze "Ducken" (in der Luft Stampfen, im Lauf mit Springen Weitsprung) und "Wechseln" für Tastatur, Gamepad und pad.html. Aktion wirft ein Ei, wenn nichts zum Benutzen in der Nähe ist, und taucht im Wasser. Sprint startet beim Hasen von selbst nach kurzem Lauf. Später spielbar: Hund (buddeln, erschnüffeln) und Katze (an Wänden klettern, schleichen).
5. Zusammenspiel als Kern: in jeder Welt mehrere Stellen, die nur mit den Fähigkeiten von zwei Figuren gehen (z. B. Huckepack: Hase springt hoch, Ente flattert weiter; Wippe; Ente zieht den Hasen über Wasser; Schalter halten, während der andere durchs Tor geht). Solo: per Knopf zwischen den Figuren wechseln, damit alles auch allein lösbar ist.
6. Story: Intro-Szene, kurze Szenen beim Betreten jeder Welt und bei jedem Boss, wachsende Rolle von Rotpelz, Finale in Fuchsopolis, Abspann. Kurze Sätze, Sprechblasen, keine Textwände.
7. Grafik: einheitlicher Low-Poly-Look (Toon-Shading, Vertex-Farben, Palette aus spielidee.md), jede Welt mit eigener Stimmung. Lebendige Welten (Gras, Wasser, Partikel, Wetter), "Juice" bei jeder Aktion, Figuren mit Animationen. Alles selbst im Code gebaut. Die Stufe "hoch" der Hauptversion darf Figuren, Wasser und Licht aus laptop/ als Kopie übernehmen, damit alle Welten am Laptop so gut aussehen wie dort der Hof.
8. Musik und Sound: ein eigenes Stück pro Welt, Hub, Boss-Thema, Finale und Abspann (Ukulele, Akkordeon, Glockenspiel, fröhlich wie Mario 64; pro Welt passend variiert), per WebAudio erzeugt oder als selbst erzeugte Dateien. Soundeffekte für alle Aktionen. Nur Eigenes oder nachweislich CC0, Quellen in assets/LIZENZEN.md.
9. Rahmen: Spielstand mit mehreren Slots (localStorage), Pause-Menü, Lautstärke, Eier-Übersicht pro Welt, Abspann mit Spielzeit und Eierzahl.
10. Laptop-Version (laptop/, Mühlenhof): die offenen Punkte aus laptop/PLAN.md erledigen (Wind, Partikel, Bloom, Details, Animationen, Kamera durch Wände), im vorhandenen weichen Stil, keine Outlines, kein Toon-Look. 60 FPS bei 1920x1080 halten (vorher/nachher messen), Schalter ?klassisch=1 zeigt den alten Look.

REIHENFOLGE (erst durchspielbar, dann vollständig)
- Phase A, Fundament: Bewegung, Kamera, Zusammenspiel, Figurenwechsel, Hub, Welt 1 mit Boss Kikeriki-Kaiser komplett und poliert. Das ist der Qualitätsmaßstab und der Werkzeugkasten (Level-Daten, Gegner-Bausteine, Boss-Gerüst, Musik-Generator, Szenen-System) für alles Weitere.
- Phase B, durchspielbar: Welten 2 bis 8 nacheinander mit je mindestens 6 Eiern und Boss, dazu das Finale und der Abspann. Am Ende von Phase B lässt sich das Spiel von Anfang bis Ende durchspielen.
- Phase C, vollständig: jede Welt auf 12 Eier, die 24 Hof-Eier, Hund und Katze spielbar, Feinschliff pro Welt.
- Phase D: Laptop-Glow-up (Punkt 10), Gesamt-Feinschliff, Balancing, Performance.
- Jede Welt ist ein eigener Meilenstein mit Commit und spielbarem Stand. Nie zwei Welten gleichzeitig halb.

GRENZEN
- Nur auf dem Branch "spiel" arbeiten, nie auf main (main geht sofort live, es soll eine Überraschung werden). Nicht pushen, bevor ich es freigebe: Das Repo ist öffentlich und Michelle ist Collaborator, sie würde den Branch sehen. Lokal committen und nach jedem Meilenstein mit git bundle eine Sicherung neben dem Repo-Ordner ablegen. Neues von main per merge holen, nicht per rebase.
- TV-Budget aus AGENTS.md gilt pro Welt: max. 150 Draw Calls, Ziel am Stick stabil 30 FPS (?mess=1, unter 2 % der Bilder über 40 ms). Am echten Stick und mit echten Handys messe ich selbst. Prüfe im Browser mit ?tv=1, schreib mir eine Messliste und warte nicht darauf. Welten werden einzeln geladen, damit der Speicher am Stick nicht vollläuft. Assets gesamt unter 20 MB, sonst begründet in docs/spielplan.md anheben. In der Hauptversion darf eine Laptop-Qualitätsstufe "hoch" mehr zeigen (über 55 FPS), der TV-Pfad bleibt davon unberührt. Regel in AGENTS.md ergänzen.
- Handy-Controller, Figurenwahl und geteiltes Bild dürfen nicht kaputtgehen. Keine Serientests gegen 0.peerjs.com.
- Level, Dialoge und Figurenwerte als Daten in content/ (eine Datei pro Welt), neue Felder in docs/datenformat.md. Hauptversion und laptop/ teilen keinen Code (nur vendor/).

ARBEITSWEISE
- Phase 0: git pull auf main, Branch "spiel" anlegen, diesen Auftrag als docs/auftrag-spiel.md ablegen, Bestandsaufnahme gegenprüfen, beide Versionen einmal starten und durchspielen. Fehlt etwas, selbst bauen oder in docs/spielplan.md unter "Offen für Lucas" eintragen und weiterarbeiten.
- Dann docs/spielplan.md anlegen: Meilensteine aller Phasen, je Welt die Missionen, Zusammenspiel-Stellen, Gegner, Boss und Musik. Die Datei ist das Gedächtnis: Nach jedem Meilenstein aktualisieren (Stand, Messwerte, offene Punkte, nächster Schritt), damit eine neue Sitzung nahtlos weitermachen kann.
- Neue Sitzung oder komprimierter Kontext: zuerst docs/spielplan.md und git log lesen, dann weitermachen.
- Spielgefühl vor Inhalt: erst Bewegung und Kamera richtig gut, dann Level.
- Für unabhängige Teilaufgaben (Musik, Soundeffekte, Gegner-Bausteine, Messläufe) darfst du Subagenten einsetzen. Am Level selbst arbeitet immer nur einer.
- Lokal mit `npx serve .` starten und im Browser testen (z. B. per Playwright), Screenshots und kurze Aufnahmen selbst ansehen und danach verbessern.
- Selbst testen: jede Mission durchspielen (Sprungweiten per Simulation prüfen), Bildschirmaufnahmen machen, anschauen, verbessern. Jede Zusammenspiel-Stelle solo und zu zweit prüfen.

FERTIG, WENN
- Ein neuer Spielstand lässt sich solo und zu zweit ohne Konsolenfehler vom Prolog bis zum Abspann durchspielen, mit allen 120 Eiern sammelbar.
- Jede Welt hält 150 Draw Calls im geteilten Bild mit ?tv=1, die Hauptversion am Laptop über 55 FPS, laptop/ 60 FPS bei 1080p (Messtabelle pro Welt in docs/spielplan.md).
- docs/spielplan.md beschreibt den fertigen Stand, Messwerte, bekannte Lücken und die Messliste für Stick und Handys.
