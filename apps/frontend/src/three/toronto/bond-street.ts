import { bystanders } from '../bystanders';
import { peg } from '../court-kit';
import { DISC, RING } from '../front-shapes';
import { withoutCrystals } from '../stagecraft/bond-street-clear';
import type { Painter } from '../street-atlas';
import { lit, type Point, type StreetKit, tinted } from '../street-kit';
import type { Restyle } from '../world-set';
import { dearCoffee, sportsCar } from './bond-street-car';
import { postedSign } from './pieces';
import { notice, shopBoard } from './signs';

const FRONTS = [
  { text: 'NO PRICES', field: '#15202e', x: -18.41, z: -30.17, yaw: -Math.PI / 4 },
  { text: 'MAISON OUCH', field: '#0c3b36', x: -10.07, z: -21.82, yaw: -Math.PI / 4 },
  { text: 'SECOND MORTGAGE COFFEE', field: '#17141f', x: 0, z: -17.65, yaw: 0 },
  { text: 'JUST LOOKING', field: '#4f0f22', x: 10.07, z: -21.82, yaw: Math.PI / 4 },
  { text: 'BARE MINIMUM', field: '#15202e', x: 18.41, z: -30.17, yaw: Math.PI / 4 },
] as const;
const GOLD = '#ffdf9a';
const PAVEMENT = 0.07;
const [LEDGE, FRONT, BACK] = [5.24, -13.7, -17.2];

const hanging =
  (lines: readonly string[], field: string): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    glow.globalAlpha = 0.5;
    for (const layer of [ctx, glow]) {
      layer.strokeStyle = GOLD;
      layer.fillStyle = GOLD;
      layer.lineWidth = 4;
      layer.strokeRect(8, 8, w - 16, h - 16);
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.font = `700 ${h * 0.2}px Georgia, serif`;
      lines.forEach((line, i) => layer.fillText(line, w / 2, (h * (i + 1)) / (lines.length + 1), w * 0.78));
    }
  };

const priceTag: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#fff6df';
  ctx.fillRect(0, 0, w, h);
  glow.globalAlpha = 0.35;
  for (const layer of [ctx, glow]) {
    layer.fillStyle = '#b3162c';
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.font = `800 ${h * 0.58}px Georgia, serif`;
    layer.fillText('$24', w / 2, h * 0.38, w * 0.9);
    layer.fillStyle = '#2a2320';
    layer.font = `700 ${h * 0.2}px Georgia, serif`;
    layer.fillText('MILK EXTRA', w / 2, h * 0.8, w * 0.88);
  }
};

const licencePlate: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#f6f2e6';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#20509a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${h * 0.74}px Futura, Arial, sans-serif`;
  ctx.fillText('LEASED', w / 2, h * 0.54, w * 0.9);
};

const sleeve: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#c99a4a';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(92, 58, 20, 0.22)';
  ctx.lineWidth = 2;
  for (let x = 4; x < w; x += 9) ctx.strokeRect(x, -4, 0.5, h + 8);
  ctx.fillStyle = '#2a1c14';
  ctx.beginPath();
  ctx.ellipse(w / 2, h / 2, w * 0.4, h * 0.46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(w / 2, h / 2, w * 0.37, h * 0.41, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [text, y, size] of [
    ['SECOND', 0.27, 0.15],
    ['MORTGAGE', 0.48, 0.2],
    ['COFFEE', 0.7, 0.15],
  ] as const) {
    ctx.font = `800 ${h * size}px Georgia, serif`;
    ctx.fillText(text, w / 2, h * y, w * 0.6);
  }
};

function ledge(kit: StreetKit) {
  const deep = FRONT - BACK;
  const [under, middle] = [LEDGE - 0.3, BACK + deep / 2];
  kit.box('solid', 0x17141f, [0, under, middle], [6.4, 0.3, deep], 0x2c2836);
  kit.box('solid', 0xe2ab3c, [0, LEDGE - 0.06, middle], [6.5, 0.08, deep + 0.08]);
  const count = kit.fine ? 17 : 9;
  for (let i = 0; i < count; i++)
    kit.bud('glow', lit(0xffd08a, 2.4), [((i + 0.5) / count - 0.5) * 6.3, LEDGE - 0.2, FRONT + 0.04], 0.08, 0);
  const brass = tinted(0xe2ab3c, 0.8);
  if (!kit.fine) {
    for (const side of [-1, 1]) kit.slab('solid', brass, [side * 2.9, under - 0.05, middle], [0.1, 0.1, deep]);
    return;
  }
  const facingDown: Point = [Math.PI / 2, 0, 0];
  for (const z of [0.09, 0.91]) kit.slab('solid', brass, [0, under - 0.02, BACK + deep * z], [6.1, 0.05, 0.07]);
  for (let i = 0; i <= 4; i++) {
    const x = (i / 4 - 0.5) * 6.02;
    kit.slab('solid', brass, [x, under - 0.02, middle], [0.07, 0.05, deep * 0.82]);
    if (i === 4) continue;
    kit.slab('solid', 0x3a2f4a, [x + 0.7525, under - 0.008, middle], [1.3, 0.02, deep * 0.76]);
    for (const z of [-0.75, 0.75]) {
      const at: Point = [x + 0.7525, under - 0.022, middle + z];
      kit.shape(RING, 'solid', brass, at, [0.15, 0.15, 0.2], facingDown);
      kit.shape(DISC, 'glow', lit(0xffd9a0, 1.9), [at[0], at[1] - 0.004, at[2]], [0.14, 0.14, 1], facingDown);
    }
  }
  for (const side of [-1, 1]) {
    const x = side * 3.3;
    peg(kit, 'solid', brass, [x, LEDGE + 1.9, BACK + 0.1], [x, LEDGE - 0.02, FRONT - 0.25], 0.028);
    for (const [y, z] of [
      [LEDGE + 1.9, BACK + 0.1],
      [LEDGE - 0.02, FRONT - 0.25],
    ])
      kit.shape(RING, 'solid', brass, [x, y, z], [0.07, 0.07, 0.2], [0, Math.PI / 2, 0]);
  }
}

export const bondStreet: Restyle = {
  atlas: [1024, 720],
  without: ['boutique-name', 'boutique-banner', 'crystal-glints'],
  add: ({ kit, atlas, group, london, fine, quality, onTick }) => {
    withoutCrystals(london, 5);
    const [high, out] = fine ? [3.82, 0.37] : [3.94, 0.41];
    for (const { text, field, x, z, yaw } of FRONTS) {
      const middle = x === 0;
      const board = atlas.cell(text, middle ? 860 : 480, middle ? 100 : 56, shopBoard(text, field, GOLD, 0.8));
      kit.at(x, 0, z, yaw, () => kit.pane(board, 0, high, out, 8.06, 0.94));
    }
    const sale = atlas.cell('sale', 116, 240, hanging(['SALE', '0%', 'OFF'], '#0c3b36'));
    const loan = atlas.cell('loan', 116, 240, hanging(['ASK', 'FOR A', 'LOAN'], '#4f0f22'));
    kit.pane(sale, -11.8, 5.43, -20.08, 1.62, 3.35);
    kit.pane(loan, 11.8, 5.43, -20.08, 1.62, 3.35);

    ledge(kit);
    dearCoffee(kit, [0, LEDGE, -15.45], {
      tag: atlas.cell('price', 256, 216, priceTag),
      sleeve: atlas.cell('sleeve', 300, 216, sleeve),
    });

    const plate = atlas.cell('plate', 126, 42, licencePlate);
    sportsCar(kit, plate, [0.3, PAVEMENT, -15], -0.2);
    const lean = atlas.cell(
      'lean',
      300,
      200,
      notice({ title: 'PLEASE', lines: ['DO NOT LEAN', 'ON THE CAR'], band: '#b3162c' })
    );
    postedSign(kit, lean, [-3.5, PAVEMENT, -14.7], [1.95, 1.3], 1.95, 0.12);
    onTick(
      bystanders(group, {
        seed: 24,
        quality,
        wardrobe: 'toronto',
        ground: PAVEMENT,
        people: [{ at: [3.4, -14.9], yaw: -0.9, act: 'wait', woman: true }],
      })
    );
  },
};
