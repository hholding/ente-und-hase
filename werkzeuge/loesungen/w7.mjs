// Wege zu den 11 Eiern auf der Gipfel-Alm (siehe bot.js)
const TAUSCH = (wer) => ['js', `S.app.tausche(S.aktive[bot.i].spieler, '${wer}')`];
// Den Schneeballhang am Rand hinauf, die Bälle rollen in der Mitte
const HANG = [['zu', 33, 4], ['zu', 44.4, -9.4, 4], ['lauf', 44.7, -11.5], ['lauf', 40.1, -27.6], ['zu', 36, -31, 8.5]];
export default {
  wege: {
    1: [['zu', 12, 0.4], ['halt', { duck: true, moveY: 1 }, 4], ['ei', 1]],
    2: [['figur', 'hase'], ['zu', -21, 26.6], ['zu', -36, 20, 3], ['zu', -38, 2, 9], ['zu', -42, -11, 15.2], ['lauf', -43, -7.4, { egal: true }], ['warte', 9]],
    3: [['figur', 'hase'], ['zu', -21, 26.6], ['zu', -36, 20, 3], ['zu', -38, 2, 9], ['zu', -28, -16, 9], ['zu', -5, -16], ['zu', 17, -16, 10]],
    4: [['figur', 'hase'], ...HANG, ['zu', 40, -37.8, 15], ['kletter', 40, -41, 24], ['zu', 41, -41.6, 24]],
    5: [['figur', 'hase'], ['zu', 17.6, 35.4, 1.9], ['lauf', 20.2, 35.6], ['figur', 'ente'], ['zu', 12, 38.6], ['figur', 'hase'], ['bisJs', "k.dinge.find((d) => d.seilbahn).fahrt >= 1"], ['auf', 46.6, 29.4, 14]],
    6: [['figur', 'hase'], ['zu', 21, -35.6], ['figur', 'ente'], ['zu', -9, -32.6], ['lauf', -9.3, -33.8, { nah: 0.15 }], ['aktion'], ['figur', 'hase'], ['aktion'], ['warte', 1.4], ['figur', 'ente'], ['zu', -9, -42]],
    7: [TAUSCH('hund'), ['zu', 47.6, -8.4], ['aktion'], ['warte', 1.4]],
    8: [TAUSCH('katze'), ['zu', -9.8, 43], ['kletter', -13, 43, 8.5]],
    9: [['figur', 'hase'], ['zu', -13, 21], ['zu', -22.6, 25.4], ['zu', 26, 24], ['zu', 24, -2], ['zu', 3, -34], ['zu', 24, -2], ...HANG, ['zu', -21, 26.6], ['zu', -36, 20, 3], ['zu', -31, -1], ['zu', 0, -16, 9]],
    10: [['figur', 'hase'], ['zu', 5.6, 25.6], ['aktion'], ...[[6.6, 19], [12, 13.4], [7.4, 5.4], [-3, 4.6], [-11.6, 8.6], [-11.4, 15.6], [-3, 19.6]].map(([x, z]) => ['lauf', x, z, { nah: 1, sanft: false }])],
    11: [['figur', 'hase'], ['zu', 47, 2], ['aktion'], ['zu', 9.2, 39.9], ['warte', 0.5]],
  },
};
