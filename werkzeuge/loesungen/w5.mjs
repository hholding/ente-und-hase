// Wege zu den 11 Eiern der Piratenbucht. Fässer schwimmen und sind für die Wegsuche "unsicher": Sprünge stehen einzeln da.
const F = (l, o = {}) => l.map(([x, z]) => ['auf', x, z, undefined, o]);
const MITTE = [['figur', 'hase'], ['zu', 0, 25.4], ['auf', 0, 22.6], ['auf', 0.6, 18.8], ['auf', 0, 14.6]];
const SCHATZ = [['figur', 'hase'], ['zu', 11.4, 41.2], ['auf', 16.6, 41], ['auf', 20.2, 39.4], ['auf', 24.4, 38]];
// Den Ausleger immer in seine Drehrichtung schieben, bis er am Ende ist
const KRAN = ['js', "return (async () => { const K = k.dinge.find((d) => d.kran), e = bot.ein[bot.i]; for (let t = 0; t < 1200 && K.fahrt < 1; t++) { e.moveX = Math.cos(K.ort[3]); e.moveY = Math.sin(K.ort[3]); bot.tick(); } e.moveX = e.moveY = 0; if (K.fahrt < 1) throw new Error('Kran bleibt bei ' + K.fahrt); })()"];
export default {
  wege: {
    1: [['figur', 'hase'], ['zu', -13, 41.6], ['auf', -16.6, 41.4], ['auf', -20.6, 40], ['mit', { typ: 'schwimmfass', nr: 4 }, [-26, 34.2], { ab: 4.4, hoch: 3, nah: 1 }], ['auf', -31, 32]],
    2: [...MITTE, ['zu', 19, 2], ['auf', 22.4, 2], ['auf', 25.9, 2.8], ['auf', 29.4, 2.4], ['auf', 33.4, 3], ['zu', 42.6, 7.1, 13.2]],
    3: [...MITTE, ['zu', 6, -4.4], ['auf', 7, -8], ['auf', 7.8, -11.5], ['auf', 8.4, -15], ['auf', 9.2, -18.6], ['zu', 18, -19.5], ['auf', 20.9, -19.5], ['auf', 23.6, -19.5], ['zu', 33, -19.5], ['zu', 39, -23]],
    4: [...MITTE, ['zu', 6, -4.4], ['auf', 7, -8], ['auf', 7.8, -11.5], ['auf', 8.4, -15], ['auf', 9.2, -18.6], ['zu', 18, -19.5], ['auf', 20.9, -19.5], ['auf', 23.6, -19.5], ['zu', 25, -28.6, 3.2], ['zu', 30.4, -33, 3.2], ['kletter', 28.6, -33, 17]],
    5: [...MITTE, ['zu', -9.4, -5.4], ['hole'], ['auf', -13, -8.6], ['figur', 'ente'], ['lauf', -14.6, -10.6, { egal: true }], ['aktion'], ['lauf', -24, -20], ['lauf', -29.4, -27.4, { egal: true }], ['aktion'], ['figur', 'hase'], ['auf', -31.4, -29.8], ['zu', -34, -31], ['auf', -34, -34, 4.2]],
    6: [...SCHATZ, ['zu', 31, 31.6], ['hole'], ['zu', 32.6, 34.4, 1.75], ['figur', 'ente'], ['zu', 34.2, 30], ['aktion'], KRAN, ['halt', { jump: true }, 0.2], ['figur', 'hase'], ['auf', 45.6, 23.2, 8]],
    7: [...SCHATZ, ['js', "S.app.tausche(S.aktive[bot.i].spieler, 'hund')"], ['zu', 38.5, 38.6], ['aktion'], ['warte', 1.4], ['zu', 34.6, 37.6]],
    8: [['zu', 7.4, 43], ['zu', 31, 36], ['zu', 37.4, -1.6], ['zu', 0, 26.6], ['zu', -33, 28.6], ['zu', -4, 6.6], ['zu', 17, -19.5], ['zu', -10.6, -38.6], ['zu', 2, -7], ['zu', 0, 8]],
    9: [...MITTE, ['zu', -7.4, 4.6], ['lauf', -7.4, 4.1], ['aktion'], ['warte', 5], ['zu', -37, -2, 9], ['kletter', -39, -3.4, 13.6]],
    10: [['tauch', -20, 21, -5], ['ei', 10, { tauch: true }]],
    11: [['zu', 9.4, 38.4], ['aktion'], ...[[13.6, 29.6], [20.6, 27], [23.6, 20.4], [19, 14.4], [12.6, 18.6], [7, 25]].map(([x, z]) => ['lauf', x, z, { nah: 0.7, sanft: false }]), ['zu', 6, 37]],
  },
};
