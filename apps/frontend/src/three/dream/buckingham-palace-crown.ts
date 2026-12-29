import * as THREE from 'three';
import { HEART } from '../confections';
import { CONE } from '../front-shapes';
import { lathed } from '../lathe';
import { BULB, type Point, type StreetKit } from '../street-kit';
import { bead } from './blooms';

export const GOLD = 0xf3ab3c;
export const PEARL = 0xfff6ee;
const VELVET = 0xf0408f;
const GEMS = [0xff3f97, 0x5fd6cf, 0xb58bff] as const;

const outline = new THREE.Shape();
outline.moveTo(0, 0);
outline.bezierCurveTo(-0.2, 0.22, -0.51, 0.36, -0.51, 0.64);
outline.bezierCurveTo(-0.51, 0.99, -0.1, 1.02, 0, 0.77);
outline.bezierCurveTo(0.1, 1.02, 0.51, 0.99, 0.51, 0.64);
outline.bezierCurveTo(0.51, 0.36, 0.2, 0.22, 0, 0);
const FLAT_HEART = new THREE.ExtrudeGeometry(outline, { depth: 0.24, curveSegments: 3, bevelEnabled: false }).translate(
  0,
  0,
  -0.12
);

export const gem = (fine: boolean) => (fine ? HEART : FLAT_HEART);

/** Around the crown: 0 looks along z. */
const spot = (turn: number, r: number, y: number): Point => [Math.sin(turn) * r, y, Math.cos(turn) * r];

const WIDE = 5;
const TOP = 6.5;
export const POINTS = 8;

/** Nine metres tall and ten across, standing on y = 0. The far side is left out: nobody sees it. */
export function crown(kit: StreetKit, fine: boolean) {
  const [sides, jewel] = [fine ? 40 : 16, gem(fine)];
  const pearl = (at: Point, size: number, colour = PEARL) =>
    fine ? kit.ball('solid', colour, at, [size, size, size]) : bead(kit, 'solid', colour, at, size);
  const band = [
    [WIDE + 0.12, 0],
    [WIDE + 0.26, 0.16],
    [WIDE + 0.12, 0.34],
    [WIDE, 0.38],
    [WIDE + 0.04, 1.42],
    [WIDE + 0.16, 1.48],
    [WIDE + 0.3, 1.66],
    [WIDE + 0.14, 1.84],
    [WIDE - 0.2, 1.84],
  ] as const;
  kit.shape(lathed(band, sides), 'solid', GOLD, [0, 0, 0], [1, 1, 1]);
  const puff = new THREE.SphereGeometry(1, fine ? sides : POINTS * 3, fine ? 9 : 5, 0, Math.PI * 2, 0, Math.PI / 2);
  const { position } = puff.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, z] = [position.getX(i), position.getZ(i)];
    const swell = 1 + 0.07 * Math.abs(Math.sin(Math.atan2(x, z) * (POINTS / 2)));
    position.setXYZ(i, x * swell, position.getY(i), z * swell);
  }
  puff.computeVertexNormals();
  kit.shape(puff, 'solid', VELVET, [0, 1.6, 0], [4.35, 3.6, 4.35]);

  const near = (turn: number) => Math.cos(turn) > -0.35;
  const pearls = fine ? 44 : 20;
  for (let i = 0; i < pearls; i++) {
    const turn = (i / pearls) * Math.PI * 2;
    if (near(turn)) for (const y of [0.17, 1.66]) pearl(spot(turn, WIDE + 0.27, y), 0.17);
  }
  for (let i = 0; i < POINTS; i++) {
    const turn = (i / POINTS) * Math.PI * 2;
    const between = turn + Math.PI / POINTS;
    if (near(turn)) {
      kit.shape(jewel, 'solid', GEMS[0], spot(turn, WIDE + 0.05, 0.42), [1.05, 1.0, 1.2], [0, turn, 0]);
      kit.shape(CONE, 'solid', GOLD, spot(turn, WIDE, 1.7), [0.5, 1.5, 0.2], [0, turn, 0]);
      kit.shape(jewel, 'solid', GEMS[0], spot(turn, WIDE, 2.7), [1.5, 1.45, 1.7], [0, turn, 0]);
    }
    if (near(between)) {
      kit.shape(
        BULB,
        'solid',
        GEMS[1 + (i % 2)],
        spot(between, WIDE + 0.06, 0.92),
        [0.36, 0.42, 0.24],
        [0, between, 0]
      );
      kit.shape(CONE, 'solid', GOLD, spot(between, WIDE, 1.7), [0.36, 0.95, 0.16], [0, between, 0]);
      pearl(spot(between, WIDE, 2.82), 0.3);
    }
  }
  const steps = fine ? 12 : 6;
  for (let k = 0; k < POINTS / 2; k++) {
    const turn = (k / (POINTS / 2)) * Math.PI * 2 + Math.PI / 4;
    if (Math.cos(turn) < -0.8) continue;
    const at = (share: number) => {
      const lean = share * Math.PI * 0.5;
      const dip = 0.55 * Math.sin(share * Math.PI) ** 4 * share;
      return spot(turn, WIDE * Math.cos(lean) ** 0.8, 1.7 + (TOP - 1.7) * Math.sin(lean) ** 1.1 - dip);
    };
    for (let i = 0; i < steps; i++) {
      kit.rod('solid', GOLD, at(i / steps), at((i + 1) / steps), 0.24);
      const [x, y, z] = at((i + 0.5) / steps);
      const out = 0.24;
      pearl([x + Math.sin(turn) * out, y + 0.12, z + Math.cos(turn) * out], 0.15);
    }
  }
  kit.ball('solid', GOLD, [0, TOP + 0.1, 0], [0.75, 0.6, 0.75]);
  kit.shape(jewel, 'solid', GEMS[0], [0, TOP + 0.45, 0], [2.5, 2.4, 3]);
}
