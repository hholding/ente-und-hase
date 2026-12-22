// Wege im Sonnenblumenfeld (siehe bot.js)
export default {
  wege: {
    1: [['zu', -20.6, -0.6, 9.4], ['mit', { typ: 'plattform' }, [-9.4, 1.4, 11], { ab: 5.6 }], ['auf', -4.4, 1.6]],
    2: [['figur', 'hase'], ['zu', 41, 15.1], ['dreh', 41, 16.6], ['aktion'], ['warte', 0.8], ['dreh', 41, 16.6], ['aktion'], ['warte', 1]],
    3: [['zu', -8, 28.6, 1.6], ['zu', -13.4, 30.8, 2.7], ['zu', -18.6, 33.6, 3.6], ['zu', -10, 34], ['zu', -16, 39], ['zu', -24, 38], ['zu', -28, 32], ['zu', -22, 43], ['warte', 0.5]],
    4: [['zu', 34, 40.6], ['triff', 31, 37, 'z1'], ['zu', 42, 41], ['triff', 43.4, 36, 'z2'], ['zu', 42.2, 32], ['triff', 38, 28.4, 'z3'], ['warte', 0.5]],
    5: [['zu', 6.6, -16.8], ['figur', 'hase'], ['ei', 5]],
    6: [['figur', 'hase'], ['zu', 10.4, 27.4], ['hole'], ['huckepack'], ['abspringen', 10.4, 24]],
    7: [['zu', 33, 1.5], ['kampf', 37, 0, 11, 'huehner'], ['warte', 0.5]],
    8: [['zu', -15.6, -35.4], ['mit', { typ: 'plattform', nr: 1 }, [-19.4, -38, 10]], ['auf', -23.4, -38]],
    9: [['tauch', 32.6, -14, -3.4], ['ei', 9, { tauch: true }]],
    10: [['figur', 'hase'], ['zu', 33.4, 42.8], ['stampf', 35, 43], ['ei', 10]],
    11: [['zu', 34, 4.8], ['aktion'], ['warte', 4]],
  },
};
