import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import type { Steps } from './in-turns';
import { BEFORE_THE_STREET, markShared } from './mesh-flags';
import { METAL } from './saloon-kit';
import { HALL, hallBelow, hallShapes } from './station-hall';
import { type Bore, type BoreSize, boreShape, createBore, SIGHT } from './tube-bore';
import { tubeGlass } from './tube-glass';
import {
  bentGlow,
  bentMaterial,
  bentPrints,
  passingMaterial,
  TubeKit,
  tubeLight,
  tubeMesh,
  tubePrints,
} from './tube-light';
import { lookOf, type StationLook } from './tube-look';
import { BORE, createPlatform, PLATFORM, type Platform, platformShapes } from './tube-platform';
import { createShaft, SHAFT, SHAFT_BEND, type Shaft, shaftShapes } from './tube-shaft';
import { createTrain, type Train, type TrainPlan, trainOf, trainShapes } from './tube-train';
import type { TunnelStyle } from './tunnel';
import { cachedTexture } from './vehicle-kit';

/** The station house in the frame of the train: its z is our x, and its x is our -z. */
export const WELL = { x: PLATFORM.lobby - SHAFT.foot, y: SHAFT.rise - SHAFT.floor } as const;
const FROM_HOUSE = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(WELL.x, WELL.y, 0);
const TO_HOUSE = FROM_HOUSE.clone().invert();

export type TubeView = 'ahead' | 'street' | 'hall' | 'below';

export interface TubeRig {
  /** In the frame of the train, see tube-platform.ts. */
  readonly root: THREE.Group;
  readonly plan: TrainPlan;
  readonly look: StationLook;
  readonly platform: Platform;
  readonly shaft: Shaft;
  readonly train: Train;
  show: (view: TubeView) => void;
  tick: () => void;
  ready: () => boolean;
  unlock: () => void;
  /** Without `depth` it becomes a part of the house. With it, even 0, it only moves so many metres below it. */
  settle: (house: THREE.Object3D, depth?: number) => void;
  run: (metres: number, speed: number, away: number) => void;
  sway: (aside: number, up: number, lean: number) => void;
  dispose: () => void;
}

function outside(): THREE.Texture {
  return cachedTexture('tube-street-outside', () =>
    paintTexture(256, 256, (ctx) => {
      const air = ctx.createLinearGradient(0, 0, 0, 256);
      air.addColorStop(0, '#1b2130');
      air.addColorStop(0.62, '#39374a');
      air.addColorStop(0.66, '#23252c');
      air.addColorStop(1, '#16171c');
      ctx.fillStyle = air;
      ctx.fillRect(0, 0, 256, 256);
      for (const [x, y, wide, tall] of [
        [14, 24, 26, 44],
        [66, 20, 26, 44],
        [168, 22, 26, 44],
        [216, 26, 24, 44],
        [20, 104, 58, 48],
        [150, 104, 78, 48],
      ]) {
        ctx.fillStyle = '#c98f4a';
        ctx.globalAlpha = y > 90 ? 0.75 : 0.45;
        ctx.fillRect(x, y, wide, tall);
      }
      ctx.globalAlpha = 1;
      const lamp = ctx.createRadialGradient(118, 44, 2, 118, 44, 70);
      lamp.addColorStop(0, 'rgba(255, 226, 170, 0.95)');
      lamp.addColorStop(0.14, 'rgba(255, 196, 120, 0.45)');
      lamp.addColorStop(1, 'rgba(255, 180, 100, 0)');
      ctx.fillStyle = lamp;
      ctx.fillRect(0, 0, 256, 256);
    })
  );
}

/** White and greys only: `gates` multiplies it by the colour of the air. */
function outsideByDay(): THREE.Texture {
  return cachedTexture('tube-street-by-day', () =>
    paintTexture(256, 256, (ctx) => {
      const air = ctx.createLinearGradient(0, 0, 0, 256);
      air.addColorStop(0, '#ffffff');
      air.addColorStop(0.6, '#f4f3f1');
      air.addColorStop(0.68, '#d9d6d2');
      air.addColorStop(1, '#c4c0bb');
      ctx.fillStyle = air;
      ctx.fillRect(0, 0, 256, 256);
      ctx.filter = 'blur(2px)';
      for (const [x, top, wide, shade] of [
        [-8, 40, 62, '#c9c4bf'],
        [54, 62, 44, '#d6d2cd'],
        [98, 78, 52, '#e6e3df'],
        [150, 56, 48, '#d3cfca'],
        [198, 34, 70, '#c6c1bb'],
      ] as const) {
        ctx.fillStyle = shade;
        ctx.fillRect(x, top, wide, 166 - top);
        ctx.fillStyle = 'rgba(120, 116, 114, 0.35)';
        for (let y = top + 14; y < 150; y += 24)
          for (let at = x + 9; at < x + wide - 9; at += 15) ctx.fillRect(at, y, 7, 13);
      }
      ctx.filter = 'none';
    })
  );
}

const built = new Map<string, THREE.BufferGeometry>();
function known(name: string, make: () => THREE.BufferGeometry) {
  const shape = built.get(name) ?? make();
  built.set(name, shape);
  return shape;
}

/** `high` stays below the sign of hall-fittings.ts that shows the way out. */
const GATE = { low: HALL.floor + 0.02, high: 2.46, rows: 4, folded: 0.05 };

function gates(fine: boolean) {
  const { floor, front, half, ceiling } = HALL;
  const { low, high, rows, folded } = GATE;
  const lattice = known(`gate-${fine}`, () => {
    const kit = new TubeKit(fine);
    const bar = (from: readonly [number, number], to: readonly [number, number], thick: number) => {
      const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
      kit.box(
        [thick, Math.hypot(dx, dy), thick],
        0x2a2c30,
        [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, front - 0.02],
        METAL,
        [0, 0, -Math.atan2(dx, dy)]
      );
    };
    const gap = half / 8;
    const row = (high - low) / rows;
    for (let i = 0; i <= 8; i++) bar([-i * gap, low], [-i * gap, high], i === 8 ? 0.034 : 0.02);
    for (let x = -half; x < -0.01; x += gap)
      for (let i = 0; i < rows; i++)
        for (const lean of [0, 1])
          bar([x + lean * gap, low + i * row], [x + (1 - lean) * gap, low + (i + 1) * row], 0.011);
    for (const y of [low, high]) kit.box([half, 0.05, 0.05], 0x1d1f22, [-half / 2, y, front - 0.02], METAL);
    return kit.geometries()[0];
  });
  const board = known(`board-${fine}`, () => {
    const kit = new TubeKit(fine);
    kit.box([half * 2, ceiling - high, 0.05], 0x1c2b46, [0, (ceiling + high) / 2, front], { gloss: 0.5 });
    return kit.geometries()[0];
  });
  const view = known('outside', () =>
    new THREE.PlaneGeometry(half * 2, ceiling - floor)
      .rotateY(Math.PI)
      .translate(0, (ceiling + floor) / 2, front + 0.22)
  );
  const lamps = (x: number) =>
    tubeLight(
      [{ at: [x, 2.6], gap: 1, first: -0.98, span: [-1.98, -0.98], colour: 0xffd7a0, power: 1.05, reach: 1.75 }],
      0x40382c,
      [0, 100, 1]
    );
  const halves = [tubeMesh(lattice, lamps(-half))];
  halves.push(new THREE.Mesh(lattice, halves[0].material));
  halves[0].position.x = half;
  halves[1].position.x = -half;
  const air = new THREE.Color();
  const street = new THREE.Mesh(view, new THREE.MeshBasicMaterial({ map: outside() }));
  street.onBeforeRender = (renderer) => {
    // The clear colour stays that of the street, whatever `setBackdrop` puts around the scene.
    const { r, g, b } = renderer.getClearColor(air);
    const bright = 0.21 * r + 0.72 * g + 0.07 * b > 0.16;
    street.material.map = bright ? outsideByDay() : outside();
    if (bright) street.material.color.copy(air);
    else street.material.color.set(0xffffff);
  };
  return {
    halves,
    rest: [tubeMesh(board, lamps(0)), street],
    fold(open: number) {
      const wide = 1 + (folded - 1) * open;
      halves[0].scale.x = wide;
      halves[1].scale.x = -wide;
    },
  };
}

function glimpse(): THREE.Mesh {
  const { half, high } = SHAFT.opening;
  const shape = known('glimpse', () => {
    const kit = new TubeKit(false);
    const bands: readonly (readonly [number, number, number])[] = [
      [0, 0.3, 0x4a463c],
      [0.3, 0.42, 0x15100c],
      [0.42, 1.05, 0x5c1512],
      [1.05, 1.62, 0x8a6a40],
      [1.62, 1.8, 0x6e1a16],
      [1.8, high, 0x8d8064],
    ];
    for (const [low, top, colour] of bands)
      kit.glow(new THREE.PlaneGeometry(half * 2, top - low), colour, 1, [0, SHAFT.floor + (low + top) / 2, 0]);
    return kit.geometries()[1].translate(0, -SHAFT.rise, SHAFT.foot - 0.05);
  });
  return new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ vertexColors: true }));
}

/** Every material used below needs a sample here, prints one per gloss, or it compiles mid-ride. */
export function tubeSamples(): THREE.Mesh[] {
  const light = tubeLight([], 0, [0, 0, 1]);
  const sheet = outside();
  const dot = new THREE.BufferGeometry().setIndex([0, 1, 2]);
  for (const [name, size] of Object.entries({ position: 3, normal: 3, color: 3, uv: 2 }))
    dot.setAttribute(name, new THREE.Float32BufferAttribute(new Float32Array(size * 3), size));
  const bent = bentMaterial(light, SHAFT_BEND);
  const plain = new THREE.MeshBasicMaterial();
  const kinds = [
    ...[0.25, 0.3, 0.4, 0.85].map((gloss) => tubePrints(sheet, dot, light, gloss).material),
    ...[0.35, 0.8].map((gloss) => bentPrints(sheet, light, gloss, SHAFT_BEND)),
    bent,
    bentGlow(SHAFT_BEND),
    passingMaterial(light, { slide: { value: 0 }, cut: { value: new THREE.Vector2() } }),
    tubeGlass().material,
    plain,
  ].flat();
  return [
    ...kinds.map((material) => new THREE.Mesh(dot, material)),
    ...[bent, plain].map((material) => new THREE.InstancedMesh(dot, material, 1)),
  ];
}

const OPENS_IN = 900;
const nothing = () => undefined;
const AT_ONCE = 5000;

/** A few parts in each picture: the textures and buffers of all at once would hold one up. */
function understudies(root: THREE.Object3D) {
  const unseen = new Set<THREE.Mesh>();
  root.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    unseen.add(part);
    part.onAfterRender = () => {
      unseen.delete(part);
      part.onAfterRender = nothing;
    };
  });
  let undo: (() => void)[] = [];

  function offstage(mesh: THREE.Mesh) {
    const { onBeforeRender, frustumCulled } = mesh;
    mesh.frustumCulled = false;
    mesh.onBeforeRender = (...args) => {
      onBeforeRender.apply(mesh, args);
      mesh.matrixWorld.elements[13] -= 1e5;
      mesh.onAfterRender = () => {
        unseen.delete(mesh);
        mesh.matrixWorld.elements[13] += 1e5;
      };
    };
    undo.push(() => {
      Object.assign(mesh, { onBeforeRender, frustumCulled, onAfterRender: nothing });
    });
  }

  return {
    ready: () => unseen.size === 0,
    done: () => {
      for (const back of undo) back();
      undo = [];
    },
    next() {
      let corners = 0;
      for (const mesh of unseen) {
        if (corners > AT_ONCE) return;
        let hidden: THREE.Object3D | null = null;
        for (let at: THREE.Object3D | null = mesh; at && at !== root; at = at.parent) if (!at.visible) hidden = at;
        (hidden ?? mesh).traverse((part) => {
          if (!part.visible) {
            part.visible = true;
            undo.push(() => {
              part.visible = false;
            });
          }
          if (!(part instanceof THREE.Mesh)) return;
          offstage(part);
          corners += part.geometry.attributes.position.count;
        });
        if (hidden) return;
      }
    },
  };
}

function boreFor({ half, aside, top }: TrainPlan): BoreSize {
  const reach = Math.max(half + aside, half - aside) + 0.12;
  if (half <= 1.32) return { x: BORE.x, r: BORE.r };
  return { x: BORE.x, r: Math.max(BORE.r, Math.hypot(reach, top - 0.25 - BORE.y)) };
}

export function* raiseTubeRig(style: TunnelStyle, fine: boolean, calm: boolean): Steps<TubeRig> {
  const look = lookOf(style);
  const plan = trainOf(style);
  const size = boreFor(plan);
  const wellShapes = yield* shaftShapes(look, fine);
  const houseShapes = look.london ? yield* hallShapes(fine) : null;
  const stationShapes = yield* platformShapes(look, fine, size.r > BORE.r);
  const carShapes = yield* trainShapes(plan, fine);
  boreShape(size, fine);
  yield;
  const platform = createPlatform(stationShapes, look);
  const shaft = createShaft(wellShapes, look);
  yield;
  const train = createTrain(plan, carShapes, fine);
  yield;
  const bore: Bore = createBore(size, fine, calm);
  const gate = houseShapes ? gates(fine) : null;
  const halves = gate?.halves ?? [];
  const hall = houseShapes && gate ? [...hallBelow(houseShapes, fine), ...gate.rest] : [];
  const sketch = glimpse();

  const well = new THREE.Group();
  well.applyMatrix4(FROM_HOUSE);
  well.add(...shaft.parts, ...hall, ...halves, sketch);
  const station = new THREE.Group();
  station.add(platform.group, well);
  const line = new THREE.Group();
  line.add(station, bore.group);
  const root = new THREE.Group();
  root.name = 'tube-rig';
  root.add(line, train.group);
  root.traverse((part) => {
    if (part instanceof THREE.Mesh) markShared(part.geometry);
  });
  const extras = understudies(root);
  train.doors(1);
  train.lamps(1, 0);
  let view: TubeView = 'below';
  let unlocked = Number.POSITIVE_INFINITY;

  const rig: TubeRig = {
    root,
    plan,
    look,
    platform,
    shaft,
    train,
    tick() {
      const now = performance.now();
      shaft.run(now);
      if (unlocked < Number.POSITIVE_INFINITY) {
        const open = THREE.MathUtils.smoothstep(now - unlocked, 0, OPENS_IN);
        gate?.fold(open);
        if (open === 1) unlocked = Number.POSITIVE_INFINITY;
        for (const half of halves) half.visible = open < 1;
      }
      extras.done();
      extras.next();
    },
    ready: extras.ready,
    unlock() {
      unlocked = performance.now();
      for (const half of halves) half.visible = true;
    },
    show(next) {
      extras.done();
      view = next;
      const below = next === 'below';
      const near = below || next === 'hall';
      platform.group.visible = near;
      train.group.visible = near;
      sketch.visible = next === 'street';
      bore.group.visible = below;
      for (const part of [...hall, ...halves]) part.visible = below;
      for (const part of shaft.parts) part.visible = next !== 'ahead';
      gate?.fold(0);
      unlocked = Number.POSITIVE_INFINITY;
      root.traverse((part) => {
        part.renderOrder = below ? 0 : BEFORE_THE_STREET.wayDown;
      });
    },
    settle(house, depth) {
      if (depth === undefined) house.add(root);
      root.matrix.copy(TO_HOUSE);
      if (depth !== undefined) {
        house.updateWorldMatrix(true, false);
        root.matrix.premultiply(house.matrixWorld);
        root.matrix.elements[13] -= depth;
      }
      root.matrix.decompose(root.position, root.quaternion, root.scale);
    },
    run(metres, speed, away) {
      station.position.z = away;
      station.visible = view !== 'below' || Math.abs(away) < PLATFORM.half + SIGHT + 1;
      bore.run(metres, speed, [away - PLATFORM.half, away + PLATFORM.half]);
      train.roll(metres, away);
    },
    sway(aside, up, lean) {
      line.position.set(-aside, -up, 0);
      line.rotation.z = -lean;
    },
    dispose() {
      root.removeFromParent();
      root.traverse((part) => {
        if (part instanceof THREE.InstancedMesh) part.dispose();
        if (part instanceof THREE.Mesh) for (const material of [part.material].flat()) material.dispose();
      });
    },
  };
  rig.run(0, 0, 0);
  return rig;
}
