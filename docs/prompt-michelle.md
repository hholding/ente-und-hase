# Prompt für Michelle (Welt, Figuren, Story)

Zum Einfügen in den Coding-Agenten in VS Code, im geklonten Repo.

---

Lies zuerst AGENTS.md und docs/spielidee.md und halte dich an beide. Ich bin Michelle und für
Story, Figuren, Welt und Stimmung zuständig. Lucas baut parallel die Technik in src/.
Du fasst src/engine/ nicht an.

**Schritt 1: Spielidee festhalten**
Stell mir nacheinander höchstens 10 kurze Fragen, um alle [OFFEN]-Stellen in docs/spielidee.md
zu füllen (Namen, Story, Bösewicht, die 5 Freunde, Farben, Stimmung). Ich habe schon Ideen,
frag also zuerst, was ich mir überlegt habe. Mach bei jeder Frage einen Vorschlag, den ich einfach
annehmen kann. Schreib danach die Datei fertig, committe und pushe (vorher git pull --rebase).

**Schritt 2: Inhalte als Dateien**
Hol dir mit git pull den Stand von Lucas und lies docs/datenformat.md. Wenn die Datei noch fehlt,
warte nicht, sondern lege die Inhalte schon an und passe sie später an das Format an:
- content/story.md: Anfangstext (3 Sätze), Schlusstext (3 Sätze).
- content/dialoge.json: ein Satz pro befreitem Freund, dazu 3 kurze Sätze für Ente und Hase.
- content/figuren.json: Namen, Farben und Werte von Ente und Hase.

**Schritt 3: Die Welt bauen**
Sobald content/level1.json von Lucas da ist: Bau daraus mit mir die echte Welt. Ich beschreibe
dir das Tal in Worten oder als Skizze, du setzt Plattformen, Käfige und Deko um. Regeln:
- Ein Käfig ist nur mit dem Flattern der Ente erreichbar, einer nur mit dem Hochsprung des Hasen,
  die übrigen drei mit beiden.
- Der erste Käfig ist vom Start aus sichtbar und leicht.
- Nach jeder Änderung lokal starten (siehe README) und selbst durchlaufen, ob alles erreichbar ist.

**Schritt 4: Aussehen und Klang**
- Farbpalette aus der Spielidee auf Boden, Plattformen und Himmel anwenden.
- Wenn ich Modelle statt der einfachen Formen möchte: such frei nutzbare Low-Poly-Modelle (CC0,
  zum Beispiel von Quaternius oder Kenney), als .glb, jedes unter 500 KB, nach assets/. Namen:
  ente.glb, hase.glb, kaefig.glb, baum.glb.
- Eine ruhige Musikschleife und 4 Sounds (Sprung, Landen, Käfig auf, Jubel), frei nutzbar (CC0),
  als .ogg oder .mp3 nach assets/. Quelle und Lizenz jeder Datei in assets/LIZENZEN.md notieren.

Sag mir nach jedem Schritt in zwei Sätzen, was ich mir jetzt ansehen kann.
