import * as THREE from 'three';
import { type Bar, type Node, nodes, strut, type TrussLook, truss } from './girders';
import { block } from './masonry';
import { markRestless } from './mesh-flags';
import { type MonumentLook, raiseMonument } from './monument';
import { makeRng } from './rng';
import { lit, StreetKit } from './street-kit';
import { BRIDGE_DEPTH, DECK, HALF_GAP } from './tower-bridge-ships';
import { bridgePier, bridgeTower, GRANITE, gateTower } from './tower-bridge-tower';

export const TOWER_CENTER = 11.55;
const BLUE = 0x4d6c7c;
const PALE = 0xcdd6d4;
const RED = 0x8f2f2c;
const ROADWAY = 0x24282d;
const [START, SAG, GATE] = [14.3, 42.6, 46.2];
const LAMP = lit(0xffdcae, 2.2);
const BULB = lit(0xfff0d6, 1.7);

const HEAVY: Bar = { colour: BLUE, thick: 0.26, deep: 0.36 };
const LIGHT: Bar = { layer: 'trim', colour: PALE, thick: 0.1, deep: 0.16 };
const CHAIN: TrussLook = { chord: HEAVY, web: LIGHT, crossed: true };

const chain = ([x, top]: Node, deep: number, count: number) => {
  const line = (share: number, side: number): Node => {
    const y = 8 + (top - 8) * (1 - share) ** 1.75;
    return [x + (SAG - x) * share, y + side * (0.16 + deep * 2 * share * (1 - share))];
  };
  return [1, -1].map((side) => nodes(count, (share) => line(share, side)));
};

function sideSpan(kit: StreetKit, side: number) {
  const mirror = (list: readonly Node[]) =>
    (side > 0 ? list : [...list].reverse()).map(([x, y]): Node => [side * x, y]);
  const [longTop, longLow] = chain([START, 20.6], 1.6, 16);
  const [shortTop, shortLow] = chain([GATE, 11.6], 0.5, 4);
  for (const z of [1.97, -1.97]) {
    truss(kit, CHAIN, mirror(longTop), mirror(longLow), z);
    if (side > 0) truss(kit, CHAIN, [...shortTop].reverse(), [...shortLow].reverse(), z);
    else
      truss(
        kit,
        CHAIN,
        shortTop.map(([x, y]): Node => [-x, y]),
        shortLow.map(([x, y]): Node => [-x, y]),
        z
      );
    longLow.forEach(([x, y], i) => {
      if (i === 0 || y - DECK < 0.8) return;
      kit.box('trim', PALE, [side * x, DECK, z], [0.09, y - DECK, 0.09]);
      if (kit.fine) kit.box('solid', BLUE, [side * x, DECK + 0.7, z], [0.17, 0.5, 0.17]);
    });
    if (z < 0) continue;
    for (const [x, y] of longTop) kit.bud('glow', BULB, [side * x, y + 0.2, z + 0.1], 0.06, 0);
  }
  const [middle, length] = [side * (START + (GATE - START) / 2), GATE - START + 3];
  roadway(kit, middle, length);
}

function roadway(kit: StreetKit, x: number, length: number) {
  block(kit, 'solid', ROADWAY, [x, DECK - 0.5, 0], [length, 0.42, 4.2]);
  for (const z of [2.12, -2.12]) {
    block(kit, 'solid', BLUE, [x, DECK - 1.05, z], [length, 1.1, 0.26]);
    kit.box('trim', PALE, [x, DECK + 0.02, z + 0.06], [length, 0.1, 0.3]);
    kit.box('solid', BLUE, [x, DECK + 0.72, z], [length, 0.09, 0.16]);
    if (!kit.fine && z < 0) continue;
    const panels = Math.round(length / 1.1);
    const step = length / panels;
    for (let i = 0; i < panels; i++) {
      const at = x - length / 2 + (i + 0.5) * step;
      kit.box('solid', BLUE, [at - step / 2, DECK + 0.1, z], [0.12, 0.72, 0.18]);
      if (!kit.fine) continue;
      kit.box('trim', PALE, [at, DECK - 0.86, z + 0.15], [step * 0.72, 0.62, 0.05]);
      const bar = { ...LIGHT, thick: 0.05, deep: 0.06 };
      strut(kit, bar, [at - step / 2, DECK + 0.14], [at + step / 2, DECK + 0.7], z);
      strut(kit, bar, [at - step / 2, DECK + 0.7], [at + step / 2, DECK + 0.14], z);
    }
  }
  const lamps = Math.round(length / 6);
  for (let i = 0; i < lamps; i++) {
    const at = x - length / 2 + ((i + 0.5) / lamps) * length;
    kit.rod('iron', 0x2b333a, [at, DECK + 0.7, 2.12], [at, DECK + 2.1, 2.12], 0.05);
    kit.ball('glow', LAMP, [at, DECK + 2.25, 2.12], [0.14, 0.18, 0.14]);
  }
}

function walkways(kit: StreetKit) {
  const reach = TOWER_CENTER - 2.75;
  const [low, high] = [18.3, 20.9];
  const lattice: TrussLook = {
    chord: { ...HEAVY, thick: 0.34, deep: 0.6 },
    web: { ...LIGHT, thick: 0.12 },
    crossed: true,
  };
  for (const z of [2.02, -2.02]) {
    block(kit, 'solid', 0x39464f, [0, low - 0.1, z], [reach * 2, 0.2, 1.5]);
    kit.sheet(
      'glow',
      lit(0xffc98c, 0.42),
      [-reach, low + 0.1, z + 0.02],
      [reach * 2, 0, 0],
      [0, 1.5, 0],
      lit(0x5a4632, 0.3)
    );
    kit.sheet('solid', 0x222a31, [-reach, low + 1.6, z + 0.02], [reach * 2, 0, 0], [0, 1.1, 0]);
    truss(
      kit,
      lattice,
      nodes(14, (share) => [(share * 2 - 1) * reach, high]),
      nodes(14, (share) => [(share * 2 - 1) * reach, low]),
      z + 0.3
    );
    kit.sheet('solid', 0x46535b, [-reach, high + 0.15, z + 0.55], [reach * 2, 0, 0], [0, 0.6, -0.6]);
    for (const side of [-1, 1]) {
      const curve = nodes(5, (share) => [side * (reach - share * 3), low - 1.9 * (1 - share) ** 2 - 0.15]);
      for (let i = 1; i < curve.length; i++) strut(kit, HEAVY, curve[i - 1], curve[i], z + 0.3);
      for (const [x, y] of curve.slice(1, 4)) strut(kit, LIGHT, [x, y], [x, low], z + 0.3);
    }
  }
  kit.at(0, 19.6, 2.66, 0, () => {
    kit.shape(SHIELD, 'solid', BLUE, [0, 0, 0.02], [1.12, 1.24, 1]);
    kit.shape(SHIELD, 'trim', 0xe4e0d6, [0, 0, 0.05], [0.96, 1.06, 1]);
    kit.relief('trim', RED, [0, -0.92, 0.05], [0.2, 1.72, 0.03]);
    kit.relief('trim', RED, [0, 0.06, 0.05], [1.62, 0.2, 0.03]);
  });
}

const SHIELD = new THREE.ShapeGeometry(
  new THREE.Shape([
    new THREE.Vector2(-0.84, 0.8),
    new THREE.Vector2(-0.84, -0.1),
    new THREE.Vector2(-0.55, -0.6),
    new THREE.Vector2(0, -0.95),
    new THREE.Vector2(0.55, -0.6),
    new THREE.Vector2(0.84, -0.1),
    new THREE.Vector2(0.84, 0.8),
  ])
);

export function bridgeStructure(stone: StreetKit, steel: StreetKit, quay: StreetKit): void {
  const rng = makeRng(118);
  for (const side of [-1, 1] as const) {
    stone.at(side * TOWER_CENTER, 0, -BRIDGE_DEPTH, 0, () => bridgeTower(stone, side < 0 ? 1 : -1, rng));
    stone.at(side * 48, 0, -BRIDGE_DEPTH, 0, () => gateTower(stone, rng));
    quay.at(side * TOWER_CENTER, 0, -BRIDGE_DEPTH, 0, () => bridgePier(quay));
    quay.at(side * 48, 0, -BRIDGE_DEPTH, 0, () => {
      for (const [y, h, grow] of [
        [-0.4, 5.6, 0],
        [1.4, 0.2, 0.2],
        [4.9, 0.4, 0.3],
      ])
        quay.box('trim', GRANITE, [0, y, 0], [6.6 + grow, h, 7 + grow]);
    });
    steel.at(0, 0, -BRIDGE_DEPTH, 0, () => {
      sideSpan(steel, side);
      block(steel, 'solid', ROADWAY, [side * TOWER_CENTER, DECK - 0.4, 0], [6.4, 0.4, 4.2]);
    });
  }
  steel.at(0, 0, -BRIDGE_DEPTH, 0, () => walkways(steel));
}

function leaf(kit: StreetKit, side: number) {
  const reach = HALF_GAP;
  const at = (share: number) => -side * reach * share;
  const girder: TrussLook = { chord: { ...HEAVY, thick: 0.2 }, web: LIGHT };
  block(kit, 'solid', ROADWAY, [at(0.5), -0.24, 0], [reach, 0.22, 4]);
  for (let i = 0; i < 9; i++) block(kit, 'solid', BLUE, [at((i + 0.5) / 9), -0.7, 0], [0.16, 0.5, 4]);
  for (const z of [2.12, -2.12]) {
    const run = nodes(9, (share) => [at(share), -0.05]);
    const curve = nodes(9, (share) => [at(share), -0.45 - 1.15 * (1 - share) ** 1.6]);
    const [top, low] = side < 0 ? [run, curve] : [[...run].reverse(), [...curve].reverse()];
    truss(kit, girder, top, low, z);
    kit.box('solid', BLUE, [at(0.5), 0.66, z], [reach, 0.08, 0.12]);
    if (!kit.fine && z < 0) continue;
    for (let i = 0; i <= 12; i++) kit.box('trim', PALE, [at(i / 12), 0, z], [0.07, 0.68, 0.08]);
  }
  for (const z of [2.2, -2.2]) kit.ball('glow', lit(0xff3a30, 1.6), [at(0.985), 0.85, z], [0.1, 0.1, 0.1]);
}

export function basculeLeaves(look: MonumentLook): THREE.Group[] {
  return [-1, 1].map((side) => {
    const pivot = new THREE.Group();
    pivot.name = 'bascule';
    pivot.position.set(side * HALF_GAP, DECK, -BRIDGE_DEPTH);
    const kit = new StreetKit(look.quality === 'high', makeRng(894));
    leaf(kit, side);
    raiseMonument(kit, pivot, look);
    markRestless(pivot);
    return pivot;
  });
}
