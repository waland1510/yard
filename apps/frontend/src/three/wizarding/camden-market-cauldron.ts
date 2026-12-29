import * as THREE from 'three';
import { STAR } from '../confections';
import { WHOLE } from '../court-kit';
import { smooth } from '../figure-sculpt';
import { DRUM, FINE_RING, RING } from '../front-shapes';
import { lathed } from '../lathe';
import { markRestless } from '../mesh-flags';
import { noise } from '../night-shaders';
import { limb } from '../stagecraft/bank-limb';
import { flock, puppet } from '../stagecraft/camden-market-tools';
import { BULB, lit, type Point, type StreetKit } from '../street-kit';
import type { Stage } from '../world-set';

const PIVOT: Point = [11.1, 7.1, -14.6];
const SIZE = 1.95;
const FUNNEL: Point = [8.25, 4.95, -14.5];
const WALL = -16.75;
const IRON = 0x2b2831;
const BRASS = 0xb98a3e;
const BREW = 0x62ff5a;
const [REST, POUR] = [0.1, 0.56];
const ROUND = 14;

const POT = lathed(
  [
    [0, -1],
    [0.36, -0.97],
    [0.66, -0.84],
    [0.89, -0.58],
    [1, -0.22],
    [0.98, 0.1],
    [0.86, 0.38],
    [0.77, 0.49],
    [0.77, 0.55],
    [0.92, 0.65],
    [0.955, 0.71],
    [0.9, 0.755],
    [0.79, 0.71],
    [0.71, 0.5],
    [0.6, 0.3],
  ],
  30
);
const LIP = [-0.93, 0.72] as const;
const FLAT: Point = [Math.PI / 2, 0, 0];

const OUTSIDE = [
  [0.985, 0.755],
  [0.96, 0.62],
  [0.81, 0.5],
  [0.83, 0.4],
  [0.93, 0.24],
  [1, 0.08],
  [1.02, -0.12],
  [1.015, -0.26],
  [0.97, -0.44],
  [0.89, -0.62],
] as const;

function pot(kit: StreetKit) {
  kit.shape(POT, 'solid', 0x3a3444, [0, 0, 0], [SIZE, SIZE, SIZE]);
  for (const [y, r] of [
    [0.6, 0.85],
    [-0.5, 0.945],
  ])
    kit.shape(FINE_RING, 'solid', BRASS, [0, y * SIZE, 0], [r * SIZE, r * SIZE, 1], FLAT);
  for (let i = 0; i < 3; i++) {
    const angle = i * 2.1 + 0.5;
    const [x, z] = [Math.cos(angle) * SIZE, Math.sin(angle) * SIZE];
    const leg = limb(
      [
        [x * 0.46, -0.76 * SIZE, z * 0.46, 0.2],
        [x * 0.56, -0.95 * SIZE, z * 0.56, 0.13],
        [x * 0.6, -1.08 * SIZE, z * 0.6, 0.11],
        [x * 0.66, -1.17 * SIZE, z * 0.66, 0.18],
        [x * 0.68, -1.22 * SIZE, z * 0.68, 0.16],
        [x * 0.68, -1.23 * SIZE, z * 0.68, 0.01],
      ],
      { sides: 9, steps: 14 }
    );
    kit.shape(leg, 'solid', 0x3a3444, [0, 0, 0], WHOLE);
    leg.dispose();
  }
  froth(kit);
}

/** Lit by the scene but far brighter than paint, so the brew keeps its roundness and still seems to glow. */
function froth(kit: StreetKit) {
  kit.shape(DRUM, 'solid', lit(BREW, 1.3), [0, 0.6 * SIZE, 0], [0.76 * SIZE, 0.14, 0.76 * SIZE]);
  for (let i = 0; i < 34; i++) {
    const [angle, share] = [i * 2.4, i / 34];
    const out = Math.sqrt(share) * 0.72 * SIZE;
    const r = 0.21 + ((i * 7) % 5) * 0.06;
    const at: Point = [Math.cos(angle) * out, (0.7 + 0.2 * (1 - share)) * SIZE, Math.sin(angle) * out];
    kit.ball('solid', lit(i % 3 ? BREW : 0xc4ff8c, 1.1 + (i % 4) * 0.25), at, [r, r * 0.9, r]);
  }
  for (const [angle, steps] of [
    [1.0, 6],
    [2.05, 9],
    [2.75, 5],
  ]) {
    const on = (i: number): Point => {
      const [r, y] = OUTSIDE[i];
      return [Math.cos(angle + i * 0.012) * r * SIZE, y * SIZE, Math.sin(angle + i * 0.012) * r * SIZE];
    };
    const [x, y, z] = on(steps);
    const run = limb(
      [
        ...Array.from({ length: steps }, (_, i) => [...on(i), 0.125 - i * 0.008] as const),
        [x, y, z, 0.12],
        [x, y - 0.13, z, 0.1],
        [x, y - 0.2, z, 0.01],
      ],
      { sides: 9, steps: steps * 3 + 6 }
    );
    kit.shape(run, 'solid', lit(BREW, 1.3), [0, 0, 0], WHOLE);
    run.dispose();
  }
}

/** The strap runs from a boss on the front, over the mouth, to one behind, so the pot can tip sideways. */
function fixings({ kit, fine }: Stage) {
  const [x, y, z] = PIVOT;
  const top = 1.62 * SIZE;
  const strap = (i: number): Point => {
    const angle = (i / 14) * Math.PI;
    return [x, y + Math.sin(angle) * top, z + Math.cos(angle) * SIZE * 1.09];
  };
  const cast = (colour: number, points: readonly Point[], thick: number, steps: number) => {
    const made = limb(
      points.map((at) => [...at, thick] as const),
      { sides: fine ? 9 : 5, steps: fine ? steps : Math.ceil(steps / 2) }
    );
    kit.shape(made, 'solid', colour, [0, 0, 0], WHOLE);
    made.dispose();
  };
  cast(
    BRASS,
    Array.from({ length: 15 }, (_, i) => strap(i)),
    0.085,
    28
  );
  kit.shape(STAR, 'solid', 0xe8bd62, [x, y, z + SIZE * 1.09 + 0.05], [1.05, 1.05, 1]);
  const beam = y + top + 0.55;
  for (let i = 0; i < 3; i++)
    kit.shape(
      RING,
      'trim',
      IRON,
      [x, y + top + 0.12 + i * 0.17, z],
      [0.12, 0.14, 0.5],
      [0, i % 2 ? Math.PI / 2 : 0, 0]
    );
  kit.rod('solid', IRON, [x, beam, WALL], [x, beam, z + 0.5], 0.14);
  kit.rod('solid', IRON, [x, beam - 2.1, WALL + 0.1], [x, beam, z - 0.1], 0.09);
  kit.shape(BULB, 'trim', BRASS, [x, beam, z + 0.62], [0.2, 0.2, 0.26]);

  const [fx, fy, fz] = FUNNEL;
  const cup = lathed(
    [
      [0.14, 0],
      [0.18, 0.12],
      [0.72, 0.72],
      [0.78, 0.76],
      [0.72, 0.78],
      [0.16, 0.14],
    ],
    fine ? 20 : 10
  );
  kit.shape(cup, 'solid', 0xc07a42, [fx, fy, fz], [1, 1, 1]);
  cup.dispose();
  const [bend, down]: readonly Point[] = [
    [fx, 4.84, fz],
    [6.3, 4.3, -9.9],
  ];
  cast(0xb06c38, [[fx, fy + 0.05, fz], [fx, 4.94, fz], bend], 0.14, 4);
  cast(0xb06c38, [bend, down], 0.13, 1);
  cast(0xb06c38, [down, [down[0], 3.7, down[2]]], 0.12, 1);
  for (const [x0, y0, z0] of [bend, down]) kit.ball('solid', 0xb06c38, [x0, y0, z0], [0.19, 0.19, 0.19]);
  kit.light({ colour: 0x7dff6a, intensity: 0.5, reach: 8, size: 1.2 }, [fx, fy + 1.5, fz + 1]);
  kit.light({ colour: 0x9dff7a, intensity: 0.4, reach: 7, size: 1 }, [x, y + 2.4, z + 1.2]);
}

function stream(group: THREE.Group) {
  const time = { value: 0 };
  const flow = { value: 1 };
  const material = new THREE.ShaderMaterial({
    uniforms: { time, flow },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      uniform float time;
      void main(){
        vUv=uv;
        vec3 p=position;
        float fall=1.-uv.y;
        p.x+=.05*sin(fall*9.-time*7.)*fall;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      uniform float flow;
      ${noise}
      void main(){
        float fall=1.-vUv.y;
        float edge=abs(vUv.x-.5)*2.;
        float wide=mix(.95,.5,fall)*flow*(.86+.28*noiseAt(vec2(fall*4.-time*3.4,3.)));
        float body=1.-smoothstep(wide-.25,wide,edge);
        float streak=noiseAt(vec2(vUv.x*9.,fall*3.-time*3.1));
        vec3 brew=mix(vec3(.09,.62,.07),vec3(.75,1.5,.35),smoothstep(.35,.85,streak)*(1.-edge*.6));
        gl_FragColor=vec4(brew*1.25,body*step(.01,flow));
      }`,
  });
  const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1, 1, 12).translate(0, -0.5, 0), material);
  ribbon.name = 'potion-stream';
  markRestless(ribbon);
  group.add(ribbon);
  return { ribbon, time, flow };
}

export function giantCauldron(stage: Stage) {
  const { group, fine, onTick } = stage;
  fixings(stage);
  const swing = new THREE.Group();
  swing.position.set(...PIVOT);
  group.add(swing);
  puppet(swing, 'giant-cauldron', pot, 'gloss');
  const { ribbon, time, flow } = stream(group);
  const bubbles = flock(
    group,
    'potion-bubbles',
    fine ? 14 : 7,
    (kit) => kit.ball('solid', lit(0x8dff62, 1.6), [0, 0, 0], [1, 1, 1]),
    'gloss'
  );
  onTick((t) => {
    const u = (((t + 5) % ROUND) + ROUND) % ROUND;
    const tilt = smooth(1.5, 4, u) * (1 - smooth(9.5, 12, u));
    const angle = REST + (POUR - REST) * tilt + 0.012 * Math.sin(t * 1.3);
    swing.rotation.z = angle;
    const [lx, ly] = LIP.map((side) => side * SIZE);
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    ribbon.position.set(PIVOT[0] + lx * cos - ly * sin + 0.04, PIVOT[1] + lx * sin + ly * cos + 0.05, PIVOT[2] + 0.2);
    ribbon.scale.y = ribbon.position.y - FUNNEL[1] - 0.6;
    flow.value = smooth(0.55, 0.95, tilt);
    time.value = t;
    bubbles.pose((each, i) => {
      const rise = (t * (0.16 + (i % 3) * 0.05) + i * 0.37) % 1;
      const size = 0.16 * Math.sin(Math.PI * Math.min(1, rise * 1.02)) * (0.6 + (i % 4) * 0.25);
      const spread = 0.35 + (i % 5) * 0.22;
      each.position.set(
        PIVOT[0] - sin * 1.6 + Math.sin(i * 2.4 + t * 0.7) * spread,
        PIVOT[1] + 1.55 + rise * 2.6,
        PIVOT[2] + Math.cos(i * 2.4) * spread
      );
      each.scale.setScalar(Math.max(0.001, size));
    });
  });
}
