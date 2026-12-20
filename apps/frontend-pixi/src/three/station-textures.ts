// Painted in metres, with the origin on the concourse floor and Y pointing up.
// The glass and masonry share a single atlas, also sampled by the wet pavement.
import { paintTexture } from './canvas-textures';
import { makeRng } from './rng';

export const HALL_WIDTH = 32;
export const HALL_HEIGHT = 12;
export const ARCH_OFFSET = 8.2;

export function stationFront() {
  const random = makeRng(1846);
  return paintTexture(2048, 768, (ctx) => {
    ctx.translate(1024, 768);
    ctx.scale(64, -64);
    ctx.fillStyle = '#523631';
    ctx.fillRect(-16, 0, 32, 12);
    for (let row = 0; row < 80; row++) {
      for (let col = -41; col < 41; col++) {
        ctx.fillStyle = 'hsl(' + (20 + random() * 12) + ', 42%, ' + (26 + random() * 13) + '%)';
        ctx.fillRect(col * 0.4 + (row % 2) * 0.2, row * 0.15, 0.388, 0.135);
      }
    }
    for (const x of [-ARCH_OFFSET, ARCH_OFFSET]) {
      ctx.save();
      ctx.translate(x, 4.7);
      ctx.beginPath();
      ctx.moveTo(-6, -4.7);
      ctx.arc(0, 0, 6, Math.PI, 0, true);
      ctx.lineTo(6, -4.7);
      for (const [width, color] of [
        [1.52, '#513025'],
        [1.4, '#bb8352'],
        [1.13, '#805036'],
        [0.3, '#40261f'],
      ] as const) {
        ctx.lineWidth = width;
        ctx.strokeStyle = color;
        ctx.stroke();
      }
      ctx.clip();
      const glass = ctx.createLinearGradient(0, -4.7, 0, 6);
      glass.addColorStop(0, '#d97930');
      glass.addColorStop(0.23, '#ffe3a1');
      glass.addColorStop(0.49, '#dc7838');
      glass.addColorStop(0.74, '#654341');
      glass.addColorStop(1, '#20314c');
      ctx.fillStyle = glass;
      ctx.fillRect(-6, -4.7, 12, 11);
      for (let col = -12; col < 12; col++) {
        for (let row = -7; row < 10; row++) {
          ctx.fillStyle = random() > 0.8 ? 'rgba(255,199,103,.18)' : 'rgba(12,23,40,' + random() * 0.5 + ')';
          ctx.fillRect(col * 0.5, row * 0.7, 0.5, 0.7);
        }
      }
      ctx.fillStyle = '#241f26';
      for (let i = -12; i <= 12; i++) {
        const width = i % 4 ? 0.045 : 0.125;
        ctx.fillRect(i * 0.5 - width / 2, -4.7, width, 11);
      }
      for (let i = -6; i <= 8; i++) ctx.fillRect(-6, i * 0.7, 12, 0.055);
      ctx.fillRect(-6, -0.12, 12, 0.24);
      ctx.strokeStyle = '#231d22';
      ctx.lineWidth = 0.13;
      for (let i = 0; i < 13; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(6 * Math.cos((i * Math.PI) / 12), 6 * Math.sin((i * Math.PI) / 12));
        ctx.stroke();
      }
      for (const r of [1.4, 5.65]) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI);
        ctx.stroke();
      }
      ctx.fillStyle = '#fff0ba';
      for (let i = -5; i <= 5; i += 2) ctx.fillRect(i - 0.28, -1.22, 0.56, 0.09);
      ctx.restore();
    }
    for (const x of [-15, -1.8, 1.8, 15]) {
      const wash = ctx.createRadialGradient(x, 2, 0.1, x, 2, 8);
      wash.addColorStop(0, 'rgba(255,193,94,.85)');
      wash.addColorStop(1, 'rgba(255,157,63,0)');
      ctx.fillStyle = wash;
      ctx.fillRect(x - 0.72, 0, 1.44, 12);
    }
  });
}

export function stationClock() {
  return paintTexture(384, 384, (ctx) => {
    ctx.translate(192, 192);
    ctx.fillStyle = '#ffe4a2';
    ctx.fillRect(-192, -192, 384, 384);
    ctx.fillStyle = '#1b1420';
    for (let i = 0; i < 60; i++) {
      ctx.rotate(Math.PI / 30);
      if (i % 5 === 0) ctx.fillRect(-6, -180, 12, 33);
      else ctx.fillRect(-2, -180, 4, 11);
    }
    // 18:42, just after dusk.
    ctx.rotate(((6 + 42 / 60) * Math.PI) / 6);
    ctx.fillRect(-8, -98, 16, 113);
    ctx.rotate(((42 - 33.5) * Math.PI) / 30);
    ctx.fillRect(-5, -143, 10, 170);
  });
}

export function lampHalo() {
  return paintTexture(128, 128, (ctx) => {
    const glow = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    glow.addColorStop(0, '#fff9d0');
    glow.addColorStop(0.12, 'rgba(255,185,95,.65)');
    glow.addColorStop(0.46, 'rgba(255,138,46,.16)');
    glow.addColorStop(1, 'rgba(255,120,30,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 128, 128);
  });
}
