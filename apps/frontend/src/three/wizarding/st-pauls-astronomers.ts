import * as THREE from 'three';
import { WHOLE } from '../court-kit';
import { DISC } from '../front-shapes';
import { makeRng } from '../rng';
import { type StillLook, type StillPose, stillFigure } from '../still-figure';
import type { Point, StreetKit } from '../street-kit';
import { candlestick, roundTable } from '../wizard-lamps';
import { spyglass, tripod } from '../wizard-optics';
import { bookPile } from '../wizard-props';

const WOOD = 0x6e4426;

export function statuette(kit: StreetKit, look: StillLook, pose: StillPose, [x, y, z]: Point, yaw: number) {
  const { body, head } = stillFigure(look, pose, 'far');
  kit.at(x, y, z, yaw, () => {
    for (const part of [body, ...head]) {
      kit.shape(part, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
      part.dispose();
    }
  });
}

const scholar = (coat: number, hat: number, more: Partial<StillLook> = {}): StillLook => ({
  skin: 0xd9a681,
  hair: 0xd8d2c8,
  hairstyle: 'long',
  hat: { kind: 'wizard', colour: hat },
  cut: 'robe',
  coat,
  legs: 0x17141d,
  shoes: 0x1a1518,
  shirt: 0xe8dcc0,
  ...more,
});

const STANDING = {
  hips: 0.95,
  feet: [
    [0.1, 0.08, 0.04],
    [-0.1, 0.08, -0.02],
  ],
} as const;

/** Its eyepiece is 1.45 m up, over the place given, and it looks along z. */
function standingGlass(kit: StreetKit) {
  tripod(kit, spyglass(kit, { eye: [0, 1.45, -0.06], end: [0, 2.34, 1.1] }), 0, 0.52);
}

const TABLE_TOP = 0.76;

function chartTable(kit: StreetKit) {
  roundTable(kit, [0, 0, 0], [0.58, TABLE_TOP], WOOD);
  bookPile(kit, makeRng(140), [-0.3, TABLE_TOP, -0.2], 4);
  candlestick(kit, [0.34, TABLE_TOP, -0.16]);
  kit.at(0.04, TABLE_TOP, 0.24, 0.2, () => {
    kit.shape(CHART, 'solid', 0xffffff, [0, 0, 0], WHOLE);
    for (const [x, z, r] of [
      [-0.09, 0.02, 0.014],
      [-0.02, -0.05, 0.02],
      [0.06, 0.03, 0.012],
      [0.12, -0.02, 0.016],
    ])
      kit.shape(DISC, 'solid', 0x2f3f8e, [x, 0.0035, z], [r, r, 1], [-Math.PI / 2, 0, 0]);
  });
}

const CHART = (() => {
  const [long, wide, steps] = [0.46, 0.3, 16];
  const made = new THREE.PlaneGeometry(long, wide, steps, 1).rotateX(-Math.PI / 2);
  const { position } = made.attributes;
  const tones = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i) / (long / 2);
    const curl = Math.max(0, Math.abs(u) - 0.72) / 0.28;
    const turn = curl * 4.2;
    position.setX(i, Math.sign(u) * ((long / 2) * Math.min(0.72, Math.abs(u)) + Math.sin(turn) * 0.018));
    position.setY(i, 0.002 + (1 - Math.cos(turn)) * 0.018);
    new THREE.Color(0xe6d3a4).multiplyScalar(1 - 0.25 * curl).toArray(tones, i * 3);
  }
  made.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  made.computeVertexNormals();
  return made;
})();

export function astronomers(kit: StreetKit) {
  kit.at(-4.6, 0.06, -20.6, 2.5, () => {
    standingGlass(kit);
    const peering: StillPose = {
      ...STANDING,
      lean: 0.18,
      nod: -0.3,
      hands: [
        [0.12, 1.42, 0.2],
        [-0.16, 1.3, 0.3],
      ],
    };
    statuette(kit, scholar(0x3a2a6e, 0x3a2a6e, { beard: true }), peering, [0.02, 0, -0.28], 0);
  });
  if (!kit.fine) return;
  const pointing: StillPose = {
    ...STANDING,
    nod: -0.5,
    hands: [
      [0.52, 1.95, 0.32],
      [-0.24, 1.02, 0.24],
    ],
  };
  const noting: StillPose = {
    ...STANDING,
    nod: 0.3,
    hands: [
      [0.13, 1.18, 0.33],
      [-0.12, 1.2, 0.34],
    ],
  };
  statuette(kit, scholar(0x7a2430, 0x2a1a24, { hair: 0x6a3420 }), pointing, [4.1, 0.06, -21.4], 2.6);
  statuette(kit, scholar(0x23563f, 0x1c3a2c, { hair: 0x2a2020, skin: 0x8a5a3c }), noting, [5.1, 0.06, -20.7], -2);
  kit.at(5.1, 0.06, -20.7, -2, () => {
    kit.slab('solid', 0x5a3820, [0, 1.225, 0.42], [0.36, 0.44, 0.014], [0.87, 0, 0]);
    kit.slab('solid', 0xe6d3a4, [0, 1.236, 0.412], [0.3, 0.38, 0.006], [0.87, 0, 0]);
    for (let i = 0; i < 5; i++)
      kit.slab(
        'solid',
        0x4a4a7e,
        [-0.02 * (i % 2), 1.341 - i * 0.041, 0.527 - i * 0.049],
        [0.22 - (i % 3) * 0.04, 0.008, 0.004],
        [0.87, 0, 0]
      );
  });
  kit.at(3.1, 0.06, -21.2, 0.4, () => chartTable(kit));
}
