import * as THREE from 'three';
import { type Bystander, bystanders } from './bystanders';
import { makePavingTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { flowerBarrow } from './flower-barrow';
import { GROUND_TILE, groundMaterial } from './ground-surfaces';
import { lamplight } from './hall-light';
import { atOnce } from './in-turns';
import { lampAuras } from './lamp-auras';
import { arcade } from './market-arcade';
import { HALL_FLOOR, marketHall } from './market-hall';
import { bulbSwag, gasLantern, lanternPost } from './market-lanterns';
import { piazzaArt } from './piazza-art';
import { piazzaShow } from './piazza-show';
import type { QualityTier } from './post-processing';
import { chimneyStack, houseFront } from './set-fronts';
import { type SetKit, setKit } from './set-kit';
import { indoors } from './station-indoors';
import { lampHalo } from './station-textures';
import { streetCrowd } from './street-crowd';
import type { Point, StreetKit } from './street-kit';
import { wetPiazza } from './wet-piazza';

const IRON = 0x1d2a29;
const GILT = 0xa9803c;
const BEHIND_THE_CAFE = -36.5;
const BRICKS = { kind: 'brick', seed: 88, mortar: '#7a6c62', wear: 1.1 } as const;
const SQUARE = { wide: 55, deep: 28, middle: -19.38, y: 0.066 };

const STOREY = { ground: 3.6, upper: 2.87 };

function terrace({ kit, rng }: SetKit) {
  const width = 7.32;
  const bricks = [0x8a6a58, 0x95766a, 0x7c5d50];
  for (let i = -5; i <= 5; i++) {
    const floors = Math.round((11.25 + rng() * 4.14 - STOREY.ground) / STOREY.upper);
    const hidden = Math.abs(i) < 3 ? 2 : 0;
    kit.at(i * width, 0, i ? -31 : BEHIND_THE_CAFE, 0, () => {
      const wall = bricks[(i + 6) % 3];
      const storeys = Array.from({ length: floors + 1 }, (_, floor) => ({
        height: floor ? STOREY.upper : STOREY.ground,
        columns: 3,
        opening: {
          width: 1.24,
          height: floor === 1 ? 2.15 : 1.85,
          sill: floor ? 0.5 : 0.8,
          panes: [3, 4] as const,
          head: floor === 1 ? ('hood' as const) : ('lintel' as const),
        },
        course: floor === 1,
      })).slice(hidden);
      const near = Math.abs(i) > 2;
      const base = hidden ? STOREY.ground + STOREY.upper : 0;
      const front = { width, storeys, wall, trim: 0xa89c8a, frame: 0xbcb3a2, home: 0.4, near };
      houseFront(kit, front, { depth: 6, base }, rng);
      chimneyStack(kit, wall, [-2.24, STOREY.ground + floors * STOREY.upper, -2], 3);
    });
  }
}

/** Under the arch, each a little in front of its glass. */
const ARCH_LANTERNS: readonly Point[] = [
  [0, 4.3, -22.2],
  [-4.5, 4.4, -22.3],
  [4.5, 4.4, -22.3],
  [-4.72, 4.1, -19.5],
  [4.72, 4.1, -19.5],
];

function swags(kit: StreetKit): Point[] {
  const hung: Point[] = [];
  for (const side of [-1, 1]) {
    const x = side * 11.26;
    kit.post('iron', IRON, [x, 0, -8.6], 0.085, 9.3);
    if (kit.fine) {
      kit.post('iron', IRON, [x, 0, -8.6], 0.17, 1.05);
      for (const y of [1.05, 3.2, 9.1]) kit.post('iron', GILT, [x, y, -8.6], 0.125, 0.06);
    }
    kit.ball('iron', GILT, [x, 9.42, -8.6], [0.13, 0.19, 0.13]);
    bulbSwag(kit, [side * 3.6, 8.76, -20.1], [x, 9.32, -8.6], 2.05, 40, ([lx, ly, lz]) => {
      gasLantern(kit, [lx, ly - 1.08, lz], 0.886, 0.55);
      kit.light({ colour: 0xffb866, intensity: 0.2, reach: 7, size: 0.5 }, [lx, ly - 1.1, lz]);
      const near = 1 - 0.4 / Math.hypot(lx, ly - 2.78, lz);
      hung.push([lx * near, 1.7 + (ly - 2.78) * near, lz * near]);
    });
  }
  return hung;
}

function lampPosts(kit: StreetKit) {
  for (const side of [-1, 1]) {
    const [x, z] = [side * 3.71, -8.63];
    lanternPost(kit, [x, SQUARE.y, z], 4.05);
    kit.light({ colour: 0xffb866, intensity: 0.75, reach: 10, size: 0.4, key: true }, [x, 3.85, z]);
  }
}

function setts(group: THREE.Group, quality: QualityTier) {
  const { wide, deep, middle } = SQUARE;
  const shape = new THREE.PlaneGeometry(wide, deep);
  const uv = shape.getAttribute('uv');
  const tile = quality === 'high' ? [wide / GROUND_TILE.setts, deep / GROUND_TILE.setts] : [12, 6];
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * tile[0], uv.getY(i) * tile[1]);
  const material =
    quality === 'high'
      ? groundMaterial('setts', { quality, wet: true, tint: 0xa99d97 })
      : new THREE.MeshStandardMaterial({ map: makePavingTexture(), color: 0xa38a8d, roughness: 0.446 });
  const square = new THREE.Mesh(shape, material);
  square.name = 'piazza-setts';
  square.rotation.x = -Math.PI / 2;
  square.position.set(0, SQUARE.y, middle);
  square.receiveShadow = true;
  group.add(square);
}

export const buildCoventGarden = (quality?: QualityTier) => atOnce(raiseCoventGarden(quality));

export function* raiseCoventGarden(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'covent-garden';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const set = setKit({
    seed: 88,
    quality,
    wall: BRICKS,
    shine: 1.15,
    rooms: 1,
    atlas: [2048, quality === 'high' ? 736 : 2048],
  });
  const { kit } = set;
  const art = piazzaArt(set.atlas, kit.fine);
  const hall = lamplight();
  const dry = kit.fine ? indoors(set, BRICKS) : null;
  terrace(set);
  yield;
  marketHall(set, art, hall);
  yield;
  for (const side of [-1, 1] as const) {
    yield* arcade(set, dry ?? set, hall.room, art, side);
    const [paint, first] = side < 0 ? [0x1f4f44, 0] : [0x5a2436, 2];
    kit.at(side * 6.71, SQUARE.y, -11.45, 0, () => flowerBarrow(kit, paint, first, art.prices));
    kit.light({ colour: 0xffc68c, intensity: 0.32, reach: 5, size: 1 }, [side * 6.5, 2.7, -9.9]);
    yield;
  }
  const hung = swags(kit);
  lampPosts(kit);
  const halo = lampHalo();
  const raised = set.raise(group);
  dry?.settle(raised, group);
  const textures = [halo, ...raised.textures];
  hall.room.come(group);
  hall.people.come(group);
  setts(group, quality);
  if (quality === 'low') {
    wetPiazza(group);
    lampAuras(group, halo, [...ARCH_LANTERNS, ...hung], 2.6);
  }
  yield;
  const perform = yield* piazzaShow(group, halo, quality);
  yield;
  const florists = [-1, 1].map((side): Bystander => ({ at: [side * 6.9, -12.75], yaw: 0, woman: side < 0 }));
  const buyers: readonly Bystander[] =
    quality === 'high'
      ? [
          { at: [-5.1, -10.15], yaw: 3.4, woman: true },
          { at: [8.1, -10.2], yaw: 2.8, woman: false },
          { at: [7.4, -10.05], yaw: 3.3, woman: true },
          { at: [-0.5, -24.1], y: HALL_FLOOR, yaw: 1.1, act: 'chat' },
          { at: [0.25, -23.9], y: HALL_FLOOR, yaw: -1.7, act: 'chat' },
          { at: [1.42, -22.5], y: HALL_FLOOR, yaw: 1.5 },
        ]
      : [];
  const linger = bystanders(group, {
    seed: 881,
    quality,
    wardrobe: 'kensington',
    ground: SQUARE.y,
    people: [...florists, ...buyers],
  });
  yield;
  const walk = streetCrowd(group, {
    quality,
    seed: 88,
    count: 29,
    shopping: true,
    path: (_, lane) => 14.6 + lane * 1.27,
  });
  yield;
  perform(0);
  return {
    group,
    tick(t: number, visitSeconds = t) {
      if (reduced) return;
      perform(visitSeconds);
      linger(t);
      walk(t);
    },
    dispose() {
      disposeLandmark(group, textures);
    },
  };
}
