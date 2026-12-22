// Wege im Riesen-Gemüsegarten (siehe bot.js)
const HAEHNE = [['zu', 14, 15.6], ['aktion'], ['zu', -34, 5.8], ['aktion'], ['zu', 41, -10.4], ['aktion'], ['warte', 1.5]];
export default {
  wege: {
    1: [], 2: [],
    3: [['figur', 'hase'], ...HAEHNE],
    4: [['figur', 'hase'], ['zu', 5, 27.4], ['aktion'], ['zu', 12, 30], ['zu', 16.6, 38], ['zu', 7, 41], ['zu', -7, 41], ['zu', -15, 40], ['zu', -26, 37], ['zu', -25.6, 28], ['zu', -13, 22], ['zu', -4, 18], ['warte', 0.5]],
    5: [['zu', -21.4, -14], ['figur', 'hase'], ['zu', -4.6, -14], ['warte', 0.4], ['ei', 5]],
    6: [['figur', 'hase'], ['zu', 21, 38.2], ['hole'], ['huckepack'], ['abspringen', 21, 34]],
    7: [['js', "S.app.tausche(S.aktive[bot.i].spieler, 'hund')"], ['zu', 12, -16.2], ['aktion'], ['warte', 1.2]],
    8: [['draufspringen', 'schnecken'], ['warte', 0.5]],
    9: HAEHNE,
    10: [['zu', -37, -17.8], ['halt', { duck: true, moveY: 1 }, 5], ['ei', 10]],
    11: [['zu', -26, -35.8], ['aktion'], ['zu', -4.6, -29.6], ['warte', 0.5]],
  },
};
