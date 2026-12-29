import * as THREE from 'three';
import { lathed } from '../lathe';
import { type StillLook, type StillPose, seated, stillFigure } from '../still-figure';
import type { Spot } from '../tube-light';
import { type Alcove, CLOTH, COPPER, TONES } from './room-library-kit';
import { COUNTER, DECKS, DRIVER, LIBRARIAN } from './room-library-plan';
import { quads } from './room-nook';

interface Cast {
  look: StillLook;
  pose: StillPose;
  head?: number;
  near?: readonly number[];
  hands?: boolean;
  crown?: (den: Alcove) => void;
  asleep?: boolean;
  cheeks?: number;
  turned?: boolean;
}

/** The first two sheets of the eyes of a far head run along the lower and the upper lid. */
function shut(eyes: THREE.BufferGeometry, skin: number) {
  const { position } = eyes.attributes;
  const each = position.count / 2;
  const at = (i: number) => new THREE.Vector3().fromBufferAttribute(position, i);
  const rows = [
    [1.5, 0.0024, 0.88],
    [0.55, 0.0074, 1],
    [-0.12, 0.0062, 0.92],
    [-0.42, 0.0046, 0.24],
  ] as const;
  const [places, tones, faces]: [number[], number[], number[]] = [[], [], []];
  const hue = new THREE.Color();
  for (const first of [0, each]) {
    const [lower, upper] = [0, 3].map((row) => [0, 1, 2].map((c) => at(first + row + c)));
    const [along, up] = [lower[2].clone().sub(lower[0]), upper[1].clone().sub(lower[1])];
    const out = along.clone().cross(up).normalize();
    const begin = places.length / 3;
    for (const [share, off, tone] of rows)
      for (let c = 0; c < 3; c++) {
        const spot = lower[c].clone().addScaledVector(along, (c - 1) * 0.09);
        spot.addScaledVector(up, c === 1 ? share : share * 0.45).addScaledVector(out, c === 1 ? off : off + 0.0024);
        places.push(spot.x, spot.y, spot.z);
        hue.set(skin).multiplyScalar(tone);
        tones.push(hue.r, hue.g, hue.b);
      }
    for (let row = 0; row + 1 < rows.length; row++)
      for (let c = 0; c < 2; c++) {
        const a = begin + row * 3 + c;
        faces.push(a, a + 3, a + 4, a, a + 4, a + 1);
      }
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  made.setIndex(faces);
  made.computeVertexNormals();
  eyes.dispose();
  return made;
}

function fuller(hair: THREE.BufferGeometry) {
  const { x, y, z } = new THREE.Box3().setFromArray(hair.attributes.position.array).getCenter(new THREE.Vector3());
  return hair.translate(-x, -y, -z).scale(1.05, 1.05, 1.05).translate(x, y, z);
}

function pared(made: THREE.BufferGeometry, keeps: (y: number, z: number, corner: number) => boolean) {
  const { position } = made.attributes;
  const faces = [...(made.index?.array ?? [])];
  const isKept = (corner: number) => keeps(position.getY(corner), position.getZ(corner), corner);
  return made.setIndex(faces.filter((_, i) => faces.slice(i - (i % 3), i - (i % 3) + 3).some(isKept)));
}

function handsOf(body: THREE.BufferGeometry, { skin }: StillLook, { hands }: StillPose) {
  const { position, color } = body.attributes;
  const { r, g, b } = new THREE.Color(skin);
  const at = new THREE.Vector3();
  return (corner: number) => {
    const shade = color.getX(corner) / r;
    const isSkin = Math.abs(color.getY(corner) / g - shade) + Math.abs(color.getZ(corner) / b - shade) < 0.04;
    at.fromBufferAttribute(position, corner);
    return isSkin && hands.some((hand) => at.distanceTo(new THREE.Vector3(...hand)) < 0.2);
  };
}

function tapered(body: THREE.BufferGeometry, { physique }: StillLook, from: number) {
  if (!physique) return body;
  const { position } = body.attributes;
  const rim = Array.from({ length: position.count }, (_, i) => i).filter((i) => position.getY(i) > from);
  for (const [axis, wide] of [
    [0, physique.girth * physique.shoulders],
    [2, physique.girth],
  ]) {
    const places = rim.map((i) => position.getComponent(i, axis));
    const middle = (Math.min(...places) + Math.max(...places)) / 2;
    for (const [n, i] of rim.entries()) position.setComponent(i, axis, middle + (places[n] - middle) / wide);
  }
  return body;
}

export function person(
  den: Alcove,
  { look, pose, head: part, near = [], hands, crown, asleep, cheeks = 1, turned }: Cast
) {
  const { hips } = pose;
  const { body, head } = stillFigure(look, pose, 'far');
  tapered(body, look, hips + 0.62);
  const close = den.fine && (hands || near.length > 0) ? stillFigure(look, pose, 'near') : undefined;
  if (close && hands) {
    const [isFar, isNear] = [handsOf(body, look, pose), handsOf(close.body, look, pose)];
    pared(body, (_, __, corner) => !isFar(corner));
    den.painted(
      pared(close.body, (_, __, corner) => isNear(corner)),
      CLOTH
    );
  }
  den.painted(turned ? pared(body, (y) => y > hips - 0.18) : body, CLOTH);
  const detailed = new Set(near);
  const pieces = head.map((piece, i) => (close && detailed.has(i) ? close.head[i] : piece));
  const draw = () => {
    crown?.(den);
    for (const [i, piece] of pieces.entries()) {
      if (i === 1 && turned) continue;
      const seen = turned ? pared(piece, (_, z) => z < 0.06) : piece;
      const isTight = asleep && i === 2 && !detailed.has(0);
      const worn = asleep && i === 1 ? shut(seen, look.skin) : isTight ? fuller(seen) : seen;
      den.painted(worn.scale(cheeks, 1, 1), CLOTH);
    }
  };
  if (part === undefined) draw();
  else den.loose(part, draw);
}

const KEEPER: StillLook = {
  skin: 0xd9a583,
  hair: 0xc9c2bb,
  hairstyle: 'crop',
  cut: 'skater',
  coat: 0xcf9a28,
  legs: 0x4a3650,
  shoes: 0x2a1c18,
  shirt: 0xeadfca,
  trim: 0xa87518,
  physique: { girth: 1.62, shoulders: 0.72, hips: 1.1, legs: 0.84, head: 1.06 },
};
const HIPS = 0.787;
const SIZE = 0.95;
export const KEEPER_NECK: Spot = [LIBRARIAN.x, DECKS[0].floor + (HIPS + 0.63) * SIZE, LIBRARIAN.z];

const KNITTED_FRONT = [
  [0.1, 0.19],
  [0.18, 0.195],
  [0.26, 0.229],
  [0.34, 0.238],
  [0.42, 0.211],
  [0.5, 0.152],
  [0.56, 0.113],
] as const;

function buttonedFront(den: Alcove) {
  const half = 0.024;
  const at = (x: number, i: number): Spot => {
    const [up, out] = KNITTED_FRONT[i];
    return [x, HIPS + up, out + 0.007];
  };
  const rows = KNITTED_FRONT.slice(1).flatMap((_, i) =>
    [-half, 0.002].map((x) => [at(x, i), at(x + half - 0.002, i), at(x + half - 0.002, i + 1), at(x, i + 1)])
  );
  den.shape(quads(rows), 0xb07d1c, undefined, CLOTH);
  const roll = [
    [0.088, 0],
    [0.086, 0.022],
    [0.068, 0.046],
    [0.052, 0.04],
  ] as const;
  den.shape(lathed(roll, den.fine ? 10 : 7).scale(1, 1, 1.3), 0xb07d1c, [0, HIPS + 0.543, 0.028], CLOTH);
  for (const i of [1, 2, 3, 4, 5]) {
    const [[x, low, from], [, high, to]] = [at(0, i), at(0, i + 1)];
    const spot: Spot = [x, (low + high) / 2, (from + to) / 2 + 0.004];
    den.shape(new THREE.CircleGeometry(0.0095, den.fine ? 7 : 5), TONES.leather, spot, { gloss: 0.5 });
  }
}

const PARTED = [
  [
    [0.001, 1.636, 0.122],
    [0.048, 1.627, 0.118],
    [0.088, 1.594, 0.086],
    [0.1, 1.552, 0.052],
  ],
  [
    [0.006, 1.583, 0.172],
    [0.052, 1.556, 0.163],
    [0.091, 1.52, 0.117],
    [0.093, 1.474, 0.07],
  ],
] as const;

function pinnedUp(den: Alcove) {
  const [upper, lower] = PARTED;
  const locks = [-1, 1].flatMap((side) =>
    upper
      .slice(1)
      .map((_, i) => [upper[i], lower[i], lower[i + 1], upper[i + 1]].map(([x, y, z]): Spot => [side * x, y, z]))
  );
  den.shape(quads(locks), 0xd8d2ca, undefined, CLOTH);
  den.ball(KEEPER.hair, [0, 1.677, 0.002], [0.049, 0.047, 0.049], CLOTH, undefined, 7);
  den.pipe(
    [
      [-0.082, 1.664, 0.016],
      [0.078, 1.71, 0.024],
    ],
    0.005,
    TONES.rust,
    { gloss: 0.4 },
    4
  );
}

export function librarian(den: Alcove, head: number) {
  const here = den.at([LIBRARIAN.x, DECKS[0].floor, LIBRARIAN.z], Math.PI, SIZE);
  const high = (COUNTER.top - DECKS[0].floor) / SIZE;
  person(here, {
    look: KEEPER,
    head,
    near: [0, 1],
    hands: true,
    crown: pinnedUp,
    cheeks: 1.12,
    pose: {
      hips: HIPS,
      lean: 0.1,
      nod: 0.16,
      feet: [
        [0.12, 0.08, 0.02],
        [-0.11, 0.08, -0.03],
      ],
      hands: [
        [0.27, high + 0.05, 0.36],
        [-0.17, high + 0.1, 0.36],
      ],
    },
  });
  buttonedFront(here);
  const glass = here.tilted([-0.112, high + 0.123, 0.374], [-0.5, 0, 0]);
  const [sides, lens]: [number, Spot] = [here.fine ? 12 : 7, [0, 0.162, 0]];
  const grip = [
    [0.006, -0.084],
    [0.0105, -0.07],
    [0.0085, 0.09],
    [0.0115, 0.096],
    [0.0085, 0.122],
  ] as const;
  glass.shape(lathed(grip, here.fine ? 6 : 4), TONES.leather, undefined, { gloss: 0.45 });
  glass.shape(new THREE.TorusGeometry(0.041, 0.0055, 3, sides), TONES.copper, lens, COPPER);
  glass.shape(new THREE.RingGeometry(0.032, 0.038, sides), 0xd6e8ee, lens, { gloss: 1 });
  const glint = (turn: number, out: number): Spot => [Math.cos(turn) * out, lens[1] + Math.sin(turn) * out, 0.001];
  const shine = [2.0, 2.4, 2.8].map((turn, i) => [
    glint(turn, i === 1 ? 0.028 : 0.026),
    glint(turn, i === 1 ? 0.02 : 0.024),
  ]);
  glass.shape(
    quads(shine.slice(1).map(([out, inner], i) => [shine[i][1], shine[i][0], out, inner])),
    0xf4fbff,
    undefined,
    { gloss: 1 }
  );
}

const AT_THE_WHEEL: StillLook = {
  skin: 0x9a6244,
  hair: 0x2b2320,
  hairstyle: 'tail',
  hat: { kind: 'cap', colour: 0x8a3a24 },
  cut: 'coat',
  coat: 0x4f6f42,
  legs: 0x33302c,
  shoes: 0x1c1816,
  shirt: 0xe6d3a2,
};

export function driver(den: Alcove, wheel: Spot) {
  const { x, z, seat } = DRIVER;
  const { floor } = DECKS[0];
  const here = den.at([x, floor, z]);
  const [up, ahead] = [wheel[1] - floor, wheel[2] - z];
  person(here, {
    look: AT_THE_WHEEL,
    turned: true,
    pose: seated(seat, {
      lean: 0.06,
      nod: 0.02,
      glance: 0.14,
      hands: [
        [0.15, up + 0.06, ahead - 0.06],
        [-0.16, up + 0.02, ahead - 0.05],
      ],
    }),
  });
}
