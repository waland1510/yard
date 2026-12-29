import * as THREE from 'three';
import { darker, WHOLE } from './court-kit';
import { DISC, RING } from './front-shapes';
import { lofted } from './goods-shapes';
import { bevelled } from './street-furniture';
import { type Point, type Shade, type StreetKit, shade } from './street-kit';
import { glazed } from './wizard-lathe';

const [BRASS, STRAP, INSIDE, PAPER] = [0xc99542, 0x3a2016, 0x140a08, 0xeadcb8];
export const LEATHERS = [0x8a4a2a, 0x6b2430, 0x2f5a4c, 0xa8743c, 0x3d3a66, 0x7a3a5a] as const;

const LABELS = [
  [0x24505c, 0xf0d9a0],
  [0xa8343a, 0xf4ead0],
  [0xe2b04a, 0x5a2440],
  [0x4d6a3a, 0xf4ead0],
] as const;

function label(kit: StreetKit, kind: number, [x, y, z]: Point, size: number) {
  const [ground, ink] = LABELS[kind % LABELS.length];
  const tilt: Point = [0, 0, ((kind * 5) % 7) * 0.05 - 0.15];
  if (kind % 2) {
    kit.shape(DISC, 'solid', ground, [x, y, z + 0.003], [size * 0.6, size * 0.6, 1]);
    kit.shape(DISC, 'solid', ink, [x, y, z + 0.006], [size * 0.47, size * 0.47, 1]);
    kit.slab('solid', ground, [x, y, z + 0.007], [size * 0.8, size * 0.24, 0.004], tilt);
    return;
  }
  kit.slab('solid', PAPER, [x, y, z], [size * 1.5, size, 0.006], tilt);
  kit.slab('solid', ground, [x, y, z + 0.002], [size * 1.38, size * 0.86, 0.006], tilt);
  kit.slab('solid', ink, [x, y, z + 0.004], [size * 1, size * 0.2, 0.006], tilt);
}

const HANDLE = new THREE.TorusGeometry(1, 0.17, 4, 8, Math.PI);

function bound(kit: StreetKit, [w, h, d]: Point, hide: Shade) {
  const seam = h * 0.6;
  const put = (size: Point, at: Point, colour: Shade, edge = 0.006) =>
    kit.shape(bevelled(...size, edge), 'solid', colour, at, WHOLE);
  put([w, seam, d], [0, seam / 2, 0], hide, 0.022);
  kit.slab('solid', INSIDE, [0, seam + 0.006, 0], [w * 0.98, 0.03, d * 0.97]);
  put([w, h - seam - 0.014, d], [0, (h + seam + 0.014) / 2, 0], darker(hide, 1.12), 0.022);
  for (const [y, rim] of [
    [seam - 0.016, 0.008],
    [seam + 0.03, 0.01],
  ])
    kit.slab('solid', darker(BRASS, 0.8), [0, y, 0], [w + rim, 0.02, d + rim]);
  for (const side of [-1, 1]) {
    const x = side * w * 0.29;
    const wide = Math.min(0.075, w * 0.07);
    kit.slab('solid', STRAP, [x, h / 2, 0], [wide, h + 0.02, d + 0.022]);
    kit.slab('solid', BRASS, [x, seam * 0.72, d / 2 + 0.014], [wide * 1.55, wide * 1.2, 0.012]);
    kit.slab('solid', STRAP, [x, seam * 0.72, d / 2 + 0.017], [wide * 1, wide * 0.72, 0.012]);
    kit.slab('solid', BRASS, [x, seam * 0.72, d / 2 + 0.021], [wide * 0.16, wide * 0.9, 0.012]);
    for (const front of [-1, 1])
      for (const y of [0.045, h - 0.045])
        kit.slab('solid', BRASS, [side * (w / 2 - 0.036), y, front * (d / 2 - 0.036)], [0.092, 0.104, 0.092]);
    kit.at(side * (w / 2 + 0.004), seam * 0.62, 0, (side * Math.PI) / 2, () => {
      kit.shape(HANDLE, 'solid', STRAP, [0, 0, 0.004], [d * 0.13, d * 0.09, 0.09], [0.35, 0, Math.PI]);
      for (const end of [-1, 1]) kit.slab('solid', BRASS, [end * d * 0.13, 0, 0.004], [0.035, 0.05, 0.014]);
    });
  }
  put([w * 0.11, h * 0.2, 0.02], [0, seam + 0.01, d / 2 + 0.01], BRASS, 0.008);
  kit.slab('solid', INSIDE, [0, seam - 0.004, d / 2 + 0.02], [0.012, 0.034, 0.004]);
}

function plain(kit: StreetKit, [w, h, d]: Point, hide: Shade) {
  kit.box('solid', hide, [0, 0, 0], [w * 0.985, h * 0.62, d * 0.97], hide);
  kit.box('solid', darker(hide, 1.12), [0, h * 0.6, 0], [w, h * 0.4, d]);
  for (const side of [-1, 1]) {
    kit.box('solid', STRAP, [side * w * 0.28, 0.004, 0], [w * 0.08, h + 0.008, d + 0.024]);
    kit.box('solid', BRASS, [side * w * 0.28, h * 0.42, d / 2 + 0.006], [w * 0.11, h * 0.12, 0.024]);
    for (const y of [0.012, h * 0.87])
      kit.box('solid', BRASS, [side * w * 0.465, y, d * 0.45], [w * 0.09, h * 0.14, d * 0.125]);
  }
  kit.box('solid', BRASS, [0, h * 0.5, d / 2], [w * 0.12, h * 0.2, 0.05]);
}

export function trunk(kit: StreetKit, at: Point, size: Point, hide: Shade, yaw = 0, stickers = 0) {
  kit.at(...at, yaw, () => {
    if (!kit.fine) {
      plain(kit, size, hide);
      return;
    }
    bound(kit, size, hide);
    const [w, h, d] = size;
    for (let i = 0; i < stickers; i++)
      label(kit, stickers * 3 + i, [(i - 0.55) * w * 0.17, h * (0.2 + (i % 2) * 0.12), d / 2 + 0.002], h * 0.2);
  });
}

const boxed = (sides: number) =>
  glazed(
    [
      [0, 0],
      [0.95, 0],
      [0.97, 0.02],
      [0.97, 0.7],
      [1.03, 0.7],
      [1.04, 0.73],
      [1.04, 0.97],
      [1, 1],
      [0, 1.005],
    ],
    sides,
    (up, turn) => {
      const lid = up > 0.69;
      const striped = Math.floor((turn / (Math.PI * 2)) * 12 + 0.01) % 2;
      return new THREE.Color().setScalar(lid ? (up > 0.97 ? 1.05 : 0.72) : striped ? 1.5 : 0.72);
    }
  );
const [BOX, FAR_BOX] = [boxed(24), boxed(12)];

export function hatBox(kit: StreetKit, [x, y, z]: Point, size: number, colour: Shade, ribbon: Shade = 0xf2dcae) {
  const [r, tall] = [size / 2, size * 0.6];
  kit.shape(kit.fine ? BOX : FAR_BOX, 'solid', colour, [x, y, z], [r, tall, r]);
  kit.slab('solid', ribbon, [x, y + tall * 0.5, z], [r * 2.12, tall * 1.03, r * 0.2]);
  if (!kit.fine) return;
  for (const side of [-1, 1])
    kit.shape(
      RING,
      'solid',
      ribbon,
      [x + side * r * 0.24, y + tall * 1.1, z],
      [r * 0.24, r * 0.16, r * 1.3],
      [0, side * 0.35, side * 0.28]
    );
  kit.slab('solid', darker(ribbon, 0.8), [x, y + tall * 1.07, z], [r * 0.16, r * 0.16, r * 0.24]);
}

const STEPS = 12;
const WOVEN = [0x7a2430, 0xc9973f, 0x24505c].map((tone) => new THREE.Color(tone));

const BAG = (() => {
  const rings = Array.from({ length: STEPS + 1 }, (_, i) => {
    const along = (i / STEPS) * 2 - 1;
    const plump = Math.sqrt(Math.max(0, 1 - Math.abs(along) ** 5)) * 0.96 + 0.04;
    return Array.from({ length: 15 }, (_, k): Point => {
      const turn = -Math.PI / 2 + (k / 14) * Math.PI * 2;
      const [out, up] = [-Math.cos(turn), Math.sin(turn)];
      const high = (up + 1) / 2;
      return [
        along * 0.5,
        (high ** 0.8 * (0.86 + 0.14 * plump) + 0.02) * 0.98,
        out * plump * (0.5 - 0.4 * high ** 2.2),
      ];
    });
  });
  const made = lofted(rings);
  const { position } = made.attributes;
  const tones = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const [u, v] = [Math.round((position.getX(i) + 0.5) * STEPS), i % 15];
    WOVEN[(u + v) % 2 ? 0 : (u - v + 60) % 4 ? 2 : 1].toArray(tones, i * 3);
  }
  made.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  return made;
})();

export function carpetBag(kit: StreetKit, at: Point, [w, h, d]: Point, yaw = 0) {
  kit.at(...at, yaw, () => {
    kit.shape(BAG, 'solid', 0xffffff, [0, 0, 0], [w, h, d]);
    kit.shape(bevelled(1, 1, 1, 0.12), 'solid', BRASS, [0, h * 0.985, 0], [w * 0.86, h * 0.05, d * 0.16]);
    if (!kit.fine) return;
    kit.slab('solid', BRASS, [0, h * 1.02, 0], [0.05, 0.035, d * 0.2]);
    for (const side of [-1, 1])
      kit.shape(HANDLE, 'solid', STRAP, [0, h * 0.95, side * d * 0.09], [w * 0.2, h * 0.36, 0.12], [side * 0.42, 0, 0]);
  });
}

const TYRE = new THREE.TorusGeometry(0.128, 0.022, 5, 14);

export function axle(kit: StreetKit, x: number, half: number, iron: Shade) {
  kit.rod('solid', iron, [x, 0.15, -half - 0.06], [x, 0.15, half + 0.06], 0.018);
  for (const z of [-half, half]) {
    kit.slab('solid', iron, [x, 0.225, z * 0.82], [0.05, 0.13, 0.02]);
    kit.shape(TYRE, 'solid', 0x2b2830, [x, 0.15, z], WHOLE);
    for (let k = 0; k < 3; k++) kit.slab('solid', BRASS, [x, 0.15, z], [0.02, 0.26, 0.014], [0, 0, (k * Math.PI) / 3]);
    for (const face of [-1, 1])
      kit.shape(DISC, 'solid', BRASS, [x, 0.15, z + face * 0.016], [0.034, 0.034, 1], [0, face < 0 ? Math.PI : 0, 0]);
  }
}

export function trolley(kit: StreetKit, iron: Shade = 0x2a2830) {
  const [w, d] = [1.5, 0.88];
  if (!kit.fine) {
    kit.box('solid', BRASS, [0, 0.28, 0], [w, 0.07, d]);
    for (const [dx, dz] of [
      [-0.6, 0.4],
      [0.6, 0.4],
      [-0.6, -0.4],
      [0.6, -0.4],
    ])
      kit.shape(
        DISC,
        'solid',
        iron,
        [dx, 0.15, dz + Math.sign(dz) * 0.03],
        [0.15, 0.15, 1],
        [0, dz < 0 ? Math.PI : 0, 0]
      );
    for (const side of [-1, 1]) kit.rod('solid', BRASS, [side * 0.72, 0.3, -0.42], [side * 0.72, 1.5, -0.56], 0.03);
    kit.rod('solid', BRASS, [-0.72, 1.5, -0.56], [0.72, 1.5, -0.56], 0.03);
    return;
  }
  const put = (size: Point, at: Point, colour: Shade, edge = 0.008) =>
    kit.shape(bevelled(...size, edge), 'solid', colour, at, WHOLE);
  for (let i = 0; i < 6; i++)
    put([w - 0.06, 0.03, 0.13], [0, 0.332, (i - 2.5) * 0.14], i % 2 ? 0x6b4326 : 0x7a4f2e, 0.005);
  for (const side of [-1, 1]) {
    put([w, 0.06, 0.035], [0, 0.3, side * (d / 2 - 0.018)], BRASS);
    put([0.035, 0.06, d], [side * (w / 2 - 0.018), 0.3, 0], BRASS);
  }
  const tone = shade(iron);
  for (const x of [-0.56, 0.56]) axle(kit, x, 0.36, tone);
  const bar = new THREE.CatmullRomCurve3(
    [
      [-0.72, 0.3, -0.42],
      [-0.72, 0.9, -0.44],
      [-0.7, 1.36, -0.5],
      [-0.58, 1.5, -0.56],
      [0.58, 1.5, -0.56],
      [0.7, 1.36, -0.5],
      [0.72, 0.9, -0.44],
      [0.72, 0.3, -0.42],
    ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    false,
    'catmullrom',
    0.2
  );
  const pipe = new THREE.TubeGeometry(bar, 30, 0.021, 6);
  kit.shape(pipe, 'solid', BRASS, [0, 0, 0], WHOLE);
  pipe.dispose();
  for (const y of [0.72, 1.1])
    kit.rod('solid', BRASS, [-0.71, y, -0.44 - (y - 0.72) * 0.05], [0.71, y, -0.44 - (y - 0.72) * 0.05], 0.013);
  kit.rod('solid', 0x4a2430, [-0.36, 1.5, -0.56], [0.36, 1.5, -0.56], 0.028);
}
