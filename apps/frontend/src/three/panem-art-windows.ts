import { makeRng } from './rng';
import type { Ctx, Painter } from './street-atlas';

type Resident = 'wig' | 'toast' | 'nobody';

const FRAME = '#33241a';

const RESIDENTS: Record<Resident, (ctx: Ctx, w: number, h: number) => void> = {
  nobody: () => undefined,
  wig: (ctx, w, h) => {
    ctx.beginPath();
    ctx.ellipse(w * 0.44, h * 0.66, w * 0.09, h * 0.05, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w * 0.12, h);
    ctx.quadraticCurveTo(w * 0.2, h * 0.74, w * 0.44, h * 0.73);
    ctx.quadraticCurveTo(w * 0.7, h * 0.74, w * 0.76, h);
    ctx.fill();
    ctx.fillStyle = 'rgba(58, 22, 60, 0.95)';
    for (const [dx, y, r] of [
      [0, 0.6, 0.13],
      [0.07, 0.53, 0.12],
      [-0.05, 0.47, 0.11],
      [0.04, 0.41, 0.09],
      [0, 0.36, 0.06],
    ]) {
      ctx.beginPath();
      ctx.arc(w * (0.44 + dx), h * y, w * r * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  toast: (ctx, w, h) => {
    for (const side of [-1, 1]) {
      const x = w * (0.5 + side * 0.24);
      ctx.beginPath();
      ctx.arc(x, h * 0.66, w * 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x, h * 0.93, w * 0.19, h * 0.19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = w * 0.05;
      ctx.beginPath();
      ctx.moveTo(x, h * 0.82);
      ctx.lineTo(w * (0.5 + side * 0.06), h * 0.7);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff4c8';
    ctx.fillRect(w * 0.45, h * 0.63, w * 0.03, h * 0.07);
    ctx.fillRect(w * 0.52, h * 0.63, w * 0.03, h * 0.07);
  },
};

function drapes(ctx: Ctx, w: number, h: number, cloth: string) {
  for (const side of [0, 1]) {
    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.moveTo(side * w, 0);
    ctx.lineTo(w * (side ? 0.56 : 0.44), 0);
    ctx.quadraticCurveTo(w * (side ? 0.66 : 0.34), h * 0.42, w * (side ? 0.9 : 0.1), h * 0.62);
    ctx.quadraticCurveTo(w * (side ? 0.8 : 0.2), h * 0.8, w * (side ? 0.8 : 0.2), h);
    ctx.lineTo(side * w, h);
    ctx.fill();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    for (let i = 0; i < 4; i++) ctx.fillRect(side ? w * (0.78 + i * 0.06) : w * (0.02 + i * 0.06), 0, 3, h);
  }
}

function glazingBars(ctx: Ctx, w: number, h: number, ink: string) {
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, w, 7);
  ctx.fillRect(0, h - 8, w, 8);
  for (const x of [0, w - 6]) ctx.fillRect(x, 0, 6, h);
  for (const x of [0.24, 0.76]) ctx.fillRect(w * x - 2, 0, 4, h);
  for (const y of [0.17, 0.83]) ctx.fillRect(0, h * y - 2, w, 4);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(w * 0.24, h * 0.17);
  ctx.lineTo(w * 0.5, 4);
  ctx.lineTo(w * 0.76, h * 0.17);
  ctx.stroke();
}

function glance(ctx: Ctx, w: number, h: number, strength: number) {
  ctx.fillStyle = `rgba(214, 244, 246, ${strength})`;
  for (const [from, wide] of [
    [0.05, 0.3],
    [0.46, 0.1],
  ]) {
    ctx.beginPath();
    ctx.moveTo(w * from, h);
    ctx.lineTo(w * (from + 0.5), 0);
    ctx.lineTo(w * (from + 0.5 + wide), 0);
    ctx.lineTo(w * (from + wide), h);
    ctx.fill();
  }
}

export function homeWindow(resident: Resident, warm: string, cloth: string): Painter {
  return (ctx, glow, w, h) => {
    for (const target of [ctx, glow]) {
      const room = target.createRadialGradient(w * 0.5, h * 0.2, 6, w * 0.5, h * 0.42, h * 0.72);
      room.addColorStop(0, '#fff3cc');
      room.addColorStop(0.3, warm);
      room.addColorStop(1, target === ctx ? '#7a3d1e' : '#4a2410');
      target.fillStyle = room;
      target.fillRect(0, 0, w, h);
      target.fillStyle = '#fff7da';
      for (let i = 0; i < 7; i++)
        target.fillRect(w * (0.38 + i * 0.04), h * (0.2 + (3 - Math.abs(i - 3)) * 0.012), 3, 7);
      target.fillStyle = 'rgba(54, 24, 18, 0.92)';
      target.strokeStyle = 'rgba(54, 24, 18, 0.92)';
      RESIDENTS[resident](target, w, h);
      drapes(target, w, h, cloth);
      glazingBars(target, w, h, target === ctx ? FRAME : '#000');
    }
    glance(ctx, w, h, 0.07);
  };
}

export function skyWindow(seed: number, cloth: string | null): Painter {
  return (ctx, _, w, h) => {
    const rng = makeRng(seed);
    const air = ctx.createLinearGradient(0, 0, w * 0.4, h);
    air.addColorStop(0, '#6f9aa2');
    air.addColorStop(0.42, '#38535e');
    air.addColorStop(0.7, '#8d7455');
    air.addColorStop(1, '#1d2329');
    ctx.fillStyle = air;
    ctx.fillRect(0, 0, w, h);
    if (cloth) drapes(ctx, w, h, cloth);
    ctx.fillStyle = 'rgba(12, 18, 24, 0.4)';
    for (let i = 0; i < 5; i++) ctx.fillRect(w * i * 0.2, h * (0.66 + rng() * 0.12), w * 0.2 + 1, h);
    glance(ctx, w, h, 0.13);
    glazingBars(ctx, w, h, FRAME);
  };
}
