import * as THREE from 'three';
import type { Steps } from './in-turns';
import { lathed } from './lathe';
import { MeshBatch } from './mesh-batch';
import { METAL, vaulted, WOOD } from './saloon-kit';
import { type StillLook, stillFigure } from './still-figure';
import { POSTER_COUNT } from './tube-art';
import {
  type Bend,
  bentDown,
  bentGlow,
  bentMaterial,
  bentPrints,
  TubeKit,
  type TubeLight,
  tubeLight,
} from './tube-light';
import type { StationLook } from './tube-look';
import { block } from './vehicle-kit';
import { every } from './vehicle-shell';

/** -z leads inwards. Heights are those before the bend, as if all of it were level. */
export const SHAFT = {
  floor: 0.17,
  mouth: -3.1,
  passage: -3.95,
  foot: -13.1,
  half: 1.9,
  spring: 1.67,
  opening: { half: 1.3, high: 2.2 },
  combs: { top: [-4.6, -5], foot: [-11.4, -11.8] },
  rails: { from: -4.35, to: -12.05, high: 0.92, middle: 0.27, outer: 1.17 },
  lanes: { down: 0.72, up: -0.72, half: 0.45 },
  rise: 3,
} as const;
const { floor: FLOOR, half: HALF, spring: SPRING, combs: COMBS, rails: RAILS, lanes: LANES } = SHAFT;
const SLOPE = Math.tan(Math.PI / 6);
export const SHAFT_BEND: Bend = { top: -5.6, foot: -5.6 - SHAFT.rise / SLOPE, slope: SLOPE, soft: 0.45 };
/** Metres per second along the level, not along the slope. */
export const BELT_SPEED = 2.1;

const FIRST = (COMBS.top[0] + COMBS.top[1]) / 2;
const WAY = FIRST - (COMBS.foot[0] + COMBS.foot[1]) / 2;
const STEPS = 20;
const RUN = WAY / STEPS;

export const shaftFloor = (z: number) => FLOOR - bentDown(SHAFT_BEND, z);

export function beltAt(x: number, z: number): number {
  if (z > COMBS.top[1] || z < COMBS.foot[0]) return 0;
  if (Math.abs(x - LANES.down) < LANES.half) return -1;
  return Math.abs(x - LANES.up) < LANES.half ? 1 : 0;
}

export const SHAFT_SOLIDS: readonly THREE.Box3[] = [
  block(-HALF, FLOOR - 0.5, SHAFT.mouth, HALF, FLOOR, COMBS.top[1]),
  block(-HALF, FLOOR - SHAFT.rise - 0.5, COMBS.foot[0], HALF, FLOOR - SHAFT.rise, SHAFT.foot),
  ...[1, -1].map((side) =>
    block(side * SHAFT.opening.half, FLOOR - 4, SHAFT.foot + 0.04, side * (HALF + 0.3), 0, SHAFT.foot - 0.3)
  ),
  ...[1, -1].map((side) => block(side * 0.7, FLOOR - 0.5, SHAFT.mouth, side * HALF, 4, SHAFT.passage)),
  ...every(RAILS.to, RAILS.from - 0.01, 0.35).flatMap((z) => {
    const end = Math.min(RAILS.from, z + 0.35);
    const [low, high] = [shaftFloor(z) - 0.3, shaftFloor(end) + RAILS.high];
    return [
      block(-RAILS.middle, low, z, RAILS.middle, high, end),
      ...[1, -1].map((side) => block(side * RAILS.outer, low, z, side * (HALF + 0.3), high + 1, end)),
    ];
  }),
  ...[1, -1].map((side) => block(side * (HALF - 0.04), FLOOR - 4, SHAFT.foot, side * (HALF + 0.3), 4, SHAFT.passage)),
];

const FRAME = { wide: 0.46, tall: 0.667 };
/** Low enough for the frames to clear the vault, which leans in from SPRING on. */
const HUNG = FLOOR + 1.42;
const PICTURE_GAP = 0.81;
const PICTURES = every(SHAFT.foot + 1.62, SHAFT.passage - 0.5, PICTURE_GAP);

const INK = 0x14120f;
const GLAZE = { ground: 'tile', gloss: 0.6 } as const;
const PLAIN = { ground: 'render', gloss: 0.1 } as const;

const CUTS = [
  SHAFT.foot,
  ...every(SHAFT_BEND.foot - SHAFT_BEND.soft, SHAFT_BEND.foot + SHAFT_BEND.soft + 0.01, 0.15),
  ...every(SHAFT_BEND.top - SHAFT_BEND.soft, SHAFT_BEND.top + SHAFT_BEND.soft + 0.01, 0.15),
  SHAFT.passage,
];

/** The bend moves corners only, so long things need a cut wherever it curves. */
function lengths(from: number, to: number, draw: (middle: number, long: number, z0: number, z1: number) => void) {
  for (let i = 1; i < CUTS.length; i++) {
    const [z0, z1] = [Math.max(to, CUTS[i - 1]), Math.min(from, CUTS[i])];
    if (z1 - z0 > 1e-4) draw((z0 + z1) / 2, z1 - z0, z0, z1);
  }
}

const onVault = (turn: number, inset = 0) =>
  [Math.cos(turn) * (HALF - inset), SPRING + Math.sin(turn) * (HALF - inset)] as const;
const arc = (low: number, high: number, steps: number) =>
  Array.from({ length: steps + 1 }, (_, i) => onVault(low + ((high - low) * i) / steps));

function vault(kit: TubeKit, { tile, dado, vault: plaster, rib }: StationLook, fine: boolean) {
  const round = fine ? 1 : 0.5;
  lengths(SHAFT.passage, SHAFT.foot, (_, __, z0, z1) => {
    const long = [z0, z1] as const;
    for (const side of [1, -1]) {
      const wall = (low: number, high: number, colour: number) =>
        vaulted(
          kit,
          [
            [side * HALF, low],
            [side * HALF, high],
          ],
          long,
          { colour, ...GLAZE }
        );
      wall(FLOOR - 0.06, FLOOR + 0.98, dado);
      wall(FLOOR + 0.98, FLOOR + 1.03, INK);
      wall(FLOOR + 1.03, SPRING, tile);
      const mirrored = (points: readonly (readonly [number, number])[]) =>
        points.map(([x, y]) => [side * x, y] as const);
      const band = (low: number, high: number, steps: number, colour: number) =>
        vaulted(kit, mirrored(arc(low, high, Math.ceil(steps * round))), long, { colour, ...GLAZE });
      band(0, 0.52, 6, tile);
      band(0.52, 0.585, 1, dado);
      band(0.585, 0.605, 1, INK);
    }
    vaulted(kit, arc(0.605, Math.PI - 0.605, Math.ceil(18 * round)), long, { colour: plaster, ...PLAIN });
  });
  for (const z of fine ? every(PICTURES[0] - PICTURE_GAP / 2, SHAFT.passage - 0.6, PICTURE_GAP * 2) : [])
    ribbed(kit, rib, z);
}

function ribbed(kit: TubeKit, colour: number, z: number) {
  const [out, thick, foot] = [HALF - 0.015, 0.045, FLOOR + RAILS.high];
  const iron = { gloss: 0.35 };
  kit.shape(new THREE.TorusGeometry(out, thick, 6, 30, Math.PI), colour, [0, SPRING, z], iron);
  for (const side of [1, -1]) {
    const leg = new THREE.CylinderGeometry(thick, thick, SPRING - foot, 6, 1, true).rotateY(Math.PI / 6);
    kit.shape(leg, colour, [side * out, (SPRING + foot) / 2, z], iron);
    kit.box([0.09, 0.05, 0.15], colour, [side * (HALF - 0.045), foot + 0.025, z], iron);
    kit.box([0.075, 0.04, 0.12], colour, [side * (HALF - 0.0375), foot + 0.07, z], iron);
  }
}

function arched<P extends THREE.Path>(way: P, half: number, spring: number): P {
  way.moveTo(-half, FLOOR - 0.02);
  way.lineTo(half, FLOOR - 0.02);
  way.lineTo(half, spring);
  way.absarc(0, spring, half, 0, Math.PI, false);
  return way;
}

function passage(kit: TubeKit, { tile, dado }: StationLook) {
  const [half, spring, middle, long] = [0.66, 1.75, (SHAFT.mouth + SHAFT.passage) / 2, SHAFT.mouth - SHAFT.passage];
  const span = [SHAFT.passage, SHAFT.mouth] as const;
  for (const side of [1, -1])
    for (const [low, high, colour] of [
      [FLOOR, 1.33, dado],
      [1.33, 1.38, INK],
      [1.38, spring, tile],
    ])
      vaulted(
        kit,
        [
          [side * half, low],
          [side * half, high],
        ],
        span,
        { colour, ...GLAZE }
      );
  const over = Array.from({ length: 29 }, (_, i) => {
    const turn = (i * Math.PI) / 28;
    return [Math.cos(turn) * half, spring + Math.sin(turn) * half] as const;
  });
  vaulted(kit, over, span, { colour: tile, ...GLAZE });
  const wall = arched(new THREE.Shape(), HALF, SPRING);
  wall.holes.push(arched(new THREE.Path(), half, spring));
  kit.shape(new THREE.ShapeGeometry(wall, 16), tile, [0, 0, SHAFT.passage], GLAZE);
  kit.shape(new THREE.TorusGeometry(half + 0.035, 0.045, 8, 24, Math.PI), dado, [0, spring, SHAFT.passage - 0.01], {
    gloss: 0.7,
  });
  for (const side of [1, -1])
    kit.box([0.09, spring - FLOOR, 0.09], dado, [side * (half + 0.035), (spring + FLOOR) / 2, SHAFT.passage - 0.01], {
      gloss: 0.7,
    });
  kit.box([half * 2, 0.02, long], 0x6b655a, [0, FLOOR - 0.01, middle], { gloss: 0.4 });
}

function streetDoors(kit: TubeKit, { foot, metal, panel }: StationLook) {
  const [half, spring] = [0.66, 1.75];
  const z = SHAFT.mouth - 0.03;
  const high = 1.98;
  const about = new THREE.ShapeGeometry(arched(new THREE.Shape(), half, spring), 16).rotateY(Math.PI);
  kit.shape(about, foot, [0, 0, z], { gloss: 0.5 });
  kit.box([half * 2, 0.06, 0.07], metal, [0, FLOOR + high + 0.03, z - 0.03], METAL);
  for (const side of [1, -1]) {
    const x = side * (half / 2);
    const leaf = half - 0.02;
    kit.box([leaf, high, 0.05], panel.colour, [x, FLOOR + high / 2, z - 0.03], panel);
    kit.glow(new THREE.PlaneGeometry(leaf - 0.2, 0.86).rotateY(Math.PI), 0xf3efe2, 0.95, [x, FLOOR + 1.4, z - 0.057]);
    for (const y of [0.95, 1.85]) kit.box([leaf - 0.14, 0.035, 0.03], metal, [x, FLOOR + y, z - 0.06], METAL);
    for (const edge of [1, -1])
      kit.box([0.035, 0.93, 0.03], metal, [x + edge * (leaf / 2 - 0.085), FLOOR + 1.4, z - 0.06], METAL);
    kit.box([leaf - 0.1, 0.045, 0.03], metal, [x, FLOOR + 0.84, z - 0.11], METAL);
    kit.box([leaf - 0.06, 0.2, 0.012], metal, [x, FLOOR + 0.13, z - 0.06], METAL);
  }
}

function lobby(kit: TubeKit, { tile, dado }: StationLook) {
  const { half, high } = SHAFT.opening;
  const wall = arched(new THREE.Shape(), HALF, SPRING);
  const [low, top] = [FLOOR - 0.02, FLOOR + high];
  wall.holes.push(
    new THREE.Path(
      [
        [-half, low],
        [half, low],
        [half, top],
        [-half, top],
      ].map(([x, y]) => new THREE.Vector2(x, y))
    )
  );
  kit.shape(new THREE.ShapeGeometry(wall, 16), tile, [0, 0, SHAFT.foot], GLAZE);
  for (const side of [1, -1]) {
    const wide = HALF - half - 0.06;
    const at = side * (half + 0.06 + wide / 2);
    kit.shape(new THREE.PlaneGeometry(wide, 1), dado, [at, FLOOR + 0.5, SHAFT.foot + 0.006], GLAZE);
    kit.shape(new THREE.PlaneGeometry(wide, 0.05), INK, [at, FLOOR + 1.005, SHAFT.foot + 0.007], GLAZE);
  }
  lengths(COMBS.top[1], COMBS.foot[0], (_, __, z0, z1) =>
    vaulted(
      kit,
      [
        [-HALF, FLOOR - 0.3],
        [HALF, FLOOR - 0.3],
      ],
      [z0, z1],
      { colour: 0x0d0b0a, gloss: 0 }
    )
  );
}

function floors(kit: TubeKit) {
  const slab = 0.304;
  for (const [from, to] of [
    [SHAFT.mouth, COMBS.top[0]],
    [COMBS.foot[1], SHAFT.foot],
  ]) {
    kit.shape(new THREE.PlaneGeometry(HALF * 2, from - to).rotateX(-Math.PI / 2), 0x15120f, [
      0,
      FLOOR - 0.003,
      (from + to) / 2,
    ]);
    const half = from === SHAFT.mouth ? 0.66 : HALF;
    for (let k = 0; k * slab < from - to; k++) {
      const [z1, z0] = [from - k * slab, Math.max(to, from - (k + 1) * slab)];
      const wide = z1 > SHAFT.passage ? half : HALF;
      for (let x = -wide; x < wide - 0.01; x += slab) {
        const across = Math.min(slab, wide - x);
        const tile = new THREE.PlaneGeometry(across - 0.005, z1 - z0 - 0.005).rotateX(-Math.PI / 2);
        const odd = (k + Math.round((x + wide) / slab)) % 2;
        kit.shape(tile, odd ? 0x2d2a27 : 0x9a9080, [x + across / 2, FLOOR + 0.001, (z0 + z1) / 2], { gloss: 0.62 });
      }
    }
  }
  for (const [near, far] of [COMBS.top, COMBS.foot])
    for (const lane of [LANES.down, LANES.up]) {
      const [middle, deep] = [(near + far) / 2, near - far];
      kit.box([LANES.half * 2, 0.02, deep], 0x8f9296, [lane, FLOOR + 0.004, middle], { ground: 'tread', gloss: 0.6 });
      for (const z of [near, far])
        kit.box([LANES.half * 2, 0.022, 0.035], 0xc79a22, [lane, FLOOR + 0.0045, z], { gloss: 0.3 });
    }
}

function balustrade(
  kit: TubeKit,
  { panel, cap, metal }: StationLook,
  [x0, x1]: readonly [number, number],
  lanes: readonly number[],
  fine: boolean
) {
  const { from, to, high } = RAILS;
  const [middle, wide] = [(x0 + x1) / 2, Math.abs(x1 - x0)];
  const top = FLOOR + high;
  lengths(from, to, (z, long) => {
    kit.box([wide, 0.045, long], cap.colour, [middle, top - 0.0225, z], cap);
    for (const face of lanes) {
      const x = middle + face * (wide / 2 - 0.012);
      kit.box([0.024, high - 0.05, long], panel.colour, [x, FLOOR + (high - 0.05) / 2, z], panel);
      kit.box([0.03, 0.16, long], 0x8f8470, [x, FLOOR + 0.03, z], METAL);
      kit.box([0.036, 0.022, long], metal, [x, FLOOR + 0.13, z], METAL);
      if (fine) kit.box([0.036, 0.022, long], metal, [x, top - 0.13, z], METAL);
      kit.box([0.075, 0.034, long], 0x131314, [x - face * 0.015, top + 0.017, z], { gloss: 0.55 });
    }
  });
  for (const face of lanes) {
    const x = middle + face * (wide / 2 - 0.027);
    for (const [z, way] of [
      [from, 1],
      [to, -1],
    ]) {
      kit.shape(
        new THREE.TorusGeometry(0.17, 0.034, 6, 12, Math.PI).rotateZ(-Math.PI / 2).rotateY((way * -Math.PI) / 2),
        0x131314,
        [x, top - 0.153, z],
        { gloss: 0.55 }
      );
    }
  }
  for (const [z, way] of [
    [from, 1],
    [to, -1],
  ]) {
    const newel = new THREE.CylinderGeometry(0.17, 0.17, wide - 0.03, 14, 1, false, -Math.PI / 2, Math.PI)
      .rotateZ(Math.PI / 2)
      .rotateX(way > 0 ? 0 : Math.PI);
    kit.shape(newel, panel.colour, [middle, top - 0.17, z], panel);
    kit.box([wide - 0.03, high - 0.3, 0.024], panel.colour, [middle, FLOOR + (high - 0.3) / 2, z + way * 0.01], panel);
  }
}

/** High enough not to hide the sign over the platform from the top of the escalators. */
const PENDANT = 3.27;
const UPLIGHTS = { gap: 2.05, first: -5.1, last: -11.25, y: FLOOR + RAILS.high + 0.46 };
const lampRow = (x: number) => ({
  at: [x, UPLIGHTS.y] as const,
  gap: UPLIGHTS.gap,
  first: UPLIGHTS.first,
  span: [UPLIGHTS.last - 0.1, UPLIGHTS.first] as const,
  colour: 0xffd9a2,
});

function cup(fine: boolean): THREE.BufferGeometry {
  const shade = lathed(
    [
      [0.045, -0.055],
      [0.066, -0.028],
      [0.082, 0.01],
      [0.096, 0.07],
      [0.09, 0.12],
    ],
    fine ? 18 : 10
  );
  const { position } = shade.attributes;
  const hue = new THREE.Color();
  const [thick, thin] = [new THREE.Color(0xa8632c), new THREE.Color(0xffdfae)];
  const colours = Array.from({ length: position.count }, (_, i) => {
    const up = THREE.MathUtils.smoothstep(position.getY(i), -0.06, 0.09);
    return hue
      .lerpColors(thick, thin, up)
      .multiplyScalar(0.62 + 0.85 * up)
      .toArray();
  });
  return shade.setAttribute('color', new THREE.Float32BufferAttribute(colours.flat(), 3));
}

function uplighter(kit: TubeKit, metal: number, x: number, z: number, fine: boolean) {
  const foot = FLOOR + RAILS.high;
  kit.shape(new THREE.CylinderGeometry(0.018, 0.036, 0.3, 10), metal, [x, foot + 0.15, z], METAL);
  kit.shape(new THREE.CylinderGeometry(0.07, 0.05, 0.03, 16), metal, [x, foot + 0.31, z], METAL);
  kit.glow(cup(fine), 0xffffff, 1, [x, foot + 0.38, z]);
  kit.glow(new THREE.CircleGeometry(0.089, 16).rotateX(-Math.PI / 2), 0xfff1d2, 2.2, [x, foot + 0.495, z]);
}

function light(): TubeLight {
  const middle = lampRow(0);
  return tubeLight(
    [
      { ...middle, span: [middle.span[0], SHAFT.mouth], power: 1.5, reach: 1.1 },
      { ...lampRow(1.55), power: 1.15, reach: 0.95 },
      { ...lampRow(-1.55), power: 1.15, reach: 0.95 },
      { at: [0, PENDANT], gap: 90, first: -12.4, span: [-12.4, -12.4], colour: 0xffe2b4, power: 1.8, reach: 1.9 },
    ],
    0x40382c,
    [0, SPRING, HALF]
  );
}

function posters(): THREE.BufferGeometry {
  const sheets = new MeshBatch();
  const white = new THREE.Color(1, 1, 1);
  let which = 1;
  for (const side of [1, -1])
    for (const z of PICTURES) {
      const place = new THREE.Matrix4()
        .makeRotationY((-side * Math.PI) / 2)
        .setPosition(side * (HALF - 0.026), HUNG, z);
      const part = which++ % POSTER_COUNT;
      sheets.add(new THREE.PlaneGeometry(FRAME.wide, FRAME.tall), place, white, [
        part / POSTER_COUNT,
        0,
        (part + 1) / POSTER_COUNT,
        1,
      ]);
    }
  return sheets.geometry();
}

const plate = () => new THREE.PlaneGeometry(1.75, 0.301).translate(0, FLOOR + 2.62, SHAFT.foot + 0.05);

const CLIMBERS: readonly { look: StillLook; hand: number; at: number }[] = [
  {
    look: {
      skin: 0x9a6648,
      hair: 0x1d1714,
      hairstyle: 'crop',
      cut: 'coat',
      coat: 0x5a4a34,
      legs: 0x26272c,
      shoes: 0x14110f,
      shirt: 0xe9e2d2,
      hat: { kind: 'bowler', colour: 0x17171a },
    },
    hand: 1.02,
    at: 5,
  },
  {
    look: {
      skin: 0xe0ac86,
      hair: 0x6e4526,
      hairstyle: 'bob',
      cut: 'coat',
      coat: 0x8a2f35,
      legs: 0x2a2126,
      shoes: 0x2a1712,
      shirt: 0xf0e8d8,
    },
    hand: 1.0,
    at: 13,
  },
];

function climber(look: StillLook, hand: number): THREE.BufferGeometry {
  const kit = new TubeKit();
  const { body, head } = stillFigure(
    look,
    {
      hips: 0.93,
      feet: [
        [0.11, 0.08, 0.02],
        [-0.11, 0.08, -0.02],
      ],
      hands: [
        [0.24, 0.8, 0.05],
        [-0.31, hand, 0.14],
      ],
    },
    'far'
  );
  for (const part of [body, ...head]) kit.painted(part, { ground: 'cloth', gloss: 0.06 });
  return kit.geometries()[0];
}

function step(): THREE.BufferGeometry {
  const kit = new TubeKit(false);
  const wide = LANES.half * 2 - 0.015;
  const tread = { ground: 'tread', gloss: 0.5 } as const;
  kit.box([wide, 0.024, RUN], 0xa4a7ab, [0, -0.013, 0], tread);
  kit.box([wide, 0.26, 0.018], 0x74777c, [0, -0.13, -RUN / 2 + 0.01], tread);
  kit.box([wide, 0.026, 0.024], 0xc79a22, [0, -0.0125, -RUN / 2 + 0.013], { gloss: 0.3 });
  for (const side of [1, -1])
    kit.box([0.022, 0.026, RUN], 0xc79a22, [side * (wide / 2 - 0.012), -0.0125, 0], { gloss: 0.3 });
  return kit.geometries()[0];
}

export interface ShaftShapes {
  solid: THREE.BufferGeometry;
  shining: THREE.BufferGeometry;
  posters: THREE.BufferGeometry;
  plate: THREE.BufferGeometry;
  step: THREE.BufferGeometry;
  climbers: THREE.BufferGeometry[];
}
const built = new Map<string, ShaftShapes>();

export function* shaftShapes(look: StationLook, fine: boolean): Steps<ShaftShapes> {
  const { metal } = look;
  const id = `${look.key} ${fine}`;
  const known = built.get(id);
  if (known) return known;
  const kit = new TubeKit(fine);
  vault(kit, look, fine);
  yield;
  passage(kit, look);
  if (!look.london) streetDoors(kit, look);
  lobby(kit, look);
  floors(kit);
  yield;
  balustrade(kit, look, [-RAILS.middle, RAILS.middle], [1, -1], fine);
  yield;
  for (const side of [1, -1]) balustrade(kit, look, [side * RAILS.outer, side * HALF], [-side], fine);
  yield;
  for (const x of [0, 1.55, -1.55])
    for (const z of every(UPLIGHTS.last, UPLIGHTS.first + 0.1, UPLIGHTS.gap)) uplighter(kit, metal, x, z, fine);
  for (const side of [1, -1])
    for (const z of PICTURES)
      kit.box([0.022, FRAME.tall + 0.05, FRAME.wide + 0.05], metal, [side * (HALF - 0.013), HUNG, z], METAL);
  kit.box([1.83, 0.36, 0.04], 0x5b4228, [0, FLOOR + 2.62, SHAFT.foot + 0.025], WOOD);
  const crown = SPRING + HALF;
  kit.shape(
    new THREE.CylinderGeometry(0.012, 0.012, crown - PENDANT, 8),
    metal,
    [0, (crown + PENDANT) / 2, -12.4],
    METAL
  );
  kit.shape(new THREE.CylinderGeometry(0.05, 0.085, 0.05, 16), metal, [0, PENDANT + 0.13, -12.4], METAL);
  kit.glow(new THREE.SphereGeometry(0.12, 14, 9), 0xffe6bd, 1.7, [0, PENDANT, -12.4]);
  const [solid, shining] = kit.geometries();
  yield;
  const climbers: THREE.BufferGeometry[] = [];
  const { people } = look;
  for (const [i, { look: londoner, hand }] of CLIMBERS.entries()) {
    climbers.push(climber(people?.[(i + 3) % people.length] ?? londoner, hand));
    yield;
  }
  const made = { solid, shining, posters: posters(), plate: plate(), step: step(), climbers };
  built.set(id, made);
  return made;
}

export interface Shaft {
  parts: THREE.Mesh[];
  run: (now: number) => void;
  /** `goingUp` is the player: the other riders take the other lane, for they are not solid. */
  meet: (goingUp: boolean) => void;
}

export function createShaft(shapes: ShaftShapes, look: StationLook): Shaft {
  const { solid, shining, posters: pictures, plate: sign, step: tread, climbers } = shapes;
  const lit = light();
  const stuff = bentMaterial(lit, SHAFT_BEND);
  const walls = new THREE.Mesh(solid, stuff);
  walls.onBeforeRender = (_, __, camera) => {
    const eye = walls.worldToLocal(lit.eye.value.setFromMatrixPosition(camera.matrixWorld));
    eye.y += bentDown(SHAFT_BEND, eye.z);
  };
  const steps = new THREE.InstancedMesh(tread, stuff, STEPS * 2);
  const riders = climbers.map((figure) => new THREE.InstancedMesh(figure, stuff, 1));
  const parts: THREE.Mesh[] = [
    walls,
    steps,
    ...riders,
    new THREE.Mesh(shining, bentGlow(SHAFT_BEND)),
    new THREE.Mesh(pictures, bentPrints(look.pictures(), lit, 0.35, SHAFT_BEND)),
    new THREE.Mesh(sign, bentPrints(look.direction(), lit, 0.8, SHAFT_BEND)),
  ];
  // The bend is only known to the graphics card.
  for (const part of parts) part.frustumCulled = false;
  const place = new THREE.Matrix4();
  let down = false;
  return {
    parts,
    meet(goingUp) {
      down = goingUp;
    },
    run(now) {
      const gone = ((now / 1000) * BELT_SPEED) % WAY;
      for (let i = 0; i < STEPS; i++) {
        const along = (i * RUN + gone) % WAY;
        steps.setMatrixAt(i, place.makeTranslation(LANES.down, FLOOR, FIRST - along));
        steps.setMatrixAt(STEPS + i, place.makeTranslation(LANES.up, FLOOR, FIRST - WAY + along));
      }
      steps.instanceMatrix.needsUpdate = true;
      for (const [i, rider] of riders.entries()) {
        const along = (CLIMBERS[i].at * RUN + gone) % WAY;
        if (down) place.makeRotationY(Math.PI).setPosition(LANES.down + 0.08, FLOOR, FIRST - along);
        else place.makeTranslation(LANES.up - 0.08, FLOOR, FIRST - WAY + along);
        rider.setMatrixAt(0, place);
        rider.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
