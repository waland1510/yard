import * as THREE from 'three';
import { Sculpt } from './figure-sculpt';
import { underRoof } from './ground-cover';
import { lathed, type Profile } from './lathe';
import { patchMaterial } from './material-patch';
import { pickFrom } from './rng';
import { BULB, lit, type Point, type Shade, type StreetKit, shade } from './street-kit';

type Rng = () => number;

const toned = (colour: Shade, by: number) => shade(colour).clone().multiplyScalar(by);

function displayed(light: THREE.Color): THREE.MeshStandardMaterial {
  const material = underRoof(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }));
  return patchMaterial(material, 'shop:goods', (shader) => {
    shader.uniforms.shopLight = { value: light };
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying vec3 shopFace;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nshopFace = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform vec3 shopLight;\nvarying vec3 shopFace;\nvoid main() {')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float shopFall = .2 + .8 * smoothstep(-.5, 1., dot(normalize(shopFace), vec3(0., .78, .62)));
        totalEmissiveRadiance += diffuseColor.rgb * shopLight * shopFall;`
      );
  });
}

export function raiseDisplays(kit: StreetKit, light: THREE.Color, group: THREE.Group): THREE.Mesh[] {
  const raised = [...kit.layers].map(([layer, batch]) => {
    const material =
      layer === 'glow'
        ? new THREE.MeshBasicMaterial({ vertexColors: true })
        : layer === 'pane'
          ? new THREE.MeshStandardMaterial({
              color: 0x8a94a0,
              metalness: 1,
              roughness: 0.05,
              transparent: true,
              opacity: 0.13,
              depthWrite: false,
            })
          : displayed(light);
    material.userData.surface = 'none';
    const mesh = new THREE.Mesh(batch.geometry(), material);
    mesh.name = `shop-${layer}`;
    return mesh;
  });
  group.add(...raised);
  return raised;
}

interface Showcase {
  width: number;
  height: number;
  depth: number;
  sill: number;
  back: Shade;
  floor: Shade;
  mitre?: readonly [number, number];
}

/** Everything lies behind z = 0, the plane of the glass. */
export function showcase(
  kit: StreetKit,
  { width, height, depth, sill, back, floor, mitre: [inL, inR] = [0, 0] }: Showcase
) {
  const [l, r, top] = [-width / 2, width / 2, sill + height];
  const plan = [
    [l + inL, -depth],
    [l, 0],
    [r, 0],
    [r - inR, -depth],
  ] as const;
  const at = (y: number) => plan.map(([x, z]): Point => [x, y, z]);
  kit.sheet('solid', toned(back, 0.72), [l + inL, sill, -depth], [width - inL - inR, 0, 0], [0, height, 0], back);
  kit.sheet('solid', toned(back, 0.6), [l, sill, 0], [inL, 0, -depth], [0, height, 0], toned(back, 0.95));
  kit.sheet('solid', toned(back, 0.6), [r - inR, sill, -depth], [inR, 0, depth], [0, height, 0], toned(back, 0.95));
  kit.ground('solid', floor, at(sill));
  kit.ground('solid', toned(back, 0.8), at(top).reverse());
  const spots = Math.max(2, Math.round(width / 0.75));
  for (let i = 0; i < spots; i++) {
    const x = ((i + 0.5) / spots - 0.5) * width;
    kit.ball('glow', lit(0xfff0d8, 4.5), [x, top - 0.05, -depth * 0.32], [0.045, 0.03, 0.045]);
  }
  kit.sheet('pane', 0xffffff, [l, sill, 0.02], [width, 0, 0], [0, height, 0]);
}

function tailored(profile: Profile, depth: number, pleats = 0): THREE.BufferGeometry {
  const made = lathed(profile, pleats ? 40 : 14);
  const { position } = made.attributes;
  const [foot, head] = [profile[0][1], profile[profile.length - 1][1]];
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const fold = 1 + (pleats ? 0.09 * (1 - (y - foot) / (head - foot)) * Math.sin(Math.atan2(x, z) * pleats) : 0);
    position.setXYZ(i, x * fold, y, z * fold * depth);
  }
  made.computeVertexNormals();
  return made;
}

const EGG = new THREE.SphereGeometry(1, 10, 8);
const TORSO = tailored(
  [
    [0.1, 0.88],
    [0.168, 0.95],
    [0.113, 1.13],
    [0.146, 1.28],
    [0.158, 1.39],
    [0.07, 1.46],
    [0.043, 1.5],
    [0.043, 1.6],
  ],
  0.7
);
const GOWN = tailored(
  [
    [0.43, 0.02],
    [0.36, 0.22],
    [0.26, 0.6],
    [0.185, 0.93],
    [0.12, 1.13],
    [0.152, 1.28],
    [0.15, 1.35],
  ],
  0.82,
  9
);
const SKIRT = tailored(
  [
    [0.27, 0.5],
    [0.21, 0.74],
    [0.176, 0.95],
    [0.12, 1.12],
    [0.153, 1.28],
    [0.166, 1.39],
    [0.075, 1.465],
  ],
  0.76,
  7
);
const COAT = tailored(
  [
    [0.215, 0.55],
    [0.195, 0.85],
    [0.165, 1.08],
    [0.178, 1.28],
    [0.182, 1.4],
    [0.09, 1.48],
    [0.075, 1.52],
  ],
  0.72
);

const BELTS = {
  gown: tailored(
    [
      [0.129, 1.098],
      [0.136, 1.103],
      [0.133, 1.158],
      [0.126, 1.163],
    ],
    0.82
  ),
  skirt: tailored(
    [
      [0.131, 1.092],
      [0.14, 1.098],
      [0.136, 1.15],
      [0.128, 1.155],
    ],
    0.76
  ),
} as const;

type Garment = 'gown' | 'skirt' | 'coat';
const CUTS: Record<Garment, THREE.BufferGeometry> = { gown: GOWN, skirt: SKIRT, coat: COAT };

const LIMBS = 0xa89c8c;
const TAU = Math.PI * 2;
const SHOULDER = [0.15, 1.385, 0] as const;
const POSES = {
  bent: [
    [0.33, 1.13, 0.02],
    [0.18, 0.98, 0.13],
  ],
  straight: [
    [0.222, 1.12, -0.02],
    [0.225, 0.88, 0.06],
  ],
} as const;

const limbs = new Map<string, THREE.BufferGeometry>();

function limb(pose: keyof typeof POSES, side: number, thick: number, sleeved: boolean): THREE.BufferGeometry {
  const key = [pose, side, thick, sleeved].join();
  const known = limbs.get(key);
  if (known) return known;
  const [elbow, wrist] = POSES[pose];
  const path = new THREE.CatmullRomCurve3(
    [SHOULDER, elbow, wrist].map(([x, y, z]) => new THREE.Vector3(x * side, y, z)),
    false,
    'catmullrom',
    0.35
  );
  const rows: (readonly [along: number, wide: number, tone: number])[] = [
    [0, 0, 1],
    [0.012, thick * 0.8, 1],
    [0.06, thick * 1.06, 1],
    [0.28, thick, 1],
    [0.45, thick * 0.94, 0.97],
    [0.52, thick * 0.96, 0.95],
    [0.6, thick * 0.92, 0.97],
    [0.8, thick * 0.84, 1],
    [1, thick * (sleeved ? 0.92 : 0.6), 1],
    ...(sleeved
      ? ([
          [1, thick * 0.74, 0.5],
          [0.93, 0, 0.3],
        ] as const)
      : ([[1.0, 0, 1]] as const)),
  ];
  const columns = 9;
  const made = new Sculpt()
    .sheet(rows.length, columns, (r, c) => {
      const [along, wide, tone] = rows[r];
      const [at, ahead] = [path.getPointAt(along), path.getTangentAt(along)];
      const across = new THREE.Vector3(0, 0, 1).cross(ahead).normalize();
      const up = new THREE.Vector3().crossVectors(ahead, across);
      const turn = (c / columns) * TAU;
      at.addScaledVector(across, Math.cos(turn) * wide).addScaledVector(up, Math.sin(turn) * wide);
      return { x: at.x, y: at.y, z: at.z, tone };
    })
    .finish();
  limbs.set(key, made);
  return made;
}

export function mannequin(
  kit: StreetKit,
  [x, y, z]: Point,
  { garment, cloth, trim }: { garment: Garment; cloth: Shade; trim: Shade },
  turn: number
) {
  kit.at(x, y, z, turn, () => {
    const pose = turn < 0 ? -1 : 1;
    const whole: Point = [1, 1, 1];
    kit.shape(TORSO, 'solid', LIMBS, [0, 0, 0], whole);
    kit.shape(EGG, 'solid', LIMBS, [0, 1.68, 0.012], [0.072, 0.108, 0.088]);
    kit.shape(CUTS[garment], 'solid', cloth, [0, 0, 0], whole);
    const sleeve = garment === 'gown' ? LIMBS : cloth;
    const thick = garment === 'gown' ? 0.032 : 0.048;
    for (const side of [-1, 1]) {
      const stance = side === pose ? 'bent' : 'straight';
      const [x, y, z] = POSES[stance][1];
      kit.shape(limb(stance, side, thick, garment !== 'gown'), 'solid', sleeve, [0, 0, 0], whole);
      const lean = stance === 'bent' ? side * -0.7 : 0;
      kit.shape(
        EGG,
        'solid',
        LIMBS,
        [side * x - side * (lean ? 0.03 : 0), y - 0.038, z + 0.016],
        [0.022, 0.062, 0.034],
        [-0.3, 0, lean]
      );
      if (garment === 'gown') continue;
      const leg = garment === 'coat' ? trim : LIMBS;
      const wide = garment === 'coat' ? 0.066 : 0.042;
      kit.rod('solid', leg, [side * 0.085, 0.9, 0], [side * 0.1, 0.06, side * 0.04], wide);
      kit.box('solid', 0x1c1716, [side * 0.1, 0, 0.05 + side * 0.04], [0.08, 0.07, 0.24]);
    }
    if (garment === 'coat') {
      for (const side of [-1, 1]) {
        kit.sheet('solid', trim, [side * 0.05 - 0.04, 1.12, 0.137], [0.08, 0, 0], [side * 0.03, 0.32, -0.01]);
      }
    } else {
      kit.shape(BELTS[garment], 'solid', trim, [0, 0, 0], whole);
      kit.box('solid', 0xd8a95b, [0, 1.106, garment === 'gown' ? 0.111 : 0.104], [0.05, 0.044, 0.014]);
    }
  });
}

const HUNG = new Sculpt()
  .sheet(6, 8, (r, c) => {
    const [y, wide, deep, tone] = [
      [0.03, 0, 0, 0.3],
      [0, 0.5, 0.5, 0.72],
      [0.5, 0.4, 0.36, 0.95],
      [0.86, 0.46, 0.36, 1.08],
      [0.965, 0.27, 0.24, 1.12],
      [1, 0.05, 0.1, 0.8],
    ][r];
    const turn = ((c + (c % 4 === 3 ? 0.3 : 0)) / 8) * TAU;
    const fold = r > 0 && r < 4 && c % 2 ? 0.8 : 1;
    return { x: Math.sin(turn) * wide, y, z: Math.cos(turn) * deep * fold, tone: tone * (c % 2 ? 0.9 : 1) };
  })
  .finish();

export function clothesRail(kit: StreetKit, [x, y, z]: Point, width: number, dyes: readonly number[], rng: Rng) {
  const top = y + 1.72;
  kit.rod('solid', 0xb9bcc2, [x - width / 2, top, z], [x + width / 2, top, z], 0.018);
  for (const side of [-1, 1]) {
    kit.rod('solid', 0xb9bcc2, [x + (side * width) / 2, y, z], [x + (side * width) / 2, top, z], 0.018);
  }
  const count = Math.floor(width / 0.13);
  for (let i = 0; i < count; i++) {
    const at = x + ((i + 0.5) / count - 0.5) * (width - 0.1);
    const [long, turn] = [0.75 + rng() * 0.45, 0.9 + rng() * 0.4];
    const cloth = toned(pickFrom(rng, dyes), 0.7 + rng() * 0.5);
    kit.shape(HUNG, 'solid', cloth, [at, top - 0.07 - long, z], [0.5, long, 0.12], [0, turn, 0]);
    kit.rod('solid', 0x8f9396, [at, top - 0.075, z], [at, top + 0.022, z], 0.006);
  }
}

const BAG = new THREE.CylinderGeometry(0.42, 0.5, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0);
const HANDLE = new THREE.TorusGeometry(1, 0.09, 6, 14, Math.PI);

export function handbag(kit: StreetKit, [x, y, z]: Point, width: number, leather: Shade) {
  kit.shape(BAG, 'solid', leather, [x, y, z], [width * 1.38, width * 0.72, width * 0.6]);
  kit.shape(HANDLE, 'solid', leather, [x, y + width * 0.68, z], [width * 0.26, width * 0.4, width * 0.4]);
  kit.box('solid', 0xd8a95b, [x, y + width * 0.42, z + width * 0.2], [width * 0.14, width * 0.09, 0.03]);
}

interface Chandelier {
  top: number;
  reach: number;
  arms: number;
}

export function chandelier(kit: StreetKit, [x, y, z]: Point, { top, reach, arms }: Chandelier) {
  const brass = 0x86683a;
  kit.rod('solid', brass, [x, y, z], [x, top, z], 0.014);
  kit.ball('solid', brass, [x, top - 0.02, z], [0.09, 0.03, 0.09]);
  kit.ball('solid', brass, [x, y, z], [0.07, 0.09, 0.07]);
  for (let i = 0; i < arms; i++) {
    const a = (i * Math.PI * 2) / arms;
    const [dx, dz] = [x + Math.sin(a) * reach, z + Math.cos(a) * reach];
    kit.rod('solid', brass, [x, y - 0.03, z], [dx, y + 0.05, dz], 0.012);
    kit.rod('solid', 0xe8dcc4, [dx, y + 0.05, dz], [dx, y + 0.14, dz], 0.014);
    kit.shape(BULB, 'glow', lit(0xffdca8, 3.2), [dx, y + 0.18, dz], [0.026, 0.05, 0.026]);
  }
}

export function plinth(kit: StreetKit, [x, y, z]: Point, [w, h, d]: Point, paint: Shade) {
  kit.box('solid', paint, [x, y, z], [w, h, d], toned(paint, 1.12));
}
