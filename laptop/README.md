# Ente und Hase, Laptop-Version

Die detaillierte Version für den Laptop. Regeln: AGENTS.md, Stand der Arbeit: PLAN.md.

## Starten

- Live: https://ente-und-hase.vercel.app/laptop/
- Direkt zum Boss: https://ente-und-hase.vercel.app/laptop/?level=boss1
- Lokal: im Repo-Ordner einen Webserver starten (`npx serve .` oder `python -m http.server 8765`)
  und /laptop/ öffnen.

## Was man spielt

Den Mühlenhof von Anfang bis Ende und danach den Boss Kikeriki-Kaiser.

1. Startbild: Emmi, Hugo oder beide wählen (Tasten 1, 2, 3 oder Mausklick). Zu zweit spielt Spieler 1 Emmi
   und Spieler 2 Hugo; "Tauschen" oder die Taste T dreht das um.
2. Anfangsszene in 3 Bildern. Leertaste oder E springt zum nächsten Bild.
3. Auf dem Hof die 5 Freunde aus ihren Käfigen befreien: hinlaufen und die Aktionstaste drücken.
   Blechhühner und Blechhechte kosten Herzen, außer man springt von oben drauf. Tafeln und Opa Buddel geben Tipps.
4. Schluss-Szene mit Rotpelz, danach "Zum Kikeriki-Kaiser" oder "Nochmal spielen".
5. Arena: über die Kräh-Wellen springen. Steckt der Schnabel des Kaisers im Boden, von oben draufspringen.
   Nach drei Treffern das goldene Ei in der Mitte holen. Danach "Nochmal gegen den Kaiser" oder "Zurück: Mühlenhof".

## Steuerung

| | Laufen | Springen | Aktion | Kamera |
|-|-|-|-|-|
| Allein, zu zweit Spieler 1 | W A S D | Leertaste | E | Q und R |
| Zu zweit Spieler 2 | Pfeiltasten | Enter | Umschalt | Komma und Punkt |
| Gamepad | linker Stick | A | B | rechter Stick |

- X (Gamepad: Y): allein zwischen Emmi und Hugo wechseln. Geht nur mit festem Boden unter den Füßen.
- M: Ton aus und an. Esc: zurück zur Auswahl.
- Emmi flattert, solange man die Sprungtaste hält, schwimmt im Teich und taucht mit der Aktionstaste (3 Sekunden Luft).
- Hugo springt höher, geht im tiefen Wasser aber unter, verliert Herzen und steht dann wieder am Ufer.
- Zu zweit teilt sich das Bild, sobald die beiden mehr als 14 m auseinander sind.
- Mila (auf dem Scheunenanbau) erreicht nur Hugo, Quentin (auf der Teichinsel) nur Emmi.

## Schalter in der Adresse

- `?debug=1` zeigt FPS, Draw Calls und Dreiecke.
- `?q=low` schaltet die Schatten ab.
- `?level=boss1` lädt die Arena, `&spieler=ente`, `hase`, `beide` oder `tausch` (beide, Spieler 1 spielt Hugo) überspringt dort die Auswahl.
- `?probe=figuren` zeigt die Probebühne mit Emmi und Hugo (Tasten 1 bis 5 wechseln die Bewegung).

## Was noch fehlt

Siehe die offenen Kästchen in PLAN.md: Wasserfall und Wind, Staub und Spritzer, schönere Musik,
FPS-Messung mit dem fertigen Level, Kamera durch Bäume.
