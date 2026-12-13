# Ente und Hase, Laptop-Version

Die detaillierte Version für den Laptop. Regeln: AGENTS.md, Stand der Arbeit: PLAN.md.

## Starten

- Live: https://ente-und-hase.vercel.app/laptop/
- Lokal: im Repo-Ordner einen Webserver starten (`npx serve .` oder `python -m http.server 8765`)
  und /laptop/ öffnen.

## Was man gerade sieht

Den Mühlenhof zum Herumlaufen. Am Anfang wählt man Emmi, Hugo oder beide (Tasten 1, 2, 3 oder Mausklick).

| | Laufen | Springen | Aktion | Kamera |
|-|-|-|-|-|
| Allein, zu zweit Emmi | W A S D | Leertaste | E | Q und R |
| Zu zweit Hugo | Pfeiltasten | Enter | Umschalt | Komma und Punkt |

Emmi flattert, solange man die Sprungtaste hält, schwimmt im Teich und taucht mit der Aktionstaste (3 Sekunden Luft).
Hugo springt höher, geht im tiefen Wasser aber unter und steht dann wieder am Ufer. Zu zweit teilt sich das Bild,
sobald die beiden mehr als 14 m auseinander sind. Esc führt zurück zur Auswahl. Gamepads gehen auch.

Mit `?probe=figuren` erscheint die Probebühne mit Emmi und Hugo. Dort wechseln die Tasten 1 bis 5 die
Bewegung (Stehen, Laufen, Springen, Flattern, Schwimmen).

- `?debug=1` zeigt FPS, Draw Calls und Dreiecke.
- `?q=low` schaltet die Schatten ab.

## Was noch fehlt

Käfige, Freunde, Gegner, Herzen, Szenen und Ton, siehe PLAN.md ab Schritt 5.