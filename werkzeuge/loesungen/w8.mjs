// Wege zu den 11 Eiern in Fuchsopolis (siehe bot.js)
const TAUSCH = (wer) => ['js', `S.app.tausche(S.aktive[bot.i].spieler, '${wer}')`];
const PLATZ = [['zu', 0, 38], ['zu', 0, 26]], WEST = [...PLATZ, ['zu', -11.4, 16], ['auf', -15.4, 16, 0.6], ['lauf', -20.2, 16, { sanft: false, nah: 0.5 }], ['auf', -25, 16, 1.6], ['lauf', -30.4, 16, { sanft: false, nah: 0.5 }], ['auf', -34, 16, 2.4]];
const OST = [...PLATZ, ['zu', 12, 14], ['zu', 21.4, 14], ['zu', 26, 5.4], ['zu', 26, 3]];
// Drohne mit dem Stick zu (x, z) fliegen
const FLIEG = (x, z) => ['js', `return (async () => { const D = k.dinge.find((d) => d.drohne), e = bot.ein[bot.i]; for (let t = 0; t < 1500; t++) { const dx = ${x} - D.ort.x, dz = ${z} - D.ort.z, l = Math.hypot(dx, dz); if (l < 0.5) break; e.moveX = dx / l; e.moveY = -dz / l; const o = bot.ein.length > 1 && S.aktive.length > 1 ? bot.ein[1 - bot.i] : null; if (o) { o.jump = false; const h = S.aktive[1 - bot.i].spieler, nah = k.dinge.filter((q) => q.laserArme).some((q) => q.kommt(h.body)); if (nah && h.body.grounded) { o.jump = true; o.jumpDruck = true; } } bot.tick(); } e.moveX = e.moveY = 0; for (let i = 0; i < 30; i++) bot.tick(); })()`];
export default {
  wege: {
    1: [['figur', 'hase'], ...WEST],
    2: [['figur', 'hase'], ...PLATZ, ['zu', 0, 6], ['zu', 9.4, -10], ['zu', 6, -21.4], ['zu', 0, -22.4], ['laser', 0, -41, [0, -22.4]], ['zu', -3.4, -43.2]],
    3: [['figur', 'hase'], ...PLATZ, ['zu', 0, 6], ['zu', 9.4, -10], ['zu', 6, -21.4], ['zu', 0, -22.4], ['laser', 0, -41, [0, -22.4]], ['zu', -3.4, -43.2], ['zu', 5.8, -46], ['kette', [['mit', { typ: 'plattform' }, [9.4, -46, 4.4], { ab: 4.8 }], ['mit', { typ: 'plattform', nr: 1 }, [13.4, -46, 8], { ab: 4.8 }], ['mit', { typ: 'plattform', nr: 2 }, [16.8, -44.4, 11], { ab: 4.8 }], ['auf', 21, -46, 11]], 5.8, -46]],
    4: [['figur', 'ente'], ...PLATZ, ['zu', 12, 14], ['zu', 21, 14], ['tauch', 34, 17, -4], ['ei', 4, { tauch: true }]],
    5: [['figur', 'hase'], ...OST, ['hole'], ['figur', 'ente'], ['zu', 34, 3], ['zu', 34, -5], ['figur', 'hase'], ['zu', 26, -10.6], ['figur', 'ente'], ['zu', 34, -16], ['figur', 'hase'], ['zu', 26, -22], ['figur', 'ente'], ['zu', 34, -28]],
    6: [['figur', 'hase'], ['zu', 7, 44], ['zu', 21.6, 45], ['hole'], ['figur', 'ente'], ['zu', 21, 42.4], ['figur', 'hase'], ['auf', 26, 44], ['figur', 'ente'], ['aktion'], FLIEG(38, 48.6), FLIEG(45.4, 50), ['halt', { jump: true }, 0.2], ['figur', 'hase'], ['auf', 49, 50, 0.6]],
    7: [['zu', -8, 43], TAUSCH('hund'), ['zu', -18.4, 44.4], ['aktion'], ['warte', 2.6], ['zu', -20, 42.6], ['auf', -24, 42.4, 1.2], ['auf', -29, 41, 2.4], ['auf', -34, 39, 3.6], ['auf', -39, 36.4, 4.4], ['auf', -42.6, 33.6, 5]],
    8: [['figur', 'hase'], ...WEST, ['zu', -37, 7.6], ['zu', -37, 2, 4], TAUSCH('katze'), ['zu', -37, -9.6], ['kletter', -37, -13, 11], ['zu', -37, -15.4, 11], ['kletter', -37, -18, 17.4]],
    9: [['figur', 'hase'], ['zu', 21.8, 47], ['zu', 5, 40.4], ['zu', -9, 43], ['zu', -19.4, 40], ['zu', -9, 43], ...WEST, ['zu', -37, 7.6], ['zu', -37, 0, 4], ['kampf', -37, -4, 12, 'fabrik'], ['zu', -41, -9.6], ['zu', -37, 7.6], ['zu', -34, 16], ['lauf', -23, 16, { egal: true }], ['zu', -11, 16], ['zu', 38.6, 14], ['zu', 9.4, -10], ['zu', 6, -21.4], ['zu', 0, -22.4], ['laser', 0, -41, [0, -22.4]], ['zu', -3.4, -43.2], ['zu', -4.4, -50], ['zu', 0, -41], ['laser', 0, -22.4, [0, -41]], ['zu', 6, -21.4], ['zu', 9.4, -10], ['zu', 0, 6]],
    10: [['figur', 'hase'], ['zu', 0, 38], ['zu', 8, 23.4], ['kette', [['aktion'], ...[[9.6, 14], [9.6, 2], [9.4, -18], [0, -20.6], [-9.4, -18], [-9.6, 2], [-9.6, 18], [-2, 24.4]].map(([x, z]) => ['lauf', x, z, { nah: 0.8, sanft: false }])], 8, 23.4]],
    11: [['figur', 'hase'], ...WEST, ['zu', -37, 7.6], ['zu', -37, 0, 4], ['kampf', -37, -4, 12, 'fabrik']],
  },
};
