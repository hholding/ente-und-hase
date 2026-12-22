// Wege im Korallenriff (siehe bot.js). Unter Wasser schwimmt die Ente frei ("schwimm" x, z, y), der Hase hüpft.
const zurQuelle = [['schwimm', 4, 3, 1.4, { nah: 1.6, sek: 18 }], ['warte', 0.3]];
export default {
  wege: {
    1: [['figur', 'hase']],
    2: [['zu', -4.6, 22.6], ['aktion'], ['schwimm', -9, 24, 4.2, { nah: 1.2 }], ['schwimm', -18, 16, 6.8, { nah: 1.2 }], ['schwimm', -12, 5, 8.4, { nah: 1.2 }], ['schwimm', -1, -3, 9.4, { nah: 1.2 }], ['schwimm', 11, -9, 8.4, { nah: 1.2 }], ['schwimm', 19, 1, 7.4, { nah: 1.2 }], ['schwimm', 15, 14, 8.4, { nah: 1.2 }], ['schwimm', 6, 22, 6.4, { nah: 1.2 }], ['schwimm', 0, 31, 3.2, { nah: 1.2 }], ['warte', 0.5]],
    3: [['figur', 'hase'], ['zu', 15.4, 33.4], ['mit', { typ: 'schildkroete' }, [42, 41, 3.6], { hoch: 3, nah: 0.4 }]],
    4: [['zu', 17, -5], ['schwimm', 17, -4.8, 3.2, { nah: 0.8 }], ['aktion'], ...zurQuelle, ['schwimm', 29, -18.4, 7, { nah: 1 }], ['warte', 0.8], ['aktion'], ...zurQuelle, ['zu', -12, -30], ['aktion'], ...zurQuelle, ['warte', 0.6]],
    5: [['zu', -25.4, -6], ['figur', 'hase'], ['zu', -8.6, -9], ['warte', 0.6]],
    6: [['figur', 'hase'], ['zu', -20.6, 30], ['figur', 'ente'], ['warte', 0.8]],
    7: [['zu', -16, 33], ['zu', -21, 39], ['zu', -29, 42], ['schwimm', -40, 40, 5], ['zu', -36, 35], ['zu', -41, 27], ['zu', -37, 17], ['zu', -26, 18.6], ['warte', 0.4]],
    8: [['schwimm', 38, -22, 2], ['schwimm', 31, -22.6, 0.4, { nah: 0.8 }], ['aktion'], ['schwimm', 38, -21.6, 1.6], ['schwimm', 20, 2, 6, { nah: 2 }], ['schwimm', -15.2, 23, 1.6, { nah: 1.2 }], ['warte', 0.4]],
    9: [['zu', -37, 5]],
    10: [['figur', 'hase']],
    11: [['kampf', 42, -13, 9, 'minen'], ['warte', 0.6]],
  },
};
