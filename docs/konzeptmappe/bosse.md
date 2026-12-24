# Die Bosse: ein Kampf pro Welt

Stand: 13.12.2026. Der **Kikeriki-Kaiser ist als erster Boss eingebaut** (Test-Arena: Spiel-Link mit ?level=boss1).
Die anderen sind noch Konzept.
Jeder Kampf findet am Frostturm der Welt statt. Wer gewinnt, bekommt das goldene Ei der Welt zurück.

## Regeln für alle Bosse

- **Herzen:** Ente und Hase haben je 50 Herzen (wie bei Luigi's Mansion 3, nur kleiner). Ein normaler Treffer kostet 10, ein schwerer 15, Wasser oder Abgrund 5.
- **Nachschub:** In jeder Phase fallen Herzen: aus besiegten Helfern (Blechküken, Frostlinge) und aus Kisten am Rand der Arena. Ein Herz gibt 10 zurück.
- **Ohnmacht:** Bei 0 Herzen startet die Figur am Eingang der Arena, mit vollen Herzen. Der Boss behält seinen Schaden. Zu zweit hilft der andere weiter, allein beginnt nur die aktuelle Phase neu.
- **Drei Phasen:** Jeder Boss braucht 3 Treffer. Nach jedem Treffer wird er schneller und bekommt einen neuen Angriff. Ein Balken oben zeigt, wie viel er noch aushält.
- **Ente und Hase zusammen:** In jedem Kampf gibt es einen Teil, den die Ente besser kann (flattern, schwimmen, werfen) und einen für den Hasen (hoch springen, schnell laufen). Allein geht es auch, nur langsamer.
- **Warnung vor jedem Angriff:** Der Boss blinkt, zittert oder kräht vorher. Kinder sollen jeden Treffer kommen sehen.

## Zeichensprache (seit 24.12.2026)

Alle Bosse sprechen dieselbe Sprache, damit man sie nur einmal lernen muss:

| Farbe | Bedeutung |
|---|---|
| Rot | weg da |
| Gelb | hüpfen |
| Rosa | ducken |
| Leuchtgrün (Ring, der sich dreht, dazu drei leise Glockentöne) | hier ist die Schwachstelle. Was man darauf werfen soll, leuchtet genauso |

- Leuchtgrün gibt es bei keiner Warnung. Es kommt aus einer Stelle: `SIGNAL` und `leuchte()` in src/game/boss/basis.js.
- **Runde 1 ist zum Lernen:** ein Angriff, langes Zeitfenster.
- **Zwei verpasste Gelegenheiten:** Das Zeichen wird größer und bekommt eine Lichtsäule, das Fenster wird länger. **Nach der dritten** hilft Opa Buddel mit einem Satz.
- Auf der Tafel am Eingang steht bei Boss 1 bis 3 ein Rätsel, keine Anleitung.

| Boss | Was zeigt die Schwachstelle? |
|---|---|
| 1 Kikeriki | Der Schnabel steckt fest, der Aufziehschlüssel wackelt und leuchtet |
| 2 Käfer | Seine Rennbahn ist vorher rot zu sehen, der Kürbis darauf wackelt und leuchtet. Danach leuchtet der Bauch |
| 3 Krake | Die offene Düse und die warmen Eier leuchten gleich |
| 4 Affe | Die offene Brustklappe und die nächste Mango leuchten gleich |
| 5 Pelikan | Das lockere Tau schwingt, knarrt und leuchtet |
| 6 Uhu | Eine Schraube leuchtet, solange sie im Schatten liegt |
| 7 Yeti | Die Glocke ohne Eis schwingt und klingt leise, danach leuchtet sein Kopf |
| 8 Rotpelz | Der Kessel klappert, dann leuchtet die Klappe, zuletzt Hebel und Klappe |

### Ab Runde 2 schwerer, mit einem neuen Kniff

| Boss | Kniff |
|---|---|
| 1 Kikeriki | Runde 2: Er täuscht erst einen Lauf an. Runde 3: Er rennt zweimal, erst nach dem zweiten Mal steckt er fest |
| 2 Käfer | Runde 3: Er rast zweimal hintereinander, nur noch zwei Kürbisse stehen |
| 3 Krake | Ab Runde 2 schlagen Arme links und rechts zugleich ein (stehen bleiben). Runde 3: Die offene Düse dreht sich langsam weg |
| 4 Affe | Runde 3: Die Klappe geht im Trommeltakt auf und zu |
| 5 Pelikan | Runde 3: Beim Tauziehen rollt einmal ein Fass ins Wasser (nur 5 Herzen) |
| 6 Uhu | Nach jedem Treffer versinkt ein Pilz, hinter dem man sich verstecken konnte |
| 7 Yeti | Runde 3: Auch in seiner Pause rollen einzelne Schneebälle |
| 8 Rotpelz | Schmalere Lücken in den Schneereihen, der Laser wechselt öfter die Richtung |

Nach drei Ohnmachten am selben Boss wird er unauffällig leichter: Fenster und Warnungen sind länger, er ist langsamer. Das gilt, bis er besiegt ist
oder das Spiel neu geladen wird.

## 1. Kikeriki-Kaiser (Sonnenblumenfeld)

Ein riesiger Blechhahn mit Krone und Aufziehschlüssel auf dem Rücken. Die Arena ist ein runder Hof aus Heuballen.

- **Angriff 1, Kräh-Welle:** Er reckt den Hals und kräht, ein Ring aus Schall rollt über den Boden. Drüberspringen. Treffer: 10 Herzen.
- **Angriff 2, Pick-Sturm:** Er rennt quer durch die Arena und pickt. Ausweichen hinter die Heuballen.
- **So besiegt man ihn:** Nach dem Pick-Sturm steckt sein Schnabel im Boden fest. Dann auf den Kopf stampfen, der Aufziehschlüssel dreht sich rückwärts.
- **Phase 2:** Zwei Kräh-Wellen hintereinander, dazu laufen 3 Blechküken herum (lassen Herzen fallen).
- **Phase 3:** Drei Wellen schnell hintereinander, er rennt noch schneller.
- **Eingebaut (13.12.):** Krähen, Pick-Sturm, Feststecken in Heuballen, 3 Phasen, Herzen aus der Krone, goldenes Ei. Die Blechküken laufen als 2 Blechhühner am Rand. Hohe Wellen zum Ducken fehlen noch (es gibt noch kein Ducken).
- **Ente/Hase:** Der Hase kann über hohe Wellen springen. Die Ente flattert über zwei Wellen auf einmal.
- **Technik:** Baut auf dem Blechhuhn auf (Laufweg, Stampfen, Zurückschubsen). Neu sind nur der Wellenring und der Balken. Das ist der leichteste Boss zum Einbauen.

## 2. Kartoffelkäfer-Panzer (Riesen-Gemüsegarten)

Ein Käfer aus Blech mit einem Kartoffelrohr auf dem Rücken. Die Arena ist ein Beet mit Riesenkürbissen.

- **Angriff 1, Kartoffelschuss:** Kartoffeln fliegen in hohem Bogen. Ein Schatten zeigt, wo sie landen. Treffer: 10.
- **Angriff 2, Rammen:** Er rast geradeaus und bleibt an einem Kürbis hängen.
- **So besiegt man ihn:** Wenn er feststeckt, liegt er kurz auf dem Rücken. Auf den Bauch stampfen.
- **Phase 2:** Drei Kartoffeln auf einmal. **Phase 3:** Die Kürbisse platzen nacheinander, man muss ihn gegen die letzten lenken.
- **Ente/Hase:** Der Hase lockt ihn mit Tempo an, die Ente steht neben dem Kürbis bereit.

## 3. Mecha-Krake (Korallenriff)

Acht Blecharme, in der Mitte eine Frost-Düse, die das Wasser zu Eis macht. Die Arena ist ein Ring aus Korallen mit Wasser in der Mitte.

- **Angriff 1, Arm-Klatscher:** Ein Arm hebt sich und schlägt auf den Ring. Treffer: 15.
- **Angriff 2, Eisstrahl:** Das Wasser friert zu Eisschollen. Wer im Wasser bleibt, rutscht zurück.
- **So besiegt man ihn:** Nach dem Eisstrahl ist die Düse offen. Ein Ei hineinwerfen (die Eier wärmen, siehe 00-roter-faden.md).
- **Phase 2 und 3:** Mehr Arme gleichzeitig, die Eisschollen treiben.
- **Ente/Hase:** Die Ente taucht und holt die Eier vom Grund, der Hase wirft von den Korallen.
- **Voraussetzung:** Eier werfen gibt es im Spiel noch nicht.

## 4. Affenkönig-Automat (Mango-Dschungel)

Ein Roboteraffe auf einem Thron hoch in den Bäumen. Die Arena sind schwankende Plattformen an Lianen.

- **Angriff 1, Mango-Regen:** Mangos fallen von oben, Schatten zeigen die Stelle. Treffer: 10.
- **Angriff 2, Lianenschwung:** Er schwingt quer durch die Arena und wirft eine Plattform um.
- **So besiegt man ihn:** Die Mangos bleiben kurz liegen. Zurückwerfen, wenn er sich auf dem Thron die Brust trommelt.
- **Phase 2:** Mangos prallen ab. **Phase 3:** Die Plattformen bewegen sich.
- **Ente/Hase:** Der Hase springt zu den hohen Plattformen und wirft von oben, die Ente sammelt unten die Mangos.

## 5. Kapitän Pelikan (Piratenbucht)

Rotpelz' alter Freund, eigentlich gutmütig. Er steht am Steuer seines Schiffs. Die Arena ist das Deck.

- **Angriff 1, Möhrenrakete:** Raketen fliegen in einer Linie übers Deck. Treffer: 10.
- **Angriff 2, Schnabel-Schaufel:** Er schaufelt Wasser aufs Deck, es wird rutschig.
- **So besiegt man ihn:** Die drei Segel losmachen (Aktionstaste an den Seilen). Bei jedem Segel kippt das Schiff, und er purzelt.
- **Besonderheit:** Er wird nicht "besiegt". Nach dem dritten Segel lacht er und gibt die Eier freiwillig her. Es ist der freundlichste Kampf.
- **Ente/Hase:** Ein Seil hängt am Mast, da kommt nur der Hase hin. Ein Seil hängt über dem Wasser, nur die Ente.

## 6. Uhu-Wächter (Flüsterwald)

Ein riesiger Blech-Uhu, der den Kopf ganz herum dreht. Ein Kampf ohne Kampf: Man schleicht.

- **Angriff, Suchlicht:** Seine Augen leuchten als Lichtkegel. Wer drin steht, wird zurückgepustet. Treffer: 10.
- **So besiegt man ihn:** Im Rücken des Uhus drei Schrauben an seinem Sockel lösen (Aktionstaste), dann wackelt er und fällt um.
- **Phase 2:** Er dreht sich schneller. **Phase 3:** Zwei Lichtkegel und Laub, das raschelt, wenn man rennt.
- **Ente/Hase:** Einer lenkt ab (vor dem Licht winken, dann verstecken), der andere schraubt.

## 7. Frost-Yeti (Gipfel-Alm)

Ein Roboter-Yeti auf einem verschneiten Gipfel. Die Arena ist eine schräge Bergwiese.

- **Angriff 1, Lawine:** Schneebälle rollen den Hang herunter und werden immer größer. Ausweichen in die Nischen. Treffer: 15.
- **Angriff 2, Bodenstampfer:** Er springt, der Boden friert kurz. Springen, damit man nicht festfriert.
- **So besiegt man ihn:** Auf dem Gipfel liegen Glocken. Läuten (Aktionstaste), der Yeti hält sich die Ohren zu. Dann auf seinen Kopf stampfen.
- **Phase 2 und 3:** Mehr und schnellere Lawinen, die Glocken hängen höher.
- **Ente/Hase:** Der Hase springt zu den Glocken, die Ente flattert über die Lawinen.

## 8. Professor Rotpelz im Frostomat 3000 (Fuchsopolis, Finale)

Rotpelz sitzt oben im Frostomat. Die Arena ist das Dach seines Turms.

- **Phase 1, Schneekanone:** Schneebälle in Reihen. Wenn die Kanone überhitzt, auf den Deckel stampfen.
- **Phase 2, Frostlinge:** Kleine Eiswesen kommen in Wellen. Besiegte Frostlinge lassen viele Herzen fallen. Danach öffnet sich die Wärmeklappe kurz.
- **Phase 3, Laser:** Ein Strahl dreht sich über das Dach, drüberspringen. Treffer: 15. Eier in die Wärmeklappe werfen.
- **Ende:** Mitten in Phase 3 hört Hugo auf zu springen und entschuldigt sich (siehe 08-fuchsopolis.md). Danach braucht es nur noch einen Wurf: Die Maschine überhitzt und platzt.
- **Ente/Hase:** Beide Figuren gemeinsam, in jeder Phase muss jeder einen Teil machen.

## Reihenfolge zum Einbauen

| Boss | Braucht neu im Spiel | Aufwand |
|---|---|---|
| Kikeriki-Kaiser | Wellenring, Lebensbalken | klein, alles andere gibt es schon |
| Kartoffelkäfer-Panzer | fliegende Geschosse mit Schatten | mittel |
| Kapitän Pelikan | Seile mit Aktionstaste, kippendes Deck | mittel |
| Uhu-Wächter | Lichtkegel, Schrauben | mittel |
| Frost-Yeti | rollende Kugeln am Hang | mittel |
| Affenkönig-Automat | Werfen, bewegte Plattformen | groß |
| Mecha-Krake | Werfen, Tauchen | groß |
| Rotpelz | alles zusammen | groß |

Vorschlag: zuerst den Kikeriki-Kaiser als Test in einer eigenen kleinen Arena bauen.
