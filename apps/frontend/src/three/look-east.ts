import { awning } from './awnings';
import { brickwork } from './brickwork';
import { cord } from './cord';
import type { DistrictLook, Dressing, Rng } from './district-look';
import { entrance } from './house-doors';
import { freshPaint, type GroundFloor, type House } from './house-plan';
import { type Casement, fitWindow } from './house-windows';
import { loadingDoor, rollerShutter } from './loading-doors';
import type { UvRect } from './mesh-batch';
import { MURALS } from './murals';
import { pickFloat, pickFrom, pickInt } from './rng';
import { premises, shopFloor } from './shop-fronts';
import type { Painter, StreetAtlas } from './street-atlas';
import { aBoard, cabinet, cycleStands, nearKerb, parkingSign } from './street-furniture';
import { lit, type StreetKit } from './street-kit';
import { FRONTAGE } from './street-plan';
import { bin, bollard, festoon, lantern, leafPicture, ledge, tree } from './street-props';
import { board, lettering, type Shop, shopLight } from './street-shops';
import { homely, quiet } from './street-windows';

const BRICK = [0xb29c76, 0x8f5546, 0x87735f, 0xab6b50, 0xc2b08c, 0x75594c];
/** What a brick quarter calls its shops and pubs, and the sign over the pub door. */
export interface Quarter {
  shops: readonly Shop[];
  /** Over the corner doors. */
  names: readonly [string, string, string, string];
  /** Painted on a gable long ago. */
  ghosts: readonly string[];
  door: string;
  pubSign: (kit: StreetKit, y: number) => void;
}

const SHOPS: readonly Shop[] = [
  { name: 'GUMSHOE REPAIRS', goods: 'shoes', paint: '#23474f', letters: '#ffd98a' },
  { name: 'COME CLEAN LAUNDERETTE', goods: 'washing', paint: '#e9b23c', letters: '#28313e' },
  { name: 'BEIGEL & BADGE', goods: 'cakes', paint: '#b8382e', letters: '#fff0cf' },
  { name: 'SECOND-HAND ALIBIS', goods: 'hats', paint: '#4a3a5e', letters: '#ffc9a0' },
  { name: 'TICK TOCK & TELL', goods: 'clocks', paint: '#24402f', letters: '#f0d48c' },
];
const FRUIT = [0xf08a2c, 0xd9382f, 0x86b83c, 0xf3cf45, 0x7c3f7c, 0xf2a0a8];

const GARMENTS: readonly Painter[] = [
  (ctx, _, w, h) => {
    ctx.fillStyle = '#e8e2d2';
    ctx.fillRect(w * 0.24, 0, w * 0.52, h * 0.3);
    ctx.fillRect(w * 0.24, h * 0.28, w * 0.23, h * 0.7);
    ctx.fillRect(w * 0.53, h * 0.28, w * 0.23, h * 0.7);
    ctx.fillStyle = '#c8433a';
    for (let y = 0.05; y < 1; y += 0.14) ctx.fillRect(w * 0.24, h * y, w * 0.52, h * 0.045);
    ctx.clearRect(w * 0.47, h * 0.31, w * 0.06, h * 0.7);
  },
  (ctx, _, w, h) => {
    ctx.fillStyle = '#3a78b8';
    ctx.fillRect(w * 0.24, 0, w * 0.52, h * 0.8);
    ctx.fillRect(w * 0.02, 0, w * 0.96, h * 0.24);
    ctx.fillStyle = '#ffe07a';
    lettering(ctx, 'X', w / 2, h * 0.42, w * 0.5, h * 0.42);
  },
  (ctx, _, w, h) => {
    ctx.fillStyle = '#fbf6ea';
    ctx.fillRect(0, 0, w, h * 0.94);
    ctx.fillStyle = '#e58a9a';
    for (let i = 0; i < 20; i++) {
      ctx.beginPath();
      ctx.arc(w * (0.1 + (i % 5) * 0.2), h * (0.12 + Math.floor(i / 5) * 0.23), w * 0.04, 0, 7);
      ctx.fill();
    }
  },
  (ctx, _, w, h) => {
    ctx.fillStyle = '#54935f';
    ctx.fillRect(w * 0.12, 0, w * 0.26, h * 0.6);
    ctx.fillRect(w * 0.12, h * 0.48, w * 0.4, h * 0.18);
    ctx.fillStyle = '#e8a23c';
    ctx.fillRect(w * 0.6, 0, w * 0.26, h * 0.66);
    ctx.fillRect(w * 0.6, h * 0.54, w * 0.36, h * 0.18);
  },
];

const CASEMENT: Casement = {
  panes: [4, 5],
  frame: 0x2a3135,
  head: 'bricks',
  rise: 0.24,
  drapes: 0,
  guests: ['plant', 'reader', 'dancers', 'lookout'],
  reveal: 0.2,
};

export const brickQuarter =
  ({ shops: goods, names: signs, ghosts: lines, door, pubSign }: Quarter) =>
  (atlas: StreetAtlas, rng: Rng): Dressing => {
    const pick = pickInt(rng, 0, MURALS.length);
    const murals = [0, 1].map((i) => atlas.cell(`mural-${i}`, 500, 500, MURALS[(pick + i) % MURALS.length]));
    const front = entrance(atlas, 'door', { paint: door, surround: '#2c2a2c', number: '7', light: '#ffcf86' });
    const first = pickInt(rng, 0, goods.length);
    const shops = [0, 1, 2, 3].map((i) =>
      premises(atlas, `shop-${i}`, goods[(first + i) % goods.length], { night: true, mirrored: i % 2 === 1 })
    );
    const iron = { frame: '#26323a', columns: 4, rows: 5, arch: 0.14, bar: 5, glass: ['#e8b79c', '#4a4450'] as const };
    const dark = [
      atlas.cell('iron-a', 220, 260, quiet(iron, null)),
      atlas.cell('iron-b', 220, 260, quiet({ ...iron, glass: ['#aeb4d8', '#3a3c50'] }, null)),
      atlas.cell('iron-c', 220, 260, quiet({ ...iron, frame: '#2f5a5c' }, '#d8a070')),
    ];
    const home = [
      atlas.cell('loft-plant', 220, 260, homely(iron, 'plant', '#ffcf86', '#5a6b4a')),
      atlas.cell('loft-reader', 220, 260, homely(iron, 'reader', '#ffcf86', '#a8573f')),
      atlas.cell('loft-dance', 220, 260, homely(iron, 'dancers', '#ffb27a', '#3a5a6a')),
    ];
    const loading = atlas.cell('loading', 200, 280, (ctx, _, w, h) => {
      ctx.fillStyle = '#2f6a68';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.lineWidth = 5;
      for (let x = 0; x <= w; x += w / 8) ctx.strokeRect(x, 0, w / 8, h);
      ctx.fillStyle = '#1d4644';
      for (const y of [0.12, 0.8]) ctx.fillRect(0, h * y, w, h * 0.07);
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(-0.9);
      ctx.fillRect(-h * 0.45, -8, h * 0.9, 16);
      ctx.restore();
    });
    const names = signs.map((name, i) =>
      atlas.cell(`name-${i}`, 460, 84, board(name, i % 2 ? '#23474f' : '#8e1f22', '#ffdf9c', true))
    );
    const ghosts = lines.map((line, i) =>
      atlas.cell(`ghost-${i}`, 700, 110, (ctx, _, w, h) => {
        ctx.fillStyle = 'rgba(244, 232, 206, 0.86)';
        lettering(ctx, line, w / 2, h / 2, w * 0.94, h * 0.72);
      })
    );
    const washing = GARMENTS.map((paint, i) => atlas.cell(`garment-${i}`, 150, 190, paint));
    const leaf = atlas.cell('leaf', 256, 256, leafPicture('leaf'));

    let count = pickInt(rng, 0, 4);
    const yard: GroundFloor = (kit, width, height, random, near, carve) => {
      const n = count++;
      if (n % 3 === 2 && carve) {
        const gate = { x: 0, y: 0, w: 3.2, h: height - 0.5, rise: 0.3 };
        const beside = width < 7.2 ? [] : [-width / 2 + 1.3, width / 2 - 1.3];
        const windows = beside.map((x) => ({ x, y: 1.1, w: 1.4, h: 1.9, rise: 0.2 }));
        carve([gate, ...windows]);
        rollerShutter(kit, gate, 0x3c4a50, 0xb5654a);
        for (const hole of windows) {
          const [lit, luck] = [kit.extra() < 0.3, kit.extra()];
          const casement = { ...CASEMENT, panes: [3, 4] as const, guests: undefined };
          fitWindow(kit, hole, { casement, brick: 0x9a4a36, trim: 0xb89a78, lit, luck, room: [2.6, height, 1.1] });
        }
        return;
      }
      if (n % 3 === 2) {
        kit.box('solid', 0x3c4a50, [0, 0, 0.03], [3.4, height - 0.5, 0.1]);
        for (let y = 0.25; near && y < height - 0.7; y += 0.24)
          kit.box('trim', 0x55666c, [0, y, 0.08], [3.3, 0.06, 0.08]);
        for (const x of [-width / 2 + 1.3, width / 2 - 1.3]) kit.pane(dark[n % 3], x, 1.1, 0.03, 1.5, 1.9);
        return;
      }
      const w = Math.min(width - 0.4, 6.8);
      shopFloor(kit, shops[n % 4], { width: w, height: height - 0.35 }, carve);
      shopLight(kit, 0.5);
      ledge(kit, 0x33383c, [0, height - 0.32, 0], [w + 0.1, 0.16, 0.3]);
      if (near)
        awning(
          kit,
          pickFrom(random, [
            [0xe05038, 0xfdf0d4],
            [0x2f8f8a, 0xfdf0d4],
            [0xf0ae34, 0xfdf0d4],
          ] as const),
          0,
          height * 0.69,
          w * 0.95
        );
    };
    const house = (random: Rng, beside?: House): House => {
      const tall = random() < 0.55;
      const ghost = random() < 0.4 ? pickFrom(random, ghosts) : null;
      const size = tall ? pickFloat(random, 7.5, 9.6) : pickFloat(random, 5.4, 6.6);
      const paint = freshPaint(random, BRICK, beside);
      return {
        width: size,
        depth: 8,
        floors: tall ? 3 : 2,
        groundHeight: 3.8,
        floorHeight: 3.25,
        paint,
        wall: paint,
        trim: 0xe0b68a,
        roof: 0x54535c,
        windows: { every: 2.5, width: 1.7, height: 2, rise: 0.55 },
        dark,
        lit: home,
        casement: CASEMENT,
        home: 0.24,
        top: tall ? pickFrom(random, ['gable', 'parapet'] as const) : 'parapet',
        chimneys: !tall,
        ground: yard,
        extra: (kit, { width, floors, groundHeight, floorHeight }, height, _, built) => {
          if (ghost && floors > 2)
            kit.sheet(
              'cutout',
              0xffffff,
              [-width * 0.44, height - 0.98, 0.04],
              [width * 0.88, 0, 0],
              [0, 0.72, 0],
              0xffffff,
              ghost
            );
          if (!tall) return;
          for (let floor = 0; floor < Math.min(floors, 2); floor++) {
            const y = groundHeight + floor * floorHeight + 0.3;
            if (kit.fine && built) loadingDoor(kit, { x: 0, y, w: 1.7, h: 2.35 }, 0x3b5d5a);
            else kit.pane(loading, 0, y, 0.06, 1.7, 2.35);
          }
          kit.slab('solid', 0x2a2c30, [0, height - 0.15, 0.85], [0.18, 0.22, 1.9]);
          cord(kit, 0x2a2c30, [0, height - 0.2, 1.7], [0, height - 2.3, 1.7], 0.02);
          kit.slab('solid', 0xa9733f, [0, height - 2.6, 1.7], [0.7, 0.7, 0.7], [0, 0.4, 0]);
        },
      };
    };
    return {
      house,
      corner: (random, turn) => {
        const base = {
          ...house(random),
          floors: 2 + (turn % 2),
          top: 'parapet' as const,
          chimneys: false,
          extra: undefined,
        };
        return {
          house:
            turn % 2 === 0
              ? base
              : {
                  ...base,
                  home: 0,
                  windows: { ...base.windows, width: 0 },
                  extra: (kit: StreetKit, _: House, height: number) =>
                    kit.pane(murals[(turn >> 1) % 2], 0, 3.95, 0.04, 7.1, height - 4.3),
                },
          front: {
            entrance: front,
            name: names[turn],
            windows: [dark[turn % 3], home[turn % 3]],
            trim: 0xd2ab84,
            from: 4.4,
            storey: 3.25,
          },
          face: (kit, width, height) => {
            ledge(kit, 0xe0b68a, [0, height - 0.1, 0], [width, 0.3, 0.4]);
            if (turn % 2 === 0) pubSign(kit, 5.6);
          },
        };
      },
      court: (kit, random) => market(kit, random, murals[1], house, leaf),
      lamp: (kit, near) => lantern(kit, 0x24413c, lit(0xffd9a0, 2.4), near),
      furniture: (kit, random, spot) => {
        if (spot === 0)
          nearKerb(kit, [
            () => cycleStands(kit, 2),
            () => aBoard(kit, 0, 0),
            () => cabinet(kit, 0, 0, 0x4a4f4c),
            () => parkingSign(kit, 0, 0.1),
          ]);
        else if (spot === 1) crates(kit, random, 0, 0);
        else if (spot === 2) bin(kit, 0, 0);
        else for (const x of [-1, 1]) bollard(kit, x, 0);
      },
      overhead: (kit, random, z) => {
        festoon(
          FRONTAGE,
          7.6,
          0.85,
          10,
          (x, y, i) => {
            if (random() < 0.18) return;
            const wide = i % 4 === 2 ? 1.3 : 0.95;
            kit.sheet(
              'cloth',
              0xffffff,
              [x - wide / 2, y - 1.12, z],
              [wide, 0, 0],
              [0, 1.14, 0],
              0xffffff,
              washing[(i * 3 + Math.floor(z)) % 4]
            );
          },
          (a, b) => cord(kit, 0xe8e0cc, a, b, 0.012),
          z
        );
      },
    };
  };

function herring(kit: StreetKit, y: number) {
  kit.rod('solid', 0x1c1d20, [0, y + 0.9, 0], [0, y + 0.9, 1.5], 0.03);
  kit.at(0, y, 0.9, 0, () => {
    kit.ball('solid', 0xd63a2c, [0, 0.35, 0], [0.13, 0.26, 0.62]);
    kit.sheet('trim', 0xd63a2c, [0.02, 0.35, -0.5], [0, 0.32, -0.36], [0, -0.64, 0]);
    kit.sheet('trim', 0xd63a2c, [-0.02, 0.35, -0.5], [0, -0.32, -0.36], [0, 0.64, 0]);
    for (const side of [-1, 1]) {
      kit.bud('glow', 0xfff6dc, [side * 0.1, 0.42, 0.38], 0.05, 0);
      kit.rod('solid', 0x1c1d20, [side * 0.02, 0.6, side * 0.3], [side * 0.02, 0.9, side * 0.3], 0.012);
    }
  });
}

function crates(kit: StreetKit, rng: Rng, x: number, z: number) {
  for (const [dx, y] of [
    [-0.36, 0],
    [0.36, 0],
    [0, 0.42],
  ]) {
    kit.box('solid', 0xb98550, [x + dx, y, z], [0.66, 0.4, 0.5]);
    const fruit = pickFrom(rng, FRUIT);
    for (let i = 0; i < 6; i++)
      kit.bud('trim', fruit, [x + dx + (i % 3) * 0.19 - 0.19, y + 0.43, z + (i > 2 ? 0.12 : -0.1)], 0.115, i);
  }
}

function stall(kit: StreetKit, rng: Rng, stripes: readonly [number, number]) {
  for (const x of [-1.35, 1.35]) for (const z of [0, 1.5]) kit.rod('solid', 0x5b5f66, [x, 0, z], [x, 2.35, z], 0.035);
  kit.box('solid', 0x9a6c40, [0, 0, 0.95], [2.7, 0.85, 1]);
  const roof = 9;
  for (let i = 0; i < roof; i++) {
    const w = 3.1 / roof;
    const x = -1.55 + i * w;
    const colour = stripes[i % 2];
    kit.sheet('solid', colour, [x, 2.32, 2], [w, 0, 0], [0, 0.5, -1.25]);
    kit.sheet('solid', colour, [x, 2.82, 0.75], [w, 0, 0], [0, -0.5, -1.05]);
    kit.sheet('trim', colour, [x, 2.1, 2.01], [w, 0, 0], [0, 0.24, 0]);
    kit.sheet('trim', colour, [x, 2.82, 0.74], [w, 0, 0], [0, -0.5, 1.25]);
  }
  for (let i = 0; i < 4; i++) {
    const colour = pickFrom(rng, FRUIT);
    for (let k = 0; k < 9; k++) {
      kit.bud(
        'trim',
        colour,
        [-1.02 + i * 0.68 + ((k % 3) - 1) * 0.17, 0.92 + (k > 5 ? 0.1 : 0), 0.72 + Math.floor(k / 3) * 0.2],
        0.105,
        k
      );
    }
  }
  kit.bud('glow', lit(0xffd08a, 1.8), [0, 2.2, 1.2], 0.1, 0);
}

function market(kit: StreetKit, rng: Rng, mural: UvRect, house: (rng: Rng) => House, leaf: UvRect) {
  const covers = [
    [0xe8503a, 0xfff2d8],
    [0x2f8f8a, 0xfff2d8],
    [0xf0ae34, 0xfff2d8],
    [0x7a4a86, 0xfff2d8],
  ] as const;
  const shift = pickInt(rng, 0, 4);
  [-5.1, -1.95, 1.95, 5.1].forEach((x, i) => {
    kit.at(x, 0.05, 13.4 + (i % 2) * 0.7, Math.PI, () => stall(kit, rng, covers[(i + shift) % 4]));
  });
  kit.at(0, 0, 20.5, Math.PI, () => {
    kit.box('wall', 0xc07a58, [0, 0, -4], [11.4, 11, 8]);
    kit.pane(mural, 0, 0.7, 0.05, 9.8, 9.8);
    ledge(kit, 0xe0b68a, [0, 10.9, 0], [11.4, 0.3, 0.4]);
  });
  for (const side of [-1, 1]) {
    kit.at(side * 10, 0, 20.5, Math.PI, () => {
      const wing = house(rng);
      kit.box('wall', wing.wall, [0, 0, -4], [8.6, 8.4, 8]);
    });
    tree(kit, rng, leaf, side * 7.2, 17.6, 1.1, [0xa9b94a, 0xc7b545, 0x8aa648]);
  }
  for (const z of [11.8, 17]) {
    festoon(
      FRONTAGE + 0.4,
      5.4,
      0.9,
      20,
      (x, y, i) => kit.bud(i % 2 ? 'pulse' : 'glow', lit(0xffcf86, 2), [x, y - 0.1, z], 0.075, i),
      (a, b) => cord(kit, 0x2a2628, a, b, 0.013),
      z
    );
  }
}

export const EAST: DistrictLook = {
  wall: brickwork(77, '#cdbfae', 34),
  road: 0xf2e8e2,
  paving: 0xf4e2d4,
  night: true,
  shine: 0.62,
  lamps: { colour: 0xffbe7c, intensity: 0.9, reach: 11 },
  setback: 0,
  dress: brickQuarter({
    shops: SHOPS,
    names: ['THE RED HERRING', 'SECOND-HAND ALIBIS', 'THE RED HERRING', 'GUMSHOE REPAIRS'],
    ghosts: ['FINE TEAS & ALIBIS', 'HOBBS & DAUGHTERS · LOCKSMITHS', 'TRY OUR INVISIBLE INK'],
    door: '#a63a28',
    pubSign: herring,
  }),
};
