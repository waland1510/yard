// Per-transport stop builders for the FPV intersection. Each returns a single Group
// already positioned/oriented for the given direction, so the caller just adds it.
//
// Conventions:
// - Geometry/material instances are pushed into the caller's addGeo/addMat collectors so
//   intersection's dispose() releases them in the existing path.
// - CanvasTextures are NOT added to the material collector (their map is a texture, not a
//   material); they're disposed when the parent material is disposed because
//   MeshStandardMaterial.dispose() does not auto-dispose its .map. We attach them to the
//   returned group via userData.__textures so the intersection can sweep them on dispose.
// - All builders use a per-stop seeded RNG so per-node geometry stays stable across
//   rebuilds within a turn.

import * as THREE from 'three';
import { BOND_STREET, OXFORD_CIRCUS, TOWER_BRIDGE, WESTMINSTER } from '../core/map-data';
import {
  makeChequerTexture,
  makePierSignTexture,
  makeRoundelTexture,
  makeRouteFlagTexture,
  makeTextTexture,
} from './canvas-textures';
import { DIRECTION_FORWARD, type Direction } from './directions';
import { TAXI_BLACK } from './palette';
import { dressPier, mooringLine } from './pier-fittings';
import { NAME_BOARD, pierNameBoard, pierPrints } from './pier-prints';
import { litPrints } from './print-book';
import { DECK, GATE, gangways, timberPier } from './river-pier';
import { makeRng, pickFrom, pickInt } from './rng';
import { liveryFor, type StopLivery } from './stop-liveries';
import { signMark } from './street-decals';
import { bevelled, castBollard, standalone, turned } from './street-furniture';
import type { StreetKit } from './street-kit';
import { BUILDING_LINE, ROAD_HALF } from './street-plan';

type AddGeo = <T extends THREE.BufferGeometry>(g: T) => T;
type AddMat = <T extends THREE.Material>(m: T) => T;

const CURB_OFFSET = BUILDING_LINE - 0.6;
/** Between the first street lamp and the shops' awnings, either of which would hide the sign from the crossing. */
const RANK = { along: ROAD_HALF + 5.2, out: ROAD_HALF + 1.2 } as const;
/** In a bus stop's own frame. */
const POST = { x: -1.32, z: -2.35 } as const;
const SHELTERED = 0.6;
const SHELTER = { x: -0.95, from: -1.95, to: 0.95, deep: 1.16, tall: 2.42 } as const;
/** Between their shop windows and the kerb there is only room for the crowd. */
const POST_ONLY: ReadonlySet<number> = new Set([OXFORD_CIRCUS, BOND_STREET]);

interface StopBuildCtx {
  nodeId: number;
  dir: Direction;
  addGeo: AddGeo;
  addMat: AddMat;
  textures: THREE.Texture[];
  fine: boolean;
  livery: StopLivery;
}

function applyDirection(group: THREE.Group, dir: Direction) {
  const fwd = DIRECTION_FORWARD[dir];
  const yaw = Math.atan2(fwd.x, fwd.z);
  group.rotation.y = yaw;
}

function curbAnchor(dir: Direction, side: 1 | -1, alongOffset: number, out = CURB_OFFSET): THREE.Vector3 {
  // `side` flips which side of the road the stop sits on. Convention: side=1 means the
  // right-hand side when walking forward.
  const fwd = DIRECTION_FORWARD[dir];
  const right = new THREE.Vector3(0, 1, 0).cross(fwd).normalize();
  return fwd
    .clone()
    .multiplyScalar(alongOffset)
    .add(right.multiplyScalar(side * out));
}

// Stop groups are yawed so local +Z points down the arm, away from the player. A textured
// plane facing +Z therefore shows the player its back, with the text mirrored. Signs are
// built as two front-facing planes back to back so both approaches read correctly.
function addTwoSidedSign(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  position: THREE.Vector3,
  yaw = 0,
  apart = 0
) {
  material.side = THREE.FrontSide;
  for (const flip of [0, Math.PI]) {
    const face = new THREE.Mesh(geometry, material);
    face.position.copy(position);
    face.rotation.y = yaw + flip;
    face.translateZ(apart);
    parent.add(face);
  }
}

const RANK_FINIAL = [
  [0.05, 0],
  [0.06, 0.03],
  [0.03, 0.05],
  [0.045, 0.09],
  [0.03, 0.12],
  [0.001, 0.13],
] as const;

/** A street lamp a few steps away bleaches white enamel, so it is painted darker and glows a little. */
const enamelled = (sign: THREE.Texture) =>
  new THREE.MeshStandardMaterial({
    map: sign,
    color: 0x747474,
    emissive: 0xffffff,
    emissiveMap: sign,
    emissiveIntensity: 0.24,
  });

function trackTexture(ctx: StopBuildCtx, tex: THREE.Texture) {
  ctx.textures.push(tex);
  return tex;
}

// ---------------------------------------------------------------------------
// TAXI
// ---------------------------------------------------------------------------
export function buildTaxiStop(ctx: StopBuildCtx): THREE.Group {
  const { addGeo, addMat } = ctx;
  const { board, chequer, iron, finial, ...rank } = ctx.livery.taxi;
  const group = new THREE.Group();
  group.name = `taxi-stop-${ctx.nodeId}-${ctx.dir}`;

  const depth = ctx.fine ? 0.056 : 0.066;

  // Sign plate — both faces emissive so the letters glow in fog
  const signTex = trackTexture(ctx, board());
  const signMat = addMat(
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissive: 0xfff4cc,
      emissiveMap: signTex,
      emissiveIntensity: 0.5,
      side: THREE.DoubleSide,
    })
  );
  addTwoSidedSign(group, addGeo(new THREE.PlaneGeometry(0.9, 0.45)), signMat, new THREE.Vector3(0, 2.5, 0), 0, depth);

  // Chequered band beneath the sign
  const chequerTex = trackTexture(ctx, makeChequerTexture(24, 2, ...chequer));
  const chequerMat = addMat(enamelled(chequerTex));
  addTwoSidedSign(
    group,
    addGeo(new THREE.PlaneGeometry(0.9, 0.1)),
    chequerMat,
    new THREE.Vector3(0, 2.22, 0),
    0,
    depth
  );

  if (ctx.fine) {
    const frame = (kit: StreetKit) => {
      kit.rod('iron', iron, [0, 0, 0], [0, 2.2, 0], 0.055);
      for (const [w, h, y] of [
        [0.98, 0.045, 2.75],
        [0.98, 0.045, 2.15],
      ])
        kit.shape(bevelled(w, h, 0.13, 0.012), 'iron', iron, [0, y, 0], [1, 1, 1]);
      for (const x of [-0.47, 0.47])
        kit.shape(bevelled(0.045, 0.6, 0.13, 0.012), 'iron', iron, [x, 2.45, 0], [1, 1, 1]);
      kit.shape(bevelled(0.92, 0.58, 0.1, 0.01), 'iron', iron, [0, 2.45, 0], [1, 1, 1]);
      if (finial) finial(kit, [0, 2.77, 0]);
      else kit.shape(turned('rank finial', RANK_FINIAL, 10), 'iron', iron, [0, 2.76, 0], [1, 1, 1]);
      for (const z of [-0.75, 0.75]) castBollard(kit, -0.3, z, rank.bollard);
    };
    group.add(standalone(frame, addMat));
    group.position.copy(curbAnchor(ctx.dir, 1, RANK.along, RANK.out));
    applyDirection(group, ctx.dir);
    return group;
  }

  const blackMat = addMat(new THREE.MeshStandardMaterial({ color: iron, roughness: 0.5, metalness: 0.5 }));
  const pole = new THREE.Mesh(addGeo(new THREE.CylinderGeometry(0.05, 0.06, 2.6, 10)), blackMat);
  pole.position.y = 1.3;
  pole.castShadow = true;
  group.add(pole);

  // Kerb bollard
  const bollard = new THREE.Mesh(addGeo(new THREE.CylinderGeometry(0.12, 0.14, 0.7, 8)), blackMat);
  bollard.position.set(0.4, 0.35, 0);
  bollard.castShadow = true;
  group.add(bollard);

  // Place on the right-hand curb of the arm, ~5m down from the intersection mouth
  group.position.copy(curbAnchor(ctx.dir, 1, RANK.along, RANK.out));
  applyDirection(group, ctx.dir);
  return group;
}

// ---------------------------------------------------------------------------
// BUS
// ---------------------------------------------------------------------------
export function buildBusStop(ctx: StopBuildCtx): THREE.Group {
  const { addGeo, addMat } = ctx;
  const rng = makeRng(ctx.nodeId * 8311 + ctx.dir.length * 13);
  const group = new THREE.Group();
  group.name = `bus-stop-${ctx.nodeId}-${ctx.dir}`;

  const { bus } = ctx.livery;
  // Pole
  const redMat = addMat(
    new THREE.MeshStandardMaterial({ color: bus.pole, emissive: bus.ring, emissiveIntensity: 0.2, roughness: 0.7 })
  );
  const pole = new THREE.Mesh(addGeo(new THREE.CylinderGeometry(0.06, 0.07, 3.2, 12)), redMat);
  pole.position.set(POST.x, 1.6, POST.z);
  pole.castShadow = true;
  group.add(pole);

  // Roundel head (double-sided)
  const roundelTex = trackTexture(
    ctx,
    bus.head?.() ?? makeRoundelTexture({ ringColor: bus.ring, barColor: bus.bar, barText: bus.name })
  );
  const roundelMat = addMat(enamelled(roundelTex));
  roundelMat.transparent = true;
  addTwoSidedSign(
    group,
    addGeo(new THREE.CircleGeometry(0.45, 32)),
    roundelMat,
    new THREE.Vector3(POST.x, 3.0, POST.z),
    0,
    0.08
  );

  // Route-number flag plate (perpendicular to roundel — sticks out sideways so the
  // FPV from the road catches it at an angle)
  const routes = [pickInt(rng, 10, 99), pickInt(rng, 100, 299), pickInt(rng, 10, 99)];
  const flagTex = trackTexture(ctx, makeRouteFlagTexture(bus.routes(routes)));
  const flagMat = addMat(enamelled(flagTex));
  addTwoSidedSign(
    group,
    addGeo(new THREE.PlaneGeometry(0.55, 0.7)),
    flagMat,
    new THREE.Vector3(POST.x + 0.32, 2.3, POST.z),
    Math.PI / 2
  );

  if (rng() < SHELTERED && !POST_ONLY.has(ctx.nodeId)) {
    const { x, from, to, deep } = SHELTER;
    const [wall, middle, long] = [x + deep / 2, (from + to) / 2, to - from];
    const shelterRoof = new THREE.Mesh(
      addGeo(new THREE.BoxGeometry(deep + 0.16, 0.06, long + 0.16)),
      addMat(new THREE.MeshStandardMaterial({ color: 0xbfd6e4, transparent: true, opacity: 0.45, roughness: 0.15 }))
    );
    shelterRoof.position.set(x, 2.5, middle);
    group.add(shelterRoof);
    const back = new THREE.Mesh(
      addGeo(new THREE.BoxGeometry(0.04, 1.6, long)),
      addMat(new THREE.MeshStandardMaterial({ color: 0xbfd6e4, transparent: true, opacity: 0.35 }))
    );
    back.position.set(wall, 1.7, middle);
    group.add(back);
    for (const z of [from, to]) {
      const post = new THREE.Mesh(addGeo(new THREE.CylinderGeometry(0.04, 0.04, 2.5, 8)), redMat);
      post.position.set(wall, 1.25, z);
      group.add(post);
    }
    // Bench
    const bench = new THREE.Mesh(
      addGeo(new THREE.BoxGeometry(0.4, 0.06, 1.6)),
      addMat(new THREE.MeshStandardMaterial({ color: TAXI_BLACK, roughness: 0.7 }))
    );
    bench.position.set(wall - 0.3, 0.45, middle);
    group.add(bench);
  }

  // The bus's name painted on the road below the pole
  const paintTex = trackTexture(
    ctx,
    makeTextTexture(bus.onRoad, {
      width: 512,
      height: 128,
      bg: '#2a2a2e',
      fg: '#f4efe2',
      fontPx: 80,
    })
  );
  const paintMat = addMat(new THREE.MeshStandardMaterial({ map: paintTex, roughness: 0.9 }));
  const paint = new THREE.Mesh(addGeo(new THREE.PlaneGeometry(2.4, 0.7)), paintMat);
  paint.rotation.x = -Math.PI / 2;
  paint.position.set(0, 0.012, 1.5);
  group.add(paint);

  group.position.copy(curbAnchor(ctx.dir, 1, ROAD_HALF + 8));
  applyDirection(group, ctx.dir);
  return group;
}

const STOP_POST = [
  [0.075, 0],
  [0.075, 0.05],
  [0.045, 0.08],
  [0.045, 3.05],
  [0.03, 3.09],
  [0.001, 3.1],
] as const;

function shelterFrame(kit: StreetKit, { steel, fascia, bench }: StopLivery['bus']) {
  const { x, from, to, deep, tall } = SHELTER;
  const [back, front, middle, long] = [x + deep / 2, x - deep / 2, (from + to) / 2, to - from];
  const bar = (w: number, h: number, d: number, at: readonly [number, number, number], colour: number = steel) =>
    kit.shape(bevelled(w, h, d, 0.01), 'iron', colour, at, [1, 1, 1]);
  bar(deep + 0.16, 0.05, long + 0.16, [x, tall, middle]);
  bar(0.05, 0.19, long + 0.2, [front - 0.08, tall - 0.02, middle], fascia);
  bar(0.05, 0.12, long + 0.2, [back + 0.08, tall, middle]);
  for (const z of [from, middle, to]) bar(0.06, tall, 0.06, [back, tall / 2, z]);
  bar(0.06, tall, 0.06, [front, tall / 2, to]);
  for (const y of [0.32, 2.2]) bar(0.035, 0.05, long, [back, y, middle]);
  for (const y of [0.32, 2.2]) bar(deep, 0.05, 0.035, [x, y, to]);
  kit.at(back - 0.32, 0, middle + 0.35, -Math.PI / 2, () => {
    kit.shape(bevelled(1.5, 0.035, 0.24, 0.012), 'iron', bench, [0, 0.52, 0], [1, 1, 1]);
    for (const dx of [-0.6, 0.6])
      kit.shape(bevelled(0.05, 0.5, 0.05, 0.01), 'iron', steel, [dx, 0.26, -0.06], [1, 1, 1]);
  });
}

function buildBusShelter(ctx: StopBuildCtx): THREE.Group {
  const { addGeo, addMat } = ctx;
  const rng = makeRng(ctx.nodeId * 8311 + ctx.dir.length * 13);
  const group = new THREE.Group();
  group.name = `bus-stop-${ctx.nodeId}-${ctx.dir}`;
  const routes = [pickInt(rng, 10, 99), pickInt(rng, 100, 299), pickInt(rng, 10, 99)];
  const sheltered = rng() < SHELTERED && !POST_ONLY.has(ctx.nodeId);
  const { x: px, z: pz } = POST;
  const flag = px + 0.36;

  const { bus } = ctx.livery;
  const roundel = trackTexture(
    ctx,
    bus.head?.() ?? makeRoundelTexture({ ringColor: bus.ring, barColor: bus.bar, barText: bus.name, board: '#f4efe2' })
  );
  addTwoSidedSign(
    group,
    addGeo(new THREE.PlaneGeometry(0.54, 0.54)),
    addMat(enamelled(roundel)),
    new THREE.Vector3(flag, 2.76, pz),
    0,
    0.019
  );
  const tiles = trackTexture(ctx, makeRouteFlagTexture(bus.routes(routes)));
  addTwoSidedSign(
    group,
    addGeo(new THREE.PlaneGeometry(0.5, 0.48)),
    addMat(enamelled(tiles)),
    new THREE.Vector3(flag, 2.17, pz),
    0,
    0.019
  );

  const post = (kit: StreetKit) => {
    kit.shape(turned('bus stop post', STOP_POST, 12, true), 'iron', bus.post, [px, 0, pz], [1, 1, 1]);
    bus.finial?.(kit, [px, 3.1, pz]);
    kit.shape(bevelled(0.58, 0.6, 0.03, 0.008), 'iron', 0x26282b, [flag, 2.76, pz], [1, 1, 1]);
    kit.shape(bevelled(0.58, 0.56, 0.03, 0.008), 'iron', 0x26282b, [flag, 2.17, pz], [1, 1, 1]);
    kit.shape(bevelled(0.42, 0.62, 0.05, 0.012), 'iron', 0x26282b, [px, 1.4, pz - 0.06], [1, 1, 1]);
    kit.at(px, 0, pz - 0.087, Math.PI, () => signMark(kit, 'plate', [0, 1.4, 0], [0.36, 0.56]));
    if (sheltered) shelterFrame(kit, bus);
  };
  group.add(standalone(post, addMat));

  if (sheltered) {
    const { x, from, to, deep } = SHELTER;
    const glass = addMat(
      new THREE.MeshStandardMaterial({
        color: 0x9fb4bb,
        transparent: true,
        opacity: 0.24,
        roughness: 0.08,
        metalness: 0.1,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    const wall = new THREE.Mesh(addGeo(new THREE.PlaneGeometry(to - from, 1.88)), glass);
    wall.rotation.y = Math.PI / 2;
    wall.position.set(x + deep / 2, 1.26, (from + to) / 2);
    const end = new THREE.Mesh(addGeo(new THREE.PlaneGeometry(deep, 1.88)), glass);
    end.position.set(x, 1.26, to);
    group.add(wall, end);
  }
  group.position.copy(curbAnchor(ctx.dir, 1, ROAD_HALF + 8));
  applyDirection(group, ctx.dir);
  return group;
}

export function buildRiverPier(ctx: StopBuildCtx): THREE.Group {
  const { addGeo, addMat } = ctx;
  const rng = makeRng(ctx.nodeId * 6121 + ctx.dir.length * 41);
  const group = new THREE.Group();
  group.name = `pier-${ctx.nodeId}-${ctx.dir}`;
  const pierName =
    ctx.nodeId === TOWER_BRIDGE
      ? ctx.livery.pier.tower
      : ctx.nodeId === WESTMINSTER
        ? ctx.livery.pier.westminster
        : pickFrom(rng, ctx.livery.pier.names);
  // 6.0 is the middle of GANGWAY in `street-river`, the way down to this pier.
  const fwd = DIRECTION_FORWARD[ctx.dir];
  const right = new THREE.Vector3(0, 1, 0).cross(fwd).normalize();
  group.position.copy(fwd.clone().multiplyScalar(ROAD_HALF + 0.6)).add(right.multiplyScalar(6.0));
  applyDirection(group, ctx.dir);
  if (ctx.fine) {
    const { paint, berth } = ctx.livery.pier;
    const size = { width: 2.6, from: 0.3, to: 8.3 };
    let notices = new THREE.BufferGeometry();
    group.add(
      standalone((kit) => {
        timberPier(kit, size, paint);
        notices = dressPier(kit, size, paint);
        if (!berth) mooringLine(kit, [-1.0, DECK + 0.12, 7.78], [-2.2, 1.02, 7.2], 0.12);
      }, addMat)
    );
    const prints = addMat(litPrints(pierPrints.picture(), { night: 0.2, day: 0.03 }));
    group.add(new THREE.Mesh(addGeo(notices), prints));
    addTwoSidedSign(
      group,
      addGeo(new THREE.PlaneGeometry(NAME_BOARD.wide, NAME_BOARD.tall)),
      addMat(litPrints(trackTexture(ctx, pierNameBoard(pierName, paint.iron)), { night: 0.22, day: 0.03 })),
      new THREE.Vector3(0, 2.62, 0.42),
      0,
      0.027
    );
    return group;
  }

  const signTex = trackTexture(ctx, makePierSignTexture(pierName));
  const signMat = addMat(new THREE.MeshStandardMaterial({ map: signTex, side: THREE.DoubleSide }));
  const plankMatA = addMat(new THREE.MeshStandardMaterial({ color: 0x6e4a25, roughness: 0.95 }));
  const plankMatB = addMat(new THREE.MeshStandardMaterial({ color: 0x7a5530, roughness: 0.95 }));
  const skirtMat = addMat(new THREE.MeshStandardMaterial({ color: 0x4a3a25, roughness: 1 }));
  const ironMat = addMat(
    new THREE.MeshStandardMaterial({ color: ctx.livery.pier.rails, roughness: 0.55, metalness: 0.3 })
  );
  const cleatMat = addMat(new THREE.MeshStandardMaterial({ color: 0x2a2a2c, roughness: 0.6, metalness: 0.7 }));

  const PIER_LEN = 8;
  const PIER_WIDTH = 2.6;

  // Substructure skirt (visible at the edges)
  const skirt = new THREE.Mesh(addGeo(new THREE.BoxGeometry(PIER_WIDTH, 0.25, PIER_LEN + 0.1)), skirtMat);
  skirt.position.set(0, 0.07, PIER_LEN / 2 + 0.3);
  group.add(skirt);

  // 6 planks side by side
  const plankCount = 6;
  const plankW = (PIER_WIDTH - 0.1) / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const plank = new THREE.Mesh(
      addGeo(new THREE.BoxGeometry(plankW * 0.95, 0.08, PIER_LEN)),
      i % 2 === 0 ? plankMatA : plankMatB
    );
    plank.position.set(-PIER_WIDTH / 2 + plankW / 2 + i * plankW, 0.22 + (i % 3) * 0.003, PIER_LEN / 2 + 0.3);
    plank.receiveShadow = true;
    plank.castShadow = true;
    group.add(plank);
  }

  // Victorian iron railings — balusters + top rail, both long edges
  const balusterCount = 6;
  for (const side of [-1, 1]) {
    for (let i = 0; i < balusterCount; i++) {
      const t = (i + 0.5) / balusterCount;
      const z = 0.3 + t * (PIER_LEN - 0.2);
      if (side < 0 && z > GATE.from && z < GATE.to) continue;
      const baluster = new THREE.Mesh(addGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 8)), ironMat);
      baluster.position.set(side * (PIER_WIDTH / 2 - 0.08), 0.7, z);
      group.add(baluster);
      // Finial cap
      const finial = new THREE.Mesh(addGeo(new THREE.SphereGeometry(0.07, 12, 10)), ironMat);
      finial.position.set(side * (PIER_WIDTH / 2 - 0.08), 1.18, z);
      group.add(finial);
    }
    const ends = [0.4, PIER_LEN + 0.2] as const;
    const rails = side < 0 ? [[ends[0], GATE.from] as const, [GATE.to, ends[1]] as const] : [ends];
    for (const [from, to] of rails) {
      const topRail = new THREE.Mesh(addGeo(new THREE.CylinderGeometry(0.045, 0.045, to - from, 10)), ironMat);
      topRail.rotation.x = Math.PI / 2;
      topRail.position.set(side * (PIER_WIDTH / 2 - 0.08), 1.15, (from + to) / 2);
      group.add(topRail);
    }
  }
  group.add(standalone((kit) => gangways(kit, ctx.livery.pier.paint), addMat));

  addTwoSidedSign(group, addGeo(new THREE.PlaneGeometry(2.36, 0.81)), signMat, new THREE.Vector3(0, 2.6, 0.55));
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(addGeo(new THREE.CylinderGeometry(0.045, 0.045, 2.85, 8)), ironMat);
    post.position.set(side * (PIER_WIDTH / 2 - 0.08), 1.6, 0.55);
    group.add(post);
  }

  // Mooring cleat at the deck edge
  const cleatBar = new THREE.Mesh(addGeo(new THREE.BoxGeometry(0.4, 0.18, 0.12)), cleatMat);
  cleatBar.position.set(PIER_WIDTH / 2 - 0.25, 0.35, PIER_LEN - 0.3);
  group.add(cleatBar);
  for (const dz of [-0.12, 0.12]) {
    const stub = new THREE.Mesh(addGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 10)), cleatMat);
    stub.position.set(PIER_WIDTH / 2 - 0.25, 0.32, PIER_LEN - 0.3 + dz);
    group.add(stub);
  }

  return group;
}

// ---------------------------------------------------------------------------
// Dispatcher
// ---------------------------------------------------------------------------
export type StopKind = 'taxi' | 'bus' | 'underground' | 'river';

export function buildStop(
  kind: Exclude<StopKind, 'underground'>,
  nodeId: number,
  dir: Direction,
  addGeo: AddGeo,
  addMat: AddMat,
  textures: THREE.Texture[],
  fine = false,
  theme = 'classic'
): THREE.Group {
  const ctx: StopBuildCtx = { nodeId, dir, addGeo, addMat, textures, fine, livery: liveryFor(theme) };
  switch (kind) {
    case 'taxi':
      return buildTaxiStop(ctx);
    case 'bus':
      return ctx.fine ? buildBusShelter(ctx) : buildBusStop(ctx);
    case 'river':
      return buildRiverPier(ctx);
  }
}
