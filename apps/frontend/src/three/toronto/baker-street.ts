import * as THREE from 'three';
import { bystanders } from '../bystanders';
import type { UvRect } from '../mesh-batch';
import { cutLetters } from '../raised-word';
import { cutOut, oval, studyShade } from '../stagecraft/baker-street-shade';
import { clearOut } from '../stagecraft/camden-market-tools';
import { BULB, type Layer, lit, type Point, type StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { shelter } from './pieces';
import { rocco } from './rocco';
import { lamplit, notice, shopBoard } from './signs';

const FACE = -18.6;
const CHASE = ['glow', 'pulse', 'beat'] as const satisfies readonly Layer[];
const [WARM, WHITE] = [0xffc04a, 0xffe9bd];
const [TEAL, CREAM] = ['#0f5a60', '#ffe9b8'];
const LETTER = { face: CREAM, edge: '#0a3a3f', font: '800 {} "Gill Sans", "Trebuchet MS", sans-serif' };

const PROWLER = [
  oval(0.02, 0.42, 0.34, 0.42),
  oval(0.06, 0.98, 0.29, 0.23),
  cutOut([
    [-0.2, 1.1],
    [-0.17, 1.36],
    [0.02, 1.18],
  ]),
  cutOut([
    [0.13, 1.18],
    [0.31, 1.35],
    [0.32, 1.08],
  ]),
  cutOut([
    [0.28, 1.03],
    [0.45, 0.93],
    [0.28, 0.87],
  ]),
  oval(-0.4, 0.2, 0.18, 0.13),
  oval(-0.53, 0.38, 0.12, 0.2),
];

/** A row of bulbs, every third one on the same beat, so that the light runs along it. */
function bulbs(kit: StreetKit, from: Point, to: Point, colour = WARM, apart = 0.34) {
  const run = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const count = Math.max(2, Math.round(run / (kit.fine ? apart : apart * 1.8)));
  const r = kit.fine ? 0.085 : 0.12;
  for (let i = 0; i <= count; i++) {
    const at = (axis: 0 | 1 | 2) => from[axis] + ((to[axis] - from[axis]) * i) / count;
    kit.shape(BULB, CHASE[i % 3], lit(colour, 1.7), [at(0), at(1), at(2)], [r, r, r]);
  }
}

function litBoard(kit: StreetKit, picture: UvRect, [x, y, z]: Point, [w, h]: readonly [number, number], rows = 1) {
  const edge = 0.26 * rows + 0.1;
  kit.box('solid', 0x0c454b, [x, y - edge, z - 0.15], [w + edge * 2, h + edge * 2, 0.3]);
  kit.pane(picture, x, y, z + 0.02, w, h);
  for (let row = 0; row < rows; row++) {
    const out = 0.17 + row * 0.26;
    const [l, r, b, t, front] = [x - w / 2 - out, x + w / 2 + out, y - out, y + h + out, z + 0.08];
    const colour = row % 2 ? WHITE : WARM;
    bulbs(kit, [l, b, front], [r, b, front], colour);
    bulbs(kit, [r, b, front], [r, t, front], colour);
    bulbs(kit, [r, t, front], [l, t, front], colour);
    bulbs(kit, [l, t, front], [l, b, front], colour);
  }
}

function sunburst(kit: StreetKit, [x, y, z]: Point) {
  for (let i = 0; i <= 8; i++) {
    const angle = 0.2 + (i / 8) * (Math.PI - 0.4);
    const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
    const reach = i % 2 ? 2 : 2.7;
    const [from, to]: Point[] = [
      [x + dx * 0.7, y + dy * 0.7, z],
      [x + dx * reach, y + dy * reach, z],
    ];
    kit.rod('solid', 0x0c454b, from, to, 0.07);
    bulbs(kit, [from[0], from[1], z + 0.1], [to[0], to[1], z + 0.1], i % 2 ? WHITE : WARM, 0.3);
  }
}

export const bakerStreet: Restyle = {
  without: ['study-shadow'],
  atlas: [1024, 512],
  signs: {
    plate: shopBoard('MIRVISH VILLAGE', '#1f4a7c'),
    shop: cutLetters({ ...LETTER, text: 'BARGAINS & BINS', glow: 0.5 }),
    number: cutLetters({ ...LETTER, text: 'OPEN', glow: 0.4 }),
    station: cutLetters({ ...LETTER, text: 'STATION', glow: 0.4 }),
    trains: cutLetters({ ...LETTER, text: 'TRAINS?', glow: 0.4 }),
  },
  add: (stage) => {
    const { kit, atlas, group, london, quality, fine, onTick } = stage;
    clearOut(london, (x, y, z) => y > 0.1 && y < 2.2 && Math.hypot(x + 2.35, z + 16.6) < 0.5);
    const name = atlas.cell('burrow', 1000, 190, shopBoard('BARGAIN BURROW', TEAL, CREAM, 0.9));
    const crest = atlas.cell('crest', 500, 70, shopBoard('2,000 BULBS · 1 CASHIER', '#7a3b12', CREAM, 0.8));
    const refunds = atlas.cell(
      'refunds',
      386,
      180,
      notice({ lines: ['NO REFUNDS.', 'NO EXIT EITHER.'], field: CREAM, ink: TEAL })
    );
    const advert = atlas.cell(
      'advert',
      96,
      170,
      lamplit(notice({ lines: ['NEXT', 'BUS', 'SOON-', 'ISH'], field: '#2f4f7a', ink: '#ffffff' }))
    );
    const spring = atlas.cell('spring', 540, 90, shopBoard('IN BY NINE, OUT BY SPRING', CREAM, TEAL, 0.4));

    litBoard(kit, name, [0, 7.85, FACE + 0.75], [13.4, 2.5], 2);
    litBoard(kit, crest, [0, 11.35, FACE + 0.6], [8.2, 1.14]);
    sunburst(kit, [0, 12.75, FACE + 0.5]);
    litBoard(kit, refunds, [-4.65, 4.72, FACE + 0.5], [4.2, 1.96]);
    litBoard(kit, spring, [4.7, 3.98, FACE + 1.15], [3.9, 0.65]);
    for (const x of [-7.28, -1.98, 1.98, 7.28]) bulbs(kit, [x, 0.7, FACE + 0.32], [x, 6.9, FACE + 0.32], WHITE, 0.4);
    onTick((t) => {
      const beat = Math.floor(t * 3) % 3;
      CHASE.forEach((layer, i) => {
        const row = group.getObjectByName(`set-${layer}`);
        if (row instanceof THREE.Mesh && row.material instanceof THREE.MeshBasicMaterial)
          row.material.color.setScalar(i === beat ? 1.15 : 0.5);
      });
    });
    studyShade(stage, PROWLER, 0x1c120e);

    shelter(stage, [3.9, 0.06, -14.4], advert);
    rocco(kit, [3.4, 0.55, -15.2], { size: 0.95, yaw: 0.1 });
    if (!fine) return;
    onTick(
      bystanders(group, {
        seed: 1986,
        quality,
        wardrobe: 'toronto',
        ground: 0.066,
        people: [{ at: [4.6, -14.7], yaw: 0.5, wears: { beard: true, hat: { kind: 'beanie', colour: 0x2f5d8a } } }],
      })
    );
  },
};
