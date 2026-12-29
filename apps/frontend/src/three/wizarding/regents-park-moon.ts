import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { darker, peg, WHOLE } from '../court-kit';
import { DISC } from '../front-shapes';
import { patchMaterial } from '../material-patch';
import type { UvRect } from '../mesh-batch';
import type { Painter } from '../street-atlas';
import { bevelled } from '../street-furniture';
import { type Point, type StreetKit, tinted } from '../street-kit';
import { spun } from '../wizard-lathe';
import type { Stage } from '../world-set';

const [X, Y, Z] = [0.4, 3.5, -26.2] as const;
const SIZE = 3.05;
const [ROPE, IRON, WOOD, TIN] = [0xb99a62, 0x26242c, 0x7a5030, 0x8f979e];

const SURFACE = `
varying vec3 spot;
varying float facing;
float chance(vec3 p) {
  p = fract(p * vec3(.1031, .1030, .0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
float lumps(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(
    mix(mix(chance(i), chance(i + vec3(1, 0, 0)), f.x), mix(chance(i + vec3(0, 1, 0)), chance(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(chance(i + vec3(0, 0, 1)), chance(i + vec3(1, 0, 1)), f.x), mix(chance(i + vec3(0, 1, 1)), chance(i + vec3(1)), f.x), f.y),
    f.z
  );
}
float craters(vec3 p) {
  vec3 cell = floor(p);
  float sum = 0.;
  for (int k = 0; k < 27; k++) {
    vec3 c = cell + vec3(k % 3 - 1, (k / 3) % 3 - 1, k / 9 - 1);
    float luck = chance(c);
    vec3 heart = c + .5 + .3 * (vec3(chance(c + 7.), chance(c + 19.), chance(c + 31.)) * 2. - 1.);
    float d = distance(p, heart) / (.14 + .32 * luck * luck);
    sum += .9 * smoothstep(.72, 1., d) * smoothstep(1.3, 1., d) - .55 * smoothstep(1., .55, d);
  }
  return sum;
}`;

function face(fine: boolean) {
  const moon = new THREE.MeshBasicMaterial({ color: tinted(0xfff3d8, 1.12), fog: false });
  return patchMaterial(moon, `moored-moon:${fine ? 'fine' : 'plain'}`, (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying vec3 spot;\nvarying float facing;\nvoid main() {')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
spot = normalize(position);
facing = dot(normalize(normalMatrix * normal), normalize(-mvPosition.xyz));`
      );
    const close = fine ? '+ (lumps(here * 34.) - .5) * .1 + craters(here * 4.2) * .16 + craters(here * 12.) * .09' : '';
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${SURFACE}\nvoid main() {`).replace(
      '#include <color_fragment>',
      `#include <color_fragment>
vec3 here = normalize(spot);
float sea = smoothstep(.4, .62, lumps(here * 2.2 + 3.) * .72 + lumps(here * 5.6) * .28);
float shade = 1. - .36 * sea ${close};
diffuseColor.rgb *= mix(vec3(.74, .8, 1.), vec3(1.), shade) * shade * mix(.5, 1., smoothstep(-.05, .6, facing));`
    );
  });
}

export const polishing: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#20304a';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#d9c48a';
  ctx.lineWidth = 6;
  ctx.strokeRect(9, 9, w - 18, h - 18);
  for (const layer of [ctx, glow]) {
    layer.fillStyle = layer === ctx ? '#f3e6bc' : '#7c7356';
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    for (const [text, y, size] of [
      ['MOON CLOSED', 0.25, 0.2],
      ['FOR POLISHING', 0.47, 0.17],
      ['Kindly use the stars tonight.', 0.76, 0.11],
    ] as const) {
      layer.font = `${y > 0.6 ? 'italic 600' : '700'} ${h * size}px Georgia, serif`;
      layer.fillText(text, w / 2, h * y, w * 0.86);
    }
  }
};

function ladder(kit: StreetKit, foot: Point, head: Point) {
  const at = (t: number, side: number): Point => [
    foot[0] + (head[0] - foot[0]) * t + side * 0.21,
    foot[1] + (head[1] - foot[1]) * t,
    foot[2] + (head[2] - foot[2]) * t,
  ];
  for (const side of [-1, 1]) peg(kit, 'solid', WOOD, at(0, side), at(1, side), 0.03);
  const rungs = kit.fine ? 13 : 6;
  for (let i = 1; i < rungs; i++) kit.rod('solid', darker(WOOD, 1.3), at(i / rungs, -1), at(i / rungs, 1), 0.017);
}

const PAIL = spun(
  [
    [0, 0],
    [0.1, 0],
    [0.136, 0.23],
    [0.147, 0.24],
    [0.13, 0.245],
    [0.095, 0.03],
    [0, 0.03],
  ],
  14
);

function polishers(kit: StreetKit) {
  ladder(kit, [0, 0.03, SIZE + 1.05], [0, 3.75, SIZE + 0.03]);
  kit.at(0.72, 0.06, SIZE + 0.72, 0.6, () => {
    kit.shape(PAIL, 'solid', TIN, [0, 0, 0], WHOLE);
    if (!kit.fine) return;
    kit.shape(DISC, 'solid', 0xdfe9ff, [0, 0.2, 0], [0.122, 0.122, 1], [-Math.PI / 2, 0, 0]);
    kit.shape(new THREE.TorusGeometry(0.14, 0.007, 4, 12, Math.PI), 'solid', IRON, [0, 0.235, 0], WHOLE, [0, 0, 0]);
    peg(kit, 'solid', WOOD, [-0.03, 0.09, 0.02], [0.13, 0.52, 0.1], 0.014);
    kit.slab('solid', darker(WOOD, 1.25), [0.137, 0.54, 0.104], [0.06, 0.05, 0.2], [0, 0.3, -0.35]);
    kit.slab('solid', 0xe8dcb8, [0.156, 0.585, 0.112], [0.05, 0.06, 0.18], [0, 0.3, -0.35]);
  });
}

function notice(kit: StreetKit, sign: UvRect) {
  for (const side of [-1, 1]) peg(kit, 'solid', WOOD, [side * 0.7, 0, -0.03], [side * 0.7, 1.52, -0.03], 0.036);
  kit.shape(bevelled(1.46, 0.8, 0.04, 0.012), 'solid', WOOD, [0, 1.06, -0.021], WHOLE);
  kit.pane(sign, 0, 0.7, 0.001, 1.36, 0.71);
}

export function mooredMoon({ kit, group, fine, keep }: Stage, sign: UvRect) {
  const moon = new THREE.Mesh(new THREE.SphereGeometry(SIZE, fine ? 52 : 26, fine ? 34 : 16), face(fine));
  moon.name = 'moored-moon';
  moon.position.set(X, Y, Z);
  const halo = keep(
    paintTexture(128, 128, (ctx) => {
      const air = ctx.createRadialGradient(64, 64, 18, 64, 64, 64);
      for (const [at, strength] of [
        [0, 0.6],
        [0.25, 0.26],
        [0.6, 0.07],
        [1, 0],
      ])
        air.addColorStop(at, `rgba(150,170,255,${strength})`);
      ctx.fillStyle = air;
      ctx.fillRect(0, 0, 128, 128);
      const lawn = ctx.createLinearGradient(0, 58, 0, 87);
      lawn.addColorStop(0, 'rgba(0,0,0,0)');
      lawn.addColorStop(1, '#000');
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = lawn;
      ctx.fillRect(0, 58, 128, 70);
    })
  );
  const air = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: halo,
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending,
    })
  );
  air.name = 'moon-halo';
  air.position.copy(moon.position);
  air.scale.setScalar(SIZE * 5.4);
  group.add(moon, air);

  const [sink, belt] = [0.42, SIZE * Math.sqrt(1 - 0.42 ** 2) + 0.025];
  const level = Y - sink * SIZE;
  kit.shape(new THREE.TorusGeometry(belt, 0.045, fine ? 6 : 4, fine ? 44 : 20), 'solid', ROPE, [X, level, Z], WHOLE, [
    Math.PI / 2,
    0,
    0,
  ]);
  const moorings = 6;
  for (let i = 0; i < moorings; i++) {
    const turn = ((i + 0.5) / moorings) * Math.PI * 2;
    const [dx, dz] = [Math.sin(turn), Math.cos(turn)];
    const [ring, stake]: Point[] = [
      [X + dx * (belt + 0.03), level, Z + dz * (belt + 0.03)],
      [X + dx * (belt + 0.75), 0.2, Z + dz * (belt + 0.75)],
    ];
    kit.rod('solid', ROPE, ring, stake, 0.026);
    peg(
      kit,
      'solid',
      IRON,
      [stake[0] - dx * 0.05, 0, stake[2] - dz * 0.05],
      [stake[0] + dx * 0.05, 0.32, stake[2] + dz * 0.05],
      0.035
    );
    if (!fine) continue;
    kit.ball('solid', darker(ROPE, 0.86), ring, [0.075, 0.09, 0.075]);
    kit.ball('solid', darker(ROPE, 0.86), stake, [0.07, 0.05, 0.07]);
  }

  kit.at(X, 0, Z, 0.9, () => polishers(kit));
  kit.at(X, 0, Z, -0.62, () => kit.at(0, 0, SIZE + 0.95, 0.35, () => notice(kit, sign)));
}
