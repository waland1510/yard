import type { SmallScene } from './drawn-cities';
import type { Pen } from './pen';
import { condo, goose, raccoon } from './toronto-art-pieces';

/** It has never caught one. Several work there. */
function raccoonControl(pen: Pen) {
  pen.box('wall', -34, -34, 74, 34);
  pen.box('roof', -36, -37, 78, 3.6);
  pen.box('accent', -30, -33, 66, 10);
  pen.write('RACCOON CONTROL', 3, -26, 5.8);
  for (const x of [-29, -15, 14, 28]) {
    pen.box('roof', x, -19, 9, 8);
    pen.lights(0.9, [x + 3, -14.6], [x + 6, -14.6]);
  }
  pen.windows(-29, -8, 2, 1, 14, 0, 9, 5);
  pen.windows(14, -8, 2, 1, 14, 0, 9, 5);
  pen.box('face', -3, -17, 13, 17);
  pen.arch('lamp', -0.6, 0, 8.2, 13);
  raccoon(pen, -20, -37, 1.05);
  raccoon(pen, 22, -37, 0.9, -1);
  pen.line('line', [-49, 0], [-49, -14]);
  pen.box('face', -58, -25, 18, 12);
  pen.write('CAUGHT', -49, -20.4, 3.4);
  pen.write('0', -49, -14.6, 5);
  pen.path('leaf', 'M44 0L45 -13H55L54 0Z');
  pen.path('leaf', 'M43 -14L55 -20L56 -17L44 -11Z');
  raccoon(pen, 49.4, -11, 0.5);
  pen.path('leaf', 'M44.4 -9H54.8L54 0H45Z');
}

/** Fifteen minutes across. The queue is the voyage. */
function islandFerry(pen: Pen) {
  pen.disc('water', 0, 0, 52, 9);
  pen.path('wall', 'M-46 -16H46L38 1H-38Z');
  pen.path('accent', 'M-41.6 -7H41.6L38 1H-38Z');
  pen.write('EVENTUALLY', 0, -9, 6);
  pen.box('face', -38, -29, 76, 13);
  pen.windows(-35, -26, 13, 1, 5.5, 0, 3.4, 6);
  pen.box('roof', -40, -31, 80, 2.6);
  pen.box('face', -28, -42, 56, 11);
  pen.windows(-25, -39, 9, 1, 5.7, 0, 3.4, 5);
  pen.box('roof', -31, -44, 62, 2.6);
  pen.box('wall', -8, -53, 16, 9);
  pen.windows(-6, -51, 3, 1, 4.4, 0, 3, 4);
  pen.shape('accent', [14, -44], [15, -58], [22, -58], [23, -44]);
  pen.box('roof', 14.4, -60, 8, 3);
  pen.line('line', [-22, -44], [-22, -60]);
  pen.shape('accent', [-22, -60], [-12, -58], [-22, -55]);
  for (const x of [-34, 34]) pen.disc('line', x, -12, 2);
  pen.lights(1.1, [-44, -18], [44, -18], [0, -55]);
  pen.path('fine', 'M-48 5q4 -2.4 8 0t8 0M20 6q4 -2.4 8 0t8 0');
}

/** The one thing in the city that everybody can find. */
function tower(pen: Pen) {
  condo(pen, -29, 0, 14, 56, 'wall');
  condo(pen, 14, 0, 15, 68, 'wall');
  pen.shape('face', [-8, 0], [-2, -84], [2, -84], [8, 0]);
  pen.path('fine', 'M-3 0L-0.8 -82M3 0L0.8 -82');
  pen.shape('wall', [-5, -84], [-9, -89], [9, -89], [5, -84]);
  pen.disc('face', 0, -90, 10.4, 3.4);
  pen.lights(0.8, [-7.4, -90], [-3.8, -89], [0, -88.6], [3.8, -89], [7.4, -90]);
  pen.shape('roof', [-7, -92], [-4.4, -96], [4.4, -96], [7, -92]);
  pen.shape('face', [-1.8, -96], [-1.2, -112], [1.2, -112], [1.8, -96]);
  pen.disc('wall', 0, -108, 3, 1.6);
  pen.line('line', [0, -112], [0, -129]);
  pen.disc('accent', 0, -129, 1.4);
  condo(pen, -17, 0, 11, 34);
  condo(pen, 7, 0, 11, 42);
}

export const TORONTO_SCENES: readonly SmallScene[] = [
  { foot: [592, 534], width: 116, height: 64, draw: raccoonControl },
  { foot: [1092, 566], width: 108, height: 64, draw: islandFerry },
  { foot: [1050, 228], width: 60, height: 130, draw: tower },
  { foot: [252, 474], width: 26, height: 30, draw: (pen) => goose(pen, 0, 0) },
  { foot: [286, 480], width: 26, height: 30, draw: (pen) => goose(pen, 0, 0, 1.05, -1) },
];
