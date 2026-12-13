# Figurenwahl mit Skins und Accessoires

Wunsch von Lucas (13.12.2026): Am Anfang wählt jeder auf dem Handy seine Figur, wie bei
Mario Party. Bisher entscheidet die Reihenfolge der Handys. Dazu Skins und Accessoires,
manche von Anfang an, manche zum Freispielen.

## So läuft es ab

1. Handy scannt den QR-Code und landet in der **Lobby** statt direkt im Spiel.
2. **Figur wählen:** Auf dem Handy wischt man zwischen Emmi und Hugo, tippt "Nehme ich".
   Auf dem Fernseher stehen beide Figuren auf kleinen Podesten und drehen sich. Über der
   Figur schwebt "Spieler 1" oder "Spieler 2", sobald jemand sie anschaut oder gewählt hat.
3. **Aussehen wählen:** Danach zwei Reihen auf dem Handy: Farbe (Skin) und Accessoire.
   Jede Änderung ist sofort auf dem Fernseher an der Figur zu sehen. Gesperrte Sachen
   sind grau mit einem Schloss und dem Hinweis, wie man sie bekommt.
4. **Bereit:** Großer Knopf "Bereit". Sind alle bereit, zählt der Fernseher 3, 2, 1 und es geht los.

## Regeln

- Zu zweit kann jede Figur nur einmal gewählt werden (die Käfige brauchen beide Fähigkeiten).
  Wer zuerst "Nehme ich" tippt, hat sie. Vor "Bereit" kann man tauschen: Geben beide ihre
  Figur wieder frei, ist neu wählen möglich.
- Solo: freie Wahl.
- Die letzte Wahl merkt sich das Handy (localStorage) und schlägt sie beim nächsten Mal vor.
- Ohne Handy (Laptop, Tastatur): dieselbe Lobby auf dem Bildschirm, mit Pfeiltasten und Enter
  oder per Mausklick bedienbar.
- Freischalten: Jeder befreite Freund schaltet ein Accessoire frei. Das merkt sich der
  Fernseher (localStorage) und teilt es den Handys beim Verbinden mit.
- Accessoires sind nur Aussehen. Sie ändern weder Tempo noch Sprung.

## Teil Michelle: Inhalte (content/aussehen.json)

Michelle legt fest, was es gibt. Vorschlag für den Start, alles aus einfachen Formen:

| Art | Start (sofort da) | Zum Freispielen (ein Freund = ein Teil) |
|---|---|---|
| Skins Emmi | Sonnengelb, Schneeweiß | Stockente (grüner Kopf) |
| Skins Hugo | Creme, Grau | Schokobraun |
| Accessoires | Strohhut, Schleife, rotes Halstuch | Krone, Sonnenbrille, Blumenkranz, Zylinder, Rucksack |

Pro Eintrag: Kennung, Anzeigename, für welche Figur (oder beide), wo es sitzt
(Kopf, Hals, Rücken), Farben, und ob es von Anfang an da ist oder welcher Freund es freischaltet.
Das genaue Format schreibt Lucas' Agent in docs/datenformat.md, sobald der Technik-Teil steht.
Bis dahin die Liste schon in dieser Datei unter "Michelles Liste" sammeln.

### Michelles Liste

[OFFEN]

## Teil Lucas: Technik

- Lobby als eigener Spielzustand zwischen Startbildschirm und Spiel.
- Nachrichten Handy an Fernseher: Figur ansehen, Figur nehmen oder freigeben, Skin, Accessoire,
  bereit. Fernseher an Handys: wer hat was, was ist freigeschaltet, Countdown.
- Figuren bekommen Ankerpunkte (Kopf, Hals, Rücken), an denen Accessoires hängen.
  Skins tauschen nur die Farben. Jede Figur bleibt bei einem Draw Call, ein Accessoire
  darf einen weiteren kosten.
- pad.html: Lobby-Ansicht im Hochformat bedienbar, danach wie bisher Querformat zum Spielen.
- Die Fähigkeit hängt an der Figur, nicht am Spielerplatz. Spieler 1 kann also Hugo spielen.
- Im geteilten Bild und in der Anzeige überall den gewählten Namen und die Farbe verwenden.

## Später

Emotes auf dem Handy (Winken, Jubeln), eigene Namen für die Figuren, Skins pro Welt.
