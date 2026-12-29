import { nameFoot } from './awnings';
import { brickwork } from './brickwork';
import { shutSides } from './court-kit';
import type { DistrictLook, Dressing, Reach, Rng } from './district-look';
import { bushColours } from './foliage-season';
import { entrance, panelledDoor } from './house-doors';
import { freshPaint, type GroundFloor, type House } from './house-plan';
import type { Casement } from './house-windows';
import { hungBasket } from './lamp-dress';
import type { UvRect } from './mesh-batch';
import { onApproach } from './near-front';
import { pickFloat, pickFrom, pickInt } from './rng';
import { premises, shopFloor } from './shop-fronts';
import type { StreetAtlas } from './street-atlas';
import { cabinet, cycleStands, fingerPost, nearKerb, planter } from './street-furniture';
import { buildHouse } from './street-houses';
import { BULB, lit, type StreetKit } from './street-kit';
import { FRONTAGE } from './street-plan';
import {
  bench,
  crown,
  flowerBox,
  hangingSign,
  lantern,
  leafPicture,
  ledge,
  phoneBox,
  pillarBox,
  steps,
  table,
  tree,
} from './street-props';
import { board, lettering } from './street-shops';
import { homely, quiet } from './street-windows';

const BRICK = [0xa35f4a, 0xb0705a, 0x93584a, 0xccae80, 0xbf9c6e, 0xa87058];
const DOORS = ['#1f3f5c', '#7d1f2b', '#2f5a3f', '#e0a52e', '#3a3a44', '#b5533a'];
const AUTUMN = [0xf0a63a, 0xe2792c, 0xf6c94c, 0xc9562a, 0xe9b545];
const BASKET = [0xe8476a, 0xffd257, 0x9b6bd0, 0xff8a4a, 0xffffff];

const ARM = 0.52;

const PUBS = ['THE FOX & FINGERPRINT', 'THE MISSING DETECTIVE', 'THE HOUND & HAT'];

const CASEMENT: Casement = {
  panes: [1, 2],
  frame: 0xf4ecdc,
  head: 'keystone',
  guests: ['cat', 'plant', 'reader'],
  reveal: 0.13,
};

function dress(atlas: StreetAtlas, rng: Rng): Dressing {
  const sash = { frame: '#fdf6e6', columns: 1, rows: 2, glass: ['#e6cfa6', '#4c5560'] as const };
  const dark = [
    atlas.cell('sash-a', 140, 250, quiet(sash, '#f3ead6')),
    atlas.cell('sash-b', 140, 250, quiet(sash, '#c9a08a')),
    atlas.cell('sash-c', 140, 250, quiet({ ...sash, glass: ['#b9cbd6', '#414c5a'] }, null)),
  ];
  const home = [
    atlas.cell('home-cat', 140, 250, homely(sash, 'cat', '#ffd790', '#b5653f')),
    atlas.cell('home-plant', 140, 250, homely(sash, 'plant', '#ffd790', '#6b7f5a')),
    atlas.cell('home-reader', 140, 250, homely(sash, 'reader', '#ffd790', '#7a4a5a')),
  ];
  const doors = [0, 1, 2, 3].map((i) =>
    entrance(atlas, `door-${i}`, {
      paint: pickFrom(rng, DOORS),
      surround: '#fdf6e6',
      number: String(pickInt(rng, 3, 199)),
      light: '#ffe0a0',
    })
  );
  const pub = pickFrom(rng, PUBS);
  const bar = premises(
    atlas,
    'pub',
    { name: pub, goods: 'pub', paint: '#17392f', letters: '#f3cd77' },
    { night: true, mirrored: false }
  );
  const plate = atlas.cell('pub-name', 500, 90, board(pub, '#17392f', '#f3cd77', true));
  const corners = [
    { name: 'PAGE & TURNER', goods: 'books', paint: '#7a2732', letters: '#f8e2b2' },
    { name: 'HOT OFF THE PRESS', goods: 'tea', paint: '#214b63', letters: '#ffe39c' },
  ] as const;
  const shops = corners.map((shop, i) => premises(atlas, `shop-${i}`, shop, { night: true, mirrored: i === 1 }));
  const plates = corners.map(({ name, paint, letters }, i) =>
    atlas.cell(`name-${i}`, 440, 84, board(name, paint, letters, true))
  );
  const sign = atlas.cell('pub-sign', 220, 280, (ctx, _, w, h) => {
    ctx.fillStyle = '#17392f';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e8b04a';
    ctx.fillRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#2a5c66';
    ctx.fillRect(20, 20, w - 40, h - 88);
    ctx.fillStyle = '#e07a34';
    for (const points of [
      [
        [62, 86],
        [58, 36],
        [98, 64],
      ],
      [
        [158, 86],
        [162, 36],
        [122, 64],
      ],
      [
        [52, 88],
        [88, 62],
        [132, 62],
        [168, 88],
        [118, 156],
        [110, 160],
        [102, 156],
      ],
    ]) {
      ctx.beginPath();
      for (const [x, y] of points) ctx.lineTo(x, y);
      ctx.fill();
    }
    ctx.fillStyle = '#1b1518';
    for (const x of [88, 132]) {
      ctx.beginPath();
      ctx.arc(x, 98, 6, 0, 7);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(110, 152, 8, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#17392f';
    lettering(ctx, pub.replace(/^THE /, ''), w / 2, h - 42, w - 40, 40);
  });
  const leaf = atlas.cell('leaf', 256, 256, leafPicture('maple'));
  const ivy = atlas.cell('ivy', 256, 256, leafPicture('leaf'));

  let count = 0;
  const villa: GroundFloor = (kit, width, height, random, near, carve) => {
    const n = count++;
    const doorX = width / 2 - 1.05;
    if (carve) {
      const doorway = { x: doorX, y: 0.3, w: 1.1, h: height - 0.62 };
      carve([doorway]);
      panelledDoor(kit, doorway, doors[n % 4], { trim: 0xf4ecdc, lit: n % 2 === 0, back: 0.34 });
    } else kit.pane(doors[n % 4].picture, doorX, 0.3, 0.03, 1.22, height - 0.62);
    if (!near) return;
    steps(kit, 0xd8c6a8, doorX, 1.5, 0.66, 2);
    for (const side of [-1, 1]) kit.box('solid', 0xfdf3df, [doorX + side * 0.78, 0, 0.42], [0.16, height - 0.35, 0.2]);
    kit.slab('solid', 0x5c4a48, [doorX, height + 0.12, 0.42], [2, 0.12, 1.15], [0.36, 0, 0]);
    kit.slab('solid', 0xfdf3df, [doorX, height - 0.2, 0.86], [1.86, 0.32, 0.1]);
    const wall = pickFrom(random, [0xa85540, 0xb86a4c]);
    kit.box('wall', wall, [-0.85, 0, 2.05], [width - 1.75, 0.62, 0.24]);
    kit.box('trim', 0xe6d2ae, [-0.85, 0.62, 2.05], [width - 1.7, 0.08, 0.32]);
    for (const x of [doorX - 0.72, doorX + 0.86]) {
      kit.box('wall', wall, [x, 0, 2.05], [0.34, 1.05, 0.34]);
      kit.box('trim', 0xe6d2ae, [x, 1.05, 2.05], [0.42, 0.1, 0.42]);
    }
    crown(
      kit,
      random,
      ivy,
      [-1, 0.85, 1.66],
      [width / 2 - 1.2, 0.42, 0.26],
      11,
      0.85,
      n % 3 ? [0x7f9a4c, 0x92a850] : [0xb5482e, 0xd0673a]
    );
    if (n % 4 === 1) kit.ball('solid', 0xe07b1f, [doorX - 0.5, 0.44, 0.95], [0.2, 0.16, 0.2]);
  };
  const terraceTop = pickFrom(rng, ['gable', 'gable', 'pitched'] as const);
  const house = (random: Rng, beside?: House): House => {
    const width = pickFloat(random, 5.5, 6.2);
    const paint = freshPaint(random, BRICK, beside);
    return {
      width,
      depth: 8,
      floors: 2,
      groundHeight: 3.3,
      floorHeight: 2.95,
      paint,
      wall: paint,
      trim: 0xf8ead0,
      roof: 0x5d5a66,
      windows: { every: 2.1, width: 0.98, height: 1.8, rise: 0.55 },
      dark,
      lit: home,
      casement: CASEMENT,
      home: 0.26,
      top: terraceTop,
      chimneys: true,
      bay: true,
      ground: villa,
    };
  };
  return {
    house,
    corner: (random, turn) => {
      const local = turn % 2 === 0;
      const shop = (turn >> 1) % 2;
      const base: House = {
        ...house(random),
        floors: 2 + (turn % 2 === 0 ? 1 : 0),
        groundHeight: 3.7,
        top: 'parapet',
        bay: false,
        chimneys: true,
        windows: { every: 2.2, width: 1.05, height: 1.9, rise: 0.6 },
        ground: (kit, width, height, r, _, carve) => {
          shopFloor(kit, local ? bar : shops[shop], { width: width - 0.2, height: height - 0.15 }, carve);
          ledge(kit, local ? 0x17392f : 0xf8ead0, [0, height - 0.16, 0], [width, 0.18, 0.34]);
          if (!local) return;
          for (let x = -width / 2 + 0.9; x < width / 2; x += 1.8)
            hangingBasket(kit, r, x, nameFoot(height - 0.15) - 0.06);
          for (const x of [-1.8, 0.4]) table(kit, x, 0.62, 0x6b4a30, 0x6b4a30);
        },
      };
      return {
        house: base,
        front: {
          entrance: doors[turn % 4],
          name: local ? plate : plates[shop],
          windows: [home[turn % 3], dark[1]],
          trim: 0xf8ead0,
          from: 4.3,
          storey: 2.95,
        },
        face: (kit, width, height) => {
          ledge(kit, 0xf8ead0, [0, height - 0.1, 0], [width, 0.3, 0.4]);
          for (const x of [-1.2, 1.2]) flowerBox(kit, random, x, 0, 0.45, 0.9, BASKET);
          if (!local) return;
          hangingSign(kit, sign, 1.5, 4.5, 1.3, 1.7, 0x2a2018);
          for (const x of [-1.5, 1.5]) {
            kit.ball('glow', lit(0xffdc9a, 1.5), [x, 2.6, 0.3], [0.13, 0.18, 0.13]);
            kit.rod('solid', 0x1c1a18, [x, 2.95, 0], [x, 2.76, 0.3], 0.02);
          }
        },
      };
    },
    court: (kit, random, reach) => green(kit, random, house, leaf, ivy, reach),
    lamp: (kit, near) => lantern(kit, 0x1d3128, 0xffefc4, near),
    furniture: (kit, random, spot) => {
      if (spot === 0) {
        nearKerb(kit, [
          () => cycleStands(kit, 1),
          () => cabinet(kit, 0, 0),
          () => planter(kit, 0, 0, BASKET, 0x5a4634),
          () => fingerPost(kit, 0, 0, 0x1d3128),
        ]);
        return;
      }
      if (spot === 1) kit.at(0.4, 0, 0, Math.PI, () => pillarBox(kit, 0, 0));
      else tree(kit, random, leaf, 0, -0.05, pickFloat(random, 1.25, 1.55), AUTUMN, 0x8a7a66);
      leaves(kit, random, spot);
    },
    skyline: (kit, _, arm) => spire(kit, arm % 2 ? 13 : -12, 120),
  };
}

function leaves(kit: StreetKit, rng: Rng, spread: number) {
  for (let i = 0; i < 16; i++) {
    const [x, z] = [pickFloat(rng, -2.6, 2.6), pickFloat(rng, -1.7, 1.2)];
    const turn = rng() * 6;
    const s = 0.09 + rng() * 0.05;
    kit.sheet(
      'trim',
      pickFrom(rng, AUTUMN),
      [x, 0.02 + spread * 0.001, z],
      [Math.cos(turn) * s, 0, Math.sin(turn) * s],
      [Math.sin(turn) * s, 0.02, -Math.cos(turn) * s]
    );
  }
}

const OUT = 0.52;

function hangingBasket(kit: StreetKit, rng: Rng, x: number, top: number) {
  const blooms = Array.from({ length: 6 }, () => pickFrom(rng, BASKET));
  kit.at(x, 0, 0, -Math.PI / 2, () =>
    onApproach(kit, (own, close) => {
      const y = top - ARM;
      if (close) hungBasket(own, OUT, y, blooms);
      else basketFromAfar(own, y, blooms);
    })
  );
}

function basketFromAfar(kit: StreetKit, y: number, blooms: readonly number[]) {
  kit.rod('solid', 0x1d1a18, [0, y + ARM, 0], [OUT, y + ARM, 0], 0.016);
  for (const side of [-0.18, 0.18]) kit.rod('trim', 0x1d1a18, [OUT, y + ARM, 0], [OUT, y, side], 0.008);
  kit.ball('solid', 0x6b4a30, [OUT, y - 0.04, 0], [0.2, 0.17, 0.2]);
  kit.clump('trim', bushColours([0x4f7d38])[0], [OUT, y + 0.08, 0], [0.31, 0.16, 0.31], 1);
  for (let i = 0; i < 10; i++) {
    const [angle, reach] = [i * 2.4, 0.28 * Math.sqrt((i + 0.5) / 10)];
    const dome = 0.1 + 0.165 * Math.sqrt(1 - (reach / 0.31) ** 2);
    const at = [OUT + Math.cos(angle) * reach, y + dome, Math.sin(angle) * reach] as const;
    kit.shape(BULB, 'trim', blooms[i % blooms.length], at, [0.062, 0.05, 0.062], [i, i * 2, 0]);
  }
}

function green(kit: StreetKit, rng: Rng, house: (rng: Rng) => House, leaf: UvRect, ivy: UvRect, reach?: Reach) {
  const half = FRONTAGE + 1.8;
  kit.floor('grass', 0xf2f0b4, -half, 8.6, half, 21, 0.07);
  kit.floor('paving', 0xf3dcb4, -1, 8.4, 1, 21, 0.08);
  for (const [x, z, s] of [
    [-5, 15.4, 1.8],
    [4.8, 15.8, 2],
    [-7.4, 18, 1.5],
    [7.8, 10.6, 1.3],
  ]) {
    tree(kit, rng, leaf, x, z, s, AUTUMN, 0x6d5a48);
    for (let i = 0; i < 3; i++)
      kit.at(x + pickFloat(rng, -1.5, 1.5), 0.07, z - 1.2 - i * 0.4, rng() * 6, () => leaves(kit, rng, 1));
  }
  kit.at(-2.6, 0.07, 11.2, Math.PI - 0.2, () => bench(kit, 0, 0));
  kit.at(2.5, 0.07, 10.6, Math.PI + 0.25, () => phoneBox(kit, 0, 0, 1.2));
  crown(kit, rng, ivy, [0, 0.6, 20.6], [half, 0.6, 0.4], 30, 1.2, [0x7f9a4c, 0x8fa850, 0x6c8a44]);
  let x = -12.4;
  while (x < 12) {
    const next = house(rng);
    kit.at(x + next.width / 2, 0, 24, Math.PI, () => buildHouse(kit, next, rng, true));
    x += next.width;
  }
  shutSides(
    kit,
    rng,
    23.9,
    {
      wall: 0xa87058,
      coping: 0xe6d6b8,
      door: 0x2f5a3f,
      climber: [0x7f9a4c, 0xc9562a, 0xe2792c],
    },
    reach
  );
}

function spire(kit: StreetKit, x: number, z: number) {
  const stone = 0x7c6c6c;
  kit.at(x, 0, z, Math.PI, () => {
    kit.box('trim', stone, [0, 0, 0], [9, 26, 9]);
    for (const dx of [-4, 4]) kit.box('trim', stone, [dx, 26, 4], [1.2, 4, 1.2]);
    for (let i = 0; i < 6; i++) {
      const w = 7.4 * (1 - i / 6.6);
      kit.box('trim', 0x655864, [0, 26 + i * 4.4, 0], [w, 4.5, w]);
    }
    kit.box('trim', 0x4b4247, [0, 16, 4.6], [2.4, 6, 0.3]);
    kit.ball('glow', 0xffe2a0, [0, 23.6, 4.7], [1.5, 1.5, 0.2]);
    kit.rod('trim', 0xe3b84e, [0, 52, 0], [0, 56, 0], 0.16);
  });
}

export const NORTH: DistrictLook = {
  wall: brickwork(19, '#d9c8ae', 12),
  road: 0xf4ece0,
  paving: 0xffeed2,
  night: false,
  shine: 0.55,
  lamps: { colour: 0xffd79a, intensity: 0, reach: 9 },
  setback: 2.4,
  dress,
};
