import { brickwork } from './brickwork';
import type { DistrictLook, Dressing, Rng } from './district-look';
import type { UvRect } from './mesh-batch';
import { pickFloat, pickFrom, pickInt } from './rng';
import type { Ctx, Painter, StreetAtlas } from './street-atlas';
import { awning, type GroundFloor, type House, nightWall } from './street-houses';
import { BULB, type Layer, lit, type Point, type StreetKit } from './street-kit';
import { FRONTAGE } from './street-plan';
import { bin, cornerFace, festoon, hangingSign, lantern, ledge, phoneBox, table } from './street-props';
import { board, lettering, type Shop, shopfront } from './street-shops';
import { door, homely, quiet } from './street-windows';

const PAINT = [0x5b3a52, 0x7c5a34, 0x2f5860, 0x6d3038, 0x4a4a6a, 0x8a7868, 0x3f5544];
const NEON = [0xff3d7f, 0x35e0ff, 0xffb02e, 0x9d6bff, 0x4dffa6];

const SHOPS: readonly Shop[] = [
  { name: 'ON THE RECORD', goods: 'records', paint: '#1c1a26', letters: '#ffcf5c' },
  { name: 'THE FRYING SQUAD', goods: 'cafe', paint: '#174a4d', letters: '#ffe2a0' },
  { name: 'BAR ITALICS', goods: 'cafe', paint: '#7c1c26', letters: '#fff0d0' },
  { name: 'THE TEA LEAF', goods: 'tea', paint: '#22402c', letters: '#f5cf77' },
  { name: 'CLOSE SHAVE', goods: 'spectacles', paint: '#242c52', letters: '#ff9fb4' },
  { name: 'MIDNIGHT PAGES', goods: 'books', paint: '#4a2350', letters: '#ffdc9a' },
];

const neonBoard =
  (text: string, ink: string, second: string, upright = false): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = '#0d0b14';
    ctx.fillRect(0, 0, w, h);
    const letters = upright ? [...text] : text.split('\n');
    for (const target of [ctx, glow]) {
      target.lineJoin = 'round';
      target.strokeStyle = second;
      target.lineWidth = 5;
      target.strokeRect(10, 10, w - 20, h - 20);
      letters.forEach((line, i) => {
        const y = (h * (i + 0.5)) / letters.length;
        target.fillStyle = i % 2 ? second : ink;
        target.shadowColor = ink;
        target.shadowBlur = 18;
        lettering(target, line, w / 2, y, w * 0.78, (h / letters.length) * 0.72, 'Futura, "Trebuchet MS", sans-serif');
        target.shadowBlur = 0;
      });
    }
  };

const poster =
  (title: string, back: string, ink: string, draw: (ctx: Ctx, w: number, h: number) => void): Painter =>
  (ctx, glow, w, h) => {
    for (const target of [ctx, glow]) {
      target.save();
      if (target === glow) target.globalAlpha = 0.55;
      target.fillStyle = back;
      target.fillRect(0, 0, w, h);
      target.fillStyle = ink;
      draw(target, w, h);
      target.fillStyle = ink;
      lettering(target, title, w / 2, h * 0.88, w * 0.86, h * 0.12);
      target.restore();
    }
  };

function dress(atlas: StreetAtlas, rng: Rng): Dressing {
  const sash = { frame: '#d8cfc4', columns: 2, rows: 4, glass: ['#4d4a78', '#141224'] as const };
  const dark = [
    atlas.cell('sash-a', 150, 250, quiet(sash, '#6a5a70')),
    atlas.cell('sash-b', 150, 250, quiet({ ...sash, glass: ['#a04a7c', '#1a1430'] }, null)),
  ];
  const home = [
    atlas.cell('home-dance', 150, 250, homely(sash, 'dancers', '#ff9f6a', '#7a2347')),
    atlas.cell('home-cat', 150, 250, homely(sash, 'cat', '#ffc877', '#8a4a2c')),
    atlas.cell('home-telly', 150, 250, homely(sash, 'telly', '#6aa8ff', '#2c3a6e')),
    atlas.cell('home-piano', 150, 250, homely(sash, 'pianist', '#ffba66', '#5e2f5c')),
    atlas.cell('home-plant', 150, 250, homely(sash, 'plant', '#ffd48a', '#4a5c3a')),
  ];
  const entrance = atlas.cell('door', 170, 380, door('#7d1530', '#1a1722', '24', '#ff9f6a'));
  const first = pickInt(rng, 0, SHOPS.length);
  const fronts = [0, 1, 2, 3, 4].map((i) =>
    atlas.cell(`shop-${i}`, 640, 330, shopfront(SHOPS[(first + i) % SHOPS.length], true, i % 2 === 1))
  );
  const clubs = pickFrom(rng, [
    ['CLUB 24', 'SECRET TICKET', 'DOUBLE MOVE'],
    ['THE BLACK TICKET', 'CLUB 24', 'RONNIE NOTTS'],
    ['DOUBLE MOVE', 'THE LAST SIGHTING', 'CLUB 24'],
  ] as const);
  const names = clubs.map((name, i) =>
    atlas.cell(
      `club-${i}`,
      460,
      100,
      neonBoard(name, ['#ff5d95', '#5ce6ff', '#ffc14d'][i], ['#5ce6ff', '#ffc14d', '#ff5d95'][i])
    )
  );
  const blades = ['JAZZ', 'NOODLES', 'RECORDS', 'COCKTAILS'].map((word, i) =>
    atlas.cell(
      `blade-${i}`,
      110,
      420,
      neonBoard(
        word,
        ['#5ce6ff', '#ff6a4d', '#ffd24d', '#ff6fc0'][i],
        ['#ff6fc0', '#ffd24d', '#5ce6ff', '#8cff9f'][i],
        true
      )
    )
  );
  const marquee = atlas.cell(
    'marquee',
    900,
    170,
    board('WHODUNNIT?\nLAST 24 NIGHTS · NOBODY KNOWS', '#fff3d6', '#a01529', true)
  );
  const posters = [
    atlas.cell(
      'poster-a',
      200,
      290,
      poster('THE HAT', '#c8213c', '#ffe7b0', (ctx, w, h) => {
        ctx.fillRect(w * 0.14, h * 0.5, w * 0.72, h * 0.07);
        ctx.beginPath();
        ctx.ellipse(w / 2, h * 0.5, w * 0.24, h * 0.26, 0, Math.PI, 0);
        ctx.fill();
      })
    ),
    atlas.cell(
      'poster-b',
      200,
      290,
      poster('X MARKS', '#142a5c', '#7fe3ff', (ctx, w, h) => {
        ctx.lineWidth = 26;
        ctx.strokeStyle = '#ffcb4d';
        ctx.beginPath();
        ctx.moveTo(w * 0.24, h * 0.18);
        ctx.lineTo(w * 0.76, h * 0.68);
        ctx.moveTo(w * 0.76, h * 0.18);
        ctx.lineTo(w * 0.24, h * 0.68);
        ctx.stroke();
      })
    ),
    atlas.cell(
      'poster-c',
      200,
      290,
      poster('FOOTSTEPS', '#1d1a24', '#ffe07a', (ctx, w, h) => {
        for (let i = 0; i < 6; i++) {
          ctx.beginPath();
          ctx.ellipse(w * (0.36 + (i % 2) * 0.28), h * (0.7 - i * 0.11), w * 0.055, h * 0.045, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      })
    ),
  ];

  let count = pickInt(rng, 0, 5);
  const shop: GroundFloor = (kit, width, height, random, near) => {
    const n = count++;
    const w = width - 0.24;
    kit.pane(fronts[n % 5], 0, 0.02, 0.05, w, height - 0.2);
    ledge(kit, 0x17141f, [0, height - 0.18, 0], [w + 0.1, 0.16, 0.28]);
    const glow = pickFrom(random, NEON);
    if (n % 3 !== 1) kit.box('glow', lit(glow, 1.7), [0, height - 0.24, 0.29], [w, 0.045, 0.045]);
    if (!near) return;
    if (n % 2 === 0)
      awning(
        kit,
        pickFrom(random, [
          [0x9c1f35, 0xf1dfc4],
          [0x1c5a5e, 0xf1dfc4],
          [0x2a2a3c, 0xd9a441],
        ] as const),
        0,
        height * 0.71,
        w * 0.94
      );
    else if (n % 4 === 1) for (const x of [-1.2, 1.1]) table(kit, x, 0.5, 0xf4ead6, 0xa52a3a);
  };
  const house = (random: Rng): House => {
    const paint = pickFrom(random, PAINT);
    const blade = random() < 0.55 ? pickFrom(random, blades) : null;
    return {
      width: pickFloat(random, 4.7, 6.3),
      depth: 8,
      floors: pickInt(random, 2, 4),
      groundHeight: 3.5,
      floorHeight: 2.95,
      wall: nightWall(paint, pickFrom(random, NEON), 0.16),
      wallTop: nightWall(paint, 0x2b2450, 0.5),
      trim: 0xb8a89e,
      roof: 0x2b2738,
      windows: { every: 1.75, width: 1, height: 1.75, rise: 0.55 },
      dark,
      lit: home,
      home: 0.5,
      top: pickFrom(random, ['parapet', 'mansard', 'cornice'] as const),
      chimneys: true,
      ground: shop,
      extra: blade ? (kit) => hangingSign(kit, blade, -1.6, 4, 0.78, 3, 0x0d0b14) : undefined,
    };
  };
  return {
    house,
    corner: (random, turn) => {
      const base = { ...house(random), floors: 3, top: 'cornice' as const, chimneys: false, extra: undefined };
      return {
        house: base,
        face: (kit, width, height) => {
          cornerFace(kit, {
            width,
            height: turn === 0 ? 4 : height,
            entrance,
            name: names[turn % 3],
            windows: [home[(turn + 1) % 5], dark[turn % 2]],
            trim: 0xb8a89e,
            from: 4.5,
            storey: 2.95,
          });
          ledge(kit, 0xb8a89e, [0, height - 0.1, 0], [width, 0.3, 0.5]);
          bulbs(kit, width / 2 - 0.1, 3.02, 3.72, 0.2);
          if (turn === 0) hatTipper(kit, 7.3);
        },
      };
    },
    court: (kit, random) => theatre(kit, random, marquee, posters, entrance, blades[3]),
    lamp: (kit, near) => lantern(kit, 0x101018, lit(0xffc98a, 1.9), near),
    furniture: (kit, random, spot) => {
      if (spot === 1) phoneBox(kit, 0, 0.1, 1.5);
      else bin(kit, pickFloat(random, -1, 1), 0);
    },
    overhead: (kit, random, z) => {
      const hue = pickInt(random, 0, NEON.length);
      festoon(
        FRONTAGE,
        6.6,
        1.1,
        22,
        (x, y, i) => {
          kit.shape(
            BULB,
            i % 3 === 0 ? 'pulse' : 'glow',
            lit(i % 4 === 0 ? NEON[hue] : 0xffd08a, 2),
            [x, y - 0.1, z],
            [0.075, 0.1, 0.075]
          );
        },
        (a, b) => kit.rod('trim', 0x15131c, a, b, 0.014),
        z
      );
    },
  };
}

function bulbs(kit: StreetKit, half: number, bottom: number, top: number, z: number) {
  const spots: [number, number][] = [];
  const n = Math.round((half * 2) / 0.3);
  for (let i = 0; i <= n; i++) spots.push([-half + (i / n) * half * 2, top]);
  for (let i = n; i >= 0; i--) spots.push([-half + (i / n) * half * 2, bottom]);
  spots.forEach(([x, y], i) => kit.bud(i % 2 ? 'beat' : 'offbeat', lit(0xffd27a, 2.3), [x, y, z], 0.05, i));
}

function hatTipper(kit: StreetKit, y: number) {
  const stroke = (layer: Layer, colour: number, points: readonly (readonly [number, number])[]) => {
    const tube = lit(colour, 2.4);
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]].map(([px, py]): Point => [px, y + py, 0.32]);
      kit.rod(layer, tube, a, b, 0.032);
    }
  };
  const ring = (cx: number, cy: number, rx: number, ry: number, from = 0, to = Math.PI * 2) =>
    Array.from({ length: 15 }, (_, i) => {
      const angle = from + ((to - from) * i) / 14;
      return [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry] as const;
    });
  kit.slab('solid', 0x0d0b14, [0, y, 0.14], [3.3, 5, 0.2]);
  stroke('glow', 0xff3d7f, [
    [-1.52, -2.38],
    [1.52, -2.38],
    [1.52, 2.38],
    [-1.52, 2.38],
    [-1.52, -2.38],
  ]);
  stroke('glow', 0x4fe3ff, ring(0, 0.42, 0.44, 0.52));
  stroke('glow', 0x4fe3ff, [
    [-0.36, -0.12],
    [-1.05, -0.5],
    [-1.16, -2.1],
  ]);
  stroke('glow', 0x4fe3ff, [
    [0.36, -0.12],
    [0.98, -0.5],
  ]);
  stroke('glow', 0xffd25e, [
    [0, -0.24],
    [-0.3, -0.1],
    [-0.3, -0.42],
    [0, -0.24],
    [0.3, -0.1],
    [0.3, -0.42],
    [0, -0.24],
  ]);
  stroke('glow', 0xff8fb8, [
    [-0.3, 0.2],
    [-0.12, 0.1],
    [0, 0.17],
    [0.12, 0.1],
    [0.3, 0.2],
  ]);
  for (const side of [-1, 1]) kit.bud('glow', lit(0xffffff, 2), [side * 0.17, y + 0.52, 0.33], 0.045, 0);
  for (const [layer, cx, cy, hand] of [
    [
      'beat',
      0,
      0.86,
      [
        [0.98, -0.5],
        [1.16, -2.1],
      ],
    ],
    [
      'offbeat',
      0.62,
      1.44,
      [
        [0.98, -0.5],
        [1.26, 0.3],
        [1.02, 1.3],
      ],
    ],
  ] as const) {
    const brim = lit(0xffb02e, 2.4);
    const lean = layer === 'beat' ? 0 : 0.3;
    kit.rod(layer, brim, [cx - 0.72, y + cy + lean, 0.33], [cx + 0.72, y + cy - lean, 0.33], 0.04);
    stroke(layer, 0xffb02e, ring(cx, cy, 0.46, 0.62, 0.1 - lean * 0.5, Math.PI - 0.1 - lean * 0.5));
    stroke(layer, 0x4fe3ff, hand);
  }
}

function theatre(
  kit: StreetKit,
  rng: Rng,
  marquee: UvRect,
  posters: readonly UvRect[],
  entrance: UvRect,
  blade: UvRect
) {
  kit.at(0, 0, 14.5, Math.PI, () => {
    kit.box('wall', 0x8a3a48, [0, 0, -4], [28, 13.5, 8], 0x3a2450);
    for (const x of [-5.7, 5.7]) {
      kit.box('solid', 0xd8b98c, [x, 4.6, 0.12], [1, 7.6, 0.4], 0x8a6f8e);
      kit.ball('solid', 0xe8c98a, [x, 12.6, 0.2], [0.6, 0.6, 0.4]);
    }
    for (const x of [-3.6, 0, 3.6]) {
      kit.box('solid', 0xd8b98c, [x, 5.6, 0.05], [2.2, 5.3, 0.16], 0x9a7f98);
      kit.box('glow', lit(0xffbd6a, 1.15), [x, 5.9, 0.12], [1.7, 4.5, 0.06], lit(0xd9563f, 0.9));
      for (const dx of [-0.3, 0.3]) kit.box('solid', 0x4a1f2c, [x + dx, 5.9, 0.2], [0.07, 4.5, 0.05]);
      for (const y of [7.4, 8.9]) kit.box('solid', 0x4a1f2c, [x, y, 0.2], [1.7, 0.07, 0.05]);
    }
    kit.box('glow', lit(0xffd99a, 1.1), [0, 0.2, 0.05], [9.6, 3, 0.04], lit(0xff9d5c, 1));
    for (const x of [-3, -1, 1, 3]) kit.pane(entrance, x, 0.1, 0.12, 1.5, 3);
    [...posters, posters[0]].forEach((picture, i) => {
      const x = [-7.3, -5.6, 5.6, 7.3][i];
      kit.box('solid', 0xd3a857, [x, 0.7, 0.08], [1.5, 2.2, 0.1]);
      kit.pane(picture, x, 0.8, 0.15, 1.34, 2);
    });
    kit.slab('solid', 0x7a1526, [0, 4.05, 1.55], [12, 1.5, 3.1]);
    kit.pane(marquee, 0, 3.4, 3.12, 11.6, 1.3);
    kit.slab('glow', lit(0xffdc9c, 1.35), [0, 3.29, 1.55], [11.6, 0.03, 2.8]);
    bulbs(kit, 5.95, 3.36, 4.76, 3.18);
    for (const side of [-1, 1]) {
      kit.at(side * 6.02, 0, 1.55, (side * Math.PI) / 2, () => bulbs(kit, 1.45, 3.36, 4.76, 0.04));
      kit.rod('solid', 0xd3a857, [side * 5, 4.8, 2.6], [side * 5, 7.6, 0.2], 0.05);
    }
    kit.at(8, 0, 0, 0, () => hangingSign(kit, blade, 0, 5.2, 1.4, 6.2, 0x0d0b14));
    for (const x of [-1.4, 1.4]) {
      for (const z of [2.4, 4.2, 6]) {
        kit.post('solid', 0xd8b04f, [x, 0.05, z], 0.05, 0.95);
        kit.ball('solid', 0xd8b04f, [x, 1.04, z], [0.09, 0.09, 0.09]);
      }
      for (const z of [2.4, 4.2]) kit.sheet('trim', 0xa31530, [x, 0.76, z], [0, 0, 1.8], [0, 0.1, 0]);
      for (const z of [2.4, 4.2]) kit.sheet('trim', 0xa31530, [x, 0.76, z + 1.8], [0, 0, -1.8], [0, 0.1, 0]);
    }
    kit.floor('trim', 0xb01c35, -1.3, 0.2, 1.3, 6.4, 0.065);
  });
  if (rng() < 0.5) phoneBox(kit, 6.6, 10.4, 1.5);
}

export const SOHO: DistrictLook = {
  wall: brickwork(31, '#8a8078', 20),
  road: 0x8f8ab0,
  paving: 0x9d95b4,
  wet: 0.62,
  night: true,
  shine: 1.35,
  lamps: { colour: 0xff8fb0, intensity: 12, reach: 15 },
  setback: 0,
  dress,
};
