import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { loft, type Rib } from '../dream/hyde-park-loft';
import { CONE, DRUM, RING } from '../front-shapes';
import { markRestless } from '../mesh-flags';
import { WATER_LEVEL } from '../serpentine';
import { flock, puppet } from '../stagecraft/camden-market-tools';
import { DOME, type StreetKit } from '../street-kit';
import type { Stage } from '../world-set';
import { CAR_RED, DARK } from './pieces';
import { rocco } from './rocco';

const WHITE = 0xffffff;
const [BROWN, PALE_BROWN, HOOD] = [0x7b6a56, 0xb8a78e, 0x1d1b1c];

const rib = (z: number, y: number, w: number, h: number): Rib => ({ at: [0, y, z], size: [w, h], tone: WHITE });
const HULL = [
  rib(-2.3, 1.1, 0.05, 0.05),
  rib(-1.9, 0.8, 0.4, 0.2),
  rib(-1.2, 0.45, 0.8, 0.38),
  rib(0, 0.3, 0.95, 0.46),
  rib(1.2, 0.4, 0.7, 0.48),
  rib(1.75, 0.6, 0.3, 0.3),
  rib(1.95, 0.7, 0.05, 0.06),
];
const NECK = [
  rib(1.2, 0.6, 0.42, 0.4),
  rib(1.7, 1.1, 0.27, 0.27),
  rib(1.8, 1.7, 0.18, 0.18),
  rib(1.5, 2.3, 0.15, 0.15),
  rib(1.45, 2.75, 0.15, 0.15),
  rib(1.7, 3.02, 0.19, 0.18),
  rib(2, 2.95, 0.19, 0.17),
  rib(2.22, 2.82, 0.05, 0.05),
];

const using = (geometry: THREE.BufferGeometry, draw: (geometry: THREE.BufferGeometry) => void) => {
  draw(geometry);
  geometry.dispose();
};

function swanBoat(kit: StreetKit, fine: boolean) {
  const [sides, steps] = fine ? [16, 4] : [9, 2];
  for (const ribs of [HULL, NECK])
    using(loft(ribs, sides, steps), (skin) => kit.shape(skin, 'solid', WHITE, [0, 0, 0], [1, 1, 1]));
  for (const side of [-1, 1]) {
    for (const [i, long] of [1.15, 0.95, 0.72].entries())
      kit.shape(
        DOME,
        'solid',
        [0xffffff, 0xeef3f6, 0xdfe8ee][i],
        [side * (0.82 + i * 0.07), 0.62 + i * 0.12, -0.25 - i * 0.18],
        [0.16, 0.62 - i * 0.1, long],
        [-0.3, 0, side * -0.2]
      );
    kit.ball('solid', DARK, [side * 0.17, 3.05, 2], [0.03, 0.05, 0.05]);
  }
  kit.shape(CONE, 'solid', 0xf28a2e, [0, 2.86, 2.12], [0.1, 0.44, 0.08], [1.8, 0, 0]);
  kit.ball('solid', DARK, [0, 2.95, 2.16], [0.09, 0.06, 0.06]);
  kit.slab('solid', CAR_RED, [0, 0.86, -0.3], [1.4, 0.12, 0.7]);
  kit.slab('solid', CAR_RED, [0, 1.16, -0.7], [1.4, 0.6, 0.1], [-0.15, 0, 0]);
  rocco(kit, [0.32, 0.9, -0.25], { size: 1.35 });
}

const feather = (z: number, y: number, w: number, h: number, tone: number, x = 0): Rib => ({
  at: [x, y, z],
  size: [w, h],
  tone,
});

const BODY = [
  feather(-0.49, 0.475, 0.03, 0.008, HOOD),
  feather(-0.41, 0.468, 0.062, 0.018, HOOD),
  feather(-0.36, 0.45, 0.074, 0.045, WHITE),
  feather(-0.3, 0.428, 0.1, 0.085, 0xefe9dc),
  feather(-0.2, 0.41, 0.137, 0.128, BROWN),
  feather(-0.04, 0.402, 0.166, 0.158, BROWN),
  feather(0.1, 0.415, 0.15, 0.156, 0x97856c),
  feather(0.2, 0.45, 0.112, 0.128, PALE_BROWN),
  feather(0.268, 0.492, 0.06, 0.075, 0xcabb9f),
  feather(0.29, 0.51, 0.012, 0.016, 0xcabb9f),
];
const THROAT = [
  feather(0.155, 0.46, 0.088, 0.09, PALE_BROWN),
  feather(0.218, 0.565, 0.057, 0.06, 0xa99a80),
  feather(0.236, 0.6, 0.05, 0.053, HOOD),
  feather(0.262, 0.72, 0.041, 0.044, HOOD),
  feather(0.25, 0.86, 0.038, 0.04, HOOD),
  feather(0.254, 0.94, 0.045, 0.047, HOOD),
  feather(0.292, 0.986, 0.049, 0.048, HOOD),
  feather(0.342, 0.984, 0.038, 0.036, HOOD),
  feather(0.374, 0.972, 0.024, 0.021, 0x100f10),
  feather(0.43, 0.962, 0.016, 0.01, 0x100f10),
  feather(0.456, 0.957, 0.004, 0.004, 0x100f10),
];
const WING = [
  [0.17, 0.1, 0.012, 0.03],
  [0.11, 0.132, 0.024, 0.075],
  [0.03, 0.15, 0.03, 0.1],
  [-0.05, 0.152, 0.03, 0.104],
  [-0.13, 0.142, 0.028, 0.098],
  [-0.21, 0.12, 0.024, 0.08],
  [-0.29, 0.09, 0.02, 0.058],
  [-0.38, 0.055, 0.014, 0.034],
  [-0.47, 0.03, 0.006, 0.012],
]
  .map(([z, x, w, h], i) => feather(z, 0.455 - z * 0.05, w, h, i > 6 ? HOOD : i % 2 ? 0xa08d73 : 0x64533f, x))
  .reverse();
const WEB = [
  [0, 0.03, -0.012],
  [-0.055, 0.007, 0.105],
  [-0.024, 0.009, 0.094],
  [0, 0.007, 0.126],
  [0.024, 0.009, 0.094],
  [0.055, 0.007, 0.105],
] as const;

function canadaGoose(kit: StreetKit, fine: boolean) {
  const plume = (ribs: readonly Rib[], sides: number, steps: number) =>
    using(loft(ribs, sides, steps), (skin) => kit.shape(skin, 'solid', WHITE, [0, 0, 0], [1, 1, 1]));
  plume(BODY, fine ? 14 : 8, fine ? 2 : 1);
  plume(THROAT, fine ? 10 : 6, fine ? 2 : 1);
  for (const side of [-1, 1]) {
    const mirrored = WING.map(({ at: [x, y, z], size, tone }): Rib => ({ at: [x * side, y, z], size, tone }));
    plume(mirrored, 7, 1);
    kit.ball('solid', BROWN, [side * 0.066, 0.285, 0], [0.044, 0.075, 0.056]);
    kit.post('solid', 0x24211f, [side * 0.066, 0.012, 0.004], 0.0125, 0.24);
    kit.at(side * 0.066, 0, 0.004, side * 0.16, () => kit.ground('solid', 0x24211f, WEB));
    kit.ball('solid', WHITE, [side * 0.037, 0.955, 0.285], [0.014, 0.036, 0.026]);
    kit.ball('solid', 0x050505, [side * 0.037, 1, 0.33], [0.008, 0.009, 0.009]);
  }
}

/** The first of them wears the cap, so the others follow it with their heads. */
const POSTS = [
  [3.3, 0.94, -6.5, -0.45, 1.35],
  [1.75, 0.17, -5.95, -1.2, 1.2],
  [0.9, 0.17, -6.2, 1.1, 1.08],
  [0, 0.17, -5.9, 1.3, 1.18],
  [-0.95, 0.17, -6.15, 0.9, 1.05],
  [-1.9, 0.17, -5.95, 1.25, 1.12],
  [4.8, 0.17, -6, -1.2, 1.1],
  [-4.9, 0.17, -5.95, 0.6, 1.12],
] as const;

export function geese({ group, fine, kit }: Stage) {
  const line = flock(group, 'geese-on-duty', fine ? POSTS.length : 6, (each) => canadaGoose(each, fine));
  const [x, y, z, yaw, size] = POSTS[0];
  kit.at(x, y, z, yaw, () => {
    const [top, ahead] = [1.005 * size, 0.29 * size];
    kit.shape(DRUM, 'solid', 0x1c2a4a, [0, top, ahead], [0.1, 0.07, 0.1]);
    kit.shape(DRUM, 'solid', WHITE, [0, top + 0.07, ahead], [0.14, 0.06, 0.14]);
    kit.shape(DOME, 'solid', WHITE, [0, top + 0.13, ahead], [0.14, 0.03, 0.14]);
    kit.slab('solid', DARK, [0, top + 0.01, ahead + 0.12], [0.18, 0.02, 0.1], [0.25, 0, 0]);
    kit.ball('solid', 0xe9b23c, [0, top + 0.06, ahead + 0.12], [0.03, 0.03, 0.015]);
  });
  return (t: number) =>
    line.pose((goose, i) => {
      const [gx, gy, gz, turn, tall] = POSTS[i];
      goose.position.set(gx, gy, gz);
      goose.rotation.set(0, i ? turn + 0.3 * Math.sin(t * 0.7 + i * 2.1) : turn, i ? 0.04 * Math.sin(t * 2.2 + i) : 0);
      goose.scale.setScalar(tall);
    });
}

function ferryHull(kit: StreetKit) {
  kit.box('solid', DARK, [0, -0.1, 0], [10.6, 0.5, 3]);
  for (const end of [-1, 1]) kit.shape(DRUM, 'solid', DARK, [end * 5.3, -0.1, 0], [1.2, 0.5, 1.5]);
  kit.box('solid', WHITE, [0, 0.4, 0], [11.2, 1.05, 3]);
  kit.box('solid', CAR_RED, [0, 1.45, 0], [11.6, 0.2, 3.2]);
  kit.box('solid', 0x33454f, [0, 1.65, 0], [8.6, 0.9, 2.5]);
  for (let i = 0; i <= 8; i++) kit.box('solid', WHITE, [-4.3 + i * 1.075, 1.65, 0], [0.16, 0.92, 2.6]);
  kit.box('solid', WHITE, [0, 2.55, 0], [9.6, 0.16, 2.9]);
  kit.box('solid', WHITE, [0, 2.71, 0], [2.4, 0.9, 1.7]);
  kit.box('solid', 0x33454f, [0, 3, 0.03], [2, 0.42, 1.72]);
  kit.box('solid', CAR_RED, [0, 3.61, 0], [2.7, 0.12, 2]);
  kit.post('solid', DARK, [-2.6, 2.7, 0], 0.32, 1.5);
  kit.post('solid', CAR_RED, [-2.6, 3.3, 0], 0.34, 0.5);
  for (const side of [-3.8, 2.3, 3.8]) kit.shape(RING, 'solid', 0xf58220, [side, 2.95, 1.42], [0.24, 0.24, 1]);
}

export function lastFerry({ group, keep }: Stage) {
  const ferry = new THREE.Object3D();
  puppet(ferry, 'ferry', ferryHull);
  const words = keep(
    paintTexture(512, 64, (ctx) => {
      ctx.fillStyle = '#fbfaf4';
      ctx.fillRect(0, 0, 512, 64);
      ctx.fillStyle = '#17233a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 58px "Gill Sans", "Trebuchet MS", sans-serif';
      ctx.fillText('THE LAST FERRY', 256, 35, 490);
    })
  );
  const name = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 0.95),
    new THREE.MeshStandardMaterial({ map: words, roughness: 0.7 })
  );
  name.position.set(0, 0.93, 1.52);
  markRestless(name);
  ferry.add(name);
  group.add(ferry);
  return (t: number) => {
    ferry.position.set(-8.2 + 2.2 * Math.sin(t * 0.07 + 1), WATER_LEVEL + 0.05 * Math.sin(t * 0.9), -31);
    ferry.rotation.set(0.01 * Math.sin(t * 1.1), 0.06, 0.012 * Math.sin(t * 0.8));
  };
}

/** The first swan takes over London's rowing boat and its course, so the water already knows about it. */
export function swanBoats({ group, london, fine }: Stage) {
  const rowing = london.getObjectByName('rowing-boat');
  if (rowing) {
    for (const part of rowing.children) part.visible = false;
    const holder = new THREE.Object3D();
    holder.rotation.y = Math.PI / 2;
    puppet(holder, 'swan-boat', (kit) => swanBoat(kit, fine));
    rowing.add(holder);
  }
  const second = puppet(group, 'far-swan-boat', (kit) => swanBoat(kit, false));
  return (t: number) => {
    second.position.set(4.6 + 0.4 * Math.sin(t * 0.13), WATER_LEVEL - 0.05 + 0.03 * Math.sin(t * 1.3), -24);
    second.rotation.set(0.02 * Math.sin(t * 1.2), -1.9 + 0.2 * Math.sin(t * 0.1), 0.03 * Math.sin(t));
  };
}
