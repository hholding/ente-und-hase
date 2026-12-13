# Ente und Hase, Laptop-Version

Die detaillierte Version für den Laptop. Regeln: AGENTS.md, Stand der Arbeit: PLAN.md.

## Starten

- Live: https://ente-und-hase.vercel.app/laptop/
- Lokal: im Repo-Ordner einen Webserver starten (`npx serve .` oder `python -m http.server 8765`)
  und /laptop/ öffnen.

## Was man gerade sieht

Den Mühlenhof als Rundblick: Emmi und Hugo stehen am Start, Q und R drehen die Kamera, W und S fahren
näher heran und weg. Laufen und Springen kommen als Nächstes.

Mit `?probe=figuren` erscheint die Probebühne mit Emmi und Hugo. Dort wechseln die Tasten 1 bis 5 die
Bewegung (Stehen, Laufen, Springen, Flattern, Schwimmen).

- `?debug=1` zeigt FPS, Draw Calls und Dreiecke.
- `?q=low` schaltet die Schatten ab.

## Was noch fehlt

Das Spiel selbst (Laufen, Käfige, Freunde, Gegner, Szenen, Ton), siehe PLAN.md ab Schritt 4.