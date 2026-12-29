import { bookBarrow } from './book-props';
import { brickwork } from './brickwork';
import type { DistrictLook, Dressing, Rng } from './district-look';
import { entrance, panelledDoor } from './house-doors';
import { joints } from './house-front';
import { freshPaint, type GroundFloor, type House } from './house-plan';
import { type Casement, fitWindow } from './house-windows';
import { railing } from './ironwork';
import { readerSigns, readerSquare } from './reader-square';
import { pickFloat, pickInt } from './rng';
import { premises, shopFloor } from './shop-fronts';
import type { StreetAtlas } from './street-atlas';
import { cabinet, castBin, cycleStands, fingerPost, nearKerb } from './street-furniture';
import { nightWall } from './street-houses';
import { lit } from './street-kit';
import {
  balconyPicture,
  bin,
  flowerBox,
  hangingSign,
  lantern,
  leafPicture,
  ledge,
  pillarBox,
  railPicture,
  steps,
  topiary,
  tree,
} from './street-props';
import { board, lettering, type Shop, shopLight } from './street-shops';
import { homely, quiet } from './street-windows';

const BRICK = [0x8d6f5e, 0x7a6257, 0x9a7a5e, 0x846a66];
const DOORS = ['#e2b63e', '#b23a4a', '#2f7f86', '#3f5fa8', '#6a3f7a', '#d9643a'];
const BLOSSOM = [0xffd0e4, 0xffb6d4, 0xfff0f6, 0xf59ac0];
const SHOPS: readonly Shop[] = [
  { name: 'CLUE & SONS, BOOKSELLERS', goods: 'books', paint: '#1f3b36', letters: '#f5d38a' },
  { name: 'THE UNRELIABLE NARRATOR', goods: 'books', paint: '#5a2338', letters: '#ffdf9e' },
  { name: 'INKLINGS & QUILLS', goods: 'tea', paint: '#26345c', letters: '#f8dfa0' },
  { name: 'PLOT HOLES MENDED', goods: 'clocks', paint: '#6b4a24', letters: '#ffe8b8' },
];
const PLAQUES = [
  ['INSPECTOR', 'FOOTE', 'just missed him'],
  ['NOBODY', '1862–1931', 'saw anything here'],
  ['ADA PRYCE', 'invented the', 'false moustache'],
] as const;

const CASEMENT: Casement = {
  panes: [3, 4],
  frame: 0xe6dccf,
  head: 'bricks',
  guests: ['reader', 'cat', 'pianist', 'plant'],
  reveal: 0.13,
};

function dress(atlas: StreetAtlas, rng: Rng): Dressing {
  const sash = { frame: '#efe6da', columns: 3, rows: 4, bar: 4, glass: ['#b79cc8', '#2c2c4a'] as const };
  const dark = [
    atlas.cell('sash-a', 150, 270, quiet(sash, '#b59aa8')),
    atlas.cell('sash-b', 150, 270, quiet(sash, null)),
    atlas.cell('sash-c', 150, 270, quiet({ ...sash, glass: ['#e8a9a8', '#33304e'] }, null)),
  ];
  const home = [
    atlas.cell('home-reader', 150, 270, homely(sash, 'reader', '#ffd38a', '#8a3f4a')),
    atlas.cell('home-lamp', 150, 270, homely(sash, 'lamp', '#ffd38a', '#4a6a5e')),
    atlas.cell('home-cat', 150, 270, homely(sash, 'cat', '#ffd38a', '#5a4a86')),
    atlas.cell('home-piano', 150, 270, homely(sash, 'pianist', '#ffc879', '#7a5a34')),
  ];
  const doors = [0, 1, 2, 3].map((i) =>
    entrance(atlas, `door-${i}`, {
      paint: DOORS[(i + pickInt(rng, 0, 6)) % 6],
      surround: '#efe4d2',
      number: String(pickInt(rng, 2, 99)),
      light: '#ffd996',
    })
  );
  const first = pickInt(rng, 0, SHOPS.length);
  const shops = [0, 1, 2, 3].map((i) =>
    premises(atlas, `shop-${i}`, SHOPS[(first + i) % 4], { night: true, mirrored: i % 2 === 1 })
  );
  const names = [0, 1, 2, 3].map((i) => {
    const { name, paint, letters } = SHOPS[(first + i) % 4];
    return atlas.cell(`name-${i}`, 480, 84, board(name, paint, letters, true));
  });
  const plaques = PLAQUES.map((lines, i) =>
    atlas.cell(`plaque-${i}`, 190, 190, (ctx, _, w) => {
      ctx.fillStyle = '#efe4d2';
      ctx.fillRect(0, 0, w, w);
      ctx.fillStyle = '#2458a0';
      ctx.beginPath();
      ctx.arc(w / 2, w / 2, w * 0.47, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#fff';
      lines.forEach((line, k) => lettering(ctx, line, w / 2, w * (0.34 + k * 0.18), w * 0.74, k === 0 ? 30 : 20));
    })
  );
  const signs = readerSigns(atlas);
  const reading = atlas.cell('reading', 180, 220, (ctx, _, w, h) => {
    ctx.fillStyle = '#1f3b36';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f5d38a';
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(w / 2, h * 0.52);
      ctx.transform(side, 0.22, 0, 1, 0, 0);
      ctx.fillRect(3, -52, 62, 84);
      ctx.fillStyle = '#1f3b36';
      for (let i = 0; i < 5; i++) ctx.fillRect(12, -40 + i * 14, 44, 4);
      ctx.restore();
      ctx.fillStyle = '#f5d38a';
    }
    lettering(ctx, 'BOOKS', w / 2, h * 0.88, w * 0.8, 34);
  });
  const rail = atlas.cell('rail', 400, 170, railPicture);
  const balcony = atlas.cell('balcony', 700, 150, balconyPicture);
  const blossom = atlas.cell('leaf', 256, 256, leafPicture('blossom'));

  let count = pickInt(rng, 0, 5);
  const townhouse: GroundFloor = (kit, width, height, random, near, carve) => {
    const n = count++;
    const stucco = nightWall(0xf3e8d6, 0xffc58a, 0.24);
    const doorX = width / 2 - 1.15;
    const columns = [-width / 2 + 1.05, -width / 2 + 2.75].filter((x) => x <= doorX - 1.35);
    const windows = columns.map((x) => ({ x, y: 0.95, w: 1.1, h: height - 1.6 }));
    if (carve) {
      const doorway = { x: doorX, y: 0.28, w: 1.16, h: height - 0.72, arched: true };
      carve([doorway, ...windows], { colour: stucco, height: height - 0.1, out: 0.06 });
      kit.at(0, 0, 0.06, 0, () => {
        joints(kit, 0x9d8d7e, width, [doorway, ...windows], [0.5, height - 0.4, 0.42]);
        panelledDoor(kit, doorway, doors[n % 4], { trim: 0xf3e8d6, lit: n % 3 !== 0 });
      });
    } else {
      kit.box('wall', stucco, [0, 0, 0.02], [width, height - 0.1, 0.08]);
      for (let y = 0.5; near && y < height - 0.4; y += 0.52)
        kit.box('trim', 0xb9a796, [0, y, 0.035], [width, 0.03, 0.07]);
      kit.pane(doors[n % 4].picture, doorX, 0.28, 0.09, 1.34, height - 0.62);
    }
    for (const hole of windows) {
      const [lit, luck] = [random() < 0.6, random()];
      const pictures = lit ? home : dark;
      if (carve)
        kit.at(0, 0, 0.06, 0, () =>
          fitWindow(kit, hole, {
            casement: { ...CASEMENT, head: 'none' },
            brick: stucco,
            trim: 0xf3e8d6,
            lit: lit && luck < 0.7,
            luck,
            room: [2.4, height, hole.y],
          })
        );
      else kit.pane(pictures[Math.floor(luck * pictures.length)], hole.x, hole.y, 0.09, hole.w, hole.h);
      if (near && n % 3 === 0) flowerBox(kit, random, hole.x, 0.86, 0.2, 1, [0x9b7bd0, 0xffffff, 0xf2a7c3]);
    }
    ledge(kit, 0xf3e8d6, [0, height - 0.16, 0], [width, 0.2, 0.24]);
    if (!near) return;
    steps(kit, 0xc9bcae, doorX, 1.6, 0.8, 2);
    railing(kit, rail, -width / 2, doorX - 0.85, 1.12);
    for (const side of [-1, 1]) if (n % 2) topiary(kit, doorX + side * 0.86, 0.05, 0.9, 0x3a3440, n % 4 === 1);
    kit.box('solid', 0x17191d, [doorX + 0.86, height - 1.25, 0.24], [0.16, 0.3, 0.2]);
    kit.bud('glow', lit(0xffcf86, 2), [doorX + 0.86, height - 1.12, 0.38], 0.1, 0);
    kit.light({ colour: 0xffbf73, intensity: 0.12, reach: 5 }, [doorX + 0.7, height - 1.1, 0.7]);
    if (n % 5 === 0) kit.pane(plaques[(n / 5) % 3], -0.1, height + 0.55, 0.05, 0.78, 0.78);
  };
  const house = (random: Rng, beside?: House): House => {
    const brick = freshPaint(random, BRICK, beside);
    return {
      width: pickFloat(random, 5.7, 6.9),
      depth: 8,
      floors: 3,
      groundHeight: 3.7,
      floorHeight: 3.15,
      paint: brick,
      wall: nightWall(brick, 0xffa86a, 0.2),
      wallTop: nightWall(brick, 0x7d78b8, 0.3),
      trim: 0xd9cbbd,
      roof: 0x4b4a5e,
      windows: { every: 2.05, width: 1.05, height: 2.05, rise: 0.55 },
      dark,
      lit: home,
      casement: CASEMENT,
      home: 0.4,
      top: random() < 0.75 ? 'parapet' : 'mansard',
      chimneys: true,
      balcony: random() < 0.6 ? balcony : undefined,
      ground: townhouse,
    };
  };
  return {
    house,
    corner: (random, turn) => {
      const base: House = {
        ...house(random),
        balcony: undefined,
        top: 'parapet',
        ground: (kit, width, height, _, __, carve) => {
          shopFloor(kit, shops[turn], { width: width - 0.2, height: height - 0.15 }, carve);
          shopLight(kit, 0.6);
          ledge(kit, 0xd9cbbd, [0, height - 0.16, 0], [width, 0.18, 0.34]);
          kit.at(-width / 2 + 1.4, 0, 0, 0, () =>
            kit.stall((near) => bookBarrow(near, signs.bargain), { plain: true })
          );
        },
        extra: (kit) => hangingSign(kit, reading, -2.6, 4.1, 0.9, 1.1, 0x17191d),
      };
      return {
        house: base,
        front: {
          entrance: doors[turn],
          name: names[turn],
          windows: [home[turn], dark[turn % 3]],
          trim: 0xd9cbbd,
          from: 4.35,
          storey: 3.15,
        },
        face: (kit, width, height) => ledge(kit, 0xd9cbbd, [0, height - 0.1, 0], [width, 0.3, 0.4]),
      };
    },
    court: (kit, random, reach) =>
      readerSquare(kit, random, {
        reach,
        signs,
        rail,
        blossom,
        blooms: BLOSSOM,
        wall: nightWall(BRICK[0], 0xffa86a, 0.2),
        house,
      }),
    lamp: (kit, near) => lantern(kit, 0x15171c, lit(0xffc67a, 3.2), near),
    furniture: (kit, random, spot) => {
      if (spot === 0)
        nearKerb(kit, [
          () => cycleStands(kit, 2),
          () => fingerPost(kit, 0, 0),
          () => cabinet(kit, 0, 0),
          () => castBin(kit, 0, 0),
        ]);
      else if (spot === 1) kit.at(0, 0, 0, Math.PI, () => pillarBox(kit, 0, 0));
      else if (spot === 2) tree(kit, random, blossom, 0, 0, 1.15, BLOSSOM, 0x4f4048, 'cherry');
      else bin(kit, 0, 0);
    },
  };
}

export const BLOOMSBURY: DistrictLook = {
  wall: brickwork(1851, '#b3a49a', 40),
  road: 0xbdb8bb,
  paving: 0xccc2c2,
  night: true,
  shine: 0.95,
  lamps: { colour: 0xffb566, intensity: 1.2, reach: 13 },
  setback: 1.3,
  dress,
};
