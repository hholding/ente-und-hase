// Wege im Mühlenhof: je Ei die Schritte bis davor, das Ei selbst holt der Bot (siehe bot.js)
export default {
  bosse: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8'],
  wege: {
    1: [['figur', 'hase']],
    2: [['figur', 'hase'], ['zu', 32, -6.8], ['kletter', 32, -10, 6]],
    3: [['figur', 'hase']],
    4: [['tauch', -1.5, -25.5, -2.6]],
    5: [['tauch', 11.6, -21, -1.7], ['ei', 5, { tauch: true }]],
    6: [], 7: [['figur', 'hase']], 8: [['figur', 'hase'], ['zu', 6, 7, 3.4]], 12: [], 20: [['figur', 'hase']], 22: [['figur', 'hase']],
    11: [['figur', 'hase'], ['js', "S.app.tausche(S.aktive[bot.i].spieler, 'katze')"], ['zu', -15, 30.4], ['kletter', -15, 28, 6.8]],
    9: [['js', "S.app.tausche(S.aktive[bot.i].spieler, 'hund')"], ['zu', -9, 30.4], ['aktion'], ['warte', 1.2]],
    10: [['js', "S.app.tausche(S.aktive[bot.i].spieler, 'hund')"], ['zu', 31.4, 31], ['aktion'], ['warte', 1.2]],
    17: [['figur', 'hase'], ['zu', -31.6, 14.4], ['hole'], ['huckepack'], ['abspringen', -33.6, 14.4]],
    18: [['zu', -30, 26.6], ['figur', 'hase'], ['zu', -30, 13.6], ['warte', 0.5]],
    19: [['zu', -2.5, -28], ['mit', { typ: 'plattform' }, [-2.5, -33, 3.6]]],
    21: [['zu', 31.5, 8], ['figur', 'hase'], ['zu', 27.4, 8], ['auf', 27.7, 5.6], ['warte', 0.4], ['figur', 'ente'], ['auf', 31.5, 5.6], ['warte', 1.4], ['figur', 'hase'], ['zu', 27.4, 8], ['auf', 27.7, 5.6], ['warte', 1.6], ['stampf', 27.7, 5.6], ['figur', 'ente'], ['warte', 1]],
    13: [['figur', 'hase'], ['zu', -3.4, -6.4], ['aktion'], ['zu', -8, -1.6], ['zu', -13, -2.4], ['zu', -19, -6], ['zu', -14, 6], ['zu', -7, 13], ['zu', 0, 17], ['zu', 7, 13.6], ['zu', 9, 3], ['zu', 3, -5], ['warte', 1]],
    14: [['zu', 13.8, 20.2], ['zu', 6.4, 24], ['zu', 15.6, 28.6], ['zu', 21.4, 29.6], ['zu', 31.4, 25.4], ['zu', 21, 21], ['zu', 28.6, 14.4], ['zu', 9.6, 16.2], ['warte', 0.5]],
    15: [['zu', 30, 1], ['wurf', 33.4, 1.5], ['zu', 21, -17.6], ['wurf', 20.6, -14.2], ['zu', 28, -15], ['wurf', 28, -11.6]],
    16: [['zu', 20.4, 23.4], ['auf', 20.4, 25.4], ['stampf', 20.4, 25.4]],
  },
};
