import {
  BAKER_STREET,
  BANK,
  BATTERSEA,
  BOND_STREET,
  BUCKINGHAM_PALACE,
  CAMDEN_MARKET,
  CHINATOWN,
  COVENT_GARDEN,
  HOLBORN,
  HYDE_PARK,
  KINGS_CROSS,
  LEICESTER_SQUARE,
  LIVERPOOL_STREET,
  MARYLEBONE,
  MILE_END,
  NATURAL_HISTORY_MUSEUM,
  NOTTING_HILL,
  OXFORD_CIRCUS,
  PICCADILLY_CIRCUS,
  REGENTS_PARK,
  SOMERSET_HOUSE,
  ST_PAULS,
  TOWER_BRIDGE,
  TOWER_HILL,
  TRAFALGAR_SQUARE,
  WATERLOO,
  WESTMINSTER,
} from '../core/map-data';
import type { Pen, Spot } from './pen';

export interface Artwork {
  foot: Spot;
  width: number;
  height: number;
  draw: (pen: Pen) => void;
}

const lantern = (pen: Pen, x: number, y: number, height = 9) => {
  pen.line('line', [x, y], [x, y - height]);
  pen.lights(1.3, [x, y - height - 1]);
};

function flag(pen: Pen, x: number, y: number, height: number, width = 9) {
  pen.line('line', [x, y], [x, y - height]);
  pen.shape(
    'accent',
    [x, y - height],
    [x + width, y - height + 1.2],
    [x + width, y - height + 5],
    [x, y - height + 4.6]
  );
}

function skater(pen: Pen, x: number, y: number, lean: number) {
  pen.line('line', [x - lean, y], [x, y - 3.4], [x + lean, y - 6]);
  pen.line('line', [x, y - 3.4], [x + lean * 1.4, y - 0.4]);
  pen.disc('line', x + lean * 1.2, y - 7.2, 0.9);
}

export function tree(pen: Pen, x: number, y: number, size: number) {
  pen.line('line', [x, y], [x, y - size * 0.6]);
  pen.path(
    'leaf',
    `M${x - size * 0.5} ${y - size * 0.45}c${-size * 0.28} ${-size * 0.3} ${size * 0.02} ${-size * 0.62} ${size * 0.22} ${-size * 0.52}` +
      `c${size * 0.08} ${-size * 0.34} ${size * 0.5} ${-size * 0.32} ${size * 0.54} ${size * 0.02}` +
      `c${size * 0.34} ${size * 0.02} ${size * 0.36} ${size * 0.42} ${size * 0.08} ${size * 0.52}Z`
  );
  pen.line('fine', [x + size * 0.1, y - size * 0.5], [x + size * 0.3, y - size * 0.72]);
}

function westminster(pen: Pen) {
  pen.box('wall', -36, -45, 13, 45);
  for (const x of [-36, -30, -23]) pen.gable('roof', x - 1.6, -44, 3.4, 8);
  flag(pen, -29.5, -45, 12, 8);
  pen.windows(-33.6, -40, 3, 5, 3.5, 7.4, 1.4, 3.8);
  pen.box('face', -23, -25, 40, 25);
  pen.shape('roof', [-23, -25], [-19, -31], [13, -31], [17, -25]);
  for (let x = -20; x <= 14; x += 6.8) pen.gable('roof', x - 1.2, -24.5, 2.4, 6);
  pen.windows(-20.5, -20.5, 8, 2, 4.6, 9.4, 1.7, 5.4);
  pen.box('wall', 16, -60, 13, 60);
  pen.windows(18.2, -53, 3, 6, 3.4, 8.2, 1.2, 4.6);
  pen.box('face', 14.4, -73, 16.2, 14);
  pen.shape('roof', [14, -73], [17, -80], [20, -80], [22.5, -92], [25, -80], [28, -80], [31, -73]);
  pen.disc('lamp', 22.5, -66, 5);
  pen.line('line', [22.5, -66], [22.5, -69.6]);
  pen.line('line', [22.5, -66], [25, -64.6]);
}

function buckinghamPalace(pen: Pen) {
  pen.box('wall', -29, -21, 58, 21);
  pen.box('face', -29.5, -24, 9, 24);
  pen.box('face', 20.5, -24, 9, 24);
  pen.box('face', -9, -25, 18, 25);
  pen.gable('roof', -10, -25, 20, 6);
  flag(pen, 0, -31, 11, 10);
  pen.windows(-27.4, -20, 2, 3, 3.8, 6.2, 1.5, 3);
  pen.windows(22.4, -20, 2, 3, 3.8, 6.2, 1.5, 3);
  pen.windows(-18, -17.5, 3, 3, 3.2, 5.8, 1.4, 2.8);
  pen.windows(10.4, -17.5, 3, 3, 3.2, 5.8, 1.4, 2.8);
  pen.posts('line', -7, -10, 5, 3.5, 13);
  pen.line('line', [-8, -9.6], [8, -9.6]);
  pen.arches('lamp', -6, 0, 3, 4.4, 3, 6.6);
  pen.line('fine', [-33, 3], [33, 3]);
  pen.posts('fine', -32, 4.6, 17, 4, 3.4);
}

function somersetHouse(pen: Pen) {
  pen.box('wall', -25, -22, 50, 17);
  pen.box('face', -8, -25, 16, 20);
  pen.gable('roof', -9, -25, 18, 5);
  pen.dome('roof', 0, -30, 5, 6);
  pen.line('line', [0, -36], [0, -40]);
  pen.windows(-22.6, -19.5, 4, 2, 3.7, 6.6, 1.5, 3.4);
  pen.windows(10, -19.5, 4, 2, 3.7, 6.6, 1.5, 3.4);
  pen.arches('lamp', -6.4, -5, 3, 4.6, 3.4, 9);
  pen.disc('water', 0, 2, 25, 6.6);
  pen.line('fine', [-16, 1], [-4, 4], [9, 1]);
  skater(pen, -9, 3, 1.6);
  skater(pen, 7, 4.4, -1.8);
  pen.gable('leaf', -22, -3, 8, 12);
  pen.lights(0.7, [-18, -15.6], [-19.6, -7], [-16.6, -9.6], [-17.4, -5]);
}

function trafalgarSquare(pen: Pen) {
  pen.shape('face', [-13, 0], [-11, -4], [11, -4], [13, 0]);
  pen.box('wall', -5, -12, 10, 9);
  pen.box('face', -2.1, -56, 4.2, 45);
  pen.line('fine', [-0.4, -54], [-0.4, -13]);
  pen.box('wall', -3.8, -59, 7.6, 3);
  pen.line('line', [-1.3, -59], [-0.8, -66], [1, -66], [1.4, -59]);
  pen.disc('wall', 0, -67.6, 1.5);
  pen.line('line', [-2.8, -69], [2.8, -69]);
  for (const side of [-1, 1]) {
    pen.shape('wall', [side * 5, -4], [side * 6, -8], [side * 9, -9.6], [side * 12, -8], [side * 12, -4]);
  }
}

function coventGarden(pen: Pen) {
  for (const x of [-23, 7]) {
    pen.box('wall', x, -14, 16, 14);
    pen.gable('roof', x - 1, -14, 18, 8);
    pen.arches('lamp', x + 1.8, 0, 3, 4.6, 3.2, 9);
  }
  pen.box('face', -8, -18, 16, 18);
  pen.gable('roof', -10, -18, 20, 12);
  pen.posts('fine', -5, -18.4, 5, 2.5, 4);
  pen.path('lamp', 'M-5.4 -19.4A5.6 5.6 0 0 1 5.4 -19.4Z');
  pen.posts('line', -7, 0, 5, 3.5, 13.5);
  pen.arch('lamp', -2.2, 0, 4.4, 9.4);
  pen.path('line', 'M-23 -9.5q3.8 3 7.6 0t7.6 0M8 -9.5q3.8 3 7.6 0t7.6 0');
  pen.lights(1, [-19.2, -7], [-11.6, -7], [11.8, -7], [19.4, -7]);
}

function chinatown(pen: Pen) {
  for (const x of [-21, -9, 6.6, 18.6]) pen.box('accent', x, -27, 2.4, 27);
  const roof = (x: number, y: number, half: number) =>
    pen.path(
      'roof',
      `M${x - half - 3} ${y - 3}Q${x - half} ${y + 1} ${x - half + 3} ${y}H${x + half - 3}Q${x + half} ${y + 1} ${x + half + 3} ${y - 3}` +
        `Q${x + half - 2} ${y - 5} ${x + half - 5} ${y - 7}H${x - half + 5}Q${x - half + 2} ${y - 5} ${x - half - 3} ${y - 3}Z`
    );
  pen.box('accent', -23, -22, 46, 3.4);
  roof(-15, -23, 9.5);
  roof(15, -23, 9.5);
  pen.box('face', -9, -33, 18, 7);
  roof(0, -33, 13);
  pen.line('lamp', [-5, -31], [-5, -28]);
  pen.lights(0.9, [-4.4, -29.6], [0, -29.6], [4.4, -29.6]);
  pen.path('fine', 'M-19 -18Q-14 -12 -8 -18M8 -18Q14 -12 19 -18M-7 -18Q0 -10 7 -18');
  for (const [x, y] of [
    [-14, -13.6],
    [14, -13.6],
    [-3.2, -12.8],
    [3.2, -12.8],
  ]) {
    pen.disc('accent', x, y, 2.3, 2);
    pen.lights(0.9, [x, y]);
  }
}

function leicesterSquare(pen: Pen) {
  pen.path('beam', 'M-12 -40L-30 -72L-20 -75ZM12 -40L24 -76L34 -71Z');
  pen.box('wall', -26, -22, 52, 22);
  pen.box('face', -12, -34, 24, 34);
  pen.box('roof', 13, -44, 8, 44);
  pen.lights(1, [17, -40], [17, -35.4], [17, -30.8], [17, -26.2], [17, -21.6]);
  pen.posts('line', -8, -17, 5, 4, 14.5);
  pen.box('accent', -16, -15, 29, 5.6);
  pen.lights(0.75, ...Array.from({ length: 10 }, (_, i): Spot => [-14.6 + i * 2.9, -8.2]));
  pen.path('lamp', 'M-1.5 -27.6l1.2 -3l1.2 3h3.1l-2.5 1.9l1 3l-2.8 -1.8l-2.8 1.8l1 -3l-2.5 -1.9Z');
  pen.arches('lamp', -10.4, 0, 4, 5.4, 4, 6.4);
  pen.windows(-23.6, -18, 3, 2, 3.4, 6.6, 1.6, 3.2);
}

function oxfordCircus(pen: Pen) {
  pen.box('wall', -31, -33, 20, 33);
  pen.box('wall', 11, -33, 20, 33);
  pen.shape('face', [-13, 0], [-13, -37], [-6, -39.4], [6, -39.4], [13, -37], [13, 0]);
  pen.dome('roof', 0, -39.4, 6.6, 8);
  pen.line('line', [0, -47], [0, -53]);
  pen.disc('lamp', 0, -34, 2.8);
  pen.posts('line', -9, -10, 4, 6, 18);
  pen.windows(-28, -29, 4, 3, 4.2, 7, 2, 4);
  pen.windows(14, -29, 4, 3, 4.2, 7, 2, 4);
  pen.windows(-7.2, -26, 3, 2, 6, 8.6, 2.8, 5);
  pen.path('accent', 'M-31 -8.6H31L33 -5.4H-33Z');
  pen.arches('lamp', -28.4, 0, 9, 6.6, 4, 4.8);
}

function regentsPark(pen: Pen) {
  pen.disc('water', 22, -12, 44, 11);
  pen.path('fine', 'M-6 -13q3 -2 6 0t6 0M30 -7q3 -2 6 0t6 0M40 -17q3 -2 6 0');
  pen.shape('wall', [8, -9], [24, -9], [21.6, -5.6], [10.6, -5.6]);
  pen.line('line', [14, -9], [15, -15], [17, -9]);
  pen.disc('line', 15, -16.4, 1.1);
  pen.line('line', [17, -12], [26, -5]);
  pen.box('face', -40, -17, 24, 4);
  pen.posts('line', -38, -17, 5, 5, 12);
  pen.shape('roof', [-43, -29], [-28, -42], [-13, -29]);
  pen.line('line', [-28, -42], [-28, -46]);
  pen.lights(1.1, [-33, -25], [-28, -24.4], [-23, -25]);
  for (const [x, y, size] of [
    [-56, -10, 17],
    [-47, 0, 14],
    [66, -18, 18],
    [74, -6, 15],
    [2, -26, 15],
    [50, -27, 14],
    [-6, 4, 11],
  ]) {
    tree(pen, x, y, size);
  }
}

function marylebone(pen: Pen) {
  pen.box('wall', -27, -38, 18, 38);
  pen.box('wall', 9, -38, 18, 38);
  pen.box('face', -10, -44, 20, 44);
  pen.shape('roof', [-12, -44], [-7, -52], [7, -52], [12, -44]);
  pen.shape('roof', [-28, -38], [-24, -44], [-12, -44], [-9.6, -38]);
  pen.shape('roof', [9.6, -38], [12, -44], [24, -44], [28, -38]);
  pen.windows(-23.6, -34, 3, 3, 4.6, 8, 2, 4);
  pen.windows(12.4, -34, 3, 3, 4.6, 8, 2, 4);
  pen.windows(-6.4, -39, 3, 3, 5, 8.4, 2.4, 4.4);
  pen.path('accent', 'M-11 -12H11L14 -7q-2.4 2 -4.7 0t-4.7 0t-4.7 0t-4.7 0t-4.7 0t-4.5 0Z');
  pen.arches('lamp', -8, 0, 3, 5.8, 4.4, 5.4);
  for (const x of [-24, -18, 13, 19, 24]) pen.disc('leaf', x, -2.4, 2.8, 2.4);
}

function bakerStreet(pen: Pen) {
  pen.box('wall', -25, -44, 50, 44);
  pen.box('roof', -26, -47, 52, 3.4);
  for (const x of [-20, 14]) {
    pen.box('face', x, -54, 7, 7);
    pen.posts('line', x + 1.6, -54, 2, 3.6, 3);
  }
  pen.windows(-21, -41, 5, 1, 9.6, 0, 4, 7);
  pen.windows(-21, -14, 2, 1, 9, 0, 4.6, 8);
  pen.box('lamp', -21, -28, 13, 11);
  pen.path(
    'roof',
    'M-17.4 -17.4c0 -3.4 1 -4.2 2 -4.4c-1 -0.8 -1 -2.4 -0.4 -3.2h4.4c0.8 1.4 0.4 2.6 -0.4 3.2c1.4 0.2 2 1 2 4.4Z'
  );
  pen.line('line', [-10.6, -23], [-8.6, -21.4], [-7.4, -22.6]);
  pen.windows(-3, -28, 3, 1, 8, 0, 4.4, 9);
  pen.box('face', 3, -15, 12, 15);
  pen.box('roof', 5.6, -10.6, 6.8, 10.6);
  pen.path('lamp', 'M5.6 -11.4a3.4 3.4 0 0 1 6.8 0Z');
  pen.write('221B', 9, -5.6, 3.2);
  lantern(pen, 20, 0, 13);
}

function camdenMarket(pen: Pen) {
  pen.box('wall', -42, -22, 26, 22);
  pen.gable('roof', -43, -22, 14, 8);
  pen.gable('roof', -29, -22, 14, 8);
  pen.box('wall', 18, -26, 24, 26);
  pen.box('roof', 17, -28.4, 26, 3);
  pen.windows(-39, -18, 5, 1, 4.6, 0, 2.2, 4.4);
  pen.windows(21.4, -22, 4, 2, 5, 7, 2.4, 4);
  pen.path('accent', 'M23 -29c0 -4 1 -8 1.6 -11h6.8c0.4 3 1.4 5 5 6.4c3 1 3.4 2.6 3.2 4.6Z');
  pen.path('fine', 'M31 -36l3 -1M31.6 -34.4l3 -0.6');
  pen.path('face', 'M-44 -17H44V-7H30Q0 -14 -30 -7H-44Z');
  pen.line('line', [-44, -19], [44, -19]);
  pen.posts('fine', -42, -17, 22, 4, 2);
  pen.write('CAMDEN LOCK', 0, -12.6, 7);
  pen.path('accent', 'M-40 -7H-16L-14 -4H-42ZM17 -7H40L42 -4H15Z');
  pen.arches('lamp', -38, 0, 4, 5.6, 3.6, 3.6);
  pen.arches('lamp', 19, 0, 4, 5.6, 3.6, 3.6);
}

function kingsCross(pen: Pen) {
  pen.box('accent', 14, -46, 11, 46);
  pen.shape('roof', [13, -46], [16, -54], [19.5, -64], [23, -54], [26, -46]);
  for (const x of [13, 24]) pen.gable('roof', x - 0.6, -45, 3, 8);
  pen.disc('lamp', 19.5, -40, 3.3);
  pen.line('line', [19.5, -40], [19.5, -42.4]);
  pen.windows(16.6, -33, 2, 3, 4, 7, 1.7, 4.4);
  pen.box('wall', -30, -26, 48, 26);
  pen.line('line', [-30, -23], [18, -23]);
  pen.box('face', -10.6, -34, 9.2, 34);
  pen.gable('roof', -11.6, -34, 11.2, 5);
  pen.disc('lamp', -6, -29, 2.6);
  for (const x of [-27, 1]) {
    pen.arch('lamp', x, 0, 14.4, 19.6);
    pen.posts('line', x + 3.6, -4.6, 3, 3.6, 12);
    pen.line('line', [x, -5], [x + 14.4, -5]);
  }
}

function nottingHill(pen: Pen) {
  const tones = ['accent', 'face', 'leaf', 'wall'] as const;
  tones.forEach((tone, i) => {
    const x = -31 + i * 15.5;
    const height = 29 + (i % 2) * 4;
    pen.box(tone, x, -height, 15.5, height);
    pen.box('roof', x - 0.6, -height - 2.6, 16.7, 3);
    pen.box('roof', x + 10.4, -height - 7.6, 3.4, 5);
    pen.windows(x + 2.4, -height + 4, 2, 2, 6.6, 9, 3, 5.4);
    pen.arch('lamp', x + 9, 0, 3.8, 7.4);
    pen.windows(x + 2.4, -7, 1, 1, 0, 0, 4, 4.6);
  });
  pen.path('fine', 'M-31 -9q7.7 5 15.5 0t15.5 0t15.5 0t15.5 0');
  pen.lights(0.8, [-23, -6.8], [-7.8, -6.8], [7.8, -6.8], [23.4, -6.8]);
}

function hydePark(pen: Pen) {
  pen.path('water', 'M-62 -14C-44 -26 -18 -24 4 -18S44 -22 60 -12C46 -2 20 -4 2 -7S-46 -3 -62 -14Z');
  pen.path('fine', 'M-44 -15q3 -2 6 0t6 0M26 -11q3 -2 6 0t6 0');
  pen.path('face', 'M-14 -23Q-2 -30 10 -21L11 -8Q8 -13 4.6 -8L2.4 -8Q-1 -14 -4.6 -8L-7 -8Q-10 -13 -13 -9Z');
  pen.line('fine', [-14, -21], [-2, -26], [10, -19]);
  for (const [x, y] of [
    [-30, -10],
    [34, -14],
  ]) {
    pen.path('lamp', `M${x - 4} ${y}q4 3 9 0q-1 -4 -5 -3q-1 1.4 -4 3Z`);
    pen.path('line', `M${x + 4.6} ${y - 1}c2.4 -2 -0.6 -5 1 -6.4l1.8 0.8`);
  }
  for (const [x, y, size] of [
    [-60, -20, 19],
    [-46, -27, 16],
    [54, -24, 18],
    [66, -10, 15],
    [-24, 6, 14],
    [30, 6, 13],
    [24, -28, 13],
  ]) {
    tree(pen, x, y, size);
  }
}

function naturalHistoryMuseum(pen: Pen) {
  pen.box('wall', -52, -24, 104, 24);
  pen.shape('roof', [-52, -24], [-48, -31], [48, -31], [52, -24]);
  for (const x of [-52, 43]) {
    pen.box('face', x, -32, 9, 32);
    pen.gable('roof', x - 1, -32, 11, 11);
  }
  for (const x of [-15, 7]) {
    pen.box('face', x, -44, 8, 44);
    pen.gable('roof', x - 1, -44, 10, 11);
    pen.windows(x + 2.2, -40, 2, 2, 2.6, 7, 1.2, 4.6);
  }
  pen.box('wall', -8, -30, 16, 30);
  pen.gable('roof', -8, -30, 16, 8);
  pen.disc('lamp', 0, -24, 3.6);
  pen.disc('line', 0, -24, 1.6);
  pen.arch('lamp', -5, 0, 10, 14);
  pen.arch('line', -3, 0, 6, 11);
  pen.arches('lamp', -40, -13.6, 5, 5, 2.8, 7);
  pen.arches('lamp', 17.6, -13.6, 5, 5, 2.8, 7);
  pen.windows(-39.6, -9, 5, 1, 5, 0, 2.2, 5.6);
  pen.windows(18, -9, 5, 1, 5, 0, 2.2, 5.6);
  pen.windows(-49, -26, 2, 3, 3.4, 8, 1.2, 4);
  pen.windows(46, -26, 2, 3, 3.4, 8, 1.2, 4);
}

function piccadillyCircus(pen: Pen) {
  pen.path('wall', 'M11 2V-26Q25 -31 39 -26V2Z');
  pen.path(
    'lamp',
    'M13 -24Q19 -26.4 24 -27V-17.6Q19 -17.4 13 -15.8ZM26 -27Q32 -26.6 37 -24.4V-15.8Q32 -17.4 26 -17.6Z'
  );
  pen.path('accent', 'M13 -14Q25 -17 37 -14V-5.6Q25 -8.6 13 -5.6Z');
  pen.path('lamp', 'M15 -10.8Q20 -12.2 24 -12.4v2.4Q20 -9.8 15 -8.6ZM30 -10.4a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z');
  pen.arches('lamp', 14, 2, 4, 6, 4, 4.6);
  pen.shape('face', [-34, 2], [-31, -3], [-19, -3], [-16, 2]);
  pen.shape('wall', [-29, -3], [-27, -11], [-23, -11], [-21, -3]);
  pen.disc('face', -25, -11, 5.4, 1.6);
  pen.path(
    'line',
    'M-25 -12.6L-26 -18L-23.4 -22.4M-26 -18L-30 -14.6M-24.6 -20.6L-19.6 -22.4M-19.4 -25.4q2.6 3 -0.4 6.4'
  );
  pen.path('wall', 'M-25 -20.6q-5.4 -1.6 -7.4 -6.4q6.4 0 8.2 5Z');
  pen.disc('wall', -22.8, -23.8, 1.4);
}

function mileEnd(pen: Pen) {
  pen.disc('water', 0, -4, 52, 8);
  pen.path('face', 'M-50 -31H50V-23H42Q38 -8 38 -2H30Q30 -20 0 -21Q-30 -20 -30 -2H-38Q-38 -8 -42 -23H-50Z');
  pen.line('line', [-50, -28.6], [50, -28.6]);
  pen.path('fine', 'M-46 -26h7M-34 -26h7M-20 -26h7M-6 -26h7M8 -26h7M22 -26h7M36 -26h7');
  for (const x of [-34, 0, 34]) tree(pen, x, -31, 10);
  pen.path('accent', 'M-23 -8H20L25 -4.6L20 0H-21Z');
  pen.box('wall', -18, -14, 30, 6);
  pen.windows(-15, -12.4, 5, 1, 5.4, 0, 3, 2.8);
  pen.box('roof', -9, -17.6, 2, 3.6);
  pen.path('line', 'M-8 -18.6q-3 -3 0 -5.6t0 -5');
  for (const x of [-1, 3, 8]) pen.disc('leaf', x, -15, 1.7, 1.3);
}

function towerHill(pen: Pen) {
  pen.box('wall', -24, -48, 48, 48);
  for (const x of [-27, -9, 7, 20]) {
    pen.box('face', x, -55, 7.6, 55);
    pen.dome('roof', x + 3.8, -55, 4.4, 7);
    pen.line('line', [x + 3.8, -62], [x + 3.8, -66]);
  }
  for (let x = -19; x < 20; x += 4.4) pen.box('wall', x, -50, 2, 2.4);
  pen.windows(-16.6, -42, 2, 3, 3.8, 10, 1.6, 5);
  pen.windows(0.4, -42, 2, 3, 3.2, 10, 1.6, 5);
  pen.windows(15.8, -42, 1, 3, 3, 10, 1.6, 5);
  pen.box('face', -41, -14, 82, 14);
  for (let x = -40.4; x < 40; x += 5) pen.box('face', x, -16.6, 2.6, 2.8);
  for (const x of [-42, 33]) {
    pen.box('wall', x, -21, 9, 21);
    pen.windows(x + 3.6, -17, 1, 2, 0, 8, 1.8, 4);
  }
  pen.arch('lamp', -4, 0, 8, 10.6);
  pen.posts('line', -2, 0, 3, 2, 9);
  pen.path('roof', 'M14 -17q1 -3 4 -2.8l1.4 0.8l-1.4 0.6q-0.4 1.8 -2 2.2l-3.4 1.6Z');
}

function towerBridge(pen: Pen) {
  pen.path('line', 'M-68 -8Q-44 -10 -32 -46M68 -8Q44 -10 32 -46');
  pen.posts('fine', -60, -6, 4, 7, 6);
  pen.posts('fine', 39, -6, 4, 7, 6);
  pen.box('face', -70, -8, 140, 4.4);
  pen.box('wall', -20, -58, 40, 3.2);
  pen.box('wall', -20, -52.6, 40, 2.6);
  pen.path('fine', 'M-18 -50l4 -5l4 5l4 -5l4 5l4 -5l4 5l4 -5l4 5');
  for (const x of [-32, 18]) {
    pen.box('wall', x - 1.4, -4, 16.8, 9);
    pen.box('face', x, -64, 14, 60);
    pen.shape('roof', [x - 0.4, -64], [x + 4.6, -78], [x + 9.4, -78], [x + 14.4, -64]);
    for (const turret of [x, x + 14]) {
      pen.line('line', [turret, -58], [turret, -66]);
      pen.gable('roof', turret - 2, -65, 4, 9);
    }
    pen.windows(x + 3, -60, 3, 4, 3.4, 9, 1.6, 5);
    pen.arch('lamp', x + 3.4, -8.4, 7.2, 13);
  }
  pen.lights(0.9, [-52, -10], [-44, -10], [44, -10], [52, -10], [-12, -10], [-4, -10], [4, -10], [12, -10]);
}

function stPauls(pen: Pen) {
  pen.box('wall', -40, -22, 80, 22);
  pen.line('line', [-40, -11], [40, -11]);
  for (const x of [-37, 27]) {
    pen.box('face', x, -36, 10, 36);
    pen.box('wall', x + 1.6, -43, 6.8, 7.4);
    pen.dome('roof', x + 5, -43, 3.8, 7);
    pen.line('line', [x + 5, -50], [x + 5, -54]);
    pen.disc('lamp', x + 5, -31, 2);
  }
  pen.box('face', -17, -40, 34, 15);
  pen.posts('line', -15, -27, 11, 3, 11.6);
  pen.box('wall', -18.4, -42, 36.8, 2.6);
  pen.dome('roof', 0, -42, 16, 23);
  pen.path('fine', 'M-10 -44Q-9 -58 -3 -64M0 -43V-65M10 -44Q9 -58 3 -64');
  pen.box('face', -3, -71, 6, 7);
  pen.dome('roof', 0, -71, 3, 4);
  pen.line('line', [0, -75], [0, -82]);
  pen.line('line', [-2, -79.4], [2, -79.4]);
  pen.gable('face', -15, -22, 30, 8);
  pen.posts('line', -13, 0, 9, 3.25, 21);
  pen.arches('lamp', -7.4, 0, 3, 5.4, 4, 8);
  pen.windows(-24.6, -18.6, 2, 2, 4.4, 10, 1.8, 4.6);
  pen.windows(18.4, -18.6, 2, 2, 4.4, 10, 1.8, 4.6);
}

function bank(pen: Pen) {
  pen.path('wall', 'M-26 0C-32 -26 -28 -52 -20 -60C-12 -52 -8 -26 -14 0Z');
  pen.path('fine', 'M-29 -20L-13 -44M-28.4 -36L-15 -54M-24 -4L-11 -28M-11.6 -20L-27 -44M-12 -34L-25 -53');
  pen.box('face', 14, -50, 11, 50);
  pen.windows(16, -47, 3, 6, 3, 5, 1.4, 2.6);
  pen.box('wall', -27, -19, 54, 19);
  pen.box('face', -17, -20, 34, 20);
  pen.gable('roof', -19, -20, 38, 9.6);
  pen.posts('line', -14.6, -2, 8, 4.2, 17);
  pen.arches('lamp', -13, -2, 7, 4.2, 2, 8.6);
  pen.line('line', [-20, -1.4], [20, -1.4]);
  pen.windows(-24.6, -15, 2, 2, 3.6, 7, 1.6, 4);
  pen.windows(19, -15, 2, 2, 3.6, 7, 1.6, 4);
}

function liverpoolStreet(pen: Pen) {
  pen.box('wall', -31, -20, 62, 20);
  for (const x of [-26, 2]) {
    pen.path('face', `M${x} 0V-20A12 12 0 0 1 ${x + 24} -20V0Z`);
    pen.path('lamp', `M${x + 2.4} -2V-20A9.6 9.6 0 0 1 ${x + 21.6} -20V-2Z`);
    pen.posts('line', x + 6, -3, 4, 4, 22);
    pen.line('line', [x + 2.4, -12], [x + 21.6, -12]);
  }
  pen.box('accent', -4.4, -40, 8.8, 40);
  pen.gable('roof', -5.6, -40, 11.2, 9);
  pen.disc('lamp', 0, -34.6, 2.7);
  pen.path('roof', 'M-23 0V-6.4a5 5 0 0 1 10 0V0ZM12 0V-6.4a5 5 0 0 1 10 0V0Z');
  pen.lights(1, [-20, -3], [-16, -3], [15, -3], [19, -3]);
}

export const WATERLOO_FOOT: Spot = [400, 742];
export const EYE_HUB: Spot = [0, -40];
export const EYE_RADIUS = 35;

function waterloo(pen: Pen) {
  pen.line('line', [-15, 4], [0, -40], [15, 4]);
  pen.line('line', [-10, 4], [0, -40], [10, 4]);
  pen.box('face', -20, 2, 40, 4);
  pen.lights(0.9, [-12, 3.6], [-4, 3.6], [4, 3.6], [12, 3.6]);
}

export function eyeWheel(pen: Pen) {
  const rim = (r: number, i: number, of: number): Spot => {
    const angle = (i / of) * Math.PI * 2;
    return [Math.cos(angle) * r, Math.sin(angle) * r];
  };
  for (let i = 0; i < 16; i++) pen.line('fine', [0, 0], rim(EYE_RADIUS - 2, i, 16));
  pen.disc('line', 0, 0, EYE_RADIUS - 2);
  pen.disc('line', 0, 0, EYE_RADIUS - 5);
  pen.disc('wall', 0, 0, 3);
  for (let i = 0; i < 16; i++) pen.lights(1.9, rim(EYE_RADIUS, i, 16));
}

function bondStreet(pen: Pen) {
  pen.path('beam', 'M0 -44m-26 8a27 27 0 0 1 52 0Z');
  for (let i = 0; i < 9; i++) {
    const angle = Math.PI * (1.1 + (i / 8) * 0.8);
    const [x, y] = [Math.cos(angle) * 25, -38 + Math.sin(angle) * 22];
    pen.line('line', [0, -36], [x, y]);
    pen.lights(1.5, [x, y]);
  }
  pen.box('wall', -42, -34, 28, 34);
  pen.box('wall', 14, -34, 28, 34);
  pen.box('face', -14, -38, 28, 38);
  for (const x of [-43, 13]) pen.shape('roof', [x, -34], [x + 4, -40], [x + 26, -40], [x + 30, -34]);
  pen.windows(-38, -30, 4, 2, 6, 8.6, 2.4, 5);
  pen.windows(18, -30, 4, 2, 6, 8.6, 2.4, 5);
  pen.windows(-9.6, -33, 3, 2, 7.4, 9.4, 3, 5.6);
  for (const x of [-41, 15]) {
    pen.box('lamp', x + 2, -9, 9, 9);
    pen.box('lamp', x + 14.6, -9, 9, 9);
    pen.path('accent', `M${x + 1} -14H${x + 25}L${x + 27} -9q-2.3 2 -4.6 0t-4.7 0t-4.7 0t-4.7 0t-4.7 0t-4.8 0Z`);
  }
  pen.box('roof', -4, -11.6, 8, 11.6);
  pen.lights(1.2, [-8, -11], [8, -11]);
}

function battersea(pen: Pen) {
  for (const x of [-38, -23, 16, 31]) {
    pen.shape('face', [x, -28], [x + 1.2, -60], [x + 5.8, -60], [x + 7, -28]);
    pen.box('wall', x + 0.6, -62, 5.8, 3);
    pen.posts('fine', x + 2.6, -30, 2, 2, 28);
  }
  pen.path('line', 'M-34.6 -64c-3 -4 3 -5 0 -9s2 -5 0 -8M34.6 -64c-3 -4 3 -5 0 -9s2 -5 0 -8');
  pen.box('wall', -41, -30, 28, 30);
  pen.box('wall', 13, -30, 28, 30);
  pen.shape('accent', [-14, 0], [-14, -36], [-9, -36], [-9, -40], [9, -40], [9, -36], [14, -36], [14, 0]);
  pen.posts('line', -9, -3, 7, 3, 30);
  for (const x of [-37, -25, 17, 29]) {
    pen.box('lamp', x, -25, 1.8, 19);
    pen.box('lamp', x + 4, -25, 1.8, 19);
  }
  pen.arches('lamp', -10.6, 0, 4, 5.8, 4, 6);
}

function holborn(pen: Pen) {
  pen.box('wall', -44, -26, 70, 26);
  pen.shape('roof', [-44, -26], [-40, -34], [22, -34], [26, -26]);
  for (const x of [-46, -14, 8]) {
    pen.box('face', x, -34, 6, 34);
    pen.gable('roof', x - 1.2, -34, 8.4, 13);
  }
  pen.gable('face', -8, -26, 16, 13);
  pen.disc('lamp', 0, -26, 3.8);
  pen.path('line', 'M0 -29.8V-22.2M-3.8 -26H3.8');
  pen.arch('lamp', -5, 0, 10, 15);
  pen.arch('line', -2.6, 0, 5.2, 11);
  pen.arches('lamp', -37, -14, 4, 5.4, 3, 7.4);
  pen.arches('lamp', -37, -2, 4, 5.4, 3, 8);
  pen.box('wall', 26, -44, 14, 44);
  pen.box('face', 24.6, -56, 16.8, 13);
  pen.shape('roof', [24, -56], [29, -66], [31, -66], [33, -78], [35, -66], [37, -66], [42, -56]);
  pen.disc('lamp', 33, -49.6, 4.6);
  pen.line('line', [33, -49.6], [33, -52.8]);
  pen.line('line', [33, -49.6], [35.4, -48.4]);
  pen.windows(29.2, -38, 2, 3, 5, 10, 2.2, 6);
}

export function terrace(pen: Pen) {
  pen.box('wall', -17, -22, 17, 22);
  pen.gable('roof', -18, -22, 19, 9);
  pen.box('face', 0, -26, 17, 26);
  pen.gable('roof', -1, -26, 19, 8);
  pen.box('roof', 10, -36, 3.4, 7);
  pen.windows(-14, -18, 2, 2, 6.4, 8, 2.8, 4.4);
  pen.windows(3, -22, 2, 2, 6.8, 8.4, 2.8, 4.6);
  pen.arch('lamp', -6, 0, 3.8, 7);
  pen.arch('lamp', 10.6, 0, 3.8, 7);
  lantern(pen, 21, 0, 12);
}

export const ARTWORK: Readonly<Record<number, Artwork>> = {
  [REGENTS_PARK]: { foot: [284, 114], width: 150, height: 50, draw: regentsPark },
  [MARYLEBONE]: { foot: [450, 80], width: 56, height: 54, draw: marylebone },
  [BAKER_STREET]: { foot: [701, 108], width: 52, height: 58, draw: bakerStreet },
  [CAMDEN_MARKET]: { foot: [798, 80], width: 88, height: 42, draw: camdenMarket },
  [KINGS_CROSS]: { foot: [303, 280], width: 62, height: 64, draw: kingsCross },
  [NOTTING_HILL]: { foot: [200, 274], width: 64, height: 42, draw: nottingHill },
  [HYDE_PARK]: { foot: [552, 276], width: 140, height: 50, draw: hydePark },
  [OXFORD_CIRCUS]: { foot: [700, 334], width: 66, height: 54, draw: oxfordCircus },
  [CHINATOWN]: { foot: [951, 300], width: 50, height: 42, draw: chinatown },
  [PICCADILLY_CIRCUS]: { foot: [400, 386], width: 74, height: 32, draw: piccadillyCircus },
  [TRAFALGAR_SQUARE]: { foot: [925, 386], width: 26, height: 70, draw: trafalgarSquare },
  [COVENT_GARDEN]: { foot: [945, 426], width: 48, height: 32, draw: coventGarden },
  [LEICESTER_SQUARE]: { foot: [1050, 336], width: 54, height: 50, draw: leicesterSquare },
  [NATURAL_HISTORY_MUSEUM]: { foot: [102, 482], width: 106, height: 56, draw: naturalHistoryMuseum },
  [BUCKINGHAM_PALACE]: { foot: [692, 422], width: 62, height: 42, draw: buckinghamPalace },
  [SOMERSET_HOUSE]: { foot: [893, 424], width: 52, height: 44, draw: somersetHouse },
  [MILE_END]: { foot: [425, 533], width: 104, height: 42, draw: mileEnd },
  [WESTMINSTER]: { foot: [699, 488], width: 68, height: 92, draw: westminster },
  [TOWER_BRIDGE]: { foot: [1000, 479], width: 140, height: 80, draw: towerBridge },
  [TOWER_HILL]: { foot: [904, 583], width: 84, height: 64, draw: towerHill },
  [ST_PAULS]: { foot: [599, 634], width: 82, height: 82, draw: stPauls },
  [BANK]: { foot: [503, 632], width: 58, height: 60, draw: bank },
  [LIVERPOOL_STREET]: { foot: [955, 722], width: 64, height: 50, draw: liverpoolStreet },
  [WATERLOO]: { foot: WATERLOO_FOOT, width: 76, height: 78, draw: waterloo },
  [BOND_STREET]: { foot: [676, 788], width: 88, height: 62, draw: bondStreet },
  [BATTERSEA]: { foot: [316, 828], width: 84, height: 64, draw: battersea },
  [HOLBORN]: { foot: [869, 838], width: 92, height: 78, draw: holborn },
};
