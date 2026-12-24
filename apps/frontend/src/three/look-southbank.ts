import { cord } from './cord';
import type { DistrictLook, Dressing, Rng } from './district-look';
import { entrance } from './house-doors';
import type { GroundFloor, House } from './house-plan';
import type { Casement } from './house-windows';
import { makeRng, pickFloat, pickFrom, pickInt } from './rng';
import { premises, shopFloor } from './shop-fronts';
import { cornerTower } from './southbank-corner';
import { farFronts } from './southbank-far-fronts';
import { bigWheel, chimneyStack } from './southbank-skyline';
import { BASIN, COMPANY, riverside } from './southbank-square';
import { balconies, downlights, stairTower } from './southbank-terrace';
import { trade } from './southbank-trade';
import { vanPictures } from './southbank-van-paint';
import type { Painter, StreetAtlas } from './street-atlas';
import { cycleStands, fingerPost, fishLamp, nearKerb, planter } from './street-furniture';
import type { StreetKit } from './street-kit';
import { FRONTAGE } from './street-plan';
import { bench, bin, bollard, festoon, leafPicture, table, tree } from './street-props';
import { board, lettering, type Shop } from './street-shops';
import { homely, quiet } from './street-windows';
import { wallOf } from './wall-relief';

const CONCRETE = [0xd8d2c6, 0xc9c5bc, 0xe2dccf, 0xcfc8ba];
const FESTIVAL = [0xff4f5e, 0xffc52e, 0x18a7b5, 0xff8a3d, 0x7a5cc9, 0x3cb878];
/** Index-aligned with FESTIVAL. */
const WEATHERED = [0xa8675b, 0xc3a263, 0x618488, 0xb08361, 0x7c7793, 0x72907c];

const SHOPS: readonly Shop[] = [
  { name: 'THE FINAL CHAPTER', goods: 'books', paint: '#e9e3d6', letters: '#d4372c' },
  { name: 'CUSTARDY CAFE', goods: 'cafe', paint: '#dcae3f', letters: '#22324a' },
  { name: 'DOCK & ROLL', goods: 'records', paint: '#1f6f79', letters: '#fff4d2' },
  { name: 'THE CRUMB TRAIL', goods: 'cakes', paint: '#bf5447', letters: '#fff4dc' },
];

const banner =
  (words: string, back: string, ink: string, seed: number): Painter =>
  (ctx, _, w, h) => {
    const rng = makeRng(seed);
    ctx.fillStyle = back;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = `#${pickFrom(rng, FESTIVAL).toString(16).padStart(6, '0')}`;
      ctx.beginPath();
      if (i % 2)
        ctx.arc(rng() * w, h * (0.35 + rng() * 0.6), w * (0.12 + rng() * 0.2), 0, Math.PI * (1 + (i % 3) * 0.5));
      else ctx.rect(rng() * w * 0.8, h * (0.35 + rng() * 0.5), w * 0.3, w * 0.3);
      ctx.fill();
    }
    ctx.fillStyle = ink;
    words
      .split(' ')
      .forEach((word, i) =>
        lettering(ctx, word, w / 2, h * (0.09 + i * 0.1), w * 0.86, h * 0.1, 'Futura, "Trebuchet MS", sans-serif')
      );
  };

const CASEMENT: Casement = {
  panes: [4, 1],
  frame: 0x39444a,
  head: 'none',
  guests: ['plant', 'telly', 'cat', 'reader'],
  reveal: 0.2,
};

function dress(atlas: StreetAtlas, rng: Rng): Dressing {
  const strip = { frame: '#3b4a52', columns: 4, rows: 1, bar: 7, glass: ['#bfe3ee', '#4b7384'] as const };
  const square = { frame: '#e9e3d4', columns: 2, rows: 2, glass: ['#c8e8ef', '#446a7c'] as const };
  const dark = [
    atlas.cell('strip-a', 340, 150, quiet(strip, null)),
    atlas.cell('strip-b', 340, 150, quiet({ ...strip, glass: ['#e3f4ee', '#5b8693'] }, null)),
    atlas.cell('strip-c', 340, 150, quiet(strip, '#f3d98a')),
  ];
  const home = [atlas.cell('strip-plant', 340, 150, homely(strip, 'plant', '#ffe3a6', '#e9a23d'))];
  const small = atlas.cell('square', 170, 170, quiet(square, null));
  const first = pickInt(rng, 0, SHOPS.length);
  const shops = [0, 1, 2, 3].map((i) =>
    premises(atlas, `shop-${i}`, SHOPS[(first + i) % 4], { night: false, mirrored: i % 2 === 1, size: [640, 330] })
  );
  const names = [0, 1, 2, 3].map((i) => {
    const { name, paint, letters } = SHOPS[(first + i) % 4];
    return atlas.cell(`name-${i}`, 440, 84, board(name, paint, letters, false));
  });
  const ways = [
    { paint: '#1f7f8a', number: '50' },
    { paint: '#b4493b', number: '17' },
  ].map((door, i) => entrance(atlas, `door-${i}`, { ...door, surround: '#e4ddcf', light: '#dff1f2' }));
  const banners = [
    atlas.cell('banner-a', 200, 520, banner('RIVER OF MUSIC', '#fff3d9', '#22324a', 5)),
    atlas.cell('banner-b', 200, 520, banner('FESTIVAL OF CLUES', '#22324a', '#fff3d9', 12)),
    atlas.cell('banner-c', 200, 520, banner('OPEN AIR ALIBIS', '#ffd34d', '#22324a', 23)),
  ];
  const leaf = atlas.cell('leaf', 256, 256, leafPicture('leaf'));
  const flags = FESTIVAL.map((colour, i) =>
    atlas.cell(`flag-${i}`, 90, 110, (ctx, _, w, h) => {
      ctx.fillStyle = `#${colour.toString(16).padStart(6, '0')}`;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w / 2, h);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      if (i % 2) ctx.fillRect(0, h * 0.2, w, h * 0.09);
    })
  );

  const quay = { leaf, flags, banners, fronts: farFronts(atlas), van: vanPictures(atlas) };
  // The street draws the court of an arm just before the skyline of the same arm.
  let overWater = false;

  let count = pickInt(rng, 0, 4);
  const undercroft =
    (out: number): GroundFloor =>
    (kit, width, height, own, near, carve) => {
      const n = count++;
      shopFloor(kit, shops[n % 4], { width: Math.min(width - 1.2, 6.8), height: height - 0.4 }, carve);
      const piers = Math.max(2, Math.round(width / 4.2));
      for (let i = 0; i <= piers; i++) {
        const x = (i / piers - 0.5) * (width - 0.6);
        kit.box('wall', kit.fine ? 0xa8a296 : 0xd2ccbf, [x, 0, out], [0.5, height, 0.5], 0xd2ccbf);
      }
      if (!near) return;
      if (kit.fine) downlights(kit, width, height - 0.15, 0.95);
      if (n % 3 === 1) for (const x of [-1.6, 1.7]) table(kit, x, 0.72, 0xffffff, pickFrom(own, FESTIVAL));
      else if (kit.fine) {
        const { shop, mirrored } = shops[n % 4];
        trade(kit, shop.goods, piers % 2 ? 0 : ((mirrored ? 1 : -1) * (width - 0.6)) / 4);
      }
    };
  const house = (random: Rng): House => {
    const width = pickFloat(random, 9, 12.5);
    const floors = pickInt(random, 3, 5);
    const colour = pickFrom(random, FESTIVAL);
    const paint = WEATHERED[FESTIVAL.indexOf(colour)];
    const flag = random() < 0.6 ? pickFrom(random, banners) : null;
    const stairs = random() < 0.5;
    return {
      width,
      depth: 8,
      floors,
      groundHeight: 4.1,
      floorHeight: 3,
      wall: pickFrom(random, CONCRETE),
      trim: 0xe9e4d8,
      roof: 0x9a968d,
      windows: { every: 3.1, width: 2.9, height: 1.35, rise: 1.15 },
      dark,
      lit: home,
      casement: CASEMENT,
      home: 0.12,
      ledges: false,
      top: 'flat',
      ground: undercroft(1.35),
      extra: (kit, house, height, _, near) => {
        const left = -house.width / 2;
        balconies(
          kit,
          house,
          { reach: (floor) => (floor === 0 ? 1.7 : Math.max(0.4, 1.5 - floor * 0.3)), paint },
          near
        );
        if (stairs)
          stairTower(
            kit,
            { x: -left - 1.1, top: height + 2.6, accent: colour, window: small, floorHeight: house.floorHeight },
            near
          );
        if (flag) {
          kit.rod('solid', 0x4a5258, [left + 1.5, height + 0.6, 1.5], [left + 3.1, height + 0.6, 1.5], 0.04);
          kit.sheet('cloth', 0xffffff, [left + 1.6, height - 5.3, 1.84], [1.9, 0, 0], [0, 5.6, 0], 0xffffff, flag);
        }
      },
    };
  };
  return {
    house,
    corner: (random, turn) => {
      const base = { ...house(random), floors: 2 + (turn % 3) };
      const paint = (first + turn) % FESTIVAL.length;
      return {
        house: {
          ...base,
          ground: undercroft(0.5),
          extra: (kit, house, _height, _rng, near) =>
            balconies(kit, house, { reach: () => 0.75, paint: WEATHERED[(paint + 2) % WEATHERED.length] }, near),
        },
        front: {
          entrance: ways[turn % 2],
          name: names[turn],
          windows: [small],
          trim: 0xe9e4d8,
          from: 5,
          storey: 3,
          clear: Number.POSITIVE_INFINITY,
        },
        face: (kit, width, height) =>
          cornerTower(kit, {
            width,
            height,
            paint: WEATHERED[paint],
            accent: FESTIVAL[paint],
            turn,
            casement: CASEMENT,
            window: small,
            from: base.groundHeight,
            storey: base.floorHeight,
          }),
      };
    },
    court: (kit, random) => {
      overWater = true;
      riverside(kit, random, quay);
    },
    waterside: { basin: BASIN.from + 0.15, quays: BASIN.quays },
    company: { wardrobe: 'southbank', people: COMPANY },
    lamp: (kit, near) => dolphinLamp(kit, near),
    globes: true,
    furniture: (kit, random, spot) => {
      if (spot === 0)
        nearKerb(kit, [
          () => planter(kit, 0, 0, [0xf2b23a, 0xe86a4a, 0xf6f0e0], 0x7a7f80),
          () => cycleStands(kit, 2),
          () => fingerPost(kit, 0, 0, 0x2b3a3c),
        ]);
      else if (spot === 1) bench(kit, 0, 0.1, 0x9c6b42);
      else if (spot === 2) tree(kit, random, leaf, 0, 0, 1.2, [0x9fc96a, 0x86b95a, 0xb9d982]);
      else {
        bin(kit, -0.9, 0);
        bollard(kit, 0.8, 0);
      }
    },
    overhead: (kit, _, z) =>
      festoon(
        FRONTAGE,
        6.6,
        1,
        26,
        (x, y, i) =>
          kit.sheet(
            'cloth',
            0xffffff,
            [x - 0.24, y - 0.56, z],
            [0.48, 0, 0],
            [0, 0.56, 0],
            0xffffff,
            flags[(i + Math.floor(z)) % 6]
          ),
        (a, b) => cord(kit, 0xf6f1e4, a, b, 0.012),
        z
      ),
    skyline: (kit, _, arm) => {
      const [wheel, chimney] = overWater ? [52, -42] : [arm === 0 ? 14 : -14, arm === 1 ? 12 : -12];
      overWater = false;
      if (arm % 2 === 0) bigWheel(kit, wheel, 132, 34);
      else chimneyStack(kit, chimney, 128, quay.fronts.glasshouse);
    },
  };
}

function dolphinLamp(kit: StreetKit, near: boolean) {
  const iron = 0x2b3a3c;
  if (!near) {
    kit.box('trim', iron, [0, 0, 0], [0.16, 3.6, 0.16]);
    kit.ball('glow', 0xfff4d8, [0, 3.85, 0], [0.26, 0.26, 0.26]);
    return;
  }
  if (kit.fine) {
    fishLamp(kit, iron);
    return;
  }
  kit.box('solid', 0x8f8b82, [0, 0, 0], [0.62, 0.42, 0.62]);
  for (let i = 0; i < 5; i++) {
    const angle = i * 1.35;
    kit.ball(
      'solid',
      iron,
      [Math.cos(angle) * 0.13, 0.54 + i * 0.27, Math.sin(angle) * 0.13],
      [0.19 - i * 0.015, 0.2, 0.19 - i * 0.015]
    );
  }
  kit.post('solid', iron, [0, 0.42, 0], 0.07, 3.1);
  kit.post('solid', iron, [0, 3.4, 0], 0.17, 0.12);
  kit.ball('glow', 0xfff4d8, [0, 3.76, 0], [0.27, 0.28, 0.27]);
  kit.ball('solid', iron, [0, 4.07, 0], [0.1, 0.08, 0.1]);
}

export const SOUTHBANK: DistrictLook = {
  wall: wallOf({ kind: 'panel', seed: 50 }, (ctx, size) => {
    const rng = makeRng(50);
    ctx.fillStyle = '#f1eee7';
    ctx.fillRect(0, 0, size, size);
    const boards = 24;
    for (let i = 0; i < boards; i++) {
      const tone = 222 + Math.floor(rng() * 28);
      ctx.fillStyle = `rgb(${tone}, ${tone - 2}, ${tone - 7})`;
      ctx.fillRect(0, (i * size) / boards, size, size / boards - 1.5);
      for (let k = 0; k < 9; k++) {
        ctx.fillStyle = 'rgba(80, 74, 64, 0.06)';
        ctx.fillRect(rng() * size, ((i + rng()) * size) / boards, 60 + rng() * 120, 1.4);
      }
    }
    ctx.fillStyle = 'rgba(70, 66, 60, 0.32)';
    for (const x of [0.25, 0.75]) for (const y of [0.17, 0.67]) ctx.fillRect(x * size - 4, y * size - 4, 8, 8);
    ctx.fillRect(0, 0, size, 2);
    ctx.fillRect(0, 0, 2, size);
  }),
  road: 0xffffff,
  paving: 0xfffaf0,
  night: false,
  shine: 0.3,
  lamps: { colour: 0xfff0d0, intensity: 0, reach: 9 },
  setback: 1.5,
  dress,
};
