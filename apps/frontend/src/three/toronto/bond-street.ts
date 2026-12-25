import { bystanders } from '../bystanders';
import { withoutCrystals } from '../stagecraft/bond-street-clear';
import type { Painter } from '../street-atlas';
import { lit, type StreetKit, tinted } from '../street-kit';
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

function ledge(kit: StreetKit) {
  const deep = FRONT - BACK;
  kit.box('solid', 0x17141f, [0, LEDGE - 0.3, BACK + deep / 2], [6.4, 0.3, deep], 0x2c2836);
  kit.box('solid', 0xe2ab3c, [0, LEDGE - 0.06, BACK + deep / 2], [6.5, 0.08, deep + 0.08]);
  const count = kit.fine ? 17 : 9;
  for (let i = 0; i < count; i++)
    kit.bud('glow', lit(0xffd08a, 2.4), [((i + 0.5) / count - 0.5) * 6.3, LEDGE - 0.2, FRONT + 0.04], 0.08, 0);
  for (const side of [-1, 1])
    kit.rod('solid', tinted(0xe2ab3c, 0.8), [side * 2.9, LEDGE - 0.3, FRONT + 0.3], [side * 2.9, 4.85, BACK], 0.05);
}

export const bondStreet: Restyle = {
  atlas: [1024, 512],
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
    dearCoffee(kit, [0, LEDGE, -15.45], atlas.cell('price', 256, 216, priceTag));

    sportsCar(kit, [0.3, PAVEMENT, -15], -0.2);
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
        people: [{ at: [3.4, -14.3], yaw: -0.9, act: 'wait', woman: true }],
      })
    );
  },
};
