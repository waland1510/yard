import * as THREE from 'three';
import { heart, SWEETS } from '../confections';
import { LID } from '../dream-lids';
import { DRUM, RING } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import { around, awning, curvedSign } from '../stagecraft/oxford-circus-corner';
import { paintedFront } from '../stagecraft/oxford-circus-facade';
import { relit } from '../stagecraft/piccadilly-circus-plan';
import type { StreetAtlas } from '../street-atlas';
import { lit, type StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { bead } from './blooms';
import { bag, glint, shelves, shoeBoard, sugarBoard } from './oxford-circus-art';
import { heelWindows } from './oxford-circus-heels';
import { shoeSaloon } from './oxford-circus-saloon';
import { chorusLine, starShoe } from './oxford-circus-show';
import { bow } from './ribbon-bow';

const [CREAM, PINK, HOT, GOLD, MINT] = [0xfff3e6, 0xff9fc8, 0xf23a92, 0xf3c14e, 0xa8e6dc];
const STAND = { y: 14.3, z: -17.5 };
const CAR_PAINTS = [0xff8fbe, 0xfff1e4, 0xa8e6dc, 0xffd36e];

/** As tall as the first floor, with the tissue paper still in it. */
function shoppingBag(kit: StreetKit, face: UvRect, [w, h, d]: readonly [number, number, number], colour: number) {
  kit.box('trim', colour, [0, 0.06, 0], [w, h, d]);
  kit.pane(face, 0, 0.08, d / 2 + 0.015, w * 0.985, h * 0.985);
  kit.box('trim', GOLD, [0, h + 0.03, 0], [w + 0.04, 0.05, d + 0.04]);
  for (const side of [-1, 1]) kit.shape(RING, 'trim', GOLD, [0, h, side * d * 0.36], [w * 0.2, w * 0.24, 0.6]);
  for (let i = 0; i < 7; i++)
    kit.shape(
      DRUM,
      'trim',
      i % 2 ? 0xffffff : MINT,
      [((i + 0.5) / 7 - 0.5) * w * 0.86, h - 0.2, (i % 3) * 0.12 - 0.1],
      [w * 0.09, 0.5 + (i % 3) * 0.16, 0.05],
      [0, i, (i % 2 ? 1 : -1) * 0.2]
    );
}

function shoeBoxes(kit: StreetKit, side: number) {
  let y = 13.84;
  for (const [i, [w, h]] of [
    [2.5, 0.95],
    [2, 0.8],
    [2.2, 0.85],
    [1.5, 0.7],
  ].entries()) {
    around(kit, side * 0.56, -0.9, () =>
      kit.at((i % 2 ? 0.16 : -0.14) * side, 0, 0, (i - 1.4) * 0.16, () => {
        const colour = SWEETS[(i * 2 + (side < 0 ? 0 : 3)) % SWEETS.length];
        kit.box('trim', colour, [0, y, 0], [w, h, 1.3]);
        kit.box('trim', CREAM, [0, y + h * 0.74, 0], [w + 0.1, h * 0.26, 1.4]);
        kit.box('trim', HOT, [0, y, 0.67], [0.16, h, 0.05]);
        if (i === 3) bow(kit, [0, y + h + 0.3, 0.3], 0.95, HOT);
      })
    );
    y += h;
  }
}

/** A shop-window stand, only rather larger. */
function shoeStand(kit: StreetKit) {
  const { y, z } = STAND;
  for (const [low, r, tall, colour] of [
    [-0.76, 1.35, 0.3, PINK],
    [-0.46, 1, 0.22, CREAM],
  ] as const) {
    kit.shape(DRUM, 'trim', colour, [0, y + low, z - 0.5], [r, tall, r]);
    kit.shape(LID, 'trim', colour, [0, y + low + tall, z - 0.5], [r, r, 1], [-Math.PI / 2, 0, 0]);
  }
  kit.rod('trim', GOLD, [0.2, y - 0.3, z - 0.5], [0.2, y + 0.9, z - 0.1], 0.13);
  for (const side of [-1, 1]) heart(kit, [side * 1.3, y - 0.95, z + 0.6], 0.8, HOT);
}

/** Over the stage doors of London's theatre; see oxford-ends.ts and oxford-plain.ts. */
function sideDoors(kit: StreetKit, atlas: StreetAtlas) {
  for (const [side, text, ink] of [
    [-1, 'Heel hospital', '#e0237c'],
    [1, 'Deliveries', '#6a49b4'],
  ] as const) {
    const board = atlas.cell(text, 300, 65, sugarBoard(text, '#fff3e6', ink, true, 0.7));
    around(kit, (side * Math.PI) / 4, 0, () =>
      kit.pane(board, side * 0.86, kit.fine ? 2.655 : 2.785, -2.034, 1.34, 0.29)
    );
  }
}

function garland(kit: StreetKit) {
  const buds = kit.fine ? 15 : 7;
  for (let swag = 0; swag < 8; swag++) {
    for (let i = 0; i < buds; i++) {
      const t = (i + 0.5) / buds;
      around(kit, ((swag + t) / 8 - 0.5) * 1.52, 0.9, () =>
        bead(kit, 'trim', SWEETS[(i + swag) % 3], [0, 12.3 - Math.sin(t * Math.PI) * 0.62, 0], 0.17 + (i % 3) * 0.03, i)
      );
    }
    around(kit, (swag / 8 - 0.5) * 1.52, 1, () => heart(kit, [0, 12, 0], 0.66, GOLD));
  }
}

export const oxfordCircus: Restyle = {
  paint: (colour, { glows }) => {
    if (glows && colour.b > colour.g * 1.2) colour.copy(lit(0xff8fc4, 1.6));
  },
  without: [
    'oxford-painted-front',
    'oxford-ribbon',
    'oxford-searchlight',
    'oxford-shop-name',
    'oxford-marquee',
    'oxford-bills',
    'shop-ware',
  ],
  atlas: [1624, 1180],
  *add({ kit, atlas, group, london, quality, fine, onTick, keep }) {
    relit(london, [0xffb0d0, 0xffd9b0], 0.45);
    const cars = london.getObjectByName('cross-traffic');
    if (cars instanceof THREE.InstancedMesh)
      for (let i = 0; i < cars.count; i++) cars.setColorAt(i, new THREE.Color(CAR_PAINTS[i % CAR_PAINTS.length]));
    if (!fine)
      keep(
        paintedFront(group, {
          stone: '#f7cfdf',
          shade: '#fff0e8',
          frame: '#fff6f0',
          glass: ['#bfe6f2', '#ffd9e8'],
          door: '#f59bc0',
        })
      );
    curvedSign(kit, atlas.cell('name', 1600, 208, shoeBoard), { out: 0.3, span: 1.5, y: 4.98, height: 2.98 });
    curvedSign(kit, atlas.cell('marquee', 720, 92, sugarBoard('SHOES!  SHOES!  SHOES!', '#fff3e6', '#e0237c')), {
      out: 1.7,
      span: 0.448,
      y: 3.2,
      height: 0.95,
    });
    const names = [
      atlas.cell('left', 400, 84, sugarBoard('High Heels', '#5fc4b0', '#ffffff', true, 0.84)),
      atlas.cell('right', 400, 84, sugarBoard('Handbags', '#b08ae6', '#ffffff', true, 0.84)),
    ];
    const windows = fine
      ? []
      : [
          atlas.cell('window-0', 256, 296, shelves('shoes', '#ffd3e5')),
          atlas.cell('window-1', 256, 296, shelves('shoes', '#d6f1ea')),
          atlas.cell('window-2', 256, 296, shelves('handbags', '#e6dcfb')),
        ];
    const bags = [
      atlas.cell('bag-0', 220, 370, bag(['Just', 'one'], '#ff6fae', '#e0237c', true)),
      atlas.cell('bag-1', 220, 370, bag(['more', 'pair'], '#8fdccd', '#1f8f7a', false)),
    ];
    for (const [i, side] of [-1, 1].entries()) {
      curvedSign(kit, names[i], { out: 0.24, span: 0.3, at: side * 0.6, y: 3.4, height: 0.92 });
      awning(kit, {
        from: side * 0.59 - 0.2,
        to: side * 0.59 + 0.2,
        y: 3.32,
        drop: 0.55,
        out: 1.2,
        stripes: fine ? 12 : 6,
        colours: [side < 0 ? PINK : 0xc6b2f2, CREAM],
      });
      if (!fine)
        for (let bay = 0; bay < 3; bay++)
          around(kit, side * (0.208 + bay * 0.117) * (Math.PI / 2), 0.13, () =>
            kit.pane(windows[side < 0 ? bay % 2 : 2], 0, 0.5, 0, 2.3, 2.66)
          );
      around(kit, side * 0.3, 0.72, () => shoppingBag(kit, bags[i], [2.4, 4.1, 0.85], side < 0 ? HOT : 0x5fc4b0));
      shoeBoxes(kit, side);
    }
    around(kit, -0.405, 0.8, () => shoppingBag(kit, bags[1], [1.25, 2.1, 0.55], 0x5fc4b0));
    around(kit, 0.405, 0.8, () => shoppingBag(kit, bags[0], [1.25, 2.1, 0.55], HOT));
    garland(kit);
    shoeStand(kit);
    if (fine) {
      yield;
      onTick(shoeSaloon({ kit, atlas, group, quality }));
      yield;
      heelWindows(group);
    }
    sideDoors(kit, atlas);
    yield;
    onTick(starShoe(group, keep(glint()), fine, STAND.y, STAND.z));
    yield;
    onTick(chorusLine(group, fine));
  },
};
