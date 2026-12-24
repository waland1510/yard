import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CONE, DRUM, RING } from '../front-shapes';
import type { StreetKit } from '../street-kit';
import { limb, lump, made } from './oxford-circus-trickster';

type Draw = (kit: StreetKit) => void;

const rabbit: Draw = (kit) => {
  lump(kit, 0xfbf6f0, [0, 0.42, 0], [0.5, 0.5, 0.46]);
  lump(kit, 0xffffff, [0, 1.02, 0.08], [0.4, 0.37, 0.38]);
  for (const side of [-1, 1]) {
    lump(kit, 0xfbf6f0, [side * 0.18, 1.66, 0], [0.12, 0.48, 0.09], [0, 0, side * -0.2]);
    lump(kit, 0xf2a0b0, [side * 0.18, 1.66, 0.07], [0.06, 0.36, 0.04], [0, 0, side * -0.2]);
    lump(kit, 0x1a1216, [side * 0.16, 1.1, 0.42], [0.06, 0.08, 0.04]);
    lump(kit, 0xffffff, [side * 0.24, 0.42, 0.42], [0.14, 0.12, 0.12]);
  }
  lump(kit, 0xe8708a, [0, 0.98, 0.46], [0.07, 0.05, 0.05]);
};

const teapot: Draw = (kit) => {
  lump(kit, 0x3f7fb0, [0, 0.62, 0], [0.72, 0.6, 0.72]);
  kit.shape(DRUM, 'solid', 0xe0b04a, [0, 1.12, 0], [0.4, 0.08, 0.4]);
  lump(kit, 0x3f7fb0, [0, 1.2, 0], [0.38, 0.16, 0.38]);
  lump(kit, 0xe0b04a, [0, 1.42, 0], [0.12, 0.12, 0.12]);
  limb(kit, [0x3f7fb0], [0.62, 0.55, 0], [1.16, 1.12, 0], 0.14, 5);
  kit.shape(RING, 'solid', 0xe0b04a, [-0.8, 0.68, 0], [0.34, 0.4, 0.8]);
  for (let i = 0; i < 5; i++)
    lump(kit, 0xfff1d8, [Math.sin(i * 1.26) * 0.56, 0.7, 0.44 + Math.cos(i * 1.26) * 0.2], [0.09, 0.09, 0.09]);
};

const hatchling: Draw = (kit) => {
  lump(kit, 0xf1e6cc, [0, 0.4, 0], [0.62, 0.44, 0.62]);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    kit.shape(CONE, 'solid', 0xf1e6cc, [Math.sin(a) * 0.5, 0.56, Math.cos(a) * 0.5], [0.2, 0.34, 0.06], [0, a, 0]);
  }
  lump(kit, 0x4f9a4a, [0, 0.86, 0], [0.32, 0.42, 0.3]);
  lump(kit, 0x5fb058, [0, 1.36, 0.14], [0.4, 0.33, 0.42]);
  lump(kit, 0x5fb058, [0, 1.26, 0.5], [0.24, 0.17, 0.24]);
  for (const side of [-1, 1]) {
    lump(kit, 0xffe27a, [side * 0.2, 1.5, 0.44], [0.12, 0.13, 0.08]);
    lump(kit, 0x120d10, [side * 0.2, 1.5, 0.5], [0.04, 0.1, 0.04]);
    kit.shape(CONE, 'solid', 0xf1c86a, [side * 0.22, 1.6, 0], [0.09, 0.34, 0.09], [-0.4, 0, side * -0.3]);
    kit.shape(CONE, 'solid', 0x3c7f44, [side * 0.62, 0.92, -0.1], [0.34, 0.6, 0.05], [0, 0, side * -1]);
  }
};

const frog: Draw = (kit) => {
  lump(kit, 0x7dbb3c, [0, 0.42, 0], [0.7, 0.44, 0.6]);
  lump(kit, 0xd8e8a0, [0, 0.36, 0.2], [0.5, 0.34, 0.46]);
  lump(kit, 0x7dbb3c, [0, 0.86, 0.14], [0.6, 0.34, 0.5]);
  for (const side of [-1, 1]) {
    lump(kit, 0x7dbb3c, [side * 0.32, 1.16, 0.2], [0.21, 0.21, 0.21]);
    lump(kit, 0xfff6c8, [side * 0.32, 1.18, 0.34], [0.15, 0.15, 0.1]);
    lump(kit, 0x120d10, [side * 0.32, 1.18, 0.43], [0.07, 0.07, 0.04]);
    lump(kit, 0x6aa632, [side * 0.7, 0.16, 0.24], [0.3, 0.16, 0.34]);
  }
  lump(kit, 0x7a1f2c, [0, 0.8, 0.6], [0.4, 0.04, 0.06]);
  kit.shape(DRUM, 'solid', 0xe8b840, [0, 1.2, -0.06], [0.27, 0.16, 0.27]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    kit.shape(CONE, 'solid', 0xe8b840, [Math.sin(a) * 0.24, 1.34, -0.06 + Math.cos(a) * 0.24], [0.09, 0.22, 0.09]);
  }
};

const cake: Draw = (kit) => {
  for (const [y, r, colour] of [
    [0, 0.78, 0xf2a0b8],
    [0.42, 0.56, 0xfff1dc],
    [0.8, 0.36, 0xa9d8cf],
  ] as const) {
    kit.shape(DRUM, 'solid', colour, [0, y, 0], [r, 0.42, r]);
    lump(kit, 0xfffaf4, [0, y + 0.42, 0], [r * 1.03, 0.07, r * 1.03]);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      lump(kit, 0xd13a46, [Math.sin(a) * r, y + 0.4, Math.cos(a) * r], [0.08, 0.08, 0.08]);
    }
  }
  kit.rod('solid', 0xffffff, [0, 1.2, 0], [0, 1.6, 0], 0.05);
  lump(kit, 0xffc24a, [0, 1.74, 0], [0.09, 0.17, 0.09]);
};

/** All that may turn up under the hat, in one shape. `show` picks which part of it is drawn. */
export function surprises(fine: boolean) {
  const parts = [rabbit, teapot, hatchling, frog, cake].map((draw) => made(fine, draw));
  const shape = mergeGeometries(parts);
  let from = 0;
  const ranges = parts.map((part) => {
    const count = part.index?.count ?? part.attributes.position.count;
    from += count;
    part.dispose();
    return [from - count, count] as const;
  });
  const show = (round: number) => {
    const [start, count] = ranges[round % ranges.length];
    shape.setDrawRange(start, count);
  };
  show(0);
  return { shape, show };
}
