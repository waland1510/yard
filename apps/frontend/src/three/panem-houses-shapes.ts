import * as THREE from 'three';
import { made, type Quad, spansOf } from './front-shapes';
import { modelled } from './modelled';
import { BULB, type StreetKit } from './street-kit';

const kept = (make: () => THREE.BufferGeometry) => {
  let known: THREE.BufferGeometry | undefined;
  return () => {
    known ??= make();
    return known;
  };
};

const FLUTES = 4;
const FILLET = 0.07;

/** One unit wide, high and deep, standing on y = 0 against z = 0. */
export const FLUTED = (() => {
  const line: (readonly [number, number])[] = [[-0.5, 0]];
  const each = (1 - FILLET * (FLUTES + 1)) / FLUTES;
  for (let i = 0; i < FLUTES; i++) {
    const x = -0.5 + FILLET + i * (each + FILLET);
    line.push([x - FILLET, 1], [x, 1], [x + each * 0.26, 0.74], [x + each * 0.74, 0.74], [x + each, 1]);
  }
  line.push([0.5, 1], [0.5, 0]);
  const quads = spansOf(line)
    .filter(([a, b]) => a[0] !== b[0] || a[1] !== b[1])
    .map(
      ([[x0, z0], [x1, z1]]): Quad => [
        [x0, 0, z0],
        [x1, 0, z1],
        [x1, 1, z1],
        [x0, 1, z0],
      ]
    );
  return made(quads, ([x, y]) => [x + 0.5, y]);
})();

function scooped(sides: number, from: number, sweep: number) {
  const shaft = new THREE.CylinderGeometry(0.9, 1, 1, sides, 1, true, from, sweep).translate(0, 0.5, 0);
  const { position } = shaft.attributes;
  for (let i = 0; i < position.count; i++) {
    if ((i % (sides + 1)) % 2 === 0) continue;
    position.setX(i, position.getX(i) * 0.88);
    position.setZ(i, position.getZ(i) * 0.88);
  }
  shaft.computeVertexNormals();
  return shaft;
}

export const COLUMN = scooped(24, 0, Math.PI * 2);
export const HALF_COLUMN = scooped(12, -Math.PI / 2, Math.PI);

const GORES = 14;

/** A melon of a dome, one unit in radius and height. */
export const MELON = (() => {
  const sides = GORES * 4;
  const dome = new THREE.SphereGeometry(1, sides, 7, 0, Math.PI * 2, 0, Math.PI / 2);
  const { position } = dome.attributes;
  for (let i = 0; i < position.count; i++) {
    const turn = ((i % (sides + 1)) / sides) * GORES * Math.PI;
    const swell = 0.9 + 0.1 * Math.abs(Math.sin(turn));
    position.setX(i, position.getX(i) * swell);
    position.setZ(i, position.getZ(i) * swell);
  }
  dome.computeVertexNormals();
  return dome;
})();
export const PLAIN_DOME = new THREE.SphereGeometry(1, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2);
const ROUGH_DOME = new THREE.SphereGeometry(1, 10, 3, 0, Math.PI * 2, 0, Math.PI / 2);

/** A phone gets every dome with a third of the facets. */
export const domeFor = ({ fine }: StreetKit) => (fine ? PLAIN_DOME : ROUGH_DOME);

/** A laurel leaf standing on its stalk, one unit high, creased down the middle. */
export const LAUREL = (() => {
  const [foot, tip, wide] = [0, 1, 0.21];
  const side = (s: 1 | -1): Quad[] => {
    const edge = [s * wide, 0.42, -0.07] as const;
    const halves: Quad[] = [[[0, foot, 0], edge, [0, tip, -0.04], [0, tip, -0.04]]];
    return s > 0 ? halves : halves.map(([a, b, c, d]): Quad => [a, d, c, b]);
  };
  const front = [...side(1), ...side(-1)];
  const back = front.map((quad): Quad => [quad[3], quad[2], quad[1], quad[0]]);
  return made([...front, ...back], ([x, y]) => [x + 0.5, y]);
})();

const WHITE = 0xffffff;

function feathers(kit: StreetKit, every = 1) {
  for (const side of [-1, 1]) {
    kit.slab('solid', WHITE, [side * 0.42, 0.7, -0.02], [0.72, 0.13, 0.12], [0, 0, side * 0.2]);
    for (let i = every - 1; i < 6; i += every) {
      const tall = 0.42 + i * 0.1;
      const x = side * (0.2 + (i - (every - 1) / 2) * 0.128);
      kit.slab(
        'solid',
        new THREE.Color(WHITE).multiplyScalar((i / every) % 2 >= 1 ? 0.86 : 1),
        [x + side * tall * 0.07, 0.62 + i * 0.022 + tall * 0.42, -0.01 - i * 0.008],
        [0.118 * every, tall, 0.07],
        [0, 0, -side * (0.04 + i * 0.045)]
      );
      if (every === 1)
        kit.slab('solid', WHITE, [x - side * 0.01, 0.5 + i * 0.03, 0], [0.11, 0.26, 0.06], [0, 0, side * 0.14]);
    }
  }
}

/** An eagle with its wings up, one unit from its feet to its brow, looking along z. */
export const eagleShape = kept(() =>
  modelled((kit) => {
    feathers(kit);
    kit.ball('solid', WHITE, [0, 0.42, 0], [0.16, 0.31, 0.14]);
    kit.ball('solid', WHITE, [0, 0.8, 0.04], [0.1, 0.12, 0.12]);
    kit.shape(BULB, 'solid', WHITE, [0, 0.79, 0.19], [0.036, 0.045, 0.09]);
    kit.slab('solid', WHITE, [0, 0.14, -0.08], [0.24, 0.34, 0.05], [0.35, 0, 0]);
    for (const side of [-1, 1]) kit.rod('solid', WHITE, [side * 0.07, 0, 0.03], [side * 0.07, 0.2, 0.02], 0.035);
    kit.box('solid', WHITE, [0, -0.04, 0], [0.42, 0.07, 0.22]);
  })
);

/** The same bird for a phone: three feathers to a wing, and no more of a body than its outline needs. */
export const roughEagle = kept(() =>
  modelled((kit) => {
    feathers(kit, 2);
    kit.shape(BULB, 'solid', WHITE, [0, 0.42, 0], [0.17, 0.33, 0.15]);
    kit.shape(BULB, 'solid', WHITE, [0, 0.8, 0.07], [0.1, 0.12, 0.17]);
    kit.slab('solid', WHITE, [0, 0.14, -0.08], [0.24, 0.34, 0.05], [0.35, 0, 0]);
    kit.box('solid', WHITE, [0, -0.04, 0], [0.42, 0.07, 0.22]);
  })
);

/** A tongue of glass fire, one unit high: a yellow heart that reddens to the tip. */
function tongue(outline: readonly (readonly [number, number])[], sides: number) {
  const profile = outline.map(([r, y]) => new THREE.Vector2(r, y));
  const heart = new THREE.LatheGeometry(profile, sides);
  const { position } = heart.attributes;
  const tones = new Float32Array(position.count * 3);
  const [low, high] = [new THREE.Color(1, 0.82, 0.42), new THREE.Color(1, 0.22, 0.03)];
  const tone = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    const twist = y * 1.7;
    const [x, z] = [position.getX(i), position.getZ(i)];
    position.setX(i, x * Math.cos(twist) - z * Math.sin(twist) + y * y * 0.06);
    position.setZ(i, x * Math.sin(twist) + z * Math.cos(twist));
    tone
      .copy(low)
      .lerp(high, Math.min(1, y * 1.15))
      .toArray(tones, i * 3);
  }
  heart.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  heart.computeVertexNormals();
  return heart;
}

export const FLAME_HEART = tongue(
  [
    [0.02, 0],
    [0.2, 0.1],
    [0.27, 0.26],
    [0.22, 0.48],
    [0.1, 0.76],
    [0, 1],
  ],
  7
);
const ROUGH_FLAME = tongue(
  [
    [0.02, 0],
    [0.27, 0.2],
    [0.17, 0.62],
    [0, 1],
  ],
  5
);

export const flameFor = ({ fine }: StreetKit) => (fine ? FLAME_HEART : ROUGH_FLAME);
