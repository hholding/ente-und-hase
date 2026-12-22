// Die Musikstücke, selbst geschrieben, als Noten. klang.js macht daraus Töne (keine Klangdateien).
// Jedes Stück hat zwei Teile (a, b). Ein Teil: Akkorde (einer je Takt) und eine Melodie in Achteln,
// "." = Pause, "-" = Ton klingt weiter, "|" trennt die Takte (nur zum Lesen).
// ablauf: Reihenfolge der Teile. takt: Achtel je Takt (8 = 4/4, 6 = 3/4 oder 6/8). swing: 0 bis 0.33.
// begleitung: siehe klang.js (BEGLEITUNG). melodie: welches Instrument die Melodie spielt, zweite: Unterstimme ab dem zweiten Durchlauf.

export const STUECKE = {
  hof: {
    tempo: 112, takt: 8, melodie: 'glocke', zweite: 'floete', begleitung: 'ukulele', flaeche: 'akkordeon', trommel: 'leicht', ablauf: 'aaba',
    a: ['C C F C G Am F G', 'e5 . g5 . c6 . g5 . | e5 g5 e5 . d5 . c5 . | f5 . a5 . c6 . a5 . | g5 - . e5 c5 - . . | d5 . g5 . b5 . g5 . | c6 b5 a5 . e5 . a5 . | a5 . f5 . g5 . b5 . | c6 - - . g5 e5 c5 .'],
    b: ['F G C Am Dm G C C', 'a5 - c6 a5 f5 - a5 - | b5 - d6 b5 g5 - b5 - | c6 . g5 . e5 . g5 . | a5 - e5 - c5 - . . | d5 e5 f5 . a5 . f5 . | g5 a5 b5 . d6 . b5 . | c6 . e6 . d6 . b5 . | c6 - - - . . . .'],
  },
  w1: { // Sonnenblumenfeld: hell und hüpfend
    tempo: 126, takt: 8, melodie: 'floete', zweite: 'glocke', begleitung: 'ukulele', flaeche: 'akkordeon', trommel: 'polka', ablauf: 'aabab',
    a: ['G G C G Em C D D', 'd5 . g5 . b5 . d6 . | b5 g5 a5 b5 g5 - d5 . | e5 . g5 . c6 . e6 . | d6 - b5 . g5 - . . | e5 . g5 b5 . e6 . b5 | c6 . g5 . e5 g5 c6 . | d6 . a5 . f#5 a5 d6 . | c6 b5 a5 f#5 d5 . . .'],
    b: ['C D G Em C D G G', 'e6 - d6 c6 . g5 c6 . | d6 - c6 a5 . f#5 a5 . | b5 . d6 . g5 . b5 . | e6 - - d6 b5 - g5 . | c6 . e6 . c6 . g5 . | d6 . f#6 . d6 . a5 . | g6 . d6 . b5 . a5 b5 | g5 - - - . . . .'],
  },
  w2: { // Riesen-Gemüsegarten: tapsig, mit Tuba und Holzstäben
    tempo: 104, takt: 8, swing: 0.28, melodie: 'holz', zweite: 'floete', begleitung: 'tuba', flaeche: null, trommel: 'leicht', ablauf: 'aaba',
    a: ['F F Bb F Dm Gm C C', 'c5 . f5 . a5 . . c6 | a5 . f5 . c5 . . . | d5 . f5 . bb5 . . d6 | c6 . a5 . f5 . . . | a5 . a5 g5 f5 . d5 . | bb5 . bb5 a5 g5 . d5 . | e5 . g5 . c6 . bb5 . | g5 . e5 . c5 . . .'],
    b: ['Bb C F Dm Gm C F F', 'd6 . bb5 . f5 . bb5 . | e6 . c6 . g5 . c6 . | f6 . c6 . a5 . c6 . | d6 . a5 . f5 . . . | bb5 a5 g5 . d6 . bb5 . | c6 bb5 a5 . g5 . e5 . | f5 . a5 . c6 . e6 . | f6 - . . f5 . . .'],
  },
  w3: { // Korallenriff: schwebender Walzer
    tempo: 100, takt: 6, melodie: 'glocke', zweite: 'floete', begleitung: 'harfe', flaeche: 'chor', trommel: null, ablauf: 'aabb',
    a: ['D A Bm F#m G D Em A', 'f#5 - - a5 d6 - | c#6 - - a5 e5 - | d6 - - b5 f#5 - | a5 - - f#5 c#5 - | b5 - - g5 d5 - | a5 - - f#5 d5 - | g5 - b5 - e6 - | c#6 - - - . .'],
    b: ['G A F#m Bm Em A D D', 'b5 - d6 - g6 - | e6 - - c#6 a5 - | c#6 - f#6 - e6 - | d6 - - b5 f#5 - | g5 - b5 - d6 - | c#6 - b5 - a5 - | d6 - - - a5 - | f#5 - - - . .'],
  },
  w4: { // Mango-Dschungel: Holzstäbe und Handtrommeln
    tempo: 120, takt: 8, melodie: 'floete', zweite: 'holz', begleitung: 'marimba', flaeche: null, trommel: 'conga', ablauf: 'aabab',
    a: ['Am Am D Am F G Am Am', 'a5 . . c6 . . e6 . | d6 c6 a5 . g5 . a5 . | d6 . . a5 . . f#5 . | a5 g5 e5 . d5 . e5 . | c6 . . a5 . . f5 . | d6 . . b5 . . g5 . | a5 . c6 . b5 . g5 . | a5 - - . . . . .'],
    b: ['Dm Am Dm Am F G C E', 'f6 . e6 . d6 . a5 . | e6 . d6 . c6 . a5 . | f6 . e6 . d6 . a5 . | c6 . a5 . e5 . . . | a5 . c6 . f6 . c6 . | b5 . d6 . g6 . d6 . | e6 . c6 . g5 . c6 . | b5 . g#5 . e5 . . .'],
  },
  w5: { // Piratenbucht: Seemannslied im 6/8-Takt
    tempo: 168, takt: 6, melodie: 'akkordeon', zweite: 'floete', begleitung: 'schunkel', flaeche: null, trommel: 'jig', ablauf: 'aabb',
    a: ['Dm Dm C C Dm F Gm A', 'd5 e5 f5 a5 - f5 | d6 - a5 f5 - . | e5 f5 g5 c6 - g5 | e5 - g5 c5 - . | d5 e5 f5 a5 - d6 | c6 - a5 f5 - a5 | bb5 - g5 d6 - bb5 | a5 - - c#5 e5 a5'],
    b: ['F C Dm Bb F C A Dm', 'c6 - c6 a5 - f5 | g5 - g5 e5 - c5 | f5 - a5 d6 - a5 | bb5 - - f5 - . | c6 - c6 a5 - c6 | e6 - d6 c6 - g5 | a5 - c#6 e6 - c#6 | d6 - - d5 - .'],
  },
  w6: { // Flüsterwald: leise und geheimnisvoll
    tempo: 84, takt: 8, melodie: 'glocke', zweite: 'floete', begleitung: 'harfe', flaeche: 'chor', trommel: null, ablauf: 'aab',
    a: ['Em C Am B Em G Am B', 'e5 . g5 . b5 - . . | c6 . b5 . g5 - . . | a5 . c6 . e6 - d6 c6 | b5 - - - . . . . | e6 . d6 . b5 - . . | d6 . b5 . g5 - . . | a5 . b5 . c6 . a5 . | b5 - d#5 - . . . .'],
    b: ['C D Em Em Am B Em Em', 'g5 . c6 . e6 - . . | f#5 . a5 . d6 - . . | b5 . e6 . g6 - f#6 e6 | b5 - - - . . . . | c6 . a5 . e5 . a5 . | b5 . f#5 . d#5 . f#5 . | e5 - g5 - b5 - . . | e5 - - - . . . .'],
  },
  w7: { // Gipfel-Alm: Ländler mit Akkordeon
    tempo: 156, takt: 6, melodie: 'akkordeon', zweite: 'glocke', begleitung: 'walzer', flaeche: null, trommel: 'schelle', ablauf: 'aabb',
    a: ['A A D A E E A A', 'e5 - a5 - c#6 - | e6 - - c#6 a5 - | f#6 - d6 - a5 - | e6 - - - . . | b5 - e6 - d6 - | b5 - - g#5 e5 - | c#6 - b5 - g#5 - | a5 - - - . .'],
    b: ['D A E A D A E A', 'f#6 - - d6 a5 - | e6 - - c#6 a5 - | d6 - b5 - g#5 - | c#6 - - a5 e5 - | f#5 - a5 - d6 - | c#6 - e6 - a6 - | g#6 - e6 - b5 - | a5 - - - . .'],
  },
  w8: { // Fuchsopolis: Neonstadt
    tempo: 128, takt: 8, melodie: 'neon', zweite: 'glocke', begleitung: 'puls', flaeche: 'chor', trommel: 'beat', ablauf: 'aabab',
    a: ['Cm Cm Ab Bb Cm Eb Fm G', 'c5 . eb5 g5 . c6 . g5 | bb5 g5 eb5 . f5 . g5 . | c6 . ab5 eb5 . ab5 . c6 | d6 . bb5 f5 . bb5 . d6 | eb6 . d6 c6 . g5 . c6 | bb5 . g5 eb5 . g5 . bb5 | ab5 . c6 f6 . eb6 c6 ab5 | g5 . b5 d6 . b5 g5 .'],
    b: ['Ab Bb Cm Cm Fm G Cm Cm', 'eb6 - - c6 ab5 - c6 . | f6 - - d6 bb5 - d6 . | g6 - eb6 . c6 . eb6 . | g5 . c6 . eb6 - . . | f6 . eb6 . c6 . ab5 . | g6 . f6 . d6 . b5 . | c6 eb6 g6 . eb6 . c6 . | c6 . . . . . . .'],
  },
  boss: {
    tempo: 144, takt: 8, melodie: 'neon', zweite: 'glocke', begleitung: 'jagd', flaeche: null, trommel: 'marsch', ablauf: 'aab',
    a: ['Am Am F E Am C F E', 'a5 . c6 a5 . g5 a5 . | a5 . c6 a5 . e6 d6 c6 | a5 . c6 a5 . g5 f5 . | e5 . g#5 b5 . g#5 e5 . | a5 . c6 a5 . e6 c6 a5 | g5 . c6 e6 . c6 g5 . | f5 . a5 c6 . a5 f5 . | e5 g#5 b5 . e6 . . .'],
    b: ['Dm Am Dm Am F G E E', 'd6 - . f6 . d6 a5 . | c6 - . e6 . c6 a5 . | d6 - . f6 . d6 a5 . | e6 . c6 . a5 . . . | f5 . a5 . c6 . f6 . | g5 . b5 . d6 . g6 . | e6 . b5 . g#5 . b5 . | e6 . d6 . b5 . g#5 .'],
  },
  finale: {
    tempo: 152, takt: 8, melodie: 'neon', zweite: 'floete', begleitung: 'jagd', flaeche: 'chor', trommel: 'marsch', ablauf: 'aabb',
    a: ['Cm Ab Bb Cm Fm Cm G G', 'g5 . c6 . eb6 - d6 c6 | c6 . ab5 . eb6 - c6 . | d6 . bb5 . f6 - d6 . | eb6 - c6 - g5 - . . | ab5 . c6 . f6 - eb6 c6 | g5 . c6 . eb6 - c6 g5 | b5 . d6 . g6 - f6 d6 | b5 - g5 - . . . .'],
    b: ['Ab Bb Eb Cm Ab Bb C C', 'c6 - eb6 - ab6 - g6 eb6 | d6 - f6 - bb6 - ab6 f6 | g6 - eb6 - bb5 - eb6 - | g6 - - - c6 - . . | ab5 c6 eb6 . ab6 . eb6 c6 | bb5 d6 f6 . bb6 . f6 d6 | e6 - g6 - c7 - g6 - | e6 - c6 - . . . .'],
  },
  abspann: { // das Thema vom Hof, ruhig und warm
    tempo: 88, takt: 8, melodie: 'floete', zweite: 'glocke', begleitung: 'harfe', flaeche: 'akkordeon', trommel: 'leicht', ablauf: 'aabac',
    a: ['C Em F C Dm Am F G', 'e5 - g5 - c6 - b5 g5 | g5 - - e5 b4 - e5 - | a5 - f5 - c6 - a5 - | g5 - - - e5 - . . | f5 - a5 - d6 - c6 a5 | c6 - - a5 e5 - a5 - | a5 - c6 - f5 - a5 - | g5 - - - b5 - . .'],
    b: ['F G Em Am Dm G C C7', 'a5 - c6 - f6 - e6 c6 | b5 - d6 - g6 - f6 d6 | e6 - - b5 g5 - b5 - | c6 - - - a5 - . . | f5 - a5 - d6 - f6 - | e6 - d6 - b5 - g5 - | c6 - - - e6 - - - | c6 - - - . . . .'],
    c: ['F Fm C Am Dm G C C', 'a5 - c6 - f6 - - - | ab5 - c6 - f6 - eb6 - | e6 - g6 - c6 - e6 - | c6 - a5 - e5 - . . | d5 - f5 - a5 - d6 - | b5 - d6 - g5 - b5 - | c6 - - - - - - - | . . . . . . . .'],
  },
};
