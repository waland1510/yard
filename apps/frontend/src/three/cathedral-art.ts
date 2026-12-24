import { paintTexture } from './canvas-textures';
import { makeRng } from './rng';

export function cathedralClock() {
  return paintTexture(512, 512, (ctx) => {
    ctx.translate(256, 256);
    ctx.fillStyle = '#19202b';
    ctx.fillRect(-256, -256, 512, 512);
    ctx.strokeStyle = '#efbd61';
    ctx.fillStyle = '#ffe398';
    ctx.lineWidth = 9;
    for (const r of [250, 154]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.font = 'bold 59px Georgia, serif';
    ctx.textAlign = 'center';
    for (const number of ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']) {
      ctx.fillText(number, 0, -179);
      ctx.rotate(Math.PI / 6);
    }
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(-108, -49);
    ctx.lineTo(0, 0);
    ctx.lineTo(118, -144);
    ctx.stroke();
    ctx.fillRect(-16, -16, 32, 32);
  });
}

export function cathedralInscription() {
  return paintTexture(1536, 82, (ctx) => {
    ctx.textAlign = 'center';
    ctx.font = 'bold 84px Georgia, serif';
    ctx.fillStyle = 'rgba(255, 240, 212, 0.75)';
    ctx.fillText('ST PAUL’S  CATHEDRAL', 769, 73, 1500);
    ctx.fillStyle = '#2b201b';
    ctx.fillText('ST PAUL’S  CATHEDRAL', 768, 70, 1500);
  });
}

export function cathedralGlass(sharpness: number) {
  const rng = makeRng(1675);
  return paintTexture(256 * sharpness, 512 * sharpness, (ctx) => {
    const pane = (x: number, y: number, w: number, h: number) =>
      ctx.fillRect(x * sharpness, y * sharpness, w * sharpness, h * sharpness);
    ctx.fillStyle = '#17181d';
    pane(0, 0, 256, 512);
    for (let row = 0; row < 26; row++) {
      for (let col = 0; col < 12; col++) {
        const [warm, tone] = [Math.max(0, (row - 9) / 17) * (0.35 + 0.65 * rng()), 26 + rng() * 30];
        ctx.fillStyle = `rgb(${Math.round(tone + warm * 118)}, ${Math.round(tone * 1.04 + warm * 66)}, ${Math.round(tone * 1.16 + warm * 16)})`;
        pane(3 + 21 * col, 3 + 19.6 * row, 19, 17.4);
      }
    }
    ctx.fillStyle = '#1b1715';
    for (const x of [80, 164]) pane(x, 0, 9, 512);
    for (const y of [120, 238, 356]) pane(0, y, 256, 7);
  });
}
