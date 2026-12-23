import type { Ctx, Painter } from './street-atlas';

type Goods =
  | 'books'
  | 'hats'
  | 'cakes'
  | 'shoes'
  | 'tea'
  | 'flowers'
  | 'records'
  | 'clocks'
  | 'spectacles'
  | 'pub'
  | 'cafe'
  | 'washing'
  | 'bank'
  | 'cheese';

export interface Shop {
  name: string;
  goods: Goods;
  paint: string;
  letters: string;
}

const SERIF = 'Georgia, "Times New Roman", serif';

export function lettering(ctx: Ctx, text: string, x: number, y: number, width: number, size: number, font = SERIF) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${size}px ${font}`;
  const wide = ctx.measureText(text).width;
  if (wide > width) ctx.font = `bold ${Math.floor((size * width) / wide)}px ${font}`;
  ctx.fillText(text, x, y);
}

const row = (n: number, draw: (i: number, t: number) => void) => {
  for (let i = 0; i < n; i++) draw(i, (i + 0.5) / n);
};
const INKS = ['#c8443a', '#2f6f7a', '#e2a83e', '#41508c', '#7c9a4d', '#8c3f63', '#e7ddc6'];

const STOCK: Record<Goods, (ctx: Ctx, w: number, h: number, shelf: number) => void> = {
  books: (ctx, w, h, shelf) =>
    row(Math.floor(w / 13), (i, t) => {
      ctx.fillStyle = INKS[(i * 3 + shelf * 2) % INKS.length];
      const tall = h * (0.55 + 0.34 * (((i * 7 + shelf * 3) % 5) / 5));
      ctx.fillRect(t * w - 5, -tall, 10, tall);
      ctx.fillStyle = 'rgba(255, 240, 200, 0.6)';
      ctx.fillRect(t * w - 5, -tall * 0.8, 10, 3);
    }),
  hats: (ctx, w, h, shelf) =>
    row(4, (i, t) => {
      ctx.fillStyle = ['#241d22', '#5d4433', '#8a3340', '#35475c'][(i + shelf) % 4];
      ctx.beginPath();
      ctx.ellipse(t * w, -h * 0.14, w * 0.1, h * 0.08, 0, 0, Math.PI * 2);
      ctx.ellipse(t * w, -h * 0.18, w * 0.062, h * 0.4, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(t * w - 1.5, -h * 0.12, 3, h * 0.12);
    }),
  cakes: (ctx, w, h, shelf) =>
    row(5, (i, t) => {
      ctx.fillStyle = ['#f3c6cf', '#fbe9c8', '#a9643f', '#d8e6b8'][(i + shelf) % 4];
      ctx.fillRect(t * w - w * 0.07, -h * 0.36, w * 0.14, h * 0.24);
      ctx.fillStyle = '#fff8ea';
      ctx.beginPath();
      ctx.ellipse(t * w, -h * 0.38, w * 0.07, h * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d5313c';
      ctx.beginPath();
      ctx.arc(t * w, -h * 0.5, w * 0.018, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e4dccb';
      ctx.fillRect(t * w - w * 0.09, -h * 0.12, w * 0.18, h * 0.05);
    }),
  shoes: (ctx, w, h, shelf) =>
    row(5, (i, t) => {
      ctx.fillStyle = ['#1f1a1c', '#7b3f24', '#8f1f2c', '#30415f'][(i + shelf) % 4];
      ctx.beginPath();
      ctx.moveTo(t * w - w * 0.07, 0);
      ctx.lineTo(t * w - w * 0.07, -h * 0.4);
      ctx.lineTo(t * w - w * 0.01, -h * 0.4);
      ctx.quadraticCurveTo(t * w + w * 0.01, -h * 0.2, t * w + w * 0.08, -h * 0.14);
      ctx.lineTo(t * w + w * 0.08, 0);
      ctx.fill();
    }),
  tea: (ctx, w, h, shelf) =>
    row(6, (i, t) => {
      ctx.fillStyle = INKS[(i + shelf * 3) % 6];
      ctx.fillRect(t * w - w * 0.055, -h * 0.56, w * 0.11, h * 0.56);
      ctx.fillStyle = '#e6c071';
      ctx.fillRect(t * w - w * 0.055, -h * 0.62, w * 0.11, h * 0.08);
      ctx.fillStyle = '#fff3d8';
      ctx.fillRect(t * w - w * 0.034, -h * 0.4, w * 0.068, h * 0.18);
    }),
  flowers: (ctx, w, h, shelf) =>
    row(9, (i, t) => {
      ctx.fillStyle = '#3f6d3b';
      ctx.fillRect(t * w - 2, -h * 0.5, 4, h * 0.5);
      ctx.fillStyle = ['#f0637d', '#ffd257', '#f7f0ff', '#b17be0', '#ff8f4a'][(i * 2 + shelf) % 5];
      for (let k = 0; k < 5; k++) {
        ctx.beginPath();
        ctx.arc(
          t * w + Math.cos(k * 1.26) * w * 0.022,
          -h * (0.6 + 0.12 * (i % 3)) + Math.sin(k * 1.26) * w * 0.022,
          w * 0.022,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }),
  records: (ctx, w, h, shelf) =>
    row(4, (i, t) => {
      ctx.fillStyle = INKS[(i * 2 + shelf) % 6];
      ctx.fillRect(t * w - w * 0.095, -h * 0.82, w * 0.19, h * 0.82);
      ctx.fillStyle = '#17131b';
      ctx.beginPath();
      ctx.arc(t * w, -h * 0.41, w * 0.075, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f4d47a';
      ctx.beginPath();
      ctx.arc(t * w, -h * 0.41, w * 0.025, 0, Math.PI * 2);
      ctx.fill();
    }),
  clocks: (ctx, w, h, shelf) =>
    row(4, (i, t) => {
      ctx.fillStyle = ['#6b3d22', '#b98739', '#2f3038'][(i + shelf) % 3];
      ctx.fillRect(t * w - w * 0.08, -h * 0.8, w * 0.16, h * 0.8);
      ctx.fillStyle = '#fff7e0';
      ctx.beginPath();
      ctx.arc(t * w, -h * 0.5, w * 0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1b1418';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(t * w, -h * 0.5 - w * 0.045);
      ctx.lineTo(t * w, -h * 0.5);
      ctx.lineTo(t * w + w * 0.032 * Math.cos(i * 2), -h * 0.5 + w * 0.032 * Math.sin(i * 2));
      ctx.stroke();
    }),
  spectacles: (ctx, w, h, shelf) =>
    row(3, (i, t) => {
      ctx.strokeStyle = ['#20242f', '#b04a2f', '#c89a3c'][(i + shelf) % 3];
      ctx.lineWidth = 6;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(t * w + side * w * 0.066, -h * 0.4, w * 0.05, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(t * w - w * 0.016, -h * 0.42);
      ctx.lineTo(t * w + w * 0.016, -h * 0.42);
      ctx.stroke();
    }),
  pub: (ctx, w, h, shelf) => {
    if (shelf === 0) {
      row(12, (i, t) => {
        ctx.fillStyle = ['#7a3a1c', '#2f5a3a', '#c98b2e', '#8c2230'][i % 4];
        ctx.fillRect(t * w - 5, -h * 0.5, 10, h * 0.5);
        ctx.fillRect(t * w - 2, -h * 0.72, 4, h * 0.24);
      });
      return;
    }
    row(4, (i, t) => {
      ctx.fillStyle = '#2b1512';
      ctx.beginPath();
      ctx.arc(t * w, -h * 0.84, h * 0.17, 0, Math.PI * 2);
      ctx.ellipse(t * w, 0, w * 0.085, h * 0.68, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#f2b040';
      ctx.fillRect(t * w + w * 0.075, -h * 0.5, w * 0.03, h * 0.26);
      ctx.fillStyle = '#fff8e2';
      ctx.fillRect(t * w + w * 0.075, -h * 0.56, w * 0.03, h * 0.08 * (1 + (i % 2)));
    });
  },
  cafe: (ctx, w, h, shelf) => {
    if (shelf === 0) {
      row(3, (_, t) => {
        ctx.fillStyle = '#2f1c18';
        ctx.fillRect(t * w - 1.5, -h, 3, h * 0.42);
        ctx.fillStyle = '#ffe6a3';
        ctx.beginPath();
        ctx.arc(t * w, -h * 0.5, w * 0.055, Math.PI, 0);
        ctx.fill();
      });
      return;
    }
    row(3, (i, t) => {
      ctx.fillStyle = '#35201c';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(t * w + side * w * 0.09, -h * 0.76, h * 0.14, 0, Math.PI * 2);
        ctx.ellipse(t * w + side * w * 0.1, 0, w * 0.052, h * 0.6, 0, Math.PI, 0);
        ctx.fill();
      }
      ctx.fillStyle = '#f7efe0';
      ctx.fillRect(t * w - w * 0.05, -h * 0.34, w * 0.1, h * 0.05);
      ctx.fillStyle = i % 2 ? '#d14b3f' : '#4d8a94';
      ctx.fillRect(t * w - w * 0.015, -h * 0.48, w * 0.03, h * 0.14);
    });
  },
  washing: (ctx, w, h) =>
    row(4, (i, t) => {
      ctx.fillStyle = '#eef3f5';
      ctx.fillRect(t * w - w * 0.105, -h * 0.96, w * 0.21, h * 0.96);
      ctx.fillStyle = '#4b5b6b';
      ctx.beginPath();
      ctx.arc(t * w, -h * 0.44, w * 0.075, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INKS[i % 5];
      ctx.beginPath();
      ctx.arc(t * w, -h * 0.44, w * 0.056, 0.4 * i, Math.PI + 0.4 * i);
      ctx.fill();
    }),
  bank: (ctx, w, h, shelf) => {
    if (shelf === 0) return;
    ctx.fillStyle = '#5c3a24';
    ctx.fillRect(w * 0.08, -h * 0.5, w * 0.84, h * 0.5);
    ctx.fillStyle = '#e6b85c';
    ctx.fillRect(w * 0.08, -h * 0.56, w * 0.84, h * 0.07);
    row(3, (_, t) => {
      ctx.fillStyle = '#2c2028';
      ctx.beginPath();
      ctx.arc(t * w, -h * 0.86, h * 0.12, 0, Math.PI * 2);
      ctx.ellipse(t * w, -h * 0.5, w * 0.06, h * 0.26, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#35c08a';
      ctx.beginPath();
      ctx.ellipse(t * w + w * 0.1, -h * 0.7, w * 0.045, h * 0.1, 0, Math.PI, 0);
      ctx.fill();
    });
  },
  cheese: (ctx, w, h, shelf) =>
    row(5, (i, t) => {
      ctx.fillStyle = ['#f2c14e', '#f7e3a1', '#e08a3a', '#fbf1d4'][(i + shelf) % 4];
      ctx.beginPath();
      if ((i + shelf) % 2) {
        ctx.moveTo(t * w - w * 0.08, 0);
        ctx.lineTo(t * w + w * 0.08, 0);
        ctx.lineTo(t * w + w * 0.08, -h * 0.5);
      } else ctx.ellipse(t * w, -h * 0.16, w * 0.075, h * 0.17, 0, 0, Math.PI * 2);
      ctx.fill();
    }),
};

export function shopfront({ name, goods, paint, letters }: Shop, night: boolean, mirrored = false): Painter {
  return (ctx, glow, w, h) => {
    ctx.fillStyle = paint;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fillRect(0, h * 0.2, w, 5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(0, 0, w, 6);
    ctx.fillRect(0, h * 0.19, w, 4);
    for (const target of night ? [ctx, glow] : [ctx]) {
      target.fillStyle = letters;
      lettering(target, name, w / 2, h * 0.105, w * 0.88, h * 0.125);
    }
    const doorX = mirrored ? w * 0.04 : w * 0.76;
    const glassX = mirrored ? w * 0.27 : w * 0.05;
    const [glassY, glassW, glassH] = [h * 0.255, w * 0.68, h * 0.56];
    for (const target of night ? [ctx, glow] : [ctx]) {
      for (const [x, y, dw, dh] of [
        [glassX, glassY, glassW, glassH],
        [doorX + w * 0.025, glassY, w * 0.15, h * 0.52],
      ]) {
        target.save();
        target.beginPath();
        target.rect(x, y, dw, dh);
        target.clip();
        const room = target.createLinearGradient(0, y, 0, y + dh);
        room.addColorStop(0, night ? '#fff0c0' : '#e4d3ae');
        room.addColorStop(0.5, night ? '#f7bf6d' : '#a98f6b');
        room.addColorStop(1, night ? '#9c5a2c' : '#4c4038');
        target.fillStyle = room;
        target.fillRect(x, y, dw, dh);
        if (x === glassX) {
          for (const shelf of [0, 1]) {
            target.save();
            target.translate(x + dw * 0.03, y + dh * (shelf ? 0.97 : 0.47));
            STOCK[goods](target, dw * 0.94, dh * 0.42, shelf);
            target.restore();
            target.fillStyle = '#4a2f22';
            target.fillRect(x, y + dh * (shelf ? 0.97 : 0.47), dw, 4);
          }
        }
        target.fillStyle = target === glow ? 'rgba(0, 0, 0, 0.1)' : 'rgba(255, 255, 255, 0.12)';
        target.beginPath();
        target.moveTo(x + dw * 0.1, y + dh);
        target.lineTo(x + dw * 0.5, y);
        target.lineTo(x + dw * 0.72, y);
        target.lineTo(x + dw * 0.32, y + dh);
        target.fill();
        target.restore();
      }
    }
    ctx.strokeStyle = letters;
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 3;
    ctx.strokeRect(glassX - 4, glassY - 4, glassW + 8, glassH + 8);
    ctx.globalAlpha = 1;
    ctx.fillStyle = paint;
    for (const target of night ? [ctx, glow] : [ctx]) {
      target.fillStyle = target === glow ? '#000' : paint;
      for (const t of [1 / 3, 2 / 3]) target.fillRect(glassX + glassW * t - 4, glassY, 8, glassH);
      target.fillRect(glassX, glassY + glassH * 0.2, glassW, 5);
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(glassX + 6, h * 0.87, glassW - 12, h * 0.09);
    ctx.fillRect(doorX + w * 0.025, h * 0.8, w * 0.15, h * 0.2);
    ctx.fillStyle = '#e9bf62';
    ctx.fillRect(doorX + w * (mirrored ? 0.03 : 0.155), h * 0.52, 5, h * 0.12);
  };
}

export function board(text: string, background: string, ink: string, night: boolean, font?: string): Painter {
  return (ctx, glow, w, h) => {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    const lines = text.split('\n');
    for (const target of night ? [ctx, glow] : [ctx]) {
      target.fillStyle = ink;
      lines.forEach((line, i) => {
        lettering(
          target,
          line,
          w / 2,
          (h * (i + 0.5 + (lines.length - 1) * 0.04)) / lines.length,
          w * 0.86,
          h / lines.length / 1.45,
          font
        );
      });
    }
  };
}
