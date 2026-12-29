import { paintTexture } from './canvas-textures';
import { paintBills, SHEET } from './oxford-bills';
import { makeRng, pickFrom } from './rng';

type Painter = CanvasRenderingContext2D;

function neon(c: Painter, glow: string, x: number, y: number, label: string, font: string, width: number) {
  c.save();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = font;
  c.shadowColor = glow;
  c.shadowBlur = 26;
  c.fillStyle = glow;
  c.fillText(label, x, y, width);
  c.shadowBlur = 9;
  c.fillStyle = '#fff8f0';
  c.fillText(label, x, y, width);
  c.restore();
}

const RIBBON = { top: 380, height: 350 } as const;

function paintRibbon(c: Painter, random: () => number) {
  const band = c.createLinearGradient(0, 0, 2400, 0);
  band.addColorStop(0, '#eb135a');
  band.addColorStop(0.31, '#530845');
  band.addColorStop(0.53, '#190c3b');
  band.addColorStop(0.69, '#281466');
  band.addColorStop(1, '#0096cf');
  c.fillStyle = band;
  c.fillRect(0, RIBBON.top, 2400, RIBBON.height);
  for (let side = 0; side < 2; side++) {
    c.save();
    if (side) {
      c.translate(2400, 0);
      c.scale(-1, 1);
    }
    c.shadowColor = side ? '#00edff' : '#ff2695';
    c.shadowBlur = 12;
    for (let j = 0; j < 7; j++) {
      c.beginPath();
      c.moveTo(-15, 451 + j * 31);
      c.bezierCurveTo(196, 176 + j * 81, 287, 871 - j * 42, 536, 568 - j * 15);
      c.strokeStyle = side ? '#87ffff' : '#ff91d8';
      c.lineWidth = 6;
      c.stroke();
    }
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.moveTo(527 + i * 43, 490);
      c.lineTo(573 + i * 43, 552);
      c.lineTo(527 + i * 43, 614);
      c.strokeStyle = side ? '#54ffff' : '#ffb951';
      c.lineWidth = 12;
      c.stroke();
    }
    c.restore();
  }
  neon(c, '#ff3686', 1200, 555, 'OXFORD CIRCUS', '900 126px Arial, sans-serif', 1030);
  neon(c, '#9e67ff', 1200, 662, 'L O N D O N   /   W 1', '900 66px Arial, sans-serif', 700);
  for (let i = 0; i < 360; i++) {
    const x = random() * 2400;
    if (x > 535 && x < 1865) continue;
    c.fillStyle = '#ffdacf';
    c.fillRect(x, 397 + random() * 305, 3, 3);
  }
}

export function oxfordRibbon() {
  return paintTexture(3072, 448, (c) => {
    c.scale(3072 / 2400, 448 / RIBBON.height);
    c.translate(0, -RIBBON.top);
    paintRibbon(c, makeRng(67));
  });
}

// A curved panorama. The same artwork is sampled by the road reflections.
export function oxfordFront() {
  const random = makeRng(67);
  return paintTexture(3072, 1536, (c) => {
    c.scale(3072 / 2400, 1536 / 1200);
    const wall = c.createLinearGradient(0, 0, 2400, 0);
    wall.addColorStop(0, '#611f49');
    wall.addColorStop(0.5, '#2e2141');
    wall.addColorStop(1, '#143e62');
    c.fillStyle = wall;
    c.fillRect(0, 0, 2400, 1200);
    // Illuminated arched windows and stone surrounds above the theatre.
    for (let i = 0; i < 15; i++) {
      const x = 80 + i * 160;
      const warm = random() > 0.35;
      c.beginPath();
      c.arc(x, 134, 53, Math.PI, Math.PI * 2);
      c.lineTo(x + 53, 327);
      c.lineTo(x - 53, 327);
      c.closePath();
      const window = c.createLinearGradient(0, 58, 0, 325);
      window.addColorStop(0, warm ? '#883141' : '#311b59');
      window.addColorStop(0.49, warm ? '#ffaf60' : '#55559b');
      window.addColorStop(1, warm ? '#ec6744' : '#263365');
      c.fillStyle = window;
      c.fill();
      c.lineWidth = 10;
      c.strokeStyle = '#140f2b';
      c.stroke();
      c.fillStyle = '#1f132b';
      for (const dx of [-23, 18]) c.fillRect(x + dx, 90, 6, 238);
      for (const y of [140, 233]) c.fillRect(x - 55, y, 110, 9);
      for (let j = 0; j < 9; j++) {
        const h = random() * 56;
        c.fillRect(x - 53 + j * 12, 332 - h, 11, h);
      }
      c.fillStyle = '#eb9577';
      c.fillRect(x - 65, 330, 130, 5);
      c.fillRect(x - 12, 58, 24, 26);
    }
    paintRibbon(c, random);
    // Record sleeves, vinyl and listening booths on the pink side.
    for (let i = 0; i < 3; i++) {
      const x = i * 280;
      c.fillStyle = '#210e2c';
      c.fillRect(x, 743, 280, 457);
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 5; col++) {
          const left = x + 13 + col * 52;
          const top = 867 + row * 54;
          c.fillStyle = pickFrom(random, ['#e63d61', '#ffab49', '#84247f', '#ed6383', '#692fc2', '#371856']);
          c.fillRect(left, top, 46, 46);
          c.fillStyle = '#190b34';
          c.fillRect(left + 6, top + 6, 31, 5);
          c.fillRect(left + 6, top + 14, 21, 3);
        }
      }
      for (const r of [102, 86, 72, 55, 37, 9]) {
        c.beginPath();
        c.arc(x + 140, 995, r, 0, Math.PI * 2);
        c.fillStyle = r === 37 ? '#ff4682' : '#140b25';
        c.fill();
        c.lineWidth = r === 102 ? 6 : 2;
        c.strokeStyle = r === 102 ? '#ff90a7' : '#633451';
        c.stroke();
      }
      c.fillStyle = '#ff4d8a';
      c.fillRect(x, 1136, 280, 10);
    }
    neon(c, '#ff0059', 495, 805, 'V I N Y L', 'bold 85px Arial', 600);

    // Theatre lobby seen through brass-framed glass doors.
    const lobby = c.createLinearGradient(0, 855, 0, 1195);
    lobby.addColorStop(0, '#ffda94');
    lobby.addColorStop(0.6, '#d75a27');
    lobby.addColorStop(1, '#48132e');
    c.fillStyle = lobby;
    c.fillRect(840, 740, 720, 460);
    for (let x = 840; x < 1560; x += 120) {
      c.fillStyle = '#30132d';
      c.fillRect(x, 893, 120, 254);
      c.fillStyle = lobby;
      c.fillRect(x + 10, 902, 100, 232);
      c.fillStyle = '#ffc683';
      c.fillRect(x + 14, 940, 5, 173);
      c.fillRect(x + 100, 940, 5, 173);
      c.fillStyle = '#662042';
      c.fillRect(x + 94, 1002, 9, 67);
      c.beginPath();
      c.moveTo(x + 10, 909);
      c.lineTo(x + 73, 909);
      c.lineTo(x + 10, 1090);
      c.fillStyle = 'rgba(255,244,220,.24)';
      c.fill();
    }
    // Fashion windows with lit rails and suspended clothes.
    c.fillStyle = '#031933';
    c.fillRect(1560, 743, 840, 457);
    neon(c, '#00ccff', 1905, 805, 'M O D E', 'italic 900 90px Arial', 630);
    for (let i = 0; i < 3; i++) {
      const x = 1560 + i * 280;
      const light = c.createRadialGradient(x + 140, 925, 0, x + 140, 925, 245);
      light.addColorStop(0, '#91ffff');
      light.addColorStop(1, '#0b4589');
      c.fillStyle = light;
      c.fillRect(x + 10, 861, 260, 279);
      c.fillStyle = '#101336';
      c.fillRect(x + 10, 896, 260, 7);
      for (let j = 0; j < 6; j++) {
        const left = x + 32 + j * 36;
        c.fillRect(left, 898, 3, 33);
        c.beginPath();
        c.moveTo(left, 918);
        c.lineTo(left - 24, 943);
        c.lineTo(left - 38, 1074);
        c.lineTo(left + 28, 1074);
        c.lineTo(left + 20, 939);
        c.closePath();
        c.fillStyle = pickFrom(random, ['#0a2144', '#353893', '#e3cbfd', '#ff537d', '#105e85']);
        c.fill();
        c.strokeStyle = '#191c44';
        c.lineWidth = 3;
        c.stroke();
      }
      c.fillStyle = '#78ffff';
      c.fillRect(x, 1136, 280, 10);
    }
  });
}

export function marquee(shops: boolean) {
  return paintTexture(SHEET.width, shops ? SHEET.height : SHEET.row, (c) => {
    c.fillStyle = '#340829';
    c.fillRect(0, 0, 1024, 132);
    neon(c, '#ff8811', 512, 70, '★    MIDNIGHT   LIVE    ★', '900 78px Arial', 910);
    c.fillStyle = '#fff7b0';
    for (let i = 0; i < 40; i++) {
      for (const y of [10, 122]) {
        c.beginPath();
        c.arc(13 + i * 25.6, y, 5, 0, Math.PI * 2);
        c.fill();
      }
    }
    if (!shops) return;
    c.fillStyle = '#000000';
    c.fillRect(0, 132, 1024, 132);
    neon(c, '#ff0059', 256, 200, 'V I N Y L', 'bold 92px Arial', 480);
    neon(c, '#00ccff', 768, 200, 'M O D E', 'italic 900 96px Arial', 480);
    paintBills(c);
  });
}
