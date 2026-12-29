import * as THREE from 'three';
import { cord } from './cord';
import { Grove, growFir } from './foliage';
import { CONE, flatUv, made } from './front-shapes';
import { underRoof } from './ground-cover';
import { raiseMonument } from './monument';
import type { QualityTier } from './post-processing';
import { makeRng, pickFloat, pickFrom } from './rng';
import {
  along,
  type Bough,
  boughsOf,
  type Fir,
  facetedBoughs,
  NEEDLES,
  needledBoughs,
  stringOfLights,
} from './somerset-fir';
import { RINK } from './somerset-ice';
import { lampHalo } from './station-textures';
import { BULB, lit, type Point, StreetKit } from './street-kit';

const Z = -28.422;
const BOARDS = RINK.middle - RINK.depth / 2 - 0.1;
const SPRUCE = 0x12261c;
const CORD = 0x15181d;
const FAIRY = [lit(0xffcf8c, 4.2), lit(0xffb867, 3.4), lit(0xffe3bd, 4)];
const BAUBLES = [0x9c1722, 0xc58f35, 0xb0532d, 0xc9c2b4];
const SMALL = [5.717, 12.892, 16.011];
const SPARK = made(
  [
    [
      [0, -1, 0],
      [1, 0, 0],
      [0, 1, 0],
      [-1, 0, 0],
    ],
    [
      [0, -1, 0],
      [0, 0, -1],
      [0, 1, 0],
      [0, 0, 1],
    ],
  ],
  flatUv
);

function starShape(depth: number) {
  const outline = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5;
    const r = i % 2 ? 0.431 : 1;
    if (i === 0) outline.moveTo(0, r);
    else outline.lineTo(r * Math.sin(angle), r * Math.cos(angle));
  }
  outline.closePath();
  return new THREE.ExtrudeGeometry(outline, { depth, bevelSize: 0.05, bevelThickness: 0.07, bevelSegments: 1 });
}

const flattened = ({ z, radius }: Fir, out: number) =>
  out > 0 ? out * Math.min(1, (BOARDS - z) / (radius * 1.31)) : out;

function pressFlat(tree: Fir, leaves: THREE.BufferGeometry): void {
  const { position } = leaves.attributes;
  const [root, tip] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < position.count; i += 2) {
    root.fromBufferAttribute(position, i);
    tip.fromBufferAttribute(position, i + 1);
    const long = Math.hypot(tip.x - root.x, tip.z - root.z);
    root.z = flattened(tree, root.z);
    tip.z = flattened(tree, tip.z);
    tip.y = root.y + (tip.y - root.y) * (Math.hypot(tip.x - root.x, tip.z - root.z) / long);
    position.setZ(i, root.z);
    position.setXYZ(i + 1, ...tip.toArray());
  }
}

function heart(tree: Fir): THREE.BufferGeometry {
  const cone = CONE.clone();
  const { position } = cone.attributes;
  for (let i = 0; i < position.count; i++) position.setZ(i, flattened(tree, position.getZ(i)));
  return cone;
}

function fir(kit: StreetKit, grove: Grove | null, tree: Fir): Bough[] {
  const { x, z, height, radius, seed } = tree;
  const foot = height * 0.09;
  const boughs = boughsOf(tree, BOARDS - z);
  const rng = makeRng(seed + 1);
  kit.rod('trim', 0x4a3527, [x, 0, z], [x, height * 0.7, z], radius * 0.055);
  const thick = radius * (grove ? 0.3 : 0.42);
  kit.shape(heart(tree), 'trim', grove ? SPRUCE : 0x14291e, [x, foot * 1.6, z], [thick, height * 0.85, thick]);
  if (!grove) {
    kit.shape(facetedBoughs(boughs, rng), 'trim', 0xffffff, [0, 0, 0], [1, 1, 1]);
    return boughs;
  }
  const leaves = growFir(makeRng(seed), {
    foot,
    height,
    radius,
    whorls: Math.round(8 + height * 1.9),
    colours: NEEDLES,
    frost: 0.16,
  });
  pressFlat(tree, leaves);
  grove.specimen({ leaves }, new THREE.Matrix4().makeTranslation(x, 0, z));
  grove.specimen({ leaves: needledBoughs(boughs, rng) }, new THREE.Matrix4());
  return boughs;
}

function fairyLights(kit: StreetKit, boughs: readonly Bough[], loose: number, size: number): THREE.Vector3[] {
  const rng = makeRng(loose);
  const bulbs = stringOfLights(boughs, kit.fine ? 0.24 : 0.3);
  for (let i = 0; i < loose; i++) bulbs.push(along(pickFrom(rng, boughs), pickFloat(rng, 0.4, 0.98)));
  bulbs.forEach((bulb, i) => {
    kit.shape(kit.fine ? BULB : SPARK, 'glow', FAIRY[i % 3], bulb.toArray(), [size, size * 1.3, size]);
  });
  return bulbs;
}

function paintedBall() {
  const ball = new THREE.SphereGeometry(1, 7, 5);
  const facing = new THREE.Vector3();
  const { normal } = ball.attributes;
  const light = Array.from({ length: normal.count }, (_, i) => {
    const open = facing.fromBufferAttribute(normal, i).dot(new THREE.Vector3(-0.4, 0.7, 0.6));
    return 0.45 + 0.7 * Math.max(0, open) + 3 * Math.max(0, open) ** 14;
  });
  ball.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(
      light.flatMap((level) => [level, level, level]),
      3
    )
  );
  return ball;
}

function baubles(boughs: readonly Bough[], quality: QualityTier): THREE.InstancedMesh {
  const rng = makeRng(2416);
  const fine = quality === 'high';
  const stout = boughs.filter(({ out }) => out.length() > 0.8);
  const count = 190;
  const glass = fine
    ? new THREE.MeshStandardMaterial({ roughness: 0.2, metalness: 0.62, envMapIntensity: 1.7 })
    : new THREE.MeshBasicMaterial({ vertexColors: true });
  glass.userData.surface = 'none';
  const mesh = new THREE.InstancedMesh(fine ? new THREE.SphereGeometry(1, 14, 10) : paintedBall(), glass, count);
  const [place, colour] = [new THREE.Matrix4(), new THREE.Color()];
  const hung: { at: THREE.Vector3; size: number }[] = [];
  const hang = (i: number) => {
    const bough = stout[Math.floor(((i + rng()) / count) * stout.length)];
    const size = 0.1 + 0.08 * rng();
    const at = along(bough, pickFloat(rng, 0.88, 0.98)).addScaledVector(bough.out, (size + 0.08) / bough.out.length());
    at.y -= size;
    return { at, size };
  };
  for (let i = 0; i < count; i++) {
    let ball = hang(i);
    for (let tries = 0; tries < 8 && hung.some(({ at, size }) => at.distanceTo(ball.at) < size + ball.size); tries++)
      ball = hang(i);
    hung.push(ball);
    mesh.setMatrixAt(i, place.makeScale(ball.size, ball.size, ball.size).setPosition(ball.at));
    mesh.setColorAt(i, colour.set(BAUBLES[i % 4]));
  }
  mesh.name = 'tree-baubles';
  return mesh;
}

interface Halo {
  at: Point;
  wide: number;
}

function festoon(kit: StreetKit, z: number, [end, middle]: readonly [number, number], seed: number, halos: Halo[]) {
  const rng = makeRng(seed);
  const count = 62;
  const star = starShape(0.2);
  const at = (i: number) => {
    const share = (i / count) * 2 - 1;
    return [share * 21.6, middle + (end - middle) * share * share, z] as const;
  };
  for (let i = 0; i < count; i++) {
    const [a, b] = [at(i), at(i + 1)];
    cord(kit, CORD, a, b, 0.016);
    if (i === 0) continue;
    const [x, y] = a;
    kit.rod('solid', CORD, [x, y, z], [x, y - 0.1, z], 0.03);
    kit.shape(kit.fine ? BULB : SPARK, 'glow', FAIRY[(i * 2) % 3], [x, y - 0.17, z], [0.06, 0.085, 0.06]);
    halos.push({ at: [x, y - 0.17, z + 0.1], wide: 0.62 });
    if (i % 7 === 0) {
      const drop = 0.7 + 0.7 * rng();
      cord(kit, CORD, [x, y - 0.1, z], [x, y - drop, z], 0.01);
      kit.shape(star, 'glow', lit(0xffcf90, 1.5), [x, y - drop - 0.2, z], [0.2, 0.2, 0.2], [0, rng() - 0.5, 0]);
    }
  }
}

export function* winterTree(group: THREE.Group, textures: THREE.Texture[], quality: QualityTier) {
  const fine = quality === 'high';
  const kit = new StreetKit(fine, makeRng(2412));
  const grove = fine ? new Grove(makeRng(2413)) : null;
  const tree: Fir = { x: 0, z: Z, height: 12.7, radius: 4.2, seed: 2414 };
  const boughs = fir(kit, grove, tree);
  const halos: Halo[] = [];
  kit.box('trim', 0x3a2a20, [0, 0, Z], [2.3, 0.9, 2.3]);
  fairyLights(kit, boughs, fine ? 330 : 120, fine ? 0.045 : 0.07).forEach(({ x, y, z }, i) => {
    if (!fine && i % 2 && z > Z) halos.push({ at: [x, y, z + 0.1], wide: 0.95 });
  });
  yield;
  kit.shape(starShape(0.1), 'glow', lit(0xffd998, 3), [0, 12.95, Z], [0.62, 0.62, 0.62]);
  SMALL.forEach((x, i) => {
    for (const side of [-1, 1]) {
      const large = i === 1;
      const small: Fir = {
        x: side * x,
        z: -26.47,
        height: large ? 6.6 : 4.6,
        radius: large ? 1.9 : 1.3,
        seed: 2420 + i * 2 + side,
      };
      kit.box('trim', 0x4a3426, [small.x, 0, small.z], [0.95, 0.55, 0.95]);
      fairyLights(kit, fir(kit, grove, small), 40, fine ? 0.035 : 0.05);
    }
  });
  yield;
  festoon(kit, -12.75, [15.3, 11.4], 7, halos);
  festoon(kit, -17.75, [15.3, 14.05], 8, halos);
  kit.light({ colour: 0xffc47c, intensity: 1.5, reach: 13, size: 2.2, key: true }, [0, 4.6, Z + 4.4]);
  raiseMonument(kit, group, { quality, dusk: { sky: 0x8d8fd0, ground: 0xb07c52, strength: 3.4 }, shine: 1 });
  grove?.addTo(group);
  const needles = group.getObjectByName('grove-leaves');
  if (needles instanceof THREE.Mesh) underRoof(needles.material);
  group.add(baubles(boughs, quality));

  const halo = lampHalo();
  textures.push(halo);
  const glow = new THREE.MeshBasicMaterial({
    map: halo,
    color: 0x9a7a55,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const crown = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), glow);
  crown.name = 'star-glow';
  crown.position.set(0, 12.95, Z + 0.211);
  const auras = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), glow, halos.length);
  const place = new THREE.Matrix4();
  halos.forEach(({ at, wide }, i) => {
    auras.setMatrixAt(i, place.makeScale(wide, wide, 1).setPosition(...at));
  });
  group.add(crown, auras);
  return glow;
}
