import type { DistrictLook, Dressing, Rng } from './district-look';
import {
  balusters,
  blossoms,
  glassDoor,
  glaze,
  glazing,
  louvres,
  neonScript,
  pennant,
  petalRail,
  scallops,
  spray,
  stucco,
  type Treat,
  valance,
  vitrine,
} from './dream-art';
import { BLOSSOM, bunting, plaza, seaside } from './dream-court';
import { type DreamArt, dreamHouse, VILLAS, type Villa } from './dream-houses';
import { LID } from './dream-lids';
import { CREAM, globeLamp, palm, planter, tiledDome, vase } from './dream-props';
import { ARCHIVOLT, BENT_PANE, CONE, DRUM, reveal, spandrels } from './front-shapes';
import { gelatoCart } from './gelato-cart';
import { pickFloat, pickFrom, pickInt } from './rng';
import type { StreetAtlas } from './street-atlas';
import { BULB, type Shade, type StreetKit, tinted, wallUv } from './street-kit';
import { FRONTAGE } from './street-plan';
import { bench, leafPicture, tree } from './street-props';
import { wallOf } from './wall-relief';

const TREATS: readonly (readonly [Treat, string, string, string, string, readonly [number, number]])[] = [
  ['gelato', 'Peachy Keen Gelato', '#e8447e', '#fff1e6', '#ffe0c8', [0xef8fa8, 0xfff4e6]],
  ['flowers', 'The Rosy Outlook', '#d8387a', '#fdf3e2', '#e2f0dc', [0x8fcac0, 0xfff4e6]],
  ['cakes', 'Sugar Pavement', '#f0567e', '#e6f4f0', '#ffe9d0', [0xf6c9a0, 0xfff4e6]],
  ['shells', 'Shell We Dance', '#1fa79a', '#fff0ec', '#dceff2', [0x86bcd8, 0xfff4e6]],
  ['skates', 'Roll Models', '#7a58d0', '#fff3dc', '#efe0f4', [0xb9a6de, 0xfff4e6]],
  ['gowns', 'Sunday Best', '#e04a90', '#f3ecfa', '#fbe4ea', [0xe57f9c, 0xf9d9df]],
  ['records', 'High Tide Records', '#e2703a', '#eef6fa', '#f8e6c8', [0xf4a97e, 0xfff4e6]],
  ['hats', 'Brims & Proper', '#2f8fc4', '#fdeef0', '#f6ecd4', [0xf6d080, 0xfff4e6]],
];

const CORNERS: readonly Villa[] = [
  { storeys: ['arched', 'shutters'], top: 'balustrade', ground: 'cafe', width: [7, 7] },
  { storeys: ['deco', 'deco'], top: 'balustrade', ground: 'boutique', width: [7, 7] },
  { storeys: ['loggia', 'arched'], top: 'balustrade', ground: 'arcade', width: [7, 7] },
  { storeys: ['glazed', 'glazed'], top: 'balustrade', ground: 'cafe', width: [7, 7] },
];

const ROTUNDA_FOOT = 4;

function dress(atlas: StreetAtlas, rng: Rng): Dressing {
  const first = pickInt(rng, 0, TREATS.length);
  const chosen = [0, 1, 2, 3, 4].map((i) => TREATS[(first + i * 3) % TREATS.length]);
  const windows = chosen.map(([treat, , , , room]) => atlas.cell(`vitrine-${treat}`, 600, 330, vitrine(treat, room)));
  const tiles = atlas.cell('scallops', 400, 400, scallops);
  const glazed = atlas.cell('glaze', 256, 256, glaze);
  const rail = atlas.cell('rail', 640, 170, petalRail);
  const posts = atlas.cell('balusters', 420, 170, balusters);
  const signs = chosen.map(([treat, name, tube, back]) =>
    atlas.cell(`sign-${treat}`, 480, 84, neonScript(name, tube, back))
  );
  const glass = [
    atlas.cell('glass-a', 160, 280, glazing('#fbe3e6')),
    atlas.cell('glass-b', 160, 280, glazing(null)),
    atlas.cell('glass-c', 160, 280, glazing('#fdf4dc', '#cbe7ee', '#51808f')),
    atlas.cell('glass-d', 160, 280, glazing('#d9ecea', '#f6d9cf', '#5a7686')),
  ];
  const arched = [
    atlas.cell('arched-a', 160, 280, glazing('#fbe3e6', undefined, undefined, 0.24)),
    atlas.cell('arched-b', 160, 280, glazing(null, '#cbe7ee', '#51808f', 0.24)),
  ];
  const doors = ['#e58aa2', '#74b8ae', '#f0c268', '#8fa9d8'].map((paint, i) =>
    atlas.cell(`door-${i}`, 150, 280, glassDoor(paint))
  );
  const art: DreamArt = {
    scallops: tiles,
    glaze: glazed,
    rail,
    balusters: posts,
    valance: atlas.cell('valance', 400, 60, valance),
    louvres: atlas.cell('louvres', 80, 240, louvres),
    leaf: atlas.cell('leaf', 200, 200, leafPicture('leaf')),
    blossom: atlas.cell('blossom', 256, 256, blossoms),
    glass,
    arched,
    doors,
    shops: chosen.map(([treat, , , back, room, stripe], i) => ({
      treat,
      room: Number.parseInt(room.slice(1), 16),
      window: windows[i],
      sign: signs[i],
      paint: Number.parseInt(back.slice(1), 16),
      stripe,
    })),
  };
  const flag = atlas.cell('pennant', 64, 96, pennant);
  const jet = atlas.cell('spray', 256, 256, spray);
  const [[, gelateria, tube, back]] = TREATS;
  const ices = atlas.cell('sign-gelato', 480, 84, neonScript(gelateria, tube, back));
  const { shops } = art;

  let count = pickInt(rng, 0, VILLAS.length);
  const house = (random: Rng) => {
    const n = count++;
    return dreamHouse(art, VILLAS[(n * 3) % VILLAS.length], shops[(n * 2) % shops.length], random);
  };
  return {
    house,
    corner: (random, turn) => {
      const shop = shops[turn % shops.length];
      const base = dreamHouse(art, CORNERS[turn % 4], shop, random, true);
      const tile = pickFrom(random, [0xe59aa4, 0x8fc6bd, 0xe8b08c, 0xa8bfe0]);
      return {
        house: base,
        face: (kit, width, height) => {
          kit.pane(art.doors[turn % 4], 0, 0.1, 0.05, 1.5, 2.7);
          kit.at(0, 0, 0.06, 0, () => spandrels(kit, { x: 0, y: 0.1, w: 1.5, h: 2.7, arched: true }, base.wall));
          kit.at(0, 0, 0.5, 0, () => {
            const portal = { x: 0, y: 0, w: 1.5, h: 2.8, arched: true };
            reveal(kit, portal, 0.5, 0xf0dcd0);
            kit.shape(ARCHIVOLT, 'trim', CREAM, [0, 2.05, -0.5], [1.506, 1.506, 0.51]);
            for (const side of [-1, 1]) kit.box('trim', CREAM, [side * 0.86, 0, -0.25], [0.24, 2.05, 0.52]);
          });
          kit.box('trim', 0xe6d6c8, [0, 0, 0.62], [2.1, 0.12, 0.9]);
          for (const side of [-1, 1]) {
            vase(kit, random, art.leaf, [side * (width / 2 - 0.42), 0.05, 0.42], 0.95, CREAM);
            kit.at((side * width) / 2, 0, -0.03, (side * Math.PI) / 8, () => quoin(kit));
          }
          kit.slab('trim', shop.paint, [0, 3.36, 0.2], [width - 0.3, 0.74, 0.3]);
          kit.pane(shop.sign, 0, 3.05, 0.36, width - 0.42, 0.62);
          rotunda(kit, art, random, ROTUNDA_FOOT, height, tile, base.wall);
        },
      };
    },
    court: (kit, random, reach) => plaza(kit, random, art, jet, house, reach),
    lamp: globeLamp,
    furniture: (kit, random, spot) => {
      if (spot === 0) return planter(kit, random, art.leaf, 0, -0.05, 1.3, 0xf0b8c0);
      if (spot === 1) {
        if (random() < 0.5) kit.at(1.9, 0, -0.05, Math.PI, () => gelatoCart(kit, ices));
        else bench(kit, 1.9, 0, 0xf4e6da);
        tree(kit, random, art.blossom, 0, 0.1, 0.9, BLOSSOM, 0x8c6e66, 'cherry');
        return;
      }
      palm(kit, random, 0, -0.1, pickFloat(random, 5.4, 7));
      planter(kit, random, art.leaf, 1.9, -0.05, 1.3, 0xf0b8c0);
    },
    overhead: (kit, _, z) => bunting(kit, flag, FRONTAGE + 1.2, 7.2, z),
    skyline: seaside,
  };
}

function quoin(kit: StreetKit) {
  kit.box('trim', CREAM, [0, 0, 0], [0.34, 0.36, 0.34]);
  kit.post('trim', CREAM, [0, 0.34, 0], 0.11, ROTUNDA_FOOT - 0.5);
  kit.box('trim', CREAM, [0, ROTUNDA_FOOT - 0.24, 0], [0.32, 0.18, 0.32]);
}

function rotunda(kit: StreetKit, art: DreamArt, rng: Rng, foot: number, height: number, tile: number, wall: Shade) {
  const radius = 2;
  const top = height + 0.9;
  kit.at(0, 0, -0.65, 0, () => {
    kit.shape(CONE, 'solid', CREAM, [0, foot, 0], [radius, -0.5, radius]);
    kit.shape(DRUM, 'wall', wall, [0, foot, 0], [radius, top - foot, radius], [0, 0, 0], wallUv(0, 0, 12, top - foot));
    for (let y = foot + 0.75; y < height - 1.4; y += 3) {
      for (const turn of [-1.05, 0, 1.05]) {
        kit.shape(
          BENT_PANE,
          'pane',
          0xffffff,
          [0, y, 0],
          [radius * 1.015, 1.9, radius * 1.015],
          [0, turn, 0],
          pickFrom(rng, art.glass)
        );
        for (const edge of [-0.27, 0.27]) {
          const [sx, cz] = [Math.sin(turn + edge) * radius, Math.cos(turn + edge) * radius];
          kit.rod('trim', CREAM, [sx, y, cz], [sx, y + 1.95, cz], 0.065);
        }
      }
      for (const [at, grow, tall] of [
        [y - 0.12, 0.12, 0.12],
        [y + 1.92, 0.08, 0.13],
      ]) {
        kit.shape(DRUM, 'trim', CREAM, [0, at, 0], [radius + grow, tall, radius + grow]);
        kit.shape(LID, 'trim', CREAM, [0, at + tall, 0], [radius + grow, radius + grow, 1], [-Math.PI / 2, 0, 0]);
        kit.shape(LID, 'trim', tinted(CREAM, 0.6), [0, at, 0], [radius + grow, radius + grow, 1], [Math.PI / 2, 0, 0]);
      }
    }
    for (const [at, grow, tall] of [
      [foot - 0.06, 0.06, 0.2],
      [top - 0.1, 0.32, 0.24],
    ]) {
      kit.shape(DRUM, 'trim', CREAM, [0, at, 0], [radius + grow, tall, radius + grow]);
      kit.shape(LID, 'trim', tinted(CREAM, 0.6), [0, at, 0], [radius + grow, radius + grow, 1], [Math.PI / 2, 0, 0]);
      kit.shape(LID, 'trim', CREAM, [0, at + tall, 0], [radius + grow, radius + grow, 1], [-Math.PI / 2, 0, 0]);
    }
    tiledDome(kit, art.scallops, [0, top + 0.14, 0], radius + 0.1, 2.3, tile);
    kit.shape(DRUM, 'solid', CREAM, [0, top + 2.34, 0], [0.42, 0.62, 0.42]);
    kit.shape(CONE, 'solid', tile, [0, top + 2.96, 0], [0.56, 0.62, 0.56]);
    kit.rod('trim', 0xd8ae62, [0, top + 3.5, 0], [0, top + 4.7, 0], 0.03);
    kit.shape(BULB, 'trim', 0xd8ae62, [0, top + 4.75, 0], [0.1, 0.14, 0.1]);
  });
}

export const DREAM: DistrictLook = {
  wall: wallOf({ kind: 'stucco', seed: 31, wear: 0.12 }, stucco),
  road: 0xf4eaea,
  paving: 0xf6ebe2,
  roadKind: 'boulevard',
  pavingKind: 'terrazzo',
  markings: 'crossings',
  night: false,
  shine: 0.85,
  lamps: { colour: 0xfff0dc, intensity: 0, reach: 9 },
  setback: 1.4,
  water: { body: 0x6686cb, silt: 0x4f7fb4 },
  dress,
};
