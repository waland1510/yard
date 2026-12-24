import * as THREE from 'three';
import { CONE } from '../front-shapes';
import { modelled } from '../modelled';
import { type Joint, limb } from '../stagecraft/bank-limb';
import { lit, type Point, type StreetKit } from '../street-kit';

const [BACK, FLANK, BELLY] = [0x2c3546, 0x747986, 0xc3a273].map((tone) => new THREE.Color(tone));
export const HORN = 0xd8c49a;
const CLAW = 0x2b2530;

const [spot, facing, tone] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Color()];

/** Dark along the back and pale below, with rows of scales. */
export function flesh(kit: StreetKit, fine: boolean, joints: readonly Joint[], thick = 1) {
  const made = limb(joints, { sides: fine ? 14 : 7, steps: Math.round(joints.length * (fine ? 5 : 2.5) * thick) });
  const { position, normal } = made.attributes;
  const tones = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    spot.fromBufferAttribute(position, i);
    facing.fromBufferAttribute(normal, i);
    const up = facing.y + facing.z * -0.25;
    tone.lerpColors(FLANK, up > 0 ? BACK : BELLY, Math.min(1, Math.abs(up) * 1.25));
    const scale = 0.84 + 0.24 * Math.sin(spot.x * 17 + spot.y * 6) * Math.sin(spot.z * 15 + spot.y * 12);
    tone.multiplyScalar(scale).toArray(tones, i * 3);
  }
  made.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  kit.shape(made, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
  made.dispose();
}

function spines(kit: StreetKit, line: readonly Point[], sizes: readonly [number, number], count: number) {
  const ridge = new THREE.CatmullRomCurve3(line.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  for (let i = 0; i < count; i++) {
    const share = i / (count - 1);
    const at = ridge.getPointAt(share);
    const way = ridge.getTangentAt(share);
    const size = THREE.MathUtils.lerp(sizes[0], sizes[1], share) * (i % 2 ? 0.72 : 1);
    kit.shape(
      CONE,
      'solid',
      0x59606e,
      [at.x, at.y, at.z],
      [size * 0.3, size, size * 0.42],
      [-Math.atan2(way.y, Math.hypot(way.x, way.z)) * 0.6 - 0.55 * Math.sign(way.z), 0, -Math.atan2(way.x, 1) * 0.5]
    );
  }
}

function foot(kit: StreetKit, [x, y, z]: Point, size: number) {
  for (const k of [-1, 0, 1])
    kit.shape(
      CONE,
      'solid',
      CLAW,
      [x + k * size * 0.5, y + size * 0.15, z + size * 0.5],
      [size * 0.17, size * 0.8, size * 0.17],
      [2.35, 0, k * -0.25]
    );
}

/** Its forefeet hold on at 0,0,0 and it looks along z. */
export const dragonBody = (fine: boolean) =>
  modelled((kit) => {
    const skin = (joints: readonly Joint[], thick = 1) => flesh(kit, fine, joints, thick);
    skin(
      [
        [0, 0.5, -3.1, 0.45],
        [0, 0.72, -2.5, 0.84],
        [0, 0.95, -1.6, 0.94],
        [0, 1.25, -0.75, 0.96],
        [0, 1.6, -0.1, 0.86],
        [0, 1.95, 0.3, 0.62],
        [0, 2.1, 0.4, 0.3],
      ],
      1.4
    );
    for (const side of [-1, 1]) {
      skin([
        [side * 0.62, 1.42, 0, 0.42],
        [side * 1.02, 0.95, -0.1, 0.32],
        [side * 0.92, 0.42, 0.22, 0.2],
        [side * 0.72, 0.1, 0.5, 0.2],
        [side * 0.72, 0, 0.66, 0.1],
      ]);
      foot(kit, [side * 0.72, 0.02, 0.55], 0.42);
      skin([
        [side * 0.66, 0.85, -2.2, 0.62],
        [side * 1.25, 0.6, -1.7, 0.46],
        [side * 1.4, -0.05, -1.6, 0.24],
        [side * 1.36, -0.42, -1.05, 0.2],
        [side * 1.36, -0.45, -0.85, 0.1],
      ]);
      foot(kit, [side * 1.36, -0.42, -0.95], 0.42);
    }
    spines(
      kit,
      [
        [0, 2.5, 0.1],
        [0, 2.1, -0.7],
        [0, 1.78, -1.6],
        [0, 1.45, -2.5],
      ],
      [0.62, 0.5],
      fine ? 8 : 4
    );
  });

/** Lies along the joints it is given. */
export const dragonTail = (joints: readonly Joint[], fine: boolean, spade = false) =>
  modelled((kit) => {
    flesh(kit, fine, joints, 1.4);
    const back = joints.map(([x, y, z, radius]): Point => [x, y + radius * 0.8, z]);
    spines(kit, back, spade ? [0.2, 0.14] : [0.55, 0.22], fine ? joints.length * 2 : joints.length);
    if (!spade) return;
    const [[x0, y0], [x1, y1, z1]] = joints.slice(-2);
    const way = Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2;
    kit.shape(CONE, 'solid', 0x59606e, [x1, y1, z1], [0.34, 0.95, 0.09], [0, 0, way]);
    kit.shape(CONE, 'solid', 0x59606e, [x1, y1, z1], [0.34, -0.3, 0.09], [0, 0, way]);
  });

/** Its root is at 0,0,0. The head goes on at `NECK_END`. */
export const NECK_END = [0.5, 1.2, 1.75] as const;
export const dragonNeck = (fine: boolean) =>
  modelled((kit) => {
    const joints: readonly Joint[] = [
      [0.05, -0.4, -0.35, 0.68],
      [-0.2, 0.15, 0, 0.6],
      [-0.65, 0.62, 0.25, 0.48],
      [-0.85, 1.12, 0.6, 0.41],
      [-0.55, 1.48, 1, 0.37],
      [0, 1.46, 1.42, 0.35],
      [0.45, 1.24, 1.7, 0.34],
      [0.7, 1.08, 1.84, 0.33],
    ];
    flesh(kit, fine, joints, 1.4);
    const nape = [0.75, 0.8, 0.9, 1, 1.1, 1].map((grow, i): Point => {
      const [x, y, z, radius] = joints[i + 1];
      return [x - radius * 0.35, y + radius * (0.1 + i * 0.16) * grow, z - radius * (0.95 - i * 0.12)];
    });
    spines(kit, nape, [0.6, 0.42], fine ? 10 : 5);
  });

/** Above the nape at 0,0,0, looking along z. */
export const dragonHead = (fine: boolean) =>
  modelled((kit) => {
    const skin = (joints: readonly Joint[]) => flesh(kit, fine, joints);
    skin([
      [0, 0, -0.2, 0.28],
      [0, 0.08, 0.12, 0.4],
      [0, 0.06, 0.45, 0.37],
      [0, 0, 0.85, 0.25],
      [0, -0.03, 1.2, 0.21],
      [0, -0.05, 1.42, 0.13],
    ]);
    skin([
      [0, -0.2, 0, 0.24],
      [0, -0.42, 0.4, 0.2],
      [0, -0.58, 0.85, 0.15],
      [0, -0.62, 1.15, 0.08],
    ]);
    kit.ball('solid', lit(0xff7a2a, 1.5), [0, -0.26, 0.52], [0.2, 0.1, 0.42]);
    for (const side of [-1, 1]) {
      const horn = (joints: readonly Joint[]) => {
        const made = limb(joints, { sides: fine ? 7 : 5, steps: fine ? 12 : 5 });
        kit.shape(made, 'solid', HORN, [0, 0, 0], [1, 1, 1]);
        made.dispose();
      };
      horn([
        [side * 0.2, 0.3, 0, 0.13],
        [side * 0.42, 0.66, -0.35, 0.1],
        [side * 0.5, 0.8, -0.85, 0.06],
        [side * 0.42, 1.1, -1.25, 0.01],
      ]);
      horn([
        [side * 0.32, 0, 0, 0.09],
        [side * 0.62, 0.06, -0.3, 0.06],
        [side * 0.78, 0.22, -0.62, 0.01],
      ]);
      kit.ball('solid', 0x565d6b, [side * 0.27, 0.32, 0.36], [0.15, 0.08, 0.26]);
      kit.ball('solid', lit(0xffc02e, 1.9), [side * 0.29, 0.19, 0.44], [0.1, 0.105, 0.13]);
      kit.slab('solid', 0x120a10, [side * 0.375, 0.19, 0.5], [0.04, 0.19, 0.05], [0, side * 0.6, 0]);
      kit.ball('solid', 0x2a1f26, [side * 0.1, 0.09, 1.4], [0.045, 0.045, 0.06]);
      for (let i = 0; i < (fine ? 5 : 3); i++) {
        const z = 0.55 + i * (fine ? 0.18 : 0.32);
        kit.shape(CONE, 'solid', 0xfff6e2, [side * (0.23 - i * 0.02), -0.14, z], [0.035, 0.18, 0.035], [Math.PI, 0, 0]);
        if (fine)
          kit.shape(
            CONE,
            'solid',
            0xfff6e2,
            [side * (0.16 - i * 0.015), -0.46 - i * 0.03, z - 0.06],
            [0.03, 0.14, 0.03]
          );
      }
    }
    kit.shape(CONE, 'solid', HORN, [0, 0.14, 1.18], [0.08, 0.3, 0.08], [0.3, 0, 0]);
    spines(
      kit,
      [
        [0, 0.4, 0.3],
        [0, 0.42, 0.02],
        [0, 0.24, -0.3],
      ],
      [0.36, 0.4],
      3
    );
  });
