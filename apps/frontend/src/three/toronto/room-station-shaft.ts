import * as THREE from 'three';
import { patchMaterial } from '../material-patch';
import { BEFORE_THE_STREET } from '../mesh-flags';
import { type Spot, TubeKit, type TubeLight, tubeLight, tubeMesh, tubePrints } from '../tube-light';
import { stationPrints } from './room-station-prints';
import { FLIGHTS, FLOOR, HALL, long, MOUTH, middle, type Span } from './vehicle-subway-plan';

const TILE = 0xe3bd62;
const TEAL = 0x1b7f86;
const RED = 0xa5222b;
const NOSING = 0xf2b632;
const STEEL = 0xaab2b6;
const RUBBER = 0x141618;

const STEPS = 18;
const RISE = 0.17;
const RUN = 0.29;
const SLOPE = RISE / RUN;
const EDGE = 0.12;
const LOW = FLOOR - STEPS * RISE;
const FOOT = EDGE + STEPS * RUN;
const TRACK = FOOT + 2.7;
const WALL = TRACK + 3;
const HEADROOM = 2.75;
const ASIDE = 8;

const at = (d: number) => HALL.back - d;
const nosing = (d: number) => FLOOR - THREE.MathUtils.clamp(d - EDGE, 0, STEPS * RUN) * SLOPE;
const LEVEL = 0.7;
const roof = (d: number) => Math.max(LOW + HEADROOM, MOUTH.y[1] - Math.max(0, d - LEVEL) * SLOPE);
const LANDS = LEVEL + (MOUTH.y[1] - LOW - HEADROOM) / SLOPE;

const TILED = { ground: 'tile', gloss: 0.6 } as const;
const STONE = { ground: 'render', gloss: 0.35 } as const;
const METAL = { ground: 'steel', gloss: 0.7 } as const;

type Look = Parameters<TubeKit['shape']>[3];

function quad(kit: TubeKit, colour: number, corners: readonly [Spot, Spot, Spot, Spot], look: Look) {
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3));
  made.setIndex([0, 1, 2, 0, 2, 3]);
  made.computeVertexNormals();
  kit.shape(made, colour, [0, 0, 0], look);
}

const flat = (kit: TubeKit, colour: number, x: Span, d: Span, y: readonly [number, number], look: Look) =>
  quad(
    kit,
    colour,
    [
      [x[0], y[0], at(d[0])],
      [x[1], y[0], at(d[0])],
      [x[1], y[1], at(d[1])],
      [x[0], y[1], at(d[1])],
    ],
    look
  );

const facing = (kit: TubeKit, colour: number, x: Span, y: Span, d: number, look: Look) =>
  quad(
    kit,
    colour,
    [
      [x[0], y[0], at(d)],
      [x[1], y[0], at(d)],
      [x[1], y[1], at(d)],
      [x[0], y[1], at(d)],
    ],
    look
  );

function bright(kit: TubeKit, geometry: THREE.BufferGeometry, colour: number, power: number) {
  const hue = new THREE.Color(colour).multiplyScalar(power);
  const { count } = geometry.attributes.position;
  geometry.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(Array.from({ length: count }, () => hue.toArray()).flat(), 3)
  );
  kit.painted(geometry, { gloss: 0 });
}

const BENDS = [0, EDGE, LEVEL, LANDS, FOOT];

function side(
  kit: TubeKit,
  x: number,
  low: (d: number) => number,
  high: (d: number) => number,
  colour: number,
  look: Look
) {
  for (let i = 1; i < BENDS.length; i++) {
    const [d0, d1] = [BENDS[i - 1], BENDS[i]];
    quad(
      kit,
      colour,
      [
        [x, low(d0), at(d0)],
        [x, low(d1), at(d1)],
        [x, high(d1), at(d1)],
        [x, high(d0), at(d0)],
      ],
      look
    );
  }
}

const over = (up: number) => (d: number) => nosing(d) + up;

function walls(kit: TubeKit) {
  for (const x of MOUTH.x) {
    side(kit, x, over(-0.3), over(0.72), TILE, TILED);
    side(kit, x, over(0.72), over(0.78), RED, TILED);
    side(kit, x, over(0.78), over(0.98), TEAL, TILED);
    side(kit, x, over(0.98), roof, TILE, TILED);
  }
  const panels = [0, LEVEL, ...[1, 2, 3, 4].map((i) => LEVEL + (i * (LANDS - LEVEL)) / 5), LANDS, FOOT];
  for (let i = 1; i < panels.length; i++) {
    const d: Span = [panels[i - 1], panels[i]];
    flat(kit, i % 2 ? 0xe6dfcd : 0xd2cab6, MOUTH.x, d, [roof(d[0]), roof(d[1])], { gloss: 0.2 });
  }
}

function flights(kit: TubeKit, fine: boolean) {
  const { stairs, escalator } = FLIGHTS;
  flat(kit, 0xa89e92, MOUTH.x, [0, EDGE], [FLOOR + 0.003, FLOOR + 0.003], STONE);
  for (let i = 0; i < STEPS; i++) {
    const [from, y] = [EDGE + i * RUN, FLOOR - (i + 1) * RISE];
    const [tread, lip]: Span[] = [
      [from, from + RUN],
      [from + RUN - 0.04, from + RUN],
    ];
    flat(kit, i % 2 ? 0x8f887e : 0x9a9287, stairs, tread, [y, y], STONE);
    flat(kit, i % 2 ? 0x767c80 : 0x868c90, escalator, tread, [y, y], { ground: 'tread', gloss: 0.5 });
    if (!fine && i % 2) continue;
    for (const x of [stairs, escalator]) flat(kit, NOSING, x, lip, [y + 0.003, y + 0.003], { gloss: 0.3 });
  }

  const [left, right]: Span[] = [
    [stairs[1], escalator[0]],
    [escalator[1], MOUTH.x[1]],
  ];
  for (const x of [left, right]) {
    for (let i = 1; i < BENDS.length; i++) {
      const d: Span = [BENDS[i - 1], BENDS[i]];
      flat(kit, STEEL, x, d, [nosing(d[0]) + 0.8, nosing(d[1]) + 0.8], METAL);
    }
    facing(kit, STEEL, x, [FLOOR, FLOOR + 0.8], 0.012, METAL);
  }
  for (const x of [stairs[1], escalator[0], escalator[1]]) side(kit, x, over(-0.2), over(0.8), 0x8f979b, METAL);

  const rail = (x: number, up: number, radius: number, colour: number, look: Look) =>
    kit.pipe(
      [
        [x, FLOOR + up, at(0.02)],
        [x, FLOOR + up, at(EDGE + 0.1)],
        [x, LOW + up, at(FOOT + 0.05)],
        [x, LOW + up, at(FOOT + 0.35)],
      ],
      radius,
      colour,
      look,
      8,
      3
    );
  for (const x of [escalator[0] - 0.05, escalator[1] + 0.05]) rail(x, 0.86, 0.045, RUBBER, { gloss: 0.6 });
  rail(MOUTH.x[0] + 0.08, 0.9, 0.022, STEEL, METAL);
  if (fine) rail(stairs[1] - 0.07, 0.9, 0.022, STEEL, METAL);
}

const LAMPS = [1.55, 3.5] as const;
const PLATFORM_LAMP = middle([FOOT, TRACK]);

function lamps(kit: TubeKit) {
  const x = middle(MOUTH.x);
  for (const d of LAMPS) {
    const tilted = new THREE.Matrix4().makeRotationX(-Math.atan(SLOPE)).setPosition(x, roof(d) - 0.04, at(d));
    bright(kit, new THREE.BoxGeometry(1.24, 0.04, 0.16).applyMatrix4(tilted), 0xfff1d6, 2.2);
  }
  for (const each of [-3.4, -0.2, 3])
    bright(
      kit,
      new THREE.BoxGeometry(2.4, 0.04, 0.16).translate(each, LOW + HEADROOM + 0.1, at(PLATFORM_LAMP)),
      0xfff1d6,
      2
    );
}

function platform(kit: TubeKit, fine: boolean) {
  const wide: Span = [-ASIDE, ASIDE];
  const top = LOW + HEADROOM + 0.14;
  flat(kit, 0xa59b8e, wide, [FOOT, TRACK - 0.55], [LOW, LOW], STONE);
  flat(kit, NOSING, wide, [TRACK - 0.55, TRACK - 0.08], [LOW + 0.002, LOW + 0.002], { ground: 'chequer', gloss: 0.3 });
  flat(kit, 0xe8e2d4, wide, [TRACK - 0.08, TRACK], [LOW, LOW], { gloss: 0.3 });
  flat(kit, 0xcfc7b4, wide, [LANDS, WALL], [top, top], { gloss: 0.2 });
  flat(kit, 0x2a2724, wide, [TRACK, WALL], [LOW - 1.1, LOW - 1.1], { ground: 'ballast', gloss: 0.1 });
  for (const [y0, y1, colour] of [
    [-1.1, 0.72, TILE],
    [0.72, 0.78, RED],
    [0.78, 0.98, TEAL],
    [0.98, HEADROOM + 0.14, TILE],
  ])
    facing(kit, colour, wide, [LOW + y0, LOW + y1], WALL, TILED);
  if (!fine) return;
  for (const x of [-2.3, 1.9])
    kit.box([0.34, HEADROOM + 0.14, 0.34], TEAL, [x, LOW + (HEADROOM + 0.14) / 2, at(FOOT + 1.35)], TILED);
}

const shaftLight = (): TubeLight => {
  const spot = (x: number, y: number, d: number, power: number, reach: number) => ({
    at: [x, y] as const,
    gap: 0.001,
    first: at(d),
    span: [at(d) - 0.001, at(d)] as const,
    colour: 0xffeccb,
    power,
    reach,
  });
  const x = middle(MOUTH.x);
  return tubeLight(
    [...LAMPS.map((d) => spot(x, roof(d) - 0.2, d, 1.15, 2.3)), spot(x, LOW + HEADROOM - 0.1, PLATFORM_LAMP, 1.3, 3.6)],
    0x4a4438,
    [0, 100, 1]
  );
};

const CAR = { foot: -0.12, sill: 0.86, head: 1.66, top: 2.5 };
const TRAIN: Span = [-10.4, 10.4];
const BAY = 2.6;

function train(kit: TubeKit, fine: boolean) {
  const d = TRACK + 0.12;
  const panel = (colour: number, x: Span, y: Span, off: number, look: Look) =>
    facing(kit, colour, x, [LOW + y[0], LOW + y[1]], d - off, look);
  panel(0xb4babd, TRAIN, [CAR.foot, CAR.top], 0, METAL);
  panel(RED, TRAIN, [0.62, 0.74], 0.01, { gloss: 0.6 });
  panel(0x2a2e31, TRAIN, [CAR.top - 0.3, CAR.top], 0.01, { gloss: 0.3 });
  const pane = (x: Span, y: Span) =>
    bright(
      kit,
      new THREE.PlaneGeometry(long(x), long(y)).translate(middle(x), LOW + middle(y), at(d - 0.03)),
      0xffe3b0,
      1.55
    );
  for (let i = 0; i * BAY < long(TRAIN) - 0.1; i++) {
    const x = TRAIN[0] + i * BAY;
    panel(RED, [x + 0.12, x + 1.32], [0.02, 2.06], 0.02, { gloss: 0.6 });
    panel(0x1a1d1f, [x + 0.71, x + 0.73], [0.02, 2.06], 0.03, { gloss: 0.3 });
    for (const from of [0.24, 0.84]) pane([x + from, x + from + 0.36], [0.95, 1.86]);
    for (const from of [1.46, 2.02]) pane([x + from, x + from + 0.48], [CAR.sill, CAR.head]);
    if (!fine) continue;
    for (const [k, from] of [1.7, 2.27, 0.42].entries()) {
      if ((i * 3 + k) % 4 === 1) continue;
      const [mid, y] = [x + from, k === 2 ? 1.5 : 1.22];
      const coat = [0x2d5f8a, 0x8c2a26, 0x3f5a3a, 0x3a3630][(i + k * 2) % 4];
      kit.shape(new THREE.CircleGeometry(0.095, 9), 0x3a2d26, [mid, LOW + y, at(d - 0.036)]);
      kit.shape(new THREE.CircleGeometry(0.105, 9, 0, Math.PI), 0x9c2a2a, [mid, LOW + y + 0.02, at(d - 0.038)]);
      const foot = k === 2 ? 0.95 : CAR.sill;
      panel(coat, [mid - 0.17, mid + 0.17], [foot, y - 0.09], 0.036, { ground: 'cloth', gloss: 0.05 });
    }
  }
}

const trainLight = () => tubeLight([], 0x8a8172, [0, 100, 1]);

function behindTheOpening<T extends THREE.Material>(material: T, opening: { value: THREE.Vector4 }): T {
  return patchMaterial(material, 'toronto-stairs', (shader) => {
    shader.uniforms.opening = opening;
    const wall = HALL.back.toFixed(3);
    shader.fragmentShader = shader.fragmentShader.replace(
      'void main() {',
      `uniform vec4 opening;
void main() {
  {
    vec2 through = mix(boreEye.xy, vBoreAt.xy, (${wall} - boreEye.z) / (vBoreAt.z - boreEye.z));
    if (boreEye.z < ${wall} || any(lessThan(through, opening.xy)) || any(greaterThan(through, opening.zw))) discard;
  }`
    );
  });
}

type Shapes = Record<'shaft' | 'train' | 'name', THREE.BufferGeometry>;
const built = new Map<boolean, Shapes>();

function shapesOf(fine: boolean): Shapes {
  const known = built.get(fine);
  if (known) return known;
  const [shaft, cars] = [new TubeKit(fine), new TubeKit(fine)];
  walls(shaft);
  flights(shaft, fine);
  platform(shaft, fine);
  lamps(shaft);
  train(cars, fine);
  const made = {
    shaft: shaft.geometries()[0],
    train: cars.geometries()[0],
    name: stationPrints.printSheet('platform').translate(-0.2, LOW + 1.55, at(WALL - 0.02)),
  };
  built.set(fine, made);
  return made;
}

export interface WayDown {
  parts: THREE.Object3D[];
  drive: (metres: number | null) => void;
}

export function wayDown(fine: boolean): WayDown {
  const shapes = shapesOf(fine);
  const edges = () => ({ value: new THREE.Vector4(MOUTH.x[0], MOUTH.y[0], MOUTH.x[1], MOUTH.y[1]) });
  const [still, moving] = [edges(), edges()];
  const [stairs, cars] = [shaftLight(), trainLight()];
  const spot = new THREE.Vector3();
  const seen = (mesh: THREE.Mesh, light: TubeLight, opening: { value: THREE.Vector4 }) => {
    behindTheOpening(mesh.material as THREE.Material, opening);
    mesh.renderOrder = BEFORE_THE_STREET.wayDown;
    mesh.onBeforeRender = (_, __, camera) => {
      light.eye.value.copy(mesh.worldToLocal(spot.setFromMatrixPosition(camera.matrixWorld)));
    };
    return mesh;
  };
  const shaft = seen(tubeMesh(shapes.shaft, stairs), stairs, still);
  const name = seen(tubePrints(stationPrints.picture(), shapes.name, stairs, 0.5), stairs, still);
  const train = seen(tubeMesh(shapes.train, cars), cars, moving);
  const lid = new THREE.Mesh(
    new THREE.PlaneGeometry(long(MOUTH.x), long(MOUTH.y)).translate(
      middle(MOUTH.x),
      middle(MOUTH.y),
      HALL.back - 0.002
    ),
    new THREE.MeshBasicMaterial({ colorWrite: false })
  );
  // After the shaft and before the street, so that its depth keeps the street off the shaft.
  lid.renderOrder = BEFORE_THE_STREET.wayDown + 1;
  for (const { material } of [shaft, name, train]) Object.assign(material, { fog: false });
  return {
    parts: [shaft, name, new THREE.Group().add(train), lid],
    drive(metres) {
      train.visible = metres !== null;
      if (metres === null) return;
      train.position.x = metres;
      train.updateMatrixWorld();
      moving.value.set(MOUTH.x[0] - metres, MOUTH.y[0], MOUTH.x[1] - metres, MOUTH.y[1]);
    },
  };
}
