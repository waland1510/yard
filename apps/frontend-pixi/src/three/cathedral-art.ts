import { paintTexture } from './canvas-textures';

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
  return paintTexture(1536, 96, (ctx) => {
    ctx.fillStyle = '#392922';
    ctx.fillRect(0, 0, 1536, 96);
    ctx.fillStyle = '#ffeab2';
    ctx.textAlign = 'center';
    ctx.font = 'bold 78px Georgia, serif';
    ctx.fillText('ST PAUL’S  CATHEDRAL', 768, 75, 1460);
  });
}

export function cathedralGlass() {
  return paintTexture(128, 256, (ctx) => {
    ctx.fillStyle = '#352237';
    ctx.fillRect(0, 0, 128, 256);
    for (let row = 0; row < 14; row++) {
      for (let col = 0; col < 7; col++) {
        ctx.fillStyle = ['#ffd689', '#ad6437', '#ea964b', '#6d4440'][(row * row + col * 3) % 4];
        ctx.fillRect(4 + 17 * col, 4 + 18 * row, 14, 15);
      }
    }
    ctx.fillStyle = '#25191a';
    ctx.fillRect(59, 0, 10, 256);
    ctx.fillRect(0, 68, 128, 8);
    ctx.fillRect(0, 169, 128, 8);
  });
}
