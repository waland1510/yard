import {
  area,
  arm,
  CROWD,
  face,
  hand,
  type Look,
  legs,
  limb,
  line,
  NECK,
  oval,
  profile,
  type Spot,
  shaded,
  tone,
  torso,
} from './painted-people';
import { makeRng } from './rng';
import type { Picture } from './room-picture';
import { block, bouquet, spines, vessel, write } from './stock-art';
import type { Ctx } from './street-atlas';

export type Guest = 'cat' | 'plant' | 'reader' | 'pianist' | 'dancers' | 'telly' | 'lookout' | 'drinkers' | 'coffee';

export interface Pose extends Picture {
  back: number;
  onSill?: boolean;
  blue?: boolean;
  lettered?: boolean;
}

const PEOPLE = 256;
const SMALL = 380;

interface Stance {
  collar: Spot;
  turn?: number;
  broad?: number;
  hip?: number;
  trousers?: string;
}

function standing(
  ctx: Ctx,
  look: Look,
  { collar: [x, y], turn = 0, broad, hip = y - 0.6, trousers = '#2e2c33' }: Stance
) {
  if (look.garment === 'dress') {
    area(ctx, shaded(ctx, look.cloth, [x - 0.2, hip], [x + 0.24, 0.4], 1.12, 0.58), [
      [x - 0.15, hip + 0.03],
      [x + 0.15, hip + 0.03],
      [x + 0.27, 0.46],
      [x - 0.27, 0.46],
    ]);
    for (const at of [-0.14, -0.05, 0.06, 0.15])
      line(ctx, tone(look.cloth, 0.5, 0.5), 0.008, [
        [x + at * 0.6, hip],
        [x + at * 1.4, 0.48],
      ]);
    for (const side of [-1, 1]) {
      limb(ctx, look.skin, 0.075, [
        [x + side * 0.08, 0.46],
        [x + side * 0.08, 0.08],
      ]);
      oval(ctx, '#2a1a18', [x + side * 0.08 + 0.02, 0.035], 0.07, 0.03);
    }
  } else legs(ctx, trousers, [x, hip + 0.02]);
  torso(ctx, [x, y], look, { turn, broad });
  if (Math.abs(turn) > 0.85) profile(ctx, [x + turn * 0.012, y + NECK], look, turn > 0 ? 1 : -1);
  else face(ctx, [x + turn * 0.008, y + NECK], look, turn);
}

function cat(fur: string, marks: string, bib: string | undefined): Picture['draw'] {
  return (ctx) => {
    limb(ctx, fur, 0.034, [
      [0.08, 0.03],
      [0.16, 0.022],
      [0.205, 0.06],
      [0.2, 0.14],
      [0.225, 0.185],
    ]);
    oval(ctx, tone(marks, 1), [0.226, 0.187], 0.017, 0.018);
    oval(ctx, shaded(ctx, fur, [-0.07, 0.26], [0.1, 0.02], 1.16, 0.62), [0.02, 0.13], 0.09, 0.142);
    for (let i = 0; i < 5; i++)
      line(ctx, tone(marks, 1, 0.75), 0.011, [
        [0.108 - i * 0.004, 0.07 + i * 0.035],
        [0.055, 0.082 + i * 0.036],
      ]);
    if (bib) oval(ctx, tone(bib, 1), [-0.012, 0.165], 0.042, 0.085);
    for (const x of [-0.035, 0.025]) {
      limb(ctx, bib ?? fur, 0.036, [
        [x, 0.13],
        [x, 0.022],
      ]);
      oval(ctx, tone(bib ?? fur, 1.1), [x - 0.004, 0.014], 0.026, 0.014);
    }
    for (const side of [-1, 1]) {
      area(ctx, tone(fur, side < 0 ? 1.02 : 0.76), [
        [side * 0.066, 0.315],
        [side * 0.056, 0.402],
        [side * 0.01, 0.352],
      ]);
      area(ctx, '#c98d86', [
        [side * 0.056, 0.33],
        [side * 0.05, 0.38],
        [side * 0.024, 0.352],
      ]);
    }
    oval(ctx, shaded(ctx, fur, [-0.05, 0.35], [0.06, 0.25], 1.18, 0.7), [0, 0.302], 0.071, 0.06);
    for (const x of [-0.02, 0, 0.02])
      line(ctx, tone(marks, 1, 0.8), 0.008, [
        [x, 0.352],
        [x * 0.7, 0.33],
      ]);
    oval(ctx, tone(bib ?? fur, bib ? 1 : 1.22), [0, 0.279], 0.032, 0.022);
    for (const side of [-1, 1]) {
      oval(ctx, '#d8c04a', [side * 0.029, 0.31], 0.0145, 0.0125);
      oval(ctx, '#15110d', [side * 0.029, 0.31], 0.0042, 0.0115);
      oval(ctx, '#ffffff', [side * 0.029 - 0.003, 0.315], 0.0022, 0.0022);
      for (const tilt of [-0.012, 0, 0.012])
        line(ctx, 'rgba(245, 240, 230, 0.7)', 0.0016, [
          [side * 0.022, 0.281 + tilt * 0.4],
          [side * 0.082, 0.284 + tilt],
        ]);
    }
    area(ctx, '#b8635e', [
      [-0.009, 0.292],
      [0.009, 0.292],
      [0, 0.283],
    ]);
    for (const side of [-1, 1])
      line(ctx, '#4a2a26', 0.0024, [
        [0, 0.283],
        [side * 0.004, 0.274],
        [side * 0.013, 0.272],
      ]);
  };
}

function pot(ctx: Ctx, colour: string) {
  vessel(ctx, '#6f5a48', 0, 0, [
    [0.11, 0],
    [0.115, 0.014],
  ]);
  vessel(ctx, colour, 0, 0.012, [
    [0.072, 0],
    [0.096, 0.13],
  ]);
  vessel(ctx, colour, 0, 0.138, [
    [0.104, 0],
    [0.104, 0.034],
  ]);
  oval(ctx, '#2c1d14', [0, 0.172], 0.096, 0.014);
}

const PLANTS: readonly Picture['draw'][] = [
  (ctx) => {
    for (let i = -5; i <= 5; i++) {
      const lean = i * 0.2;
      const reach = 0.36 - Math.abs(i) * 0.014 + (i % 2 ? 0.07 : 0);
      const tip: Spot = [Math.sin(lean) * reach, 0.17 + Math.cos(lean) * reach];
      const bend: Spot = [Math.sin(lean) * reach * 0.62, 0.17 + Math.cos(lean) * reach * 0.68];
      line(ctx, '#35552f', 0.009, [[0, 0.165], bend]);
      const leaf = ctx.createLinearGradient(...bend, ...tip);
      leaf.addColorStop(0, i % 2 ? '#6b9a58' : '#547f48');
      leaf.addColorStop(1, i % 2 ? '#3d6a3a' : '#2f5530');
      oval(ctx, leaf, [(bend[0] + tip[0]) / 2, (bend[1] + tip[1]) / 2], 0.046, reach * 0.24, -lean);
      line(ctx, 'rgba(214, 232, 178, 0.6)', 0.0035, [
        bend,
        [bend[0] + (tip[0] - bend[0]) * 0.9, bend[1] + (tip[1] - bend[1]) * 0.9],
      ]);
    }
    pot(ctx, '#b56a44');
  },
  (ctx) => {
    bouquet(ctx, makeRng(5), [0, 0.17], 0.3, '#c8383f');
    bouquet(ctx, makeRng(8), [0.02, 0.16], 0.2, '#dc6a4f');
    pot(ctx, '#d8cfb8');
  },
  (ctx) => {
    const rng = makeRng(11);
    for (let i = 0; i < 9; i++) {
      const side = i % 2 ? 1 : -1;
      let at: Spot = [side * 0.02 * i * 0.6, 0.18];
      for (let k = 0; k < 7; k++) {
        const to: Spot = [at[0] + side * (0.02 + rng() * 0.022), at[1] + 0.045 - k * 0.018 + rng() * 0.012];
        line(ctx, '#3b5a34', 0.006, [at, to]);
        oval(ctx, tone(k % 2 ? '#5f8f55' : '#7aa566', 0.8 + rng() * 0.4), to, 0.03, 0.022, rng() * 3);
        oval(ctx, 'rgba(230, 240, 200, 0.35)', [to[0] - 0.005, to[1] + 0.005], 0.012, 0.007, rng() * 3);
        at = to;
      }
    }
    pot(ctx, '#4e6a72');
  },
];

function newspaper(ctx: Ctx, [x, y]: Spot) {
  const page = (side: number, lift: number) => {
    area(ctx, shaded(ctx, '#e8e2d2', [x, y + 0.4], [x + side * 0.32, y], 1.04, side < 0 ? 0.94 : 0.76), [
      [x, y],
      [x + side * 0.31, y + lift],
      [x + side * 0.31, y + 0.43 + lift],
      [x, y + 0.44],
    ]);
  };
  page(-1, 0.02);
  page(1, 0.02);
  line(ctx, 'rgba(60, 54, 44, 0.45)', 0.004, [
    [x, y],
    [x, y + 0.44],
  ]);
  write(ctx, 'THE EVENING SLEUTH', [x, y + 0.405], 0.042, '#211d19', 0.52);
  write(ctx, 'FOG SEEN', [x - 0.155, y + 0.335], 0.052, '#17130f', 0.27);
  write(ctx, 'IN A QUEUE', [x - 0.155, y + 0.285], 0.044, '#17130f', 0.27);
  ctx.fillStyle = 'rgba(40, 36, 30, 0.6)';
  for (const column of [-0.285, -0.19, -0.1, 0.03, 0.125, 0.215])
    for (let row = 0; row < 13; row++) {
      const at = y + 0.045 + row * 0.0165;
      if (column > 0 && column < 0.2 && row > 7) continue;
      ctx.fillRect(x + column, at + (column < 0 ? 0 : 0.055), 0.072 - ((row * 7) % 5) * 0.004, 0.0055);
    }
  ctx.fillStyle = '#6d675c';
  ctx.fillRect(x + 0.03, y + 0.235, 0.165, 0.115);
  oval(ctx, '#2f2b27', [x + 0.112, y + 0.282], 0.034, 0.046);
  ctx.fillRect(x + 0.06, y + 0.312, 0.105, 0.01);
}

const wood = (ctx: Ctx, x: number, y: number, w: number, h: number, colour = '#5b3a24') =>
  block(ctx, colour, x, y, w, h);

function armchair(ctx: Ctx, colour: string) {
  ctx.fillStyle = shaded(ctx, colour, [-0.4, 1.1], [0.45, 0.1], 1.16, 0.58);
  ctx.beginPath();
  ctx.moveTo(-0.4, 0.1);
  ctx.lineTo(-0.4, 0.86);
  ctx.quadraticCurveTo(-0.38, 1.12, -0.2, 1.1);
  ctx.quadraticCurveTo(0, 1.17, 0.2, 1.1);
  ctx.quadraticCurveTo(0.38, 1.12, 0.4, 0.86);
  ctx.lineTo(0.4, 0.1);
  ctx.fill();
  for (const x of [-0.18, 0, 0.18])
    for (const y of [0.78, 0.94]) {
      oval(ctx, tone(colour, 0.45), [x + (y > 0.9 ? 0 : 0.09), y], 0.012, 0.012);
      line(ctx, tone(colour, 0.6, 0.5), 0.005, [
        [x + (y > 0.9 ? 0 : 0.09), y],
        [x + (y > 0.9 ? 0.09 : 0), y - 0.14],
      ]);
    }
}

function armrests(ctx: Ctx, colour: string) {
  for (const side of [-1, 1]) {
    ctx.fillStyle = shaded(ctx, colour, [side * 0.42 - 0.1, 0.7], [side * 0.42 + 0.1, 0.1], 1.24, 0.56);
    ctx.beginPath();
    ctx.roundRect(side * 0.42 - 0.095, 0.08, 0.19, 0.62, 0.085);
    ctx.fill();
    line(ctx, tone(colour, 0.5, 0.6), 0.005, [
      [side * 0.42 - 0.07, 0.6],
      [side * 0.42 - 0.07, 0.12],
    ]);
  }
}

function sofaSitter(look: Look, chair: string, holds: 'popcorn' | 'mug'): Picture['draw'] {
  return (ctx) => {
    armchair(ctx, chair);
    torso(ctx, [0, 0.98], look, { broad: 0.21, long: 0.5 });
    face(ctx, [0, 0.98 + NECK - 0.01], look, -0.25);
    for (const side of [-1, 1]) {
      limb(ctx, '#3d4350', 0.17, [
        [side * 0.1, 0.46],
        [side * 0.17, 0.42],
        [side * 0.15, 0.05],
      ]);
    }
    armrests(ctx, chair);
    if (holds === 'popcorn') {
      for (let i = 0; i < 16; i++)
        oval(
          ctx,
          i % 3 ? '#f4e6bb' : '#e2bd62',
          [-0.1 + (i % 8) * 0.0285, 0.66 + Math.floor(i / 8) * 0.022 + ((i * 3) % 4) * 0.005],
          0.02,
          0.018
        );
      vessel(ctx, '#c8423a', 0, 0.55, [
        [0.08, 0],
        [0.13, 0.11],
      ]);
      for (const x of [-0.07, -0.02, 0.03, 0.08])
        area(ctx, 'rgba(246, 238, 220, 0.9)', [
          [x * 0.75, 0.552],
          [x * 0.75 + 0.018, 0.552],
          [x * 1.2 + 0.024, 0.658],
          [x * 1.2, 0.658],
        ]);
      arm(ctx, look, [
        [0.19, 0.86],
        [0.27, 0.64],
        [0.15, 0.6],
      ]);
      arm(ctx, look, [
        [-0.19, 0.86],
        [-0.24, 0.66],
        [-0.08, 0.86],
        [-0.055, 1],
      ]);
      return;
    }
    arm(ctx, look, [
      [0.19, 0.86],
      [0.3, 0.68],
      [0.34, 0.72],
    ]);
    block(ctx, '#23242a', 0.36, 0.72, 0.045, 0.16);
    arm(ctx, look, [
      [-0.19, 0.86],
      [-0.23, 0.64],
      [-0.1, 0.72],
    ]);
    vessel(ctx, '#e6dcc4', -0.045, 0.69, [
      [0.036, 0],
      [0.04, 0.09],
    ]);
  };
}

function pianist(look: Look): Picture['draw'] {
  return (ctx) => {
    wood(ctx, -0.66, 0.42, 0.46, 0.075, '#7a2f2c');
    for (const x of [-0.62, -0.28]) wood(ctx, x, 0, 0.045, 0.43);
    wood(ctx, 0.2, 0, 0.48, 1.22, '#3a231a');
    wood(ctx, 0.15, 1.2, 0.56, 0.05, '#4a2d20');
    for (const y of [0.16, 0.84]) {
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.lineWidth = 0.008;
      ctx.strokeRect(0.27, y, 0.35, 0.28);
    }
    wood(ctx, 0.02, 0.63, 0.24, 0.06, '#3a231a');
    ctx.fillStyle = '#f2ecdc';
    ctx.fillRect(0.02, 0.69, 0.2, 0.026);
    ctx.fillStyle = '#17120f';
    for (let i = 0; i < 9; i++) ctx.fillRect(0.034 + i * 0.022, 0.698, 0.011, 0.02);
    area(ctx, '#efe8d6', [
      [0.17, 0.78],
      [0.22, 0.76],
      [0.22, 1.08],
      [0.17, 1.1],
    ]);
    for (let i = 0; i < 6; i++)
      line(ctx, 'rgba(30, 26, 22, 0.7)', 0.004, [
        [0.176, 0.82 + i * 0.045],
        [0.214, 0.812 + i * 0.045],
      ]);
    bouquet(ctx, makeRng(3), [0.33, 1.33], 0.18, '#d0556f');
    vessel(ctx, '#5c93a0', 0.33, 1.25, [
      [0.036, 0],
      [0.058, 0.07],
      [0.03, 0.12],
    ]);
    wood(ctx, 0.5, 1.25, 0.12, 0.15, '#b08a3e');
    oval(ctx, '#d9c8ad', [0.56, 1.325], 0.036, 0.05);
    limb(ctx, '#2e2c33', 0.16, [
      [-0.42, 0.56],
      [-0.06, 0.57],
      [-0.02, 0.08],
    ]);
    oval(ctx, '#17120f', [0.03, 0.035], 0.1, 0.034);
    torso(ctx, [-0.38, 1.13], look, { broad: 0.17, long: 0.6, turn: 1 });
    profile(ctx, [-0.355, 1.13 + NECK], look);
    arm(ctx, look, [
      [-0.35, 1],
      [-0.2, 0.78],
      [0.02, 0.76],
    ]);
  };
}

function dancers(lead: Look, partner: Look): Picture['draw'] {
  return (ctx) => {
    standing(ctx, lead, { collar: [-0.2, 1.5], turn: 0.75, trousers: '#2b2f3c' });
    arm(ctx, lead, [
      [-0.05, 1.4],
      [0.22, 1.34],
      [0.42, 1.56],
    ]);
    standing(ctx, partner, { collar: [0.16, 1.38], turn: -0.75, broad: 0.175 });
    arm(
      ctx,
      partner,
      [
        [0.3, 1.28],
        [0.4, 1.36],
        [0.44, 1.52],
      ],
      0,
      0.074
    );
    arm(
      ctx,
      partner,
      [
        [0.03, 1.28],
        [-0.08, 1.2],
        [-0.2, 1.34],
      ],
      0,
      0.074
    );
    hand(ctx, lead.skin, [0.1, 1.02], 0.2);
  };
}

function lookout(look: Look, tool: 'glasses' | 'telescope'): Picture['draw'] {
  return (ctx) => {
    standing(ctx, look, { collar: [-0.02, 1.44], turn: tool === 'glasses' ? 0 : 0.6, broad: 0.23 });
    if (tool === 'glasses') {
      for (const side of [-1, 1]) {
        block(ctx, '#23252b', -0.02 + side * 0.034 - 0.024, 1.585, 0.048, 0.088);
        oval(ctx, '#0f1115', [-0.02 + side * 0.034, 1.628], 0.032, 0.032);
        oval(ctx, '#5c7f96', [-0.02 + side * 0.034, 1.628], 0.024, 0.024);
        oval(ctx, 'rgba(255, 255, 255, 0.65)', [-0.028 + side * 0.034, 1.637], 0.007, 0.007);
        arm(
          ctx,
          look,
          [
            [-0.02 + side * 0.2, 1.32],
            [-0.02 + side * 0.28, 1.1],
            [-0.02 + side * 0.105, 1.52],
          ],
          side * 0.4
        );
      }
      return;
    }
    limb(ctx, '#a87c36', 0.042, [
      [0.06, 1.635],
      [0.24, 1.655],
    ]);
    limb(ctx, '#8a6428', 0.056, [
      [0.24, 1.655],
      [0.42, 1.675],
    ]);
    limb(ctx, '#d6ab54', 0.07, [
      [0.415, 1.674],
      [0.428, 1.6755],
    ]);
    arm(
      ctx,
      look,
      [
        [0.15, 1.32],
        [0.36, 1.32],
        [0.3, 1.56],
      ],
      0.4
    );
    arm(
      ctx,
      look,
      [
        [-0.2, 1.3],
        [-0.2, 1.1],
        [0.03, 1.5],
      ],
      0.3
    );
  };
}

type Glass = 'cup' | 'pint' | 'wine';

function tumbler(ctx: Ctx, glass: Glass, [x, y]: Spot) {
  if (glass === 'cup') {
    line(ctx, '#e6dfcf', 0.011, [
      [x + 0.036, y + 0.066],
      [x + 0.068, y + 0.056],
      [x + 0.034, y + 0.026],
    ]);
    vessel(ctx, '#efe8d8', x, y, [
      [0.026, 0],
      [0.044, 0.084],
    ]);
    oval(ctx, '#4a2a18', [x, y + 0.082], 0.038, 0.009);
    return;
  }
  if (glass === 'pint') {
    vessel(ctx, '#c47f1e', x, y, [
      [0.03, 0],
      [0.045, 0.12],
    ]);
    vessel(ctx, '#f3ead2', x, y + 0.118, [
      [0.045, 0],
      [0.047, 0.026],
    ]);
    return;
  }
  line(ctx, 'rgba(226, 234, 236, 0.9)', 0.007, [
    [x, y],
    [x, y + 0.07],
  ]);
  oval(ctx, 'rgba(226, 234, 236, 0.9)', [x, y], 0.032, 0.006);
  vessel(ctx, '#7a1f2c', x, y + 0.07, [
    [0.012, 0],
    [0.036, 0.034],
    [0.036, 0.064],
  ]);
  ctx.strokeStyle = 'rgba(236, 242, 244, 0.7)';
  ctx.lineWidth = 0.004;
  ctx.beginPath();
  ctx.ellipse(x, y + 0.158, 0.032, 0.007, 0, 0, Math.PI * 2);
  ctx.stroke();
}

export function tableForTwo(left: Look, right: Look, glass: Glass): Picture['draw'] {
  return (ctx) => {
    standing(ctx, left, { collar: [-0.37, 1.46], turn: 0.6 });
    standing(ctx, right, { collar: [0.37, 1.37], turn: -0.95, broad: 0.19 });
    line(ctx, '#2b1d15', 0.05, [
      [0, 0.02],
      [0, 1],
    ]);
    oval(ctx, '#2b1d15', [0, 0.02], 0.2, 0.03);
    oval(ctx, '#3c2617', [0, 1.012], 0.33, 0.036);
    oval(ctx, '#7a5232', [0, 1.028], 0.325, 0.034);
    line(ctx, 'rgba(255, 226, 176, 0.5)', 0.006, [
      [-0.26, 1.038],
      [0.1, 1.052],
    ]);
    if (glass === 'cup') {
      oval(ctx, '#ded5c2', [0, 1.045], 0.085, 0.014);
      for (const x of [-0.035, 0.03]) oval(ctx, '#b8783a', [x, 1.064], 0.036, 0.024);
    } else {
      vessel(ctx, '#7c2430', 0.02, 1.04, [
        [0.024, 0],
        [0.038, 0.05],
      ]);
      oval(ctx, '#ffd98a', [0.02, 1.108], 0.01, 0.02);
    }
    arm(ctx, right, [
      [0.22, 1.27],
      [0.24, 1.09],
      [0.12, 1.08],
    ]);
    tumbler(ctx, glass, [0.09, 1.05]);
    arm(
      ctx,
      left,
      [
        [-0.2, 1.36],
        [-0.12, 1.14],
        [-0.13, 1.36],
      ],
      -0.9
    );
    tumbler(ctx, glass, [-0.075, 1.37]);
  };
}

const [NAVY, WINE, JUMPER, NURSE, RUST, BEARD, CURLS, HATTED, GREY, BERET, CAPPED, REDHEAD] = CROWD;

export const GUESTS: Record<Guest, readonly Pose[]> = {
  cat: (
    [
      ['#c9793a', '#8f4a1c', '#f0e4d0'],
      ['#2a2729', '#1a1819', '#f1ece2'],
      ['#8d8a86', '#54514e', undefined],
    ] as const
  ).map(([fur, marks, bib]) => ({
    wide: 0.56,
    tall: 0.44,
    scale: SMALL,
    back: 0.07,
    onSill: true,
    draw: cat(fur, marks, bib),
  })),
  plant: PLANTS.map((draw) => ({ wide: 0.86, tall: 0.66, scale: 300, back: 0.09, onSill: true, draw })),
  reader: [
    {
      wide: 0.96,
      tall: 1.86,
      scale: PEOPLE,
      back: 0.75,
      lettered: true,
      draw: (ctx) => {
        standing(ctx, JUMPER, { collar: [0, 1.44], turn: 0.1 });
        for (const side of [-1, 1])
          limb(ctx, JUMPER.cloth, 0.094, [
            [side * 0.2, 1.33],
            [side * 0.35, 1.06],
            [side * 0.3, 1.06],
          ]);
        newspaper(ctx, [0, 1.02]);
        for (const side of [-1, 1]) hand(ctx, JUMPER.skin, [side * 0.305, 1.1], side > 0 ? 2.5 : 0.6);
      },
    },
    {
      wide: 0.96,
      tall: 1.8,
      scale: PEOPLE,
      back: 0.7,
      draw: (ctx) => {
        for (const y of [0, 0.4, 0.8]) {
          wood(ctx, 0.16, y, 0.3, 0.03);
          spines(ctx, makeRng(9 + y * 10), 0.17, 0.46, y + 0.03, 0.31);
        }
        wood(ctx, 0.14, 1.18, 0.34, 0.035);
        vessel(ctx, '#b56a44', 0.33, 1.215, [
          [0.04, 0],
          [0.055, 0.08],
        ]);
        bouquet(ctx, makeRng(6), [0.33, 1.29], 0.16, '#e0b04a');
        standing(ctx, NURSE, { collar: [-0.16, 1.4], turn: 0.95, broad: 0.18 });
        area(ctx, shaded(ctx, '#7d2f34', [0.02, 1.3], [0.16, 1.1]), [
          [0, 1.12],
          [0.15, 1.18],
          [0.13, 1.36],
          [-0.02, 1.3],
        ]);
        area(ctx, '#efe7d6', [
          [0, 1.13],
          [0.012, 1.31],
          [-0.03, 1.318],
          [-0.036, 1.14],
        ]);
        arm(
          ctx,
          NURSE,
          [
            [-0.13, 1.28],
            [-0.06, 1.05],
            [0.02, 1.14],
          ],
          0.6,
          0.08
        );
      },
    },
  ],
  pianist: [
    { wide: 1.5, tall: 1.66, scale: PEOPLE, back: 0.85, draw: pianist(WINE) },
    { wide: 1.5, tall: 1.66, scale: PEOPLE, back: 0.85, draw: pianist(GREY) },
  ],
  dancers: [
    { wide: 1.2, tall: 1.86, scale: PEOPLE, back: 0.95, draw: dancers(NAVY, RUST) },
    {
      wide: 1.2,
      tall: 1.86,
      scale: PEOPLE,
      back: 0.95,
      draw: dancers(CURLS, { ...REDHEAD, garment: 'dress', cloth: '#2f6b5e', scarf: undefined, accent: '#e6d3ae' }),
    },
  ],
  telly: [
    { wide: 1.08, tall: 1.36, scale: PEOPLE, back: 0.9, blue: true, draw: sofaSitter(CURLS, '#6e4a3a', 'popcorn') },
    { wide: 1.08, tall: 1.36, scale: PEOPLE, back: 0.9, blue: true, draw: sofaSitter(NURSE, '#4b5b4a', 'mug') },
  ],
  lookout: [
    { wide: 0.9, tall: 1.9, scale: PEOPLE, back: 0.55, draw: lookout(HATTED, 'glasses') },
    { wide: 0.98, tall: 1.9, scale: PEOPLE, back: 0.55, draw: lookout(CAPPED, 'telescope') },
  ],
  drinkers: [
    { wide: 1.24, tall: 1.86, scale: PEOPLE, back: 0.8, draw: tableForTwo(BEARD, CURLS, 'pint') },
    { wide: 1.24, tall: 1.86, scale: PEOPLE, back: 0.8, draw: tableForTwo(BERET, GREY, 'wine') },
  ],
  coffee: [
    { wide: 1.24, tall: 1.86, scale: PEOPLE, back: 0.8, draw: tableForTwo(NAVY, WINE, 'cup') },
    { wide: 1.24, tall: 1.86, scale: PEOPLE, back: 0.8, draw: tableForTwo(JUMPER, NURSE, 'cup') },
  ],
};

const NAMES = Object.keys(GUESTS) as Guest[];
export const POSES: readonly Pose[] = NAMES.flatMap((name) => GUESTS[name]);

export function guestNumber(guest: Guest | undefined, luck = 0): number {
  if (!guest) return 0;
  const own = GUESTS[guest];
  return POSES.indexOf(own[Math.floor(luck * own.length) % own.length]) + 1;
}
