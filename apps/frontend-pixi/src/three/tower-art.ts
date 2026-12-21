import { paintTexture } from './canvas-textures';
import { makeRng, pickFrom } from './rng';

export function limestone() {
  const random = makeRng(128);
  return paintTexture(512, 512, (ctx) => {
    ctx.fillStyle = '#585953';
    ctx.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 16; row++) {
      const count = 6 + Math.floor(random() * 5);
      const step = 512 / count;
      const start = -step * random();
      for (let i = 0; i <= count; i++) {
        const x = start + step * i;
        const y = row * 32;
        ctx.fillStyle = pickFrom(random, ['#a19f95', '#bdb8ac', '#c7c5ba', '#b9b7b1', '#d2cdc0', '#aeada6']);
        ctx.fillRect(x, y, step - 1.3, 30.6);
        ctx.fillStyle = 'rgba(255,255,242,.38)';
        ctx.fillRect(x, y, step - 2, 2);
        ctx.fillStyle = 'rgba(30,24,17,.22)';
        ctx.fillRect(x, y + 28, step - 1, 2.5);
        ctx.fillRect(x + step - 4, y, 2, 30);
      }
    }
    for (let i = 0; i < 17000; i++) {
      ctx.fillStyle = random() < 0.5 ? 'rgba(37,30,18,.14)' : 'rgba(255,255,247,.2)';
      ctx.fillRect(random() * 512, random() * 512, random() * 7, random() * 4);
    }
  });
}

export function gateTitle() {
  return paintTexture(1024, 128, (ctx) => {
    ctx.fillStyle = '#130f0e';
    ctx.fillRect(0, 0, 1024, 128);
    ctx.strokeStyle = '#b19354';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 1012, 116);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe2a5';
    ctx.font = 'bold 79px Georgia, serif';
    ctx.fillText('TOWER OF LONDON', 512, 91, 940);
  });
}

export function royalBanner() {
  return paintTexture(256, 512, (ctx) => {
    ctx.fillStyle = '#970f1b';
    ctx.fillRect(0, 0, 256, 512);
    ctx.strokeStyle = '#ffc555';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 0, 236, 500);
    ctx.fillStyle = '#ffd479';
    ctx.beginPath();
    ctx.moveTo(58, 170);
    for (const [x, y] of [
      [42, 81],
      [94, 132],
      [128, 62],
      [162, 132],
      [214, 81],
      [198, 170],
    ])
      ctx.lineTo(x, y);
    ctx.fill();
    ctx.fillRect(58, 178, 140, 12);
    for (const y of [250, 340, 430]) {
      ctx.beginPath();
      ctx.moveTo(128, y - 38);
      ctx.lineTo(153, y);
      ctx.lineTo(128, y + 38);
      ctx.lineTo(103, y);
      ctx.fill();
      ctx.fillRect(72, y - 5, 112, 10);
    }
    for (let x = 0; x < 256; x++) {
      ctx.fillStyle = `rgba(25,0,0,${0.24 + 0.23 * Math.cos(x * 0.11)})`;
      ctx.fillRect(x, 0, 1, 512);
    }
  });
}
