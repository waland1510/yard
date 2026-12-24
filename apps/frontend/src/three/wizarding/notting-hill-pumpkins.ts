import * as THREE from 'three';
import { makeRng } from '../rng';
import { puppet } from '../stagecraft/camden-market-tools';
import { lit, type Point, type StreetKit } from '../street-kit';
import type { Stage } from '../world-set';

const RIBS = 11;
const ORANGE = [0xe2711c, 0xd65f14, 0xf08a2c, 0xc9541a, 0xe9a03c];
const STALL = { x: -5.205, z: -12.663, floor: 0.079, table: 0.92 } as const;

const outline = (angle: number) => 1 - 0.13 * (1 - Math.abs(Math.sin((angle * RIBS) / 2)) ** 0.7);

function gourd(columns: number, rows: number) {
  const shape = new THREE.SphereGeometry(1, columns, rows);
  const { position } = shape.attributes;
  const tones: number[] = [];
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const out = Math.hypot(x, z);
    const rib = outline(Math.atan2(z, x));
    const dimple = 1 - 0.32 * Math.max(0, 1 - out * 2.2);
    position.setXYZ(i, x * rib, y * 0.78 * dimple, z * rib);
    const tone = 0.55 + 0.5 * ((rib - 0.87) / 0.13) * (0.75 + 0.25 * y);
    tones.push(tone, tone, tone);
  }
  shape.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  shape.computeVertexNormals();
  return shape;
}

function pumpkin(kit: StreetKit, shape: THREE.BufferGeometry, [x, y, z]: Point, r: number, i: number) {
  kit.shape(
    shape,
    'solid',
    ORANGE[i % ORANGE.length],
    [x, y + r * 0.76, z],
    [r, r * (0.9 + (i % 4) * 0.07), r],
    [0, i * 1.3, 0]
  );
  const top = y + r * (1.36 + (i % 4) * 0.07);
  const lean = Math.sin(i * 2.7) * 0.16 * r;
  kit.rod('solid', 0x5c6b34, [x, top - r * 0.12, z], [x + lean, top + r * 0.24, z + lean * 0.4], r * 0.085);
}

const BLOCK = new THREE.BoxGeometry();
const ROUND = new THREE.CylinderGeometry(0.5, 0.5, 1, 14).rotateX(Math.PI / 2);
const WEDGE = new THREE.CylinderGeometry(0.62, 0.62, 1, 3).rotateX(-Math.PI / 2).rotateZ(Math.PI);

type Mood = 'grin' | 'gasp' | 'smirk';

/** Laid just proud of the skin, so the light seems to come out of the holes. `rim` cuts their dark edges instead. */
function face(kit: StreetKit, [x, y, z]: Point, r: number, yaw: number, mood: Mood, rim = false) {
  const [grow, proud] = rim ? [0.05, 0.985] : [0, 1];
  kit.at(x, y + r * 0.76, z, yaw, () => {
    const put = (shape: THREE.BufferGeometry, a: number, up: number, w: number, h: number, roll = 0) => {
      const reach = r * Math.sqrt(Math.max(0.05, 1 - (up / 0.8) ** 2)) * proud;
      kit.shape(
        shape,
        'solid',
        rim ? 0x5a2006 : lit(0xffb030, 2.1 - up * 1.4),
        [Math.sin(a) * reach, up * r, Math.cos(a) * reach],
        [(w + grow) * r, (h + grow) * r, 0.07 * r],
        [-up * 0.9, a, roll]
      );
    };
    for (const side of [-1, 1]) {
      const slant = side * (mood === 'smirk' ? -0.3 : 0.24);
      if (mood === 'gasp') put(ROUND, side * 0.36, 0.24, 0.24, 0.26);
      else put(WEDGE, side * 0.37, 0.24, 0.34, 0.3, slant);
    }
    put(WEDGE, 0, 0.03, 0.14, 0.13);
    if (mood === 'gasp') {
      put(ROUND, 0, -0.27, 0.32, 0.24);
      return;
    }
    for (let i = -4; i <= 4; i++) {
      const curve = mood === 'grin' ? i * i * 0.014 : i * 0.022 + i * i * 0.006;
      put(BLOCK, i * 0.14, -0.3 + curve + (i % 2 ? 0.035 : -0.035), 0.16, 0.17);
    }
  });
}

export const GIANT: Point = [-2.15, STALL.floor, -10.35];

export function pumpkinStall({ kit, group, fine, onTick }: Stage) {
  const [large, small] = [fine ? gourd(66, 18) : gourd(33, 10), fine ? gourd(33, 9) : gourd(22, 6)];
  const faces: [Point, number, number, Mood][] = [[GIANT, 1.02, 0.2, 'grin']];
  pumpkin(kit, large, GIANT, 1.02, 0);
  const rng = makeRng(31);
  const { x, z, floor, table } = STALL;
  kit.box('solid', 0x5a3f2a, [x, table, z - 0.4], [3.6, 0.24, 0.42]);
  const row = (count: number, y: number, dz: number, size: number, wide: number) => {
    for (let i = 0; i < count; i++) {
      const r = size * (0.82 + rng() * 0.36);
      const at: Point = [x + ((i + 0.5) / count - 0.5) * wide, y, z + dz + (rng() - 0.5) * 0.08];
      pumpkin(kit, small, at, r, i * 3 + count);
      if ((i + count) % 3 === 1)
        faces.push([at, r, (rng() - 0.5) * 0.5, (['gasp', 'grin', 'smirk'] as const)[faces.length % 3]]);
    }
  };
  row(6, table + 0.24, -0.4, 0.27, 3.6);
  row(7, table, 0.18, 0.23, 3.55);
  row(5, floor, 1.08, 0.31, 3.4);
  for (const [i, spot] of (
    [
      [-3.35, floor, -10.75],
      [-1.05, floor, -10.05],
      [-3.05, floor, -10.05],
    ] as const
  ).entries()) {
    pumpkin(kit, small, spot, 0.34 - i * 0.05, i + 1);
    if (i < 2) faces.push([spot, 0.34 - i * 0.05, 0.25 - i * 0.2, i ? 'gasp' : 'smirk']);
  }
  for (const [at, r, yaw, mood] of faces) face(kit, at, r, yaw, mood, true);
  large.dispose();
  small.dispose();
  kit.light({ colour: 0xff9a3c, intensity: 0.75, reach: 8, size: 0.8, key: true }, [
    GIANT[0] + 0.1,
    0.9,
    GIANT[2] + 1.4,
  ]);
  kit.light({ colour: 0xffa54a, intensity: 0.5, reach: 6, size: 1.6 }, [x, 1.75, z + 0.9]);

  const glow = puppet(
    group,
    'pumpkin-faces',
    (own) => {
      for (const [at, r, yaw, mood] of faces) face(own, at, r, yaw, mood);
    },
    'glow'
  );
  onTick((t) => {
    const flicker = 0.9 + 0.1 * Math.sin(t * 9.1) * Math.sin(t * 5.3 + 1) + 0.06 * Math.sin(t * 23);
    if (glow.material instanceof THREE.MeshBasicMaterial)
      glow.material.color.setRGB(flicker, flicker * 0.97, flicker * 0.9);
  });
}
