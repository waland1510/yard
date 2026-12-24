import type { DistrictLook, Dressing, Rng } from './district-look';
import { entrance, panelledDoor } from './house-doors';
import { joints } from './house-front';
import { freshPaint, type GroundFloor, type House } from './house-plan';
import { type Casement, fitWindow } from './house-windows';
import { railing } from './ironwork';
import type { UvRect } from './mesh-batch';
import { pickFloat, pickFrom, pickInt } from './rng';
import { premises, shopFloor } from './shop-fronts';
import type { StreetAtlas } from './street-atlas';
import { cabinet, castBin, nearKerb, parkingSign, planter } from './street-furniture';
import { buildHouse } from './street-houses';
import { DOME, type StreetKit } from './street-kit';
import { FRONTAGE } from './street-plan';
import {
  balconyPicture,
  bench,
  bin,
  columns,
  flowerBox,
  lantern,
  leafPicture,
  ledge,
  pillarBox,
  railPicture,
  steps,
  topiary,
  tree,
} from './street-props';
import { board } from './street-shops';
import { homely, quiet } from './street-windows';
import { wallOf } from './wall-relief';

const STUCCO = [0xf6f0e2, 0xfbf6ea, 0xf2ead8, 0xf8f2e6, 0xf4dfd2, 0xe5ecea];
const DOORS = ['#15181c', '#7d1f2b', '#1f3a5c', '#e2b63e', '#2d5a4a', '#b9d3cf', '#d98c9d'];
const PLANE = [0x8dbb52, 0xa5cb62, 0x6fa348, 0xbdd873];
const BLOOMS = [0xffffff, 0xf2a7c3, 0x9b7bd0, 0xe8476a];

const CASEMENT: Casement = {
  panes: [2, 4],
  frame: 0xf6f1e6,
  head: 'lintel',
  first: 'pediment',
  guests: ['cat', 'pianist', 'plant', 'reader'],
  reveal: 0.18,
};

function dress(atlas: StreetAtlas, rng: Rng): Dressing {
  const sash = { frame: '#fffaf0', columns: 2, rows: 4, glass: ['#a9c4d6', '#3b4a59'] as const };
  const dark = [
    atlas.cell('sash-a', 150, 250, quiet(sash, '#efe6d2')),
    atlas.cell('sash-b', 150, 250, quiet(sash, '#d9c3b0')),
    atlas.cell('sash-c', 150, 250, quiet(sash, null)),
    atlas.cell('sash-d', 150, 250, quiet({ ...sash, glass: ['#ffe2ae', '#6b6258'] }, null)),
  ];
  const lit = [
    atlas.cell('home-cat', 150, 250, homely(sash, 'cat', '#ffdf9e', '#c9b08e')),
    atlas.cell('home-lamp', 150, 250, homely(sash, 'lamp', '#ffdf9e', '#b98f7a')),
    atlas.cell('home-piano', 150, 250, homely(sash, 'pianist', '#ffdf9e', '#8fa3a1')),
  ];
  const doors = [0, 1, 2, 3].map((i) =>
    entrance(atlas, `door-${i}`, {
      paint: pickFrom(rng, DOORS),
      surround: '#fbf6ea',
      number: String(pickInt(rng, 2, 98)),
      light: '#cfe0e6',
    })
  );
  const rail = atlas.cell('rail', 400, 170, railPicture);
  const balcony = atlas.cell('balcony', 700, 150, balconyPicture);
  const leaf = atlas.cell('leaf', 256, 256, leafPicture('leaf'));
  const plaque = atlas.cell('plaque', 200, 200, (ctx, _, w) => {
    ctx.fillStyle = '#f7f2e6';
    ctx.fillRect(0, 0, w, w);
    ctx.fillStyle = '#1f4f94';
    ctx.beginPath();
    ctx.arc(w / 2, w / 2, w * 0.47, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w / 2, w / 2, w * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.fillText('MR. X', w / 2, w * 0.45);
    ctx.font = '19px Georgia, serif';
    ctx.fillText('was nearly', w / 2, w * 0.59);
    ctx.fillText('caught here', w / 2, w * 0.7);
  });
  const shops = [
    { name: 'FORGET-ME-KNOT', goods: 'flowers', paint: '#36574a', letters: '#f4e3b8' },
    { name: 'THE CRUMB TRAIL', goods: 'cakes', paint: '#e8b9bf', letters: '#5a2433' },
    { name: 'THE BIG CHEESE', goods: 'cheese', paint: '#24384f', letters: '#f3cf79' },
    { name: 'MAGNIFY OPTICIANS', goods: 'spectacles', paint: '#1d1f24', letters: '#f2e4c4' },
  ] as const;
  const first = pickInt(rng, 0, shops.length);
  const fronts = [0, 1, 2, 3].map((i) =>
    premises(atlas, `shop-${i}`, shops[(first + i) % 4], { night: false, mirrored: i % 2 === 1, size: [660, 340] })
  );
  const signs = [0, 1, 2, 3].map((i) => {
    const { name, paint, letters } = shops[(first + i) % 4];
    return atlas.cell(`sign-${i}`, 400, 90, board(name, paint, letters, false));
  });

  let count = 0;
  const porch: GroundFloor = (kit, width, height, random, near, carve) => {
    const n = count++;
    const doorX = width / 2 - 1.45;
    const columns_ = [-width / 2 + 1.3, -width / 2 + 3.2].filter((x) => x <= doorX - 1.4);
    const windows = columns_.map((x) => ({ x, y: 1, w: 1.15, h: height - 1.75 }));
    if (carve) {
      const doorway = { x: doorX, y: 0.42, w: 1.16, h: height - 0.95 };
      carve([doorway, ...windows]);
      joints(kit, 0xcfc6b4, width, [doorway, ...windows], [0.46, height - 0.3, 0.42]);
      panelledDoor(kit, doorway, doors[n % 4], { trim: 0xf6f1e6, lit: false });
    } else kit.pane(doors[n % 4].picture, doorX, 0.42, 0.03, 1.2, height - 0.95);
    for (const hole of windows) {
      const luck = random();
      if (carve)
        fitWindow(kit, hole, {
          casement: { ...CASEMENT, head: 'none' },
          brick: 0xf6f1e6,
          trim: 0xfffaf0,
          lit: luck < 0.1,
          luck,
          room: [2.6, height, hole.y],
        });
      else {
        kit.pane(dark[Math.floor(luck * dark.length)], hole.x, hole.y, 0.03, hole.w, hole.h);
        ledge(kit, 0xfffaf0, [hole.x, 0.86, 0], [1.4, 0.14, 0.18]);
      }
      if (near && n % 2 === 0) flowerBox(kit, random, hole.x, 1, 0.16, 1.1, BLOOMS);
    }
    if (!near) {
      kit.box('trim', 0xfffaf0, [doorX, height - 0.27, 0.65], [2.2, 0.3, 1.36]);
      return;
    }
    steps(kit, 0xe9e2d2, doorX, 1.7, 1.2, 3);
    columns(kit, 0xfffaf0, [doorX - 0.82, doorX + 0.82], 1.05, height - 0.28, 0.15);
    kit.slab('solid', 0xfffaf0, [doorX, height - 0.12, 0.65], [2.2, 0.3, 1.36]);
    kit.slab('solid', 0xf2ead9, [doorX, height + 0.07, 0.68], [2.36, 0.1, 1.46]);
    railing(kit, rail, -width / 2, doorX - 1, 1.42, 1.05);
    if (near) {
      for (const side of [-1, 1]) topiary(kit, doorX + side * 0.8, 0.05, 1.62, 0xd8d0c0, n % 3 === 0);
      if (n % 7 === 2) kit.pane(plaque, -width / 2 + 2.3, height - 0.75, 0.04, 0.7, 0.7);
    }
    ledge(kit, 0xfffaf0, [0, height - 0.16, 0], [width, 0.18, 0.2]);
  };
  const terraceTop = pickFrom(rng, ['mansard', 'parapet'] as const);
  const house = (random: Rng, beside?: House): House => {
    const width = pickFloat(random, 5.6, 6.8);
    const paint = freshPaint(random, STUCCO, beside);
    return {
      width,
      depth: 8,
      floors: 3,
      groundHeight: 3.7,
      floorHeight: 3.15,
      paint,
      wall: paint,
      trim: 0xfffaf0,
      roof: 0x56606b,
      windows: { every: 2, width: 1.12, height: 2.05, rise: 0.5 },
      dark,
      lit,
      casement: CASEMENT,
      home: 0.1,
      top: terraceTop,
      chimneys: true,
      balcony,
      ground: porch,
    };
  };
  return {
    house,
    corner: (random, turn) => {
      const i = turn % 4;
      const base = house(random);
      return {
        house: {
          ...base,
          floors: 3 + (turn % 2),
          chimneys: false,
          ground: (kit, width, height, r, near, carve) => {
            shopFloor(kit, fronts[i], { width: width - 0.3, height: height - 0.2 }, carve);
            ledge(kit, 0xfffaf0, [0, height - 0.2, 0], [width, 0.2, 0.3]);
            if (!near) return;
            for (let x = -width / 2 + 0.8; x < width / 2 - 1.8; x += 1.9)
              flowerBox(kit, r, x + 0.4, 0, 0.42, 1.3, BLOOMS);
          },
        },
        front: {
          entrance: doors[turn % 4],
          name: signs[i],
          windows: dark,
          trim: 0xfffaf0,
          from: 4.2,
          storey: 3.15,
        },
        face: (kit, width, height) => {
          ledge(kit, 0xfffaf0, [0, height - 0.12, 0], [width, 0.3, 0.4]);
          kit.shape(DOME, 'solid', 0x6f8f86, [0, height + 0.3, -0.9], [1.75, 1.9, 1.75]);
          kit.post('solid', 0xfffaf0, [0, height + 0.1, -0.9], 1.8, 0.32);
          kit.rod('solid', 0xd9b252, [0, height + 2.1, -0.9], [0, height + 3.1, -0.9], 0.04);
        },
      };
    },
    court: (kit, random) => garden(kit, random, house, rail, leaf),
    lamp: (kit, near) => lantern(kit, 0x17191d, 0xfff2cf, near),
    furniture: (kit, random, spot) => {
      if (spot === 0)
        nearKerb(kit, [
          () => planter(kit, 0, 0, BLOOMS),
          () => cabinet(kit, 0, 0),
          () => parkingSign(kit, 0, 0.1),
          () => castBin(kit, 0, 0),
        ]);
      else if (spot === 1) pillarBox(kit, 0, 0);
      else tree(kit, random, leaf, 0, -0.1, pickFloat(random, 1.15, 1.4), PLANE);
      if (spot === 2) bin(kit, 1.6, 0);
    },
  };
}

function garden(kit: StreetKit, rng: Rng, house: (rng: Rng) => House, rail: UvRect, leaf: UvRect) {
  const half = FRONTAGE + 1.8;
  kit.floor('grass', 0xf4ffe0, -half, 9.2, half, 21.4, 0.07);
  kit.floor('paving', 0xf6ead2, -0.9, 9.2, 0.9, 21.4, 0.08);
  kit.at(0, 0, 9, Math.PI, () => {
    railing(kit, rail, -FRONTAGE, -1, 0, 1.3);
    railing(kit, rail, 1, FRONTAGE, 0, 1.3);
    for (const x of [-1.05, 1.05]) {
      kit.box('solid', 0xf2e9d6, [x, 0, 0], [0.42, 1.65, 0.42]);
      kit.ball('solid', 0xf8f1e2, [x, 1.86, 0], [0.22, 0.24, 0.22]);
    }
  });
  kit.at(0, 0, 10.2, Math.PI, () => {
    for (const x of [-3.2, 3.2]) bench(kit, x, 0);
  });
  for (const x of [-6.4, -3.6, 3.7, 6.5])
    tree(kit, rng, leaf, x, pickFloat(rng, 15, 19), pickFloat(rng, 1.3, 1.7), PLANE);
  for (let x = -7; x <= 7; x += 1.4) {
    if (Math.abs(x) < 1.2) continue;
    kit.ball('solid', 0x4c8240, [x, 0.4, 9.75], [0.8, 0.5, 0.42]);
    for (const dx of [-0.35, 0, 0.3]) kit.bud('trim', pickFrom(rng, BLOOMS), [x + dx, 0.84, 9.55], 0.1, x + dx);
  }
  kit.post('solid', 0xe9e0cd, [0, 0.08, 15.5], 1.35, 0.4);
  kit.post('solid', 0xe9e0cd, [0, 0.48, 15.5], 0.2, 0.85);
  kit.post('solid', 0xe9e0cd, [0, 1.3, 15.5], 0.72, 0.16);
  kit.clump('solid', 0x4a7b3f, [0, 1.6, 15.5], [0.5, 0.35, 0.5]);
  let x = -13;
  while (x < 13) {
    const next = house(rng);
    kit.at(x + next.width / 2, 0, 24.4, Math.PI, () => buildHouse(kit, next, rng, true));
    x += next.width;
  }
}

export const KENSINGTON: DistrictLook = {
  wall: wallOf({ kind: 'stucco', seed: 57 }, (ctx, size) => {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(120, 104, 84, 0.022)' : 'rgba(255, 255, 255, 0.05)';
      ctx.fillRect((i * 97) % size, (i * 211) % size, 40 + (i % 60), 5 + (i % 40));
    }
  }),
  road: 0xffffff,
  paving: 0xfff6e6,
  night: false,
  shine: 0.35,
  lamps: { colour: 0xffe2b0, intensity: 0, reach: 9 },
  setback: 1.7,
  dress,
};
