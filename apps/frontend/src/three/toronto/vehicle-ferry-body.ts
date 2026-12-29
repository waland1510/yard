import * as THREE from 'three';
import type { Finish, ShowKit } from '../panem-vehicles';
import type { Point } from '../street-kit';
import { leaningRaccoon, sternGoose } from './vehicle-critters';
import {
  BULWARK,
  CUPOLA,
  DECK,
  DECK_BENCH,
  DOWN,
  END_WALLS,
  FUNNEL,
  GAP,
  HOUSE,
  halfWidth,
  hullAt,
  LANDING,
  LIGHT,
  LINTEL,
  LONG,
  liftAt,
  panesOn,
  reachAt,
  type Span,
  STAIR,
  sheer,
  treadAt,
  UPPER,
} from './vehicle-ferry-plan';
import { placed } from './vehicle-prints';

const WHITE = 0xf6f3ea;
const GREEN = 0x1f5b45;
const BOOT = 0x7a2a24;
const PLANKS = [0x9b7a52, 0x8c6c47, 0xa5845b, 0x93724d];
const VARNISH = 0xa9713d;
const DARK = 0x20262a;
const GLASS = 0x22333d;
const BUFF = 0xe9c873;
const ORANGE = 0xe8622c;
const BRASS = 0xc79a4b;

const SIDES = [-1, 1] as const;
const middle = ([from, to]: Span) => (from + to) / 2;
const long = ([from, to]: Span) => to - from;
const plank = (i: number) => PLANKS[(i * 7) % PLANKS.length];
const plain = (kit: ShowKit, finish: Finish, colour: number, size: Point, at: Point) =>
  kit.box(finish, colour, size, at, undefined, 0);

function stations(fine: boolean) {
  const steps = fine ? 26 : 11;
  const even = Array.from({ length: steps + 1 }, (_, i) => Math.sin((i / steps - 0.5) * Math.PI));
  const cuts = GAP.map((z) => z / reachAt(1));
  const near = 0.03;
  return [...even.filter((at) => cuts.every((cut) => Math.abs(at - cut) > near)), ...cuts].sort((a, b) => a - b);
}

const inGap = (side: number, from: number, to: number) => {
  const z = ((from + to) / 2) * reachAt(1);
  return side > 0 && z > GAP[0] && z < GAP[1];
};

function plated(
  kit: ShowKit,
  colour: number,
  heights: readonly number[],
  { lift = 0, finish = 'lacquer' }: { lift?: number; finish?: 'lacquer' | 'satin' } = {}
) {
  const along = stations(kit.fine);
  const position: number[] = [];
  const index: number[] = [];
  for (const side of SIDES) {
    const base = position.length / 3;
    for (const y of heights) {
      const up = liftAt(y);
      for (const share of along) {
        const z = share * reachAt(up);
        position.push(side * (halfWidth(share, up) + lift), y + sheer(z) * up, z * (1 + lift / LONG));
      }
    }
    for (let r = 0; r < heights.length - 1; r++) {
      for (let i = 0; i < along.length - 1; i++) {
        if (heights[r] >= LANDING.y - 0.05 && inGap(side, along[i], along[i + 1])) continue;
        const a = base + r * along.length + i;
        const [b, c, d] = [a + 1, a + along.length, a + along.length + 1];
        index.push(...(side > 0 ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
      }
    }
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  made.setIndex(index);
  made.computeVertexNormals();
  kit.put(finish, colour, made);
}

function cap(kit: ShowKit) {
  const along = stations(kit.fine);
  const position: number[] = [];
  const index: number[] = [];
  for (const side of SIDES) {
    const base = position.length / 3;
    for (const share of along) {
      const z = share * reachAt(1);
      for (const off of [-0.055, 0.03])
        position.push(side * Math.max(0, halfWidth(share, 1) + off), BULWARK + 0.045 + sheer(z), z * (1 + off / LONG));
    }
    for (let i = 0; i < along.length - 1; i++) {
      if (inGap(side, along[i], along[i + 1])) continue;
      const a = base + i * 2;
      index.push(...(side > 0 ? [a, a + 2, a + 1, a + 1, a + 2, a + 3] : [a, a + 1, a + 2, a + 1, a + 3, a + 2]));
    }
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  made.setIndex(index);
  made.computeVertexNormals();
  kit.put('lacquer', GREEN, made);
}

function boards(kit: ShowKit) {
  const wide = kit.fine ? 0.118 : 0.34;
  const up = liftAt(DECK);
  const most = halfWidth(0, up);
  const endOf = (x: number) => {
    const share = Math.min(1, Math.abs(x) / most);
    return reachAt(up) * (1 - share ** (1 / 0.62)) ** (1 / (2.6 + up * 1.4));
  };
  const half = Math.floor(most / wide);
  for (let i = -half; i <= half; i++) {
    const [x0, x1] = [(i - 0.5) * wide + 0.004, (i + 0.5) * wide - 0.004];
    const ends = [x0, x1].map((x) => Math.max(HOUSE.end - 0.1, endOf(Math.min(most, Math.abs(x)) * Math.sign(x))));
    for (const end of SIDES) {
      const near = end * (HOUSE.end - 0.1);
      const made = new THREE.BufferGeometry();
      const corners = [
        [x0, near],
        [x1, near],
        [x1, end * ends[1]],
        [x0, end * ends[0]],
      ];
      made.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(
          corners.flatMap(([x, z]) => [x, DECK, z]),
          3
        )
      );
      made.setIndex(end > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]);
      made.computeVertexNormals();
      kit.put('satin', plank(i + half), made);
    }
  }
  const cuts = kit.fine ? 12 : 6;
  const board = Array.from({ length: cuts + 1 }, (_, i) => (i / cuts - 0.5) * (HOUSE.end * 2 - 0.1));
  const line = SIDES.flatMap((side) => board.map((z) => new THREE.Vector2(side * (hullAt(z, DECK) - 0.03), side * z)));
  kit.put('satin', DARK, new THREE.ShapeGeometry(new THREE.Shape(line)).rotateX(-Math.PI / 2), [0, DECK - 0.03, 0]);
}

function hull(kit: ShowKit) {
  plated(kit, BOOT, [-0.35, 0.12], { finish: 'satin' });
  plated(kit, WHITE, kit.fine ? [0.12, 0.5, 0.8, 0.97, BULWARK] : [0.12, 0.97, BULWARK]);
  plated(kit, GREEN, [0.7, 0.86], { lift: 0.02 });
  plated(kit, GREEN, [0.99, BULWARK + 0.045], { lift: 0.03 });
  cap(kit);
  boards(kit);
  for (const end of SIDES) {
    kit.rod('lacquer', GREEN, [0, 0.1, end * LONG * 0.965], [0, 1.4, end * LONG * 1.012], 0.05);
    for (const x of kit.fine ? [-0.5, 0.5] : [0])
      kit.ball('satin', DARK, [x, 0.42, end * (LONG - 0.03 - x * x * 0.55)], [0.17, 0.2, 0.12]);
  }
}

function lowRails(kit: ShowKit) {
  const at = (side: number, z: number, y: number): Point => [side * hullAt(z, BULWARK), y + sheer(z), z];
  const [foot, top] = [BULWARK + 0.04, 1.5];
  const spots: Record<1 | -1, readonly (readonly [side: number, z: number])[]> = {
    1: [
      [-1, HOUSE.end],
      [-1, 3.1],
      [-1, 3.55],
      [-1, 3.85],
      [1, 3.85],
      [1, 3.55],
      [1, 3.1],
      [1, HOUSE.end],
    ],
    [-1]: [
      [-1, -HOUSE.end - 0.12],
      [-1, -3.1],
      [-1, -3.55],
      [-1, -3.85],
      [1, -3.85],
      [1, GAP[0]],
    ],
  };
  for (const end of SIDES) {
    const line = spots[end];
    for (const y of kit.fine ? [top, (foot + top) / 2 + 0.03] : [top])
      kit.tube(
        'satin',
        y === top ? GREEN : WHITE,
        line.map(([side, z]) => at(side, z, y)),
        y === top ? 0.027 : 0.012
      );
    for (const [side, z] of kit.fine ? line : line.filter((_, i) => i % 2))
      kit.rod('satin', WHITE, at(side, z, foot - 0.03), at(side, z, top), 0.019);
  }
}

const LEAF = 0.045;

function house(kit: ShowKit) {
  const { half, end } = HOUSE;
  const [low, high] = LIGHT;
  const foot = DECK - 0.06;
  const wall = (span: Span, from: number, to: number, face: (across: number) => Point, along: 'x' | 'z') => {
    const [wide, tall] = [long(span), to - from];
    const [x, , z] = face(middle(span));
    plain(kit, 'lacquer', WHITE, along === 'z' ? [LEAF, tall, wide] : [wide, tall, LEAF], [x, from + tall / 2, z]);
  };
  const framed = (pane: Span, face: (across: number, out: number) => Point, along: 'x' | 'z') => {
    if (!kit.fine) return;
    const [wide, tall, thick] = [long(pane), high - low, 0.035];
    const size = (w: number, h: number): Point => (along === 'z' ? [thick, h, w] : [w, h, thick]);
    for (const y of [low, high]) {
      const [x, , z] = face(middle(pane), 0.012);
      plain(kit, 'lacquer', GREEN, size(wide + 0.06, 0.035), [x, y, z]);
    }
    for (const at of pane) {
      const [x, , z] = face(at, 0.012);
      plain(kit, 'lacquer', GREEN, size(0.035, tall), [x, middle(LIGHT), z]);
    }
  };
  for (const side of SIDES) {
    const face = (z: number, out = 0): Point => [side * (half - LEAF / 2 + out), 0, z];
    const whole: Span = [-end, end];
    wall(whole, foot, low, face, 'z');
    wall(whole, high, UPPER.y - 0.04, face, 'z');
    const panes = panesOn(side);
    let from = -end;
    for (const pane of panes) {
      wall([from, pane[0]], low, high, face, 'z');
      framed(pane, face, 'z');
      from = pane[1];
    }
    wall([from, end], low, high, face, 'z');
    plain(kit, 'lacquer', GREEN, [0.03, 0.05, end * 2 + 0.05], [side * (half + 0.012), 1.17, 0]);
  }
  for (const { end: way, door, panes, from } of END_WALLS) {
    const face = (x: number, out = 0): Point => [x, 0, way * (end - LEAF / 2 + out)];
    const holes = [door, ...panes].sort((a, b) => a[0] - b[0]);
    let at = from;
    for (const hole of holes) {
      wall([at, hole[0]], foot, UPPER.under, face, 'x');
      if (hole === door) wall(hole, LINTEL, UPPER.under, face, 'x');
      if (hole !== door) {
        wall(hole, foot, low, face, 'x');
        wall(hole, high, UPPER.under, face, 'x');
        framed(hole, face, 'x');
      } else if (kit.fine) {
        for (const x of door)
          kit.box(
            'lacquer',
            GREEN,
            [0.05, UPPER.under - DECK, 0.075],
            [x, (UPPER.under + DECK) / 2, way * (end - LEAF / 2)]
          );
        plain(kit, 'metal', BRASS, [long(door), 0.012, 0.09], [middle(door), DECK + 0.006, way * (end - 0.02)]);
      }
      at = hole[1];
    }
    wall([at, half], foot, UPPER.under, face, 'x');
  }
  if (!kit.fine) return;
  for (const [x, z] of [
    [-1, 1],
    [1, 1],
    [1, -1],
    [-1, -1],
  ])
    kit.rod(
      'lacquer',
      GREEN,
      [x * (half - 0.01), foot, z * (end - 0.01)],
      [x * (half - 0.01), UPPER.under, z * (end - 0.01)],
      0.035
    );
  for (const x of SIDES) kit.rod('satin', GREEN, [x * 1.1, DECK, 2.95], [x * 1.1, UPPER.under, 2.95], 0.03);
}

function upperDeck(kit: ShowKit) {
  const { y, half, fore, under } = UPPER;
  const [well] = STAIR.x.slice(1);
  const aft = -HOUSE.end;
  const tall = y - under - 0.012;
  const slab = ([x0, x1]: Span, [z0, z1]: Span) => {
    plain(kit, 'lacquer', WHITE, [x1 - x0, tall, z1 - z0], [(x0 + x1) / 2, under + tall / 2, (z0 + z1) / 2]);
  };
  slab([-half, half], [STAIR.top, fore]);
  slab([well, half], [aft, STAIR.top]);
  slab([-half, STAIR.x[0]], [aft, STAIR.top]);

  const edge = (x: number, z: number, w: number, d: number) =>
    kit.box('lacquer', GREEN, [w, 0.06, d], [x, y - 0.035, z], undefined, kit.fine ? 0.012 : 0);
  for (const side of SIDES) edge(side * (half + 0.004), (fore + aft) / 2, 0.03, fore - aft + 0.03);
  edge(0, fore + 0.004, half * 2, 0.03);
  edge((well + half) / 2, aft - 0.004, half - well, 0.03);

  const wide = kit.fine ? 0.121 : 0.536;
  const count = Math.round((half * 2 - 0.02) / wide);
  for (let i = 0; i < count; i++) {
    const [x0, x1] = [-half + 0.01 + i * wide, -half + 0.01 + (i + 1) * wide - 0.007];
    const inWell = x1 > STAIR.x[0] + 0.01 && x0 < well - 0.01;
    const from = inWell ? STAIR.top : aft;
    const board = new THREE.PlaneGeometry(x1 - x0, fore - from).rotateX(-Math.PI / 2);
    kit.put('satin', plank(i + 3), board, [(x0 + x1) / 2, y, (from + fore) / 2]);
  }
}

const RAIL = { x: UPPER.half - 0.05, fore: UPPER.fore - 0.06, aft: -HOUSE.end + 0.05 } as const;

function fence(kit: ShowKit, from: readonly [number, number], to: readonly [number, number]) {
  const { y, rail } = UPPER;
  const span = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const posts = Math.max(1, Math.round(span / (kit.fine ? 0.47 : 2.4)));
  const spot = (t: number, up: number): Point => [
    from[0] + (to[0] - from[0]) * t,
    y + up,
    from[1] + (to[1] - from[1]) * t,
  ];
  for (let k = 0; k <= posts; k++) kit.rod('satin', WHITE, spot(k / posts, 0), spot(k / posts, rail), 0.017);
  kit.rod('satin', GREEN, spot(0, rail), spot(1, rail), 0.032);
  for (const up of kit.fine ? [0.13, 0.33, 0.53, 0.73] : [0.45]) kit.thread(WHITE, spot(0, up), spot(1, up), 0.012);
}

function lifebelt(kit: ShowKit, at: Point, turn: Point, size = 1) {
  placed(
    kit,
    at,
    turn,
    (own) => {
      own.put('satin', ORANGE, new THREE.TorusGeometry(0.2, 0.055, own.fine ? 7 : 3, own.fine ? 20 : 8));
      if (!own.fine) return;
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2 + Math.PI / 4;
        own.box(
          'satin',
          WHITE,
          [0.07, 0.125, 0.125],
          [Math.sin(angle) * 0.2, Math.cos(angle) * 0.2, 0],
          [0, 0, -angle],
          0
        );
      }
    },
    size
  );
}

function railings(kit: ShowKit) {
  const { x, fore, aft } = RAIL;
  const well = STAIR.x[1];
  fence(kit, [x, aft], [x, fore]);
  fence(kit, [x, fore], [-x, fore]);
  fence(kit, [-x, fore], [-x, aft]);
  fence(kit, [well + 0.03, aft], [x, aft]);
  for (const side of SIDES)
    for (const z of kit.fine ? [-1.75, 1.75] : [1.75])
      lifebelt(kit, [side * (UPPER.half + 0.01), UPPER.y + 0.47, z], [0, Math.PI / 2, 0], 1.08);
}

function stair(kit: ShowKit) {
  const [x0, x1] = STAIR.x;
  const [at, wide] = [(x0 + x1) / 2, x1 - x0];
  const { foot, tread, treads, top } = STAIR;
  kit.box(
    'lacquer',
    WHITE,
    [0.03, UPPER.under - DECK + 0.02, top + HOUSE.end],
    [x1 + 0.015, (UPPER.under + DECK) / 2, (top - HOUSE.end) / 2]
  );
  for (let i = 1; i <= treads + 1; i++) {
    const [y, z] = [treadAt(i), foot + (i - 1) * tread];
    const rise = treadAt(1) - DECK;
    plain(kit, 'lacquer', WHITE, [wide, rise, 0.02], [at, y - rise / 2 - 0.02, z + 0.012]);
    if (i > treads) break;
    plain(kit, 'satin', plank(i), [wide, 0.034, tread + 0.02], [at, y - 0.017, z + tread / 2]);
    if (kit.fine) plain(kit, 'metal', BRASS, [wide, 0.012, 0.028], [at, y + 0.001, z + 0.004]);
  }
  const [low, high] = [treadAt(1) + 0.78, UPPER.y + 0.86];
  for (const x of [x0 + 0.035, x1 - 0.035]) {
    const rail: Point[] = [
      [x, low - 0.06, foot - 0.06],
      [x, low, foot + 0.04],
      [x, high, top + 0.02],
      [x, high, top + 0.2],
    ];
    kit.tube('metal', BRASS, rail, 0.018);
    if (kit.fine)
      for (const t of [0.12, 0.5, 0.88]) {
        const [y, z] = [low + (high - low) * t, foot + 0.04 + (top - foot) * t];
        kit.rod('metal', BRASS, [x, y, z], [x + Math.sign(x - at) * 0.05, y - 0.03, z], 0.009);
      }
  }
}

function cupola(kit: ShowKit, end: 1 | -1) {
  const { half, deep, sill, head, roof } = CUPOLA;
  const z = end * CUPOLA.z;
  const base = UPPER.y;
  const leaf = 0.035;
  for (const side of SIDES) {
    plain(kit, 'lacquer', WHITE, [leaf, sill - base, deep * 2], [side * (half - leaf / 2), (sill + base) / 2, z]);
    plain(kit, 'lacquer', WHITE, [half * 2, sill - base, leaf], [0, (sill + base) / 2, z + side * (deep - leaf / 2)]);
    if (kit.fine) {
      plain(kit, 'lacquer', GREEN, [0.05, 0.03, deep * 2 + 0.05], [side * (half - 0.01), sill, z]);
      plain(kit, 'lacquer', GREEN, [half * 2 + 0.05, 0.03, 0.05], [0, sill, z + side * (deep - 0.01)]);
    }
    for (const at of kit.fine ? [-1, 0, 1] : [-1, 1]) {
      const post: Point = [0.05, head - sill, 0.05];
      plain(kit, 'lacquer', WHITE, post, [at * (half - 0.025), (sill + head) / 2, z + side * (deep - 0.025)]);
      if (at === 0) plain(kit, 'lacquer', WHITE, post, [side * (half - 0.025), (sill + head) / 2, z]);
    }
  }
  plain(kit, 'lacquer', WHITE, [half * 2 + 0.02, 0.06, deep * 2 + 0.02], [0, head + 0.02, z]);
  kit.box('lacquer', GREEN, [half * 2 + 0.18, 0.07, deep * 2 + 0.18], [0, roof - 0.02, z], undefined, 0.028);
  const tip = 4.86;
  kit.rod('satin', DARK, [0, roof, z], [0, tip, z], 0.024, 0.014);
  kit.ball('glow', 0xffffff, [0, tip + 0.045, z], 0.055);
}

function funnel(kit: ShowKit) {
  const { wide, long: deep, top } = FUNNEL;
  const pipe = (radius: number, from: number, to: number, colour: number) =>
    kit.put(
      'lacquer',
      colour,
      new THREE.CylinderGeometry(radius, radius, to - from, kit.fine ? 22 : 10, 1, true),
      [0, (from + to) / 2, 0],
      [0, 0, 0],
      [1, 1, deep / wide]
    );
  pipe(wide - 0.005, UPPER.y, top - 0.02, BUFF);
  pipe(wide, 3.42, 3.64, GREEN);
  pipe(wide + 0.004, 3.78, top, DARK);
  pipe(wide - 0.02, top - 0.12, top, DARK);
  kit.put(
    'satin',
    0x0d0e10,
    new THREE.CircleGeometry(wide, kit.fine ? 22 : 10).rotateX(-Math.PI / 2),
    [0, top - 0.05, 0],
    [0, 0, 0],
    [1, 1, deep / wide]
  );
  if (!kit.fine) return;
  kit.put(
    'lacquer',
    GREEN,
    new THREE.CylinderGeometry(wide + 0.02, wide + 0.05, 0.08, 22, 1, true),
    [0, UPPER.y + 0.04, 0],
    [0, 0, 0],
    [1, 1, deep / wide]
  );
  kit.rod('metal', BRASS, [0, 3.02, deep + 0.06], [0, 3.5, deep + 0.06], 0.025, 0.02);
  kit.put('metal', BRASS, new THREE.CylinderGeometry(0.05, 0.028, 0.12, 10, 1, true), [0, 3.54, deep + 0.06]);
}

function deckBench(kit: ShowKit) {
  const [z, deep] = [middle(DECK_BENCH), long(DECK_BENCH)];
  const at = (x: number, y: number): Point => [x, UPPER.y + y, z];
  for (const side of SIDES) {
    const slats = kit.fine ? [0.11, 0.21, 0.31, 0.41] : [0.26];
    for (const x of slats) plain(kit, 'satin', VARNISH, [kit.fine ? 0.082 : 0.4, 0.026, deep], at(side * x, 0.43));
    for (const y of kit.fine ? [0.56, 0.68, 0.8] : [0.68])
      kit.box(
        'satin',
        VARNISH,
        [0.022, kit.fine ? 0.09 : 0.32, deep],
        at(side * (0.045 - (y - 0.56) * 0.09), y),
        [0, 0, side * 0.09],
        0
      );
  }
  for (const end of kit.fine ? [-0.42, 0, 0.42] : [0]) {
    plain(kit, 'satin', GREEN, [0.86, 0.035, 0.035], [0, UPPER.y + 0.4, z + end]);
    plain(kit, 'satin', GREEN, [0.03, 0.86, 0.03], [0, UPPER.y + 0.43, z + end]);
    for (const side of SIDES) plain(kit, 'satin', GREEN, [0.035, 0.4, 0.035], [side * 0.4, UPPER.y + 0.2, z + end]);
  }
}

function festoon(kit: ShowKit) {
  const top = 4.78;
  const bulbs = kit.fine ? 15 : 5;
  const spot = (t: number): Point => [0, top - Math.sin(t * Math.PI) * 0.17, (t - 0.5) * 2 * CUPOLA.z];
  for (let i = 0; i < bulbs - 1; i++) kit.thread(DARK, spot(i / (bulbs - 1)), spot((i + 1) / (bulbs - 1)), 0.008);
  for (let i = 1; i < bulbs - 1; i++) {
    const [x, y, z] = spot(i / (bulbs - 1));
    kit.put('glow', 0xffffff, new THREE.IcosahedronGeometry(0.04, 0), [x, y - 0.045, z]);
  }
}

function landing(kit: ShowKit) {
  const { x, z, y } = LANDING;
  const count = kit.fine ? 5 : 1;
  const wide = long(x) / count;
  for (let i = 0; i < count; i++)
    plain(kit, 'satin', plank(i + 1), [wide - 0.008, 0.04, long(z)], [x[0] + (i + 0.5) * wide, y - 0.02, middle(z)]);
  for (const at of z) plain(kit, 'lacquer', GREEN, [long(x), 0.1, 0.035], [middle(x), y - 0.055, at]);
  plain(kit, 'lacquer', GREEN, [0.035, 0.1, long(z)], [x[1], y - 0.055, middle(z)]);
  for (const at of [z[0] + 0.1, z[1] - 0.1]) {
    const heel = hullAt(at, 0.55);
    kit.rod('satin', GREEN, [heel, 0.5, at], [x[1] - 0.05, y - 0.07, at], 0.025);
  }
  plain(
    kit,
    'satin',
    plank(2),
    [long(DOWN.x) + 0.03, 0.035, long(DOWN.z)],
    [middle(DOWN.x), DOWN.y - 0.018, middle(DOWN.z)]
  );
  for (const [at, foot, top] of [
    [DOWN.x[0], DECK, DOWN.y - 0.03],
    [LANDING.x[0], DOWN.y, y - 0.03],
  ])
    plain(kit, 'lacquer', WHITE, [0.025, top - foot, long(DOWN.z)], [at + 0.012, (top + foot) / 2, middle(DOWN.z)]);
  plain(kit, 'lacquer', WHITE, [long(DOWN.x), DOWN.y - DECK, 0.025], [middle(DOWN.x), (DOWN.y + DECK) / 2, DOWN.z[1]]);
  if (!kit.fine) return;
  for (const [at, h] of [
    [DOWN.x[0], DOWN.y],
    [LANDING.x[0], y],
  ])
    plain(kit, 'metal', BRASS, [0.03, 0.012, long(DOWN.z)], [at + 0.006, h + 0.001, middle(DOWN.z)]);
}

function lookout(kit: ShowKit) {
  const { y } = UPPER;
  const z = UPPER.fore - 0.34;
  kit.box('satin', ORANGE, [0.52, 0.42, 0.36], [0.88, y + 0.23, z]);
  kit.box('satin', WHITE, [0.54, 0.04, 0.38], [0.88, y + 0.46, z], undefined, 0.012);
  kit.box('satin', 0x2f6f8f, [0.36, 0.28, 0.3], [0.9, y + 0.62, z + 0.01], undefined, 0.012);
  if (kit.fine) placed(kit, [0.9, y + 0.86, z + 0.18], [0, 0.18, 0], leaningRaccoon);
}

export function ferryBody(kit: ShowKit) {
  hull(kit);
  lowRails(kit);
  house(kit);
  stair(kit);
  upperDeck(kit);
  railings(kit);
  cupola(kit, 1);
  cupola(kit, -1);
  funnel(kit);
  deckBench(kit);
  festoon(kit);
  landing(kit);
  lookout(kit);
  placed(kit, [0.74, UPPER.y + UPPER.rail + 0.03, RAIL.aft], [0, 1.95, 0], sternGoose, 1.25);
  if (kit.fine) {
    placed(kit, [CUPOLA.half, CUPOLA.sill + 0.02, -CUPOLA.z], [0, Math.PI / 2, 0], leaningRaccoon, 0.86);
    lifebelt(kit, [-HOUSE.half - 0.04, 1.68, -2.05], [0, Math.PI / 2, 0]);
  }
}

export function ferryShut(kit: ShowKit) {
  for (const { end, door } of END_WALLS)
    plain(
      kit,
      'lacquer',
      GLASS,
      [long(door), UPPER.under - DECK, 0.02],
      [middle(door), (UPPER.under + DECK) / 2, end * (HOUSE.end - 0.05)]
    );
  const { half, deep, sill, head, z } = CUPOLA;
  plain(kit, 'lacquer', GLASS, [half * 2 - 0.06, head - sill, deep * 2 - 0.06], [0, (sill + head) / 2, z]);
}
