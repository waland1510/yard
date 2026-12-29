import * as THREE from 'three';
import { HEART } from '../confections';
import { mix } from '../figure-sculpt';
import { ICE_LEVEL } from '../ice-skaters';
import { lathed } from '../lathe';
import { markRestless } from '../mesh-flags';
import { modelled } from '../modelled';
import { makeRng } from '../rng';
import type { Point } from '../street-kit';
import type { Stage } from '../world-set';
import { bead } from './blooms';
import { bow } from './ribbon-bow';
import { plaque } from './somerset-house-sign';

export const GLOBE: Point = [0, ICE_LEVEL + 2.05, -8.85];
const SIZE = 3.62;
const FOOT = Math.sqrt(SIZE ** 2 - 2.05 ** 2);
const ROSE = 0xff5fa6;
const GOLD = 0xffb83c;
const PEARL = 0xfff6ee;

/** London's middle couple waltzes in less room on a narrow screen. */
export const roomToDance = () => THREE.MathUtils.smoothstep(window.innerWidth / window.innerHeight, 0.41, 0.82);

const glass = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec3 way;
      varying vec3 eye;
      void main() {
        vec4 seen = modelViewMatrix * vec4(position, 1.);
        way = normalize(normalMatrix * normal);
        eye = seen.xyz;
        gl_Position = projectionMatrix * seen;
      }`,
    fragmentShader: `
      varying vec3 way;
      varying vec3 eye;
      float shine(vec2 p, vec2 at, vec2 size, float turn) {
        vec2 d = p - at;
        d = vec2(d.x * cos(turn) - d.y * sin(turn), d.x * sin(turn) + d.y * cos(turn)) / size;
        return 1. - smoothstep(.45, 1., length(d));
      }
      void main() {
        vec3 n = normalize(way);
        float facing = clamp(dot(n, normalize(-eye)), 0., 1.);
        float rim = pow(1. - facing, 2.6);
        float light = shine(n.xy, vec2(-.52, .56), vec2(.3, .07), -.78) * .6;
        light += shine(n.xy, vec2(-.76, .27), vec2(.1, .045), -1.25) * .8;
        light += shine(n.xy, vec2(.63, -.48), vec2(.26, .035), -.92) * .4;
        vec3 tint = mix(vec3(1., .82, .93), vec3(.72, .95, 1.), smoothstep(-.6, .7, n.y + n.x * .4));
        gl_FragColor = vec4(mix(tint, vec3(1.25), light), clamp(.05 + .72 * rim + light, 0., .95));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

function flurry(count: number) {
  const rng = makeRng(1207);
  const [seeds, tints] = [new Float32Array(count * 3), new Float32Array(count * 3)];
  const colours = [0xffffff, 0xff6fb4, 0xffc95a, 0x8fe6d4, 0xffffff].map((colour) => new THREE.Color(colour));
  for (let i = 0; i < count; i++) {
    seeds.set([rng(), rng(), rng()], i * 3);
    colours[i % colours.length].toArray(tints, i * 3);
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  shape.setAttribute('color', new THREE.BufferAttribute(tints, 3));
  return shape;
}

const glitter = (time: THREE.IUniform<number>) =>
  new THREE.ShaderMaterial({
    uniforms: { time },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec3 color;
      uniform float time;
      varying vec3 tint;
      varying float bright;
      void main() {
        float fall = fract(position.y - time * (.035 + .03 * position.x));
        float up = mix(-1.95, 3.3, fall);
        float room = sqrt(max(0., 3.4 * 3.4 - up * up));
        float turn = position.x * 6.283 + time * (.35 + .25 * position.z) + fall * 3.;
        float away = sqrt(position.z) * room * .96;
        vec4 seen = modelViewMatrix * vec4(sin(turn) * away, up, cos(turn) * away, 1.);
        gl_Position = projectionMatrix * seen;
        float blink = .5 + .5 * sin(time * 5. * (.6 + position.z) + position.x * 40.);
        gl_PointSize = clamp((52. + 66. * position.z) * (.55 + .6 * blink) / -seen.z, 2., 18.);
        tint = color;
        bright = (.55 + .45 * blink) * smoothstep(0., .08, fall) * (1.-smoothstep(.9,1.,fall));
      }`,
    fragmentShader: `
      varying vec3 tint;
      varying float bright;
      void main() {
        vec2 p = abs(gl_PointCoord - .5);
        float star = 1. - smoothstep(.1, .5, p.x + p.y + 2. * min(p.x, p.y));
        gl_FragColor = vec4(tint * 1.25, star * bright);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

/** A gilded ring with a bow: the skaters come and go beneath the glass. */
const base = (fine: boolean) =>
  modelled((kit) => {
    const sides = fine ? 72 : 32;
    const ring = [
      [FOOT + 0.02, -1.86],
      [FOOT + 0.1, -1.8],
      [FOOT + 0.16, -1.84],
      [FOOT + 0.3, -1.9],
      [FOOT + 0.42, -2.0],
      [FOOT + 0.44, -2.06],
    ] as const;
    kit.shape(lathed([...ring].reverse(), sides), 'solid', ROSE, [0, 0, 0], [1, 1, 1]);
    kit.shape(
      new THREE.TorusGeometry(FOOT + 0.09, 0.05, 6, sides),
      'solid',
      GOLD,
      [0, -1.82, 0],
      [1, 1, 1],
      [Math.PI / 2, 0, 0]
    );
    const pearls = fine ? 64 : 36;
    for (let i = 0; i < pearls; i++) {
      const turn = (i / pearls) * Math.PI * 2;
      const at: Point = [Math.sin(turn) * (FOOT + 0.29), -1.88, Math.cos(turn) * (FOOT + 0.29)];
      if (fine && i % 4) kit.ball('solid', PEARL, at, [0.055, 0.055, 0.055]);
      else if (i % 4) bead(kit, 'solid', PEARL, at, 0.06, i);
      else kit.shape(HEART, 'solid', GOLD, [at[0], -1.96, at[2]], [0.2, 0.2, 0.2], [0, turn, 0]);
    }
    kit.shape(
      new THREE.RingGeometry(0, FOOT, sides, 1),
      'solid',
      0xffd0e4,
      [0, -2.038, 0],
      [1, 1, 1],
      [-Math.PI / 2, 0, 0]
    );
    for (let i = 0; i < 6; i++)
      kit.shape(
        HEART,
        'solid',
        0xff9cc8,
        [Math.sin((i / 6) * 6.283) * 0.5, -2.036, Math.cos((i / 6) * 6.283) * 0.5],
        [1.5, 1.5, 0.01],
        [-Math.PI / 2, 0, (i / 6) * 6.283 + Math.PI]
      );
  });

export function snowGlobe({ group, kit, atlas, fine, onTick }: Stage) {
  const ball = new THREE.SphereGeometry(
    SIZE,
    fine ? 64 : 36,
    fine ? 40 : 22,
    0,
    Math.PI * 2,
    0,
    Math.PI - Math.asin(FOOT / SIZE)
  );
  const time = { value: 0 };
  const candy = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, side: THREE.DoubleSide });
  candy.userData.surface = 'none';
  const parts = [
    new THREE.Mesh(base(fine), candy),
    new THREE.Points(flurry(fine ? 420 : 220), glitter(time)),
    new THREE.Mesh(ball, glass()),
  ];
  parts.forEach((part, i) => {
    part.name = ['globe-base', 'globe-glitter', 'snow-globe'][i];
    part.position.set(...GLOBE);
    part.renderOrder = i;
    part.frustumCulled = false;
    group.add(part);
  });
  markRestless(parts[1]);
  onTick((t) => {
    time.value = t;
    const room = roomToDance();
    const wide = mix(0.8, 1, room);
    for (const part of parts) {
      part.scale.set(wide, 1, wide);
      part.position.z = GLOBE[2] - 0.64 * (1 - room);
    }
  });
  const plate = atlas.cell('globe-name', 480, 82, plaque);
  kit.at(0, ICE_LEVEL, GLOBE[2] + FOOT + 0.47, 0, () => {
    kit.slab('trim', GOLD, [0, 0.39, -0.02], [2.72, 0.54, 0.05]);
    kit.pane(plate, 0, 0.17, 0.02, 2.58, 0.44);
  });
  bow(kit, [GLOBE[0], GLOBE[1] + SIZE + 0.12, GLOBE[2]], 1.1, ROSE);
}
