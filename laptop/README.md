# Ente und Hase, Laptop-Version

Die detaillierte Version für den Laptop. Regeln: AGENTS.md, Stand der Arbeit: PLAN.md.

## Starten

- Live: https://ente-und-hase.vercel.app/laptop/
- Direkt zum Boss: https://ente-und-hase.vercel.app/laptop/?level=boss1
- Lokal: im Repo-Ordner einen Webserver starten (`npx serve .` oder `python -m http.server 8765`)
  und /laptop/ öffnen.

## Was man spielt

Den Mühlenhof von Anfang bis Ende und danach den Boss Kikeriki-Kaiser.

1. Startbild: "1 Spieler" oder "2 Spieler" wählen, dann "Los geht's". Wer mit dem Handy steuern will,
   scannt den QR-Code (siehe "Mit dem Handy steuern").
2. Figurenwahl: Jeder sucht sich Emmi oder Hugo aus, dazu Farbe und Accessoire, und drückt "Bereit".
   Zu zweit gibt es jede Figur nur einmal. Sind alle bereit, zählt es 3, 2, 1 und geht los.
3. Anfangsszene in 3 Bildern. Leertaste oder E (am Handy: Springen) springt zum nächsten Bild.
4. Auf dem Hof die 5 Freunde aus ihren Käfigen befreien: hinlaufen und die Aktionstaste drücken.
   Blechhühner und Blechhechte kosten Herzen, außer man springt von oben drauf. Tafeln und Opa Buddel geben Tipps.
5. Schluss-Szene mit Rotpelz, danach "Zum Kikeriki-Kaiser", "Nochmal spielen" oder "Figuren wechseln".
6. Arena: über die Kräh-Wellen springen. Steckt der Schnabel des Kaisers im Boden, von oben draufspringen.
   Nach drei Treffern das goldene Ei in der Mitte holen. Danach "Nochmal gegen den Kaiser" oder "Zurück: Mühlenhof".

## Mit dem Handy steuern

Wie am Fernseher: Auf dem Startbild und in der Figurenwahl steht ein QR-Code. Handy-Kamera draufhalten,
die Seite öffnen, fertig. Das Handy zeigt erst die Figurenwahl, im Spiel dann Stick, "Springen", "Aktion"
und zwei Kamera-Knöpfe. Bis zu zwei Handys, das erste ist Spieler 1.

- Laptop und Handy brauchen beide Internet (dasselbe WLAN ist am einfachsten).
- Ohne QR-Scanner: die Adresse unter dem QR-Code öffnen und den Raum mit den vier Buchstaben eingeben.
- Mischen geht: einer am Handy, einer an der Tastatur. Auf dem Startbild dafür "2 Spieler" wählen.
- Allein am Handy: "Aktion" lange halten wechselt zwischen Emmi und Hugo (an der Tastatur X).
- Beim Wechsel zum Kikeriki-Kaiser lädt die Seite neu, die Handys verbinden sich nach ein paar Sekunden von selbst wieder.
- Im Spiel steht unten links der Raum, falls noch ein Handy dazukommen will.

## Aussehen freischalten

Zwei Farben je Figur, Strohhut und Schleife gibt es von Anfang an. Jeder befreite Freund schaltet etwas frei:
Bruno den Zylinder, Mila die Sonnenbrille, Quentin die Krone, Tilda den Blumenkranz, Flitz die Propellermütze.
Wer alle fünf befreit hat, bekommt dazu die Stockente und den schokobraunen Hasen. Der Laptop merkt sich das
(im Browser). Die Liste steht in content/aussehen.json.

## Steuerung

| | Laufen | Springen | Aktion | Kamera |
|-|-|-|-|-|
| Allein, zu zweit Spieler 1 | W A S D | Leertaste | E | Q und R |
| Zu zweit Spieler 2 | Pfeiltasten | Enter | Umschalt | Komma und Punkt |
| Gamepad | linker Stick | A | B | rechter Stick |
| Handy | Stick links | Springen | Aktion | Kamera-Pfeile |

- X (Gamepad: Y, Handy: Aktion lange halten): allein zwischen Emmi und Hugo wechseln. Geht nur mit festem Boden unter den Füßen.
- M: Ton aus und an. Esc: zurück zum Startbild.
- Startbild, Figurenwahl und Schlussbild gehen mit Maus, Tastatur (Pfeiltasten, Enter, zurück mit E), Gamepad und Handy.
- Emmi flattert, solange man die Sprungtaste hält, schwimmt im Teich und taucht mit der Aktionstaste (3 Sekunden Luft).
- Hugo springt höher, geht im tiefen Wasser aber unter, verliert Herzen und steht dann wieder am Ufer.
- Zu zweit teilt sich das Bild, sobald die beiden mehr als 14 m auseinander sind.
- Mila (auf dem Scheunenanbau) erreicht nur Hugo, Quentin (auf der Teichinsel) nur Emmi.

## Schalter in der Adresse

- `?debug=1` zeigt FPS, Draw Calls und Dreiecke.
- `?q=low` schaltet Schatten, Bloom und Unschärfe ab und lässt weniger Gras und Laub wachsen.
- `?q=high` hält die volle Auflösung fest. Sonst sinkt sie von selbst, wenn es drei Sekunden lang unter 55 FPS bleibt.
- `?klassisch=1` zeigt den alten Look (ohne Wind, Gras, Laub, Partikel und Bloom) zum Vergleichen.
- `?level=boss1` lädt die Arena.
- `?spieler=ente`, `hase`, `beide` oder `tausch` (beide, Spieler 1 spielt Hugo) überspringt Startbild und Figurenwahl (zum Testen).
- `?frei=1` schaltet alles Aussehen frei (zum Testen).
- `?probe=figuren` zeigt die Probebühne mit Emmi und Hugo (Tasten 1 bis 5 wechseln die Bewegung).

## Was noch fehlt

Siehe die offenen Kästchen in PLAN.md: schönere Musik aus echten Instrumenten, ein Durchlauf mit zwei echten Handys
und die FPS-Messung auf Michelles Laptop.
