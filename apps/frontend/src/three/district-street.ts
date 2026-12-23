import * as THREE from 'three';
import { makeAsphaltTexture, makeGrassTexture, makePavingTexture } from './canvas-textures';
import type { Direction } from './directions';
import type { DistrictLook } from './district-look';
import { LOOKS } from './district-looks';
import type { District } from './districts';
import { skipContactShadows } from './mesh-flags';
import type { QualityTier } from './post-processing';
import { makeRng, pickFloat } from './rng';
import { StreetAtlas, wallTexture } from './street-atlas';
import { buildHouse, type House } from './street-houses';
import { type Layer, lit, StreetKit } from './street-kit';
import {
  ALL_DIRS,
  ARM_LENGTH,
  armSideQuadrant,
  FRONTAGE,
  QUADRANTS,
  type Quadrant,
  quadrantDirs,
  quadrantSign,
  ROAD_HALF,
  rotYForDirection,
  SIDE_STREET,
} from './street-plan';
import { wetGround } from './wet-ground';

interface DistrictStreetOptions {
  nodeId: number;
  district: District;
  roads: readonly Direction[];
  rivers: ReadonlySet<Direction>;
  stations: ReadonlySet<Quadrant>;
  quality: QualityTier;
}

interface DistrictStreet {
  group: THREE.Group;
  tick: (t: number) => void;
  dispose: () => void;
}

const KERB = 0.11;
const PAVEMENT_Y = 0.05;
const CORNER = 10;
const CUT = 2.7;
const BESIDE_STATION = 16.4;
const BESIDE_RIVER = 20;
/** Point lights in every district street, stations' own included, so that no shader is rebuilt between stops. */
const LIGHTS = 4;
const FAR_SIDE = 60;
const POSED = 0.6;

function boxJunction(kit: StreetKit) {
  const half = ROAD_HALF - 0.35;
  kit.at(0, 0.017, 0, 0, () => {
    for (let c = -half * 2 + 1.55; c < half * 2; c += 1.55) {
      const [a, b] = [Math.max(-half, c - half), Math.min(half, c + half)];
      for (const turn of [1, -1]) {
        const w = 0.075;
        kit.sheet('trim', 0xc9a42f, [a * turn - w, 0, c - a], [w * 2, 0, 0], [(b - a) * turn, 0, a - b]);
      }
    }
  });
}

function layRoads(kit: StreetKit, look: DistrictLook, roads: readonly Direction[], rivers: ReadonlySet<Direction>) {
  const { road, paving } = look;
  const kerb = 0x9a958b;
  kit.floor('road', road, -ROAD_HALF, -ROAD_HALF, ROAD_HALF, ROAD_HALF, 0.01);
  if (roads.length > 2) boxJunction(kit);
  for (const dir of ALL_DIRS) {
    if (rivers.has(dir)) continue;
    const open = roads.includes(dir);
    kit.at(0, 0, 0, rotYForDirection(dir), () => {
      if (!open) {
        kit.floor('paving', paving, -FRONTAGE - 2, ROAD_HALF, FRONTAGE + 2, 24, PAVEMENT_Y);
        kit.box('trim', kerb, [0, 0, ROAD_HALF + 0.12], [ROAD_HALF * 2, KERB, 0.24]);
        return;
      }
      kit.floor('road', road, -ROAD_HALF, ROAD_HALF, ROAD_HALF, ARM_LENGTH + 2, 0.01);
      for (const side of [-1, 1]) {
        const [a, b] = [side * ROAD_HALF, side * (FRONTAGE + 3.4)];
        for (const [from, to] of [
          [ROAD_HALF, SIDE_STREET.from],
          [SIDE_STREET.to, ARM_LENGTH + 2],
        ]) {
          kit.floor('paving', paving, Math.min(a, b), from, Math.max(a, b), to, PAVEMENT_Y);
          kit.box('trim', kerb, [a + side * 0.12, 0, (from + to) / 2], [0.24, KERB, to - from]);
          kit.floor('trim', 0xe2bd3e, a - side * 0.32 - 0.05, from + 5.4, a - side * 0.32 + 0.05, to, 0.017);
          kit.floor('trim', 0xe2bd3e, a - side * 0.54 - 0.05, from + 5.4, a - side * 0.54 + 0.05, to, 0.017);
        }
        const far = side * FAR_SIDE;
        kit.floor('paving', paving, Math.min(b, far), SIDE_STREET.from, Math.max(b, far), SIDE_STREET.from + 1.5, 0.04);
        kit.floor('road', road, Math.min(a, far), SIDE_STREET.from, Math.max(a, far), SIDE_STREET.to, 0.01);
      }
      for (let z = ROAD_HALF + 6; z < ARM_LENGTH; z += 4.4) kit.floor('trim', 0xe8e4d8, -0.08, z, 0.08, z + 2.2, 0.018);
      for (let i = 0; i < 9; i++) {
        const x = (i - 4) * 1.09;
        kit.floor('trim', 0xf1ede2, x - 0.29, ROAD_HALF + 0.35, x + 0.29, ROAD_HALF + 2, 0.02);
      }
      for (const [z, half] of [
        [ROAD_HALF + 2.35, ROAD_HALF - 0.4],
        [ROAD_HALF + 0.12, ROAD_HALF - 0.4],
      ]) {
        for (let x = -half; x < half; x += 0.9) kit.floor('trim', 0xf1ede2, x, z - 0.06, x + 0.45, z + 0.06, 0.02);
      }
    });
  }
}

const GLOBE = new THREE.SphereGeometry(1, 12, 8);

function beacon(kit: StreetKit) {
  for (let i = 0; i < 7; i++) kit.box('solid', i % 2 ? 0xf6f1e6 : 0x15161a, [0, i * 0.3, 0], [0.1, 0.3, 0.1]);
  kit.shape(GLOBE, 'pulse', lit(0xffa52e, 1.7), [0, 2.28, 0], [0.19, 0.19, 0.19]);
}

function terrace(
  kit: StreetKit,
  next: () => House,
  rng: () => number,
  { lateral, from, to, side }: { lateral: number; from: number; to: number; side: 1 | -1 }
) {
  let z = from;
  while (to - z > 2.5) {
    const house = next();
    const width = to - z - house.width < 3.5 ? to - z : house.width;
    kit.at(side * lateral, 0, z + width / 2, (-side * Math.PI) / 2, () => {
      buildHouse(kit, width === house.width ? house : { ...house, width }, rng, z < SIDE_STREET.from);
    });
    z += width;
  }
}

const NO_CONTACT: ReadonlySet<Layer> = new Set(['cutout', 'cloth', 'trim']);
const LIGHTS_UP: ReadonlySet<Layer> = new Set(['glow', 'pulse', 'beat', 'offbeat']);

/** Hangs each rectangle from its top edge and lets the bottom swing. A sheet's first two corners are its bottom ones. */
function breezy(material: THREE.MeshStandardMaterial, time: { value: number }) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = time;
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'uniform float breeze;\nvoid main() {').replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      float hem = gl_VertexID % 4 < 2 ? 1. : 0.;
      float gust = sin(breeze * 1.7 + position.x * .9 + position.z * .7) + .45 * sin(breeze * 3.9 + position.z * 2.3);
      transformed += normal * hem * (.1 + .13 * gust);
      transformed.y += hem * .035 * gust * gust;`
    );
  };
  material.customProgramCacheKey = () => 'breezy';
  return material;
}

function drawn(kit: StreetKit, look: DistrictLook, atlas: StreetAtlas) {
  const { map, glow } = atlas.textures();
  const wall = wallTexture(512, look.wall);
  const standard = (options: THREE.MeshStandardMaterialParameters) =>
    new THREE.MeshStandardMaterial({ vertexColors: true, ...options });
  const wet = look.wet !== undefined;
  const breeze = { value: 0 };
  const materials: Record<Layer, THREE.MeshStandardMaterial | THREE.MeshBasicMaterial> = {
    road: standard({ map: makeAsphaltTexture(), roughness: wet ? 0.36 : 0.95 }),
    paving: standard({ map: makePavingTexture(), roughness: wet ? 0.42 : 0.9 }),
    grass: standard({ map: makeGrassTexture(), roughness: 1 }),
    wall: standard({ map: wall, roughness: 0.9 }),
    solid: standard({ roughness: 0.78 }),
    trim: standard({ roughness: 0.78 }),
    cutout: standard({ map, roughness: 0.8, alphaTest: 0.5 }),
    pane: standard({
      map,
      emissiveMap: glow,
      emissive: 0xffffff,
      emissiveIntensity: look.shine,
      roughness: 0.32,
    }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
    pulse: new THREE.MeshBasicMaterial({ vertexColors: true }),
    beat: new THREE.MeshBasicMaterial({ vertexColors: true }),
    offbeat: new THREE.MeshBasicMaterial({ vertexColors: true }),
    cloth: breezy(standard({ map, roughness: 0.85, alphaTest: 0.5, side: THREE.DoubleSide }), breeze),
  };
  const meshes = new Map<Layer, THREE.Mesh>();
  for (const [layer, batch] of kit.layers) {
    if (batch.empty) continue;
    const mesh = new THREE.Mesh(batch.geometry(), materials[layer]);
    mesh.name = `street-${layer}`;
    const light = LIGHTS_UP.has(layer);
    mesh.castShadow = layer === 'wall' || (!wet && (layer === 'solid' || layer === 'cutout'));
    mesh.receiveShadow = !light;
    if (light || NO_CONTACT.has(layer)) skipContactShadows(mesh);
    meshes.set(layer, mesh);
  }
  return { materials, meshes, breeze, textures: [map, glow, wall] };
}

export function buildDistrictStreet(options: DistrictStreetOptions): DistrictStreet {
  const { nodeId, district, roads, rivers, stations, quality } = options;
  const look = LOOKS[district];
  const rng = makeRng(nodeId * 7919 + 131);
  const atlas = new StreetAtlas();
  const dressing = look.dress(atlas, rng);
  const kit = new StreetKit();
  const group = new THREE.Group();
  group.name = `district-${district}`;
  const row = FRONTAGE + look.setback;

  layRoads(kit, look, roads, rivers);

  const start = (q: Quadrant) => {
    if (quadrantDirs(q).some((dir) => rivers.has(dir))) return BESIDE_RIVER;
    return stations.has(q) ? BESIDE_STATION : FRONTAGE + CORNER;
  };

  let turn = 0;
  for (const q of QUADRANTS) {
    if (start(q) !== FRONTAGE + CORNER) continue;
    const { sx, sz } = quadrantSign(q);
    const { house, face } = dressing.corner(rng, turn++);
    const width = CORNER - CUT;
    const middle = FRONTAGE + CUT + width / 2;
    kit.at(sx * FRONTAGE, 0, sz * middle, (-sx * Math.PI) / 2, () => {
      buildHouse(kit, { ...house, width, depth: CORNER - 0.02 }, rng, true);
    });
    kit.at(sx * middle, 0, sz * FRONTAGE, sz > 0 ? Math.PI : 0, () => {
      buildHouse(kit, { ...house, width, depth: CORNER - 0.02 }, rng, true);
    });
    const height = house.groundHeight + house.floors * house.floorHeight;
    const slant = CUT * Math.SQRT2;
    kit.at(sx * (FRONTAGE + CUT / 2), 0, sz * (FRONTAGE + CUT / 2), Math.atan2(-sx, -sz), () => {
      kit.box('wall', house.wall, [0, 0, -0.9], [slant, height, 1.8], house.wallTop ?? house.wall);
      face(kit, slant, height);
    });
  }

  for (const dir of ALL_DIRS) {
    if (rivers.has(dir)) continue;
    const arm = ALL_DIRS.indexOf(dir);
    kit.at(0, 0, 0, rotYForDirection(dir), () => {
      if (!roads.includes(dir)) {
        dressing.court(kit, rng);
        dressing.skyline?.(kit, rng, arm);
        return;
      }
      for (const side of [-1, 1] as const) {
        const from = start(armSideQuadrant(dir, side));
        const next = () => dressing.house(rng);
        terrace(kit, next, rng, { lateral: row, from, to: SIDE_STREET.from, side });
        terrace(kit, next, rng, { lateral: row, from: SIDE_STREET.to, to: ARM_LENGTH + 2, side });
        kit.at(side * (ROAD_HALF + 0.45), PAVEMENT_Y, ROAD_HALF + 2.3, 0, () => beacon(kit));
        for (let z = ROAD_HALF + 3.2, spot = 0; z < ARM_LENGTH - 6; z += 13, spot++) {
          if (Math.abs(z - (SIDE_STREET.from + SIDE_STREET.to) / 2) < 6) continue;
          kit.at(side * (ROAD_HALF + 0.55), PAVEMENT_Y, z, (-side * Math.PI) / 2, () =>
            dressing.lamp(kit, z < SIDE_STREET.from)
          );
          if (spot === 0 || z > SIDE_STREET.from) continue;
          kit.at(side * (ROAD_HALF + 0.65), PAVEMENT_Y, z + 5.5, (-side * Math.PI) / 2, () => {
            dressing.furniture?.(kit, rng, spot);
          });
        }
      }
      let x = -15;
      while (x < 15) {
        const house = dressing.house(rng);
        kit.at(x + house.width / 2, 0, ARM_LENGTH + 4, Math.PI, () => buildHouse(kit, house, rng, false));
        x += house.width;
      }
      for (let z = 15; dressing.overhead && z < SIDE_STREET.from; z += pickFloat(rng, 9, 12))
        dressing.overhead(kit, rng, z);
      dressing.skyline?.(kit, rng, arm);
    });
  }

  const { materials, meshes, breeze, textures } = drawn(kit, look, atlas);
  group.add(...meshes.values());
  if (look.wet !== undefined && quality === 'high') wetGround(group, meshes, look.wet);

  for (let i = stations.size; i < LIGHTS; i++) {
    const { sx, sz } = quadrantSign(QUADRANTS[i]);
    const light = new THREE.PointLight(look.lamps.colour, look.lamps.intensity, look.lamps.reach, 1.4);
    light.position.set(sx * 6, 4.1, sz * 6);
    group.add(light);
  }

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    group,
    tick: (time) => {
      const t = still ? POSED : time;
      const breath = 0.5 + 0.5 * Math.sin(t * 2.6);
      materials.pulse.color.setScalar(0.35 + 0.65 * breath);
      const step = THREE.MathUtils.smoothstep(Math.sin(t * 2.1), -0.12, 0.12);
      materials.beat.color.setScalar(0.06 + 0.94 * step);
      materials.offbeat.color.setScalar(1 - 0.94 * step);
      breeze.value = t;
    },
    dispose: () => {
      for (const mesh of meshes.values()) mesh.geometry.dispose();
      for (const material of Object.values(materials)) material.dispose();
      for (const texture of textures) texture.dispose();
    },
  };
}
