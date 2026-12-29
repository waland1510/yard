import * as THREE from 'three';
import { CONE, DISC } from './front-shapes';
import { type StreetKit, tinted } from './street-kit';
import { BRASS, FLANKS, type TrafficWorks } from './street-traffic-works';
import { streetcar } from './toronto/pieces';
import { BUS_BODY, BUS_FLANK_PANES } from './vehicle-bus';
import { every, rectangle, Shell } from './vehicle-shell';
import { TAXI_BODY, TAXI_CABIN } from './vehicle-taxi';

type Drawing = (works: TrafficWorks) => void;
export type Fleet = Record<'cab' | 'bus' | 'van', Drawing>;

const { clamp } = THREE.MathUtils;
const UPRIGHT = [0, 0, 0] as const;
const FLAT = [-Math.PI / 2, 0, 0] as const;

const windows = (from: number, to: number, count: number, gap: number) => {
  const each = (to - from) / count;
  return Array.from({ length: count }, (_, i) => [from + i * each + gap / 2, from + (i + 1) * each - gap / 2] as const);
};

const lying = (
  kit: StreetKit,
  colour: number,
  [x, y, z]: readonly [number, number, number],
  [w, d]: readonly [number, number]
) => kit.shape(DISC, 'solid', colour, [x, y, z], [w, d, 1], FLAT);

const blackCab: Drawing = (works) => {
  const { kit } = works;
  const paint = 0x15171c;
  works.body(TAXI_BODY, paint, { wheels: { axles: [-1.45, 1.4], radius: 0.34, track: 0.91 }, sill: 0.25 });
  works.body(TAXI_CABIN, paint);
  for (const face of FLANKS) {
    for (const [from, to] of [
      [-1.72, -1.06],
      [-0.96, -0.06],
      [0.04, 0.72],
    ])
      works.glass(TAXI_CABIN, face, rectangle(from, 1.08, to, 1.56));
    works.passenger(TAXI_CABIN, face, 0.3, 1.1, 0x7b685a, 0.86);
    works.passenger(TAXI_CABIN, face, -0.62, 1.1, 0x6d5a58, 0.86);
    works.door(TAXI_BODY, face, [-1.02, 0.38, -0.02, 0.96], -0.2);
    works.door(TAXI_BODY, face, [0, 0.38, 0.82, 0.96], 0.12);
  }
  works.glass(TAXI_CABIN, 'front', rectangle(-0.62, 1.1, 0.62, 1.54));
  works.glass(TAXI_CABIN, 'rear', rectangle(-0.5, 1.12, 0.5, 1.5));
  works.glass(TAXI_BODY, 'front', rectangle(-0.3, 0.46, 0.3, 0.82));
  works.lamps(TAXI_BODY, 0.62, 0.68, 0.13);
  works.bumper(2.26, 0.36, 1.62);
  works.bumper(-2.28, 0.36, 1.66);
  for (const side of [-1, 1]) kit.box('solid', paint, [side * 0.94, 1.06, 0.78], [0.16, 0.12, 0.08]);
  kit.box('glow', 0xffb02e, [0, 1.8, -0.2], [0.62, 0.15, 0.2]);
};

const doubleDecker: Drawing = (works) => {
  const [paint, cream] = [0xc4161f, 0xf2e6cd];
  works.body(BUS_BODY, paint, { wheels: { axles: [-2.08, 2.62], radius: 0.5, track: 1.2 }, sill: 0.36 });
  for (const face of FLANKS) {
    for (const [i, pane] of BUS_FLANK_PANES.entries()) {
      works.lay('glow', 0xffdf9e, BUS_BODY.patch(face, pane, 0.01, 1));
      const [low, high] = [Math.min(...pane.map(([z]) => z)), Math.max(...pane.map(([z]) => z))];
      const sill = Math.min(...pane.map(([, y]) => y));
      if ((i * 5) % 3 !== 1 && high - low > 0.6) works.passenger(BUS_BODY, face, (low + high) / 2, sill + 0.02);
    }
    for (const y of [1.28, 2.24]) {
      const line = every(-3.7, 3.7, 3.7).map((z): [number, number] => [z, y]);
      works.lay('solid', cream, BUS_BODY.bead(face, line, 0.035, { sides: 3 }));
    }
    works.lay('solid', cream, BUS_BODY.patch(face, rectangle(-2.4, 2.32, 1.9, 2.7), 0.012, 1));
    works.lay('solid', 0x2f7f86, BUS_BODY.patch(face, rectangle(-2.32, 2.38, 1.1, 2.64), 0.018, 1));
    works.lay('solid', 0xe0a63c, new THREE.CircleGeometry(0.13, 12).applyMatrix4(BUS_BODY.seat(face, 1.5, 2.51, 0.02)));
  }
  for (const face of ['front', 'rear'] as const) {
    for (const y of [1.45, 3.0])
      for (const [from, to] of [
        [-0.92, -0.04],
        [0.04, 0.92],
      ])
        works.glass(BUS_BODY, face, rectangle(from, y, to, y + 0.62));
    works.lay('solid', 0x0f1013, BUS_BODY.patch(face, rectangle(-0.84, 2.42, 0.84, 2.76), 0.01, 1));
    works.lay('glow', 0xf6efd8, BUS_BODY.patch(face, rectangle(-0.6, 2.5, 0.6, 2.68), 0.02, 1));
  }
  works.lamps(BUS_BODY, 0.75, 0.86, 0.14);
  works.bumper(4.5, 0.42, 2.1);
};

const boxVan = (rear: number, front: number, top: number, rake: number) =>
  new Shell({
    width: 1.95,
    bottom: 0.3,
    top,
    rear,
    front,
    round: [0.1, 0.12, 0.14],
    shape: (p) => {
      const nose = Math.max(0, (p.z - 1.1) / 1.35);
      p.z -= rake * nose * Math.max(0, (p.y - 1.15) / 1.15);
      p.x *= 1 - 0.05 * Math.max(0, (p.y - 1.1) / 1.2) ** 2;
    },
  });

const LONDON_VAN = boxVan(-2.4, 2.45, 2.3, 1.15);

const deliveryVan: Drawing = (works) => {
  const band = 0x2f7f86;
  works.body(LONDON_VAN, 0xe9e2d0, { wheels: { axles: [-1.5, 1.6], radius: 0.36, track: 0.96 }, bends: [1.15] });
  for (const face of FLANKS) {
    works.lay('solid', band, LONDON_VAN.patch(face, rectangle(-2.2, 0.85, 1.05, 1.2), 0.008, 2));
    works.glass(LONDON_VAN, face, rectangle(0.55, 1.35, 1.35, 1.95));
    works.passenger(LONDON_VAN, face, 0.92, 1.37, 0x7b685a, 0.95);
    works.door(LONDON_VAN, face, [0.45, 0.45, 1.36, 1.3], 0.62);
    works.line(LONDON_VAN, face, rectangle(-2.1, 1.36, 0.2, 2.02), band, 0.012, true);
  }
  works.glass(LONDON_VAN, 'front', rectangle(-0.78, 1.3, 0.78, 2.05));
  for (const x of [-0.42, 0.42]) works.glass(LONDON_VAN, 'rear', rectangle(x - 0.32, 1.35, x + 0.32, 1.95));
  works.lamps(LONDON_VAN, 0.7, 0.75, 0.12);
  works.bumper(2.46, 0.36, 1.7);
  works.bumper(-2.42, 0.36, 1.8);
};

const TUB = new Shell({
  width: 1.44,
  bottom: 0.56,
  top: 1.34,
  rear: -1.3,
  front: 0.62,
  round: [0.2, 0.1, 0.3],
  shape: (p) => {
    const low = clamp((1.34 - p.y) / 0.78, 0, 1);
    p.y += 0.26 * low * ((p.z + 0.34) / 0.96) ** 2;
    p.x *= 1 - 0.18 * low ** 2;
  },
});
const HOOD = new Shell({ width: 1.42, bottom: 1.32, top: 2.2, rear: -1.28, front: 0.6, round: [0.2, 0.24, 0.22] });

const horseless: Drawing = (works) => {
  const { kit, fine } = works;
  const [green, plum] = [0x1f4a3d, 0x4a2430];
  works.body(TUB, green);
  works.body(HOOD, plum);
  for (const face of FLANKS) {
    for (const [from, to] of [
      [-1.05, -0.42],
      [-0.3, 0.36],
    ])
      works.glass(HOOD, face, rectangle(from, 1.42, to, 1.96), 0xffcf86);
    works.passenger(HOOD, face, -0.74, 1.42, 0x3b2430, 0.9);
    works.line(
      TUB,
      face,
      every(-1.1, 0.5, 0.4).map((z) => [z, 1.28] as const),
      BRASS,
      0.018
    );
    works.door(TUB, face, [-0.36, 0.8, 0.42, 1.24], 0.28);
  }
  works.glass(HOOD, 'rear', rectangle(-0.3, 1.5, 0.3, 1.9), 0xffcf86);
  kit.box('solid', 0x2a1c14, [0, 0.66, 1.18], [1.16, 0.08, 1.2]);
  kit.box('solid', plum, [0, 0.74, 0.86], [1.1, 0.36, 0.42]);
  kit.slab('solid', green, [0, 1.0, 1.86], [1.16, 0.62, 0.05], [0.24, 0, 0]);
  kit.rod('solid', BRASS, [0.2, 0.76, 1.55], [0.2, 1.5, 1.26], 0.02);
  works.sitter([0.2, 1.1, 0.86], 0x2c2a3e, 0xd9a883, 0x17141c);
  works.spoked(-0.92, 0.6, 0.86, 0x8a3a2a);
  works.spoked(1.42, 0.44, 0.8, 0x8a3a2a);
  for (const side of [-1, 1]) {
    kit.box('solid', BRASS, [side * 0.82, 1.42, 0.62], [0.16, 0.06, 0.16]);
    kit.box('glow', 0xffd27a, [side * 0.82, 1.48, 0.62], [0.12, 0.2, 0.12]);
    kit.shape(CONE, 'solid', BRASS, [side * 0.82, 1.68, 0.62], [0.11, 0.12, 0.11]);
  }
  kit.box('solid', 0x7a4a26, [-0.1, 2.2, -0.55], [0.9, 0.3, 0.62]);
  kit.box('solid', 0x3f5a5e, [0.16, 2.5, -0.5], [0.6, 0.2, 0.44]);
  if (!fine) return;
  for (const x of [-0.36, 0.16]) kit.box('solid', BRASS, [x, 2.2, -0.55], [0.06, 0.31, 0.64]);
  for (const side of [-1, 1]) kit.rod('solid', BRASS, [side * 0.6, 2.34, -1.1], [side * 0.6, 2.34, 0.3], 0.014);
};

const CHASSIS = new Shell({ width: 2.3, bottom: 0.5, top: 1.66, rear: -4.1, front: 2.7, round: [0.14, 0.1, 0.34] });
const SALOON = new Shell({ width: 2.2, bottom: 1.62, top: 2.78, rear: -4.0, front: 2.6, round: [0.12, 0.1, 0.3] });
const CORNICE = new Shell({ width: 2.52, bottom: 2.7, top: 2.98, rear: -4.3, front: 2.95, round: [0.3, 0.22, 0.4] });
const CLERESTORY = new Shell({ width: 1.2, bottom: 2.9, top: 3.42, rear: -3.4, front: 2.1, round: [0.3, 0.2, 0.3] });
const BONNET = new Shell({ width: 1.3, bottom: 0.6, top: 1.5, rear: 2.6, front: 4.1, round: [0.38, 0.36, 0.14] });

const omnibus: Drawing = (works) => {
  const { kit, fine } = works;
  const [green, cream, wine] = [0x21473a, 0xd8c9a2, 0x5a2430];
  const wheels = { axles: [-2.6, 3.3], radius: 0.52, track: 1.1, hub: wine };
  works.body(CHASSIS, green, { wheels: { ...wheels, axles: [-2.6] } });
  works.panel(BONNET, green);
  works.roll({ ...wheels, axles: [3.3], track: 0.98 });
  works.body(SALOON, cream);
  works.panel(CORNICE, wine);
  works.panel(CLERESTORY, green);
  for (const face of FLANKS) {
    for (const [i, [from, to]] of windows(-3.75, 2.3, 7, 0.2).entries()) {
      works.glass(SALOON, face, rectangle(from, 1.8, to, 2.56), 0xffd08a);
      if (i % 3 !== 1) works.passenger(SALOON, face, (from + to) / 2, 1.8, i % 2 ? 0x3a2732 : 0x2c3327);
    }
    for (const [from, to] of windows(-3, 1.8, 6, 0.16))
      works.glass(CLERESTORY, face, rectangle(from, 3.04, to, 3.22), 0xffc470);
    works.line(
      CHASSIS,
      face,
      every(-3.7, 2.3, 3).map((z) => [z, 1.52] as const),
      BRASS,
      0.022
    );
    works.line(CHASSIS, face, rectangle(-1.7, 0.82, 1.9, 1.36), BRASS, 0.012, true);
  }
  works.glass(SALOON, 'front', rectangle(-0.86, 1.8, 0.86, 2.56));
  works.glass(SALOON, 'rear', rectangle(-0.7, 1.8, 0.7, 2.5), 0xffd08a);
  kit.box('solid', BRASS, [0, 0.66, 4.08], [0.7, 0.74, 0.08]);
  for (const side of [-1, 1]) {
    kit.slab('solid', wine, [side * 0.96, 1.12, 3.3], [0.34, 0.05, 1.3]);
    if (fine) kit.ball('solid', BRASS, [side * 0.62, 1.24, 4.0], [0.17, 0.17, 0.12]);
    kit.shape(DISC, 'glow', 0xffe2a0, [side * 0.62, 1.24, 4.125], [0.13, 0.13, 1], UPRIGHT);
    kit.box('glow', 0xff2a20, [side * 0.9, 1.1, -4.1], [0.12, 0.16, 0.04]);
    kit.box('glow', 0xffd27a, [side * 1.12, 2.3, 2.86], [0.1, 0.22, 0.12]);
  }
  if (fine) for (const z of [-3.2, -0.7, 1.9]) kit.ball('solid', BRASS, [0, 3.46, z], [0.06, 0.1, 0.06]);
};

const CART = new Shell({ width: 1.9, bottom: 0.72, top: 1.3, rear: -2.5, front: 0.9, round: [0.05, 0.05, 0.06] });
const TILT = new Shell({ width: 1.84, bottom: 1.28, top: 2.78, rear: -2.46, front: 0.86, round: [0.9, 0.9, 0.05] });
const ENGINE = new Shell({ width: 1.16, bottom: 0.62, top: 1.36, rear: 1.5, front: 2.5, round: [0.34, 0.32, 0.12] });

const carrier: Drawing = (works) => {
  const { kit, fine } = works;
  const [oak, canvas, iron] = [0x6b4527, 0xd6c6a0, 0x2b2a2c];
  works.panel(CART, oak);
  works.body(TILT, canvas);
  works.panel(ENGINE, 0x33465a);
  for (const face of FLANKS)
    for (const y of [0.9, 1.1])
      works.line(
        CART,
        face,
        [
          [-2.4, y],
          [0.8, y],
        ],
        0x3a2414,
        0.01
      );
  kit.box('solid', oak, [0, 0.62, 1.1], [1.7, 0.1, 1.1]);
  kit.box('solid', 0x4a2f1c, [0, 0.72, 0.98], [1.5, 0.42, 0.36]);
  works.sitter([0.3, 1.14, 1.0], 0x5b4a34, 0xc98f6a, 0x4a3524);
  kit.rod('solid', iron, [0.3, 1.2, 1.62], [0.3, 1.46, 1.42], 0.018);
  works.spoked(-1.55, 0.56, 1.02, 0xb0752f);
  works.spoked(1.9, 0.46, 0.84, 0xb0752f);
  for (const side of [-1, 1]) {
    if (fine) kit.ball('solid', BRASS, [side * 0.4, 1.2, 2.5], [0.13, 0.13, 0.1]);
    kit.shape(DISC, 'glow', 0xffe2a0, [side * 0.4, 1.2, 2.605], [0.1, 0.1, 1], UPRIGHT);
  }
  kit.box('glow', 0xffb45a, [0, 1.5, -2.62], [0.14, 0.22, 0.14]);
  if (!fine) return;
  const hoop = new THREE.TorusGeometry(1, 0.022, 4, 12, Math.PI);
  for (const z of [-2.3, -1.3, -0.3, 0.72])
    works.lay(
      'solid',
      0x8a6a40,
      hoop.clone().applyMatrix4(new THREE.Matrix4().makeScale(0.93, 0.92, 1).setPosition(0, 1.88, z))
    );
  hoop.dispose();
  kit.post('solid', 0x7d5230, [-0.5, 0.74, -2.68], 0.2, 0.5);
  kit.bud('solid', 0xc2ad82, [0.4, 0.94, -2.6], 0.24, 1);
};

const BUGGY = new Shell({
  width: 1.76,
  bottom: 0.3,
  top: 0.98,
  rear: -1.85,
  front: 1.95,
  round: [0.3, 0.3, 0.5],
  shape: (p) => {
    p.y += 0.12 * clamp((p.z - 0.4) / 1.5, 0, 1) ** 2 * clamp((p.y - 0.4) / 0.5, 0, 1);
  },
});
const SUNSHADE = new Shell({ width: 1.72, bottom: 1.98, top: 2.14, rear: -1.6, front: 0.7, round: [0.2, 0.14, 0.24] });

const buggy: Drawing = (works) => {
  const { kit, fine } = works;
  const [pink, cream, mint] = [0xff6fae, 0xfff1dc, 0x8fdcc4];
  const wheels = { axles: [-1.2, 1.25], radius: 0.36, track: 0.9, wall: 0xffffff, hub: pink };
  works.body(BUGGY, pink, { wheels, skirt: [0.6, cream] });
  works.panel(SUNSHADE, cream);
  for (const z of [-0.95, -0.05]) {
    if (fine) kit.ball('solid', mint, [0, 1.0, z], [0.72, 0.16, 0.3]);
    kit.slab('solid', mint, [0, 1.24, z - 0.26], [1.36, 0.46, 0.12], [-0.16, 0, 0]);
  }
  works.sitter([0.32, 1.02, 0], 0xfad14a, 0xe9b48e);
  if (fine) works.sitter([-0.34, 1.02, 0], 0x6fb9e6, 0x8a5a3c, cream);
  kit.slab('solid', 0xc9ecf2, [0, 1.3, 0.86], [1.34, 0.6, 0.03], [-0.4, 0, 0]);
  for (const side of [-1, 1]) {
    kit.rod('solid', 0xffffff, [side * 0.78, 0.9, -1.5], [side * 0.78, 2.02, -1.45], 0.026);
    if (fine) kit.rod('solid', 0xffffff, [side * 0.74, 0.96, 0.96], [side * 0.78, 2.02, 0.56], 0.026);
    works.door(BUGGY, side > 0 ? 'left' : 'right', [-0.5, 0.42, 0.42, 0.86], 0.2);
  }
  works.lamps(BUGGY, 0.55, 0.74, 0.15);
  works.bumper(1.98, 0.36, 1.3, 0xffffff);
  works.bumper(-1.9, 0.36, 1.3, 0xffffff);
  if (!fine) return;
  for (const face of FLANKS)
    for (const z of every(-1.38, 0.5, 0.235))
      works.lay(
        'solid',
        Math.round(z * 10) % 2 ? pink : cream,
        new THREE.CircleGeometry(0.115, 5, Math.PI, Math.PI).applyMatrix4(SUNSHADE.seat(face, z, 2.0, 0.012))
      );
  for (const z of [-1.2, -0.68, -0.16, 0.36]) kit.box('solid', pink, [0, 2.128, z], [1.42, 0.022, 0.24]);
};

const SHUTTLE = new Shell({
  width: 2.4,
  bottom: 0.4,
  top: 2.92,
  rear: -4.1,
  front: 4.1,
  round: [0.42, 0.46, 0.8],
  shape: (p) => {
    p.z -= 0.3 * clamp((p.y - 1.4) / 1.5, 0, 1) * clamp((p.z - 3) / 1.1, 0, 1);
  },
});

const seafront: Drawing = (works) => {
  const { kit, fine } = works;
  const [lilac, cream, pink] = [0xb79ae8, 0xfff3e2, 0xff8fbf];
  const wheels = { axles: [-2.5, 2.6], radius: 0.46, track: 1.21, wall: 0xffffff, hub: pink };
  works.body(SHUTTLE, cream, { wheels, skirt: [1.36, lilac] });
  for (const face of FLANKS) {
    for (const [i, [from, to]] of windows(-3.4, 2.2, 5, 0.22).entries()) {
      works.glass(SHUTTLE, face, rectangle(from, 1.56, to, 2.4), 0xffe6b4);
      if (i % 4 !== 3) works.passenger(SHUTTLE, face, from + 0.36, 1.56, [0x7a4a5c, 0x4a6b7a, 0x8a5a3c][i % 3]);
      if (i % 2 === 0) works.passenger(SHUTTLE, face, to - 0.3, 1.56, 0x5b4a6e, 0.86);
    }
    works.door(SHUTTLE, face, [2.32, 0.56, 3.02, 2.42], 2.46);
    works.glass(SHUTTLE, face, rectangle(2.42, 1.5, 2.94, 2.34), 0xffe6b4);
    if (!fine) continue;
    for (const [i, z] of every(-3.3, 3.3, 0.44).entries())
      works.lay(
        'solid',
        i % 2 ? pink : lilac,
        new THREE.CircleGeometry(0.22, 5, 0, Math.PI).applyMatrix4(SHUTTLE.seat(face, z, 1.35, 0.012))
      );
  }
  works.glass(SHUTTLE, 'front', rectangle(-0.92, 1.5, 0.92, 2.4), undefined, true);
  works.glass(SHUTTLE, 'rear', rectangle(-0.72, 1.6, 0.72, 2.3), 0xffe6b4);
  works.lamps(SHUTTLE, 0.72, 0.92, 0.19);
  works.bumper(4.1, 0.42, 1.7, 0xffffff);
  works.bumper(-4.12, 0.42, 1.7, 0xffffff);
  if (!fine) return;
  kit.ball('solid', 0x8fdcc4, [-0.44, 2.98, -1.3], [0.3, 0.06, 1.35]);
  kit.ball('solid', 0xffd166, [0.34, 2.98, -1.7], [0.28, 0.06, 1.25]);
  const ring = new THREE.TorusGeometry(0.34, 0.12, 5, 10).rotateX(Math.PI / 2);
  for (const [i, [x, z]] of (
    [
      [0, 0.9],
      [0.3, 1.7],
    ] as const
  ).entries())
    works.lay('solid', i ? pink : 0x6fc7e6, ring.clone().translate(x, 3.02 + i * 0.05, z));
  ring.dispose();
  for (const side of [-1, 1]) kit.rod('solid', 0xffffff, [side * 0.8, 3.02, -3], [side * 0.8, 3.02, 2.3], 0.02);
};

const PARLOUR = boxVan(-2.3, 2.3, 2.28, 0.62);

const icesVan: Drawing = (works) => {
  const { kit, fine } = works;
  const [mint, cream, pink] = [0x9be0c8, 0xfff3e2, 0xff8fbf];
  const wheels = { axles: [-1.45, 1.5], radius: 0.36, track: 0.96, wall: 0xffffff, hub: pink };
  works.body(PARLOUR, cream, { wheels, skirt: [1.12, mint], bends: [1.15] });
  for (const [i, face] of FLANKS.entries()) {
    const side = i ? -1 : 1;
    works.glass(PARLOUR, face, rectangle(-1.62, 1.3, 0.06, 2.02), 0xffe6b4);
    works.passenger(PARLOUR, face, -0.9, 1.3, 0xc8647e, 1.1);
    kit.box('solid', pink, [side * 1.06, 1.22, -0.78], [0.22, 0.05, 1.8]);
    const stripes = fine ? 6 : 1;
    for (let k = 0; k < stripes; k++)
      kit.slab(
        'solid',
        k % 2 ? 0xffffff : pink,
        [side * 1.2, 2.02, -0.78 + ((k + 0.5) / stripes - 0.5) * 1.8],
        [0.56, 0.03, 1.8 / stripes],
        [0, 0, side * -0.46]
      );
    works.glass(PARLOUR, face, rectangle(0.62, 1.32, 1.4, 1.95));
    works.passenger(PARLOUR, face, 0.96, 1.34, 0x9a7a66, 0.95);
    works.door(PARLOUR, face, [0.5, 0.45, 1.36, 1.26], 0.68);
    if (!fine) continue;
    for (const [k, z] of every(-2.05, 1.75, 0.38).entries())
      works.lay(
        'solid',
        k % 2 ? 0xffffff : 0xfff3e2,
        new THREE.CircleGeometry(0.19, 5, Math.PI, Math.PI).applyMatrix4(PARLOUR.seat(face, z, 1.13, 0.01))
      );
  }
  works.glass(PARLOUR, 'front', rectangle(-0.78, 1.3, 0.78, 2.0));
  works.lamps(PARLOUR, 0.68, 0.76, 0.15);
  works.bumper(2.32, 0.36, 1.6, 0xffffff);
  works.bumper(-2.32, 0.36, 1.7, 0xffffff);
  kit.shape(CONE, 'solid', 0xd99a52, [0, 3.0, -0.8], [0.36, -0.8, 0.36]);
  if (!fine) {
    kit.bud('solid', pink, [0, 3.14, -0.8], 0.38, 1);
    kit.bud('solid', cream, [0.04, 3.52, -0.78], 0.28, 2);
    return;
  }
  kit.ball('solid', pink, [0, 3.1, -0.8], [0.4, 0.34, 0.4]);
  kit.ball('solid', cream, [0.06, 3.48, -0.78], [0.31, 0.28, 0.31]);
  kit.ball('solid', 0xe23a4e, [0.08, 3.78, -0.78], [0.09, 0.09, 0.09]);
};

const TEARDROP = new Shell({
  width: 1.96,
  bottom: 0.2,
  top: 1.0,
  rear: -2.9,
  front: 2.7,
  round: [0.24, 0.24, 0.5],
  shape: (p) => {
    const up = clamp((p.y - 0.2) / 0.8, 0, 1);
    const nose = clamp((p.z - 0.6) / 2.1, 0, 1);
    const tail = clamp((-p.z - 0.4) / 2.5, 0, 1);
    p.x *= 1 - 0.2 * nose ** 2 - 0.5 * tail ** 1.8;
    p.y -= up * (0.22 * nose ** 1.6 + 0.3 * tail ** 1.7);
  },
});
const CANOPY = new Shell({
  width: 1.5,
  bottom: 0.84,
  top: 1.56,
  rear: -1.95,
  front: 1.15,
  round: [0.34, 0.34, 0.4],
  shape: (p) => {
    const up = clamp((p.y - 0.84) / 0.72, 0, 1);
    p.z -= 0.62 * up * clamp((p.z + 0.2) / 1.3, 0, 1);
    p.z += 0.7 * up * clamp((-p.z - 0.5) / 1.4, 0, 1);
    p.x *= 1 - 0.16 * up - 0.2 * clamp((-p.z - 0.8) / 1.1, 0, 1);
  },
});

const teardrop: Drawing = (works) => {
  const { kit, fine } = works;
  const [plum, gold, wine] = [0x4a2c60, 0xe0a63c, 0x8a1d2a];
  const wheel = { radius: 0.36, wall: gold, hub: 0x24252b };
  works.body(TEARDROP, plum, {
    wheels: [
      { ...wheel, axles: [1.45], track: 0.93 },
      { ...wheel, axles: [-1.5], track: 0.88 },
    ],
  });
  works.body(CANOPY, plum);
  for (const face of FLANKS) {
    for (const [from, to] of [
      [-1.2, -0.42],
      [-0.34, 0.42],
    ])
      works.glass(CANOPY, face, rectangle(from, 1.0, to, 1.36), 0xffd9a0, true);
    works.passenger(CANOPY, face, -0.76, 1.0, 0x5b2440, 0.76);
    works.passenger(CANOPY, face, 0.06, 1.0, 0x24303a, 0.76);
    works.line(
      TEARDROP,
      face,
      every(-2.3, 2.3, 0.46).map((z) => [z, 0.7] as const),
      gold,
      0.022
    );
    works.door(TEARDROP, face, [-0.42, 0.34, 0.46, 0.92], 0.28);
  }
  works.glass(CANOPY, 'front', rectangle(-0.52, 1.0, 0.52, 1.4), undefined, true);
  works.glass(CANOPY, 'rear', rectangle(-0.36, 1.12, 0.36, 1.3), undefined, true);
  works.lay('glow', 0xfff3cf, TEARDROP.patch('front', rectangle(-0.66, 0.56, -0.2, 0.66), 0.02, 1));
  works.lay('glow', 0xfff3cf, TEARDROP.patch('front', rectangle(0.2, 0.56, 0.66, 0.66), 0.02, 1));
  works.lay('glow', 0xff2a20, TEARDROP.patch('rear', rectangle(-0.5, 0.5, 0.5, 0.58), 0.02, 1));
  tailFin(kit, wine, [0, 0.72, -2.4], [1.0, 0.44, -0.42]);
  if (fine) kit.rod('solid', gold, [0, 0.98, -0.6], [0, 0.93, 1.9], 0.02);
};

const BARGE = new Shell({
  width: 2.5,
  bottom: 0.7,
  top: 2.8,
  rear: -4.6,
  front: 4.8,
  round: [0.5, 0.6, 0.7],
  shape: (p) => {
    const up = clamp((p.y - 0.7) / 2.1, 0, 1);
    const nose = clamp((p.z - 1.8) / 3, 0, 1);
    const tail = clamp((-p.z - 2.2) / 2.4, 0, 1);
    p.z -= 1.7 * up * nose;
    p.y += (1 - up) * (0.55 * nose ** 2 + 0.7 * tail ** 2);
    p.x *= 1 - 0.24 * nose ** 2 - 0.2 * tail ** 2;
  },
});

function tailFin(
  kit: StreetKit,
  colour: number,
  [x, y, z]: readonly [number, number, number],
  [long, tall, sweep]: readonly [number, number, number]
) {
  kit.sheet('solid', colour, [x + 0.02, y, z + long], [0, 0, -long], [0, tall, sweep]);
  kit.sheet('solid', tinted(colour, 0.85), [x - 0.02, y, z], [0, 0, long], [0, tall, sweep]);
  kit.rod('solid', colour, [x, y, z + long], [x, y + tall, z + long + sweep], 0.035);
  kit.rod('solid', colour, [x, y + tall, z + long + sweep], [x, y + tall, z + sweep], 0.035);
}

const airBarge: Drawing = (works) => {
  const { kit, fine } = works;
  const [teal, gold, ivory] = [0x12807a, 0xe0a63c, 0xf2e8d2];
  works.body(BARGE, ivory, { skirt: [1.42, teal] });
  for (const [i, face] of FLANKS.entries()) {
    const side = i ? -1 : 1;
    for (const [k, [from, to]] of windows(-3.3, 2.6, 6, 0.1).entries()) {
      works.glass(BARGE, face, rectangle(from, 1.6, to, 2.26), 0xffdfae);
      if (k % 5 !== 2)
        works.passenger(BARGE, face, (from + to) / 2 + 0.1, 1.6, [0x6b2440, 0x2a5a58, 0x55306a][k % 3], 0.92);
    }
    for (const y of [1.44, 2.4])
      works.line(
        BARGE,
        face,
        every(-3.8, 3.4, 0.9).map((z) => [z, y] as const),
        gold,
        0.03
      );
    kit.box('glow', 0x59e0d2, [side * 0.86, 0.68, -0.1], [0.12, 0.06, 4.4]);
    tailFin(kit, gold, [side * 0.8, 2.58, -4.0], [1.3, 0.74, -0.7]);
    if (!fine) continue;
    for (const z of [-2.3, 1.5]) {
      kit.post('solid', 0x3a434d, [side * 0.66, 0.44, z], 0.34, 0.3);
      lying(kit, 0x59e0d2, [side * 0.66, 0.43, z], [0.3, 0.3]);
    }
  }
  works.glass(BARGE, 'front', rectangle(-0.8, 1.66, 0.8, 2.3));
  works.lay('glow', 0xfff3cf, BARGE.patch('front', rectangle(-0.8, 1.16, 0.8, 1.26), 0.02, 1));
  works.lay('glow', 0xff2a20, BARGE.patch('rear', rectangle(-0.8, 1.5, 0.8, 1.6), 0.02, 1));
  kit.box('solid', teal, [0, 2.78, -0.8], [0.9, 0.12, 3.4]);
};

const LARDER = new Shell({ width: 2.06, bottom: 0.46, top: 2.5, rear: -3.1, front: 0.95, round: [0.4, 0.4, 0.12] });
const WHEELHOUSE = new Shell({
  width: 1.96,
  bottom: 0.36,
  top: 2.02,
  rear: 1.0,
  front: 2.75,
  round: [0.34, 0.34, 0.4],
  shape: (p) => {
    p.z -= 0.5 * clamp((p.y - 1.1) / 0.9, 0, 1) * clamp((p.z - 1.4) / 1.3, 0, 1);
  },
});

const banquetVan: Drawing = (works) => {
  const { kit, fine } = works;
  const [ivory, gold, coral] = [0xf2e8d2, 0xe0a63c, 0xd6502f];
  const wheels = { axles: [-2.35, -1.45], radius: 0.4, track: 1.01, wall: gold, hub: 0x24252b };
  works.body(LARDER, ivory, { wheels, sill: 0.46 });
  works.body(WHEELHOUSE, coral, { wheels: { ...wheels, axles: [1.9], track: 0.96 }, bends: [1.1] });
  for (const face of FLANKS) {
    for (const z of fine ? [-2.86, -1.9, -0.94, 0.02, 0.76] : [])
      works.line(
        LARDER,
        face,
        every(0.62, 2.1, 0.74).map((y) => [z, y] as const),
        gold,
        0.026
      );
    works.lay('solid', coral, LARDER.patch(face, rectangle(-2.8, 1.28, 0.7, 1.72), 0.012, 1));
    works.lay('solid', gold, new THREE.CircleGeometry(0.34, 14).applyMatrix4(LARDER.seat(face, -1.1, 1.5, 0.03)));
    works.lay(
      'solid',
      ivory,
      new THREE.CircleGeometry(0.2, 8, 0, Math.PI).applyMatrix4(LARDER.seat(face, -1.1, 1.45, 0.045))
    );
    works.glass(WHEELHOUSE, face, rectangle(1.2, 1.2, 2.05, 1.72), 0xffd9a0, true);
    works.passenger(WHEELHOUSE, face, 1.62, 1.2, 0x3a2430, 0.9);
    works.door(WHEELHOUSE, face, [1.12, 0.94, 2.16, 1.8], 1.3);
  }
  works.glass(WHEELHOUSE, 'front', rectangle(-0.76, 1.16, 0.76, 1.74), undefined, true);
  works.lamps(WHEELHOUSE, 0.6, 0.78, 0.13);
  works.bumper(2.74, 0.4, 1.6, gold);
  kit.box('solid', 0xb9b2a2, [0, 0.62, -3.11], [1.6, 1.5, 0.03]);
  kit.box('solid', gold, [0, 0.62, -3.13], [0.03, 1.5, 0.03]);
};

const SEDAN = new Shell({
  width: 1.84,
  bottom: 0.28,
  top: 0.98,
  rear: -2.45,
  front: 2.35,
  round: [0.14, 0.14, 0.2],
  shape: (p) => {
    const up = clamp((p.y - 0.28) / 0.7, 0, 1);
    p.y -= up * 0.1 * clamp((p.z - 0.9) / 1.4, 0, 1) ** 1.5;
    p.x *= 1 - 0.06 * clamp((Math.abs(p.z) - 1.4) / 1, 0, 1) ** 2;
  },
});
const SEDAN_ROOF = new Shell({
  width: 1.58,
  bottom: 0.92,
  top: 1.48,
  rear: -1.75,
  front: 0.98,
  round: [0.2, 0.16, 0.24],
  shape: (p) => {
    const up = clamp((p.y - 0.92) / 0.56, 0, 1);
    p.x *= 1 - 0.14 * up;
    p.z -= 0.62 * up * clamp((p.z + 0.1) / 1, 0, 1);
    p.z += 0.52 * up * clamp((-p.z - 0.8) / 0.9, 0, 1);
  },
});

const sedan: Drawing = (works) => {
  const { kit } = works;
  const [orange, green] = [0xe3832c, 0x23553c];
  works.body(SEDAN, orange, { wheels: { axles: [-1.45, 1.45], radius: 0.33, track: 0.91 }, skirt: [0.6, green] });
  works.body(SEDAN_ROOF, orange);
  for (const face of FLANKS) {
    for (const [from, to] of [
      [-1.12, -0.44],
      [-0.34, 0.36],
    ])
      works.glass(SEDAN_ROOF, face, rectangle(from, 1.0, to, 1.36), undefined, true);
    works.passenger(SEDAN_ROOF, face, 0.02, 1.0, 0x84705f, 0.76);
    works.passenger(SEDAN_ROOF, face, -0.8, 1.0, 0x6f5c66, 0.76);
    works.door(SEDAN, face, [-0.36, 0.38, 0.62, 0.92], -0.2);
    works.door(SEDAN, face, [-1.28, 0.38, -0.4, 0.92], -1.1);
  }
  works.glass(SEDAN_ROOF, 'front', rectangle(-0.56, 1.0, 0.56, 1.38));
  works.glass(SEDAN_ROOF, 'rear', rectangle(-0.5, 1.0, 0.5, 1.34));
  works.lay('solid', 0x17191c, SEDAN.patch('front', rectangle(-0.44, 0.5, 0.44, 0.74), 0.014, 1));
  works.lamps(SEDAN, 0.64, 0.66, 0.1);
  works.bumper(2.36, 0.34, 1.7);
  works.bumper(-2.47, 0.36, 1.7);
  for (const side of [-1, 1]) kit.box('solid', orange, [side * 0.92, 0.98, 0.66], [0.15, 0.1, 0.08]);
  kit.box('solid', 0x17191c, [0, 1.47, -0.3], [0.66, 0.03, 0.22]);
  kit.box('glow', 0xfff0c2, [0, 1.5, -0.3], [0.6, 0.14, 0.16]);
};

const PARCEL = new Shell({ width: 2.02, bottom: 0.4, top: 2.62, rear: -2.9, front: 2.0, round: [0.12, 0.2, 0.12] });
const SNOUT = new Shell({ width: 1.88, bottom: 0.4, top: 1.24, rear: 1.8, front: 2.66, round: [0.2, 0.24, 0.24] });

const stepVan: Drawing = (works) => {
  const { kit } = works;
  const [white, green] = [0xf4f2ec, 0x2f7d46];
  const wheels = { axles: [-1.75, 1.95], radius: 0.38, track: 0.99 };
  works.body(PARCEL, white, { wheels: { ...wheels, axles: [-1.75] } });
  works.body(SNOUT, white, { wheels: { ...wheels, axles: [1.95], track: 0.95 } });
  for (const face of FLANKS) {
    works.lay('solid', green, PARCEL.patch(face, rectangle(-2.75, 1.0, 0.78, 1.3), 0.01, 1));
    works.lay('solid', 0x8fbf6a, PARCEL.patch(face, rectangle(-2.75, 1.36, 0.78, 1.44), 0.01, 1));
    works.glass(PARCEL, face, rectangle(1.0, 1.38, 1.72, 2.2));
    works.passenger(PARCEL, face, 1.34, 1.4, 0x84705f, 0.95);
    works.door(PARCEL, face, [0.88, 0.5, 1.84, 2.32], 1.02);
    works.line(
      PARCEL,
      face,
      [
        [-2.7, 2.44],
        [1.8, 2.44],
      ],
      0xb9bcc0,
      0.02
    );
  }
  for (const x of [-0.45, 0.45]) works.glass(PARCEL, 'front', rectangle(x - 0.42, 1.36, x + 0.42, 2.24));
  works.lay('solid', 0x17191c, SNOUT.patch('front', rectangle(-0.42, 0.6, 0.42, 0.9), 0.012, 1));
  works.lamps(SNOUT, 0.66, 0.76, 0.12);
  works.bumper(2.68, 0.38, 1.8, 0x3b3d42);
  works.bumper(-2.94, 0.38, 1.9, 0x3b3d42);
  kit.box('solid', 0xc9ccd0, [0, 0.62, -2.915], [1.7, 1.84, 0.03]);
  for (const y of every(0.9, 2.2, 0.26)) kit.box('solid', 0x9a9da2, [0, y, -2.935], [1.7, 0.02, 0.02]);
  for (const side of [-1, 1]) kit.box('solid', 0x17191c, [side * 1.16, 1.6, 1.95], [0.1, 0.32, 0.16]);
};

const onRails: Drawing = (works) => {
  streetcar(works.kit, [0, 0, 0], 0, undefined, 11);
  works.roll({ axles: [-3.7, -2.5, 2.5, 3.7], radius: 0.32, track: 1.04, hub: 0x3b3d42 });
};

export const LONDON_FLEET: Fleet = { cab: blackCab, bus: doubleDecker, van: deliveryVan };

export const FLEETS: Partial<Record<string, Fleet>> = {
  'harry-potter': { cab: horseless, bus: omnibus, van: carrier },
  barbie: { cab: buggy, bus: seafront, van: icesVan },
  'hunger-games': { cab: teardrop, bus: airBarge, van: banquetVan },
  toronto: { cab: sedan, bus: onRails, van: stepVan },
};
