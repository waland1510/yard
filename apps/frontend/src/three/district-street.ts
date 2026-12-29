import * as THREE from 'three';
import { type Bystander, bystanders } from './bystanders';
import type { CordonStyle } from './cordon-styles';
import type { Direction } from './directions';
import { disposeLandmark } from './dispose-landmark';
import type { DistrictLook, Dressing } from './district-look';
import { atOnce, type Steps } from './in-turns';
import { markLamp } from './lamp-light';
import type { QualityTier } from './post-processing';
import { makeRng, pickFloat } from './rng';
import { StallKeeper } from './stall-keeper';
import { StreetAtlas } from './street-atlas';
import { CORDON, type Cordon, GATE_ROOM, layCordon } from './street-cordon';
import { markGround } from './street-decals';
import { belisha } from './street-furniture';
import { layGround } from './street-ground';
import { type Layer, LIT_LAYERS, lit, StreetKit } from './street-kit';
import type { Limit } from './street-limits';
import { streetMaterials } from './street-materials';
import { reflectsStreet } from './street-mirror';
import {
  ALL_DIRS,
  armSideQuadrant,
  FRONTAGE,
  PAVEMENT_Y,
  type Quadrant,
  quadrantAt,
  quadrantDirs,
  ROAD_HALF,
  rotYForDirection,
  SIDE_STREET,
} from './street-plan';
import { buildEmbankment, type RiverWater, riverWater } from './street-river';
import { isDecorated, type SeasonDress, seasonDress, stringsAlong } from './street-season';
import { cornerIsBuilt, courtReach, mouthOf, type StreetSite, stationFacing, terraceFrom } from './street-site';
import {
  type Corners,
  closeSideStreets,
  raiseCorners,
  raiseFarEnd,
  raiseTerraces,
  turnCorners,
} from './street-terraces';
import { STATION_FOOTPRINT } from './vehicles';
import { wetGround, wetUniforms } from './wet-ground';

interface Neighbour {
  corners: readonly Quadrant[];
  terracesFrom?: number | null;
  turns?: Corners;
  hidesBeacons?: boolean;
  stopShift?: Partial<Record<Direction, number>>;
  limits?: readonly Limit[];
  parapet?: number;
}

interface DistrictStreetOptions {
  nodeId: number;
  look: DistrictLook;
  name: string;
  roads: readonly Direction[];
  rivers: ReadonlySet<Direction>;
  stations: readonly { x: number; z: number }[];
  quality: QualityTier;
  set?: Neighbour;
  cordon?: CordonStyle;
}

interface DistrictStreet {
  group: THREE.Group;
  cordon: Cordon | null;
  tick: (t: number) => void;
  dispose: () => void;
}

const POSED = 0.6;
const LAMP_HEAD = 3.9;
const CLEAR_OF_DOORS = STATION_FOOTPRINT.width / 2 + 0.8;
const BEHIND_STATION = 3.6;
const PAST_THE_SET = 20;

const GLOBE = new THREE.SphereGeometry(1, 12, 8);

function beacon(kit: StreetKit) {
  if (kit.fine) {
    belisha(kit);
    return;
  }
  for (let i = 0; i < 7; i++) kit.slab('solid', i % 2 ? 0xf6f1e6 : 0x15161a, [0, i * 0.3 + 0.15, 0], [0.1, 0.3, 0.1]);
  kit.shape(GLOBE, 'pulse', lit(0xffa52e, 1.7), [0, 2.28, 0], [0.19, 0.19, 0.19]);
}

const DAY_SHADOWS: ReadonlySet<Layer> = new Set(['solid', 'cutout', 'leaf', 'bark', 'iron']);

function* drawn(kit: StreetKit, look: DistrictLook, atlas: StreetAtlas, quality: QualityTier, place: number) {
  const { materials, textures, breeze } = streetMaterials(look, atlas, quality, place);
  const wet = look.wet !== undefined;
  const meshes = new Map<Layer, THREE.Mesh>();
  for (const [layer, batch] of kit.layers) {
    if (batch.empty) continue;
    const mesh = new THREE.Mesh(batch.geometry(), materials[layer]);
    mesh.name = `street-${layer}`;
    const light = LIT_LAYERS.has(layer);
    mesh.castShadow = layer === 'wall' || (!wet && (DAY_SHADOWS.has(layer) || (kit.fine && layer === 'trim')));
    mesh.receiveShadow = !light && layer !== 'glass';
    if (layer === 'mark') mesh.renderOrder = 1;
    meshes.set(layer, mesh);
    yield;
  }
  const rooms = kit.glazing.meshes(look.shine);
  // Without them the sun would shine in at the back of a house and out of its front windows.
  for (const room of rooms) room.castShadow = true;
  return { materials, meshes, rooms, breeze, textures };
}

interface Kerbside {
  side: 1 | -1;
  from: number;
  lampsFrom: number;
  beacons: boolean;
  /** Distances along the arm to the stations that open onto this side. */
  doors: readonly number[];
  /** A bus stop or taxi rank stands here, further out than the first kerb furniture expects. */
  crowded: boolean;
  cordoned: boolean;
}

function kerbside(
  kit: StreetKit,
  look: DistrictLook,
  dressing: Dressing,
  season: SeasonDress | null,
  rng: () => number,
  { side, from, lampsFrom, beacons, doors, crowded, cordoned }: Kerbside
) {
  if (beacons) kit.at(side * (ROAD_HALF + 0.45), PAVEMENT_Y, ROAD_HALF + 2.3, 0, () => beacon(kit));
  const lamp = { ...look.lamps, hooded: true };
  let last = 0;
  for (let spot = 0; spot < 6; spot++) {
    const usual = ROAD_HALF + 3.2 + spot * 13;
    const z = doors.reduce((at, door) => (Math.abs(at - door) < CLEAR_OF_DOORS ? door + CLEAR_OF_DOORS : at), usual);
    if (z < lampsFrom || Math.abs(z - (SIDE_STREET.from + SIDE_STREET.to) / 2) < 6) continue;
    if (z !== last)
      kit.at(side * (ROAD_HALF + 0.55), PAVEMENT_Y, z, (-side * Math.PI) / 2, () => {
        dressing.lamp(kit, z < SIDE_STREET.from);
        if (isDecorated(kit, spot)) season?.lamp(kit, spot === 0);
        kit.light(lamp, [0, LAMP_HEAD, 0]);
      });
    last = z;
    if (z < from || z > SIDE_STREET.from || (spot === 0 && (doors.length > 0 || crowded || !kit.fine))) continue;
    const clearOfStop = spot === 0 && side === 1 ? 9 : 5.5;
    const further = z + clearOfStop;
    const gated = cordoned && further > GATE_ROOM.from && further < GATE_ROOM.to;
    kit.at(side * (ROAD_HALF + 0.65), PAVEMENT_Y, gated ? GATE_ROOM.from - 1.4 : further, (-side * Math.PI) / 2, () => {
      dressing.furniture?.(kit, spot === 0 ? kit.extra : rng, spot);
    });
  }
}

export const buildDistrictStreet = (options: DistrictStreetOptions): DistrictStreet =>
  atOnce(raiseDistrictStreet(options));

export function* raiseDistrictStreet(options: DistrictStreetOptions): Steps<DistrictStreet> {
  const { nodeId, look, name, roads, rivers, stations, quality, set } = options;
  const rng = makeRng(nodeId * 7919 + 131);
  const atlas = new StreetAtlas(2048, look.sheet);
  const dressing = look.dress(atlas, rng);
  const season = seasonDress(atlas);
  const kit = new StreetKit(quality === 'high', makeRng(nodeId * 6131 + 17), true);
  const group = new THREE.Group();
  group.name = `district-${name}`;
  const row = FRONTAGE + look.setback;
  const site: StreetSite = { roads, rivers, stations, scene: new Set(set?.corners), terracesFrom: set?.terracesFrom };
  const arms = ALL_DIRS.map((dir, arm) => ({ dir, arm, mouth: mouthOf(site, dir) }));
  const waters: RiverWater[] = [];
  const company: Bystander[] = [];
  const facesWholeSide = site.scene.size > 1;

  const setBack = (dir: Direction) =>
    stations.some(({ x, z }) => quadrantDirs(quadrantAt(x, z)).includes(dir)) ? BEHIND_STATION : 0;
  layGround(kit, look, site, { nodeId, setBack, waterside: dressing.waterside });
  yield;
  if (!look.markings) {
    const marked = arms.map(({ dir, mouth }) => {
      const walls = ([-1, 1] as const).map((side) =>
        cornerIsBuilt(site, armSideQuadrant(dir, side)) ? 0 : terraceFrom(site, dir, side)
      );
      return { dir, mouth, walls };
    });
    markGround(kit, { name, arms: marked, asphalt: look.road, road: 0.02, paving: PAVEMENT_Y });
    yield;
  }
  yield* raiseCorners(kit, dressing, site, rng);

  let current: Direction | undefined;
  function flood(dir: Direction, shore?: number) {
    current ??= dir;
    waters.push(riverWater(look, dir, waters.length * 0.003, quality, { shore, current }));
  }

  function layCourt(dir: Direction) {
    const away = setBack(dir);
    const reach = (side: 1 | -1) => courtReach(site, dir, side) - away;
    kit.at(0, 0, away, 0, () => {
      dressing.court(kit, rng, [reach(-1), reach(1)]);
      for (const one of (kit.fine && dressing.company?.people) || []) {
        const { x, z } = kit.world(one.at[0], 0, one.at[1]);
        company.push({ ...one, at: [x, z], yaw: one.yaw + rotYForDirection(dir) });
      }
    });
    if (kit.fine && dressing.waterside) flood(dir, dressing.waterside.basin);
  }

  function* raiseRoad(dir: Direction): Steps<void> {
    yield* raiseTerraces(kit, dressing, site, dir, row, rng);
    for (const side of [-1, 1] as const) {
      const beside = site.scene.has(armSideQuadrant(dir, side));
      const from = beside ? (terraceFrom(site, dir, side) ?? Number.POSITIVE_INFINITY) : 0;
      kerbside(kit, look, dressing, season, rng, {
        side,
        from,
        lampsFrom: beside && facesWholeSide && from < SIDE_STREET.to + 1 ? PAST_THE_SET : from,
        beacons: look.markings !== 'none' && look.beacons !== false && !(beside && set?.hidesBeacons),
        doors: stations
          .filter((at) => stationFacing({ ...site, stations: [at] }, dir, side))
          .map(({ x, z }) => Math.max(Math.abs(x), Math.abs(z))),
        crowded: side === 1 && set?.stopShift?.[dir] !== undefined,
        cordoned: options.cordon !== undefined,
      });
      yield;
    }
    const enclosed = !([-1, 1] as const).some((side) => site.scene.has(armSideQuadrant(dir, side)));
    const walls = ([-1, 1] as const).map((side) =>
      cornerIsBuilt(site, armSideQuadrant(dir, side)) ? 0 : (terraceFrom(site, dir, side) ?? 0) + 0.3
    );
    for (
      let z = Math.max(15, ...walls);
      enclosed && dressing.overhead && z < SIDE_STREET.from;
      z += pickFloat(rng, 9, 12)
    )
      dressing.overhead(kit, rng, z);
    if (enclosed && season) for (const z of stringsAlong(kit)) season.across(kit, z);
  }

  function* raiseArm({ dir, arm, mouth }: (typeof arms)[number]): Steps<void> {
    if (mouth === 'river') {
      buildEmbankment(kit, look, dressing, site, { dir, nodeId });
      flood(dir);
    }
    if (mouth === 'court') layCourt(dir);
    if (mouth === 'road') yield* raiseRoad(dir);
    if (mouth === 'road' || mouth === 'court') dressing.skyline?.(kit, rng, arm);
    yield;
  }

  for (const arm of arms) yield* kit.atInTurns(0, 0, 0, rotYForDirection(arm.dir), raiseArm(arm));
  for (const { dir, mouth } of arms) {
    if (mouth !== 'road') continue;
    const arm = { dir, row, rng: makeRng(nodeId * 2903 + ALL_DIRS.indexOf(dir) * 71) };
    kit.at(0, 0, 0, rotYForDirection(dir), () => {
      closeSideStreets(kit, dressing, site, arm);
      if (set?.turns) turnCorners(kit, dressing, site, arm, set.turns);
    });
    yield;
  }
  // After all the terraces: every house uses up a shop, and the fine tier builds more of them here.
  for (const { dir, mouth } of arms) {
    if (mouth !== 'road') continue;
    yield* kit.atInTurns(0, 0, 0, rotYForDirection(dir), raiseFarEnd(kit, dressing, site, { dir, row, nodeId }));
  }

  const houses = (dir: Direction, side: 1 | -1) => {
    const from = terraceFrom(site, dir, side);
    return from !== null && from <= CORDON + 1 ? row : null;
  };
  const hang =
    options.cordon &&
    layCordon(kit, options.cordon, {
      roads,
      houses,
      limits: set?.limits,
      parapet: set?.parapet,
      shine: look.shine,
    });
  yield;
  const { materials, meshes, rooms, breeze, textures } = yield* drawn(
    kit,
    look,
    atlas,
    quality,
    makeRng(nodeId * 37)()
  );
  const cordon = hang?.(materials) ?? null;
  if (cordon) group.add(...cordon.parts);
  const stalls = kit.stalls.length > 0 ? new StallKeeper(kit.stalls, meshes, materials) : null;
  // Before the meshes: footing.ts surveys the last child first, and stalls get built meanwhile.
  if (stalls) group.add(stalls);
  group.add(...meshes.values(), ...rooms, ...waters.map(({ mesh }) => mesh));
  for (const { position, ...spec } of kit.lamps) markLamp(group, spec, position);
  const crowd = new THREE.Group();
  const linger =
    dressing.company && company.length > 0
      ? bystanders(crowd, {
          seed: nodeId * 4729 + 3,
          quality,
          wardrobe: dressing.company.wardrobe,
          distant: true,
          ground: PAVEMENT_Y,
          people: company,
        })
      : null;
  if (linger) group.add(crowd);
  if (look.wet !== undefined && quality === 'high') {
    const wet = wetUniforms(nodeId);
    for (const layer of ['road', 'paving', 'trim', 'mark'] as const) wetGround(materials[layer], wet, look.wet);
    reflectsStreet(group, wet);
  }

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    group,
    cordon,
    tick: (time) => {
      const t = still ? POSED : time;
      const breath = 0.5 + 0.5 * Math.sin(t * 2.6);
      materials.pulse.color.setScalar(0.35 + 0.65 * breath);
      const step = THREE.MathUtils.smoothstep(Math.sin(t * 2.1), -0.12, 0.12);
      materials.beat.color.setScalar(0.06 + 0.94 * step);
      materials.offbeat.color.setScalar(1 - 0.94 * step);
      breeze.value = t;
      for (const water of waters) water.time.value = t;
      linger?.(t);
    },
    dispose: () => {
      cordon?.dispose();
      stalls?.dispose();
      for (const mesh of [...meshes.values(), ...rooms, ...waters.map(({ mesh }) => mesh)]) mesh.geometry.dispose();
      for (const material of [
        ...Object.values(materials),
        ...[...rooms, ...waters.map(({ mesh }) => mesh)].map(({ material }) => material),
      ])
        material.dispose();
      for (const texture of textures) texture.dispose();
      disposeLandmark(crowd, []);
    },
  };
}
