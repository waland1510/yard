import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { carvedFront, raiseFronts } from './carved-front';
import { ledge } from './front-shapes';
import { markLamp } from './lamp-light';
import { type Counter, furnish } from './piccadilly-shops';
import { makeRng } from './rng';
import { raiseDisplays, showcase } from './shop-window';
import { lit, StreetKit } from './street-kit';

const STONE = 0xc2b7a4;
const DRESSED = 0xd3c9b8;
const STEEL = 0x24232b;
const GOLD = lit(0xffb45a, 4.2);
const COVE = lit(0xffcf95, 2.2);
const SHOP = { height: 2.66, depth: 2.5, sill: 0.34 } as const;

const COURSE = 0.5;
const DEEP = 7.4;

export interface Facet {
  side: -1 | 0 | 1;
  x: number;
  z: number;
  yaw: number;
  width: number;
  bend: number;
}

interface Panel {
  foot: number;
  height: number;
  pier: number;
}

interface Bay {
  kit: StreetKit;
  goods: StreetKit;
  width: number;
  bend: number;
}

function shop({ kit, goods, width, bend }: Bay, counter: Counter, door: -1 | 1) {
  const clear = width - 0.5;
  const mitre = Math.max(0, Math.abs(bend) * (SHOP.depth + 0.42) - 0.2);
  kit.box('trim', 0x1f2a2c, [0, 3, -0.42], [clear, 0.3, 0.12]);
  kit.box('trim', 0x2d2932, [0, 0, -0.42], [clear, SHOP.sill, 0.22]);
  kit.box('trim', 0x8b7146, [0, SHOP.sill - 0.02, -0.38], [clear, 0.05, 0.26]);
  const panes = Math.max(3, Math.round(clear / 1.25));
  for (let i = 0; i <= panes; i++) {
    kit.box('trim', 0x5b4a33, [(i / panes - 0.5) * clear, 0, -0.4], [0.06, 3.02, 0.09]);
  }
  kit.box('trim', 0x5b4a33, [0, 2.32, -0.4], [clear, 0.05, 0.09]);
  kit.box('trim', 0x5b4a33, [0, 2.96, -0.4], [clear, 0.08, 0.12]);
  const leaf = clear / panes;
  const x = door * (clear / 2 - leaf / 2);
  kit.box('trim', 0x5b4a33, [x, 0.06, -0.38], [leaf - 0.06, 0.32, 0.08]);
  kit.rod('trim', 0xd8b877, [x - door * leaf * 0.34, 0.95, -0.3], [x - door * leaf * 0.34, 1.6, -0.3], 0.02);
  goods.at(0, 0, -0.42, 0, () => {
    showcase(goods, {
      width: clear,
      ...SHOP,
      back: counter.back,
      floor: counter.floor,
      mitre: [bend < 0 ? mitre : 0, bend > 0 ? mitre : 0],
    });
    goods.at((-Math.sign(bend) * mitre) / 2, 0, 0, 0, () =>
      furnish(goods, counter, clear - mitre, SHOP.sill, SHOP.depth)
    );
  });
}

function housing(kit: StreetKit, { side, width }: Facet, { foot, height, pier }: Panel) {
  const w = side ? width - pier : width;
  const x = side ? (-side * pier) / 2 : 0;
  const rim = 0.17;
  kit.slab('trim', STEEL, [x, foot - rim / 2, 0.06], [w, rim, 0.92]);
  kit.box('trim', STEEL, [x, foot + height, 0.06], [w, rim, 0.92]);
  kit.sheet('trim', STEEL, [x - w / 2, foot, 0.4], [w, 0, 0], [0, height, 0]);
  kit.sheet('trim', 0x17161c, [x - w / 2, 3.9, -0.36], [w, 0, 0], [0, foot - 3.9, 0]);
  if (side) kit.box('trim', STEEL, [x + (side * w) / 2, foot - rim, 0.06], [rim, height + rim * 2, 0.92]);
  for (const y of [foot - rim - 0.02, foot + height + rim]) {
    kit.rod(
      'glow',
      side > 0 && y > foot ? lit(0x4bb4ff, 2.4) : COVE,
      [x - w / 2, y, 0.55],
      [x + w / 2, y, 0.55],
      0.026
    );
  }
  for (let i = 0; i <= Math.floor(w / 1.7); i++) {
    const at = x - w / 2 + 0.3 + i * 1.7;
    if (at < x + w / 2) kit.rod('trim', 0x3a3942, [at, foot - rim, 0.36], [at, foot - 0.62, 0.02], 0.035);
  }
}

function canopy(kit: StreetKit, width: number, inset: number) {
  const [w, out] = [width, 1.15];
  kit.slab('trim', STEEL, [0, 3.62, out / 2 - 0.42], [w, 0.72, out]);
  ledge(kit, 0x8b7146, [0, 3.26, out - 0.42], [w, 0.05, 0.05]);
  ledge(kit, 0x8b7146, [0, 3.93, out - 0.42], [w, 0.07, 0.09]);
  for (let i = 0; i < Math.round(w / 0.24); i++) {
    const x = ((i + 0.5) / Math.round(w / 0.24) - 0.5) * (w - inset);
    kit.ball('glow', GOLD, [x, 3.3, out - 0.34], [0.045, 0.045, 0.045]);
  }
  for (let i = 0; i < Math.round(w / 1.1); i++) {
    const x = ((i + 0.5) / Math.round(w / 1.1) - 0.5) * (w - 0.4);
    kit.ball('glow', COVE, [x, 3.25, 0.32], [0.08, 0.03, 0.08]);
  }
}

function endWall(kit: StreetKit, side: 1 | -1, width: number, attic: number, rng: () => number) {
  const foot = 4.35;
  const opening = { width: 1.1, height: 2.2, sill: 0.9, panes: [2, 4], head: 'lintel', kind: 'office' } as const;
  kit.at((side * width) / 2, 0, -DEEP / 2, (side * Math.PI) / 2, () => {
    carvedFront(
      kit,
      {
        width: DEEP,
        storeys: [
          { height: foot, columns: 1 },
          ...[0, 1, 2].map(() => ({ height: (attic - foot) / 3, columns: 2, course: true, opening })),
          {
            height: 3.1,
            columns: 2,
            course: true,
            opening: { ...opening, width: 1.02, height: 1.86, sill: 0.62, panes: [2, 3], head: 'keystone' },
          },
        ],
        wall: STONE,
        trim: DRESSED,
        frame: 0xd9d2c4,
        reveal: 0.24,
        home: 0.35,
        cornice: 'plain',
        near: false,
      },
      rng
    );
    kit.relief('trim', 0x8c8275, [0, 0, 0.04], [DEEP, 0.5, 0.08]);
    const out = (behind: number) => side * (behind - DEEP / 2);
    const [eaves, ridge] = [attic + 3.1, attic + 5];
    const gable = [
      [out(0.5), eaves],
      [out(DEEP), eaves],
      [out(DEEP), ridge],
      [out(1.7), ridge],
    ] as const;
    kit.outline('trim', 0x3d424d, side > 0 ? gable : [...gable].reverse());
  });
}

function masonry(kit: StreetKit, { side, width }: Facet, { foot, height, pier }: Panel, rng: () => number) {
  const attic = foot + height + 0.22;
  if (side) {
    kit.box('trim', 0x8c8275, [side * (width / 2 - pier / 2 - 0.02), 0, -0.2], [pier - 0.1, attic, 0.4]);
    for (let course = 0; course * COURSE < attic - 0.1; course++) {
      const [w, d] = course % 2 ? [pier, 0.42] : [pier - 0.14, 0.66];
      const [x, y] = [side * (width / 2 + 0.04 - w / 2), course * COURSE + 0.015];
      kit.box('trim', DRESSED, [x, y, 0.11 - d / 2], [w, Math.min(COURSE, attic - y) - 0.03, d]);
    }
    endWall(kit, side, width, attic, rng);
  }
  ledge(kit, DRESSED, [0, attic - 0.1, -0.1], [width, 0.12, 0.3]);
  kit.at(0, attic, -0.1, 0, () => {
    carvedFront(
      kit,
      {
        width,
        storeys: [
          {
            height: 3.1,
            columns: side ? 5 : 7,
            opening: { width: 1.02, height: 1.86, sill: 0.62, panes: [2, 3], head: 'keystone', kind: 'office' },
          },
        ],
        wall: STONE,
        trim: DRESSED,
        frame: 0xd9d2c4,
        reveal: 0.24,
        home: 0.4,
        cornice: 'dentils',
      },
      rng
    );
    kit.sheet('trim', 0x3d424d, [-width / 2, 3.1, -0.5], [width, 0, 0], [0, 1.9, -1.1], 0x525864);
    for (let i = 0; i < (side ? 2 : 3); i++) {
      const x = ((i + 0.5) / (side ? 2 : 3) - 0.5) * width * 0.9;
      kit.box('trim', 0x6b4b40, [x, 3.4, -1.9], [1.5, 2.6, 0.7]);
      kit.box('trim', DRESSED, [x, 5.9, -1.9], [1.62, 0.16, 0.8]);
      for (let pot = -2; pot <= 2; pot++) kit.post('trim', 0x9a6248, [x + pot * 0.28, 6.06, -1.9], 0.1, 0.42);
    }
  });
}

function lettering(
  group: THREE.Group,
  spots: { at: THREE.Matrix4; bay: number }[],
  bills: THREE.Matrix4[],
  sheet: THREE.Texture
) {
  const cut = (w: number, h: number, [u, v, du, dv]: readonly number[], at: THREE.Matrix4) => {
    const card = new THREE.PlaneGeometry(w, h);
    const { uv } = card.attributes;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u + uv.getX(i) * du, v + uv.getY(i) * dv);
    return card.applyMatrix4(at);
  };
  const names = spots.map(({ at, bay }) =>
    cut(3.1, 0.58, [(bay % 2) / 2, 1 - (Math.floor(bay / 2) + 1) / 8, 0.5, 0.125], at)
  );
  const posters = bills.map((at, i) => cut(0.72, 1.08, [0.5 + (i % 2) / 4, 0, 0.25, 0.5], at));
  for (const [name, cards, glow] of [
    ['piccadilly-shop-names', names, true],
    ['piccadilly-bills', posters, false],
  ] as const) {
    const material = new THREE.MeshBasicMaterial({
      map: sheet,
      color: glow ? new THREE.Color(2, 2, 2) : 0xffffff,
      transparent: glow,
      depthWrite: !glow,
      blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const sheets = new THREE.Mesh(mergeGeometries([...cards]), material);
    sheets.name = name;
    group.add(sheets);
    for (const card of cards) card.dispose();
  }
}

export function piccadillyFront(group: THREE.Group, faces: readonly Facet[], sheet: THREE.Texture, panel: Panel) {
  const rng = makeRng(1908);
  const kit = new StreetKit(true, makeRng(1909));
  const goods = new StreetKit(true, makeRng(1910));
  const names: { at: THREE.Matrix4; bay: number }[] = [];
  const bills: THREE.Matrix4[] = [];
  let bay = 0;
  for (const facet of faces) {
    const { side, x, z, yaw, width, bend } = facet;
    const frame = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
    const placed = (dx: number, y: number, dz: number) =>
      frame.clone().multiply(new THREE.Matrix4().makeTranslation(dx, y, dz));
    kit.at(x, 0, z, yaw, () => {
      housing(kit, facet, panel);
      masonry(kit, facet, panel, rng);
      const clear = side ? width - panel.pier : width;
      const middle = side ? (-side * panel.pier) / 2 : 0;
      kit.at(middle, 0, 0, 0, () => canopy(kit, clear, side ? 0.5 : 0.2));
      const count = side ? 2 : 3;
      for (let i = 0; i <= count; i++) {
        const at = middle + (i / count - 0.5) * clear;
        kit.box('trim', 0x1f2a2c, [at, 0, -0.16], [0.5, 3.3, 0.42]);
        kit.box('trim', 0x3b4a4a, [at, 0, -0.12], [0.58, 0.36, 0.46]);
        kit.box('trim', 0x3b4a4a, [at, 3.06, -0.12], [0.58, 0.14, 0.46]);
        if (i > 0 && i < count) bills.push(placed(at, 1.75, 0.07).scale(new THREE.Vector3(0.62, 0.9, 1)));
      }
      for (let i = 0; i < count; i++) {
        const at = middle + ((i + 0.5) / count - 0.5) * clear;
        const current = bay++;
        const inner = side ? i === (side < 0 ? 1 : 0) : i !== 1;
        const turn = side ? -side : i - 1;
        names.push({ at: placed(at, 3.62, 0.79), bay: current });
        kit.at(at, 0, 0, 0, () => {
          const pose = kit.world(0, 0, 0);
          goods.at(pose.x, 0, pose.z, yaw, () =>
            shop({ kit, goods, width: clear / count, bend: inner ? turn * bend : 0 }, COUNTERS[current], i % 2 ? 1 : -1)
          );
        });
      }
    });
  }
  for (const side of [-1, 1]) {
    kit.at(side * 8.4, 0, -24, (side * 0.49) / 2, () => {
      kit.box('trim', STEEL, [0, panel.foot - 0.17, 0.14], [0.36, panel.height + 0.34, 0.88]);
      kit.slab('trim', STEEL, [0, 3.62, 0.1], [0.62, 0.72, 1.12]);
    });
  }
  raiseFronts(kit, { recipe: { kind: 'stone', seed: 1675, wear: 0.7 }, shine: 0.95 }, group);
  raiseDisplays(goods, new THREE.Color(1.2, 0.98, 0.72), group);
  lettering(group, names, bills, sheet);
  for (const side of [-1, 1]) {
    markLamp(group, { colour: 0xffdcb0, intensity: 1, reach: 11, size: 1.5 }, { x: side * 6.5, y: 17.4, z: -20.6 });
    markLamp(group, { colour: 0xffc58a, intensity: 0.6, reach: 8, size: 1.5 }, { x: side * 5.4, y: 2.9, z: -22.6 });
  }
}

const COUNTERS: readonly Counter[] = [
  { trade: 'sweets', back: 0xc58d96, floor: 0x7c5a58 },
  { trade: 'curios', back: 0x7a6242, floor: 0x5a4330 },
  { trade: 'cafe', back: 0x8a5a3a, floor: 0x55392a },
  { trade: 'tickets', back: 0x8a2f35, floor: 0x4c2024 },
  { trade: 'news', back: 0xb7a88c, floor: 0x6e6353 },
  { trade: 'hi-fi', back: 0x3e5674, floor: 0x2c3440 },
  { trade: 'hats', back: 0x7d8f7e, floor: 0x5b5044 },
];
