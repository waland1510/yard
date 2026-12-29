import type { Ctx } from './street-atlas';

export type Spot = readonly [x: number, y: number];

export type HairCut = 'crop' | 'parted' | 'bob' | 'long' | 'bun' | 'curls' | 'bald';
export type Garment = 'jacket' | 'coat' | 'jumper' | 'blouse' | 'dress' | 'apron';
export type Headgear = 'trilby' | 'flatcap' | 'beanie' | 'beret';

export interface Look {
  skin: string;
  hair: string;
  cut: HairCut;
  garment: Garment;
  cloth: string;
  under: string;
  accent?: string;
  hat?: readonly [kind: Headgear, colour: string];
  glasses?: boolean;
  beard?: boolean;
  scarf?: string;
}

export const NECK = 0.165;

const channel = (hex: string, at: number) => Number.parseInt(hex.slice(at, at + 2), 16);

export function tone(hex: string, by: number, alpha = 1): string {
  const lift = Math.max(0, by - 1);
  const mixed = [1, 3, 5].map((at) => {
    const value = channel(hex, at) * Math.min(by, 1);
    return Math.round(value + (255 - value) * Math.min(1, lift));
  });
  return `rgba(${mixed.join(', ')}, ${alpha})`;
}

export function oval(ctx: Ctx, fill: string | CanvasGradient, [x, y]: Spot, rx: number, ry: number, turn = 0): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  ctx.fill();
}

export function area(ctx: Ctx, fill: string | CanvasGradient, points: readonly Spot[]): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
}

export function line(ctx: Ctx, ink: string | CanvasGradient, width: number, points: readonly Spot[]): void {
  ctx.strokeStyle = ink;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.stroke();
}

export function shaded(ctx: Ctx, colour: string, from: Spot, to: Spot, light = 1.16, dark = 0.62): CanvasGradient {
  const made = ctx.createLinearGradient(...from, ...to);
  made.addColorStop(0, tone(colour, light));
  made.addColorStop(0.45, tone(colour, 1));
  made.addColorStop(1, tone(colour, dark));
  return made;
}

export function limb(ctx: Ctx, colour: string, width: number, points: readonly Spot[]): void {
  line(ctx, tone(colour, 0.62), width, points);
  line(
    ctx,
    tone(colour, 1),
    width * 0.72,
    points.map(([x, y]) => [x - width * 0.09, y + width * 0.1])
  );
  line(
    ctx,
    tone(colour, 1.16, 0.55),
    width * 0.22,
    points.map(([x, y]) => [x - width * 0.18, y + width * 0.2])
  );
}

export function hand(ctx: Ctx, skin: string, [x, y]: Spot, turn = 0, size = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(size, size);
  oval(ctx, tone(skin, 0.8), [0, 0], 0.045, 0.036);
  oval(ctx, tone(skin, 1.04), [-0.004, 0.005], 0.038, 0.029);
  for (let i = 0; i < 4; i++) {
    const at = -0.021 + i * 0.014;
    line(ctx, tone(skin, 0.98), 0.0125, [
      [0.026, at],
      [0.062 - Math.abs(i - 1.4) * 0.005, at * 0.92],
    ]);
    if (i)
      line(ctx, tone(skin, 0.6), 0.0022, [
        [0.028, at - 0.007],
        [0.06, at * 0.92 - 0.007],
      ]);
  }
  line(ctx, tone(skin, 1.02), 0.014, [
    [-0.002, 0.026],
    [0.026, 0.043],
  ]);
  ctx.restore();
}

function strands(ctx: Ctx, hair: string, lines: readonly (readonly Spot[])[]) {
  for (const [i, points] of lines.entries()) line(ctx, tone(hair, i % 2 ? 0.7 : 1.24, 0.6), 0.004, points);
}

function curls(ctx: Ctx, hair: string, from: number, to: number, radius: number) {
  const count = Math.round((to - from) / 0.34);
  for (let ring = 0; ring < 2; ring++)
    for (let i = 0; i <= count; i++) {
      const turn = from + ((to - from) * i) / count;
      if (ring && Math.sin(turn) < 0.55 && to - from < 5) continue;
      const out = radius - ring * 0.034;
      const at: Spot = [Math.cos(turn) * out, Math.sin(turn) * out * 1.12 + 0.014];
      oval(ctx, tone(hair, 0.72), at, 0.032, 0.032);
      oval(ctx, tone(hair, 1.12), [at[0] - 0.006, at[1] + 0.008], 0.02, 0.02);
    }
}

function headgear(ctx: Ctx, [kind, colour]: readonly [Headgear, string], ahead: number) {
  const felt = shaded(ctx, colour, [-0.1, 0.2], [0.11, 0.06], 1.22, 0.55);
  ctx.fillStyle = felt;
  if (kind === 'trilby') {
    ctx.beginPath();
    ctx.moveTo(-0.086, 0.075);
    ctx.bezierCurveTo(-0.09, 0.16, -0.075, 0.21, -0.04, 0.205);
    ctx.quadraticCurveTo(0, 0.18, 0.04, 0.205);
    ctx.bezierCurveTo(0.075, 0.21, 0.09, 0.16, 0.086, 0.075);
    ctx.fill();
    area(ctx, tone(colour, 0.38), [
      [-0.088, 0.078],
      [0.088, 0.078],
      [0.0885, 0.108],
      [-0.0885, 0.108],
    ]);
    oval(ctx, tone(colour, 0.5), [ahead * 0.02, 0.074], 0.146, 0.026);
    oval(ctx, tone(colour, 1.1), [ahead * 0.02, 0.081], 0.143, 0.02);
    ctx.fillStyle = felt;
    ctx.fillRect(-0.082, 0.082, 0.164, 0.01);
    return;
  }
  if (kind === 'flatcap') {
    ctx.beginPath();
    ctx.moveTo(-0.094, 0.062);
    ctx.bezierCurveTo(-0.108, 0.13, -0.05, 0.166, 0.01, 0.16);
    ctx.bezierCurveTo(0.07, 0.155, 0.105, 0.11, 0.1 + ahead * 0.03, 0.07);
    ctx.closePath();
    ctx.fill();
    oval(ctx, tone(colour, 0.55), [ahead * 0.045, 0.066], 0.09, 0.018);
    line(ctx, tone(colour, 0.6, 0.7), 0.004, [
      [-0.03, 0.156],
      [ahead * 0.03, 0.075],
    ]);
    return;
  }
  if (kind === 'beret') {
    ctx.beginPath();
    ctx.ellipse(-0.012, 0.115, 0.115, 0.05, 0.16, 0, Math.PI * 2);
    ctx.fill();
    oval(ctx, tone(colour, 0.5), [0, 0.078], 0.084, 0.014);
    line(ctx, tone(colour, 0.7), 0.008, [
      [-0.03, 0.16],
      [-0.034, 0.178],
    ]);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(-0.088, 0.05);
  ctx.bezierCurveTo(-0.1, 0.15, -0.05, 0.185, 0, 0.185);
  ctx.bezierCurveTo(0.05, 0.185, 0.1, 0.15, 0.088, 0.05);
  ctx.fill();
  area(ctx, tone(colour, 0.78), [
    [-0.091, 0.044],
    [0.091, 0.044],
    [0.09, 0.082],
    [-0.09, 0.082],
  ]);
  for (let i = -5; i <= 5; i++)
    line(ctx, tone(colour, 0.5, 0.6), 0.003, [
      [i * 0.016, 0.046],
      [i * 0.0156, 0.08],
    ]);
  oval(ctx, tone(colour, 1.25), [0, 0.192], 0.026, 0.024);
}

function throat(ctx: Ctx, skin: string) {
  ctx.fillStyle = shaded(ctx, skin, [-0.05, -0.09], [0.05, -0.15], 0.88, 0.5);
  ctx.beginPath();
  ctx.moveTo(-0.044, -0.06);
  ctx.quadraticCurveTo(-0.04, 0.045 - NECK, -0.054, 0.014 - NECK);
  ctx.quadraticCurveTo(0, -0.03 - NECK, 0.054, 0.014 - NECK);
  ctx.quadraticCurveTo(0.04, 0.045 - NECK, 0.044, -0.06);
  ctx.fill();
}

const SHIRTED: ReadonlySet<Garment> = new Set(['jacket', 'coat', 'apron']);

function collar(ctx: Ctx, { garment, cloth, under }: Look, c: number) {
  if (garment === 'jumper')
    line(ctx, tone(cloth, 0.78), 0.022, [
      [-0.058, 0.02 - NECK],
      [c * 0.6 - 0.024, -0.012 - NECK],
      [c * 0.6 + 0.024, -0.012 - NECK],
      [0.058, 0.02 - NECK],
    ]);
  if (!SHIRTED.has(garment)) return;
  for (const side of [-1, 1])
    area(ctx, tone(under, side < 0 ? 1.1 : 0.84), [
      [c + side * 0.006, -0.006 - NECK],
      [side * 0.05 + c * 0.4, 0.046 - NECK],
      [side * 0.068 + c * 0.4, 0.022 - NECK],
      [c + side * 0.05, -0.046 - NECK],
    ]);
}

export function face(ctx: Ctx, at: Spot, look: Look, turn = 0): void {
  const { skin, hair, cut } = look;
  const t = Math.abs(turn);
  ctx.save();
  ctx.translate(...at);
  if (turn < 0) ctx.scale(-1, 1);
  if (cut === 'long' || cut === 'bob') {
    const drop = cut === 'long' ? -0.27 : -0.125;
    ctx.fillStyle = tone(hair, 0.6);
    ctx.beginPath();
    ctx.moveTo(-0.098, 0.04);
    ctx.bezierCurveTo(-0.125, -0.05, -0.12, drop * 0.7, -0.1, drop);
    ctx.lineTo(0.09, drop);
    ctx.bezierCurveTo(0.11, drop * 0.7, 0.115, -0.05, 0.092, 0.04);
    ctx.fill();
  }
  if (cut === 'bun') oval(ctx, shaded(ctx, hair, [-0.05, 0.19], [0.03, 0.12]), [-0.02, 0.158], 0.044, 0.038);
  throat(ctx, skin);
  collar(ctx, look, t * 0.05);
  const c = t * 0.03;
  for (const side of t < 0.45 ? [-1, 1] : [-1]) {
    const x = side * 0.077 * (side < 0 ? 1 - t * 0.35 : 1);
    oval(ctx, tone(skin, 0.74), [x, -0.004], 0.014, 0.027);
    oval(ctx, tone(skin, 0.95), [x + side * 0.002, 0], 0.008, 0.018);
  }
  const flesh = ctx.createRadialGradient(c - 0.02, 0.025, 0.012, c - 0.008, 0, 0.125);
  flesh.addColorStop(0, tone(skin, 1.17));
  flesh.addColorStop(0.5, tone(skin, 1));
  flesh.addColorStop(1, tone(skin, 0.6));
  ctx.fillStyle = flesh;
  ctx.beginPath();
  ctx.moveTo(-0.078, 0.03);
  ctx.bezierCurveTo(-0.082, 0.09, -0.045, 0.122, 0, 0.122);
  ctx.bezierCurveTo(0.045, 0.122, 0.082, 0.09, 0.078, 0.03);
  ctx.bezierCurveTo(0.077, -0.03, 0.064, -0.08, 0.029 + c * 0.35, -0.107);
  ctx.quadraticCurveTo(c * 0.6, -0.124, -0.029 + c * 0.6, -0.107);
  ctx.bezierCurveTo(-0.062 + c * 0.3, -0.08, -0.076, -0.03, -0.078, 0.03);
  ctx.fill();
  for (const side of [-1, 1]) oval(ctx, 'rgba(196, 84, 62, 0.11)', [c + side * 0.043, -0.03], 0.02, 0.015);

  if (look.beard) {
    ctx.fillStyle = tone(hair, 0.92, 0.9);
    ctx.beginPath();
    ctx.moveTo(-0.077, 0);
    ctx.bezierCurveTo(-0.076, -0.05, -0.062, -0.1, c * 0.6, -0.135);
    ctx.bezierCurveTo(0.064, -0.1, 0.076, -0.05, 0.077, 0);
    ctx.quadraticCurveTo(0.055 + c * 0.4, -0.046, c + 0.026, -0.044);
    ctx.quadraticCurveTo(c, -0.036, c - 0.026, -0.044);
    ctx.quadraticCurveTo(-0.055 + c, -0.046, -0.077, 0);
    ctx.fill();
  }
  const gap = 0.031 * (1 - t * 0.16);
  for (const side of [-1, 1]) {
    const x = c + side * gap * (side > 0 ? 1 - t * 0.2 : 1);
    oval(ctx, tone(skin, 0.7, 0.55), [x, 0.012], 0.019, 0.013);
    oval(ctx, '#efe9e0', [x, 0.009], 0.0122, 0.0068);
    oval(ctx, '#33241c', [x + t * 0.004, 0.009], 0.0062, 0.0066);
    oval(ctx, '#ffffff', [x + t * 0.004 - 0.002, 0.0115], 0.0015, 0.0015);
    line(ctx, tone(skin, 0.34), 0.0034, [
      [x - 0.013, 0.0125],
      [x, 0.0162],
      [x + 0.013, 0.012],
    ]);
    line(ctx, tone(hair, 0.72, 0.9), 0.0062, [
      [x - 0.014, 0.03 + (side < 0 ? -0.003 : 0.002)],
      [x, 0.034],
      [x + 0.014, 0.03 + (side < 0 ? 0.002 : -0.003)],
    ]);
  }
  line(ctx, tone(skin, 0.66, 0.75), 0.0062, [
    [c + 0.006 + t * 0.004, 0.016],
    [c + 0.013 + t * 0.008, -0.022],
    [c + 0.004, -0.029],
  ]);
  line(ctx, tone(skin, 1.3, 0.6), 0.006, [
    [c, 0.012],
    [c + 0.002 + t * 0.006, -0.018],
  ]);
  for (const side of [-1, 1]) oval(ctx, tone(skin, 0.42), [c + side * 0.0075 + 0.002, -0.0305], 0.0032, 0.0022);
  line(ctx, '#7d3a34', 0.0045, [
    [c - 0.022, -0.0605],
    [c, -0.0585],
    [c + 0.021, -0.0605],
  ]);
  line(ctx, 'rgba(186, 92, 82, 0.8)', 0.0065, [
    [c - 0.014, -0.0672],
    [c + 0.013, -0.0672],
  ]);
  line(ctx, tone(skin, 0.68, 0.6), 0.004, [
    [c - 0.011, -0.08],
    [c + 0.011, -0.08],
  ]);

  if (cut === 'bald') {
    for (const side of [-1, 1]) oval(ctx, tone(hair, 0.9, 0.8), [side * 0.075, 0.025], 0.012, 0.032);
    oval(ctx, 'rgba(255, 255, 255, 0.28)', [-0.025, 0.092], 0.026, 0.011, 0.3);
  } else if (cut === 'curls') curls(ctx, hair, -0.35, Math.PI + 0.35, 0.095);
  else {
    ctx.fillStyle = shaded(ctx, hair, [-0.07, 0.15], [0.08, 0], 1.18, 0.62);
    ctx.beginPath();
    const side = cut === 'long' || cut === 'bob' ? -0.1 : -0.012;
    ctx.moveTo(-0.088, side);
    ctx.bezierCurveTo(-0.106, 0.09, -0.06, 0.15, 0, 0.149);
    ctx.bezierCurveTo(0.062, 0.15, 0.104, 0.09, 0.088, side);
    ctx.quadraticCurveTo(0.074, 0.03, 0.07, 0.055);
    if (cut === 'parted' || cut === 'bun') {
      ctx.quadraticCurveTo(0.03, 0.078, -0.028, 0.098);
      ctx.quadraticCurveTo(-0.062, 0.076, -0.07, 0.048);
    } else {
      ctx.quadraticCurveTo(0.036, 0.078 - (cut === 'bob' ? 0.018 : 0), 0.002, 0.07 - (cut === 'bob' ? 0.014 : 0));
      ctx.quadraticCurveTo(-0.05, 0.074, -0.07, 0.052);
    }
    ctx.quadraticCurveTo(-0.074, 0.03, -0.088, side);
    ctx.fill();
    strands(ctx, hair, [
      [
        [-0.028, 0.1],
        [-0.055, 0.112],
        [-0.082, 0.06],
      ],
      [
        [-0.02, 0.104],
        [0.03, 0.118],
        [0.074, 0.074],
      ],
      [
        [-0.016, 0.112],
        [0.034, 0.132],
        [0.084, 0.07],
      ],
      [
        [-0.03, 0.112],
        [-0.062, 0.12],
        [-0.092, 0.05],
      ],
    ]);
  }
  if (look.glasses) {
    ctx.strokeStyle = '#241c18';
    ctx.lineWidth = 0.004;
    for (const side of [-1, 1]) {
      ctx.fillStyle = 'rgba(214, 230, 240, 0.22)';
      ctx.beginPath();
      ctx.ellipse(c + side * gap, 0.007, 0.0205, 0.0175, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    line(ctx, '#241c18', 0.004, [
      [c - 0.011, 0.01],
      [c + 0.011, 0.01],
    ]);
    line(ctx, '#241c18', 0.0035, [
      [c - gap - 0.02, 0.01],
      [-0.074, 0.013],
    ]);
  }
  if (look.hat) headgear(ctx, look.hat, t);
  ctx.restore();
}

export function profile(ctx: Ctx, at: Spot, look: Look, way: 1 | -1 = 1): void {
  const { skin, hair, cut } = look;
  ctx.save();
  ctx.translate(...at);
  ctx.scale(way, 1);
  if (cut === 'long') oval(ctx, tone(hair, 0.66), [-0.062, -0.08], 0.058, 0.16, 0.08);
  if (cut === 'bun') oval(ctx, shaded(ctx, hair, [-0.15, 0.1], [-0.08, 0]), [-0.112, 0.05], 0.04, 0.038);
  area(ctx, shaded(ctx, skin, [-0.05, -0.1], [0.05, -0.15], 0.84, 0.52), [
    [-0.058, -0.03],
    [0.036, -0.08],
    [0.03, -0.008 - NECK],
    [-0.066, 0.012 - NECK],
  ]);
  if (look.garment === 'jumper' || SHIRTED.has(look.garment))
    area(ctx, tone(look.garment === 'jumper' ? look.cloth : look.under, look.garment === 'jumper' ? 0.8 : 0.94), [
      [-0.074, 0.056 - NECK],
      [0.036, 0.026 - NECK],
      [0.046, -0.014 - NECK],
      [-0.08, 0.004 - NECK],
    ]);
  const flesh = ctx.createRadialGradient(0.04, 0.03, 0.01, 0.01, 0, 0.13);
  flesh.addColorStop(0, tone(skin, 1.14));
  flesh.addColorStop(0.55, tone(skin, 0.98));
  flesh.addColorStop(1, tone(skin, 0.6));
  ctx.fillStyle = flesh;
  ctx.beginPath();
  ctx.moveTo(-0.055, -0.06);
  ctx.bezierCurveTo(-0.118, 0, -0.106, 0.122, -0.01, 0.122);
  ctx.bezierCurveTo(0.05, 0.122, 0.078, 0.09, 0.079, 0.045);
  ctx.lineTo(0.0765, 0.026);
  ctx.quadraticCurveTo(0.086, 0.004, 0.102, -0.02);
  ctx.quadraticCurveTo(0.1, -0.033, 0.082, -0.035);
  ctx.lineTo(0.0865, -0.049);
  ctx.lineTo(0.079, -0.056);
  ctx.lineTo(0.0835, -0.068);
  ctx.quadraticCurveTo(0.072, -0.078, 0.076, -0.094);
  ctx.quadraticCurveTo(0.066, -0.12, 0.034, -0.112);
  ctx.quadraticCurveTo(-0.012, -0.096, -0.028, -0.066);
  ctx.fill();
  oval(ctx, 'rgba(196, 84, 62, 0.11)', [0.046, -0.03], 0.02, 0.016);
  if (look.beard) {
    ctx.fillStyle = tone(hair, 0.9, 0.92);
    ctx.beginPath();
    ctx.moveTo(-0.012, 0.01);
    ctx.quadraticCurveTo(0.02, -0.05, 0.083, -0.043);
    ctx.lineTo(0.08, -0.056);
    ctx.quadraticCurveTo(0.1, -0.1, 0.066, -0.136);
    ctx.quadraticCurveTo(0, -0.125, -0.026, -0.06);
    ctx.fill();
  }
  oval(ctx, tone(skin, 0.72), [-0.018, -0.006], 0.0155, 0.027, -0.15);
  oval(ctx, tone(skin, 0.98), [-0.017, -0.002], 0.009, 0.018, -0.15);
  oval(ctx, '#efe9e0', [0.0585, 0.01], 0.009, 0.0062);
  oval(ctx, '#2f211a', [0.0625, 0.01], 0.0046, 0.0062);
  line(ctx, tone(skin, 0.34), 0.0034, [
    [0.048, 0.013],
    [0.059, 0.0165],
    [0.069, 0.013],
  ]);
  line(ctx, tone(hair, 0.72, 0.9), 0.006, [
    [0.045, 0.032],
    [0.06, 0.036],
    [0.074, 0.031],
  ]);
  line(ctx, '#7d3a34', 0.0045, [
    [0.081, -0.057],
    [0.06, -0.059],
  ]);
  if (cut === 'bald') oval(ctx, tone(hair, 0.9, 0.85), [-0.074, 0], 0.032, 0.046);
  else if (cut === 'curls') {
    ctx.save();
    ctx.translate(-0.024, 0);
    curls(ctx, hair, 0.6, Math.PI + 1.1, 0.088);
    oval(ctx, tone(hair, 0.86), [-0.02, 0.07], 0.07, 0.062);
    ctx.restore();
  } else {
    ctx.fillStyle = shaded(ctx, hair, [0, 0.15], [-0.08, -0.06], 1.16, 0.6);
    ctx.beginPath();
    ctx.moveTo(0.08, 0.055);
    ctx.bezierCurveTo(0.084, 0.13, 0.03, 0.15, -0.02, 0.148);
    ctx.bezierCurveTo(-0.13, 0.142, -0.135, 0.02, -0.092, cut === 'bob' ? -0.125 : -0.075);
    ctx.quadraticCurveTo(
      -0.06,
      cut === 'bob' ? -0.14 : -0.085,
      cut === 'bob' ? 0.012 : -0.045,
      cut === 'bob' ? -0.1 : -0.04
    );
    ctx.quadraticCurveTo(-0.03, 0.02, 0.012, 0.03);
    ctx.quadraticCurveTo(0.03, 0.074, 0.08, 0.055);
    ctx.fill();
    strands(ctx, hair, [
      [
        [0.066, 0.08],
        [0, 0.128],
        [-0.09, 0.07],
      ],
      [
        [0.056, 0.07],
        [-0.01, 0.106],
        [-0.082, 0.03],
      ],
      [
        [0.03, 0.062],
        [-0.03, 0.076],
        [-0.078, -0.03],
      ],
    ]);
  }
  if (look.glasses) {
    ctx.strokeStyle = '#241c18';
    ctx.lineWidth = 0.004;
    ctx.beginPath();
    ctx.ellipse(0.064, 0.007, 0.013, 0.0175, 0, 0, Math.PI * 2);
    ctx.stroke();
    line(ctx, '#241c18', 0.0038, [
      [0.052, 0.01],
      [-0.012, 0.01],
    ]);
  }
  if (look.hat) headgear(ctx, look.hat, 1);
  ctx.restore();
}

export function nape(ctx: Ctx, at: Spot, look: Look): void {
  const { skin, hair, cut } = look;
  ctx.save();
  ctx.translate(...at);
  throat(ctx, skin);
  for (const side of [-1, 1]) oval(ctx, tone(skin, side < 0 ? 0.94 : 0.7), [side * 0.08, -0.004], 0.014, 0.027);
  oval(ctx, shaded(ctx, skin, [-0.06, 0.08], [0.07, -0.08], 1.04, 0.58), [0, 0.006], 0.079, 0.116);
  if (cut === 'bald') {
    ctx.fillStyle = tone(hair, 0.8, 0.85);
    ctx.beginPath();
    ctx.ellipse(0, -0.024, 0.082, 0.062, 0, Math.PI, 0);
    ctx.fill();
    oval(ctx, 'rgba(255, 255, 255, 0.2)', [-0.02, 0.09], 0.026, 0.012, 0.2);
  } else if (cut === 'curls') {
    oval(ctx, tone(hair, 0.8), [0, 0.03], 0.09, 0.1);
    curls(ctx, hair, 0, Math.PI * 2, 0.088);
    curls(ctx, hair, 0.3, Math.PI * 2 + 0.3, 0.05);
  } else {
    const drop = { long: -0.29, bob: -0.12, crop: -0.062, parted: -0.068, bun: -0.05 }[cut];
    ctx.fillStyle = shaded(ctx, hair, [-0.08, 0.12], [0.08, -0.06], 1.16, 0.58);
    ctx.beginPath();
    ctx.moveTo(-0.066, drop);
    ctx.bezierCurveTo(-0.112, drop * 0.4, -0.108, 0.148, 0, 0.148);
    ctx.bezierCurveTo(0.108, 0.148, 0.112, drop * 0.4, 0.066, drop);
    ctx.quadraticCurveTo(0, drop - 0.018, -0.066, drop);
    ctx.fill();
    strands(
      ctx,
      hair,
      [-0.066, -0.044, -0.022, 0, 0.024, 0.046, 0.068].map((x) => [
        [x * 0.25, 0.132],
        [x * 1.15, 0.04],
        [x * 0.92, drop + 0.008],
      ])
    );
    if (cut === 'bun') oval(ctx, shaded(ctx, hair, [-0.04, 0.1], [0.04, 0.02], 1.3, 0.55), [0, 0.066], 0.048, 0.043);
  }
  if (look.hat) headgear(ctx, look.hat, 0);
  ctx.restore();
}

function outline(ctx: Ctx, broad: number, long: number, waist: number) {
  ctx.beginPath();
  ctx.moveTo(-broad * waist, -long);
  ctx.bezierCurveTo(-broad * 0.96, -long * 0.6, -broad * 1.14, -0.13, -broad * 0.84, -0.055);
  ctx.quadraticCurveTo(-broad * 0.5, -0.012, -0.058, 0.016);
  ctx.lineTo(0.058, 0.016);
  ctx.quadraticCurveTo(broad * 0.5, -0.012, broad * 0.84, -0.055);
  ctx.bezierCurveTo(broad * 1.14, -0.13, broad * 0.96, -long * 0.6, broad * waist, -long);
  ctx.closePath();
}

interface Cutting {
  broad?: number;
  long?: number;
  turn?: number;
  behind?: boolean;
}

export function torso(
  ctx: Ctx,
  at: Spot,
  look: Look,
  { broad = 0.21, long = 0.64, turn = 0, behind = false }: Cutting = {}
): void {
  const { garment, cloth, under, accent = '#8c2f2a' } = look;
  ctx.save();
  ctx.translate(...at);
  const sheer = garment === 'dress' || garment === 'blouse';
  outline(ctx, broad, long, sheer ? 0.72 : 0.92);
  ctx.fillStyle = shaded(ctx, cloth, [-broad, 0], [broad, -0.22], 1.18, 0.55);
  ctx.fill();
  ctx.clip();
  for (const [x, lean] of [
    [-0.12, 0.05],
    [0.11, -0.05],
    [0.03, 0.03],
  ])
    line(ctx, tone(cloth, 0.55, 0.5), 0.007, [
      [x * 1.25, -0.2],
      [x + lean, -long],
    ]);
  const c = turn * 0.05;
  if (behind) {
    line(ctx, tone(cloth, 0.5, 0.65), 0.006, [
      [0, 0],
      [0, -long],
    ]);
    line(ctx, tone(garment === 'coat' ? cloth : under, 0.8), 0.04, [
      [-0.062, 0.006],
      [0, -0.008],
      [0.062, 0.006],
    ]);
  } else if (garment === 'jacket' || garment === 'coat') {
    const vee = garment === 'coat' ? 0.2 : 0.31;
    area(ctx, shaded(ctx, under, [-0.06, 0], [0.06, -0.2], 1.06, 0.72), [
      [c - 0.068, 0.02],
      [c + 0.068, 0.02],
      [c + 0.006, -vee],
      [c - 0.006, -vee],
    ]);
    if (accent) {
      area(ctx, shaded(ctx, accent, [-0.02, 0], [0.03, -0.1]), [
        [c - 0.017, -0.012],
        [c + 0.017, -0.012],
        [c + 0.011, -0.042],
        [c + 0.024, -vee + 0.03],
        [c, -vee + 0.004],
        [c - 0.024, -vee + 0.03],
        [c - 0.011, -0.042],
      ]);
    }
    for (const side of [-1, 1]) {
      area(ctx, tone(cloth, side < 0 ? 1.12 : 0.8), [
        [c + side * 0.06, 0.03],
        [c + side * 0.118, -0.06],
        [c + side * 0.09, -0.088],
        [c + side * 0.104, -0.108],
        [c + side * 0.004, -vee - 0.02],
      ]);
      line(ctx, tone(cloth, 0.4, 0.7), 0.004, [
        [c + side * 0.118, -0.06],
        [c + side * 0.09, -0.088],
        [c + side * 0.104, -0.108],
        [c + side * 0.004, -vee - 0.02],
      ]);
    }
    line(ctx, tone(cloth, 0.38, 0.8), 0.005, [
      [c + 0.004, -vee - 0.02],
      [c + 0.02, -long],
    ]);
    for (const [y, x] of garment === 'coat'
      ? [
          [-0.25, 0],
          [-0.36, 0],
          [-0.47, 0],
          [-0.25, -0.09],
          [-0.36, -0.09],
          [-0.47, -0.09],
        ]
      : [
          [-0.36, 0],
          [-0.46, 0],
        ])
      oval(ctx, tone(cloth, 0.32), [c - 0.012 + x, y], 0.0085, 0.0085);
    area(ctx, tone(under, 1), [
      [c + 0.105, -0.15],
      [c + 0.15, -0.15],
      [c + 0.146, -0.134],
      [c + 0.126, -0.122],
      [c + 0.112, -0.136],
    ]);
  } else if (garment === 'jumper') {
    line(ctx, tone(cloth, 0.72), 0.03, [
      [c - 0.06, 0.012],
      [c - 0.03, -0.022],
      [c + 0.03, -0.022],
      [c + 0.06, 0.012],
    ]);
    line(ctx, tone(under, 1), 0.014, [
      [c - 0.054, 0.024],
      [c - 0.026, -0.003],
      [c + 0.026, -0.003],
      [c + 0.054, 0.024],
    ]);
    for (let y = -0.08; y > -long; y -= 0.022)
      line(ctx, tone(cloth, 0.72, 0.3), 0.003, [
        [-broad * 1.1, y],
        [0, y - 0.008],
        [broad * 1.1, y],
      ]);
  } else {
    area(ctx, tone(look.skin, 0.95), [
      [c - 0.058, 0.03],
      [c + 0.058, 0.03],
      [c + 0.012, -0.095],
      [c - 0.012, -0.095],
    ]);
    for (const side of [-1, 1])
      area(ctx, tone(garment === 'dress' ? accent : cloth, side < 0 ? 1.18 : 0.85), [
        [c + side * 0.054, 0.028],
        [c + side * 0.098, -0.03],
        [c + side * 0.05, -0.075],
        [c + side * 0.008, -0.104],
      ]);
    line(ctx, tone(cloth, 0.55, 0.6), 0.004, [
      [c, -0.1],
      [c, -long],
    ]);
    for (let y = -0.15; y > -long; y -= 0.08) oval(ctx, tone(under, 1.05), [c, y], 0.007, 0.007);
  }
  if (garment === 'apron' && !behind) {
    area(ctx, shaded(ctx, accent, [-0.1, -0.1], [0.12, -0.4], 1.08, 0.74), [
      [-0.105, -0.12],
      [0.105, -0.12],
      [0.16, -0.36],
      [0.17, -long],
      [-0.17, -long],
      [-0.16, -0.36],
    ]);
    for (const side of [-1, 1])
      line(ctx, tone(accent, 0.85), 0.018, [
        [side * 0.098, -0.125],
        [side * 0.05, 0.02],
      ]);
  }
  if (look.scarf) {
    line(ctx, tone(look.scarf, 0.62), 0.062, [
      [-0.066, 0.004],
      [0, -0.03],
      [0.066, 0.004],
    ]);
    line(ctx, tone(look.scarf, 1.08), 0.042, [
      [-0.066, 0.012],
      [-0.005, -0.02],
      [0.062, 0.01],
    ]);
    if (!behind)
      line(ctx, shaded(ctx, look.scarf, [0, -0.04], [0.06, -0.24]), 0.052, [
        [0.03, -0.035],
        [0.045, -0.25],
      ]);
  }
  ctx.restore();
}

export function arm(ctx: Ctx, look: Look, points: readonly Spot[], turn = 0, width = 0.094): void {
  const wrist = points[points.length - 1];
  const elbow = points[points.length - 2];
  const reach = Math.hypot(wrist[0] - elbow[0], wrist[1] - elbow[1]) || 1;
  const along: Spot = [(wrist[0] - elbow[0]) / reach, (wrist[1] - elbow[1]) / reach];
  hand(ctx, look.skin, [wrist[0] + along[0] * 0.05, wrist[1] + along[1] * 0.05], Math.atan2(along[1], along[0]) + turn);
  line(ctx, tone(look.under, 0.95), width * 0.74, [
    [wrist[0] + along[0] * 0.006, wrist[1] + along[1] * 0.006],
    [wrist[0] - along[0] * 0.02, wrist[1] - along[1] * 0.02],
  ]);
  limb(ctx, look.garment === 'apron' ? look.under : look.cloth, width, [
    ...points.slice(0, -1),
    [wrist[0] - along[0] * 0.026, wrist[1] - along[1] * 0.026],
  ]);
}

export function legs(ctx: Ctx, colour: string, [x, hip]: Spot, foot = 0, stride = 0.07): void {
  for (const side of [1, -1]) {
    limb(ctx, colour, 0.135, [
      [x + side * 0.07, hip],
      [x + side * stride, foot + 0.09],
    ]);
    oval(ctx, '#17120f', [x + side * stride + 0.03, foot + 0.035], 0.085, 0.036);
  }
}

export const CROWD: readonly Look[] = [
  {
    skin: '#c98f6b',
    hair: '#3a2417',
    cut: 'parted',
    garment: 'jacket',
    cloth: '#36415c',
    under: '#e9e4da',
    accent: '#8d2f33',
  },
  {
    skin: '#e0ac88',
    hair: '#7a4a26',
    cut: 'long',
    garment: 'coat',
    cloth: '#7c3236',
    under: '#d9cdb8',
    accent: '#d9cdb8',
  },
  {
    skin: '#7a4c33',
    hair: '#171110',
    cut: 'crop',
    garment: 'jumper',
    cloth: '#4f6b57',
    under: '#e8e1d2',
    glasses: true,
  },
  {
    skin: '#d8a07c',
    hair: '#8b8378',
    cut: 'bun',
    garment: 'blouse',
    cloth: '#6c7f96',
    under: '#efe6d4',
    glasses: true,
  },
  {
    skin: '#a86e4c',
    hair: '#20160f',
    cut: 'bob',
    garment: 'dress',
    cloth: '#a2592f',
    under: '#f0e3c8',
    accent: '#e6d3ae',
  },
  {
    skin: '#e3b494',
    hair: '#a06b36',
    cut: 'crop',
    garment: 'coat',
    cloth: '#4a4238',
    under: '#8a3a2c',
    accent: '#c9a05a',
    beard: true,
    scarf: '#9a3b32',
  },
  { skin: '#8d5b3e', hair: '#1a1210', cut: 'curls', garment: 'jumper', cloth: '#b38632', under: '#f1ead9' },
  {
    skin: '#d59c78',
    hair: '#5a4433',
    cut: 'crop',
    garment: 'coat',
    cloth: '#6b6250',
    under: '#e7dfce',
    accent: '#2f4a5a',
    hat: ['trilby', '#4a3e33'],
  },
  {
    skin: '#5d3a28',
    hair: '#120d0c',
    cut: 'bald',
    garment: 'jacket',
    cloth: '#5b5f66',
    under: '#dfe4ea',
    accent: '#3b5a80',
    beard: true,
  },
  {
    skin: '#dba683',
    hair: '#c49a58',
    cut: 'bob',
    garment: 'coat',
    cloth: '#2f5b5e',
    under: '#e9dcc4',
    accent: '#e9dcc4',
    hat: ['beret', '#7d2430'],
  },
  {
    skin: '#c4875f',
    hair: '#6d675f',
    cut: 'crop',
    garment: 'jacket',
    cloth: '#6d5638',
    under: '#e2dac6',
    accent: '#4f5d38',
    hat: ['flatcap', '#6a5f4b'],
  },
  {
    skin: '#e6b99a',
    hair: '#8a3f1f',
    cut: 'curls',
    garment: 'jumper',
    cloth: '#3e4f7d',
    under: '#e7dfce',
    scarf: '#c79a3c',
  },
];
