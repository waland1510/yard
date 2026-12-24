import * as THREE from 'three';
import { heart } from '../confections';
import { DISC, FINE_RING, RING } from '../front-shapes';
import { Growth, taper, v3 } from '../growth';
import { lathed, type Profile } from '../lathe';
import { patchMaterial } from '../material-patch';
import { modelled } from '../modelled';
import type { Layer, Point, Shade, StreetKit } from '../street-kit';

export const CHINA = 0xffd3e2;
const ROSE = 0xff5c9e;
const CREAM = 0xfff6ee;
const GOLD = 0xf0bf5a;
const TEA = 0xb87348;
const PLAIN = new THREE.Color(1, 1, 1);
const LEVEL: Point = [-Math.PI / 2, 0, 0];

/** A pipe that may bend and narrow, for spouts, handles and straws. */
export function pipe(
  kit: StreetKit,
  layer: Layer,
  colour: Shade,
  points: readonly Point[],
  [from, to]: readonly [number, number],
  steps = kit.fine ? 22 : 10
) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => v3(x, y, z)));
  const grown = new Growth();
  grown.limb(curve.getSpacedPoints(steps), taper(from, to, steps), { sides: kit.fine ? 12 : 7, tone: PLAIN });
  kit.shape(grown.geometry(), layer, colour, [0, 0, 0], [1, 1, 1]);
}

const BELLY: Profile = [
  [1.55, 0.3],
  [2.2, 0.72],
  [2.78, 1.45],
  [3.02, 2.3],
  [2.9, 3.1],
  [2.42, 3.9],
  [1.72, 4.5],
];

function shell(kit: StreetKit, colour: Shade, profile: Profile, layer: Layer = 'trim') {
  kit.shape(lathed(profile, kit.fine ? 36 : 16), layer, colour, [0, 0, 0], [1, 1, 1]);
}

function rim(kit: StreetKit, y: number, r: number, thick = 1) {
  kit.shape(kit.fine ? FINE_RING : RING, 'iron', GOLD, [0, y, 0], [r, r, thick], LEVEL);
}

/** Its foot stands on y = 0 and it pours to the right. The lid is not drawn. */
export function teapot(kit: StreetKit) {
  shell(kit, CHINA, BELLY);
  shell(kit, GOLD, [
    [1.75, 0],
    [1.82, 0.12],
    [1.55, 0.32],
  ]);
  for (const [y, r] of [
    [0.75, 2.24],
    [3.88, 2.44],
    [4.52, 1.74],
  ])
    rim(kit, y, r);
  kit.shape(DISC, 'trim', 0x8a4a3c, [0, 4.4, 0], [1.7, 1.7, 1], LEVEL);
  pipe(
    kit,
    'trim',
    CREAM,
    [
      [2.3, 1.3, 0],
      [3.9, 1.75, 0],
      [4.75, 3.05, 0],
      [5.85, 4.15, 0],
    ],
    [0.86, 0.34]
  );
  pipe(
    kit,
    'iron',
    GOLD,
    [
      [5.72, 4.06, 0],
      [5.95, 4.24, 0],
    ],
    [0.4, 0.42],
    2
  );
  pipe(
    kit,
    'trim',
    ROSE,
    [
      [-2.2, 3.9, 0],
      [-3.7, 4.55, 0],
      [-4.75, 3.7, 0],
      [-4.35, 2.1, 0],
      [-2.5, 1.35, 0],
    ],
    [0.3, 0.26]
  );
  heart(kit, [0, 1.15, 2.92], 2.1, ROSE);
  const [rows, around] = [[1.25, 2.05, 2.9, 3.6], kit.fine ? 14 : 7];
  for (const [row, y] of rows.entries()) {
    const at = BELLY.findIndex(([, high]) => high > y);
    const [[r0, y0], [r1, y1]] = [BELLY[at - 1], BELLY[at]];
    const r = r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
    for (let i = 0; i < around; i++) {
      const angle = ((i + (row % 2) / 2) / around) * Math.PI * 2;
      const [x, z] = [Math.sin(angle) * r, Math.cos(angle) * r];
      if (z < -0.4 || (Math.abs(x) < 1.35 && z > 0)) continue;
      kit.ball('trim', CREAM, [x, y, z], [0.2, 0.2, 0.2]);
    }
  }
}

export const lid = () =>
  modelled((kit) => {
    const dome: Profile = [
      [1.82, 0],
      [1.72, 0.28],
      [1.2, 0.66],
      [0.5, 0.86],
      [0, 0.9],
    ];
    kit.shape(lathed(dome, 28), 'solid', ROSE, [0, 0, 0], [1, 1, 1]);
    kit.shape(FINE_RING, 'solid', GOLD, [0, 0.03, 0], [1.8, 1.8, 1], LEVEL);
    kit.post('solid', GOLD, [0, 0.8, 0], 0.16, 0.35);
    heart(kit, [0, 1.05, 0], 0.95, GOLD, 'solid');
  });

/** The saucer stands on y = 0. */
export function cup(kit: StreetKit, tea: number) {
  shell(kit, CHINA, [
    [0.9, 0],
    [1.1, 0.12],
    [1.9, 0.26],
    [2.36, 0.5],
    [2.3, 0.54],
    [1.4, 0.3],
    [0, 0.24],
  ]);
  rim(kit, 0.51, 2.33, 0.8);
  shell(kit, CREAM, [
    [0.62, 0.28],
    [0.9, 0.42],
    [1.45, 0.95],
    [1.78, 1.7],
    [1.92, 2.3],
    [1.84, 2.3],
    [1.74, 1.9],
    [1.7, tea],
  ]);
  rim(kit, 2.3, 1.88, 0.8);
  kit.shape(kit.fine ? FINE_RING : RING, 'trim', ROSE, [0, 1.62, 0], [1.75, 1.75, 1.4], LEVEL);
  kit.shape(DISC, 'trim', TEA, [0, tea, 0], [1.74, 1.74, 1], LEVEL);
  pipe(
    kit,
    'trim',
    ROSE,
    [
      [1.7, 1.95, 0],
      [2.6, 2.05, 0],
      [2.75, 1.25, 0],
      [1.35, 0.85, 0],
    ],
    [0.15, 0.13]
  );
}

/** Falling tea, whose ripples run down it for ever, and the splash where it lands. */
export function pouring(group: THREE.Group, points: readonly Point[], fine: boolean) {
  const time = { value: 0 };
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => v3(x, y, z)));
  const steps = fine ? 40 : 18;
  const stream = new THREE.TubeGeometry(curve, steps, 0.27, fine ? 10 : 6, false);
  const tea = patchMaterial(
    new THREE.MeshStandardMaterial({ color: TEA, roughness: 0.18, emissive: 0x4a1c08 }),
    'holborn:tea',
    (shader) => {
      shader.uniforms.time = time;
      shader.vertexShader = shader.vertexShader
        .replace('void main() {', 'uniform float time;\nvarying float along;\nvoid main() {')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          along = uv.x;
          float thin = mix(1.25, .7, sqrt(along));
          float bead = 1. + .16 * sin(along * 34. - time * 9.) + .1 * sin(along * 71. - time * 14. + uv.y * 6.28);
          transformed += normal * .27 * (thin * bead - 1.);`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', 'uniform float time;\nvarying float along;\nvoid main() {')
        .replace(
          '#include <color_fragment>',
          '#include <color_fragment>\ndiffuseColor.rgb *= 1. + .55 * smoothstep(.55, 1., sin(along * 46. - time * 11.));'
        );
    }
  );
  const fall = new THREE.Mesh(stream, tea);
  fall.name = 'pouring-tea';
  const drops = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, fine ? 1 : 0),
    new THREE.MeshStandardMaterial({ color: TEA, roughness: 0.2 }),
    fine ? 16 : 8
  );
  drops.name = 'tea-splash';
  drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  drops.frustumCulled = false;
  group.add(fall, drops);
  const [x, y, z] = points[points.length - 1];
  const drop = new THREE.Object3D();
  return (t: number) => {
    time.value = t;
    for (let i = 0; i < drops.count; i++) {
      const life = (t * 1.5 + i * 0.618) % 1;
      const angle = i * 2.4;
      const out = life * (0.5 + (i % 3) * 0.22);
      drop.position.set(x + Math.cos(angle) * out, y + 3.1 * life * (1 - life), z + Math.sin(angle) * out);
      drop.scale.setScalar(0.1 * (1 - life * 0.6));
      drop.updateMatrix();
      drops.setMatrixAt(i, drop.matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
  };
}
