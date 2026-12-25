import * as THREE from 'three';
import { stillFigure } from '../still-figure';
import { type Point, StreetKit } from '../street-kit';

const [GOLD, PALE, DEEP] = [0xe0ab48, 0xffd984, 0xa8752a];
/** She is built leaning forward and stood up again, which leaves her on the ball of one foot. */
const TILT = 0.62;
const FEATHER = new THREE.SphereGeometry(1, 8, 6).translate(0, 1, 0);

function bow(kit: StreetKit, at: Point, tilt: Point) {
  const line = new THREE.CatmullRomCurve3(
    [
      [-0.16, -0.86, 0],
      [-0.03, -0.77, 0],
      [0.15, -0.42, 0],
      [0.04, 0, 0],
      [0.15, 0.42, 0],
      [-0.03, 0.77, 0],
      [-0.16, 0.86, 0],
    ].map(([x, y, z]) => new THREE.Vector3(x, y, z))
  );
  const limbs = new THREE.TubeGeometry(line, kit.fine ? 40 : 18, 0.026, 6, false);
  kit.within(
    new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...tilt)).setPosition(new THREE.Vector3(...at)),
    () => {
      kit.shape(limbs, 'solid', PALE, [0, 0, 0], [1, 1, 1]);
      kit.rod('solid', PALE, [-0.03, -0.77, 0], [-0.03, 0.77, 0], 0.006);
      kit.rod('solid', DEEP, [0.05, -0.1, 0], [0.05, 0.1, 0], 0.038);
    }
  );
  limbs.dispose();
}

/** Three rows of feathers, the middle row pale. */
function wing(kit: StreetKit, side: number) {
  const bone = (k: number): Point => [side * (0.08 + 0.62 * k), 1.36 + 0.62 * Math.sin(k * 1.35), -0.14 - 0.12 * k];
  for (const [count, long, wide, out, tone] of [
    [11, 1.08, 0.085, -0.03, GOLD],
    [9, 0.62, 0.08, 0, PALE],
    [7, 0.34, 0.075, 0.03, GOLD],
  ] as const)
    for (let i = 0; i < count; i++) {
      const k = i / (count - 1);
      const [x, y, z] = bone(k);
      const reach = long * (0.42 + 0.58 * Math.sin(0.35 + k * 1.3));
      const lean = -side * (2.75 - 2.2 * k);
      kit.shape(FEATHER, 'solid', tone, [x, y, z + out], [wide, reach / 2, 0.018], [0, 0, lean]);
    }
  for (let i = 0; i < 6; i++) kit.rod('solid', DEEP, bone(i / 6), bone((i + 1) / 6), 0.045 - i * 0.004);
}

function braid(kit: StreetKit) {
  const fall = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0.06, 1.62, -0.06),
    new THREE.Vector3(0.2, 1.48, 0.14),
    new THREE.Vector3(0.13, 1.08, 0.2)
  );
  const spot = new THREE.Vector3();
  for (let i = 0; i < 12; i++) {
    fall.getPoint(i / 11, spot);
    const size = 0.062 - i * 0.0022;
    kit.ball('solid', i % 2 ? DEEP : 0x8a5d1e, [spot.x + (i % 2 ? 0.016 : -0.016), spot.y, spot.z], [size, 0.05, size]);
  }
}

function figure(kit: StreetKit) {
  const { body, head } = stillFigure(
    {
      skin: PALE,
      hair: DEEP,
      hairstyle: 'bun',
      cut: 'tunic',
      coat: GOLD,
      legs: GOLD,
      shoes: DEEP,
      shirt: PALE,
      trim: PALE,
      physique: { girth: 0.88, shoulders: 0.92, hips: 1, legs: 1.06, head: 1 },
    },
    {
      hips: 0.97,
      lean: -TILT - 0.06,
      nod: -TILT,
      glance: 0.12,
      feet: [
        [0.02, 0.1, 0.66],
        [-0.12, 0.52, -0.2],
      ],
      hands: [
        [0.36, 1.8, -0.5],
        [-0.62, 1.2, -0.3],
      ],
      curl: 1.2,
    },
    kit.fine ? 'near' : 'far'
  );
  kit.within(new THREE.Matrix4().makeRotationX(TILT), () => {
    for (const part of [body, ...head]) kit.shape(part, 'solid', 0xffffff, [0, 0, -0.66], [1, 1, 1]);
  });
  for (const part of [body, ...head]) part.dispose();
}

/** Eros has gone on holiday. A golden archer keeps his place, on tiptoe, with nothing on the string. */
export function archer(group: THREE.Group, at: Point, fine: boolean) {
  const kit = new StreetKit(fine);
  figure(kit);
  braid(kit);
  for (const side of [-1, 1]) wing(kit, side);
  bow(kit, [0.38, 2.12, 0.06], [0, 0.3, -0.24]);
  const apple = new THREE.SphereGeometry(1, 16, 10);
  kit.shape(apple, 'solid', 0xc8452e, [0, 0.06, 0.04], [0.15, 0.13, 0.15]);
  apple.dispose();
  kit.rod('solid', DEEP, [0.02, 0.16, -0.06], [0.06, 0.26, -0.12], 0.012);
  const metal = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.2,
    emissive: 0x2c1a06,
  });
  metal.userData.surface = 'none';
  const statue = new THREE.Mesh(kit.layer('solid').geometry(), metal);
  statue.name = 'golden-archer';
  statue.position.set(...at);
  statue.rotation.y = -0.3;
  statue.scale.setScalar(1.4);
  group.add(statue);
}
