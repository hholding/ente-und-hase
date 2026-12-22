// Wege im Mango-Dschungel (siehe bot.js)
const SCHEIBEN = [['zu', -6.4, -15.4], ['triff', -10.2, -15.4, 'k1'], ['zu', -7.4, -6.4], ['triff', -6.4, -2.3, 'k2'], ['zu', 6.4, -5.8], ['triff', 10.2, -5.8, 'k3'], ['bis', 'mila', 3]];
// Wartet, bis eine Kastanie auf dieser Bahn gerade vorbei ist
const NACH = (bahn, von, bis) => `k.dinge.filter((o) => o.rollen)[${bahn}].rollen.some((o) => o.t > ${von} && o.t < ${bis})`;
export default {
  wege: {
    1: [['figur', 'hase'], ['zu', 28, 21.6], ['greif', { typ: 'liane' }, [28, 9, 1.6]], ['zu', 28.6, 9, 1.6], ['greif', { typ: 'liane', nr: 1 }, [40.8, 9, 2.4]]],
    2: [['figur', 'hase'], ['zu', 0, -31.9, 11.6]],
    3: [['zu', 16.6, 40.6], ['bisJs', NACH(0, 0.93, 0.99)], ['lauf', 18.4, 38.4], ['lauf', 28.6, 38.4], ['lauf', 29, 41.4], ['bisJs', NACH(0, 0.62, 0.7)], ['lauf', 29.2, 38.4], ['lauf', 41, 38]],
    4: [['zu', 19, -7], ['figur', 'hase'], ['zu', 20.4, -12], ['mit', { typ: 'plattform' }, [23.7, -12, 9.6]], ['zu', 27.4, -12.6, 9.6], ['figur', 'ente'], ['zu', 18.8, -16], ['mit', { typ: 'plattform', nr: 1 }, [16.6, -17.4, 11.6]], ['ei', 4]],
    5: [['zu', -22.4, -8], ['auf', -22.2, -5.6], ['figur', 'hase'], ['zu', -18.4, -8], ['auf', -18.5, -5.6], ['warte', 1.4], ['stampf', -18.5, -5.6], ['figur', 'ente'], ['auf', -25, -5.6, 8, { sofort: false }]],
    6: SCHEIBEN,
    7: [...SCHEIBEN, ['js', "S.app.tausche(S.aktive[bot.i].spieler, 'katze')"], ['zu', 32, -24.8], ['kletter', 32, -27, 8.4], ['zu', 32, -30.6, 8.4], ['kletter', 32, -33, 14.4], ['zu', 34, -34.4, 14.4], ['kletter', 38, -34.4, 19]],
    8: [['figur', 'hase'], ['zu', -25, 19.4], ['auf', -26, 14.6, 0.7], ['auf', -29.4, 13, 1], ['auf', -32.8, 11, 1.3], ['auf', -36.2, 9.4, 1.6], ['auf', -39.8, 9.6, 1.8], ['auf', -44, 10.4, 1.8]],
    9: [['figur', 'hase'], ['zu', -9, 27], ['zu', 8.6, 35.4], ['zu', 20, 24], ['zu', 38, 27], ['zu', -20.6, 22.4], ['zu', -14.6, 2.4], ['zu', 19.6, -1.4], ['zu', -36, -8], ['warte', 0.5]],
    10: [['zu', 44, 9]],
    11: [['figur', 'hase'], ['zu', -20.6, 35.6], ['feder', -19.4, 34, [-22.8, 34, 5]], ['zu', -25.6, 37, 6.6], ['feder', -26, 38.7, [-29, 37.5, 11.8]]],
  },
};
