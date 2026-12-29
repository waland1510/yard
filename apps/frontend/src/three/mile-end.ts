import * as THREE from 'three';
import { type Bystander, bystanders } from './bystanders';
import { canalBanks, FESTOON, towpath } from './canal-bank';
import { cleats, livedInBoat } from './canal-boats';
import { canalBridge } from './canal-bridge';
import { lock, QUAY } from './canal-lock';
import { farBank, gasholder, mill } from './canal-skyline';
import { canalTrain } from './canal-train';
import { MURAL, WAREHOUSE, warehouse, workshops } from './canal-warehouses';
import { disposeLandmark } from './dispose-landmark';
import { growTree, type Species } from './foliage';
import { atOnce } from './in-turns';
import { landmarkDetails } from './landmark-details';
import { eveningClouds } from './liverpool-art';
import { markRestless } from './mesh-flags';
import { towpathMural } from './mile-end-art';
import { canalSurface, narrowboat, WATER } from './mile-end-canal';
import { plainCanal } from './mile-end-plain';
import { mileEndSigns } from './mile-end-signs';
import type { QualityTier } from './post-processing';
import { raiseSet } from './raise-set';
import { makeRng } from './rng';
import { lit, type Point, StreetKit } from './street-kit';
import { festoon } from './street-props';
import { floatPads } from './water-lilies';

export const CANAL_YAW = Math.PI / 4;
const BRICK = 0x85644f;

interface Planted {
  species: Species;
  at: Point;
  height: number;
  colours: readonly number[];
}

const WILLOW = [0x8a9a52, 0x778a48, 0x9aa55e, 0x66793f];
const LIME = [0x5f7a3c, 0x72894a, 0x4f6a34];
const TREES: readonly Planted[] = [
  { species: 'willow', at: [-24.6, 0.1, -32.3], height: 8.2, colours: WILLOW },
  { species: 'lime', at: [20.8, 0.1, -28.6], height: 8.2, colours: LIME },
  { species: 'lime', at: [-33, 0.1, -40.8], height: 9, colours: LIME },
  { species: 'plane', at: [29, 0.1, -36.8], height: 9.4, colours: LIME },
];
const BEYOND: readonly Planted[] = [
  { species: 'willow', at: [-7.3, 0.45, -46], height: 6.4, colours: WILLOW },
  { species: 'willow', at: [7.4, 0.45, -49.5], height: 6.8, colours: WILLOW },
];

const PEOPLE: readonly Bystander[] = [
  { at: [-7.7, -25.6], yaw: 1.2, wears: { cut: 'coat', coat: 0x46402f } },
  { at: [8.2, -26.2], yaw: -2.2, woman: true, act: 'chat', wears: { cut: 'coat', coat: 0x7c3b34 } },
  { at: [7.6, -26.9], yaw: 0.8, act: 'chat', wears: { cut: 'coat', coat: 0x2f3b4c } },
];

function plant(kit: StreetKit, trees: readonly Planted[], seed: number) {
  const rng = makeRng(seed);
  for (const { species, at, height, colours } of trees) {
    const { wood, leaves } = growTree(rng, { species, height, colours, detail: kit.fine ? 1.2 : 0.3 });
    kit.shape(wood, 'bark', 0xffffff, at, [1, 1, 1]);
    kit.shape(leaves, 'leaf', 0xffffff, at, [1, 1, 1]);
    wood.dispose();
    leaves.dispose();
  }
}

function moorings(kit: StreetKit, boats: readonly THREE.Object3D[]) {
  for (const boat of boats) {
    const side = Math.sign(boat.position.x);
    for (const cleat of cleats(boat)) {
      const post = new THREE.Vector3(side * 6.56, QUAY + 0.32, cleat.z > -20 ? -19.4 : -27.9);
      const middle = cleat.clone().lerp(post, 0.5);
      middle.y -= 0.42;
      const line = new THREE.QuadraticBezierCurve3(cleat, middle, post).getPoints(7);
      for (let i = 1; i < line.length; i++) kit.rod('solid', 0xb9ab8a, line[i - 1].toArray(), line[i].toArray(), 0.019);
    }
  }
}

function lights(kit: StreetKit) {
  const { half, y, z } = FESTOON;
  festoon(
    half,
    y,
    1.5,
    18,
    (x, at) => {
      kit.rod('iron', 0x17191c, [x, at - 0.13, z], [x, at, z], 0.03);
      kit.ball('glow', lit(0xffcf96, 2.1), [x, at - 0.2, z], [0.065, 0.085, 0.065]);
    },
    (a, b) => kit.rod('iron', 0x17191c, a, b, 0.015),
    z
  );
}

function murals(group: THREE.Group, textures: THREE.Texture[]) {
  const wall = new THREE.PlaneGeometry(MURAL.width, MURAL.height);
  for (const side of [-1, 1]) {
    const map = towpathMural(side < 0, true);
    textures.push(map);
    const paint = new THREE.MeshStandardMaterial({ map, color: 0xd6cfc8, alphaTest: 0.4, roughness: 0.86 });
    paint.userData.surface = 'brick';
    const mural = new THREE.Mesh(wall, paint);
    mural.name = 'towpath-mural';
    mural.position.set(side * (WAREHOUSE.x + MURAL.shift), MURAL.foot + MURAL.height / 2, WAREHOUSE.z + 0.012);
    mural.receiveShadow = true;
    group.add(mural);
  }
}

function lilies(group: THREE.Group) {
  const rng = makeRng(1116);
  const spot = () => {
    const [angle, away] = [rng() * Math.PI * 2, Math.sqrt(rng()) * 1.15];
    return [0.2 + Math.cos(angle) * away, -13.9 + Math.sin(angle) * away * 0.7] as const;
  };
  floatPads(group, rng, { count: 40, level: WATER + 0.012, sizes: [0.08, 0.19], spot });
}

export const buildMileEnd = (quality?: QualityTier) => atOnce(raiseMileEnd(quality));

export function* raiseMileEnd(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'mile-end';
  group.rotation.y = CANAL_YAW;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = quality === 'high';
  const textures: THREE.Texture[] = [];
  const breeze = { value: 0 };
  const kit = new StreetKit(fine, makeRng(1110));
  const water = canalSurface(quality);
  const boats: THREE.Group[] = [];
  const clouds = fine ? undefined : eveningClouds();
  let signs: THREE.Texture | undefined;
  plant(kit, TREES, 1113);
  yield;
  if (fine) {
    const painted = mileEndSigns();
    signs = painted.texture;
    textures.push(signs);
    boats.push(livedInBoat(-1, painted.boats[0], signs, breeze), livedInBoat(1, painted.boats[1], signs, breeze));
    yield;
    const rng = makeRng(1112);
    plant(kit, BEYOND, 1114);
    canalBanks(kit, BRICK);
    yield;
    lock(kit, BRICK, painted.boards.lock);
    kit.at(0, 0, -35, 0, () => canalBridge(kit, BRICK, painted.boards.canal));
    for (const side of [-1, 1] as const) {
      warehouse(kit, side, painted.boards[side < 0 ? 'left' : 'right'], rng);
      workshops(kit, side, rng);
      yield;
    }
    mill(kit, -12.7, -37, 25);
    mill(kit, 18.4, -39, 19.5);
    gasholder(kit);
    farBank(kit, rng);
    yield;
    moorings(kit, boats);
    lights(kit);
    murals(group, textures);
    group.add(towpath());
    lilies(group);
  } else {
    boats.push(narrowboat(-1), narrowboat(1));
    const details = landmarkDetails();
    plainCanal(group, { details, boats, yaw: CANAL_YAW, textures });
    details.addTo(group);
  }
  yield;
  group.add(water, ...boats);
  if (clouds) group.add(clouds);
  raiseSet(kit, { recipe: { kind: 'brick', seed: 111 }, shine: 0.9, breeze, signs }, group);
  const wait = fine
    ? bystanders(group, { seed: 1115, quality, wardrobe: 'east', distant: true, ground: QUAY - 0.11, people: PEOPLE })
    : undefined;
  const train = canalTrain(fine);
  train.forEach(markRestless);
  group.add(...train);
  return {
    group,
    tick(t: number) {
      if (reduced) return;
      water.material.uniforms.time.value = t;
      if (clouds) clouds.material.uniforms.time.value = t;
      breeze.value = t;
      wait?.(t);
      const lead = (t % 21) * 6.3 - 24;
      train.forEach((car, i) => {
        car.position.x = lead - i * 11.4;
        // Cull each car while fully obscured, before it can emerge over either street.
        car.visible = Math.abs(car.position.x) < 14;
      });
      boats.forEach((boat, i) => {
        boat.position.y = WATER + 0.04 * Math.sin(t * 1.36 + i * 3);
        boat.rotation.z = 0.021 * Math.sin(t * 1.05 + i * 2.5);
        boat.rotation.x = 0.009 * Math.sin(t * 1.29 + i * 1.8);
      });
    },
    dispose() {
      disposeLandmark(group, textures);
    },
  };
}
