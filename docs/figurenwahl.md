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

Stand 13.12.2026, von Michelle bestätigt (Liste und welcher Freund was freischaltet).
Die Accessoires sind schon gebaut: src/game/accessoires.js (je ein Mesh, Ursprung = Ankerpunkt).

**Skins** (nur Farben, `farbe` und `akzentfarbe` wie in figuren.json)

| Kennung | Name | Figur | farbe | akzentfarbe | Freischalten |
|---|---|---|---|---|---|
| sonnengelb | Sonnengelb | Emmi | #f2c14e | #e8833a | von Anfang an |
| schneeweiss | Schneeweiß | Emmi | #f4f1ea | #f2a541 | von Anfang an |
| stockente | Stockente | Emmi | #8a7a66 | #e8a33a | alle 5 Freunde befreit |
| creme | Creme | Hugo | #f3ead8 | #f4a7b9 | von Anfang an |
| grau | Grau | Hugo | #b9b4ad | #f4a7b9 | von Anfang an |
| schokobraun | Schokobraun | Hugo | #7a5236 | #e9b8a0 | alle 5 Freunde befreit |

Stockente: Der grüne Kopf kommt als freiwillige dritte Farbe `kopffarbe`: **#2e6b3a** (Lucas hat zugesagt, 13.12.; sein Agent baut es mit der Figurenwahl ein). Skins ohne `kopffarbe` behalten einen Kopf in der Körperfarbe.

**Accessoires** (für beide Figuren)

| Kennung | Name | Sitz | Farben | Freischalten |
|---|---|---|---|---|
| strohhut | Strohhut | kopf | Stroh #e6c36a, Band #d64541 | von Anfang an |
| schleife | Schleife | kopf | Rosa #e85d8a | von Anfang an |
| halstuch | Rotes Halstuch | hals | Rot #d64541, weiße Punkte | von Anfang an |
| zylinder | Zylinder | kopf | Schwarz #2b2b2b, Band #8e3b46 | Bruno (Hund) |
| sonnenbrille | Sonnenbrille | kopf (sitzt vor den Augen) | #1f2a36 | Mila (Katze, die Coole) |
| krone | Krone | kopf | Gold #f2c94c, bunte Steine | Quentin (Frosch, Froschkönig) |
| blumenkranz | Blumenkranz | kopf | Grün #5f9e4a, Blüten rosa, weiß, gelb, lila | Tilda (Schildkröte) |
| rucksack | Rucksack | ruecken | Grün #4f8a5b, Nuss obendrauf | Flitz (Eichhörnchen) |

Freund-Kennungen wie in content/figuren.json: freund1 Bruno, freund2 Mila, freund3 Quentin,
freund4 Tilda, freund5 Flitz.

**Ankerpunkte der einfachen Figuren** (Meter ab den Füßen, vorne +z), gemessen in der Vorschau:

| | kopf | hals | ruecken |
|---|---|---|---|
| Emmi | [0, 0.99, 0.2] | [0, 0.6, 0.12] | [0, 0.5, -0.38] |
| Hugo | [0, 1.06, 0.08] | [0, 0.66, 0.06] | [0, 0.45, -0.27] |

Der Kopfpunkt liegt etwas im Kopf, damit Hutkrempen auf dem runden Kopf aufliegen. Steht auch als
`ANKER_EINFACH` in accessoires.js. Hugos Ohren gehen durch die Hüte durch, das ist gewollt.

## Teil Lucas: Technik

Stand 13.12.2026: gebaut (src/game/lobby.js, aussehen.js, pad.html), mit Michelles Accessoires und
Ankermaßen aus accessoires.js und ihrer Liste als content/aussehen.json. Die Stockente hat ihren grünen
Kopf (`kopffarbe`). Das Format steht in docs/datenformat.md, die Nachrichten zwischen Handy und
Fernseher in src/engine/net.js.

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
