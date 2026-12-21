// Locally owned artwork for the bookshop, terraces and detective's rooms.
import { paintTexture } from './canvas-textures';
import { makeRng, pickFrom } from './rng';

export function brickwork() {
  const random = makeRng(221);
  return paintTexture(512, 512, (ctx) => {
    ctx.fillStyle = '#8c776e';
    ctx.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 32; row++) {
      for (let col = -1; col < 13; col++) {
        const x = ((col + (row % 2) * 0.5) * 512) / 13;
        ctx.fillStyle = pickFrom(random, ['#854b3c', '#633832', '#704038', '#7f453b', '#844033', '#71403b']);
        ctx.fillRect(x, row * 16, 38, 14.6);
        ctx.fillStyle = 'rgba(24,13,18,.32)';
        ctx.fillRect(x, row * 16 + 12, 38, 3);
      }
    }
    for (let i = 0; i < 18000; i++) {
      ctx.fillStyle = random() > 0.5 ? 'rgba(255,177,99,.11)' : 'rgba(23,9,19,.16)';
      ctx.fillRect(random() * 512, random() * 512, random() * 5, 2);
    }
  });
}

export function bookWindow() {
  const random = makeRng(1895);
  return paintTexture(1024, 512, (ctx) => {
    ctx.fillStyle = '#4b2217';
    ctx.fillRect(0, 0, 1024, 512);
    for (let shelf = 0; shelf < 5; shelf++) {
      const bottom = 92 + shelf * 102;
      for (let x = 0; x < 1024; ) {
        const w = 9 + random() * 17;
        const h = 49 + random() * 40;
        ctx.fillStyle = pickFrom(random, ['#822a18', '#946224', '#365147', '#743824', '#9a3922', '#242832']);
        ctx.fillRect(x, bottom - h, w, h);
        ctx.fillStyle = '#e5b05d';
        for (const y of [bottom - h + 6, bottom - h + 12, bottom - 6]) ctx.fillRect(x + 1, y, w - 2, 2);
        ctx.fillRect(x + 3, bottom - h + 21, w - 6, 6);
        x += w + 2;
      }
      ctx.fillStyle = '#271414';
      ctx.fillRect(0, bottom, 1024, 10);
      ctx.fillStyle = '#ba6e31';
      ctx.fillRect(0, bottom, 1024, 3);
    }
    for (const x of [164, 512, 860]) {
      const glow = ctx.createRadialGradient(x, 62, 0, x, 82, 265);
      glow.addColorStop(0, '#fff3ab');
      glow.addColorStop(0.27, 'rgba(255,178,69,.62)');
      glow.addColorStop(1, 'rgba(246,119,25,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 265, 0, 530, 512);
      ctx.fillStyle = '#23181a';
      ctx.fillRect(x - 3, 0, 6, 53);
      ctx.beginPath();
      ctx.moveTo(x - 44, 73);
      ctx.lineTo(x, 35);
      ctx.lineTo(x + 44, 73);
      ctx.fill();
    }
    // A brass globe and a few books lying open in the display.
    ctx.strokeStyle = '#ffc477';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(505, 355, 92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#192c2b';
    ctx.beginPath();
    ctx.arc(505, 355, 77, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d29a53';
    ctx.lineWidth = 4;
    for (const w of [25, 54, 76]) {
      ctx.beginPath();
      ctx.ellipse(505, 355, w, 76, 0.32, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#271514';
    ctx.fillRect(496, 441, 18, 70);
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = i % 2 ? '#762922' : '#d69957';
      ctx.fillRect(60 + random() * 45, 494 - i * 16, 159, 15);
    }
  });
}

export function sashGlass() {
  return paintTexture(256, 384, (ctx) => {
    const glow = ctx.createRadialGradient(140, 277, 14, 129, 216, 275);
    glow.addColorStop(0, '#ffe3a0');
    glow.addColorStop(0.65, '#e88b3f');
    glow.addColorStop(1, '#81453a');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 256, 384);
    for (const side of [0, 256]) {
      ctx.save();
      ctx.translate(side, 0);
      if (side) ctx.scale(-1, 1);
      ctx.fillStyle = '#512529';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(104, 0);
      ctx.bezierCurveTo(88, 99, 66, 142, 29, 220);
      ctx.lineTo(68, 384);
      ctx.lineTo(0, 384);
      ctx.fill();
      ctx.fillStyle = '#be7e3a';
      ctx.fillRect(0, 215, 33, 9);
      ctx.restore();
    }
  });
}

export function streetPlate() {
  return paintTexture(1024, 194, (ctx) => {
    ctx.fillStyle = '#f6ebce';
    ctx.fillRect(0, 0, 1024, 194);
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#151920';
    ctx.strokeRect(8, 8, 1008, 178);
    ctx.font = 'bold 134px Georgia, serif';
    ctx.fillStyle = '#131525';
    ctx.textBaseline = 'middle';
    ctx.fillText('BAKER STREET', 36, 105, 781);
    ctx.font = 'bold 68px Georgia, serif';
    ctx.fillStyle = '#962d24';
    ctx.fillText('NW1', 838, 123, 149);
  });
}
