import { tree } from './landmark-art';
import type { Pen } from './pen';
import { awning, capybara, car, condo, cone, crane, festoon } from './toronto-art-pieces';

function cherry(pen: Pen, x: number, y: number, size: number) {
  pen.line('line', [x, y], [x, y - size * 0.5]);
  pen.disc('face', x, y - size * 0.72, size * 0.52, size * 0.4);
  for (let i = 0; i < 6; i++) {
    const [angle, reach] = [i * 2.4, size * (0.12 + 0.05 * i)];
    pen.disc('accent', x + Math.cos(angle) * reach, y - size * 0.72 + Math.sin(angle) * reach * 0.7, size * 0.075);
  }
}

/** Peak bloom was yesterday. The capybaras got out again. */
export function highPark(pen: Pen) {
  pen.disc('water', 22, -12, 44, 11);
  pen.path('fine', 'M2 -15q3 -2 6 0t6 0M44 -15q3 -2 6 0t6 0M34 -19q3 -2 6 0t6 0');
  for (const [x, y, size] of [
    [-60, -9, 17],
    [2, -24, 18],
    [50, -25, 17],
    [66, -14, 21],
    [73, 1, 15],
    [-6, 5, 13],
  ])
    cherry(pen, x, y, size);
  for (const x of [-53, -17]) {
    pen.box('wall', x, -24, 7, 24);
    pen.gable('roof', x - 1, -24, 9, 5);
  }
  pen.path('face', 'M-54 -30Q-31.5 -40 -9 -30V-22Q-31.5 -31 -54 -22Z');
  pen.write('HIGH PARK', -31.5, -28.4, 5.4);
  pen.posts('line', -43, 0, 7, 4, 13);
  pen.line('line', [-46, -12], [-17, -12]);
  capybara(pen, 15, -2, 1.05);
  capybara(pen, 42, 0, 0.8, -1);
}

export function danforth(pen: Pen) {
  pen.box('wall', -28, -34, 18, 34);
  pen.box('wall', 10, -36, 18, 36);
  pen.box('roof', -29, -36.6, 19, 3);
  pen.box('roof', 10, -38.6, 19, 3);
  pen.box('face', -10, -42, 20, 42);
  pen.gable('roof', -12, -42, 24, 10);
  pen.posts('line', -8, -17, 5, 4, 18);
  pen.box('roof', -9, -41, 18, 5.6);
  pen.write('OPA!', 0, -36.6, 5);
  pen.windows(-25, -31, 3, 2, 5, 8, 2.4, 4.6);
  pen.windows(13, -33, 3, 2, 5, 8.6, 2.4, 4.6);
  pen.arches('lamp', -26, 0, 9, 6, 4, 8);
  for (const x of [-28, -9, 10]) awning(pen, x, -15, 18, ['water', 'face']);
  festoon(pen, [-28, -19], [0, -20], 2.6, 6);
  festoon(pen, [0, -20], [28, -19], 2.6, 6);
  for (const x of [-20, 0, 20]) {
    pen.disc('face', x, 0.4, 4.4, 1.5);
    pen.line('line', [x, 1.8], [x, 5]);
  }
  for (const x of [-10, 10]) {
    pen.line('line', [x, 4], [x, -9]);
    pen.gable('lamp', x - 2.6, -9, 5.2, 2.4);
  }
}

/** Every bulb in the city, and a pun on every one. */
export function mirvishVillage(pen: Pen) {
  pen.box('wall', -25, -36, 50, 36);
  pen.windows(-22, -29.4, 6, 1, 7.8, 0, 4.2, 6);
  pen.box('water', -27, -58, 54, 24);
  pen.write('BARGAIN', 0, -47.6, 10);
  pen.write('BURROW', 0, -38, 10);
  for (let x = -25; x <= 25; x += 3.6) pen.lights(0.9, [x, -56.4], [x, -35.6]);
  for (let y = -52.8; y < -37; y += 3.6) pen.lights(0.9, [-25, y], [25, y]);
  pen.box('water', -25, -21, 50, 6);
  for (let x = -23; x <= 23; x += 3.3) pen.lights(0.8, [x, -19.6], [x, -16.4]);
  pen.arches('lamp', -22, 0, 3, 5.6, 4.2, 10);
  pen.arches('lamp', 7, 0, 3, 5.6, 4.2, 10);
  pen.box('roof', -5, -12, 10, 12);
  pen.lights(1, [-5, -13], [0, -14], [5, -13], [2.6, -5]);
}

function clothesRail(pen: Pen, x: number, y: number) {
  pen.line('line', [x - 8, y], [x - 8, y - 11], [x + 8, y - 11], [x + 8, y]);
  (['accent', 'water', 'leaf', 'face'] as const).forEach((tone, i) => {
    const left = x - 7 + i * 3.7;
    pen.shape(tone, [left, y - 11], [left + 3, y - 11], [left + 3.6, y - 4], [left - 0.6, y - 4]);
  });
}

/** A car that has been parked so long it has a tree. */
export function kensington(pen: Pen) {
  (['accent', 'leaf', 'water', 'face'] as const).forEach((tone, i) => {
    const x = [-43, -29, 15, 29][i];
    const height = 22 + (i % 2) * 4;
    pen.box(tone, x, -height, 14, height);
    pen.gable('roof', x - 1, -height, 16, 9);
    pen.windows(x + 2.6, -height + 3.4, 2, 1, 5.4, 0, 3, 5);
    pen.box('lamp', x + 2.4, -8, 9.2, 8);
    awning(pen, x + 0.6, -12, 13, ['face', 'accent'], 4);
  });
  tree(pen, -1, -18, 21);
  car(pen, 'old', 'accent', [0, 0]);
  pen.path('fine', 'M-6 -19.6L-10 -14.4H-1V-19.6ZM1.4 -19.6V-14.4H10L6.6 -19.6Z');
  for (const [x, y] of [
    [-17, -14],
    [-12, -15],
    [14, -14.6],
    [18, -13],
  ])
    pen.disc('leaf', x, y, 2.8, 2.2);
  clothesRail(pen, -33, 3);
  clothesRail(pen, 34, 3);
}

/** Under repair since before the trains. */
export function unionStation(pen: Pen) {
  crane(pen, 20, -22, 36, -34);
  pen.box('wall', -31, -22, 62, 22);
  pen.box('roof', -32, -25, 64, 3.4);
  pen.windows(-28, -18, 4, 2, 4, 8, 1.8, 4.6);
  pen.windows(15.6, -18, 4, 2, 4, 8, 1.8, 4.6);
  pen.box('face', -14, -29, 28, 29);
  pen.box('roof', -15, -31.6, 30, 3);
  pen.arches('lamp', -10.6, 0, 5, 4.6, 2.8, 16);
  pen.posts('line', -12, 0, 6, 4.8, 21);
  pen.box('roof', -17, -42, 34, 9);
  pen.write('DELAYED', 0, -35.8, 5.9);
  pen.posts('fine', -32, 0, 4, 5.4, 33);
  for (const y of [-8, -16, -24, -31]) pen.line('line', [-33, y], [-15, y]);
  pen.path('fine', 'M-32 0L-26.6 -8L-21 -16L-16 -24M-32 -16L-26.6 -24');
  for (const x of [-22, -4, 5, 23]) cone(pen, x, 4, 6);
}

function gabledHouse(pen: Pen, x: number, tone: 'accent' | 'wall' | 'face') {
  pen.box(tone, x, -22, 20, 22);
  pen.shape('roof', [x - 1, -22], [x + 5, -30], [x + 21, -30], [x + 21, -22]);
  pen.box('roof', x + 16, -38, 3, 9);
  pen.gable(tone, x - 0.6, -20, 12, 19);
  pen.path('fine', `M${x + 1.4} -21.6L${x + 5.4} -34L${x + 9.4} -21.6`);
  pen.disc('lamp', x + 5.4, -26, 1.6);
  pen.windows(x + 2, -17.6, 2, 1, 4, 0, 2.6, 5.4);
  pen.box('lamp', x + 2, -8, 6.6, 5.4);
  pen.shape('roof', [x + 10, -10], [x + 21, -10], [x + 22, -7.6], [x + 10, -7.6]);
  pen.posts('line', x + 11.4, 0, 3, 4.4, 7.6);
  pen.arch('lamp', x + 12.8, 0, 3.4, 6.6);
}

/** Every garden and every stall: kale. */
export function cabbagetown(pen: Pen) {
  (['accent', 'wall', 'accent'] as const).forEach((tone, i) => {
    gabledHouse(pen, -32 + i * 21.4, tone);
  });
  for (let i = 0; i < 9; i++) pen.disc('leaf', -30 + i * 4.4 + (i % 2), 3 + (i % 2) * 1.2, 2.5, 2);
  pen.box('face', 12, -3, 20, 7);
  awning(pen, 11, -10, 22, ['leaf', 'face'], 4.4);
  pen.write('KALE', 22, 2.4, 5);
}

/** Two swan boats, one lighthouse, and the city where you left it. */
export function centreIsland(pen: Pen) {
  for (const [x, width, height] of [
    [-66, 6, 10],
    [-59, 5, 15],
    [-46, 6, 12],
    [-39, 7, 17],
  ])
    pen.box('wall', x, -20 - height, width, height);
  pen.line('line', [-51, -20], [-51, -48]);
  pen.disc('face', -51, -39, 2.6, 1.6);
  pen.path('water', 'M-70 -14C-52 -26 -18 -25 4 -20S50 -22 68 -12C50 1 20 0 2 -2S-50 -1 -70 -14Z');
  pen.path('fine', 'M-30 -18q3 -2 6 0t6 0M8 -8q3 -2 6 0t6 0M-52 -10q3 -2 6 0t6 0');
  pen.disc('leaf', 42, -18, 25, 5);
  for (const [x, y, size] of [
    [26, -18, 18],
    [62, -15, 17],
    [55, -21, 15],
  ])
    tree(pen, x, y, size);
  pen.shape('face', [38, -17], [40, -42], [46, -42], [48, -17]);
  for (const y of [-24, -32]) pen.line('line', [39.4, y], [46.8, y]);
  pen.box('lamp', 40.6, -47, 4.8, 5);
  pen.dome('roof', 43, -47, 3.6, 4);
  pen.path('beam', 'M43 -45L8 -52V-38Z');
  for (const [x, y] of [
    [-34, -7],
    [-4, -4],
  ]) {
    pen.path(
      'face',
      `M${x - 11} ${y - 5}Q${x - 8} ${y + 1} ${x + 4} ${y}Q${x + 11} ${y - 1} ${x + 10} ${y - 7}Q${x + 7.6} ${y - 11} ${x + 10.4} ${y - 14}` +
        `Q${x + 12} ${y - 15} ${x + 14.6} ${y - 13}Q${x + 13.6} ${y - 18} ${x + 9.6} ${y - 17}Q${x + 5} ${y - 15} ${x + 6} ${y - 7}Q${x - 4} ${y - 4} ${x - 11} ${y - 5}Z`
    );
    pen.disc('line', x - 2, y - 9.6, 1.5);
    pen.line('line', [x - 2, y - 8], [x - 1.4, y - 5]);
  }
}

/** Glass, more glass, and a ribbon of excuses. */
export function yongeAndBloor(pen: Pen) {
  condo(pen, -32, 0, 18, 50);
  crane(pen, 20, -30, 21, -26);
  pen.box('wall', 10, -30, 22, 30);
  for (const y of [-36, -42]) pen.line('line', [10, y], [32, y]);
  pen.posts('line', 11, -30, 5, 5, 12);
  pen.windows(12.4, -27, 5, 3, 4, 5, 2, 3);
  pen.box('face', -14, -26, 24, 26);
  pen.windows(-11.4, -23, 5, 1, 4.4, 0, 2.4, 4.6);
  pen.shape('accent', [-33, -15], [33, -15], [33, -7.4], [-33, -7.4]);
  pen.write('SORRY SORRY SORRY', 0, -9.6, 5);
  pen.arches('lamp', -30, 0, 4, 4.6, 3, 5.4);
  pen.arches('lamp', 14, 0, 4, 4.6, 3, 5.4);
  pen.path('roof', 'M-7 2V-3Q0 -8 7 -3V2Z');
  pen.path('fine', 'M-5 2V-2M5 2V-2M-5 0.6H5M-4 -1.2H4M-3 -3H3');
  for (const x of [-16, -12, 11, 15, 19]) {
    pen.disc('line', x, -3, 1.2);
    pen.line('line', [x, -1.6], [x, 2]);
  }
}
