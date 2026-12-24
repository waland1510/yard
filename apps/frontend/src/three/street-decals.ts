import * as THREE from 'three';
import { FITTINGS, WAYS } from './decal-fittings';
import type { Art, Spot } from './decal-tools';
import { WEAR } from './decal-wear';
import type { Direction } from './directions';
import type { UvRect } from './mesh-batch';
import { PixelSheet, type Region } from './pixel-sheet';
import { makeRng, pickFloat, pickFrom } from './rng';
import { type StreetKit, tinted } from './street-kit';
import { FRONTAGE, ROAD_HALF, rotYForDirection, SIDE_STREET } from './street-plan';

type Mark = keyof typeof PLACES;

const SIDE = 1024;

const PLACES = {
  cracks: { x: 256, y: 0, w: 256, h: 256 },
  patch: { x: 512, y: 0, w: 512, h: 256 },
  cover: { x: 0, y: 256, w: 192, h: 192 },
  lid: { x: 192, y: 256, w: 192, h: 128 },
  gully: { x: 384, y: 256, w: 128, h: 128 },
  blister: { x: 512, y: 256, w: 128, h: 128 },
  gum: { x: 640, y: 256, w: 256, h: 256 },
  stain: { x: 896, y: 256, w: 128, h: 256 },
  grime: { x: 0, y: 512, w: 512, h: 128 },
  litter: { x: 512, y: 512, w: 512, h: 128 },
  track: { x: 0, y: 640, w: 128, h: 64 },
  telephone: { x: 0, y: 704, w: 512, h: 64 },
  bin: { x: 512, y: 704, w: 256, h: 64 },
  ways: { x: 0, y: 768, w: 256, h: 128 },
  pit: { x: 256, y: 768, w: 256, h: 256 },
  plate: { x: 512, y: 768, w: 128, h: 128 },
  parking: { x: 640, y: 768, w: 128, h: 192 },
  news: { x: 768, y: 768, w: 256, h: 192 },
  menu: { x: 0, y: 896, w: 128, h: 128 },
  slab: { x: 0, y: 0, w: 128, h: 128 },
  broken: { x: 128, y: 0, w: 128, h: 128 },
  leaves: { x: 0, y: 128, w: 256, h: 128 },
  trench: { x: 192, y: 384, w: 448, h: 128 },
  skid: { x: 128, y: 640, w: 512, h: 64 },
  grit: { x: 640, y: 640, w: 384, h: 64 },
  grate: { x: 128, y: 896, w: 128, h: 128 },
  coal: { x: 512, y: 896, w: 128, h: 128 },
} as const satisfies Record<string, Region>;

const PAINT: Record<Mark, Art> = { ...FITTINGS, ...WEAR };

interface DecalSheet {
  texture: THREE.DataTexture;
  rects: Record<Mark, UvRect>;
}

let sheet: DecalSheet | null = null;

function decalSheet(): DecalSheet {
  if (sheet) return sheet;
  const picture = new PixelSheet(SIDE, SIDE, [60, 60, 60]);
  const rects: Partial<Record<Mark, UvRect>> = {};
  const marks = Object.keys(PLACES) as Mark[];
  for (const name of marks) rects[name] = picture.rect(PLACES[name], 2);
  const texture = picture.texture(
    marks.map((name, i) => () => PAINT[name](picture, PLACES[name], makeRng((i + 1) * 6113)))
  );
  texture.anisotropy = 8;
  sheet = { texture, rects: rects as Record<Mark, UvRect> };
  return sheet;
}

export function markMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: decalSheet().texture,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    roughness: 0.84,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}

export function groundMark(
  kit: StreetKit,
  mark: Mark,
  [x, y, z]: readonly [number, number, number],
  [w, d]: Spot,
  yaw = 0,
  colour: THREE.Color | number = 0xffffff
) {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  const [ax, az, ux, uz] = [w * c, -w * s, -d * s, -d * c];
  kit.sheet(
    'mark',
    colour,
    [x - (ax + ux) / 2, y, z - (az + uz) / 2],
    [ax, 0, az],
    [ux, 0, uz],
    colour,
    decalSheet().rects[mark]
  );
}

export function signMark(
  kit: StreetKit,
  mark: Mark | UvRect,
  [x, y, z]: readonly [number, number, number],
  [w, h]: Spot,
  lean = 0
) {
  const rect = typeof mark === 'string' ? decalSheet().rects[mark] : mark;
  const up = [0, h * Math.cos(lean), -h * Math.sin(lean)] as const;
  kit.sheet('mark', 0xffffff, [x - w / 2, y - h / 2, z + up[2] / -2], [w, 0, 0], up, 0xffffff, rect);
}

export function wayRect(line: number): UvRect {
  const { x, y, w } = PLACES.ways;
  const from = y + (line % WAYS.length) * 42;
  return [x / SIDE, from / SIDE, (x + w) / SIDE, (from + 42) / SIDE];
}

const FALLEN: Partial<Record<string, readonly number[]>> = {
  north: [0xb8752e, 0xa8552a, 0xc79a42, 0x8a4a28],
  bloomsbury: [0xe6b4c8, 0xf0ccd8],
  kensington: [0x9a8a4c, 0x7c6a3c],
};
const DUST = [0x6e6250, 0x5c5446] as const;
const BROWN = [0x8a6a34, 0x6e5a30, 0x9a7440] as const;
const NEW_STONE = [0x9a9384, 0x77746e, 0xa89c84] as const;
const RANK = -2.4;

interface MarkedArm {
  dir: Direction;
  mouth: 'road' | 'court' | 'river' | 'scene';
  /** The -x side, then the +x side: the z at which the wall begins, null for none. */
  walls: readonly (number | null)[];
}

interface MarkedGround {
  name: string;
  arms: readonly MarkedArm[];
  asphalt: number;
  /** Heights of the painted road and of the paving. */
  road: number;
  paving: number;
}

export function markGround(kit: StreetKit, { name, arms, asphalt, road, paving }: MarkedGround) {
  if (!kit.fine) return;
  const rng = kit.extra;
  const [onRoad, onPaving] = [road + 0.004, paving + 0.004];
  const spin = () => rng() * Math.PI * 2;
  const fallen = FALLEN[name];
  groundMark(kit, 'cover', [pickFloat(rng, -3, 3), onRoad + 0.003, pickFloat(rng, -3.4, -1.6)], [0.72, 0.72], spin());
  groundMark(kit, 'cracks', [pickFloat(rng, -3, 3), onRoad, pickFloat(rng, -3, 3)], [2.6, 2.6], spin());
  const trench = (across: number, z: number) => {
    for (const half of [-1, 1]) {
      const at = [half * 2.33, onRoad + 0.001, z] as const;
      groundMark(kit, 'trench', at, [4.66, across], half < 0 ? 0 : Math.PI, tinted(asphalt, 0.94));
    }
  };
  kit.at(0, 0, 0, pickFrom(rng, [0, Math.PI / 2, Math.PI, -Math.PI / 2]), () => trench(0.62, pickFloat(rng, 2.2, 3.6)));

  const flag = ([x, z]: Spot) => {
    const at = [x, onPaving + 0.001, z] as const;
    const turn = rng() < 0.5 ? 0 : Math.PI / 2;
    if (rng() < 0.45) groundMark(kit, 'broken', at, [0.74, 0.74], turn);
    else groundMark(kit, 'slab', at, [pickFloat(rng, 0.62, 0.95), 0.57], turn, tinted(pickFrom(rng, NEW_STONE), 0.95));
  };

  const court = () => {
    for (let x = -4; x <= 4; x += 2) groundMark(kit, 'grime', [x, onRoad, ROAD_HALF - 0.22], [2, 0.44]);
    for (let i = 0; i < 6; i++)
      groundMark(kit, 'gum', [pickFloat(rng, -7, 7), onPaving, pickFloat(rng, 6, 8)], [1.7, 1.7], spin());
    groundMark(kit, 'lid', [pickFloat(rng, -4, 4), onPaving, 6.4], [0.92, 0.62]);
    for (let i = 0; i < 4; i++) flag([pickFloat(rng, -6, 6), pickFloat(rng, 5.9, 9)]);
  };

  const carriageway = () => {
    const end = SIDE_STREET.from;
    const [from, long] = [pickFloat(rng, 7, 7.8), pickFloat(rng, 3.4, 4.4)];
    for (const wheel of [-0.74, 0.74])
      groundMark(kit, 'skid', [RANK + wheel, onRoad + 0.002, from + long / 2], [long, 0.19], -Math.PI / 2);
    if (rng() < 0.6) trench(pickFloat(rng, 0.55, 0.9), pickFloat(rng, 8.4, 13));
    for (const x of [-3.2, -1.5, 1.5, 3.2])
      groundMark(kit, 'track', [x, onRoad, (ROAD_HALF + end) / 2 + 1], [0.95, end - ROAD_HALF - 3]);
    for (let i = 0; i < 2; i++) {
      const at = [pickFloat(rng, -3.4, 3.4), onRoad, pickFloat(rng, 9 + i * 13, 19 + i * 14)] as const;
      const size = [pickFloat(rng, 1.8, 3.6), pickFloat(rng, 0.9, 1.6)] as const;
      groundMark(kit, 'patch', at, size, i ? 0 : Math.PI / 2, asphalt);
      groundMark(kit, 'cracks', [pickFloat(rng, -4, 4), onRoad, pickFloat(rng, 9, 34)], [2.4, 2.4], spin());
      const drip = [2.4 * (i ? 1 : -1) + rng() * 0.6, onRoad, pickFloat(rng, 9, 14)] as const;
      groundMark(kit, 'stain', drip, [0.9, 1.9], rng() - 0.5);
      const cover = [
        pickFrom(rng, [-2.3, 2.3]) + rng() * 0.5,
        onRoad + 0.003,
        pickFloat(rng, 8 + i * 9, 15 + i * 12),
      ] as const;
      groundMark(kit, 'cover', cover, [0.7, 0.7], spin());
    }
  };

  const roadside = (side: 1 | -1, wall: number | null) => {
    const end = SIDE_STREET.from;
    const inward = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    for (let z = ROAD_HALF + 3; z < end - 1; z += 2.6) {
      groundMark(kit, 'grime', [side * (ROAD_HALF - 0.24), onRoad, z], [2.6, 0.48], inward);
      if (rng() < (fallen ? 0.25 : 0.7)) continue;
      const tone = tinted(pickFrom(rng, fallen ?? DUST), pickFloat(rng, 0.7, 1));
      groundMark(kit, 'litter', [side * (ROAD_HALF - 0.26), onRoad + 0.003, z + rng()], [2.1, 0.52], inward, tone);
    }
    for (let z = ROAD_HALF + 2.9; z < 15; z += 2.3)
      groundMark(kit, 'grit', [side * (ROAD_HALF - 0.23), onRoad + 0.0035, z + rng()], [2.2, 0.46], inward);
    for (const z of [ROAD_HALF + 5.4, ROAD_HALF + 21]) {
      groundMark(kit, 'patch', [side * (ROAD_HALF - 0.36), onRoad + 0.004, z], [0.86, 0.74], 0, tinted(asphalt, 0.8));
      groundMark(kit, 'gully', [side * (ROAD_HALF - 0.25), onRoad + 0.006, z], [0.46, 0.46]);
    }
    for (let i = 0; i < 3; i++) {
      const inGutter = i > 0;
      const across = inGutter ? ROAD_HALF - pickFloat(rng, 0.2, 0.4) : pickFloat(rng, 5.6, 7.4);
      const at = [side * across, inGutter ? onRoad + 0.007 : onPaving + 0.003, pickFloat(rng, 6.8, 13)] as const;
      groundMark(kit, 'leaves', at, [0.9, 0.45], inGutter ? inward : spin(), pickFrom(rng, fallen ?? BROWN));
    }
    for (let i = 0; i < 4; i++) flag([side * pickFloat(rng, 5.7, 7.4), pickFloat(rng, 6.2 + i * 2.6, 8.6 + i * 2.6)]);
    for (let i = 0; i < 7; i++) {
      const at = [side * pickFloat(rng, 6, 7.2), onPaving, pickFloat(rng, 7, 34)] as const;
      groundMark(kit, 'gum', at, [1.6, 1.6], spin());
    }
    for (let i = 0; i < 3; i++) {
      const at = [side * pickFloat(rng, 5.9, 7.2), onPaving, pickFloat(rng, 8 + i * 9, 15 + i * 9)] as const;
      groundMark(kit, 'lid', at, [0.92, 0.62], i % 2 ? 0 : Math.PI / 2);
    }
    if (wall === null) return;
    for (let z = Math.max(9.1, wall + 1.2); z < 19; z += pickFloat(rng, 3.4, 5.6))
      groundMark(kit, 'coal', [side * (FRONTAGE - pickFloat(rng, 0.6, 1)), onPaving + 0.003, z], [0.37, 0.37], spin());
    for (let z = Math.max(9.8, wall + 1.6) + rng() * 2; z < 22; z += pickFloat(rng, 5, 9))
      groundMark(kit, 'grate', [side * (FRONTAGE - 0.27), onPaving + 0.003, z], [0.98, 0.46], inward);
    for (let z = Math.max(ROAD_HALF + 4, wall + 1.7); z < end - 1.7; z += 3.4)
      groundMark(kit, 'grime', [side * (FRONTAGE - 0.2), onPaving, z], [3.4, 0.5], inward);
  };

  for (const { dir, mouth, walls } of arms) {
    kit.at(0, 0, 0, rotYForDirection(dir), () => {
      if (mouth === 'court') court();
      if (mouth !== 'road') return;
      carriageway();
      roadside(-1, walls[0]);
      roadside(1, walls[1]);
    });
  }
}
