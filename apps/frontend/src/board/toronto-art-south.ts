import { EYE_HUB, tree } from './landmark-art';
import type { Pen, Spot } from './pen';
import { awning, car, condo, cow, cyclist, festoon, raccoon } from './toronto-art-pieces';

function truss(pen: Pen, [ax, ay]: Spot, [bx, by]: Spot, depth: number, bays: number) {
  const length = Math.hypot(bx - ax, by - ay);
  const [across, down] = [(-(by - ay) / length) * depth, ((bx - ax) / length) * depth];
  const along = (t: number): Spot => [ax + (bx - ax) * t, ay + (by - ay) * t];
  const over = (t: number): Spot => [along(t)[0] + across, along(t)[1] + down];
  for (let i = 0; i < bays; i++) {
    const [from, middle, to] = [i / bays, (i + 0.5) / bays, (i + 1) / bays];
    pen.line('line', along(from), over(middle), along(to));
  }
  const beam = (a: Spot, b: Spot) => {
    const [x, y] = [(across / depth) * 1.7, (down / depth) * 1.7];
    pen.shape('accent', a, b, [b[0] + x, b[1] + y], [a[0] + x, a[1] + y]);
  };
  beam(along(0), along(1));
  beam(over(0.04), over(0.96));
}

/** Up for a ship. There is no ship. */
export function cherryStreetBridge(pen: Pen) {
  pen.box('face', -70, -8, 46, 4.6);
  pen.box('face', 18, -8, 52, 4.6);
  for (const x of [-36, 17]) pen.box('wall', x, -3.6, 15, 9);
  pen.shape('accent', [-38, -8], [-35, -42], [-29, -42], [-27, -8]);
  pen.path('line', 'M-37 -14L-29 -26M-28 -14L-36 -26M-36 -26L-29.6 -38M-29 -26L-35 -38');
  pen.box('roof', -39, -52, 15, 10);
  pen.line('line', [-26, -44], [-17, -36]);
  truss(pen, [-17, -9], [-12, -65], -8.6, 6);
  pen.lights(1.2, [-16, -67], [-64, -10], [-50, -10], [24, -10], [42, -10], [66, -10]);
  pen.line('line', [21, -8], [21, -17]);
  pen.shape('accent', [21, -17], [33, -20], [33, -18], [21, -15]);
  for (const x of [38, 49, 60]) cyclist(pen, x, -8);
  pen.path('fine', 'M-10 3q4 -2.4 8 0t8 0M2 -4q4 -2.4 8 0t8 0');
}

/** The fort held. Then came the condos. */
export function fortYork(pen: Pen) {
  condo(pen, -40, 0, 17, 52, 'wall');
  condo(pen, -21, 0, 15, 66);
  condo(pen, 8, 0, 16, 60, 'wall');
  condo(pen, 26, 0, 15, 47);
  pen.box('wall', -18, -20, 28, 20);
  pen.box('face', -21, -29, 34, 11);
  pen.shape('roof', [-23, -29], [-14, -39], [6, -39], [15, -29]);
  pen.windows(-17, -26, 6, 1, 5.2, 0, 2, 3.4);
  let stakes = 'M-43 1V-11';
  for (let x = -43; x < 43; x += 4.3) stakes += `L${(x + 2.15).toFixed(1)} -15L${(x + 4.3).toFixed(1)} -11`;
  pen.path('roof', `${stakes}V1Z`);
  pen.posts('fine', -38.7, 0, 19, 4.3, 10.6);
  pen.arch('lamp', -8, 1, 8, 10);
  pen.shape('face', [17, -4], [33, -9], [34, -5.6], [18, 0]);
  pen.disc('wall', 21, 0.6, 4.2);
  pen.disc('line', 21, 0.6, 1.4);
  pen.line('line', [-34, 0], [-34, -26]);
  pen.shape('accent', [-34, -26], [-24, -24.6], [-24, -20], [-34, -21]);
}

/** The roof opens. Today it is thinking about it. */
export function skyDome(pen: Pen) {
  pen.path('beam', 'M4 -34L16 -70L44 -62L34 -26Z');
  pen.path('lamp', 'M0 -14V-38Q26 -36 35 -14Z');
  pen.path('fine', 'M2 -18H33M2 -22H31M2 -26H28M2 -30H24M2 -34H18');
  pen.path('wall', 'M38 -14C37 -26 30 -34 21 -38L18 -35.4C26 -31 31 -24 32 -14Z');
  pen.path('face', 'M-38 -14C-37 -38 -20 -51 0 -51C8 -51 13 -49.6 17 -47.4L12 -40C9 -28 8 -20 8 -14Z');
  pen.path('line', 'M-28 -14C-27 -32 -14 -45 3 -50.6M-16 -14C-15 -30 -6 -42 9 -50M-4 -14C-3 -28 2 -38 14 -48');
  pen.box('wall', -41, -14, 82, 14);
  pen.line('line', [-41, -11.4], [41, -11.4]);
  pen.arches('lamp', -38, 0, 12, 6.5, 4, 8.4);
  pen.box('accent', -20, -13.4, 40, 6.6);
  pen.write('ALMOST OPEN', 0, -8.6, 4.5);
  raccoon(pen, 31, 6, 0.85, -1);
  pen.path('accent', 'M36.6 -3L37 -10Q36 -12 37.6 -12.6L38 -19Q39.4 -21 40.6 -19L41 -12.6Q44 -12 43 -8L42 -3Z');
}

/** Where delays are traded. */
export function bayStreet(pen: Pen) {
  pen.box('roof', -28, -58, 17, 58);
  pen.windows(-26, -55, 5, 7, 3, 5.4, 1.5, 3);
  pen.box('face', -9, -48, 16, 48);
  for (let y = -45; y < -20; y += 3.6) pen.path('lamp', `M-7.2 ${y}h12.4v1.5h-12.4Z`);
  pen.shape('accent', [9, 0], [9, -53], [13, -53], [13, -60], [22, -60], [22, -53], [27, -53], [27, 0]);
  pen.windows(11.4, -50, 5, 6, 3, 5.4, 1.4, 3.2);
  pen.box('wall', -29, -10, 58, 10);
  pen.arches('lamp', -26, 0, 10, 5.4, 3, 6.4);
  pen.box('roof', -30, -17.6, 60, 8);
  pen.write('DELAYS UP 12%', 0, -11.7, 5.4);
  raccoon(pen, 0, 6, 0.62);
  pen.shape('accent', [-0.8, 1], [0.8, 1], [1.2, 5], [0, 6], [-1.2, 5]);
}

/** Open. Really. Go in and look. */
export function eglinton(pen: Pen) {
  pen.box('lamp', -28, -19, 56, 19);
  pen.box('face', -28, -19, 14, 19);
  pen.posts('line', -10, 0, 8, 5.4, 19);
  pen.line('line', [-14, -10], [28, -10]);
  pen.box('roof', -32, -23, 64, 4.4);
  pen.path('roof', 'M8 0V-6a5 5 0 0 1 10 0V0Z');
  pen.windows(-25, -15, 2, 2, 5.4, 7, 3, 4.4);
  for (const x of [-22, 22]) pen.line('line', [x, -23], [x, -38]);
  pen.box('accent', -26, -39, 52, 12);
  pen.write('NOW OPEN', 0, -30.4, 7.6);
  for (const [x, y, tone] of [
    [-27, -45, 'water'],
    [-31, -39, 'leaf'],
    [-23, -48, 'accent'],
    [27, -45, 'leaf'],
    [31, -39, 'accent'],
    [23, -48, 'water'],
  ] as const) {
    pen.path('fine', `M${x} ${y + 3}L${Math.sign(x) * 27} -23`);
    pen.disc(tone, x, y, 2.9, 3.5);
  }
}

/** The big wheel, which the overlay turns, over a midway that sells butter by the stick. */
export function theEx(pen: Pen) {
  pen.line('line', [-15, 4], EYE_HUB, [15, 4]);
  pen.line('line', [-10, 4], EYE_HUB, [10, 4]);
  for (const x of [-38, 18]) {
    pen.box('face', x + 1, -5, 18, 9);
    for (let i = 0; i < 5; i++) {
      const [from, to] = [x + i * 4, x + (i + 1) * 4];
      pen.shape(i % 2 ? 'face' : 'accent', [x + 10, -16], [from, -5], [to, -5]);
    }
    pen.line('line', [x + 10, -16], [x + 10, -20]);
    pen.shape('accent', [x + 10, -20], [x + 15, -18.6], [x + 10, -17]);
    pen.arch('lamp', x + 7.4, 4, 5.2, 7);
  }
  pen.box('roof', -17, -3, 34, 7.4);
  pen.write('FRIED BUTTER', 0, 2, 3.6);
  festoon(pen, [-28, -5], [28, -5], 1.4, 12);
}

function boutique(pen: Pen, x: number, tone: 'wall' | 'face') {
  pen.box(tone, x, -32, 27, 32);
  pen.shape('roof', [x - 1, -32], [x + 3, -41], [x + 24, -41], [x + 28, -32]);
  for (const dormer of [x + 6, x + 16]) pen.arch('lamp', dormer, -33, 4, 5.4);
  pen.windows(x + 3.4, -28, 4, 1, 5.8, 0, 2.8, 7);
  pen.box('lamp', x + 2.4, -11, 9, 11);
  pen.box('lamp', x + 15.6, -11, 9, 11);
  for (const at of [x + 7, x + 20]) {
    pen.path('roof', `M${at - 1.4} -8.6h2.8l-0.6 2.6l2.4 5h-6.4l2.4 -5Z`);
    pen.disc('line', at, -9.6, 0.8);
  }
  awning(pen, x + 0.6, -17, 26, ['accent', 'accent'], 5);
}

/** Parked by somebody who has never seen a sign. */
export function yorkville(pen: Pen) {
  boutique(pen, -42, 'wall');
  boutique(pen, 15, 'wall');
  pen.box('face', -14, -38, 28, 38);
  pen.gable('roof', -15.4, -38, 30.8, 10);
  pen.windows(-9.6, -33, 3, 2, 7.4, 9.4, 3, 5.6);
  pen.arch('lamp', -4.4, 0, 8.8, 13);
  for (const x of [-10, 10]) {
    tree(pen, x, 0, 11);
    pen.lights(0.7, [x - 1, -7], [x + 2, -9], [x + 3, -6]);
  }
  car(pen, 'sports', 'lamp', [18, 3]);
  pen.path('fine', 'M16.4 -9L13 -6.4H18V-9Z');
  pen.box('face', 25, -9, 3.4, 4.4);
  pen.path('face', 'M-20 3V-1.4H-14L-13 -4.4L-11 -3H-8.6V-1H-11L-12 3H-13.4V0.6H-18V3Z');
  pen.path('line', 'M-20 -1.4L-22 -4');
}

/** One chimney, taller than everything it ever lit. */
export function hearn(pen: Pen) {
  pen.box('wall', -42, -20, 84, 20);
  pen.box('roof', -10, -27, 48, 27);
  pen.shape('face', [16, -27], [18.4, -63], [25.6, -63], [28, -27]);
  for (const y of [-59, -48]) pen.line('line', [18.2, y], [25.8, y]);
  pen.disc('accent', 22, -64, 1.5);
  pen.disc('accent', 22, -42, 1.4);
  for (const x of [-37, -29, -21, -13]) pen.path('fine', `M${x - 2} -16h4v12h-4ZM${x - 2} -12h4M${x - 2} -8h4`);
  for (const x of [-4, 4, 12, 20, 28]) pen.path('fine', `M${x - 2} -23h4v18h-4ZM${x - 2} -17h4M${x - 2} -11h4`);
  pen.path('lamp', 'M2 -11h4v6h-4ZM-31 -8h4v4h-4Z');
  pen.box('wall', -43, -23, 14, 4);
  pen.path('line', 'M-10 -25L-26 -19M-10 -22L-22 -18M-32 -34q2.4 -2.6 4 0q2 -2.6 4 0M34 -52q2.4 -2.6 4 0q2 -2.6 4 0');
  pen.posts('fine', -42, 4, 22, 4, 3.8);
  pen.line('line', [-43, 1.4], [43, 1.4]);
}

/** The gates are narrow so that cows cannot come to court. One has a hearing. */
export function osgoodeHall(pen: Pen) {
  pen.box('wall', -45, -24, 90, 24);
  pen.line('line', [-45, -12.6], [45, -12.6]);
  for (const x of [-45, 29]) {
    pen.box('face', x, -29, 16, 29);
    pen.gable('roof', x - 1.4, -29, 18.8, 7);
    pen.windows(x + 2.6, -25, 3, 2, 4.4, 11, 2.2, 6);
  }
  pen.box('face', -15, -33, 30, 33);
  pen.gable('roof', -17, -33, 34, 10);
  pen.dome('roof', 0, -43, 5, 6);
  pen.line('line', [0, -49], [0, -53]);
  pen.posts('line', -12, -13, 6, 4.8, 19);
  pen.arches('lamp', -11.4, 0, 4, 6.2, 4, 10);
  pen.windows(-26, -21, 2, 2, 5, 11, 2.2, 6);
  pen.windows(18.6, -21, 2, 2, 5, 11, 2.2, 6);
  pen.line('line', [-46, 1.6], [46, 1.6]);
  pen.posts('fine', -46, 9, 32, 2.95, 9.6);
  pen.line('line', [-46, 7.6], [46, 7.6]);
  for (const x of [-6, 4]) pen.box('wall', x, -2, 3, 11);
  cow(pen, 21, 11, 1.15);
}
