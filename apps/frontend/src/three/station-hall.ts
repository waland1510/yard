import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CloseUp } from './close-up';
import { furnish, hallSolids } from './hall-fittings';
import { hallPrints } from './hall-prints';
import { atOnce, type Steps } from './in-turns';
import { BEFORE_THE_STREET } from './mesh-flags';
import { type StillLook, stillFigure } from './still-figure';
import { hallSheet, posterSheet } from './tube-art';
import { type Spot, TubeKit, tubeLight, tubeMesh, tubePrints } from './tube-light';
import { cachedTexture } from './vehicle-kit';

export const HALL = { floor: 0.17, ceiling: 3.03, back: -3.1, front: -0.3, half: 1.52 } as const;
const { floor: FLOOR, ceiling: CEILING, back: BACK, front: FRONT, half: HALF } = HALL;
export const FITTINGS = hallSolids(HALF);
const FURNISHED = 16;
const WAY = { half: 0.66, spring: 1.75 };
const BOOTH = { x: 1.09, half: 0.27, low: 1.08, high: 1.98 };

const CREAM = 0xe9dfc4;
const BOTTLE = 0x2a6a50;
const INK = 0x14120f;
const BRASS = 0xb08f4e;
const OAK = 0x6e4526;
const GLAZE = { ground: 'tile', gloss: 0.6 } as const;
const METAL = { ground: 'steel', gloss: 0.8 } as const;
const WOOD = { ground: 'timber', gloss: 0.6 } as const;

const CLERK: StillLook = {
  skin: 0xd9a27e,
  hair: 0x5b4a3c,
  hairstyle: 'crop',
  cut: 'jacket',
  coat: 0x1f2b46,
  legs: 0x1c2130,
  shoes: 0x14110f,
  shirt: 0xf0e8d8,
  hat: { kind: 'cap', colour: 0x1a2338 },
};

const mix = THREE.MathUtils.lerp;

/** Forced perspective: the whole shaft must fit into the 1.2 m between BACK and the station's rear wall. */
const shaft = (t: number) => ({
  z: BACK - 1.12 * t,
  half: mix(WAY.half, 0.3, t),
  floor: mix(FLOOR, -1.75, t),
  spring: mix(WAY.spring, 0.14, t),
});

function vault() {
  const [rings, turns] = [12, 14];
  const positions: number[] = [];
  const colours: number[] = [];
  const index: number[] = [];
  const [cream, green] = [new THREE.Color(CREAM), new THREE.Color(BOTTLE)];
  for (let i = 0; i <= rings; i++) {
    const { z, half, floor, spring } = shaft(i / rings);
    const dado = mix(floor, spring, 0.62);
    const profile: [number, number, THREE.Color][] = [
      [half, floor, green],
      [half, dado, green],
      [half, dado, cream],
      ...Array.from({ length: turns + 1 }, (_, k): [number, number, THREE.Color] => {
        const turn = (k / turns) * Math.PI;
        return [Math.cos(turn) * half, spring + Math.sin(turn) * half, cream];
      }),
      [-half, dado, cream],
      [-half, dado, green],
      [-half, floor, green],
    ];
    for (const [x, y, colour] of profile) {
      positions.push(x, y, z);
      colours.push(colour.r, colour.g, colour.b);
    }
    if (i === rings) break;
    for (let k = 0; k < profile.length - 1; k++) {
      const a = i * profile.length + k;
      index.push(a, a + profile.length, a + 1, a + 1, a + profile.length, a + profile.length + 1);
    }
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  made.setIndex(index);
  made.computeVertexNormals();
  return made;
}

function arched<P extends THREE.Path>(way: P): P {
  way.moveTo(-WAY.half, FLOOR);
  way.lineTo(WAY.half, FLOOR);
  way.lineTo(WAY.half, WAY.spring);
  way.absarc(0, WAY.spring, WAY.half, 0, Math.PI, false);
  return way;
}

const mouth = () => new THREE.ShapeGeometry(arched(new THREE.Shape()), 18).translate(0, 0, BACK - 0.002);

function shell(kit: TubeKit) {
  const long = FRONT - BACK;
  const middle = (FRONT + BACK) / 2;
  for (const side of [-1, 1]) {
    const turn: Spot = [0, (-side * Math.PI) / 2, 0];
    const strip = (low: number, high: number, colour: number, look: typeof GLAZE | { ground: 'render' }) =>
      kit.shape(new THREE.PlaneGeometry(long, high - low), colour, [side * HALF, (low + high) / 2, middle], look, turn);
    strip(FLOOR, 1.33, BOTTLE, GLAZE);
    strip(1.33, 1.4, INK, GLAZE);
    strip(1.4, 2.62, CREAM, GLAZE);
    strip(2.62, 2.695, BOTTLE, GLAZE);
    strip(2.695, 2.72, INK, GLAZE);
    kit.block([0.034, 0.05, long], INK, [side * (HALF - 0.012), 1.4, middle], { gloss: 0.75 }, [0, 0, 0], 0.014);
    strip(2.72, CEILING, 0xdacfb4, { ground: 'render' });
    kit.box([0.05, 0.05, long], 0xe6dcc4, [side * (HALF - 0.025), 2.73, middle], { gloss: 0.2 });
    kit.box([0.03, 0.14, long], 0x2b1d14, [side * (HALF - 0.015), FLOOR + 0.07, middle], WOOD);
  }
  kit.shape(new THREE.PlaneGeometry(HALF * 2, long).rotateX(Math.PI / 2), 0xe2d8c0, [0, CEILING, middle], {
    ground: 'render',
  });
  for (const z of [-0.55, -1.5, -2.45])
    kit.box([HALF * 2, 0.13, 0.16], 0xe2d8c0, [0, CEILING - 0.06, z], { ground: 'render' });

  kit.shape(new THREE.PlaneGeometry(HALF * 2, long).rotateX(-Math.PI / 2), 0x15120f, [0, FLOOR + 0.003, middle]);
  const slab = 0.304;
  for (let i = 0; i < 10; i++) {
    for (let k = 0; k * slab < long; k++) {
      const deep = Math.min(slab, long - k * slab);
      const tile = new THREE.PlaneGeometry(slab - 0.004, deep - 0.004).rotateX(-Math.PI / 2);
      const at: Spot = [(i - 4.5) * slab, FLOOR + 0.006, FRONT - k * slab - deep / 2];
      kit.shape(tile, (i + k) % 2 ? 0x2d2a27 : 0x9a9080, at, { gloss: 0.62 });
    }
  }

  const wall = new THREE.Shape([
    new THREE.Vector2(-HALF, FLOOR),
    new THREE.Vector2(HALF, FLOOR),
    new THREE.Vector2(HALF, CEILING),
    new THREE.Vector2(-HALF, CEILING),
  ]);
  wall.holes.push(arched(new THREE.Path()));
  for (const side of [-1, 1]) {
    const [l, r] = [side * BOOTH.x - BOOTH.half, side * BOOTH.x + BOOTH.half];
    wall.holes.push(
      new THREE.Path(
        [
          [l, BOOTH.low],
          [r, BOOTH.low],
          [r, BOOTH.high],
          [l, BOOTH.high],
        ].map(([x, y]) => new THREE.Vector2(x, y))
      )
    );
    const wide = HALF - WAY.half - 0.07;
    const x = side * (WAY.half + 0.07 + wide / 2);
    kit.shape(new THREE.PlaneGeometry(wide, 0.83), BOTTLE, [x, FLOOR + 0.415, BACK + 0.006], GLAZE);
    kit.shape(new THREE.PlaneGeometry(wide, 0.05), INK, [x, FLOOR + 0.855, BACK + 0.007], GLAZE);
  }
  kit.shape(new THREE.ShapeGeometry(wall, 18), CREAM, [0, 0, BACK], GLAZE);

  kit.shape(new THREE.TorusGeometry(WAY.half + 0.035, 0.045, 8, 28, Math.PI), BOTTLE, [0, WAY.spring, BACK + 0.01], {
    gloss: 0.7,
  });
  for (const side of [-1, 1])
    kit.block(
      [0.09, WAY.spring - FLOOR, 0.09],
      BOTTLE,
      [side * (WAY.half + 0.035), (WAY.spring + FLOOR) / 2, BACK + 0.01],
      { gloss: 0.7 }
    );
}

function wayDown(kit: TubeKit, fine: boolean) {
  kit.painted(vault(), GLAZE);
  for (const t of fine ? [0.24, 0.5, 0.78] : []) {
    const { z, half, spring } = shaft(t);
    kit.shape(new THREE.TorusGeometry(half - 0.012, 0.03 * (1 - t * 0.4), 6, 24, Math.PI), 0xc9bea2, [0, spring, z], {
      gloss: 0.3,
    });
  }
  const end = shaft(1);
  kit.glow(new THREE.PlaneGeometry(end.half * 2, end.half + end.spring - end.floor), 0x5a3d20, 1, [
    0,
    (end.half + end.spring + end.floor) / 2,
    end.z - 0.004,
  ]);

  const lane = (x: number, t: number) => (x * shaft(t).half) / WAY.half;
  for (const x of [-0.62, 0, 0.62]) {
    const [near, rail] = [-2.28, 1.02];
    kit.box(
      [0.11, rail - FLOOR - 0.04, BACK - near],
      0x7a4f2a,
      [x, (rail + FLOOR) / 2 - 0.02, (near + BACK) / 2],
      WOOD
    );
    kit.shape(
      new THREE.CylinderGeometry(0.09, 0.09, 0.12, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2),
      0x7a4f2a,
      [x, rail - 0.12, near],
      WOOD
    );
    kit.box([0.12, 0.05, BACK - near], BRASS, [x, FLOOR + 0.06, (near + BACK) / 2], METAL);
    const rubber: Spot[] = [
      [x, rail - 0.24, near + 0.07],
      [x, rail - 0.06, near + 0.1],
      [x, rail, near],
      [x, rail, BACK + 0.12],
      ...[0.12, 0.34, 0.56, 0.78, 1].map((t): Spot => [lane(x, t), mix(rail, -0.95, t), shaft(t).z]),
    ];
    kit.pipe(rubber, 0.036, 0x101011, { gloss: 0.6 }, 6, 3);
    if (!x) continue;
    for (const t of fine ? [0.05, 0.3, 0.55, 0.8] : [0.3]) {
      const { z } = shaft(t);
      const [at, y] = [lane(x, t) * 0.97, mix(rail, -0.95, t)];
      const size = mix(1, 0.5, t);
      kit.shape(
        new THREE.CylinderGeometry(0.014, 0.02, 0.2, 8),
        BRASS,
        [at, y + 0.1 * size, z],
        METAL,
        [0, 0, 0],
        [size, size, size]
      );
      kit.glow(new THREE.SphereGeometry(0.058 * size, 10, 6), 0xffd9a0, 1.7, [at, y + 0.24 * size, z]);
    }
  }
  for (const x of [-0.31, 0.31]) {
    kit.box([0.5, 0.012, 0.8], 0x8f9296, [x, FLOOR + 0.012, -2.68], METAL);
    for (let i = 0; i < 9; i++) {
      const t = i / 9;
      const { z, floor, half } = shaft(t);
      const wide = (0.5 * half) / WAY.half;
      kit.box([wide, 0.02, 0.1], 0xa4a7ab, [lane(x, t), floor + 0.02, z], { ground: 'tread', gloss: 0.5 });
      kit.box([wide, 0.022, 0.014], 0xc79a22, [lane(x, t), floor + 0.021, z + 0.045], { gloss: 0.3 });
    }
  }
}

function booth(kit: TubeKit, side: number, fine: boolean) {
  const { half, low, high } = BOOTH;
  const x = side * BOOTH.x;
  const [middle, tall, deep] = [(low + high) / 2, high - low, 0.72];
  const far = BACK - deep;
  const inner = { ground: 'render' } as const;
  kit.shape(new THREE.PlaneGeometry(half * 2 + 0.3, tall + 0.3), 0x8a6a48, [x, middle, far], inner);
  for (const edge of [-1, 1])
    kit.shape(
      new THREE.PlaneGeometry(deep, tall + 0.3).rotateY((-edge * Math.PI) / 2),
      0x7a5c3e,
      [x + edge * (half + 0.13), middle, BACK - deep / 2],
      inner
    );
  for (const [y, high] of [
    [1.42, 0.02],
    [1.72, 0.02],
  ]) {
    kit.box([half * 2 + 0.2, high, 0.12], OAK, [x, y, far + 0.07], WOOD);
    for (let i = 0; i < (fine ? 6 : 0); i++)
      kit.box(
        [0.055, 0.11 + ((i * 7) % 3) * 0.02, 0.08],
        [0x7e2e26, 0x2c4a3a, 0xc9b98f][(i + (side > 0 ? 1 : 0)) % 3],
        [x - half + 0.06 + i * 0.09, y + 0.08, far + 0.07],
        { gloss: 0.1 }
      );
  }
  const frame = 0.05;
  kit.block([half * 2 + 0.16, 0.05, 0.3], OAK, [x, low - 0.01, BACK + 0.1], WOOD);
  kit.block([half * 2 + 0.14, frame + 0.03, 0.09], OAK, [x, high + 0.03, BACK + 0.03], WOOD);
  for (const edge of [-1, 1])
    kit.block([frame, tall, 0.09], OAK, [x + edge * (half + 0.02), middle, BACK + 0.03], WOOD);
  for (let i = -3; i <= 3; i++) {
    if (Math.abs(i) < 1) continue;
    kit.box([0.009, tall - 0.24, 0.009], BRASS, [x + i * 0.077, middle + 0.12, BACK + 0.02], METAL);
  }
  for (const y of [low + 0.25, high - 0.1]) kit.box([half * 2, 0.012, 0.012], BRASS, [x, y, BACK + 0.02], METAL);
  kit.glow(new THREE.SphereGeometry(0.05, 12, 8), 0xffdca4, 1.8, [x - side * 0.12, high - 0.1, BACK - 0.3]);
  if (side < 0 || !fine) return;
  const { body, head } = stillFigure(
    CLERK,
    {
      hips: 0.93,
      feet: [
        [0.1, 0.08, 0],
        [-0.1, 0.08, 0],
      ],
      hands: [
        [0.17, 0.98, 0.27],
        [-0.15, 0.98, 0.29],
      ],
    },
    'far'
  );
  const place = new THREE.Matrix4().makeRotationY(-0.12).setPosition(x, FLOOR - 0.03, BACK - 0.36);
  for (const part of [body, ...head]) kit.painted(part.applyMatrix4(place), { ground: 'cloth', gloss: 0.05 });
}

function lamps(kit: TubeKit) {
  for (const z of [-0.98, -1.98]) {
    kit.shape(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 8), BRASS, [0, CEILING - 0.06, z], METAL);
    kit.shape(new THREE.CylinderGeometry(0.05, 0.085, 0.05, 16), BRASS, [0, CEILING - 0.12, z], METAL);
    kit.glow(new THREE.SphereGeometry(0.125, 14, 9), 0xffe6bd, 1.7, [0, CEILING - 0.24, z]);
  }
}

function hallLight() {
  const light = tubeLight(
    [
      { at: [0, 2.6], gap: 1, first: -0.98, span: [-1.98, -0.98], colour: 0xffd7a0, power: 1.05, reach: 1.75 },
      {
        at: [BOOTH.x - 0.12, BOOTH.high - 0.1],
        gap: 0.001,
        first: BACK - 0.3,
        span: [BACK - 0.301, BACK - 0.3],
        colour: 0xffc987,
        power: 0.62,
        reach: 0.55,
      },
      {
        at: [-BOOTH.x + 0.12, BOOTH.high - 0.1],
        gap: 0.001,
        first: BACK - 0.3,
        span: [BACK - 0.301, BACK - 0.3],
        colour: 0xffc987,
        power: 0.62,
        reach: 0.55,
      },
      { at: [0, 0.9], gap: 0.36, first: -3.3, span: [-4.1, -3.3], colour: 0xffd59a, power: 0.8, reach: 0.6 },
    ],
    0x40382c,
    [0, 100, 1]
  );
  light.eye.value.set(0, 1.7, 5);
  return light;
}

function plate(wide: number, [x, y]: readonly [number, number], row: 0 | 1) {
  const made = new THREE.PlaneGeometry(wide, wide * (176 / 1024)).translate(x, y, BACK + 0.05);
  const { uv } = made.attributes;
  for (let i = 0; i < uv.count; i++) uv.setY(i, (row + uv.getY(i)) / 2);
  return made;
}

function signs() {
  const plates = [plate(1.26, [0, 2.68], 1), plate(0.6, [-BOOTH.x, 2.2], 0), plate(0.6, [BOOTH.x, 2.2], 0)];
  const made = mergeGeometries(plates);
  for (const geometry of plates) geometry.dispose();
  return made;
}

type Part =
  'walls' | 'fittings' | 'shining' | 'signs' | 'prints' | 'posters' | 'wayOut' | 'shaftWalls' | 'shaftLamps' | 'mouth';
const built = new Map<boolean, Record<Part, THREE.BufferGeometry>>();

export function* hallShapes(fine: boolean): Steps<Record<Part, THREE.BufferGeometry>> {
  const known = built.get(fine);
  if (known) return known;
  const kit = new TubeKit(fine);
  shell(kit);
  yield;
  const deep = new TubeKit(fine);
  wayDown(deep, fine);
  yield;
  for (const side of [-1, 1]) booth(kit, side, fine);
  lamps(kit);
  yield;
  kit.box([1.32, 0.26, 0.03], BRASS, [0, 2.68, BACK + 0.03], METAL);
  const furniture = new TubeKit(fine);
  const { prints, posters, wayOut } = furnish(furniture, {
    half: HALF,
    floor: FLOOR,
    ceiling: CEILING,
    front: FRONT,
    back: BACK,
  });
  yield;
  const [fittings] = furniture.geometries();
  const [walls, shining] = kit.geometries();
  const [shaftWalls, shaftLamps] = deep.geometries();
  const made = {
    walls,
    fittings,
    shining,
    signs: signs(),
    prints,
    posters,
    wayOut,
    shaftWalls,
    shaftLamps,
    mouth: mouth(),
  };
  built.set(fine, made);
  return made;
}

const lampGlass = () => new THREE.MeshBasicMaterial({ vertexColors: true });

export function hallBelow(parts: Record<Part, THREE.BufferGeometry>, fine: boolean): THREE.Mesh[] {
  const light = hallLight();
  const walls = tubeMesh(parts.walls, light);
  const hall = [
    walls,
    new THREE.Mesh(parts.shining, lampGlass()),
    tubePrints(cachedTexture('booking-hall-signs', hallSheet), parts.signs, light, 0.4),
    new THREE.Mesh(parts.wayOut, new THREE.MeshBasicMaterial({ map: hallPrints.picture() })),
    tubePrints(cachedTexture('booking-hall-posters', posterSheet), parts.posters, light, 0.3),
  ];
  if (!fine) return hall;
  return [
    ...hall,
    new THREE.Mesh(parts.fittings, walls.material),
    tubePrints(hallPrints.picture(), parts.prints, light, 0.25),
  ];
}

export interface BookingHall {
  parts: THREE.Object3D[];
  painted: THREE.Mesh[];
}

export function bookingHall(fine: boolean): BookingHall {
  const light = hallLight();
  const parts = atOnce(hallShapes(fine));
  const { fittings, prints } = parts;
  const walls = tubeMesh(parts.walls.clone(), light);
  // Shaft first, then its unseen lid, then the street: in any other order the street covers the shaft.
  const painted = [tubeMesh(parts.shaftWalls.clone(), light), new THREE.Mesh(parts.shaftLamps.clone(), lampGlass())];
  const lid = new THREE.Mesh(parts.mouth.clone(), new THREE.MeshBasicMaterial({ colorWrite: false }));
  for (const part of painted) part.renderOrder = BEFORE_THE_STREET.wayDown;
  lid.renderOrder = BEFORE_THE_STREET.wayDown + 1;
  const hall = [
    lid,
    walls,
    new THREE.Mesh(parts.shining.clone(), lampGlass()),
    tubePrints(cachedTexture('booking-hall-signs', hallSheet), parts.signs.clone(), light, 0.4),
    new THREE.Mesh(parts.wayOut.clone(), new THREE.MeshBasicMaterial({ map: hallPrints.picture() })),
    tubePrints(cachedTexture('booking-hall-posters', posterSheet), parts.posters.clone(), light, 0.3),
  ];
  if (!fine) return { parts: hall, painted };
  const furniture = new CloseUp(FURNISHED, () => [
    new THREE.Mesh(fittings.clone(), walls.material),
    tubePrints(hallPrints.picture(), prints.clone(), light, 0.25),
  ]);
  return { parts: [...hall, furniture], painted };
}
