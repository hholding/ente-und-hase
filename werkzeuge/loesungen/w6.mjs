// Wege zu den 11 Eiern im Flüsterwald (siehe bot.js)
const HOCH = [['figur', 'hase'], ['zu', -16.4, 14], ['feder', -19.4, 14, [-24.6, 13.6, 5]]];
// Die Waldlampe bis auf den Winkel w schwenken (Grad), dann loslassen
// Die Ente hält die Lampe die ganze Zeit fest (nur dann leuchtet sie)
const LAMPE = (w, erst) => [['figur', 'ente'], ...(erst ? [['zu', -36, -2.8, 5], ['lauf', -36, -3.4, { egal: true }], ['aktion']] : []), ['js', `return (async () => { const L = k.dinge.find((d) => d.lampe), e = bot.ein[bot.i]; for (let t = 0; t < 900 && Math.abs(L.winkel - ${w}) > 1; t++) { const a = L.winkel * Math.PI / 180, r = L.winkel < ${w} ? 1 : -1; e.moveX = Math.cos(a) * r; e.moveY = Math.sin(a) * r; bot.tick(); } e.moveX = e.moveY = 0; for (let i = 0; i < 20; i++) bot.tick(); if (Math.abs(L.winkel - ${w}) > 5) throw new Error('Lampe bleibt bei ' + L.winkel); })()`], ['figur', 'hase']];
const PILZ = [130, 151, 172, 193, 214].map((w, i) => ['auf', -36 + Math.sin(w * Math.PI / 180) * 11, -4.6 + Math.cos(w * Math.PI / 180) * 11, [5.6, 6.3, 7, 7.7, 8.4][i]]);
export default {
  wege: {
    1: [['figur', 'hase'], ['zu', 5.8, 27.4], ['auf', 9.4, 27], ['auf', 12.6, 25.4], ['auf', 15.9, 27.4], ['auf', 19, 26], ['auf', 22, 27]],
    2: [...HOCH, ['zu', -28, 18, 5], ['feder', -30, 18.6, [-35, 19, 8.8]], ['feder', -39.6, 17, [-43, 13, 13.4]]],
    3: [['figur', 'hase'], ['zu', 18, -8], ['zu', 24, -4.4, 5], ['zu', 24, -19, 6.5], ['zu', 42, -20, 8]],
    4: [['figur', 'hase'], ['zu', 3.6, 37.4], ['aktion'], ['warte', 1.7], ['zu', -3, -17], ['warte', 0.3]],
    5: [['figur', 'hase'], ['zu', -5.4, -31.4], ['auf', -2.6, -32.4], ['auf', 0.2, -34.2], ['auf', 2.6, -36.4], ['auf', 3, -39.6, 0]],
    6: [['js', "S.app.tausche(S.aktive[bot.i].spieler, 'hund')"], ['zu', -16, 27], ['aktion'], ['warte', 1.4]],
    7: [['js', "S.app.tausche(S.aktive[bot.i].spieler, 'katze')"], ['zu', -5, -23], ['kletter', -5, -26, 6.6], ['zu', 11, -27, 8.2]],
    8: [['figur', 'hase'], ['zu', 9, 41.6], ['zu', 3.4, 9], ['zu', 17.6, 9], ['zu', 32, -6], ['zu', 18.6, -14], ['zu', -18, -15.6], ['zu', -19, 38], ['zu', -16.4, 14], ['feder', -19.4, 14, [-24.6, 13.6, 5]], ['zu', -31, 12, 5]],
    9: [...HOCH, ['zu', -28, -5.4, 5], ['figur', 'ente'], ['zu', -16.4, 14], ['feder', -19.4, 14, [-24.6, 13.6, 5]], ...LAMPE(140, true), PILZ[0], PILZ[1], ...LAMPE(161), PILZ[2], ...LAMPE(182), PILZ[3], ...LAMPE(203), PILZ[4], ['auf', -46.6, -18, 9.8]],
    10: [['figur', 'hase'], ['zu', -23.4, 44.4], ['figur', 'ente'], ['zu', -20, 34], ['zu', -40, 40.6]],
    11: [['figur', 'hase'], ['zu', -11.4, -23.4], ['bisJs', "k.dinge.find((o) => o.rollen).rollen.some((o) => o.t > 0.93)"], ['lauf', -26, -36.8], ['zu', -41, -42, 6.5]],
  },
};
