import * as THREE from 'three';
import { bannerPicture } from './capitol/emblem';
import type { DistrictLook, Dressing, Rng } from './district-look';
import type { House } from './house-plan';
import { KENSINGTON } from './look-kensington';
import type { UvRect } from './mesh-batch';
import { pickFloat, pickFrom, pickInt } from './rng';
import { lit, type StreetKit } from './street-kit';
import { FRONTAGE } from './street-plan';
import { lantern } from './street-props';
import { wallOf } from './wall-relief';

const GILT = 0xe7c15a;
const MARBLE = 0xf1ede4;
const GLASS = [0xcfe2ea, 0xb9d0dc, 0xe6eef0, 0xa9c2d2];

const SPIRE = new THREE.CylinderGeometry(0.5, 1, 1, 6).translate(0, 0.5, 0);
const NEEDLE = new THREE.ConeGeometry(1, 1, 6).translate(0, 0.5, 0);
const CROWN = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);

/** Each: how far to the side, how tall, how wide, and how far behind the others. */
const TOWERS = [
  [-24, 62, 5.5, 0],
  [-9, 84, 7, 9],
  [6, 70, 6, 3],
  [22, 92, 8, 14],
  [34, 54, 5, 1],
] as const;

/** The Capitol's banners, hung over the road well above anything that drives under them. */
function banners(kit: StreetKit, cloth: UvRect, half: number, height: number, z: number, first: number) {
  kit.rod('iron', 0x2a2623, [-half, height, z], [half, height, z], 0.03);
  const count = 5;
  for (let i = 0; i < count; i++) {
    const x = -half + ((i + 0.5) / count) * half * 2;
    const drop = (i + first) % 2 ? 2.1 : 1.6;
    kit.sheet('cloth', 0xffffff, [x - 0.45, height - drop, z], [0.9, 0, 0], [0, drop, 0], 0xffffff, cloth);
  }
}

function roseUrn(kit: StreetKit, rng: Rng) {
  kit.post('solid', MARBLE, [0, 0, 0], 0.34, 0.16);
  kit.post('solid', MARBLE, [0, 0.16, 0], 0.16, 0.42);
  kit.post('solid', MARBLE, [0, 0.58, 0], 0.4, 0.26);
  kit.clump('solid', 0x3f6b3a, [0, 0.98, 0], [0.46, 0.34, 0.46]);
  for (let i = 0; i < 7; i++) {
    const turn = (i / 7) * Math.PI * 2;
    const reach = pickFloat(rng, 0.14, 0.34);
    kit.bud('trim', 0xfbfaf6, [Math.cos(turn) * reach, 1.2 + (i % 3) * 0.06, Math.sin(turn) * reach], 0.09, turn);
  }
}

function torch(kit: StreetKit) {
  kit.post('solid', 0x1d1b1c, [0, 0, 0], 0.14, 0.22);
  kit.post('solid', GILT, [0, 0.22, 0], 0.045, 2.5);
  kit.shape(NEEDLE, 'solid', GILT, [0, 3.06, 0], [0.2, 0.34, 0.2], [Math.PI, 0, 0]);
  kit.shape(NEEDLE, 'glow', lit(0xff8a2a, 1.7), [0, 3, 0], [0.15, 0.5, 0.15]);
  kit.shape(NEEDLE, 'glow', lit(0xffd87a, 2.1), [0, 3, 0], [0.07, 0.28, 0.07]);
}

function skyline(kit: StreetKit, rng: Rng, arm: number) {
  const slide = pickFloat(rng, -8, 8);
  const skip = (arm + pickInt(rng, 0, TOWERS.length)) % TOWERS.length;
  kit.at(slide, 0, 132, Math.PI, () => {
    TOWERS.forEach(([x, height, width, back], i) => {
      const tall = height * pickFloat(rng, 0.9, 1.1);
      const glass = pickFrom(rng, GLASS);
      if (i === skip) return;
      kit.shape(SPIRE, 'trim', glass, [x, 0, -back], [width, tall, width]);
      kit.shape(NEEDLE, 'trim', MARBLE, [x, tall, -back], [width * 0.5, tall * 0.22, width * 0.5]);
      if (i === 2) kit.shape(CROWN, 'trim', GILT, [x + width * 1.5, 0, -back + 4], [width, tall * 0.36, width]);
    });
  });
}

/** The Capitol is heated from District 5, and Kensington's chimney pots are what its streets cannot afford to draw. */
const smokeless = (house: House): House => ({ ...house, chimneys: false });

function dress(...[atlas, rng]: Parameters<DistrictLook['dress']>): Dressing {
  const london = KENSINGTON.dress(atlas, rng);
  const cloth = atlas.cell('capitol-banner', 120, 260, bannerPicture());
  return {
    ...london,
    house: (random, beside) => smokeless(london.house(random, beside)),
    corner: (random, turn) => {
      const corner = london.corner(random, turn);
      return { ...corner, house: smokeless(corner.house) };
    },
    lamp: (kit, near) => lantern(kit, 0x8a6a2a, 0xffb86a, near, 4.1),
    furniture: (kit, random, spot) => {
      if (spot === 1) roseUrn(kit, random);
      else if (spot > 2 && spot % 2) torch(kit);
      else london.furniture?.(kit, random, spot);
    },
    overhead: (kit, random, z) => banners(kit, cloth, FRONTAGE, pickFloat(random, 8.4, 9), z, pickInt(random, 0, 2)),
    skyline,
  };
}

export const CAPITOL: DistrictLook = {
  ...KENSINGTON,
  wall: wallOf({ kind: 'stucco', seed: 75 }, (ctx, size) => {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 220; i++) {
      ctx.fillStyle = i % 3 ? 'rgba(96, 108, 122, 0.03)' : 'rgba(255, 255, 255, 0.06)';
      ctx.fillRect((i * 131) % size, (i * 197) % size, 60 + (i % 90), 3 + (i % 22));
    }
  }),
  road: 0xd9dadc,
  paving: 0xf3efe6,
  night: true,
  shine: 0.7,
  lamps: { colour: 0xffb26a, intensity: 1.1, reach: 12 },
  dress,
};
