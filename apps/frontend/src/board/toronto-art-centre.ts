import type { Pen, Spot } from './pen';
import { battlements, cone, festoon, raccoon, sailboat } from './toronto-art-pieces';

/** Screens as big as houses, and not one of them says when. */
export function sankofaSquare(pen: Pen) {
  pen.box('wall', 13, -17, 23, 19);
  pen.box('roof', 14, -33, 23, 17);
  pen.box('accent', 15.8, -31.2, 19.4, 13.4);
  pen.write('LATE', 25.5, -22.4, 6);
  pen.box('wall', -9, -19, 23, 21);
  pen.box('water', -7, -17, 19, 11);
  pen.disc('lamp', 2.5, -11.5, 4.4);
  pen.path('line', 'M2.5 -11.5V-14.6M2.5 -11.5L4.8 -10.4');
  pen.box('roof', 13.6, -14.6, 22, 5.4);
  pen.lights(0.9, ...Array.from({ length: 6 }, (_, i): Spot => [16.4 + i * 3.3, -12]));
  pen.arches('lamp', -7, 2, 8, 5.4, 3.6, 6);
  pen.disc('water', -24, 1, 12.6, 3);
  pen.shape('wall', [-30, 0], [-28, -8], [-20, -8], [-18, 0]);
  raccoon(pen, -24, -8, 1.15);
  pen.path('line', 'M-33 0Q-35 -9 -31 -8M-15 0Q-13 -9 -17 -8');
}

/** Two curved towers keeping an eye on a saucer. */
export function nathanPhillips(pen: Pen) {
  pen.box('wall', -13, -9, 26, 5);
  pen.path('face', 'M-12 -9Q-15 -38 -9 -68Q-4 -66 -2.6 -60Q-8 -36 -5 -9Z');
  pen.path('face', 'M12 -9Q15 -34 9 -58Q4 -56 2.6 -50Q8 -32 5 -9Z');
  for (const [x, top] of [
    [-10.6, -60],
    [-8, -56],
    [8, -48],
    [10.4, -50],
  ])
    for (let y = top; y < -13; y += 5) if (pen.random() > 0.2) pen.path('lamp', `M${x - 0.7} ${y}h1.5v2.8h-1.5Z`);
  pen.disc('wall', 0, -16, 5.4, 2.6);
  pen.line('line', [0, -13.4], [0, -9]);
  pen.lights(0.7, [-3, -16], [0, -15.6], [3, -16]);
  pen.disc('water', 0, 2, 13, 3);
  pen.path('line', 'M-10 2Q-5 -8 0 2M0 2Q5 -8 10 2');
  pen.write('TORONTO', 0, -4.9, 4.4);
}

/** Peameal on a bun since before the streetcar was late. */
export function stLawrence(pen: Pen) {
  pen.box('accent', -23, -15, 46, 15);
  pen.shape('roof', [-24, -15], [-20, -21], [20, -21], [24, -15]);
  pen.box('accent', -11, -19, 22, 19);
  pen.gable('roof', -13, -19, 26, 11);
  pen.path('lamp', 'M-6 -18.4A6 6 0 0 1 6 -18.4Z');
  pen.posts('line', -3, -18.4, 3, 3, 5);
  pen.box('face', -2.6, -33, 5.2, 4.6);
  pen.dome('roof', 0, -33, 3.4, 4);
  pen.box('roof', -10, -16, 20, 5.6);
  pen.write('BACON', 0, -11.8, 4.6);
  pen.arches('lamp', -8, 0, 3, 6, 4, 8.6);
  pen.arches('lamp', -21, 0, 2, 5, 3.4, 9);
  pen.arches('lamp', 12.6, 0, 2, 5, 3.4, 9);
}

/** Now in its fifteenth year. */
export function kingWest(pen: Pen) {
  pen.path('beam', 'M-16 -38L-34 -62L-24 -66ZM8 -38L20 -68L30 -63Z');
  pen.box('wall', -27, -36, 46, 36);
  pen.box('roof', -28, -39, 48, 3.6);
  pen.gable('face', -14, -39, 20, 6);
  pen.arches('lamp', -23, -20, 5, 8.2, 5, 13);
  pen.box('roof', 19, -50, 8, 46);
  pen.lights(1.1, ...Array.from({ length: 9 }, (_, i): Spot => [23, -46.6 + i * 4.8]));
  pen.box('accent', -24, -18, 40, 11);
  pen.write('THE LONG', -4, -13, 4.8);
  pen.write('DELAY', -4, -8.4, 4.8);
  pen.lights(0.8, ...Array.from({ length: 12 }, (_, i): Spot => [-22 + i * 3.3, -6]));
  pen.arches('lamp', -14, 0, 4, 5.4, 4, 5.2);
  pen.shape('accent', [-7, 0], [-1, 0], [1, 2.4], [-9, 2.4]);
}

/** A museum with a crystal stuck in it. */
export function royalMuseum(pen: Pen) {
  pen.box('wall', -53, -26, 106, 26);
  pen.box('roof', -54, -29, 108, 3.6);
  for (const x of [-53, 28]) {
    pen.box('face', x, -34, 11, 34);
    pen.gable('roof', x - 1, -34, 13, 7);
    pen.arches('lamp', x + 2, -16, 2, 4.2, 2.8, 12);
    pen.arches('lamp', x + 2, -2, 2, 4.2, 2.8, 9);
  }
  pen.arches('lamp', -38, -4, 3, 6, 3.4, 15);
  pen.shape('face', [-24, 0], [-34, -31], [-12, -47], [-2, 0]);
  pen.shape('water', [-12, 0], [-9, -40], [11, -57], [15, 0]);
  pen.shape('face', [6, 0], [13, -38], [33, -28], [25, 0]);
  pen.shape('water', [-20, 0], [-15, -19], [4, -26], [13, 0]);
  pen.path('fine', 'M-24 0L-12 -47M-9 -40L15 0M6 0L33 -28M-15 -19L13 0');
  pen.path(
    'lamp',
    'M-28 -27L-15 -37L-14.4 -34.6L-27.2 -24.4ZM-5 -39L8 -50L8.6 -47L-4.4 -36ZM16 -31L28 -25L27.2 -22.6L15.4 -28.6ZM-11 -15L2 -20L2.6 -17.6L-10.4 -12.4Z'
  );
  pen.arch('lamp', -5, 0, 7, 9);
  for (const [i, size] of [13, 11, 9.4, 8].entries()) cone(pen, 47, 3 - i * 8, size);
}

/** Somebody built a castle and could not afford the heating. */
export function casaLoma(pen: Pen) {
  pen.box('wall', -22, -21, 42, 21);
  battlements(pen, 'wall', -20, -21, 38);
  pen.box('face', -8, -27, 15, 27);
  pen.gable('roof', -9, -27, 17, 9);
  pen.box('face', -28, -29, 10, 29);
  pen.gable('roof', -29.6, -29, 13.2, 14);
  pen.line('line', [-23, -43], [-23, -47]);
  pen.box('face', 18, -36, 13, 36);
  battlements(pen, 'face', 17, -36, 15, 4.2);
  pen.line('line', [24.5, -38], [24.5, -47]);
  pen.shape('accent', [24.5, -47], [33, -45], [24.5, -42]);
  pen.windows(-25.8, -24.6, 2, 3, 4, 8, 1.8, 4.4);
  pen.windows(21, -31, 2, 3, 4.6, 8.4, 2.2, 4.6);
  pen.windows(-17.6, -17, 2, 2, 4.4, 7.4, 2, 4);
  pen.windows(9.4, -17, 2, 2, 4.4, 7.4, 2, 4);
  pen.disc('lamp', -0.5, -22, 2.6);
  pen.arch('lamp', -4.6, 0, 8.2, 12);
  raccoon(pen, -13.6, 5, 0.72);
  pen.path('accent', 'M-17 -7Q-13.6 -15 -10.2 -7Z');
}

function skater(pen: Pen, x: number, y: number, lean: number) {
  pen.line('line', [x - lean, y], [x, y - 3.4], [x + lean, y - 6]);
  pen.line('line', [x, y - 3.4], [x + lean * 1.4, y - 0.4]);
  pen.disc('line', x + lean * 1.2, y - 7.2, 0.9);
}

export function harbourfront(pen: Pen) {
  sailboat(pen, 15, -7, 37);
  pen.box('wall', -26, -21, 30, 16);
  pen.path('roof', 'M-27 -21Q-19 -31 -11 -21Q-3 -31 5 -21Z');
  pen.windows(-23, -18, 5, 1, 5.2, 0, 3, 5);
  pen.arches('lamp', -23, -5, 5, 5.2, 3, 5);
  pen.path('accent', 'M-26 -9Q-20 -4.6 -9 -4.6T8 -9Q5 -2.6 -9 -2.6T-26 -9Z');
  pen.disc('water', 0, 3, 26, 6.6);
  pen.line('fine', [-18, 2], [-6, 5], [8, 2]);
  skater(pen, -14, 4, 1.6);
  skater(pen, 0, 6, -1.8);
  pen.box('face', 8, -3.4, 12, 6);
  pen.box('accent', 14, -8, 5, 5);
  for (const x of [10.6, 17.4]) pen.disc('roof', x, 3, 1.8);
}

/** Whisky once, wedding photographs now. */
export function distillery(pen: Pen) {
  pen.box('accent', -52, -19, 58, 19);
  for (const x of [-53, -33.4, -13.8]) {
    pen.gable('roof', x, -19, 20, 11);
    pen.disc('lamp', x + 10, -22, 1.8);
  }
  pen.arches('lamp', -48, 0, 9, 6, 3.6, 9);
  pen.windows(-48, -15, 9, 1, 6, 0, 2.4, 3.4);
  pen.box('wall', 6, -28, 20, 28);
  pen.box('roof', 5, -31, 22, 3.6);
  pen.windows(9, -25, 3, 3, 5.6, 7, 2.6, 4.2);
  pen.box('lamp', 12, -6, 8, 6);
  pen.shape('accent', [29, 0], [30.4, -44], [35, -44], [36.4, 0]);
  pen.box('roof', 29.6, -46, 6.4, 3);
  pen.path('accent', 'M39 0V-6Q39 -12 43 -12.6L44 -20Q50 -23 51 -14L49.6 -14Q49 -19 46 -18L46.4 -12.6Q51 -12 51 -6V0Z');
  for (const [x, y] of [
    [-20, 5],
    [-14, 5],
    [-17, 0.6],
  ]) {
    pen.disc('roof', x, y - 2.4, 2.7);
    pen.line('fine', [x - 2, y - 2.4], [x + 2, y - 2.4]);
  }
  festoon(pen, [-52, -12], [-4, -12], 2.6, 9);
  festoon(pen, [-4, -12], [30, -14], 2.6, 7);
}

/** A clock on every side, and a different time on every clock. */
export function oldCityHall(pen: Pen) {
  pen.box('wall', -34, -29, 46, 29);
  pen.shape('roof', [-35, -29], [-30, -38], [8, -38], [13, -29]);
  for (const x of [-34, -14]) {
    pen.box('face', x, -33, 13, 33);
    pen.gable('roof', x - 1, -33, 15, 13);
    pen.disc('lamp', x + 6.5, -37, 1.7);
    pen.windows(x + 2.6, -28, 2, 2, 4.8, 9, 2.6, 5.4);
    pen.arch('lamp', x + 3, 0, 7, 9.6);
  }
  pen.windows(-19.4, -25, 1, 2, 0, 9, 2.6, 5.4);
  pen.windows(3, -25, 2, 2, 4.4, 9, 2.4, 5.4);
  pen.box('wall', 12, -62, 18, 62);
  pen.line('line', [21, -62], [21, 0]);
  pen.windows(14.4, -55, 2, 6, 3.2, 8.4, 1.4, 4.8);
  pen.windows(23.4, -55, 2, 6, 3.2, 8.4, 1.4, 4.8);
  pen.box('face', 10, -75, 22, 14);
  pen.line('line', [21, -75], [21, -61]);
  for (const x of [15.6, 26.4]) pen.disc('lamp', x, -68, 4);
  pen.path('line', 'M15.6 -68V-71.2M15.6 -68L18 -67M26.4 -68L24 -70M26.4 -68L25 -65');
  for (const x of [9, 28]) pen.gable('roof', x, -75, 5, 8);
  pen.shape('roof', [11, -75], [19, -90], [23, -90], [31, -75]);
  pen.line('line', [21, -90], [21, -96]);
}
