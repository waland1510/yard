import * as THREE from 'three';
import { DISC, FINE_RING } from '../front-shapes';
import { lathed } from '../lathe';
import { steamPlumes } from '../marylebone-art';
import { modelled } from '../modelled';
import { clay, sculpt } from '../sculpture';
import { lit, type Point, type StreetKit } from '../street-kit';
import { glazed } from '../wizard-lathe';
import type { Stage } from '../world-set';

const BELLY = lathed(
  [
    [0, 0],
    [0.55, 0.02],
    [0.62, 0.1],
    [0.5, 0.16],
    [0.86, 0.38],
    [1.05, 0.78],
    [1.04, 1.12],
    [0.84, 1.48],
    [0.56, 1.66],
    [0.6, 1.74],
    [0.5, 1.78],
  ],
  24
);
const LID = lathed(
  [
    [0.54, 1.76],
    [0.5, 1.9],
    [0.3, 2.04],
    [0.1, 2.1],
    [0.09, 2.18],
    [0.17, 2.26],
    [0.15, 2.38],
    [0, 2.44],
  ],
  20
);
const HANDLE = new THREE.TorusGeometry(1, 0.13, 8, 22, Math.PI * 1.15);
const spout = clay(
  [
    { from: [-0.8, 0.62, 0], to: [-1.25, 0.78, 0], thick: [0.36, 0.24] },
    { from: [-1.25, 0.78, 0], to: [-1.5, 1.3, 0], thick: [0.24, 0.16] },
    { from: [-1.5, 1.3, 0], to: [-1.82, 1.62, 0], thick: [0.15, 0.13] },
  ],
  0.2
);
const TIP: Point = [-1.94, 1.68, 0];

const china = (up: number, turn: number, belly: number) => {
  const leaf = Math.max(0, Math.cos(turn * 13)) * Math.max(0, 1 - Math.abs(up - belly) * 5);
  return new THREE.Color(1 - 0.66 * leaf, 1 - 0.5 * leaf, 1 - 0.16 * leaf);
};

const CUP = glazed(
  [
    [0, 0],
    [0.24, 0],
    [0.26, 0.05],
    [0.2, 0.08],
    [0.4, 0.22],
    [0.5, 0.44],
    [0.53, 0.58],
    [0.5, 0.58],
    [0.46, 0.44],
    [0.36, 0.26],
  ],
  26,
  (up, turn) => china(up, turn, 0.36)
);
const SAUCER = glazed(
  [
    [0, 0.02],
    [0.3, 0],
    [0.62, 0.1],
    [0.6, 0.13],
    [0, 0.06],
  ],
  26,
  (_, turn) => new THREE.Color().setScalar(0.94 + 0.06 * Math.cos(turn * 8))
);
const [CHINA, GILT, TEA] = [0xf1e7d8, 0xd9a441, lit(0xd9702a, 1.15)];

/** `lean` is in radians, to the left when it is above 0. Returns the lip it spills from. */
function cup(kit: StreetKit, [x, y, z]: Point, size: number, lean: number, band: number): Point {
  const tilt = new THREE.Matrix4().makeRotationZ(lean).setPosition(x, y, z);
  kit.within(tilt, () => {
    const whole: Point = [size, size, size];
    kit.shape(CUP, 'solid', CHINA, [0, 0, 0], whole);
    kit.shape(SAUCER, 'solid', CHINA, [0, -0.06 * size, 0], whole);
    for (const [r, up] of [
      [0.515, 0.575],
      [0.605, 0.055],
    ])
      kit.shape(FINE_RING, 'trim', GILT, [0, up * size, 0], [r * size, r * size, size * 0.14], [Math.PI / 2, 0, 0]);
    kit.shape(
      FINE_RING,
      'trim',
      band,
      [0, 0.36 * size, 0],
      [0.45 * size, 0.45 * size, size * 0.6],
      [Math.PI / 2, 0, 0]
    );
    kit.shape(DISC, 'glow', TEA, [0, 0.52 * size, 0], [0.49 * size, 0.49 * size, 1], [-Math.PI / 2, 0, 0]);
    const side = lean > 0 ? 1 : -1;
    kit.shape(FINE_RING, 'solid', CHINA, [side * 0.58 * size, 0.33 * size, 0], [0.16 * size, 0.18 * size, size * 0.5]);
  });
  const lip = new THREE.Vector3((lean > 0 ? -0.52 : 0.52) * size, 0.55 * size, 0).applyMatrix4(tilt);
  return [lip.x, lip.y, lip.z];
}

function teapot(fine: boolean) {
  const [copper, brass] = [0xc9743a, 0xe2ac50];
  const cast = {
    low: [-2.15, 0.1, -0.5],
    high: [-0.3, 1.95, 0.5],
    cell: fine ? 0.055 : 0.1,
    colour: new THREE.Color(copper),
    patina: new THREE.Color(0x6a3015),
  } as const;
  return modelled((kit) => {
    kit.at(-TIP[0], -TIP[1], 0, 0, () => {
      kit.shape(BELLY, 'solid', copper, [0, 0, 0], [1, 1, 1]);
      kit.shape(LID, 'solid', copper, [0, 0, 0], [1, 1, 1]);
      kit.shape(sculpt(spout, cast), 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
      kit.shape(HANDLE, 'solid', 0x4a2616, [1, 1, 0], [0.62, 0.66, 0.8], [0, 0, -Math.PI * 0.56]);
      for (const [r, y] of [
        [1.07, 0.94],
        [0.58, 1.75],
        [0.6, 0.08],
      ])
        kit.shape(FINE_RING, 'solid', brass, [0, y, 0], [r, r, 0.62], [Math.PI / 2, 0, 0]);
      kit.shape(FINE_RING, 'solid', brass, [-1.85, 1.64, 0], [0.16, 0.16, 0.4], [0, -1.05, 0]);
      for (let i = 0; i < 5; i++) {
        const angle = -0.9 + i * 0.45;
        kit.ball('solid', brass, [Math.sin(angle) * 0.99, 0.62, Math.cos(angle) * 0.99], [0.07, 0.07, 0.05]);
      }
    });
  });
}

interface Pour {
  from: Point;
  to: Point;
  /** How far the tea is thrown before it falls. */
  throw: number;
  thick: number;
}

function streams({ group, fine, onTick }: Stage, pours: readonly Pour[]) {
  const [sides, steps] = fine ? [8, 14] : [5, 8];
  const [position, normal, uv, index]: [number[], number[], number[], number[]] = [[], [], [], []];
  for (const { from, to, throw: thrown, thick } of pours) {
    const base = position.length / 3;
    const fall = from[1] - to[1];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = from[0] + (to[0] - from[0]) * Math.min(1, t * (1 + thrown * (1 - t)));
      const y = from[1] - fall * t * t;
      const z = from[2] + (to[2] - from[2]) * t;
      const r = thick * (1 - 0.45 * Math.sqrt(t));
      for (let k = 0; k <= sides; k++) {
        const angle = (k / sides) * Math.PI * 2;
        const [c, s] = [Math.cos(angle), Math.sin(angle)];
        const upright = Math.min(1, t * 2.2);
        position.push(x + c * r * (0.35 + 0.65 * upright), y + c * r * (1 - upright) * 0.8, z + s * r);
        normal.push(c, 0, s);
        uv.push(k / sides, t * fall);
      }
    }
    const row = sides + 1;
    for (let i = 0; i < steps; i++)
      for (let k = 0; k < sides; k++) {
        const a = base + i * row + k;
        index.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
      }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  shape.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  shape.setIndex(index);
  const time = { value: 0 };
  const tea = new THREE.Mesh(
    shape,
    new THREE.ShaderMaterial({
      uniforms: { time },
      side: THREE.DoubleSide,
      vertexShader: `
      varying vec2 vUv;
      varying float front;
      void main(){
        vUv=uv;
        vec4 at=modelViewMatrix*vec4(position,1.);
        front=abs(dot(normalize(normalMatrix*normal),normalize(-at.xyz)));
        gl_Position=projectionMatrix*at;
      }`,
      fragmentShader: `
      varying vec2 vUv;
      varying float front;
      uniform float time;
      void main(){
        float flow=.5+.5*sin(vUv.y*9.-time*11.+sin(vUv.x*12.)*1.4);
        float glint=pow(flow,6.);
        vec3 c=mix(vec3(.62,.17,.03),vec3(1.5,.62,.16),front*(.6+.4*flow));
        gl_FragColor=vec4(c+vec3(1.1,.8,.4)*glint*front,1.);
      }`,
    })
  );
  tea.name = 'pouring-tea';
  group.add(tea);
  onTick((t) => {
    time.value = t;
  });
}

/** A teapot the size of a carriage that hangs over the mews and never runs dry. */
export function teaCascade(stage: Stage) {
  const { kit, group, fine, onTick } = stage;
  const tip: Point = [3.55, 6.75, -12.7];
  const pot = new THREE.Mesh(
    teapot(fine),
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.32,
      metalness: 0.4,
      emissive: 0x6b2a0c,
      emissiveIntensity: 0.4,
    })
  );
  pot.material.userData.surface = 'none';
  pot.name = 'pouring-teapot';
  pot.position.set(...tip);
  pot.scale.setScalar(1.42);
  pot.castShadow = fine;
  group.add(pot);
  onTick((t) => {
    pot.rotation.set(0, 0.16 + 0.03 * Math.sin(t * 0.6), 0.5 + 0.035 * Math.sin(t * 0.9));
  });
  const first = cup(kit, [3.15, 4.75, -12.5], 1.35, -0.42, 0x2f6f8a);
  const second = cup(kit, [4.62, 3.3, -12.2], 1.2, 0.45, 0x8a2f4a);
  const third = cup(kit, [3.35, 1.9, -12], 1.05, -0.4, 0x3f7a4a);
  const last: Point = [4.35, 0.12, -11.9];
  cup(kit, last, 1.5, -0.03, 0x5a3a96);
  streams(stage, [
    { from: tip, to: [3.18, 5.42, -12.5], throw: 0.6, thick: 0.13 },
    { from: first, to: [4.6, 3.86, -12.2], throw: 0.5, thick: 0.11 },
    { from: second, to: [3.38, 2.4, -12], throw: 0.5, thick: 0.1 },
    { from: third, to: [4.3, 0.86, -11.9], throw: 0.5, thick: 0.1 },
  ]);
  kit.light({ colour: 0xffa04a, intensity: 0.5, reach: 8, size: 1 }, [3.9, 4.4, -10.8]);
  const { steam, time } = steamPlumes(group);
  steam(4.35, 0.9, -11.6, 1.5, 2.4);
  if (fine) {
    steam(3.15, 5.5, -12.2, 1.3, 1.9);
    steam(6.6, 8.9, -12.9, 1.8, 2.6);
  }
  onTick((t) => {
    time.value = t;
  });
}
