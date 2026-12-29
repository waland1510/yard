import { DRUM, RING } from '../front-shapes';
import { nameBoard } from '../name-board';
import { face, type Look, NECK, tone, torso } from '../painted-people';
import { GOLD } from '../panem-fire';
import { MARBLE, seal } from '../panem-regalia';
import { INDOORS } from '../set-kit';
import { stillFigure } from '../still-figure';
import type { Painter, StreetAtlas } from '../street-atlas';
import { lit, type Point, type StreetKit, tinted } from '../street-kit';
import { wig } from './piccadilly-circus-wigs';

const LOBBY = { half: 1.45, floor: 0.072, high: 3.08, front: -27.56, back: -31.44 } as const;
const VELVET = 0x8c1f2b;

interface Tribute {
  district: number;
  sky: string;
  score: number;
  look: Look;
}

const TRIBUTES: readonly Tribute[] = [
  {
    district: 1,
    sky: '#c8963e',
    score: 10,
    look: { skin: '#eebf98', hair: '#e8c878', cut: 'long', garment: 'coat', cloth: '#2a2d3a', under: '#c8963e' },
  },
  {
    district: 4,
    sky: '#1f7f86',
    score: 9,
    look: { skin: '#d79a6c', hair: '#8a3a20', cut: 'curls', garment: 'jacket', cloth: '#232b38', under: '#8fd0cc' },
  },
  {
    district: 7,
    sky: '#3f6f3a',
    score: 7,
    look: { skin: '#8c5a3c', hair: '#241812', cut: 'crop', garment: 'jacket', cloth: '#2b2622', under: '#b9c98a' },
  },
  {
    district: 12,
    sky: '#c2461e',
    score: 11,
    look: { skin: '#d9a37e', hair: '#241a1c', cut: 'bun', garment: 'jumper', cloth: '#1d1e25', under: '#f0c667' },
  },
];

const portrait =
  ({ district, sky, score, look }: Tribute): Painter =>
  (ctx, glow, w, h) => {
    const dusk = ctx.createRadialGradient(w / 2, h * 0.34, h * 0.05, w / 2, h * 0.4, h * 0.75);
    dusk.addColorStop(0, tone(sky, 1.35));
    dusk.addColorStop(0.45, sky);
    dusk.addColorStop(1, '#171219');
    for (const [layer, strength] of [
      [ctx, 1],
      [glow, 0.16],
    ] as const) {
      layer.save();
      layer.globalAlpha = strength;
      layer.fillStyle = dusk;
      layer.fillRect(0, 0, w, h);
      const size = h * 1.62;
      layer.translate(w / 2, h * 0.63);
      layer.scale(size, -size);
      torso(layer, [0, 0], look);
      face(layer, [0, NECK], look, 0.18);
      layer.restore();
      layer.save();
      layer.globalAlpha = strength;
      layer.fillStyle = '#17181d';
      layer.fillRect(0, h * 0.72, w, h * 0.28);
      layer.fillStyle = '#f0c667';
      layer.fillRect(0, h * 0.72, w, h * 0.012);
      seal(layer, w * 0.87, h * 0.1, w * 0.075, '#f0c667');
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.font = `800 ${h * 0.1}px "Gill Sans", "Trebuchet MS", sans-serif`;
      layer.fillText(`DISTRICT ${district}`, w / 2, h * 0.81, w * 0.88);
      layer.fillStyle = '#fff4dc';
      layer.font = `600 ${h * 0.075}px "Gill Sans", "Trebuchet MS", sans-serif`;
      layer.fillText(`Score ${score}`, w / 2, h * 0.92, w * 0.8);
      layer.restore();
    }
  };

function doors(kit: StreetKit, sign: ReturnType<StreetAtlas['cell']>) {
  const { half, floor, high, back } = LOBBY;
  const [wide, tall] = [0.62, 2.12];
  kit.sheet(
    INDOORS,
    lit(0x2f5a58, 0.62),
    [-half, floor, back],
    [half * 2, 0, 0],
    [0, high - floor, 0],
    lit(0x3f7672, 1.05)
  );
  for (const side of [-1, 1]) {
    const x = side * (wide / 2 + 0.012);
    kit.sheet(INDOORS, lit(0x3a2016, 0.75), [x - wide / 2, floor, back + 0.03], [wide, 0, 0], [0, tall, 0]);
    for (const [y, h] of [
      [0.16, 0.72],
      [1.02, 0.94],
    ]) {
      kit.sheet(INDOORS, lit(0xd9a63e, 0.85), [x - 0.235, floor + y, back + 0.036], [0.47, 0, 0], [0, h, 0]);
      kit.sheet(
        INDOORS,
        lit(0x4a2a1c, 0.8),
        [x - 0.215, floor + y + 0.02, back + 0.04],
        [0.43, 0, 0],
        [0, h - 0.04, 0],
        lit(0x6a3e28, 0.95)
      );
    }
    kit.rod(INDOORS, lit(0xffd98a, 1.2), [side * 0.075, 0.96, back + 0.08], [side * 0.075, 1.3, back + 0.08], 0.014);
    kit.box('trim', GOLD, [side * (wide + 0.075), floor, back + 0.05], [0.1, tall + 0.1, 0.09]);
    kit.box('trim', MARBLE, [side * 1.18, floor, back + 0.08], [0.24, high - floor - 0.12, 0.16]);
    kit.box('trim', GOLD, [side * 1.18, high - 0.3, back + 0.09], [0.32, 0.12, 0.2]);
    kit.ball(INDOORS, lit(0xffc27a, 2.6), [side * 1.18, 1.86, back + 0.22], [0.06, 0.1, 0.06]);
    kit.shape(DRUM, 'trim', GOLD, [side * 1.18, 1.72, back + 0.22], [0.045, 0.06, 0.045]);
  }
  kit.box('trim', GOLD, [0, floor + tall, back + 0.05], [wide * 2 + 0.25, 0.1, 0.09]);
  kit.box('trim', 0x16181d, [0, floor + tall + 0.14, back + 0.05], [1.92, 0.4, 0.08]);
  kit.pane(sign, 0, floor + tall + 0.17, back + 0.095, 1.84, 0.34);
}

function sides(kit: StreetKit, atlas: StreetAtlas) {
  const { half, floor, high, front, back } = LOBBY;
  const [near, far] = [front - 0.1, back + 0.02];
  const deep = near - far;
  for (const side of [-1, 1])
    kit.at(side * (half - 0.012), 0, (near + far) / 2, (-side * Math.PI) / 2, () => {
      kit.sheet(
        INDOORS,
        lit(0x2f5a58, 0.5),
        [-deep / 2, 1.02, 0],
        [deep, 0, 0],
        [0, high - 1.02, 0],
        lit(0x3f7672, 0.95)
      );
      kit.sheet(INDOORS, lit(0xcbbfa6, 0.55), [-deep / 2, floor, 0], [deep, 0, 0], [0, 0.95, 0], lit(0xe9dfca, 0.8));
      kit.box('trim', GOLD, [0, 1.0, 0.02], [deep, 0.05, 0.05]);
      kit.box('trim', GOLD, [0, high - 0.12, 0.03], [deep, 0.08, 0.07]);
      for (const x of [-1.62, 0, 1.62]) {
        kit.box('trim', MARBLE, [x, floor, 0.05], [0.2, high - floor - 0.12, 0.1]);
        kit.box('trim', GOLD, [x, high - 0.3, 0.06], [0.28, 0.1, 0.13]);
      }
      for (const [i, x] of [-0.81, 0.81].entries()) {
        const tribute = TRIBUTES[(side > 0 ? 2 : 0) + i];
        const print = atlas.cell(`tribute-${tribute.district}`, 160, 220, portrait(tribute));
        kit.box('trim', GOLD, [x, 1.2, 0.02], [0.88, 1.2, 0.05]);
        kit.pane(print, x, 1.25, 0.052, 0.8, 1.1);
        kit.box('trim', VELVET, [x, 0.42, 0.22], [1.16, 0.09, 0.36], tinted(VELVET, 1.2));
        kit.box('trim', GOLD, [x, 0.37, 0.22], [1.2, 0.05, 0.38]);
        for (const leg of [-0.5, 0.5]) kit.post('trim', GOLD, [x + leg, floor, 0.32], 0.02, 0.3);
      }
    });
}

function chandelier(kit: StreetKit, [x, y, z]: Point) {
  kit.rod('trim', GOLD, [x, y, z], [x, LOBBY.high, z], 0.012);
  kit.shape(RING, 'trim', GOLD, [x, y, z], [0.4, 0.4, 0.4], [Math.PI / 2, 0, 0]);
  kit.ball('trim', GOLD, [x, y - 0.02, z], [0.07, 0.1, 0.07]);
  for (let i = 0; i < 8; i++) {
    const turn = (i / 8) * Math.PI * 2;
    const [dx, dz] = [Math.sin(turn) * 0.4, Math.cos(turn) * 0.4];
    if (i % 2 === 0) kit.rod('trim', GOLD, [x, y, z], [x + dx, y, z + dz], 0.01);
    kit.ball(INDOORS, lit(0xffdca4, 3), [x + dx, y + 0.09, z + dz], [0.026, 0.05, 0.026]);
  }
}

const USHER = {
  skin: 0xe2b08f,
  hair: 0xb48be4,
  hairstyle: 'none',
  cut: 'tails',
  coat: 0xb3273a,
  legs: 0x17120f,
  shoes: 0x120f0d,
  shirt: 0xfaf5e8,
  trim: 0xf0c45a,
} as const;

export function lobby(kit: StreetKit, atlas: StreetAtlas) {
  const { half, floor, high, front, back } = LOBBY;
  const [columns, rows] = [4, 6];
  const [w, d] = [(half * 2) / columns, (front - back) / rows];
  for (let row = 0; row < rows; row++)
    for (let i = 0; i < columns; i++) {
      const light = 0.95 - row * 0.09;
      const [x, z] = [-half + i * w, front - row * d];
      const tile = (row + i) % 2 ? lit(0x2a2a30, light) : lit(0xe9dfca, light * 0.8);
      kit.sheet(INDOORS, tile, [x, floor, z], [w, 0, 0], [0, 0, -d]);
    }
  kit.sheet(INDOORS, lit(0x96201c, 0.95), [-0.62, floor + 0.01, front], [1.24, 0, 0], [0, 0, back - front]);
  for (const x of [-0.6, 0.54])
    kit.sheet(INDOORS, lit(0xd9a63e, 0.9), [x, floor + 0.014, front], [0.06, 0, 0], [0, 0, back - front]);
  kit.sheet(INDOORS, lit(0xe9dfca, 0.62), [-half, high, back], [half * 2, 0, 0], [0, 0, front - back]);

  const words = nameBoard({
    text: 'ADMIRERS  THIS  WAY',
    field: '#14161b',
    ink: '#f0c667',
    font: '700 {} "Gill Sans", "Trebuchet MS", sans-serif',
    size: 0.62,
    glow: 0.8,
  });
  doors(kit, atlas.cell('lobby-sign', 320, 60, words));
  sides(kit, atlas);
  chandelier(kit, [0, 2.55, (front + back) / 2]);

  const { body, head } = stillFigure(
    { ...USHER, wig: (grain) => wig('horn', grain) },
    {
      hips: 0.93,
      lean: 0.05,
      turn: 0.2,
      glance: -0.1,
      feet: [
        [0.09, 0.08, 0.02],
        [-0.09, 0.08, -0.02],
      ],
      hands: [
        [0.1, 1.06, 0.2],
        [-0.52, 1.16, 0.14],
      ],
    },
    'near'
  );
  for (const part of [body, ...head]) {
    kit.shape(part, 'solid', 0xffffff, [0.86, floor, back + 0.72], [1, 1, 1]);
    part.dispose();
  }
}
