import * as THREE from 'three';
import { landmarkDetails } from './landmark-details';
import { makeRng } from './rng';
import { stationClock } from './station-textures';

export function portobelloMarket(group: THREE.Group, textures: THREE.Texture[]) {
  const { block, round, cube, addTo } = landmarkDetails();
  const rng = makeRng(11059);
  const paint = (color: number) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.11 });
  const red = paint(0xd92d44);
  const leaf = paint(0x3c813b);
  const teal = paint(0x087576);
  const cream = paint(0xffedcc);
  const walnut = paint(0x70351d);
  const oak = paint(0xbe7d47);
  const gold = paint(0xe9a53e);
  const bronze = paint(0x713b0f);
  const ink = paint(0x1d2136);
  const iron = paint(0x64717a);
  const colours = [0xf54c45, 0xff467e, 0xffc528, 0xbb68eb, 0xffeab7].map(paint);
  const wheel = new THREE.TorusGeometry(0.437, 0.041, 7, 28);
  const globe = new THREE.SphereGeometry(1, 12, 9);
  const petal = new THREE.IcosahedronGeometry(1, 0);
  const scallop = new THREE.CircleGeometry(1, 15, Math.PI, Math.PI);
  const canvas = new THREE.BoxGeometry(1, 0.061, 1.91).rotateX(0.273);
  const pot = new THREE.CylinderGeometry(1, 0.737, 1, 10);
  const dial = stationClock();
  textures.push(dial);
  const clock = new THREE.MeshBasicMaterial({ map: dial });
  const face = new THREE.CircleGeometry(1, 24);
  const rim = new THREE.TorusGeometry(1, 0.096, 7, 24);
  const flowers = (x: number, y: number, z: number, shade: number) => {
    block(iron, x, y + 0.177, z, 0.243, 0.414, 0.243, 0, pot);
    for (let i = 0; i < 22; i++) {
      const angle = i * 2.39996;
      const radius = 0.282 * Math.sqrt(i / 22);
      const a = Math.cos(angle) * radius,
        b = Math.sin(angle) * radius;
      const height = y + 0.713 - radius * 0.54 + 0.102 * rng();
      block(leaf, x + a * 0.548, y + 0.432, z + b, 0.034, 0.421, 0.037, 0, cube, -a * 2);
      block(leaf, x + a, height - 0.104, z + b, 0.092, 0.126, 0.089, 0, petal, angle);
      block(colours[shade], x + a, height, z + b, 0.104, 0.107, 0.116, 0, petal, angle);
      block(gold, x + a, height + 0.041, z + b + 0.081, 0.046, 0.041, 0.049, 0, petal);
    }
  };
  for (const side of [-1, 1]) {
    const x = side * 5.205;
    const z = -12.663;
    const accent = side < 0 ? red : teal;
    for (const s of [-1, 1]) {
      const post = x + s * 1.937;
      block(walnut, post, 1.451, z, 0.082, 2.762, 0.082, 0, round);
      block(gold, post, 2.821, z, 0.113, 0.166, 0.113, 0, globe);
      block(ink, x + s * 1.398, 0.541, z + 0.491, 1, 1, 1, 0, wheel);
      for (let j = 0; j < 7; j++)
        block(oak, x + s * 1.398, 0.541, z + 0.491, 0.033, 0.821, 0.037, 0, cube, (j * Math.PI) / 7);
      block(gold, x + s * 1.398, 0.541, z + 0.518, 0.091, 0.091, 0.043, 0, globe);
    }
    block(walnut, x, 0.863, z, 4.145, 0.286, 1.101);
    block(oak, x, 1.035, z, 4.289, 0.119, 1.194);
    block(accent, x, 0.871, z + 0.562, 4.147, 0.146, 0.042);
    for (let j = -7; j <= 7; j++) {
      const u = x + 0.297 * j;
      const colour = j % 2 === 0 ? accent : cream;
      block(colour, u, 2.812, z, 0.301, 1, 1, 0, canvas);
      block(colour, u, 2.568, z + 0.902, 0.299, 0.192, 0.056);
      block(colour, u, 2.489, z + 0.933, 0.149, 0.161, 0.163, 0, scallop);
    }
    if (side < 0) {
      for (let j = 0; j < 7; j++) flowers(x - 1.789 + j * 0.59, 1.082, z + 0.044, j % 5);
      for (let j = 0; j < 4; j++) flowers(x - 0.89 + j * 0.592, 0.091, z + 0.824, (j + 3) % 5);
    } else {
      // Brass gramophone with a flared horn beside mantel clocks and old books.
      block(walnut, x - 0.328, 1.219, z, 0.845, 0.261, 0.697);
      block(gold, x - 0.328, 1.356, z, 0.902, 0.055, 0.748);
      block(ink, x - 0.335, 1.401, z, 0.288, 0.046, 0.282, 0, round);
      block(bronze, x - 0.734, 1.563, z, 0.047, 0.443, 0.046, 0, round);
      const bell = new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.048, 0),
          new THREE.Vector2(0.081, 0.24),
          new THREE.Vector2(0.189, 0.492),
          new THREE.Vector2(0.371, 0.642),
        ],
        24
      );
      bell.rotateX(0.49);
      gold.side = THREE.DoubleSide;
      block(gold, x - 0.753, 1.734, z, 1, 1, 1, 0, bell, 0.873);
      for (const [dx, r] of [
        [0.639, 0.326],
        [1.394, 0.219],
        [-1.702, 0.204],
      ]) {
        const h = 1.158 + r;
        block(walnut, x + dx, 1.166, z + 0.126, r * 2.38, 0.174, 0.481);
        block(gold, x + dx, h, z + 0.203, r, r, 0.256, 0, globe);
        block(clock, x + dx, h, z + 0.462, r, r, 1, 0, face);
        block(gold, x + dx, h, z + 0.475, r, r, r, 0, rim);
      }
      const bindings = [teal, red, bronze, ink];
      for (let j = 0; j < 6; j++) {
        const h = 0.142 + j * 0.097;
        const dx = x + 0.032 * j;
        block(bindings[j % 4], dx, h, z + 0.722, 0.863, 0.095, 0.643);
        block(cream, dx, h, z + 1.051, 0.771, 0.064, 0.024);
      }
    }
  }
  const stalls = new THREE.Group();
  addTo(stalls);
  for (const batch of stalls.children) batch.castShadow = true;
  group.add(stalls);
}
