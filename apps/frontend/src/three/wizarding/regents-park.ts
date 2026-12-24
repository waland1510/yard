import * as THREE from 'three';
import { bushInStreet } from '../foliage';
import { CONE, DISC } from '../front-shapes';
import { lathed } from '../lathe';
import { noise, vertexShader } from '../night-shaders';
import { makeRng } from '../rng';
import { gateName } from '../stagecraft/regents-park-gate';
import type { Painter } from '../street-atlas';
import { lit, type Point, type StreetKit } from '../street-kit';
import type { Restyle, Stage } from '../world-set';
import { wingedHerd } from './regents-park-herd';

const HEDGE: Point = [-6.9, 0, -11.6];

const name: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#1a1230';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#c79a4a';
  ctx.lineWidth = 4;
  ctx.strokeRect(7, 7, w - 14, h - 14);
  for (const layer of [ctx, glow]) {
    layer.fillStyle = '#f6dca0';
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.font = `700 ${h * 0.62}px Georgia, serif`;
    layer.fillText('REGENT’S PARK', w / 2, h * 0.54, w * 0.72);
    layer.font = `${h * 0.42}px Georgia, serif`;
    layer.fillText('☾ ✦', w * 0.075, h * 0.52);
    layer.fillText('✦ ☽', w * 0.925, h * 0.52);
  }
};

const notice: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#e2cfa0';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#5a3a1e';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);
  glow.globalAlpha = 0.35;
  glow.fillStyle = '#b08a50';
  glow.fillRect(0, 0, w, h);
  ctx.fillStyle = '#3a1420';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [text, y, size] of [
    ['PLEASE DO NOT', 0.2, 0.19],
    ['FEED THE HEDGE', 0.44, 0.21],
    ['It has had a gardener today.', 0.76, 0.125],
  ] as const) {
    ctx.font = `${y > 0.6 ? 'italic 700' : '700'} ${h * size}px Georgia, serif`;
    ctx.fillText(text, w / 2, h * y, w * 0.9);
  }
};

const CAP = lathed(
  [
    [0.3, 0.14],
    [0.92, -0.04],
    [1, 0.06],
    [0.94, 0.3],
    [0.72, 0.62],
    [0.38, 0.86],
    [0, 0.94],
  ],
  14
);
const STALK = lathed(
  [
    [0.3, 0],
    [0.17, 0.22],
    [0.14, 0.7],
    [0.2, 1],
  ],
  8
);

function toadstool(kit: StreetKit, [x, y, z]: Point, tall: number, wide: number, cap: number, shine: number) {
  kit.shape(STALK, 'solid', 0xe9dcc6, [x, y, z], [wide, tall, wide]);
  kit.shape(CAP, 'solid', cap, [x, y + tall * 0.94, z], [wide, wide * 0.8, wide]);
  kit.shape(DISC, 'glow', lit(shine, 0.9), [x, y + tall * 0.94, z], [wide * 0.86, wide * 0.86, 1], [Math.PI / 2, 0, 0]);
  const spots = kit.fine ? 9 : 4;
  for (let i = 0; i < spots; i++) {
    const [around, up] = [i * 2.4 + 0.9, 0.2 + (i % 3) * 0.26];
    const out = Math.cos(up * 1.25) * 0.97;
    const size = wide * (0.13 - (i % 3) * 0.02);
    const at: Point = [
      x + Math.sin(around) * out * wide,
      y + tall * 0.94 + (0.06 + up * 0.98) * wide * 0.8,
      z + Math.cos(around) * out * wide,
    ];
    kit.ball('glow', lit(shine, 1.15), at, [size, size * 0.8, size]);
  }
}

function moonrise({ group, onTick }: Stage) {
  const time = { value: 0 };
  const light = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 15),
    new THREE.ShaderMaterial({
      uniforms: { time },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      ${noise}
      void main(){
        vec2 p=(vUv-vec2(.5,.36))*vec2(22.,15.);
        float r=length(p);
        float mist=noiseAt(p*.5+vec2(time*.12,0.))+.5*noiseAt(p*1.3-vec2(time*.17,0.));
        float disc=1.-smoothstep(3.1,3.18,r);
        float seas=.8+.25*noiseAt(p*1.1+4.);
        vec3 c=vec3(.78,.84,1.)*disc*seas*.75+vec3(.32,.38,.8)*exp(-r*.33)*(.55+.4*mist);
        gl_FragColor=vec4(c,1.-smoothstep(5.,7.2,r));
      }`,
    })
  );
  light.name = 'moonrise';
  light.position.set(0.4, 5.2, -24);
  group.add(light);
  onTick((t) => {
    time.value = t;
  });
}

function fireflies({ group, rng, fine, onTick }: Stage) {
  const count = 90;
  const [at, phase]: [number[], number[]] = [[], []];
  for (let i = 0; i < count; i++) {
    const spot = [(rng() - 0.5) * 19, 0.6 + rng() * 3.8, -9.4 - rng() * 9];
    const beat = rng() * 6.28;
    if (!fine && i % 2) continue;
    at.push(...spot);
    phase.push(beat);
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  shape.setAttribute('phase', new THREE.Float32BufferAttribute(phase, 1));
  const time = { value: 0 };
  const swarm = new THREE.Points(
    shape,
    new THREE.ShaderMaterial({
      uniforms: { time },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
      attribute float phase;
      uniform float time;
      varying float lit;
      void main(){
        vec3 p=position+vec3(sin(time*.43+phase*3.),.5*sin(time*.61+phase*5.),cos(time*.37+phase*2.))*.6;
        float glow=.5+.5*sin(time*1.7+phase*7.);
        lit=glow*glow;
        vec4 seen=modelViewMatrix*vec4(p,1.);
        gl_PointSize=(34.+30.*lit)/max(1.,-seen.z)*3.2;
        gl_Position=projectionMatrix*seen;
      }`,
      fragmentShader: `
      varying float lit;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float core=1.-smoothstep(.0,.22,r);
        gl_FragColor=vec4(vec3(1.4,2.2,.7)*core*2.+vec3(.55,.9,.2)*exp(-r*4.)*(1.-r),clamp(lit*1.1+.08,0.,1.));
      }`,
    })
  );
  swarm.name = 'fireflies';
  swarm.frustumCulled = false;
  group.add(swarm);
  onTick((t) => {
    time.value = t;
  });
}

function hungryHedge({ kit, group, onTick }: Stage) {
  const [x, , z] = HEDGE;
  kit.ball('solid', 0x141f16, [x, 1.5, z], [1.5, 1.75, 0.55]);
  const leaves = { colours: [0x7fae5c, 0x5f9456, 0x9cc070], spray: 'box' } as const;
  bushInStreet(kit, makeRng(411), { ...leaves, size: [1.75, 1.95, 0.8], cards: kit.fine ? 420 : 90, leaf: 0.5 }, [
    x,
    1.55,
    z,
  ]);
  kit.shape(CONE, 'solid', 0x5b469c, [x + 0.95, 3.12, z + 0.1], [0.3, 0.75, 0.3], [0.1, 0, -0.42]);
  kit.shape(CONE, 'solid', 0x5b469c, [x + 0.93, 3.08, z + 0.1], [0.55, 0.1, 0.55], [0.1, 0, -0.42]);
  kit.light({ colour: 0xffcf7a, intensity: 0.32, reach: 5 }, [x + 0.3, 2.9, z + 2.6]);
  const eye = new THREE.SphereGeometry(1, 12, 8);
  const eyes = new THREE.InstancedMesh(eye, new THREE.MeshBasicMaterial({ vertexColors: false }), 4);
  eyes.name = 'hedge-eyes';
  eyes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const [ball, iris] = [lit(0xffc23a, 1.5), new THREE.Color(0x140a06)];
  for (const i of [0, 1, 2, 3]) eyes.setColorAt(i, i > 1 ? iris : ball);
  const spot = new THREE.Object3D();
  group.add(eyes);
  onTick((t) => {
    const lid = Math.min(1, Math.abs(((t + 1.6) % 5.2) - 0.16) * 7);
    const glance = Math.round(Math.sin(t * 0.7) * 1.4) * 0.07;
    for (const i of [0, 1, 2, 3]) {
      const side = i % 2 ? 1 : -1;
      const pupil = i > 1;
      spot.position.set(x + side * 0.42 + (pupil ? glance : 0), 2.72, z + (pupil ? 0.98 : 0.8));
      spot.scale.set(pupil ? 0.07 : 0.27, (pupil ? 0.17 : 0.24) * Math.max(0.05, lid), pupil ? 0.05 : 0.14);
      spot.updateMatrix();
      eyes.setMatrixAt(i, spot.matrix);
    }
    eyes.instanceMatrix.needsUpdate = true;
  });
}

const PATCH: readonly (readonly [x: number, z: number, tall: number, wide: number, kind: number])[] = [
  [5.55, -9.25, 1.7, 0.92, 0],
  [6.85, -9.4, 1.05, 0.62, 1],
  [7.75, -9.3, 1.45, 0.72, 2],
  [6.25, -8.95, 0.5, 0.33, 2],
  [4.95, -8.85, 0.55, 0.36, 1],
  [8.6, -9.2, 0.7, 0.45, 0],
  [-5.05, -8.95, 0.62, 0.4, 2],
  [-4.75, -8.6, 0.36, 0.24, 0],
  [-9.1, -9.3, 1.25, 0.72, 0],
  [-8.35, -9.15, 0.6, 0.4, 1],
];
const CAPS = [0xa3242c, 0x5a3a96, 0x1f7378];
const GILLS = [0xffc98a, 0xb59cff, 0x8affd9];

export const regentsPark: Restyle = {
  without: ['park-name', 'park-sunrise', 'park-dapples'],
  atlas: [1024, 512],
  add: (stage) => {
    const { kit, atlas, breeze, onTick } = stage;
    gateName(kit, atlas.cell('name', 1010, 124, name));
    const board = atlas.cell('notice', 480, 250, notice);
    kit.slab('solid', 0x4a2f1c, [-6.55, 1.72, -9.86], [2.36, 1.24, 0.06]);
    kit.pane(board, -6.55, 1.14, -9.82, 2.24, 1.16);
    for (const side of [-1, 1]) kit.box('solid', 0x4a2f1c, [-6.55 + side * 1.22, 0.06, -9.86], [0.12, 2.5, 0.12]);
    for (const [x, z, tall, wide, kind] of PATCH) toadstool(kit, [x, 0.06, z], tall, wide, CAPS[kind], GILLS[kind]);
    kit.light({ colour: 0xb59cff, intensity: 0.22, reach: 5 }, [6.6, 1.3, -8.6]);
    kit.light({ colour: 0x9fc0ff, intensity: 0.7, reach: 12, size: 1 }, [-1.6, 4.4, -11.4]);
    for (const [x, z, size] of [
      [-2.95, -11.6, 0.42],
      [3.0, -12.4, 0.5],
    ])
      toadstool(kit, [x, 0.06, z], size * 1.7, size, CAPS[1], GILLS[2]);
    moonrise(stage);
    hungryHedge(stage);
    fireflies(stage);
    wingedHerd(stage, [
      { at: [0.75, 0.08, -14.6], yaw: -0.62, size: 2, beat: 0.17, lift: [0.62, 0.3] },
      { at: [-3, 6.7, -9.3], yaw: 0.8, size: 0.8, beat: 1.5, lift: [0.25, 0.75], hovers: true },
    ]);
    onTick((t) => {
      breeze.value = t;
    });
  },
};
