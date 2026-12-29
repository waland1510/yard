import { DISC, RING } from '../front-shapes';
import type { Profile } from '../lathe';
import type { UvRect } from '../mesh-batch';
import { turned } from '../street-furniture';
import { lit, type StreetKit, tinted } from '../street-kit';
import { hoverShip } from './hover-ship';
import { CRIMSON, GILT, PEACEKEEPER, SOOT, STEEL } from './pieces';

/** Nose towards +z, as London's boats point, so it can ride their courses. */
export function hoverLiner(kit: StreetKit) {
  hoverShip(kit, STEEL, { light: 'glow' });
  for (const side of [-1, 1])
    kit.slab('solid', CRIMSON, [side * 3.1, 0.085, -0.66], [0.62, 0.17, 1.62], [0, side * 0.06, 0]);
  kit.slab('solid', CRIMSON, [0, 1.0, -2.68], [0.11, 0.24, 0.88], [-0.42, 0, 0]);
}

const [GANGWAY, DECK] = [0.3, 0.46];

const PONTOON: Profile = [
  [0.98, -0.4],
  [0.98, 0.1],
  [1.008, 0.12],
  [1.012, 0.2],
  [1.008, 0.28],
  [0.985, 0.3],
  [0.985, 0.42],
  [0.965, DECK],
  [0.9, DECK],
];

/** A floating pad with the seal on it and lamps round its rim. */
export function landingPad(kit: StreetKit, seal: UvRect, x: number, z: number, radius: number) {
  const flat = [-Math.PI / 2, 0, 0] as const;
  kit.shape(turned('landing pad', PONTOON, kit.fine ? 32 : 12), 'solid', 0x3f434b, [x, 0, z], [radius, 1, radius]);
  kit.shape(turned('pad deck', DISH, kit.fine ? 32 : 12), 'solid', 0x25272c, [x, DECK, z], [radius, 1, radius]);
  const marks = kit.fine ? 24 : 12;
  for (let i = 0; i < marks; i++) {
    const turn = (i / marks) * Math.PI * 2;
    const [lx, lz] = [x + Math.cos(turn) * radius * 0.86, z + Math.sin(turn) * radius * 0.86];
    if (i % 2 === 0)
      kit.slab('solid', GILT, [lx, DECK + 0.006, lz], [radius * 0.09, 0.012, radius * 0.16], [0, -turn, 0]);
    if (i % 3) continue;
    const [rx, rz] = [x + Math.cos(turn) * radius * 0.94, z + Math.sin(turn) * radius * 0.94];
    kit.post('solid', SOOT, [rx, DECK - 0.01, rz], 0.07, 0.1);
    kit.ball('glow', lit(0x9fd8ff, 2), [rx, DECK + 0.13, rz], [0.075, 0.06, 0.075]);
  }
  kit.shape(RING, 'solid', GILT, [x, DECK, z], [radius * 0.68, radius * 0.68, 0.5], flat);
  kit.shape(DISC, 'pane', 0xffffff, [x, DECK + 0.012, z], [radius * 0.6, radius * 0.6, 1], flat, seal);
}

const DISH: Profile = [
  [0.915, 0],
  [0.905, 0.004],
  [0.001, 0.004],
];

type Shore = readonly [x: number, z: number];

export function gangway(kit: StreetKit, foot: Shore, to: Shore, quay: number) {
  const [dx, dz] = [to[0] - foot[0], to[1] - foot[1]];
  const length = Math.hypot(dx, dz);
  const [wide, ramp] = [1.5, 1.3];
  const height = (out: number) => quay + (GANGWAY - quay) * Math.min(1, out / ramp);
  kit.at(foot[0], 0, foot[1], Math.atan2(-dx, -dz), () => {
    const lean = Math.atan2(GANGWAY - quay, ramp);
    kit.slab(
      'solid',
      0x5c616b,
      [0, (quay + GANGWAY) / 2 - 0.05, -ramp / 2],
      [wide, 0.1, Math.hypot(ramp, GANGWAY - quay) + 0.03],
      [lean, 0, 0]
    );
    const level = length - ramp;
    kit.box('solid', 0x4a4e57, [0, GANGWAY - 0.1, -ramp - level / 2], [wide, 0.1, level], 0x5c616b);
    for (const side of [-1, 1])
      kit.box('solid', PEACEKEEPER, [side * (wide / 2), GANGWAY - 0.16, -ramp - level / 2], [0.1, 0.24, level]);
    const floats = Math.max(1, Math.round(level / 2.6));
    for (let i = 0; i < floats; i++) {
      const z = -ramp - ((i + 0.5) / floats) * level;
      kit.box('solid', SOOT, [0, -0.3, z], [wide + 0.7, 0.42, 1], 0x2f3238);
    }
    if (kit.fine)
      for (let out = 0.25; out < length - 0.1; out += 0.42)
        kit.box('solid', tinted(GILT, 0.8), [0, height(out) - 0.004, -out], [wide - 0.3, 0.014, 0.05]);
    const bays = Math.max(2, Math.round(length / 1.45));
    for (const side of [-1, 1]) {
      const x = side * (wide / 2);
      for (let i = 0; i <= bays; i++) {
        const out = 0.1 + ((length - 0.2) * i) / bays;
        const y = height(out);
        kit.post('solid', PEACEKEEPER, [x, y - 0.05, -out], 0.032, 1.05);
        if (i % 2 === 0) kit.ball('glow', lit(0xffb84a, 1.8), [x - side * 0.08, y + 0.1, -out], [0.045, 0.045, 0.045]);
        if (i === bays) continue;
        const next = 0.1 + ((length - 0.2) * (i + 1)) / bays;
        for (const [up, thick] of [
          [1, 0.03],
          [0.55, 0.018],
        ])
          kit.rod('solid', PEACEKEEPER, [x, y + up, -out], [x, height(next) + up, -next], thick);
      }
    }
  });
}
