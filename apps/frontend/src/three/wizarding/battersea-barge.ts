import * as THREE from 'three';
import { WHOLE } from '../court-kit';
import { BREEDS, beastBody } from '../figure-beasts';
import { CONE } from '../front-shapes';
import { gunwale, type Hull, hull } from '../river-craft';
import type { StillLook } from '../still-figure';
import { DOME, lit, type Point, type StreetKit, tinted } from '../street-kit';
import { stormLantern } from '../wizard-lamps';
import { type Inlay, inlaid } from '../wizard-lathe';
import { punter } from './tower-bridge-flotilla';

const BARGE: Hull = { beam: 1.75, stern: -5.6, bow: 5.6, keel: -0.3, deck: 1.05, sheer: 0.9 };
const [OAK, IRON, BRASS] = [0x6b4730, 0x35303c, 0xc9963f];
const [STAVE, HOOP, INSIDE, GINGER] = [0x8a5c38, 0x2c2830, 0x1a1418, 0xc4733a];
const BUBBLE = new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI * 0.6);

const BARREL: readonly Inlay[] = [
  [0.32, 0, STAVE],
  [0.365, 0.16, STAVE],
  [0.372, 0.16, HOOP],
  [0.382, 0.25, HOOP],
  [0.378, 0.25, STAVE],
  [0.396, 0.48, 0x9a6a42],
  [0.378, 0.7, STAVE],
  [0.382, 0.7, HOOP],
  [0.372, 0.79, HOOP],
  [0.365, 0.79, STAVE],
  [0.33, 0.95, 0x9a6a42],
  [0.29, 0.95, INSIDE],
  [0.29, 0.86, INSIDE],
];
const PLAIN_BARREL = BARREL.filter((_, i) => [0, 5, 10, 11].includes(i));

function barrel(kit: StreetKit, [x, y, z]: Point, colour: number) {
  const made = inlaid(kit.fine ? BARREL : PLAIN_BARREL, kit.fine ? 14 : 8);
  kit.shape(made, 'solid', 0xffffff, [x, y, z], WHOLE, [0, x * 3 + z, 0]);
  made.dispose();
  kit.shape(DOME, 'glow', lit(colour, 1.4), [x, y + 0.88, z], [0.29, 0.14, 0.29]);
}

const VAT: readonly Inlay[] = [
  [0.3, 0, IRON],
  [0.62, 0.07, IRON],
  [0.9, 0.32, 0x453f4e],
  [1, 0.7, 0x4c4656],
  [0.97, 0.95, IRON],
  [0.985, 0.96, BRASS],
  [0.95, 1.08, 0xe0b25e],
  [0.935, 1.09, IRON],
  [0.8, 1.38, IRON],
  [0.79, 1.42, IRON],
  [0.93, 1.5, BRASS],
  [0.95, 1.56, 0xe0b25e],
  [0.9, 1.6, BRASS],
  [0.79, 1.52, INSIDE],
];
const PLAIN_VAT = VAT.filter((_, i) => [1, 3, 8, 10, 12].includes(i));

function vat(kit: StreetKit, z: number, size: number, colour: number) {
  const made = inlaid(kit.fine ? VAT : PLAIN_VAT, kit.fine ? 26 : 10);
  kit.shape(made, 'solid', 0xffffff, [0, 1.06, z], [size, size, size]);
  made.dispose();
  kit.shape(DOME, 'glow', lit(colour, 1.5), [0, 1.06 + size * 1.48, z], [size * 0.8, size * 0.26, size * 0.8]);
  for (let i = 0; i < (kit.fine ? 9 : 4); i++) {
    const [turn, out, r] = [i * 2.4, 0.16 + 0.17 * Math.sqrt(i), 0.24 - (i % 4) * 0.045];
    const at: Point = [Math.sin(turn) * size * out, 1.06 + size * (1.74 - out * 0.26), z + Math.cos(turn) * size * out];
    if (kit.fine) kit.shape(BUBBLE, 'glow', lit(colour, 1.5 + (i % 3) * 0.12), at, [r, r, r]);
    else kit.ball('glow', lit(colour, 1.6 + i * 0.1), at, [r, r, r]);
  }
}

const GABLE = (() => {
  const end = new THREE.Shape();
  end.moveTo(-1.15, 0);
  end.lineTo(1.15, 0);
  end.lineTo(1.12, 1.9);
  end.lineTo(0, 2.86);
  end.lineTo(-1.12, 1.9);
  end.closePath();
  return new THREE.ExtrudeGeometry(end, { depth: 2.4, bevelEnabled: false }).translate(0, 0, -1.2);
})();
const PITCH = Math.atan2(0.96, 1.12);

function cabin(kit: StreetKit) {
  kit.at(0, 1.02, -3.8, 0, () => {
    kit.shape(GABLE, 'solid', 0x7a5136, [0, 0, 0], WHOLE);
    const rows = kit.fine ? 5 : 1;
    for (const side of [-1, 1]) {
      for (let i = 0; i < rows; i++) {
        const down = (i + 0.5) / rows;
        kit.slab(
          'solid',
          i % 2 ? 0x453d5e : 0x393250,
          [side * down * 1.36, 3 - down * 1.17 + i * 0.012, 0],
          [1.86 / rows + 0.05, 0.09, 2.9],
          [0, 0, side * -(PITCH - (rows > 1 ? 0.06 : 0))]
        );
      }
      for (const z of [-0.55, 0.55]) {
        kit.slab('solid', 0x3a271c, [side * 1.15, 1.15, z], [0.08, 0.86, 0.72]);
        kit.slab('glow', lit(0xffb95e, 1.7), [side * 1.17, 1.15, z], [0.07, 0.7, 0.56]);
        kit.slab('solid', 0x3a271c, [side * 1.19, 1.15, z], [0.06, 0.7, 0.05]);
        if (kit.fine) kit.slab('solid', 0x3a271c, [side * 1.19, 1.24, z], [0.06, 0.05, 0.56]);
      }
      if (!kit.fine) continue;
      for (let i = 0; i < 4; i++)
        kit.slab('solid', 0x5c3b26, [side * 1.145, 0.26 + (i > 1 ? 1.1 : 0) + (i % 2) * 0.26, 0], [0.03, 0.03, 2.42]);
      kit.slab('solid', 0xc9963f, [side * 0.72, 2.32, 1.24], [1.56, 0.12, 0.06], [0, 0, side * -PITCH]);
    }
    if (kit.fine) {
      kit.slab('solid', 0x2f4a44, [0, 0.72, 1.21], [0.78, 1.44, 0.06]);
      kit.slab('solid', 0x3a271c, [0, 1.47, 1.22], [0.94, 0.09, 0.09]);
      for (const x of [-0.43, 0.43]) kit.slab('solid', 0x3a271c, [x, 0.72, 1.22], [0.08, 1.44, 0.09]);
      kit.ball('solid', BRASS, [0.28, 0.7, 1.27], [0.04, 0.04, 0.04]);
      kit.ball('glow', lit(0xffb95e, 1.7), [0, 1.98, 1.2], [0.22, 0.22, 0.03]);
    }
    kit.post('solid', IRON, [0.46, 2.3, -0.6], 0.12, 0.94);
    kit.shape(CONE, 'solid', IRON, [0.46, 3.3, -0.6], [0.24, 0.2, 0.24]);
  });
}

const SKIPPER: StillLook = {
  skin: 0xe0b090,
  hair: 0xb8b2ae,
  hairstyle: 'bun',
  hat: { kind: 'brim', colour: 0x4a3524 },
  scarf: 0xb8483a,
  cut: 'robe',
  coat: 0x2f3a5c,
  legs: 0x1a1620,
  shoes: 0x1a1518,
  shirt: 0xe8e0d0,
};

function skipper(kit: StreetKit) {
  const z = 4;
  if (kit.fine) {
    punter(kit, SKIPPER, [0.22, 1.5, z], 1.7, 1.16);
    return;
  }
  kit.shape(CONE, 'solid', SKIPPER.coat, [0.2, 1.5, z], [0.46, 1.7, 0.46]);
  kit.ball('solid', SKIPPER.skin, [0.2, 3.1, z], [0.17, 0.2, 0.17]);
  kit.shape(CONE, 'solid', 0x4a3524, [0.2, 3.2, z], [0.4, 0.2, 0.4]);
  kit.rod('solid', 0x8f6a44, [1.86, -0.5, z + 0.12], [-0.02, 4.5, z + 0.62], 0.05);
}

function shipsCat(kit: StreetKit) {
  if (kit.fine) {
    const cat = beastBody(BREEDS.cat, 'far');
    kit.shape(cat, 'solid', GINGER, [-0.02, 4.02, -3.5], [1.5, 1.5, 1.5]);
    cat.dispose();
    return;
  }
  kit.ball('solid', GINGER, [0, 4.18, -3.5], [0.12, 0.13, 0.24]);
  kit.ball('solid', GINGER, [0, 4.36, -3.26], [0.1, 0.1, 0.1]);
}

/** It lies along z with its bow at +z and its waterline at y = 0. */
export function potionBarge(kit: StreetKit, brews: readonly number[]) {
  hull(
    kit,
    BARGE,
    [
      { to: 0.4, paint: tinted(OAK, 0.6) },
      { to: 0.86, paint: OAK },
      { to: 1, paint: 0x8a3a44 },
    ],
    0x5a3f2c
  );
  if (kit.fine)
    for (const side of [-1, 1]) {
      const line = gunwale(BARGE, side, 0.03);
      for (let i = 1; i < line.length; i++) kit.rod('solid', BRASS, line[i - 1], line[i], 0.05);
    }
  cabin(kit);
  vat(kit, 0.6, 1.15, brews[1]);
  barrel(kit, [-0.75, 1.02, -1.5], brews[0]);
  barrel(kit, [0.75, 1.02, -1.5], brews[2]);
  barrel(kit, [0.8, 1.02, 2.4], brews[3]);
  barrel(kit, [-0.7, 1.02, 2.6], brews[2]);
  skipper(kit);
  shipsCat(kit);
  const crook: Point[] = [
    [0, 1.7, 5.2],
    [0, 3.2, 5.55],
    [0, 3.62, 5.8],
    [0, 3.52, 6.05],
  ];
  for (let i = 1; i < crook.length; i++) kit.rod('solid', 0x3a2a1c, crook[i - 1], crook[i], 0.05);
  if (!kit.fine) {
    kit.ball('glow', lit(0xffbe62, 3), [0, 3.1, 6.05], [0.17, 0.25, 0.17]);
    kit.shape(CONE, 'solid', 0x241d22, [0, 3.32, 6.05], [0.26, 0.24, 0.26]);
    return;
  }
  kit.at(0, 3.5, 6.05, 0, () => {
    kit.within(new THREE.Matrix4().makeScale(1.2, 1.2, 1.2), () => stormLantern(kit, 8));
    const glass = new THREE.CylinderGeometry(0.126, 0.15, 0.36, 8);
    kit.shape(glass, 'glow', lit(0xffbe62, 2.6), [0, -0.53, 0], WHOLE);
    glass.dispose();
  });
}
