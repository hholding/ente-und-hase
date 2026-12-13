# Spielidee (Arbeitsstand, Michelle füllt aus)

Stand 13.12.2026. Namen und Freunde unten sind Vorschläge, Michelle entscheidet.
Das große Bild (Story, Gegenspieler, 8 Welten, Gegner, Konzeptbilder) steht in docs/konzeptmappe/.

## Rahmen für heute

Eine kleine Welt, zwei Figuren, drei Mechaniken. Lieber klein und fertig als groß und halb.

- Welt: ein Tal mit Hof, Wiese, Bach und ein paar Plattformen. Ungefähr 60 x 60 Meter.
  Das ist der Mühlenhof: Windmühle, rote Scheune, Gemüsegarten, Teich, Bach mit Holzbrücke.
- Ziel: 5 Freunde aus Käfigen befreien. Sind alle frei, gibt es eine kleine Schluss-Szene.
- Spielzeit: 5 bis 10 Minuten.
- 3 Blechhühner als erste Gegner zum Draufspringen-Lernen (eingebaut, Laufwege in content/level1.json).

## Figuren

| | Ente | Hase |
|---|---|---|
| Name | Emmi (Vorschlag) | Hugo (Vorschlag) |
| Besonderheit | Flattern: Sprungtaste in der Luft nochmal drücken und halten bremst den Fall | Hochsprung: springt deutlich höher |
| Farbe | Gelb, blaues Halstuch, oranger Schnabel und Füße | Weiß, orange Weste, orange Turnschuhe |
| Charakter in einem Satz | Mutig und dickköpfig, sie will ihre goldenen Eier zurück und lässt sich von niemandem aufhalten. | Flink und vorlaut, springt, bevor er denkt, und hat immer einen Spruch parat. |

Solo: Figur am Anfang wählen. Zu zweit: beide gleichzeitig, eine gemeinsame Kamera.

Bild: docs/konzeptmappe/bilder/figuren.jpg (Ente, Hund, Katze, Hase)

## Story in 5 Sätzen

1. Am Mühlenhof liegen die goldenen Eier der Ente, sie speichern Sonnenwärme und halten das Tal seit Generationen sommerlich warm.
2. Professor Rotpelz, ein eitler Fuchs und Erfinder, hasst den Sommer, weil er dann sein prächtiges Winterfell verliert.
3. Er stiehlt die Eier für seinen Frostomat 3000, der aus ihrer Wärme Frost macht und das Tal in ewigen Winter tauchen soll.
4. Die Freunde, die ihn aufhalten wollten, hat er in Käfige gesperrt, und schon kriecht der erste Schnee über die Wiese.
5. Ente und Hase befreien ihre Freunde, und gemeinsam machen sie sich auf den Weg, die Eier zurückzuholen.

## Wer hat die Freunde eingesperrt und warum?

Professor Rotpelz, ein eitler, größenwahnsinniger Fuchs-Erfinder im Laborkittel mit Schutzbrille
(witzig, nicht gruselig, Richtung Doofenshmirtz oder Drakken). Die Freunde haben gesehen, wie er die
goldenen Eier gestohlen hat, und wollten ihn aufhalten. Damit sie ihn nicht verraten, hat er sie
eingesperrt. Seine Helfer: Blechhühner zum Aufziehen.

Bild: docs/konzeptmappe/bilder/fuchs.jpg

## Die 5 Freunde

| Nr. | Tier | Name | Wo steht der Käfig? | Was sagt er oder sie nach der Befreiung? |
|---|---|---|---|---|
| 1 | Hund | Bruno (Vorschlag) | Am Zaun neben dem Start, gleich sichtbar und leicht | "Endlich! Ich hab eure Spur schon die ganze Zeit geschnüffelt!" |
| 2 | Katze | Mila (Vorschlag) | Oben auf dem Scheunendach, nur mit dem Hochsprung des Hasen | "Ich wäre ja selbst rausgeklettert. Wenn ich gewollt hätte." |
| 3 | Frosch | Quentin (Vorschlag) | Auf der kleinen Insel im Teich, nur mit dem Flattern der Ente | "Quaaak! Ohne Wasser fühl ich mich ganz trocken." |
| 4 | Schildkröte | Tilda (Vorschlag) | Im Bach direkt neben der Holzbrücke | "Danke! Ich wäre auch gekommen. Irgendwann." |
| 5 | Eichhörnchen | Flitz (Vorschlag) | Auf der Plattform an der Windmühle | "Der Fuchs hat meine Nüsse eingefroren! Das gibt Rache!" |

Im Spiel (content/figuren.json, dialoge.json): freund1 Bruno, freund2 Mila, freund3 Quentin, freund4 Tilda, freund5 Flitz.
Die Welt ist als Mühlenhof in content/level1.json gebaut. Geprüft per Simulation: Aufs Scheunendach (2,3 m) kommt nur Hugo, auf die Teichinsel (6,5 m Lücke vom Steg) nur Emmi mit Flattern.

Tipp: Mindestens ein Käfig ist nur mit dem Flattern der Ente erreichbar, einer nur mit dem
Hochsprung des Hasen. So lohnt sich der Zwei-Spieler-Modus.

## Tipp-Figur und Hinweistafeln

- **Opa Buddel**, ein alter, kurzsichtiger Maulwurf mit Grubenlampe (wie Professor I. Gidd bei Luigi's Mansion).
  Taucht aus Maulwurfshügeln auf, erklärt Neues und gibt über seine "Buddelfunke" Tipps, wenn man festhängt.
- **Hinweistafeln** aus Holz mit Maulwurfsgesicht: höchstens zwei kurze Zeilen, mit der Aktionstaste lesen.
  Ein paar hat Rotpelz übermalt, mit falschen Tipps in Fuchs-Orange.
- Ablauf, Texte und Tafeln fürs erste Level: docs/konzeptmappe/welten/00-prolog-muehlenhof.md

## Stimmung

- Farbpalette (4 Farben, warm): Sonnengelb #F5C542, Wiesengrün #8BC34A, Himmelblau #7EC8F0, Fuchsorange #E8833A
- Tageszeit: sonniger Spätsommer-Nachmittag. Am Rand der Welt liegt schon Schnee vom Fuchs, der Frost kriecht langsam herein.
- Musik: fröhlich und beschwingt wie bei Super Mario 64, zum Beispiel Ukulele, Akkordeon und Glockenspiel.

Stimmungsbild: docs/konzeptmappe/bilder/hub-muehlenhof.jpg (zeigt die Stimmung, nicht den fertigen Low-Poly-Look)

## Später, nicht heute

Weitere Welten, Gegner, Jahreszeiten, Hof ausbauen, Speichern.
Ausgearbeitet in docs/konzeptmappe/: 8 Welten (Schwerpunkt Wasser und Pflanzen), Gegner, Eier werfen,
goldene Eier sammeln, Hund und Katze als spielbare Figuren.
