import * as THREE from 'three';
import type { DistrictLook, Dressing, Rng } from './district-look';
import type { UvRect } from './mesh-batch';
import { makeRng, pickFloat, pickFrom, pickInt } from './rng';
import type { Painter, StreetAtlas } from './street-atlas';
import { type GroundFloor, type House, ledge } from './street-houses';
import { DOME, lit, type StreetKit, tinted } from './street-kit';
import { FRONTAGE } from './street-plan';
import { bench, bin, bollard, cornerFace, festoon, leafPicture, table, tree } from './street-props';
import { board, lettering, type Shop, shopfront } from './street-shops';
import { door, homely, quiet } from './street-windows';

const CONCRETE = [0xd8d2c6, 0xc9c5bc, 0xe2dccf, 0xcfc8ba];
const FESTIVAL = [0xff4f5e, 0xffc52e, 0x18a7b5, 0xff8a3d, 0x7a5cc9, 0x3cb878];
const HULL = new THREE.TorusGeometry(1, 0.012, 4, 48);

const SHOPS: readonly Shop[] = [
  { name: 'THE FINAL CHAPTER', goods: 'books', paint: '#e9e3d6', letters: '#d4372c' },
  { name: 'CUSTARDY CAFE', goods: 'cafe', paint: '#ffcb3d', letters: '#22324a' },
  { name: 'DOCK & ROLL', goods: 'records', paint: '#137f8c', letters: '#fff4d2' },
  { name: 'THE CRUMB TRAIL', goods: 'cakes', paint: '#ff6a5a', letters: '#fff4dc' },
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
  const fronts = [0, 1, 2, 3].map((i) =>
    atlas.cell(`shop-${i}`, 640, 330, shopfront(SHOPS[(first + i) % 4], false, i % 2 === 1))
  );
  const names = [0, 1, 2, 3].map((i) => {
    const { name, paint, letters } = SHOPS[(first + i) % 4];
    return atlas.cell(`name-${i}`, 440, 84, board(name, paint, letters, false));
  });
  const entrance = atlas.cell('door', 170, 380, door('#18a7b5', '#e4ddcf', '50', '#dff1f2'));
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

  let count = pickInt(rng, 0, 4);
  const undercroft: GroundFloor = (kit, width, height, _, near) => {
    const n = count++;
    kit.pane(fronts[n % 4], 0, 0.02, 0.05, Math.min(width - 1.2, 6.8), height - 0.4);
    const piers = Math.max(2, Math.round(width / 4.2));
    for (let i = 0; i <= piers; i++) {
      const x = (i / piers - 0.5) * (width - 0.6);
      kit.box('wall', 0xd2ccbf, [x, 0, 1.35], [0.5, height, 0.5]);
    }
    if (!near) return;
    if (n % 3 === 1) for (const x of [-1.6, 1.7]) table(kit, x, 0.72, 0xffffff, pickFrom(rng, FESTIVAL));
  };
  const house = (random: Rng): House => {
    const width = pickFloat(random, 9, 12.5);
    const floors = pickInt(random, 3, 5);
    const colour = pickFrom(random, FESTIVAL);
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
      home: 0.12,
      ledges: false,
      top: 'flat',
      ground: undercroft,
      extra: (kit, house, height) => {
        for (let i = 0; i <= floors; i++) {
          const y = house.groundHeight + i * house.floorHeight;
          const out = i === 0 ? 1.7 : 1.5 - i * 0.3;
          ledge(kit, 0xe9e4d8, [0, y - 0.15, 0], [width, 0.95, Math.max(0.4, out)]);
        }
        if (stairs) {
          const x = width / 2 - 1.1;
          kit.box('wall', 0xddd6c8, [x, 0, 0.5], [2.1, height + 2.6, 3]);
          for (let y = 1.4; y < height + 1.6; y += 2.3) kit.pane(small, x, y, 2.02, 0.95, 0.95);
          kit.box('solid', colour, [x - 1.1, 3, 1.9], [0.12, height - 1, 0.26]);
        }
        if (flag) {
          kit.rod(
            'solid',
            0x4a5258,
            [-width / 2 + 1.5, height + 0.6, 1.5],
            [-width / 2 + 3.1, height + 0.6, 1.5],
            0.04
          );
          kit.sheet(
            'cloth',
            0xffffff,
            [-width / 2 + 1.6, height - 5.3, 1.84],
            [1.9, 0, 0],
            [0, 5.6, 0],
            0xffffff,
            flag
          );
        }
      },
    };
  };
  return {
    house,
    corner: (random, turn) => {
      const base = { ...house(random), floors: 2 + (turn % 3) };
      const colour = FESTIVAL[(first + turn) % 6];
      return {
        house: {
          ...base,
          extra: (kit, { width, groundHeight, floorHeight, floors }) => {
            for (let i = 0; i <= floors; i++) {
              ledge(kit, 0xe9e4d8, [0, groundHeight + i * floorHeight - 0.15, 0], [width, 0.95, 0.75]);
            }
          },
        },
        face: (kit, width, height) => {
          cornerFace(kit, {
            width,
            height: 4,
            entrance,
            name: names[turn],
            windows: [small],
            trim: 0xe9e4d8,
            from: 5,
            storey: 3,
          });
          kit.box('wall', tinted(colour, 1), [0, 3.9, 0.3], [width - 0.2, height - 1.2, 1.4]);
          for (let y = 5; y < height + 1.4; y += 2.2) kit.pane(small, 0, y, 1.02, 1.1, 1.1);
          kit.slab('solid', 0xe9e4d8, [0, height + 2.8, 0.2], [width + 0.4, 0.3, 2.2]);
        },
      };
    },
    court: (kit, random) => riverside(kit, random, leaf, flags, banners),
    lamp: (kit, near) => dolphinLamp(kit, near),
    furniture: (kit, random, spot) => {
      if (spot === 1) bench(kit, 0, 0.1, 0x9c6b42);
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
        (a, b) => kit.rod('trim', 0xf6f1e4, a, b, 0.012),
        z
      ),
    skyline: (kit, _, arm) => {
      if (arm % 2 === 0) bigWheel(kit, arm === 0 ? 14 : -14, 132, 34);
      else chimneyStack(kit, arm === 1 ? 12 : -12, 128);
    },
  };
}

function dolphinLamp(kit: StreetKit, near: boolean) {
  const iron = 0x2b3a3c;
  if (!near) {
    kit.box('trim', iron, [0, 0, 0], [0.16, 3.6, 0.16]);
    kit.ball('solid', 0xfdf6e2, [0, 3.85, 0], [0.26, 0.26, 0.26]);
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

function bigWheel(kit: StreetKit, x: number, z: number, radius: number) {
  const y = radius + 5;
  kit.at(x, y, z, 0, () => {
    for (const dz of [-1, 1]) kit.shape(HULL, 'trim', 0xf3f6f6, [0, 0, dz], [radius, radius, radius]);
    for (let i = 0; i < 28; i++) {
      const angle = (i / 28) * Math.PI * 2;
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      if (i % 2 === 0) kit.rod('trim', 0xe4ecee, [0, 0, 0], [c * radius, s * radius, 0], 0.07);
      kit.bud('trim', 0xd9f1f7, [c * (radius + 1.5), s * (radius + 1.5), 0], 1.05, 0);
    }
    kit.rod('trim', 0xe4ecee, [0, 0, 1], [-11, -y, 9], 0.6);
    kit.rod('trim', 0xe4ecee, [0, 0, 1], [11, -y, 9], 0.6);
  });
}

function chimneyStack(kit: StreetKit, x: number, z: number) {
  kit.at(x, 0, z, Math.PI, () => {
    kit.box('trim', 0xa8715c, [0, 0, 0], [44, 19, 12]);
    kit.box('trim', 0xb27a63, [0, 0, 6], [9, 58, 9]);
    kit.box('glow', 0xf3f8f6, [0, 19, 0], [43, 4, 10]);
    for (let i = -8; i <= 8; i++) if (i !== 0) kit.box('trim', 0x8f5d4c, [i * 2.4, 2, 6.1], [0.5, 15, 0.3]);
    for (let i = -1; i <= 1; i++) kit.box('trim', 0x7f5040, [i * 2.2, 8, 10.6], [0.6, 44, 0.3]);
  });
}

function riverside(kit: StreetKit, rng: Rng, leaf: UvRect, flags: readonly UvRect[], banners: readonly UvRect[]) {
  const half = FRONTAGE + 12;
  const rail = 14.6;
  kit.floor('trim', tinted(0x3f98ae, 1), -60, rail, 60, 78, 0.02);
  for (let i = 0; i < 90; i++) {
    const z = rail + 1.5 + rng() ** 1.6 * 58;
    const x = pickFloat(rng, -1, 1) * (9 + z * 0.55);
    const w = pickFloat(rng, 0.6, 2.4);
    kit.floor(i % 3 ? 'glow' : 'pulse', i % 2 ? 0xdff6f4 : 0x9fdce2, x, z, x + w, z + 0.09 + z * 0.0025, 0.05);
  }
  kit.box('wall', 0xcfc8ba, [0, 0, rail], [half * 2, 0.5, 0.5]);
  for (let x = -half; x <= half; x += 1.5) kit.rod('solid', 0x2b3a3c, [x, 0.5, rail], [x, 1.14, rail], 0.035);
  for (const y of [0.82, 1.14]) kit.rod('solid', 0x2b3a3c, [-half, y, rail], [half, y, rail], 0.035);
  for (const x of [-6.6, 6.6]) tree(kit, rng, leaf, x, 11.6, 1.35, [0x9fc96a, 0x86b95a, 0xb9d982]);
  kit.at(-3.2, 0.05, 13.4, Math.PI, () => bench(kit, 0, 0, 0x9c6b42));
  kit.at(3.2, 0.05, 11.6, Math.PI, () => iceCreamVan(kit));
  for (const [i, x] of [-FRONTAGE, FRONTAGE].entries()) {
    kit.rod('solid', 0xf6f1e4, [x, 0, 14], [x, 7.6, 14], 0.06);
    kit.at(x, 0, 13.9, Math.PI, () =>
      kit.sheet('cloth', 0xffffff, [-0.6, 3.6, 0], [1.3, 0, 0], [0, 3.8, 0], 0xffffff, banners[i])
    );
  }
  festoon(
    FRONTAGE,
    7.4,
    1.1,
    28,
    (x, y, i) =>
      kit.sheet('cloth', 0xffffff, [x - 0.22, y - 0.5, 14], [0.44, 0, 0], [0, 0.5, 0], 0xffffff, flags[i % 6]),
    (a, b) => kit.rod('trim', 0xf6f1e4, a, b, 0.012),
    14
  );
  const skyline: readonly (readonly [number, number, number])[] = [
    [-38, 12, 10],
    [-27, 17, 8],
    [-17, 13, 11],
    [-6, 20, 7],
    [3, 14, 9],
    [13, 16, 9],
    [24, 12, 12],
    [37, 19, 9],
  ];
  kit.at(0, 0, 84, Math.PI, () => {
    skyline.forEach(([x, h, w], i) => {
      kit.box('trim', [0x9fb0bb, 0xc9b79d, 0xb09a94][i % 3], [x, 0, 0], [w, h, 8]);
      for (let y = 3; y < h - 1; y += 3) kit.box('trim', 0x6f8695, [x, y, 4.02], [w - 1.6, 1.1, 0.1]);
    });
    kit.box('trim', 0xd9d6cb, [-3, 14, 0], [7, 6, 6]);
    kit.shape(DOME, 'trim', 0x7f9aa6, [-3, 20, 0], [4.6, 6.4, 4.6]);
    kit.rod('trim', 0xd9c27a, [-3, 26, 0], [-3, 31, 0], 0.25);
  });
}

function iceCreamVan(kit: StreetKit) {
  const [cream, pink] = [0xfff4de, 0xff8fa8];
  kit.box('solid', cream, [0, 0.42, 0], [3.5, 1.1, 1.7]);
  kit.box('solid', pink, [0, 0.42, 0.02], [3.52, 0.36, 1.72]);
  kit.box('solid', cream, [-0.35, 1.5, 0], [2.6, 0.95, 1.6]);
  kit.box('solid', pink, [-0.35, 2.42, 0], [2.8, 0.1, 1.76]);
  kit.box('solid', 0x4b7384, [-0.35, 1.56, 0.06], [2.1, 0.7, 1.6]);
  kit.slab('solid', pink, [-0.35, 2.34, 1.12], [2.2, 0.05, 0.62], [0.25, 0, 0]);
  kit.slab('solid', 0x8fc0cf, [1.12, 1.76, 0], [0.5, 0.62, 1.5], [0, 0, 0.5]);
  for (const x of [-1.1, 1.1]) {
    kit.shape(
      new THREE.CylinderGeometry(0.36, 0.36, 0.2, 12).rotateX(Math.PI / 2),
      'solid',
      0x20242a,
      [x, 0.38, 0.8],
      [1, 1, 1]
    );
    kit.shape(
      new THREE.CylinderGeometry(0.17, 0.17, 0.22, 10).rotateX(Math.PI / 2),
      'solid',
      0xf3f0e6,
      [x, 0.38, 0.81],
      [1, 1, 1]
    );
  }
  kit.shape(new THREE.ConeGeometry(0.3, 0.9, 9), 'solid', 0xd99a4e, [-0.9, 2.9, 0], [1, -1, 1]);
  kit.ball('solid', pink, [-0.9, 3.42, 0], [0.36, 0.33, 0.36]);
  kit.ball('solid', cream, [-0.9, 3.72, 0], [0.24, 0.24, 0.24]);
  kit.bud('solid', 0xd4263a, [-0.9, 3.98, 0], 0.09, 0);
  for (let i = 0; i < 6; i++) kit.bud('glow', lit(FESTIVAL[i], 1.6), [-1.4 + i * 0.42, 2.36, 0.9], 0.055, i);
}

export const SOUTHBANK: DistrictLook = {
  wall: (ctx, size) => {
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
  },
  road: 0xffffff,
  paving: 0xfffaf0,
  night: false,
  shine: 0.3,
  lamps: { colour: 0xfff0d0, intensity: 0, reach: 9 },
  setback: 1.5,
  dress,
};
