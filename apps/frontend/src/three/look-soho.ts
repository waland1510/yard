import { awningBelow, nameFoot } from './awnings';
import { brickwork } from './brickwork';
import type { Bystander } from './bystanders';
import { cord } from './cord';
import type { DistrictLook, Dressing, Rng } from './district-look';
import { entrance } from './house-doors';
import { freshPaint, type GroundFloor, type House } from './house-plan';
import type { Casement } from './house-windows';
import { onApproach } from './near-front';
import { pickFloat, pickFrom, pickInt } from './rng';
import { premises, shopFloor } from './shop-fronts';
import { bulbs, theatre, theatreSigns } from './soho-theatre';
import type { Painter, StreetAtlas } from './street-atlas';
import { aBoard, cycleStands, nearKerb, newsStand } from './street-furniture';
import { nightWall } from './street-houses';
import { type Layer, lit, type Point, type StreetKit } from './street-kit';
import { FRONTAGE } from './street-plan';
import { bin, festoon, hangingSign, lantern, ledge, phoneBox, table } from './street-props';
import { lettering, type Shop, shopLight } from './street-shops';
import { homely, quiet } from './street-windows';
import { stringLamp } from './string-lights';

const PAINT = [0x8c7550, 0x5d4a40, 0x7d4f45, 0xc6b899, 0x4a4f58, 0x9c8270, 0x6b7466];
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
      const margin = upright ? 24 : 0;
      const each = (h - margin * 2) / letters.length;
      letters.forEach((line, i) => {
        target.fillStyle = i % 2 ? second : ink;
        target.shadowColor = ink;
        target.shadowBlur = 18;
        lettering(
          target,
          line,
          w / 2,
          margin + each * (i + 0.5),
          w * 0.78,
          each * 0.72,
          'Futura, "Trebuchet MS", sans-serif'
        );
        target.shadowBlur = 0;
      });
    }
  };

const QUEUE: readonly Bystander[] = [
  { at: [0.32, 14.9], yaw: 0.1, act: 'queue', woman: true },
  { at: [-0.28, 14.1], yaw: -0.05, act: 'queue' },
  { at: [0.36, 12.7], yaw: -0.2, act: 'queue' },
  { at: [3.1, 14.6], yaw: -1.1, act: 'chat', woman: true },
  { at: [2.35, 14.95], yaw: 2, act: 'chat' },
];

const CASEMENT: Casement = {
  panes: [2, 4],
  frame: 0xc9c0b4,
  head: 'bricks',
  guests: ['dancers', 'cat', 'telly', 'pianist', 'plant', 'drinkers'],
  reveal: 0.14,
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
  const way = entrance(atlas, 'door', { paint: '#6d1a30', surround: '#1a1722', number: '24', light: '#ff9f6a' });
  const first = pickInt(rng, 0, SHOPS.length);
  const shops = [0, 1, 2, 3, 4].map((i) =>
    premises(atlas, `shop-${i}`, SHOPS[(first + i) % SHOPS.length], {
      night: true,
      mirrored: i % 2 === 1,
      size: [640, 330],
    })
  );
  const signs = theatreSigns(atlas);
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

  let count = pickInt(rng, 0, 5);
  const shop: GroundFloor = (kit, width, height, random, near, carve) => {
    const n = count++;
    const w = width - 0.24;
    shopFloor(kit, shops[n % 5], { width: w, height: height - 0.2 }, carve);
    ledge(kit, 0x17141f, [0, height - 0.18, 0], [w + 0.1, 0.16, 0.28]);
    const glow = pickFrom(random, NEON);
    shopLight(kit, 1.05, n % 3 === 1 ? undefined : glow);
    if (n % 3 !== 1) kit.box('glow', lit(glow, 1.7), [0, height - 0.24, 0.29], [w, 0.045, 0.045]);
    if (!near) return;
    if (n % 2 === 0)
      awningBelow(
        kit,
        pickFrom(random, [
          [0x9c1f35, 0xf1dfc4],
          [0x1c5a5e, 0xf1dfc4],
          [0x2a2a3c, 0xd9a441],
        ] as const),
        nameFoot(height - 0.2),
        w * 0.94
      );
    else if (n % 4 === 1) for (const x of [-1.2, 1.1]) table(kit, x, 0.5, 0xf4ead6, 0xa52a3a);
  };
  const house = (random: Rng, beside?: House): House => {
    const paint = freshPaint(random, PAINT, beside);
    const blade = random() < 0.55 ? pickFrom(random, blades) : null;
    return {
      width: pickFloat(random, 4.7, 6.3),
      depth: 8,
      floors: pickInt(random, 2, 4),
      groundHeight: 3.5,
      floorHeight: 2.95,
      paint,
      wall: nightWall(paint, pickFrom(random, NEON), 0.05),
      wallTop: nightWall(paint, 0x2b2450, 0.2),
      trim: 0xb8a89e,
      roof: 0x2b2738,
      windows: { every: 1.75, width: 1, height: 1.75, rise: 0.55 },
      dark,
      lit: home,
      casement: CASEMENT,
      home: 0.42,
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
        front: {
          entrance: way,
          name: names[turn % 3],
          windows: [home[(turn + 1) % 5], dark[turn % 2]],
          trim: 0xb8a89e,
          from: 4.5,
          storey: 2.95,
          clear: turn === 0 ? Number.POSITIVE_INFINITY : 0,
        },
        face: (kit, width, height) => {
          ledge(kit, 0xb8a89e, [0, height - 0.1, 0], [width, 0.3, 0.5]);
          bulbs(kit, width / 2 - 0.1, 3.02, 3.72, 0.2);
          if (turn === 0) hatTipper(kit, 7.3);
        },
      };
    },
    court: (kit, random) => theatre(kit, random, signs, blades[3]),
    company: { wardrobe: 'soho', people: QUEUE },
    lamp: (kit, near) => lantern(kit, 0x101018, lit(0xffc98a, 3.2), near),
    furniture: (kit, random, spot) => {
      if (spot === 0) nearKerb(kit, [() => aBoard(kit, 0, 0), () => newsStand(kit, 0, 0), () => cycleStands(kit, 1)]);
      else if (spot === 1) kit.at(0, 0, 0.1, Math.PI, () => phoneBox(kit, 0, 0, 1.5));
      else bin(kit, pickFloat(random, -1, 1), 0);
    },
    overhead: (kit, random, z) => {
      const hue = pickInt(random, 0, NEON.length);
      kit.at(0, 0, z, 0, () =>
        onApproach(kit, (own, close) =>
          festoon(
            FRONTAGE,
            6.6,
            1.1,
            22,
            (x, y, i) =>
              stringLamp(own, close, [x, y, 0], {
                colour: lit(i % 4 === 0 ? NEON[hue] : 0xffd08a, 2),
                layer: i % 3 === 0 ? 'pulse' : 'glow',
                size: 0.068,
              }),
            (a, b) => cord(own, 0x15131c, a, b, 0.014)
          )
        )
      );
    },
  };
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
  kit.light({ colour: 0xff6f9c, intensity: 0.5, reach: 12, size: 2 }, [0, y - 1, 1.6]);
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

export const SOHO: DistrictLook = {
  wall: brickwork(31, '#8a8078', 20),
  road: 0x94909a,
  paving: 0xa39c9f,
  wet: 0.62,
  night: true,
  shine: 1.35,
  lamps: { colour: 0xffb872, intensity: 1.5, reach: 12 },
  setback: 0,
  dress,
};
