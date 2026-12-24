import { paintTexture } from './canvas-textures';
import { makeRng } from './rng';

// Three transparent illustrations. Their skies, sun, moving bubbles and
// sound waves are generated on the GPU without repainting a canvas per frame.
export function billboardArt() {
  return paintTexture(3072, 1024, (c) => {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const random = makeRng(79);
    function disk(x: number, y: number, r: number, colour: string) {
      c.fillStyle = colour;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }
    // Citrus soda, with a metallic lip and hand-lettered diagonal stripe.
    c.save();
    c.translate(512, 500);
    c.rotate(-0.235);
    const foil = c.createLinearGradient(-180, 0, 180, 0);
    for (const [x, colour] of [
      [0, '#850d17'],
      [0.19, '#fc3515'],
      [0.31, '#ff8343'],
      [0.63, '#ef2716'],
      [1, '#820515'],
    ] as const)
      foil.addColorStop(x, colour);
    c.fillStyle = foil;
    c.beginPath();
    c.moveTo(-148, -340);
    c.lineTo(-180, -293);
    c.lineTo(-180, 284);
    c.lineTo(-150, 336);
    c.lineTo(150, 336);
    c.lineTo(180, 284);
    c.lineTo(180, -293);
    c.lineTo(148, -340);
    c.fill();
    for (const y of [-338, 334]) {
      c.fillStyle = '#a09cba';
      c.fillRect(-155, y - 9, 310, 21);
      c.fillStyle = '#fff4c0';
      c.fillRect(-155, y - 9, 310, 8);
    }
    for (let i = 0; i < 120; i++) disk(random() * 342 - 171, random() * 566 - 283, random() * 5 + 1, '#fff5bd6b');
    c.fillStyle = '#ffed91';
    c.font = '900 44px Arial';
    c.fillText('SPARKLING', 0, -222);
    disk(0, 159, 94, '#fff393');
    disk(0, 159, 78, '#ff9514');
    c.strokeStyle = '#fff5a7';
    c.lineWidth = 5;
    for (let i = 0; i < 8; i++) {
      c.beginPath();
      c.moveTo(0, 159);
      c.lineTo(83 * Math.cos((i * Math.PI) / 4), 159 + 83 * Math.sin((i * Math.PI) / 4));
      c.stroke();
    }
    c.rotate(-0.1);
    c.fillStyle = '#7e1328';
    c.font = 'italic 900 148px Arial';
    c.fillText('ZEST', -6, -27, 352);
    c.fillStyle = '#fffbe3';
    c.fillText('ZEST', 0, -40, 352);
    c.restore();
    c.fillStyle = '#fff7c6';
    c.font = '900 47px Arial';
    c.fillText('S I C I L I A N   O R A N G E', 512, 939, 850);

    // A skyline cut out against the weather and sun of the central display.
    c.save();
    c.translate(1024, 0);
    c.fillStyle = '#fff9eb';
    c.shadowColor = '#401145';
    c.shadowBlur = 15;
    c.font = '900 145px Arial';
    c.fillText('PICCADILLY', 512, 153, 924);
    c.font = 'bold 65px Arial';
    c.fillText('C  I  R  C  U  S', 512, 286, 535);
    c.fillRect(128, 281, 139, 5);
    c.fillRect(757, 281, 139, 5);
    c.shadowBlur = 0;
    for (let i = 0; i < 68; i++) {
      const x = i * 15.2;
      const h = 56 + random() * 120;
      c.fillStyle = '#321743';
      c.fillRect(x, 1024 - h, 16, h);
      c.fillStyle = '#ffa554';
      for (let y = 1038 - h; y < 1024; y += 15) if (random() > 0.4) c.fillRect(x + 3, y, 5, 7);
    }
    c.strokeStyle = '#37183e';
    c.lineWidth = 8;
    c.beginPath();
    c.ellipse(807, 776, 113, 155, 0, 0, 2 * Math.PI);
    c.stroke();
    for (let i = 0; i < 28; i++) {
      const a = (i * Math.PI) / 14;
      const x = 807 + Math.cos(a) * 113,
        y = 776 + Math.sin(a) * 155;
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(807, 776);
      c.lineTo(x, y);
      c.stroke();
      disk(x, y, 7, '#451c4b');
    }
    c.fillStyle = '#31153d';
    c.fillRect(119, 713, 85, 275);
    c.fillRect(111, 700, 101, 14);
    c.beginPath();
    c.moveTo(110, 700);
    c.lineTo(139, 630);
    c.lineTo(139, 592);
    c.lineTo(161, 505);
    c.lineTo(184, 592);
    c.lineTo(184, 630);
    c.lineTo(213, 700);
    c.fill();
    c.fillRect(128, 590, 67, 9);
    c.fillRect(128, 625, 67, 10);
    c.fillRect(158, 468, 6, 64);
    c.fillRect(109, 831, 104, 11);
    c.fillRect(116, 663, 6, 53);
    c.fillRect(201, 663, 6, 53);
    c.fillStyle = '#ff9d54';
    for (let i = 0; i < 4; i++) c.fillRect(129 + i * 19, 850, 8, 84);
    for (let i = 0; i < 3; i++) c.fillRect(143 + i * 13, 603, 6, 17);
    c.fillRect(114, 720, 96, 5);
    c.fillRect(114, 819, 96, 4);
    disk(161, 776, 34, '#ffd178');
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(161, 752);
    c.lineTo(161, 776);
    c.lineTo(176, 782);
    c.stroke();
    c.restore();

    // Chrome studio headphones suspended above the spectrum display.
    c.save();
    c.translate(2560, 461);
    c.rotate(0.15);
    for (const [width, colour] of [
      [89, '#080c3d'],
      [68, '#498fff'],
      [54, '#060e36'],
    ] as const) {
      c.strokeStyle = colour;
      c.lineWidth = width;
      c.beginPath();
      c.arc(0, 0, 286, Math.PI, 2 * Math.PI);
      c.stroke();
    }
    for (const side of [-1, 1]) {
      c.save();
      c.translate(273 * side, 88);
      c.rotate(side * 0.29);
      for (const [w, h, x, colour] of [
        [94, 159, 0, '#98ffff'],
        [90, 153, 0, '#243cae'],
        [68, 129, 15, '#101354'],
        [55, 176, -65, '#08082d'],
      ] as const) {
        c.fillStyle = colour;
        c.beginPath();
        c.ellipse(x * side, 0, w, h, 0, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = '#2bf5ff';
      c.fillRect(14 * side - 5, -61, 10, 122);
      c.restore();
    }
    c.restore();
    c.fillStyle = '#e4ffff';
    c.font = 'italic 900 108px Arial';
    c.fillText('PULSE', 2560, 833);
    c.font = '900 52px Arial';
    c.fillText('S T E R E O    /    0 1', 2560, 933);
  });
}

export function cinemaArcade() {
  return paintTexture(768, 432, (c) => {
    const glow = c.createLinearGradient(0, 0, 0, 432);
    glow.addColorStop(0, '#69312e');
    glow.addColorStop(0.28, '#ffdb8a');
    glow.addColorStop(0.71, '#b45a41');
    glow.addColorStop(1, '#421833');
    c.fillStyle = glow;
    c.fillRect(0, 0, 768, 432);
    for (let i = 0; i < 6; i++) {
      const left = i * 128;
      c.fillStyle = 'rgba(255,246,194,.25)';
      c.beginPath();
      c.moveTo(left, 149);
      c.lineTo(left + 106, 149);
      c.lineTo(left, 329);
      c.fill();
      c.fillStyle = '#23162b';
      c.fillRect(left, 0, 11, 432);
      c.fillRect(left + 62, 0, 5, 85);
      c.beginPath();
      c.moveTo(left + 28, 92);
      c.lineTo(left + 64, 53);
      c.lineTo(left + 100, 92);
      c.fill();
      c.fillStyle = '#fff3b2';
      c.fillRect(left + 31, 92, 67, 10);
      c.fillRect(left + 15, 227, 6, 93);
    }
    c.fillStyle = '#241427';
    c.fillRect(0, 133, 768, 17);
    c.fillRect(0, 389, 768, 43);
    for (const x of [32, 544]) {
      c.fillStyle = '#ffc264';
      c.fillRect(x, 160, 196, 222);
      c.fillStyle = '#2e2348';
      c.fillRect(x + 5, 165, 186, 212);
      c.fillStyle = x === 32 ? '#fe5851' : '#6ddffc';
      c.beginPath();
      c.arc(x + 98, 249, 64, 0, 2 * Math.PI);
      c.fill();
      c.fillStyle = '#130d29';
      for (let i = 0; i < 9; i++) {
        const h = 39 + 40 * Math.sin(i * 3.8 + x);
        c.fillRect(x + 8 + i * 20, 325 - h, 20, h);
      }
      c.fillStyle = '#ffd4a7';
      c.font = 'bold 30px Georgia';
      c.textAlign = 'center';
      c.fillText(x === 32 ? 'SUNSET' : 'MIDNIGHT', x + 98, 354);
    }
  });
}

const SHOPS = [
  { name: 'HUMBUG & CO', neon: '#ff9ac2' },
  { name: 'CURIOS', neon: '#ffd27a' },
  { name: 'CAFE LUMEN', neon: '#ffb45e' },
  { name: 'TICKETS', neon: '#ff6a5c' },
  { name: 'NIGHT NEWS', neon: '#fff0c4' },
  { name: 'PULSE HI-FI', neon: '#6fd4ff' },
  { name: 'TOP HAT', neon: '#9fe8c0' },
] as const;

export function shopBills() {
  return paintTexture(1024, 768, (c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, 1024, 768);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '700 74px Arial';
    c.shadowBlur = 16;
    SHOPS.forEach(({ name, neon }, i) => {
      c.shadowColor = neon;
      c.fillStyle = neon;
      c.fillText(name, 256 + (i % 2) * 512, 52 + Math.floor(i / 2) * 96, 470);
    });
    c.shadowBlur = 0;
    for (const [x, title, sky, disc] of [
      [512, 'SUNSET', '#4a1d3c', '#fe6a51'],
      [768, 'MIDNIGHT', '#131f45', '#7fd6ee'],
    ] as const) {
      c.fillStyle = sky;
      c.fillRect(x, 384, 256, 384);
      c.fillStyle = disc;
      c.beginPath();
      c.arc(x + 128, 536, 84, 0, 2 * Math.PI);
      c.fill();
      c.fillStyle = '#130d29';
      for (let i = 0; i < 9; i++) {
        const h = 50 + 52 * Math.sin(i * 3.8 + x);
        c.fillRect(x + i * 29, 660 - h, 29, h + 10);
      }
      c.fillRect(x, 660, 256, 108);
      c.fillStyle = '#ffd4a7';
      c.font = 'bold 40px Georgia, serif';
      c.fillText(title, x + 128, 702, 230);
      c.font = '17px Arial';
      c.fillText('T O N I G H T   A T   8', x + 128, 738, 220);
    }
  });
}
