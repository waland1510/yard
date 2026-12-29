import * as THREE from 'three';
import type { Steps } from './in-turns';
import { type Carriage, furnished, type Interior, shapedAhead } from './interior';
import { patchesOn } from './material-patch';
import { hangers, TUBE_CAR, TUBE_HANGERS, TUBE_LEAF, TUBE_LIGHT, tubeCarriage, tubeWindows } from './room-tube';
import { between, METAL, type Span, strip, vaulted } from './saloon-kit';
import { doorLeaf } from './tube-door';
import { panesOf, type TubeGlass, tubeGlass } from './tube-glass';
import { TubeKit, type TubeLight, tubeLight, tubeMesh, tubePrints } from './tube-light';
import { PLATFORM } from './tube-platform';
import { tubePrintBook } from './tube-prints';
import type { Livery, TunnelStyle } from './tunnel';

const TUBE_LIVERY: Livery = { body: 0xa8221c, roof: 0x8d877b, trim: 0xd9c48c, doors: TUBE_LEAF };

const COUPLING = 0.62;
const LEAF_X = 0.075;

export interface TrainPlan {
  carriage: Carriage;
  livery: Livery;
  london: boolean;
  /** Along x, from the middle of the track to that of the car, so that its doors meet the platform. */
  aside: number;
  half: number;
  long: number;
  doors: readonly Span[];
  head: number;
  top: number;
}

export function trainOf({ carriage = tubeCarriage, livery, stripe, wall }: TunnelStyle): TrainPlan {
  const { bounds, gates = [] } = carriage.room;
  const beside = gates.filter(({ min, max }) => min.x + max.x > 0);
  const half = beside.length > 0 ? Math.max(...beside.map(({ max }) => max.x)) : bounds.max.x;
  const head = beside.length > 0 ? Math.min(...beside.map(({ max }) => max.y)) : 2;
  return {
    carriage,
    london: carriage === tubeCarriage,
    livery: livery ?? (carriage === tubeCarriage ? TUBE_LIVERY : plainLivery(stripe, wall)),
    aside: PLATFORM.edge - half,
    half: half - 0.03,
    long: bounds.max.z - bounds.min.z,
    doors: beside.map(({ min, max }): Span => [min.z, max.z]).sort(([a], [b]) => a - b),
    head,
    top: Math.max(bounds.max.y, head + 0.4),
  };
}

const plainLivery = (body: number, roof: number): Livery => ({
  body,
  roof,
  trim: 0xc9ccd0,
  doors: {
    inside: { colour: 0xb9bcc0, ground: 'steel', gloss: 0.6 },
    outside: { colour: body, gloss: 0.5 },
    frame: { colour: 0x8f9296, ...METAL },
    light: [0.95, 1.7],
  },
});

function skin(kit: TubeKit, { livery, half, long, doors, head, london }: TrainPlan) {
  const { body, roof, trim } = livery;
  const paint = { colour: body, gloss: 0.62 };
  const whole: Span = [-long / 2 - 0.05, long / 2 + 0.05];
  const [low, high] = london ? TUBE_LIGHT : [0.9, Math.max(head, 1.9)];
  for (const side of [1, -1]) {
    const flat = (y0: number, y1: number, along: Span, look = paint) =>
      strip(
        kit,
        side,
        [
          [half, y0],
          [half, y1],
        ],
        along,
        look
      );
    for (const along of between(whole, doors)) {
      flat(-0.32, low - 0.02, along);
      for (const y of [low - 0.05, 0.12])
        kit.box([0.012, 0.022, along[1] - along[0]], trim, [side * (half + 0.004), y, (along[0] + along[1]) / 2], {
          gloss: 0.5,
        });
    }
    if (london)
      for (const gap of between(
        whole,
        [...tubeWindows(), ...doors].sort(([a], [b]) => a - b)
      ))
        flat(low - 0.02, high, gap);
    flat(high, high + 0.12, whole);
    strip(
      kit,
      side,
      [
        [half, high + 0.12],
        [half - 0.07, high + 0.3],
      ],
      whole,
      paint
    );
    kit.box([0.1, 0.2, long + 0.1], 0x15120f, [side * (half - 0.06), -0.3, 0], { gloss: 0.2 });
    for (const [z0, z1] of doors)
      for (const z of [z0 - 0.02, z1 + 0.02])
        kit.box([0.06, high + 0.1, 0.04], trim, [side * (half - 0.005), (high + 0.1) / 2, z], { gloss: 0.5 });
  }
  const top = high + 0.3;
  const over = [
    [half - 0.07, top],
    [half - 0.25, top + 0.17],
    [half * 0.55, top + 0.3],
    [half * 0.28, top + 0.36],
    [0, top + 0.38],
  ] as const;
  const mirrored = over.slice(0, -1).map(([x, y]) => [-x, y] as const);
  mirrored.reverse();
  vaulted(kit, [...over, ...mirrored], whole, { colour: roof, gloss: 0.15 });
  if (london) for (const end of [1, -1]) outerEnd(kit, livery, end, [...over, ...mirrored], half);
  for (const end of [1, -1]) {
    kit.box([0.3, 0.24, COUPLING], 0x1b1815, [0, -0.25, end * (long / 2 + COUPLING / 2)], { gloss: 0.25 });
    for (const x of [-0.62, 0.62])
      kit.pipe(
        [
          [x, 0.95, end * (long / 2 + 0.02)],
          [x, 0.72, end * (long / 2 + COUPLING / 2)],
          [x, 0.95, end * (long / 2 + COUPLING - 0.02)],
        ],
        0.014,
        0x2a2622,
        { gloss: 0.3 },
        5,
        3
      );
  }
}

function outerEnd(kit: TubeKit, { body, trim }: Livery, end: number, over: readonly Point[], half: number) {
  const [low, high] = TUBE_LIGHT;
  const z = end * (TUBE_CAR.end + 0.06);
  const out = z + end * 0.012;
  const wall = new THREE.Shape([[half, -0.32], ...over, [-half, -0.32]].map(([x, y]) => new THREE.Vector2(x, y)));
  const holes: readonly (readonly [number, number])[] = [
    [-0.24, 0.24],
    [0.5, 0.98],
    [-0.98, -0.5],
  ];
  for (const [x0, x1] of holes)
    wall.holes.push(
      new THREE.Path(
        [
          [x0, low],
          [x1, low],
          [x1, high],
          [x0, high],
        ].map(([x, y]) => new THREE.Vector2(x, y))
      )
    );
  kit.shape(new THREE.ShapeGeometry(wall), body, [0, 0, z], { gloss: 0.62 });
  for (const [x0, x1] of holes) {
    const [middle, wide] = [(x0 + x1) / 2, x1 - x0];
    for (const y of [low, high]) kit.box([wide + 0.07, 0.035, 0.03], trim, [middle, y, out], { gloss: 0.5 });
    for (const x of [x0, x1]) kit.box([0.035, high - low, 0.03], trim, [x, (low + high) / 2, out], { gloss: 0.5 });
  }
  for (const side of [1, -1]) {
    kit.box([0.035, TUBE_CAR.head + 0.03, 0.05], 0x4a120e, [side * 0.35, TUBE_CAR.head / 2, out], { gloss: 0.5 });
    kit.pipe(
      [
        [side * 0.42, 0.62, out],
        [side * 0.42, 0.66, out + end * 0.05],
        [side * 0.42, 1.44, out + end * 0.05],
        [side * 0.42, 1.48, out],
      ],
      0.013,
      0xb08f4e,
      METAL,
      6,
      3
    );
  }
  kit.box([0.74, 0.04, 0.05], 0x4a120e, [0, TUBE_CAR.head + 0.03, out], { gloss: 0.5 });
  kit.box([0.44, 0.62, 0.02], 0x8d1b16, [0, 0.52, out], { gloss: 0.62 });
  kit.box([0.12, 0.025, 0.04], 0xb08f4e, [0.13, 0.9, out + end * 0.015], METAL);
  kit.box([0.62, 0.03, 0.3], 0x74777c, [0, -0.03, z + end * 0.15], { ground: 'tread', gloss: 0.5 });
}
type Point = readonly [number, number];

const words = () =>
  [1, -1].flatMap((side) =>
    [2.1, -2.1].map((z) =>
      tubePrintBook
        .printSheet('livery')
        .rotateY((side * Math.PI) / 2)
        .translate(side * (TUBE_CAR.half + 0.094), 0.56, z)
    )
  );

function leaves(plan: TrainPlan, meets: number, fine: boolean): THREE.BufferGeometry {
  const kit = new TubeKit(fine);
  for (const [z0, z1] of plan.doors) {
    const wide = (z1 - z0) / 2;
    const middle = (z0 + z1) / 2 - (meets * wide) / 2;
    doorLeaf(kit, [plan.half - LEAF_X, 0.012, middle], wide, plan.head - 0.012, plan.livery.doors, 1, meets);
  }
  return kit.geometries()[0];
}

function leafPanes({ doors, half, livery }: TrainPlan, meets: number) {
  const [low, high] = livery.doors.light;
  return panesOf(
    doors.map(([z0, z1]) => {
      const wide = (z1 - z0) / 2;
      const middle = (z0 + z1) / 2 - (meets * wide) / 2;
      return { x: half - LEAF_X, along: [middle - wide / 2 + 0.085, middle + wide / 2 - 0.085], light: [low, high] };
    })
  );
}

export interface TrainShapes {
  skin: THREE.BufferGeometry;
  words: THREE.BufferGeometry[];
  leaves: THREE.BufferGeometry[];
  panes: THREE.BufferGeometry[];
  windows: THREE.BufferGeometry | null;
  hangers: THREE.BufferGeometry | null;
}
const built = new Map<string, TrainShapes>();

export function* trainShapes(plan: TrainPlan, fine: boolean): Steps<TrainShapes> {
  const { interior } = plan.carriage;
  yield* shapedAhead(interior, fine);
  yield* shapedAhead(interior, false);
  const id = `${interior.key}-${fine}`;
  const known = built.get(id);
  if (known) return known;
  const kit = new TubeKit(fine);
  skin(kit, plan);
  const { london } = plan;
  const straps = new TubeKit(fine);
  if (london) hangers(straps);
  const [low, high] = TUBE_LIGHT;
  const windows = tubeWindows().flatMap((along) =>
    [1, -1].map((side) => ({ x: side * (TUBE_CAR.half + 0.03), along, light: [low, high] as Span }))
  );
  const shut = TUBE_CAR.doors.flatMap((z) =>
    [1, -1].map((end) => {
      const middle = z + (end * TUBE_CAR.leaf) / 2;
      const reach = TUBE_CAR.leaf / 2 - 0.085;
      return { x: -1.215, along: [middle - reach, middle + reach] as Span, light: [low, high] as Span };
    })
  );
  const shapes = {
    skin: kit.geometries()[0],
    words: london ? words() : [],
    leaves: [1, -1].map((meets) => leaves(plan, meets, fine)),
    panes: [1, -1].map((meets) => leafPanes(plan, meets)),
    windows: london ? panesOf([...windows, ...shut]) : null,
    hangers: london ? straps.geometries()[0] : null,
  };
  built.set(id, shapes);
  yield;
  return shapes;
}

function lampsOf(interior: Interior) {
  const lights: { lit: TubeLight; outside: readonly number[]; hue: THREE.Color[]; dim: THREE.Color }[] = [];
  const watched: Interior = {
    ...interior,
    parts: interior.parts.map((part) => ({
      ...part,
      light() {
        const lit = part.light();
        lights.push({
          lit,
          outside: part.outside ?? [],
          hue: lit.rowHue.value.map((hue) => hue.clone()),
          dim: lit.dim.value.clone(),
        });
        return lit;
      },
    })),
  };
  return {
    watched,
    lights,
    set(own: number, passing: number) {
      for (const { lit, outside, hue, dim } of lights) {
        lit.dim.value.copy(dim).multiplyScalar(0.12 + 0.88 * own);
        for (const [i, colour] of hue.entries())
          lit.rowHue.value[i].copy(colour).multiplyScalar(outside.includes(i) ? passing : own);
      }
    },
  };
}

export interface Train {
  group: THREE.Group;
  doors: (open: number) => void;
  lamps: (own: number, passing: number) => void;
  roll: (metres: number, platform: number) => void;
  swing: (along: number, across: number) => void;
}

export function createTrain(plan: TrainPlan, shapes: TrainShapes, fine: boolean): Train {
  const { carriage, half, long, doors: spans } = plan;
  const group = new THREE.Group();
  group.position.x = plan.aside;
  const apart = long + COUPLING;

  const outside = tubeLight(
    [
      { at: [2.85, 3.05], gap: 2.4, first: 1.2, span: [-18, 18], colour: 0xffe2b8, power: 1.5, reach: 1.9 },
      { at: [0.42, 2.05], gap: 1.4, first: 0.7, span: [-4.9, 4.9], colour: 0xffd8a4, power: 0.9, reach: 1.1 },
      { at: [-0.42, 2.05], gap: 1.4, first: 0.7, span: [-4.9, 4.9], colour: 0xffd8a4, power: 0.9, reach: 1.1 },
      { at: [0, 1.6], gap: apart, first: apart / 2, span: [-apart, apart], colour: 0xffd8a4, power: 0.8, reach: 0.75 },
    ],
    0x3a352d,
    [0, 100, 1]
  );
  const hull = tubeMesh(shapes.skin, outside);
  const glass: TubeGlass | null = fine ? tubeGlass() : null;
  hull.onBeforeRender = (_, __, camera) => {
    glass?.see(hull.worldToLocal(outside.eye.value.setFromMatrixPosition(camera.matrixWorld)));
  };
  const lettering = shapes.words.map((print) => tubePrints(tubePrintBook.picture(), print, outside, 0.3));

  const cars = [0, 1, -1].map((place) => {
    const lamps = lampsOf(carriage.interior);
    const { inside, roll } = furnished(lamps.watched, fine && place === 0);
    inside.ready();
    const car = new THREE.Group();
    const parts = [...inside.children] as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[];
    for (const part of parts) part.visible = true;
    car.add(...parts);
    car.position.z = place * apart;
    group.add(car);
    if (place) {
      const next = [hull, ...lettering].map(({ geometry, material }) => new THREE.Mesh(geometry, material));
      car.add(...next, ...shapes.leaves.map((leaf) => new THREE.Mesh(leaf, hull.material)));
    } else car.add(hull, ...lettering);
    const glowing = parts.flatMap(({ material }) =>
      material instanceof THREE.MeshBasicMaterial && patchesOn(material).length === 0 ? [material] : []
    );
    return { car, lamps, roll, glowing };
  });
  const [own] = cars;

  const leafs = shapes.leaves.map((leaf, i) => {
    const slide = new THREE.Group();
    slide.add(new THREE.Mesh(leaf, hull.material));
    if (glass) slide.add(new THREE.Mesh(shapes.panes[i], glass.material));
    group.add(slide);
    return slide;
  });
  if (glass && shapes.windows) group.add(new THREE.Mesh(shapes.windows, glass.material));
  const wide = spans.length > 0 ? (spans[0][1] - spans[0][0]) / 2 : 0;

  const straps = shapes.hangers ? tubeMesh(shapes.hangers, own.lamps.lights[0].lit) : null;
  if (straps) {
    straps.matrixAutoUpdate = false;
    group.add(straps);
  }
  const sill = new THREE.Mesh(
    new THREE.PlaneGeometry(2 * half, long + 2 * COUPLING).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x050404 })
  );
  sill.position.y = -0.42;
  group.add(sill);

  return {
    group,
    doors(open) {
      leafs[0].position.z = -open * (wide - 0.05);
      leafs[1].position.z = open * (wide - 0.05);
    },
    lamps(bright, passing) {
      for (const { lamps, glowing } of cars) {
        lamps.set(bright, passing);
        for (const material of glowing) material.color.setScalar(0.04 + 0.96 * bright);
      }
      for (const [i, power] of [0.9, 0.9, 0.8].entries())
        outside.rowHue.value[1 + i].set(0xffd8a4).multiplyScalar(power * bright);
      glass?.shine(bright);
    },
    roll(metres, platform) {
      for (const { roll } of cars) roll(metres);
      outside.rowAt.value[0].w = 1.2 + platform;
      outside.rowSpan.value[0].x = -18 + platform;
      outside.rowSpan.value[0].y = 18 + platform;
    },
    swing(along, across) {
      if (!straps) return;
      const { matrix } = straps;
      matrix.set(1, across, 0, -across * TUBE_HANGERS, 0, 1, 0, 0, 0, along, 1, -along * TUBE_HANGERS, 0, 0, 0, 1);
      straps.matrixWorldNeedsUpdate = true;
    },
  };
}
