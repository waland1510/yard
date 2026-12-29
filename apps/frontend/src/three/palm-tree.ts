import * as THREE from 'three';
import { within } from './front-shapes';
import { onApproach } from './near-front';
import { makeRng, pickFloat } from './rng';
import { type Point, type StreetKit, tinted } from './street-kit';

type Rng = () => number;

interface Habit {
  rise: number;
  bend: number;
  length: number;
  slack: number;
  dead?: boolean;
}

const HABITS: readonly Habit[] = [
  { rise: 1.25, bend: 0.9, length: 2.3, slack: 0.12 },
  { rise: 0.85, bend: 1.25, length: 2.9, slack: 0.3 },
  { rise: 0.45, bend: 1.4, length: 3.1, slack: 0.46 },
  { rise: 0.02, bend: 1.3, length: 2.9, slack: 0.66 },
  { rise: -0.75, bend: 0.75, length: 2.3, slack: 1.0, dead: true },
];

const NEAR = 24;

interface Grade {
  ribs: number;
  pairs: number;
  /**
   * Draws a leaflet as one blade filling this share of its room on the rib. Small screens turn finer ones into a
   * sieve.
   */
  blade?: number;
  sides: number;
  /** To a metre of trunk. */
  rings: number;
  stubs: number;
  /** Leaves of each age. */
  crown: readonly number[];
}

const GRADES = {
  close: { ribs: 8, pairs: 20, sides: 16, rings: 8.6, stubs: 16, crown: [4, 5, 6, 6, 5] },
  near: { ribs: 8, pairs: 20, sides: 10, rings: 7.2, stubs: 16, crown: [4, 5, 6, 6, 5] },
  far: { ribs: 5, pairs: 12, sides: 6, rings: 7.2, stubs: 7, crown: [3, 4, 4, 4, 3] },
  plainNear: { ribs: 4, pairs: 11, blade: 0.6, sides: 6, rings: 2.4, stubs: 5, crown: [2, 4, 4, 3, 2] },
  plainFar: { ribs: 0, pairs: 8, blade: 1, sides: 5, rings: 1, stubs: 0, crown: [2, 3, 3, 3, 1] },
} satisfies Record<string, Grade>;
type GradeName = keyof typeof GRADES;

const DEEP = new THREE.Color(0x35622f);
const FRESH = new THREE.Color(0x86a94c);
const RIB = new THREE.Color(0xa7ab62);
const STRAW = new THREE.Color(0x9a7a48);
const HUSK = new THREE.Color(0x6d5231);

function grow(
  { rise, bend, length, slack, dead = false }: Habit,
  seed: number,
  { ribs, pairs, blade = 0 }: Pick<Grade, 'ribs' | 'pairs' | 'blade'>
) {
  const rng = makeRng(seed);
  const positions: number[] = [];
  const normals: number[] = [];
  const colours: number[] = [];
  const index: number[] = [];
  const add = (at: THREE.Vector3, normal: THREE.Vector3, colour: THREE.Color) => {
    positions.push(...at.toArray());
    normals.push(...normal.toArray());
    colours.push(colour.r, colour.g, colour.b);
    return positions.length / 3 - 1;
  };

  const along: { at: THREE.Vector3; ahead: THREE.Vector3; up: THREE.Vector3 }[] = [];
  const at = new THREE.Vector3();
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const angle = rise - bend * (i / steps) ** 1.25;
    const ahead = new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0);
    along.push({ at: at.clone(), ahead, up: new THREE.Vector3(-Math.sin(angle), Math.cos(angle), 0) });
    at.addScaledVector(ahead, length / steps);
  }
  const point = (s: number) => along[Math.min(steps, Math.round(s * steps))];

  const rows = Array.from({ length: ribs && ribs + 1 }, (_, i) => {
    const s = i / ribs;
    const { at: middle, up } = point(s);
    const thick = 0.028 * (1 - s) + 0.004;
    return [0, 1, 2].map((k) => {
      const turn = (k / 3) * Math.PI * 2 + Math.PI / 6;
      const out = up.clone().multiplyScalar(Math.sin(turn)).setZ(Math.cos(turn));
      return add(middle.clone().addScaledVector(out, thick), out, dead ? HUSK : RIB);
    });
  });
  for (let i = 0; i < ribs; i++) {
    for (let k = 0; k < 3; k++) {
      const [a, b, c, d] = [rows[i][k], rows[i][(k + 1) % 3], rows[i + 1][k], rows[i + 1][(k + 1) % 3]];
      index.push(a, c, b, b, c, d);
    }
  }

  const down = new THREE.Vector3(0, -1, 0);
  for (let i = 0; i < pairs; i++) {
    for (const side of [-1, 1]) {
      const s = 0.13 + 0.87 * ((i + 0.5 + side * 0.12) / pairs);
      if (rng() < (dead ? 0.24 : 0.03)) continue;
      const { at: stem, ahead, up } = point(s);
      const reach = 0.66 * Math.sin(Math.PI * (0.16 + 0.8 * s)) ** 0.75 * pickFloat(rng, 0.82, 1.1);
      const sweep = 0.45 + 0.75 * s;
      const hang = slack * pickFloat(rng, 0.75, 1.25);
      const way = new THREE.Vector3(0, 0, side * Math.cos(sweep))
        .addScaledVector(ahead, Math.sin(sweep))
        .addScaledVector(up, 0.3 * (1 - slack))
        .addScaledVector(down, hang * 0.9)
        .normalize();
      const middle = stem.clone().addScaledVector(way, reach * 0.45);
      const tip = stem
        .clone()
        .addScaledVector(way, reach * 0.9)
        .addScaledVector(down, reach * (0.14 + hang * 0.32));
      const wide = ((dead ? 0.36 : 0.6) / pairs) * (0.7 + 0.5 * Math.sin(Math.PI * s));
      const across = ahead.clone().addScaledVector(way, -ahead.dot(way)).normalize().multiplyScalar(wide);
      const face = up.clone().addScaledVector(way, -up.dot(way)).normalize();
      const tone = rng();
      const [low, high] = dead ? [HUSK, STRAW] : [DEEP, FRESH];
      const root = low.clone().lerp(high, 0.1 + 0.25 * tone);
      const end = low.clone().lerp(high, 0.42 + 0.5 * tone);
      if (!dead && rng() < 0.16) end.lerp(STRAW, 0.55);
      if (blade) {
        const foot = (blade * 0.435 * length) / pairs;
        const [front, back, last] = [
          add(stem.clone().addScaledVector(ahead, foot), face, root),
          add(stem.clone().addScaledVector(ahead, -foot), face, root),
          add(tip, face, end),
        ];
        index.push(front, back, last, front, last, back);
        continue;
      }
      const [base, left, right, last] = [
        add(stem, face, root),
        add(middle.clone().add(across), face, end),
        add(middle.clone().sub(across), face, root),
        add(tip, face, end),
      ];
      index.push(base, left, right, left, last, right, base, right, left, left, right, last);
    }
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  made.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  made.setIndex(index);
  return made;
}

const VARIANTS = 2;
const leaves = new Map<string, THREE.BufferGeometry>();

function leaf(age: number, variant: number, grade: GradeName) {
  const key = `${age}:${variant}:${grade}`;
  const known = leaves.get(key);
  if (known) return known;
  const made = grow(HABITS[age], 0x9a1 + age * 17 + variant * 131, GRADES[grade]);
  leaves.set(key, made);
  return made;
}

const BARK = new THREE.Color(0x9b8a74);
const SCAR = new THREE.Color(0x6b5a48);

function trunk(spot: (t: number) => Point, rings: number, sides: number) {
  const positions: number[] = [];
  const colours: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const [x, y, z] = spot(t);
    const notch = i % 2;
    const girth = 0.105 + 0.02 * (1 - t) + 0.085 * Math.exp(-t * 16) + 0.013 * notch;
    const colour = SCAR.clone().lerp(BARK, 0.25 + 0.75 * notch);
    for (let k = 0; k <= sides; k++) {
      const turn = (k / sides) * Math.PI * 2;
      const worn = 1 + 0.035 * Math.sin(turn * 3 + i * 0.7) + 0.02 * Math.sin(turn * 7 - i * 1.9);
      positions.push(x + Math.cos(turn) * girth * worn, y, z + Math.sin(turn) * girth * worn);
      const shade = 0.88 + 0.14 * Math.sin(turn * 5 + i * 2.3);
      colours.push(colour.r * shade, colour.g * shade, colour.b * shade);
    }
    if (i === rings) break;
    for (let k = 0; k < sides; k++) {
      const a = i * (sides + 1) + k;
      index.push(a, a + sides + 1, a + 1, a + 1, a + sides + 1, a + sides + 2);
    }
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  made.setIndex(index);
  made.computeVertexNormals();
  return made;
}

function scarred(spot: (t: number) => Point, rings: number, sides: number) {
  const rng = makeRng(rings * 31 + 7);
  const positions: number[] = [];
  const colours: number[] = [];
  const index: number[] = [];
  const row = (t: number, girth: number, colour: THREE.Color, torn: (turn: number) => number) => {
    const [x, y, z] = spot(Math.min(1, t));
    for (let k = 0; k <= sides; k++) {
      const turn = (k / sides) * Math.PI * 2;
      const worn = 1 + 0.03 * Math.sin(turn * 3 + 1) + 0.018 * Math.sin(turn * 8 + t * 90);
      positions.push(x + Math.cos(turn) * girth * worn, y + torn(turn), z + Math.sin(turn) * girth * worn);
      const shade = 0.86 + 0.13 * Math.sin(turn * 11 + t * 160) + 0.08 * Math.sin(turn * 4);
      colours.push(colour.r * shade, colour.g * shade, colour.b * shade);
    }
    return positions.length / 3 - sides - 1;
  };
  let foot = 0;
  for (let i = 0; i < rings; i++) {
    const head = (i + 1) / rings + (rng() - 0.5) * (0.34 / rings);
    const girth = 0.112 + 0.022 * (1 - foot) + 0.09 * Math.exp(-foot * 18);
    const [flare, tilt, phase] = [0.007 + rng() * 0.007, rng() * 0.012, rng() * 6];
    const torn = (turn: number) => Math.sin(turn + phase) * tilt + Math.sin(turn * 5 + phase) * 0.004;
    const tucked = (turn: number) => (i ? torn(turn) - 0.03 : 0);
    const [dark, light] = [
      SCAR.clone().multiplyScalar(0.8 + rng() * 0.2),
      BARK.clone().multiplyScalar(0.9 + rng() * 0.2),
    ];
    const at = (part: number) => foot + (head - foot) * part;
    const skin = [
      row(foot, girth - 0.003, dark, tucked),
      row(at(0.3), girth + flare * 0.3, light, torn),
      row(at(0.88), girth + flare, light, torn),
    ];
    const lip = [row(at(0.88), girth + flare, SCAR, torn), row(head, girth - 0.004, dark, torn)];
    for (const [low, high] of [
      [skin[0], skin[1]],
      [skin[1], skin[2]],
      [lip[0], lip[1]],
    ])
      for (let k = 0; k < sides; k++) index.push(low + k, high + k, low + k + 1, low + k + 1, high + k, high + k + 1);
    foot = head;
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  made.setIndex(index);
  made.computeVertexNormals();
  return made;
}

const PLACE: Point = [0, 0, 0];
const FULL: Point = [1, 1, 1];

export function palmTree(kit: StreetKit, rng: Rng, x: number, z: number, height: number) {
  const luck = repeated(rng);
  kit.at(x, 0, z, 0, () => onApproach(kit, (own, close) => grown(own, luck(), height, close)));
}

function repeated(rng: Rng): () => Rng {
  const rolls: number[] = [];
  return () => {
    let next = 0;
    return () => {
      rolls[next] ??= rng();
      return rolls[next++];
    };
  };
}

function grown(kit: StreetKit, rng: Rng, height: number, close: boolean) {
  const [x, z] = [0, 0];
  const near = within(kit, NEAR);
  const grade = close ? 'close' : kit.fine ? (near ? 'near' : 'far') : near ? 'plainNear' : 'plainFar';
  const { sides, rings, stubs, crown } = GRADES[grade];
  const lean = pickFloat(rng, -0.1, 0.1);
  const turn = rng() * 6;
  const spot = (t: number): Point => [
    x + lean * height * t * t,
    height * t,
    z + lean * 0.6 * height * t * t * Math.sin(turn),
  ];
  const stem = (close ? scarred : trunk)(spot, Math.round(height * rings), sides);
  kit.shape(stem, 'solid', 0xffffff, PLACE, FULL);
  stem.dispose();

  const [tx, ty, tz] = spot(1);
  for (let i = 0; i < stubs; i++) {
    const heading = i * 2.399;
    const low = ty - 0.34 + (i / stubs) * 0.38;
    const [cx, cz] = [Math.cos(heading), Math.sin(heading)];
    kit.rod(
      'trim',
      tinted(0x8d6f49, 0.8 + 0.3 * rng()),
      [tx + cx * 0.09, low - 0.1, tz + cz * 0.09],
      [tx + cx * 0.21, low + 0.1, tz + cz * 0.21],
      0.032
    );
  }
  for (const [age, count] of crown.entries()) {
    for (let i = 0; i < count; i++) {
      const heading = turn + age * 1.1 + ((i + pickFloat(rng, -0.22, 0.22)) / count) * Math.PI * 2;
      const size = pickFloat(rng, 0.86, 1.1);
      const drop = age * 0.045;
      kit.shape(
        leaf(age, i % VARIANTS, close ? 'near' : grade),
        'solid',
        tinted(0xffffff, pickFloat(rng, 0.84, 1.12)),
        [tx + Math.cos(heading) * 0.07, ty + 0.1 - drop, tz - Math.sin(heading) * 0.07],
        [size, size, size],
        [pickFloat(rng, -0.22, 0.22), heading, 0]
      );
    }
  }
  if (!close && grade !== 'near') return;
  for (let i = 0; i < 7; i++) {
    const heading = i * 0.9;
    const out = 0.16 + 0.05 * (i % 2);
    kit.ball(
      'trim',
      tinted(i % 3 ? 0x7f7a3c : 0x9a6b34, pickFloat(rng, 0.85, 1.1)),
      [tx + Math.cos(heading) * out, ty - 0.12 - 0.05 * (i % 2), tz + Math.sin(heading) * out],
      [0.075, 0.095, 0.075]
    );
  }
}
