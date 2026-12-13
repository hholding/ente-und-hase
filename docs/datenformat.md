# Datenformat: So änderst du Welt, Figuren und Texte

Alles, was man im Spiel sieht und liest, steht in fünf Dateien im Ordner `content/`.
Du kannst sie mit jedem Texteditor ändern. Danach die Seite im Browser neu laden, fertig.

| Datei | Inhalt |
|---|---|
| `content/level1.json` | Die Welt: Boden, Plattformen, Käfige, Startpunkte, Deko |
| `content/figuren.json` | Ente, Hase und die fünf Freunde: Namen, Farben, Werte |
| `content/aussehen.json` | Figurenwahl: Farben (Skins) und Accessoires, und was man freispielen muss |
| `content/dialoge.json` | Was die Freunde, die Ente und der Hase sagen |
| `content/story.md` | Anfangstext und Schlusstext |

## Drei Regeln für JSON-Dateien

1. Text steht in doppelten Anführungszeichen: `"name": "Ente"`. Zahlen stehen ohne: `"tempo": 6`.
   Kommazahlen schreibt man mit Punkt: `1.5`, nicht `1,5`.
2. Zwischen zwei Einträgen steht ein Komma, nach dem letzten Eintrag keins.
3. Jede öffnende Klammer `{` oder `[` braucht ihre schließende `}` oder `]`.

Hat sich ein Tippfehler eingeschlichen, zeigt das Spiel beim Laden eine Meldung mit dem Namen
der Datei. Dann den letzten Schritt zurücknehmen und noch einmal schauen.

Felder, bei denen "freiwillig" steht, darfst du weglassen.

## Maße, Richtungen, Farben

- Alle Längen sind Meter. Die Ente ist knapp 1 m groß, der Hase mit Ohren etwa 1,60 m.
- `x` ist links und rechts: kleinere Zahl = weiter links, größere = weiter rechts.
- `z` ist vorne und hinten: Am Start schaut man in die Welt hinein. Kleinere Zahl = weiter hinten
  in der Welt, größere Zahl = näher am Start.
- `hoehe` ist die Höhe über dem Boden. Der Boden liegt auf Höhe 0.
- Die Mitte der Welt ist `x: 0, z: 0`. Bei einem Boden von 60 x 60 reicht die Welt also
  von -30 bis 30.
- Farben sind Hex-Farben wie `"#f2c14e"`. Zum Aussuchen: im Browser nach "Farbwähler" suchen.

Was springen die Figuren? Mit den Werten aus der Beispieldatei:

| | springt so hoch | springt so weit (auf gleiche Höhe) |
|---|---|---|
| Ente | 1,6 m | etwa 3,7 m, mit Flattern etwa 8,5 m |
| Hase | 2,5 m | etwa 5 m |

Von einer Kante aus geht es weiter, weil man im letzten Moment abspringen kann: Der Hase kommt
über eine Lücke von gut 6 m, die Ente ohne Flattern über knapp 5 m, mit Flattern über fast 10 m.

Eine Stufe bis 0,3 m laufen beide einfach hoch, ohne zu springen.

---

## content/level1.json

```json
{
  "name": "Testwelt",
  "himmel": "#b9c4cf",
  "boden": { "breite": 60, "tiefe": 60, "farbe": "#8f959c", "karo": true },
  "start": {
    "ente": { "x": -1.5, "z": 22 },
    "hase": { "x": 1.5, "z": 22 }
  },
  "plattformen": [
    { "x": 6, "z": 14, "breite": 4, "tiefe": 4, "hoehe": 0.9, "farbe": "#a9aeb5" },
    { "x": 16, "z": 4, "breite": 4, "tiefe": 4, "hoehe": 2.9, "dicke": 0.5 },
    { "form": "rund", "x": -8, "z": -4, "radius": 2.5, "hoehe": 1 }
  ],
  "kaefige": [
    { "x": 0, "z": 14, "freund": "freund1" }
  ],
  "flaechen": [
    { "x": 0, "z": 18.5, "breite": 2, "tiefe": 5, "farbe": "#a3a9b0" }
  ],
  "deko": [
    { "art": "baum", "x": -22, "z": 20, "groesse": 1.2 }
  ]
}
```

### Allgemein

| Feld | Bedeutung | Beispiel |
|---|---|---|
| `name` | Name der Welt. Steht auf dem Knopf "Zurück: ..." im Schlussbild des nächsten Levels. | `"Tal"` |
| `weiter` | freiwillig: das nächste Level. Im Schlussbild erscheint dann ein großer Knopf, der es mit denselben Figuren, Farben und Accessoires startet. `level` ist der Dateiname in content/ ohne .json, `knopf` der Text auf dem Knopf. Im nächsten Level gibt es im Schlussbild von selbst einen Knopf zurück. | `{ "level": "boss1", "knopf": "Zum Kikeriki-Kaiser" }` |
| `himmel` | Farbe des Himmels am Horizont und des Dunstes in der Ferne | `"#9ad0e8"` |
| `himmelOben` | freiwillig: Farbe des Himmels ganz oben. Der Himmel verläuft von `himmel` (unten) nach `himmelOben`. Weglassen = etwas dunkler und kräftiger als `himmel`. | `"#4f9bd9"` |

### boden

Die große Grundfläche. Wer über den Rand läuft, fällt hinunter und taucht am letzten
sicheren Standpunkt wieder auf.

| Feld | Bedeutung | Beispiel |
|---|---|---|
| `breite` | Ausdehnung von links nach rechts (x) | `60` |
| `tiefe` | Ausdehnung von vorne nach hinten (z) | `60` |
| `farbe` | Farbe der Wiese | `"#8fbf6a"` |
| `karo` | freiwillig: `true` zeichnet ein leichtes Karomuster (hilft beim Abschätzen von Entfernungen), `false` oder weglassen = einfarbig | `true` |
| `gras` | freiwillig: Anzahl der Grasbüschel, die auf der Wiese im Wind wippen. Weglassen = 1200, `0` = kein Gras, höchstens 4000. Auf Plattformen und Flächen wächst keins. | `1200` |
| `grasfarbe` | freiwillig: Farbe der Grasbüschel. Weglassen = passend zur Bodenfarbe. | `"#6aa852"` |

### start

Wo Ente und Hase am Anfang stehen. Sie schauen in die Welt hinein (Richtung kleineres z).

| Feld | Bedeutung | Beispiel |
|---|---|---|
| `ente` | Startpunkt der Ente mit `x` und `z` | `{ "x": -1.5, "z": 22 }` |
| `hase` | Startpunkt des Hasen mit `x` und `z` | `{ "x": 1.5, "z": 22 }` |

### plattformen

Eine Liste. Jeder Eintrag in geschweiften Klammern ist ein Block, auf dem man stehen kann.
Es gibt zwei Formen: Kasten (Standard) und rund.

| Feld | Bedeutung | Beispiel |
|---|---|---|
| `x`, `z` | Mitte der Plattform | `"x": 6, "z": 14` |
| `hoehe` | Höhe der Oberseite über dem Boden. Dort stehen die Figuren. | `0.9` |
| `breite` | nur Kasten: Ausdehnung links-rechts (x) | `4` |
| `tiefe` | nur Kasten: Ausdehnung vorne-hinten (z) | `4` |
| `form` | freiwillig: `"rund"` macht eine runde Plattform. Weglassen = Kasten | `"rund"` |
| `radius` | nur rund: halber Durchmesser | `2.5` |
| `dicke` | freiwillig: Wie dick die Platte ist. Mit `0.5` schwebt sie als dünne Platte in der Luft. Weglassen = der Block reicht bis zum Boden. | `0.5` |
| `farbe` | freiwillig: Farbe, sonst hellgrau | `"#c9b48a"` |
| `stil` | freiwillig, nur Kasten: `"heu"` (Heuballen) oder `"holz"` (Holzkiste mit Brettern) | `"heu"` |
| `versteckt` | freiwillig: `true` = nur zum Draufstehen, wird nicht gezeichnet (für "bauten") | `true` |

Faustregeln für faire Sprünge:

- Höhenunterschied bis 1,2 m und Lücke bis 2 m schaffen beide bequem.
- Nur der Hase: eine Stufe zwischen 1,8 m und 2,4 m, ohne Zwischenstufe in der Nähe.
- Nur die Ente: eine Lücke von 7 bis 9 m, am besten von einer Plattform, die 1 m höher liegt als
  das Ziel. Das Ziel muss mindestens 2,8 m hoch liegen, sonst springt der Hase einfach vom Boden hoch.
- Auf geschlossenen Käfigen kann man stehen (1,8 m hoch). Das kann eine Abkürzung sein.
- Seerosen sind runde Plattformen knapp über dem Wasser (`"hoehe": -0.42, "dicke": 0.1`). Sie liegen
  mehr als 7 m vom Steg und vom Ufer entfernt: So erreicht sie nur die Ente, und der Hase kommt
  nicht über sie zur Insel.

### kaefige

Eine Liste mit den Käfigen. In jedem sitzt ein Freund.

| Feld | Bedeutung | Beispiel |
|---|---|---|
| `x`, `z` | Wo der Käfig steht. Er stellt sich von selbst auf den Boden oder auf die Plattform, die an dieser Stelle liegt. | `"x": 11, "z": 9.5` |
| `freund` | Wer drin sitzt. Das Wort muss genau so in `figuren.json` und `dialoge.json` unter `freunde` stehen. | `"freund1"` |

Die Anzeige "Freunde 0 / 5" zählt die Käfige in dieser Liste. Mehr oder weniger als fünf
gehen auch.

### bauten (freiwillig)

Fertige Gebäude und Schmuck mit mehr Details (Code: src/game/bauten.js). Sie sehen nur gut aus,
stehen kann man auf ihnen nur, wenn an derselben Stelle eine Plattform liegt. Darum bekommt diese
Plattform `"versteckt": true`: Sie zählt für Kollision und Sprünge, wird aber nicht gezeichnet.

```json
"bauten": [
  { "art": "scheune", "x": 18, "z": 0, "breite": 7, "tiefe": 6, "hoehe": 2.3 },
  { "art": "zaun", "x": 6, "z": 10.8, "bis": { "x": 12.2, "z": 10.8 } }
]
```

| `art` | Was es ist | Felder |
|---|---|---|
| `"scheune"` | rote Scheune mit Tor, Dachterrasse mit niedrigem Geländer (zum Tor hin offen) und Giebelhäuschen (das Häuschen ist fest) | `x`, `z`, `breite`, `tiefe`, `hoehe` (= Höhe der Terrasse) |
| `"muehle"` | Windmühle mit drehenden Flügeln, oben begehbar | `x`, `z`, `radius`, `hoehe` |
| `"bruecke"` | Holzbrücke mit Geländer (das Geländer hält auf, man kann darüberspringen) | `x`, `z`, `breite`, `tiefe`, `hoehe` |
| `"steg"` | Holzsteg mit Pfählen ins Wasser | `x`, `z`, `breite`, `tiefe`, `hoehe` |
| `"insel"` | Sandinsel mit Wiese und Schilf | `x`, `z`, `radius`, `hoehe` |
| `"zaun"` | weißer Zaun von einem Punkt zum anderen (0,8 m hoch: hält auf, man kann darüberspringen) | `x`, `z`, `bis` mit `x` und `z` |

Die Zahlen sollten zu denen der versteckten Plattform passen, sonst steht man in der Luft.

### gegner (freiwillig)

Eine Liste mit Gegnern. Bisher gibt es eine Art: das Blechhuhn. Es läuft auf einer geraden Linie
hin und her. Springt man von oben drauf, kippt es um und die Figur federt hoch. Berührt man es von
der Seite, wird man ein Stück zurückgeschubst, blinkt kurz und verliert Herzen (siehe "leben").
Ein besiegtes Huhn lässt ein Herz fallen.

```json
"gegner": [
  { "art": "blechhuhn", "x": -3, "z": 16, "bis": { "x": 3, "z": 16 } }
]
```

| Feld | Bedeutung | Beispiel |
|---|---|---|
| `art` | Welcher Gegner. Bisher nur `"blechhuhn"` | `"blechhuhn"` |
| `x`, `z` | Wo der Laufweg anfängt. Das Huhn stellt sich auf Boden oder Plattform. | `"x": -3, "z": 16` |
| `bis` | Wo der Laufweg aufhört, mit `x` und `z`. Weglassen = es tritt auf der Stelle. | `{ "x": 3, "z": 16 }` |
| `tempo` | freiwillig: Meter pro Sekunde, sonst 1,3 (gemütlich) | `1.3` |

Beim "Nochmal spielen" stehen alle Hühner wieder auf.

### leben (freiwillig)

Herzen wie bei Luigi's Mansion 3. Jede Figur hat oben links ihre Herzzahl. Fehlt "leben",
gelten die Zahlen aus dem Beispiel.

```json
"leben": { "max": 50, "huhn": 10, "wasser": 5, "herz": 10 }
```

| Feld | Bedeutung | Beispiel |
|---|---|---|
| `max` | so viele Herzen hat man am Anfang (und höchstens) | `50` |
| `huhn` | so viele kostet ein Gegner, der einen von der Seite erwischt | `10` |
| `wasser` | so viele kostet ein Sturz ins Wasser oder in den Abgrund | `5` |
| `herz` | so viele gibt ein eingesammeltes Herz zurück | `10` |

Bei 0 Herzen sagt die Figur "Uff!", steht wieder am Start und hat alle Herzen zurück.
Befreite Freunde bleiben frei.

### herzen (freiwillig)

Herzen, die von Anfang an in der Welt liegen und sich drehen. Hinlaufen sammelt sie ein.
Sie liegen auf Boden oder Plattform (auch auf versteckten wie dem Scheunendach).
Mit `"y"` kann man die Höhe selbst festlegen.

```json
"herzen": [
  { "x": 0, "z": 6 },
  { "x": 19.5, "z": 1.5 }
]
```

### tafeln (freiwillig)

Hinweistafeln von Opa Buddel. Steht eine Figur davor, erscheint der Text als Sprechblase.

```json
"tafeln": [
  { "x": -3.2, "z": 22.5, "text": "Springen: Sprungtaste." },
  { "x": -6.5, "z": 7.4, "text": "Hier gibt es NICHTS zu sehen.", "falsch": true }
]
```

| Feld | Bedeutung | Beispiel |
|---|---|---|
| `x`, `z` | wo die Tafel steht | `"x": -3.2, "z": 22.5` |
| `text` | was draufsteht (kurz halten, 1 bis 2 Sätze) | `"Springen: Sprungtaste."` |
| `falsch` | freiwillig: `true` = von Rotpelz übermalt, das Brett ist fuchsorange | `true` |
| `drehung` | freiwillig: Blickrichtung in Grad. Weglassen = die Tafel schaut zum Start. | `90` |

### boss (freiwillig)

Ein Bosskampf im Level. Bisher gibt es einen: den Kikeriki-Kaiser (Welt 1). Er kräht Wellen über
den Boden (drüberspringen), rennt dann auf eine Figur zu und bleibt mit dem Schnabel in einem
Heuballen oder am Rand stecken. Jetzt auf den Kopf springen. 3 Treffer, danach liegt in der Mitte
das goldene Ei. Wer es einsammelt, hat gewonnen. Die Arena zum Ausprobieren: `?level=boss1`
(lädt content/boss1.json statt content/level1.json).

```json
"boss": { "art": "kikeriki", "name": "Kikeriki-Kaiser", "x": 0, "z": -2, "radius": 12, "schaden": 10,
          "siegTitel": "Das erste Ei ist zurück!", "siegText": "..." }
```

| Feld | Bedeutung | Beispiel |
|---|---|---|
| `art` | welcher Boss. Bisher nur `"kikeriki"` | `"kikeriki"` |
| `name` | steht am Lebensbalken und über seinen Sprechblasen | `"Kikeriki-Kaiser"` |
| `x`, `z` | Mitte der Arena, dort steht er und dort erscheint das Ei | `"x": 0, "z": -2` |
| `radius` | so weit rennt er höchstens von der Mitte weg | `12` |
| `schaden` | so viele Herzen kostet ein Treffer (Welle oder Zusammenstoß) | `10` |
| `siegTitel`, `siegText` | Überschrift und Text im Schlussbild | |

Heuballen (Plattformen mit `"stil": "heu"`) in der Arena sind wichtig: Er rennt hinein und steckt fest.

### flaechen (freiwillig)

Flache Farbflächen auf dem Boden oder auf einer Plattform: Wege, Wasser, Beete. Man läuft
einfach darüber, sie halten nichts auf.

| Feld | Bedeutung | Beispiel |
|---|---|---|
| `x`, `z` | Mitte der Fläche | `"x": 0, "z": 18.5` |
| `breite`, `tiefe` | Größe der Fläche | `"breite": 2, "tiefe": 5` |
| `form`, `radius` | freiwillig: `"form": "rund"` mit `radius` macht einen Kreis (Teich) | `"radius": 3` |
| `farbe` | Farbe | `"#6fb7d6"` |
| `y` | freiwillig: feste Höhe. Mit `-0.5` liegt Wasser unterhalb der Kante. Die Fläche ist nur Farbe: Wo man schwimmt oder untergeht, steht unter `wasser` (siehe unten). | `-0.5` |

### deko (freiwillig)

Eine Liste mit Dingen, die die Welt gemütlich machen.

| Feld | Bedeutung | Beispiel |
|---|---|---|
| `art` | `"baum"`, `"busch"`, `"stein"` oder `"blume"` | `"baum"` |
| `x`, `z` | Wo es steht. Stellt sich von selbst auf Boden oder Plattform. | `"x": -22, "z": 20` |
| `groesse` | freiwillig: 1 = normal, 2 = doppelt so groß, 0.5 = halb so groß | `1.2` |

Bäume und Steine sind Hindernisse (um Bäume läuft man herum, auf Steine kann man springen).
Durch Büsche und Blumen läuft man hindurch. Bitte nicht mehr als etwa 200 Deko-Teile,
damit es auf dem Fire TV Stick flüssig bleibt.

### klang (freiwillig)

Musik und Sounds. Die Dateien liegen in `assets/` (als .ogg oder .mp3), hier steht nur, welche
Datei wofür ist. Was fehlt, bleibt still. Ohne `klang` ist das ganze Spiel stumm.

```json
"klang": {
  "musik": "assets/musik.ogg",
  "sprung": "assets/sprung.ogg",
  "landen": "assets/landen.ogg",
  "kaefig": "assets/kaefig.ogg",
  "jubel": "assets/jubel.ogg"
}
```

| Feld | Wann man es hört | Beispiel |
|---|---|---|
| `musik` | Läuft leise in Schleife, sobald das Spiel startet | `"assets/musik.ogg"` |
| `sprung` | Eine Figur springt ab | `"assets/sprung.ogg"` |
| `landen` | Eine Figur landet nach einem Sprung | `"assets/landen.ogg"` |
| `kaefig` | Ein Käfig geht auf | `"assets/kaefig.ogg"` |
| `jubel` | Ein Freund hüpft heraus, und noch einmal in der Schluss-Szene | `"assets/jubel.ogg"` |
| `flattern` | freiwillig: die Ente beginnt zu flattern | `"assets/flattern.ogg"` |
| `zurueck` | freiwillig: eine Figur ist heruntergefallen und taucht wieder auf | `"assets/plopp.ogg"` |
| `platsch` | freiwillig: eine Figur fällt ins Wasser | `"assets/platsch.ogg"` |
| `wende` | freiwillig: eine Figur rutscht bei einer Kehrtwende aus vollem Lauf | `"assets/rutschen.ogg"` |
| `stampfen` | freiwillig: eine Figur springt auf ein Blechhuhn | `"assets/stampfen.ogg"` |
| `autsch` | freiwillig: ein Blechhuhn schubst eine Figur | `"assets/autsch.ogg"` |
| `lautstaerke` | freiwillig: Zahl statt Datei. 1 = normal, 0.5 = halb so laut | `0.8` |

Gut zu wissen: Browser spielen Ton erst, nachdem jemand am Gerät selbst etwas gedrückt oder
angeklickt hat. Am Fernseher im Silk-Browser also einmal "Los geht's" mit der Fernbedienung
anklicken, sonst bleibt es still. In der TV-App geht der Ton sofort.

---

## content/figuren.json

```json
{
  "ente": {
    "name": "Ente",
    "farbe": "#f2c14e",
    "akzentfarbe": "#e8833a",
    "tempo": 6,
    "sprunghoehe": 1.6,
    "besonderheit": "flattern",
    "flatterSekunden": 1.5
  },
  "hase": {
    "name": "Hase",
    "farbe": "#f3ead8",
    "akzentfarbe": "#f4a7b9",
    "tempo": 6.5,
    "sprunghoehe": 1.6,
    "besonderheit": "hochsprung",
    "hochsprungProzent": 60
  },
  "freunde": {
    "freund1": { "name": "Freund 1", "farbe": "#b08968", "akzentfarbe": "#f4a7b9", "ohren": "rund", "nase": "schnauze", "groesse": 0.8 }
  }
}
```

### ente und hase

| Feld | Bedeutung | Beispiel |
|---|---|---|
| `name` | So heißt die Figur im Spiel (Startbildschirm, Handy, Sprechblase) | `"Frieda"` |
| `farbe` | Farbe von Körper und Kopf. Gilt nur, solange in `aussehen.json` kein Skin für diese Figur steht, sonst bestimmen die Skins die Farben. | `"#f2c14e"` |
| `akzentfarbe` | Ente: Schnabel und Füße. Hase: Nase und Ohr-Innenseite. Wie `farbe` nur der Ersatz, wenn es keinen Skin gibt. | `"#e8833a"` |
| `tempo` | Laufgeschwindigkeit in Metern pro Sekunde. 6 ist flott, 4 gemütlich. | `6` |
| `sprunghoehe` | Wie hoch ein normaler Sprung geht, in Metern | `1.6` |
| `besonderheit` | `"flattern"`, `"hochsprung"` oder `"keine"` | `"flattern"` |
| `flatterSekunden` | nur bei `flattern`: so lange bremst das Flattern den Fall (in der Luft die Sprungtaste nochmal drücken und halten) | `1.5` |
| `hochsprungProzent` | nur bei `hochsprung`: so viel Prozent höher als `sprunghoehe`. 60 heißt: 1,6 m werden zu 2,56 m. | `60` |

Achtung: Wer `tempo`, `sprunghoehe` oder die Besonderheit ändert, verändert auch, welche
Plattformen erreichbar sind. Danach die Welt einmal durchlaufen.

### Eigenes 3D-Modell statt einfacher Formen (freiwillig)

Liegt in `assets/` ein Modell als .glb, kann es die einfache Figur ersetzen. Das geht bei
`ente`, `hase` und bei jedem Freund mit denselben drei Feldern:

```json
"ente": { "name": "Emmi", "modell": "assets/ente.glb", "modellDrehung": 180, ... }
```

| Feld | Bedeutung | Beispiel |
|---|---|---|
| `modell` | Pfad zur .glb-Datei. Weglassen = einfache Formen. | `"assets/ente.glb"` |
| `modellHoehe` | freiwillig: Wie groß das Modell im Spiel ist, in Metern. Weglassen = Ente 1 m, Hase 1,5 m, Freunde 1,1 m (mal `groesse`). | `1.2` |
| `modellDrehung` | freiwillig: Schaut das Modell in die falsche Richtung, hier in Grad drehen (meist 180 oder 90). | `180` |

Das Modell wird automatisch auf die Füße gestellt und auf die Höhe skaliert. Es bewegt sich als
Ganzes (hüpfen, wippen, neigen), eigene Animationen aus der Datei werden nicht abgespielt.
Bitte ohne Draco-Kompression exportieren, unter 500 KB, Texturen höchstens 512 Pixel.
Lässt sich die Datei nicht laden, bleibt die einfache Figur. `farbe` und `akzentfarbe` gelten
nur für die einfachen Formen. Käfig und Bäume lassen sich noch nicht durch Modelle ersetzen.

### freunde

Die Tiere in den Käfigen. Vorne steht das Kennwort (`"freund1"`), das auch in `level1.json`
beim Käfig und in `dialoge.json` beim Satz steht. Die Freunde werden aus einfachen Formen
gebaut, über Ohren, Nase und Farben wird daraus eine Maus, ein Küken, eine Katze und so weiter.

| Feld | Bedeutung | Beispiel |
|---|---|---|
| `name` | Name des Freundes, steht über der Sprechblase | `"Mimi"` |
| `farbe` | Farbe von Körper und Kopf | `"#b08968"` |
| `akzentfarbe` | Farbe von Nase, Schnabel und Ohr-Innenseite | `"#f4a7b9"` |
| `ohren` | `"rund"` (Maus, Bär), `"spitz"` (Katze, Fuchs), `"lang"` (Hase, Esel) oder `"keine"` (Küken, Frosch) | `"rund"` |
| `nase` | `"schnauze"`, `"schnabel"` oder `"keine"` | `"schnauze"` |
| `groesse` | freiwillig: 1 = so groß wie die Ente, 0.7 = kleiner | `0.8` |

---

## content/aussehen.json

Die Figurenwahl vor dem Spiel: Jeder sucht sich eine Figur, eine Farbe (Skin) und ein Accessoire aus.
In dieser Datei steht, was es gibt und was man erst freispielen muss. Ablauf, Regeln und Michelles
Liste stehen in `docs/figurenwahl.md`.

```json
{
  "skins": [
    { "kennung": "sonnengelb", "name": "Sonnengelb", "figur": "ente", "farbe": "#f2c14e", "akzentfarbe": "#e8833a", "start": true },
    { "kennung": "stockente", "name": "Stockente", "figur": "ente", "farbe": "#8a7a66", "kopffarbe": "#2e6b3a", "akzentfarbe": "#e8a33a", "freund": "alle" }
  ],
  "accessoires": [
    { "kennung": "strohhut", "name": "Strohhut", "sitz": "kopf", "figur": "beide", "farbe": "#e6c36a", "start": true },
    { "kennung": "zylinder", "name": "Zylinder", "sitz": "kopf", "figur": "beide", "farbe": "#2b2b2b", "freund": "freund1" }
  ]
}
```

### Von Anfang an da oder zum Freispielen

Jeder Eintrag (Skin oder Accessoire) hat genau eins von beiden:

| Feld | Bedeutung | Beispiel |
|---|---|---|
| `start` | `true` = von Anfang an da | `"start": true` |
| `freund` | Kennwort eines Freundes aus `figuren.json`: Sobald dieser Freund einmal befreit wurde, ist der Eintrag frei. Ein Freund darf mehrere Einträge freischalten. Mit `"alle"` wird der Eintrag erst frei, wenn jeder Freund aus `figuren.json` einmal befreit wurde. | `"freund": "freund3"` oder `"freund": "alle"` |

Was freigeschaltet ist, merkt sich das Gerät, auf dem das Spiel läuft (der Fernseher), auch nach dem
Ausschalten. Die Handys erfahren es beim Verbinden. Gesperrte Einträge sind in der Figurenwahl grau mit
Schloss, beim Antippen steht dort "Befreie Bruno, dann gehört ... dir" (der Name kommt aus `figuren.json`).
Nach einer Befreiung meldet das Spiel oben kurz, was neu dazugekommen ist.
Zum Anschauen aller Einträge ohne Freispielen: `?alles=1` an die Adresse hängen.

Skins und Accessoires sind nur Aussehen. Tempo, Sprung und Besonderheit bleiben die der Figur.

### skins

Ein Skin tauscht nur die Farben einer Figur. Jede Figur braucht mindestens einen Skin mit
`"start": true`. Der erste davon in der Liste ist ihr Aussehen, solange niemand etwas anderes wählt.

| Feld | Bedeutung | Beispiel |
|---|---|---|
| `kennung` | Kurzes Wort ohne Leerzeichen, das es in der ganzen Datei nur einmal gibt. Später nicht mehr ändern: Handys merken sich die letzte Wahl unter diesem Wort. | `"sonnengelb"` |
| `name` | So heißt der Skin in der Figurenwahl | `"Sonnengelb"` |
| `figur` | Für wen: `"ente"` oder `"hase"` | `"ente"` |
| `farbe` | Farbe von Körper und Kopf | `"#f2c14e"` |
| `akzentfarbe` | Ente: Schnabel und Füße. Hase: Nase und Ohr-Innenseite. | `"#e8833a"` |
| `kopffarbe` | freiwillig: eine dritte Farbe nur für den Kopf (beim Hasen auch für die Ohren). So bekommt die Stockente ihren grünen Kopf. Weglassen = Kopf wie `farbe`. | `"#2e6b3a"` |
| `start` oder `freund` | siehe oben | `"start": true` |

Skins gelten für die einfachen Figuren. Ein eigenes 3D-Modell (`?modelle=1`) färben sie nicht um.

### accessoires

Ein Accessoire ist ein kleines Teil aus einfachen Formen, das an Kopf, Hals oder Rücken der Figur
hängt. Jede Figur trägt höchstens eins. "Ohne" gibt es in der Figurenwahl immer.

Die Formen und ihre Farben sind in `src/game/accessoires.js` gebaut. Diese Datei hier wählt nur
aus, welche davon in der Figurenwahl erscheinen, wie sie heißen und wie man sie bekommt. Gebaut sind:
`strohhut`, `schleife`, `halstuch`, `zylinder`, `sonnenbrille`, `krone`, `blumenkranz`, `rucksack`.

| Feld | Bedeutung | Beispiel |
|---|---|---|
| `kennung` | Welches Accessoire. Muss genau so in `src/game/accessoires.js` stehen (Liste oben). | `"strohhut"` |
| `name` | So heißt es in der Figurenwahl. Weglassen = der Name aus accessoires.js. | `"Strohhut"` |
| `sitz` | freiwillig: `"kopf"`, `"hals"` oder `"ruecken"`. Weglassen = der Sitz, für den das Teil gebaut ist. Am besten nicht ändern, die Formen passen nur an ihren Platz. | `"kopf"` |
| `figur` | freiwillig: `"ente"`, `"hase"` oder `"beide"`. Weglassen = beide. | `"beide"` |
| `farbe` | Nur der kleine Farbpunkt neben dem Namen in der Figurenwahl. Die Farben des Teils selbst stehen in accessoires.js. | `"#e6c36a"` |
| `start` oder `freund` | siehe oben | `"freund": "freund1"` |

Die Reihenfolge in der Liste ist die Reihenfolge in der Figurenwahl. Ein Eintrag mit einer Kennung,
die nicht gebaut ist, wird weggelassen, das Spiel schreibt dann einen Hinweis in die Konsole des
Browsers (F12). Ein neues Accessoire (zum Beispiel eine Mütze) wird zuerst in accessoires.js gebaut
und dann hier eingetragen.

Wo die Teile sitzen, bestimmen die Ankerpunkte der Figuren (Kopf, Hals, Rücken). Die Maße stehen als
`ANKER_EINFACH` in accessoires.js und in `docs/figurenwahl.md`. Beim Hasen schauen die Ohren oben
aus den Hüten heraus, das ist gewollt.

---

## content/dialoge.json

```json
{
  "freunde": {
    "freund1": "Danke! Endlich wieder frei!"
  },
  "ente": ["Quak! Geschafft!", "Weiter, da warten noch mehr!", "Flatter, flatter, hurra!"],
  "hase": ["Hopp, hopp, gut gemacht!", "Auf zum nächsten Käfig!", "Das war ein Sprung!"]
}
```

| Feld | Bedeutung | Beispiel |
|---|---|---|
| `freunde` | Ein Satz pro Freund. Er erscheint 3 Sekunden als Sprechblase, wenn der Käfig aufgeht. Vorne steht das Kennwort des Freundes. | `"freund1": "Danke!"` |
| `ente` | Sätze der Ente in eckigen Klammern. Nach jeder Befreiung sagt die Figur, die den Käfig geöffnet hat, zufällig einen davon. | `["Quak!", "Weiter!"]` |
| `hase` | Dasselbe für den Hasen | `["Hopp!", "Juhu!"]` |

Sätze kurz halten: bis etwa 60 Zeichen passen gut in die Sprechblase.

---

## content/story.md

Ein normaler Text mit zwei Überschriften. Die Überschriften müssen so heißen, der Text darunter
ist frei.

```markdown
## Anfang

Über Nacht sind fünf Freunde verschwunden. ...

## Schluss

Alle fünf Freunde sind wieder frei. ...
```

| Abschnitt | Wo er erscheint |
|---|---|
| `## Anfang` | Auf dem Startbildschirm, bevor es losgeht. Am besten 3 Sätze. |
| `## Schluss` | In der Schluss-Szene, wenn alle Freunde frei sind. Am besten 3 Sätze. |

---

## Neues Feld gewünscht?

Wenn dir etwas fehlt (zum Beispiel eine neue Deko-Art oder bewegliche Plattformen), sag Lucas
Bescheid. Neue Felder werden zuerst hier beschrieben und dann eingebaut.

## Wasser (Schwimmen und Tauchen)

```json
"wasser": { "x": 0, "z": -48, "breite": 70, "tiefe": 36, "y": -0.5, "luft": 3 }
```

- Rechteck, in dem Wasser ist (Mitte x/z, Breite, Tiefe), `y` ist die Höhe der Wasseroberfläche.
- Die Ente schwimmt dort an der Oberfläche und kann mit gehaltener Aktionstaste tauchen, so lange `luft` reicht (Sekunden).
  Andere Figuren gehen unter: Schon knapp unter der Oberfläche platscht es, sie tauchen am letzten sicheren Platz wieder auf und verlieren `leben.wasser` Herzen. Eine Figur kann es in content/figuren.json mit `"schwimmt": true/false` ändern.
- Herzen, die über dem Wasser fallen, schwimmen oben.
- Gegner-Art `blechhecht`: wie das Blechhuhn mit `x`, `z`, `bis`, `tempo`, schwimmt aber an der Oberfläche.
  Berührung kostet `leben.hecht` Herzen (Standard 10). Von oben draufspringen besiegt ihn, wer taucht, kommt unter ihm durch.