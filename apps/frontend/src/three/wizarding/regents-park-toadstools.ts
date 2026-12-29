import * as THREE from 'three';
import { darker } from '../court-kit';
import type { Profile } from '../lathe';
import { lit, type Point, type StreetKit } from '../street-kit';
import { glazed } from '../wizard-lathe';

const RIM: Profile = [
  [0.8, 0.02],
  [0.94, -0.045],
  [0.995, 0],
  [1, 0.05],
  [0.965, 0.2],
  [0.86, 0.42],
  [0.68, 0.64],
  [0.44, 0.8],
  [0.2, 0.88],
  [0, 0.9],
];
const PLAIN_RIM: Profile = [RIM[1], RIM[3], RIM[5], RIM[7], RIM[9]];
const GILLS: Profile = [
  [0.14, 0.02],
  [0.3, 0.12],
  [0.55, 0.12],
  [0.9, 0.004],
];
const STALK: Profile = [
  [0.3, -0.02],
  [0.35, 0.05],
  [0.31, 0.13],
  [0.22, 0.28],
  [0.17, 0.5],
  [0.155, 0.8],
  [0.2, 1.06],
];
const SKIRT: Profile = [
  [0.15, -0.02],
  [0.34, -0.13],
  [0.37, -0.115],
  [0.29, -0.01],
  [0.15, 0.05],
];
const WART: Profile = [
  [0.92, -0.35],
  [1.02, -0.02],
  [0.95, 0.22],
  [0.72, 0.4],
  [0.36, 0.49],
  [0, 0.51],
];
const PLAIN_WART: Profile = [WART[0], WART[2], WART[5]];

const grey = (tone: number) => new THREE.Color().setScalar(tone);

const cap = (profile: Profile, sides: number) =>
  glazed(profile, sides, (up, turn) => grey(0.62 + 0.5 * up + 0.05 * Math.sin(turn * 9) + 0.04 * Math.sin(turn * 21)));
const gills = (sides: number) =>
  glazed(GILLS, sides, (up, turn) => grey((Math.round((turn / Math.PI / 2) * sides) % 2 ? 1.1 : 0.42) * (0.7 + up)));
const stalk = (profile: Profile, sides: number) =>
  glazed(profile, sides, (up, turn) => grey((up < 0.14 ? 0.72 : 0.94) + 0.07 * Math.sin(turn * 5 + up * 7)));

function wart(profile: Profile, sides: number) {
  const made = glazed(profile, sides, (up) => grey(0.62 + 0.36 * up));
  const { position } = made.attributes;
  for (let i = 0; i < position.count; i++) {
    const turn = Math.atan2(position.getZ(i), position.getX(i));
    const swell = 1 + 0.16 * Math.sin(turn * 2 + 0.7) + 0.1 * Math.sin(turn * 3);
    position.setX(i, position.getX(i) * swell);
    position.setZ(i, position.getZ(i) * swell);
  }
  made.computeVertexNormals();
  return made;
}

const GROWN = {
  near: {
    cap: cap(RIM, 30),
    gills: gills(56),
    stalk: stalk(STALK, 16),
    skirt: stalk(SKIRT, 18),
    wart: wart(WART, 11),
    warts: 19,
  },
  small: {
    cap: cap(RIM, 16),
    gills: gills(26),
    stalk: stalk(STALK, 9),
    skirt: stalk(SKIRT, 10),
    wart: wart([WART[0], WART[2], WART[3], WART[5]], 7),
    warts: 8,
  },
  plain: {
    cap: cap(PLAIN_RIM, 10),
    gills: gills(16),
    stalk: stalk([STALK[1], STALK[3], STALK[6]], 6),
    skirt: undefined,
    wart: wart(PLAIN_WART, 5),
    warts: 5,
  },
} as const;

function onCap(share: number): readonly [out: number, up: number, tilt: number] {
  const at = 3 + share * 5.4;
  const [i, part] = [Math.floor(at), at % 1];
  const [[r0, y0], [r1, y1]] = [RIM[i], RIM[i + 1]];
  return [r0 + (r1 - r0) * part, y0 + (y1 - y0) * part, Math.atan2(y1 - y0, r0 - r1)];
}

interface Toadstool {
  tall: number;
  wide: number;
  colour: number;
  shine: number;
  lean?: number;
}

export function toadstool(kit: StreetKit, [x, y, z]: Point, { tall, wide, colour, shine, lean = 0 }: Toadstool) {
  const parts = kit.fine ? GROWN[wide > 0.5 ? 'near' : 'small'] : GROWN.plain;
  kit.at(x, y, z, x * 2.3 + z, () => {
    kit.shape(parts.stalk, 'solid', 0xeadfca, [0, 0, 0], [wide, tall, wide]);
    if (parts.skirt) kit.shape(parts.skirt, 'solid', 0xf2e8d6, [0, tall * 0.74, 0], [wide, wide, wide]);
    const crown = new THREE.Matrix4().makeRotationZ(lean).setPosition(0, tall * 0.98, 0);
    kit.within(crown, () => {
      kit.shape(parts.gills, 'glow', lit(shine, 0.95), [0, 0, 0], [wide, wide, wide]);
      kit.shape(parts.cap, 'solid', colour, [0, 0, 0], [wide, wide * 0.86, wide]);
      for (let i = 0; i < parts.warts; i++) {
        const [turn, share] = [i * 2.4 + wide * 3, ((i * 0.382) % 1) * 0.94];
        const [out, up, tilt] = onCap(share);
        const size = wide * (0.125 - 0.05 * share) * (0.45 + ((i * 0.618) % 1) * 0.8);
        kit.at(0, 0, 0, turn, () =>
          kit.shape(
            parts.wart,
            'solid',
            darker(0xf6ead0, 1.05),
            [0, up * wide * 0.86, out * wide],
            [size, size * 0.8, size],
            [Math.PI / 2 - tilt, 0, 0]
          )
        );
      }
    });
  });
}
