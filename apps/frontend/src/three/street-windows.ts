import type { Ctx, Painter } from './street-atlas';

type Resident = 'curtains' | 'blind' | 'cat' | 'reader' | 'lamp' | 'plant' | 'telly' | 'dancers' | 'pianist';

interface WindowStyle {
  frame: string;
  columns: number;
  rows: number;
  arch?: number;
  bar?: number;
  glass?: readonly [string, string];
}

const DAY_GLASS = ['#8fa9bd', '#26313f'] as const;

function opening(ctx: Ctx, w: number, h: number, inset: number, arch: number) {
  const top = inset + arch * w;
  ctx.beginPath();
  ctx.moveTo(inset, h - inset);
  ctx.lineTo(inset, top);
  if (arch > 0) ctx.quadraticCurveTo(w / 2, inset - arch * w, w - inset, top);
  else {
    ctx.lineTo(inset, inset);
    ctx.lineTo(w - inset, inset);
  }
  ctx.lineTo(w - inset, h - inset);
  ctx.closePath();
}

function bars(ctx: Ctx, w: number, h: number, { columns, rows, bar = 5 }: WindowStyle, colour: string) {
  ctx.fillStyle = colour;
  for (let i = 1; i < columns; i++) ctx.fillRect((w * i) / columns - bar / 2, 0, bar, h);
  for (let i = 1; i < rows; i++) {
    const wide = rows % 2 === 0 && i === rows / 2 ? bar * 1.7 : bar;
    ctx.fillRect(0, (h * i) / rows - wide / 2, w, wide);
  }
}

function person(ctx: Ctx, x: number, y: number, size: number) {
  ctx.beginPath();
  ctx.arc(x, y - size * 0.86, size * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - size * 0.31, y);
  ctx.quadraticCurveTo(x - size * 0.3, y - size * 0.66, x, y - size * 0.7);
  ctx.quadraticCurveTo(x + size * 0.3, y - size * 0.66, x + size * 0.31, y);
  ctx.fill();
}

const RESIDENTS: Record<Resident, (ctx: Ctx, w: number, h: number) => void> = {
  curtains: () => undefined,
  blind: (ctx, w, h) => {
    ctx.fillStyle = 'rgba(72, 40, 28, 0.34)';
    ctx.fillRect(0, 0, w, h * 0.46);
    ctx.fillRect(w / 2 - 1, h * 0.46, 2, h * 0.08);
  },
  cat: (ctx, w, h) => {
    const y = h * 0.9;
    ctx.beginPath();
    ctx.ellipse(w * 0.55, y - 30, 21, 31, 0, 0, Math.PI * 2);
    ctx.ellipse(w * 0.5, y - 68, 17, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + side * 16, y - 70);
      ctx.lineTo(w * 0.5 + side * 13, y - 92);
      ctx.lineTo(w * 0.5 + side * 2, y - 80);
      ctx.fill();
    }
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w * 0.62, y - 6);
    ctx.quadraticCurveTo(w * 0.94, y - 4, w * 0.84, y - 42);
    ctx.stroke();
  },
  reader: (ctx, w, h) => {
    person(ctx, w * 0.42, h, h * 0.52);
    ctx.save();
    ctx.translate(w * 0.68, h * 0.7);
    ctx.rotate(-0.25);
    ctx.fillRect(-20, -22, 40, 30);
    ctx.restore();
  },
  lamp: (ctx, w, h) => {
    ctx.fillRect(w * 0.6 - 2, h * 0.58, 5, h * 0.42);
    ctx.fillStyle = '#ffe9ad';
    ctx.beginPath();
    ctx.moveTo(w * 0.46, h * 0.61);
    ctx.lineTo(w * 0.53, h * 0.46);
    ctx.lineTo(w * 0.69, h * 0.46);
    ctx.lineTo(w * 0.76, h * 0.61);
    ctx.fill();
  },
  plant: (ctx, w, h) => {
    ctx.fillRect(w * 0.38, h * 0.82, w * 0.24, h * 0.18);
    for (let i = -4; i <= 4; i++) {
      ctx.save();
      ctx.translate(w / 2, h * 0.83);
      ctx.rotate(i * 0.27);
      ctx.beginPath();
      ctx.ellipse(0, -h * 0.13, 7, h * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  },
  telly: (ctx, w, h) => {
    const light = ctx.createRadialGradient(w * 0.3, h * 0.72, 4, w * 0.3, h * 0.72, w);
    light.addColorStop(0, 'rgba(150, 205, 255, 0.95)');
    light.addColorStop(1, 'rgba(40, 70, 160, 0.72)');
    const dark = ctx.fillStyle;
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = dark;
    person(ctx, w * 0.7, h, h * 0.4);
  },
  dancers: (ctx, w, h) => {
    person(ctx, w * 0.38, h, h * 0.62);
    person(ctx, w * 0.62, h, h * 0.56);
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(w * 0.32, h * 0.64);
    ctx.lineTo(w * 0.86, h * 0.44);
    ctx.stroke();
  },
  pianist: (ctx, w, h) => {
    person(ctx, w * 0.3, h * 0.96, h * 0.5);
    ctx.fillRect(w * 0.56, h * 0.62, w * 0.4, h * 0.38);
    ctx.fillRect(w * 0.44, h * 0.76, w * 0.2, h * 0.05);
  },
};

function drape(ctx: Ctx, w: number, h: number, colour: string) {
  ctx.fillStyle = colour;
  for (const side of [0, 1]) {
    const x = (v: number) => (side ? w - v : v);
    ctx.beginPath();
    ctx.moveTo(x(0), 0);
    ctx.lineTo(x(w * 0.33), 0);
    ctx.quadraticCurveTo(x(w * 0.27), h * 0.5, x(w * 0.12), h * 0.68);
    ctx.lineTo(x(w * 0.17), h);
    ctx.lineTo(x(0), h);
    ctx.fill();
  }
}

export function homely(style: WindowStyle, resident: Resident, warm = '#ffd58a', cloth = '#a8573f'): Painter {
  return (ctx, glow, w, h) => {
    const edge = 9;
    for (const [target, frame] of [
      [ctx, style.frame],
      [glow, '#000'],
    ] as const) {
      target.fillStyle = frame;
      target.fillRect(0, 0, w, h);
      target.save();
      opening(target, w, h, edge, style.arch ?? 0);
      target.clip();
      const room = target.createRadialGradient(w * 0.55, h * 0.4, 6, w * 0.55, h * 0.4, h * 0.8);
      room.addColorStop(0, '#fff0c4');
      room.addColorStop(0.45, warm);
      room.addColorStop(1, '#a35d2c');
      target.fillStyle = room;
      target.fillRect(0, 0, w, h);
      target.fillStyle = '#3a1d17';
      target.strokeStyle = '#3a1d17';
      RESIDENTS[resident](target, w, h);
      if (resident !== 'blind') drape(target, w, h, target === ctx ? cloth : '#5a2a18');
      bars(target, w, h, style, frame);
      target.restore();
    }
  };
}

export function quiet(style: WindowStyle, curtain: string | null = '#c9bfae'): Painter {
  return (ctx, _, w, h) => {
    const edge = 9;
    const [high, low] = style.glass ?? DAY_GLASS;
    ctx.fillStyle = style.frame;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    opening(ctx, w, h, edge, style.arch ?? 0);
    ctx.clip();
    const sky = ctx.createLinearGradient(0, 0, w * 0.4, h);
    sky.addColorStop(0, high);
    sky.addColorStop(0.55, low);
    sky.addColorStop(1, low);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    if (curtain) {
      ctx.globalAlpha = 0.5;
      drape(ctx, w, h, curtain);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.13)';
    ctx.beginPath();
    ctx.moveTo(w * 0.1, h);
    ctx.lineTo(w * 0.62, 0);
    ctx.lineTo(w * 0.86, 0);
    ctx.lineTo(w * 0.34, h);
    ctx.fill();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(0, 0, w, edge + 7);
    ctx.restore();
    bars(ctx, w, h, style, style.frame);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(0, h - 4, w, 4);
  };
}

export function doorPlate(w: number, h: number): readonly [u0: number, v0: number, u1: number, v1: number] {
  const top = h * 0.21 + 14;
  const [foot, half] = [top + (h - top) * 0.4, 25 / w];
  return [0.5 - half, 1 - (foot + 5) / h, 0.5 + half, 1 - (foot - 19) / h];
}

export function door(colour: string, surround: string, number: string, light: string): Painter {
  return (ctx, glow, w, h) => {
    ctx.fillStyle = surround;
    ctx.fillRect(0, 0, w, h);
    const fan = h * 0.21;
    for (const target of [ctx, glow]) {
      target.save();
      target.beginPath();
      target.ellipse(w / 2, fan + 6, w * 0.38, fan - 8, 0, Math.PI, 0);
      target.closePath();
      target.fillStyle = light;
      target.fill();
      target.strokeStyle = target === ctx ? surround : '#000';
      target.lineWidth = 5;
      for (let i = 1; i < 6; i++) {
        const angle = Math.PI + (i * Math.PI) / 6;
        target.beginPath();
        target.moveTo(w / 2, fan + 6);
        target.lineTo(w / 2 + Math.cos(angle) * w * 0.4, fan + 6 + Math.sin(angle) * fan);
        target.stroke();
      }
      target.restore();
    }
    const [x, y, dw, dh] = [w * 0.13, fan + 14, w * 0.74, h - fan - 14];
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, dw, dh);
    ctx.lineWidth = 4;
    for (const [px, py, pw, ph] of [
      [0.1, 0.06, 0.34, 0.36],
      [0.56, 0.06, 0.34, 0.36],
      [0.1, 0.53, 0.34, 0.38],
      [0.56, 0.53, 0.34, 0.38],
    ]) {
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.strokeRect(x + px * dw, y + py * dh, pw * dw, ph * dh);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.strokeRect(x + px * dw + 4, y + py * dh + 4, pw * dw, ph * dh);
    }
    const [u0, v0, u1, v1] = doorPlate(w, h);
    ctx.fillStyle = colour;
    ctx.fillRect(u0 * w - 2, (1 - v1) * h - 2, (u1 - u0) * w + 4, (v1 - v0) * h + 4);
    ctx.fillStyle = '#e8bb5c';
    ctx.fillRect(x + dw * 0.37, y + dh * 0.475, dw * 0.26, 6);
    ctx.beginPath();
    ctx.arc(x + dw * 0.5, y + dh * 0.2, 8, 0, Math.PI * 2);
    ctx.arc(x + dw * 0.86, y + dh * 0.49, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(number, x + dw * 0.5, h - v0 * h - 5);
  };
}
