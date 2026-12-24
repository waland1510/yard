import { paintTexture } from './canvas-textures';
import { makeRng } from './rng';

function star(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 ? r * 0.43 : r;
    const angle = (i * Math.PI) / 5;
    c.lineTo(x + Math.sin(angle) * radius, y - Math.cos(angle) * radius);
  }
  c.fill();
}

export function premiereSign() {
  return paintTexture(1536, 320, (c) => {
    const bg = c.createLinearGradient(0, 0, 0, 320);
    bg.addColorStop(0, '#fff6bf');
    bg.addColorStop(0.5, '#ffdf94');
    bg.addColorStop(1, '#fff5bd');
    c.fillStyle = bg;
    c.fillRect(0, 0, 1536, 320);
    c.fillStyle = '#dfa450';
    for (const y of [12, 24, 296, 308]) c.fillRect(0, y, 1536, 4);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#8e1323';
    c.font = 'bold 62px Arial';
    c.fillText('W O R L D   P R E M I E R E', 768, 84);
    for (const x of [130, 1406]) star(c, x, 162, 78);
    c.fillStyle = '#28121a';
    c.font = 'bold 132px Georgia, serif';
    c.fillText('THE LAST ALIBI', 768, 213, 1070);
  });
}

export function cinemaName() {
  return paintTexture(1536, 192, (c) => {
    c.fillStyle = '#300f20';
    c.fillRect(0, 0, 1536, 192);
    c.font = 'bold 152px Georgia, serif';
    c.shadowBlur = 18;
    c.shadowColor = '#ff5120';
    c.fillStyle = '#fff3aa';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('LEICESTER SQUARE', 768, 106, 1480);
  });
}

// Two original one-sheets for the same fictional London mystery.
export function alibiPoster(night: boolean) {
  const random = makeRng(night ? 197 : 89);
  return paintTexture(512, 896, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 670);
    sky.addColorStop(0, night ? '#081732' : '#400b21');
    sky.addColorStop(0.67, night ? '#1497a2' : '#ee4832');
    sky.addColorStop(1, '#fbae49');
    c.fillStyle = sky;
    c.fillRect(0, 0, 512, 896);
    c.fillStyle = '#ffe4a1';
    c.beginPath();
    c.arc(night ? 199 : 303, 312, 177, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = night ? '#0f3551' : '#831832';
    for (let i = 0; i < 26; i++) {
      const h = 140 * random();
      c.fillRect(i * 21, 493 - h, 24, h + 158);
    }
    // Clock tower on one side of the skyline, a lamplit street on the other.
    const x = night ? 93 : 415;
    c.fillStyle = '#150f24';
    c.fillRect(x - 26, 328, 52, 238);
    c.beginPath();
    c.moveTo(x - 36, 329);
    c.lineTo(x, 142);
    c.lineTo(x + 36, 329);
    c.fill();
    c.fillStyle = '#ffca68';
    c.beginPath();
    c.arc(x, 364, 20, 0, Math.PI * 2);
    c.fill();
    for (let i = 0; i < 3; i++) c.fillRect(x - 16 + 13 * i, 404, 6, 69);
    c.fillStyle = '#110e1c';
    c.fillRect(0, 506, 512, 390);
    c.save();
    c.translate(256, 311);
    if (night) c.scale(-1, 1);
    c.beginPath();
    c.moveTo(-235, 270);
    c.lineTo(-192, 172);
    c.lineTo(-66, 106);
    c.lineTo(-103, 61);
    c.lineTo(-56, 75);
    c.lineTo(-76, -52);
    c.lineTo(68, -48);
    c.lineTo(51, 66);
    c.lineTo(108, 46);
    c.lineTo(70, 105);
    c.lineTo(198, 179);
    c.lineTo(234, 270);
    c.fill();
    c.beginPath();
    c.ellipse(-6, -62, 157, 23, -0.09, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(-91, -67);
    c.lineTo(-67, -146);
    c.lineTo(40, -151);
    c.lineTo(78, -75);
    c.fill();
    c.fillStyle = night ? '#1a91a3' : '#ea4430';
    c.beginPath();
    c.moveTo(-105, 118);
    c.lineTo(-62, 134);
    c.lineTo(-7, 248);
    c.fill();
    c.restore();
    c.textAlign = 'center';
    c.fillStyle = '#ffe5ad';
    c.font = 'bold 25px Arial';
    c.fillText('A   L O N D O N   M Y S T E R Y', 256, 78, 436);
    c.font = 'bold 60px Georgia';
    c.fillText('THE LAST', 256, 646);
    c.font = 'bold 124px Georgia';
    c.fillText('ALIBI', 256, 758);
    c.fillStyle = '#cda468';
    c.fillRect(60, 790, 392, 3);
    c.font = '24px Arial';
    c.fillText('O N E   N I G H T   O N L Y', 256, 845);
    c.strokeStyle = '#f6ce7b';
    c.lineWidth = 6;
    c.strokeRect(10, 10, 492, 876);
  });
}

export function redCarpet() {
  const rng = makeRng(189);
  return paintTexture(512, 1536, (c) => {
    const velvet = c.createLinearGradient(0, 0, 512, 0);
    velvet.addColorStop(0, '#650618');
    velvet.addColorStop(0.15, '#cf0b2d');
    velvet.addColorStop(0.52, '#ed1233');
    velvet.addColorStop(0.86, '#c80723');
    velvet.addColorStop(1, '#690620');
    c.fillStyle = velvet;
    c.fillRect(0, 0, 512, 1536);
    for (let i = 0; i < 12000; i++) {
      c.fillStyle = i % 2 ? '#4b000523' : '#ff936517';
      c.fillRect(rng() * 512, rng() * 1536, rng() * 5, 2);
    }
    c.fillStyle = '#f2b451';
    for (const x of [10, 22, 488, 500]) c.fillRect(x, 0, 3, 1536);
    for (let y = 85; y < 1536; y += 137) {
      for (const x of [43, 469]) star(c, x, y, 12);
    }
    c.fillStyle = '#ffca7877';
    star(c, 256, 1355, 89);
  });
}

export function lobby() {
  return paintTexture(1024, 512, (c) => {
    const gold = c.createLinearGradient(0, 0, 0, 512);
    gold.addColorStop(0, '#7e3025');
    gold.addColorStop(0.35, '#ffeea7');
    gold.addColorStop(1, '#ad411f');
    c.fillStyle = gold;
    c.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 8; i++) {
      const x = i * 128;
      c.fillStyle = '#3c1420';
      c.fillRect(x, 0, 11, 512);
      c.fillRect(x + 61, 0, 6, 95);
      c.beginPath();
      c.arc(x + 64, 95, 21, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#fff9c2';
      c.beginPath();
      c.arc(x + 64, 103, 15, 0, Math.PI * 2);
      c.fill();
      c.fillRect(x + 15, 184, 4, 273);
      c.fillRect(x + 118, 184, 4, 273);
      c.fillStyle = '#62232a';
      c.fillRect(x + (i % 2 ? 21 : 106), 266, 8, 97);
      c.fillStyle = '#fffac646';
      c.beginPath();
      c.moveTo(x + 11, 154);
      c.lineTo(x + 116, 154);
      c.lineTo(x + 11, 362);
      c.fill();
    }
    c.fillStyle = '#481521';
    c.fillRect(0, 146, 1024, 14);
    c.fillRect(0, 469, 1024, 43);
  });
}

export function oneSheets() {
  return paintTexture(768, 384, (c) => {
    const films = [
      { title: 'HIGH TIDE', sky: '#16324a', low: '#d98a4e', ink: '#f3e2bd' },
      { title: 'THE GREEN LAMP', sky: '#14251c', low: '#6f8f3f', ink: '#efe6a8' },
      { title: 'MAYFAIR WALTZ', sky: '#4b1c33', low: '#d9a0a0', ink: '#fbead6' },
    ];
    films.forEach(({ title, sky, low, ink }, i) => {
      const x = i * 256;
      const wash = c.createLinearGradient(0, 0, 0, 384);
      wash.addColorStop(0, sky);
      wash.addColorStop(0.78, low);
      wash.addColorStop(1, sky);
      c.fillStyle = wash;
      c.fillRect(x, 0, 256, 384);
      c.fillStyle = ink;
      c.beginPath();
      if (i === 0) {
        c.arc(x + 172, 120, 42, 0, Math.PI * 2);
      } else if (i === 1) {
        c.moveTo(x + 84, 150);
        c.lineTo(x + 108, 84);
        c.lineTo(x + 148, 84);
        c.lineTo(x + 172, 150);
      } else {
        c.arc(x + 104, 112, 19, 0, Math.PI * 2);
        c.arc(x + 154, 104, 19, 0, Math.PI * 2);
      }
      c.fill();
      c.fillStyle = sky;
      c.beginPath();
      if (i === 0) {
        c.moveTo(x, 246);
        for (let k = 0; k <= 8; k++) c.lineTo(x + k * 32, 236 + (k % 2) * 16);
        c.lineTo(x + 256, 300);
        c.lineTo(x, 300);
      } else if (i === 1) {
        c.moveTo(x + 122, 150);
        c.lineTo(x + 134, 150);
        c.lineTo(x + 140, 262);
        c.lineTo(x + 116, 262);
      } else {
        c.moveTo(x + 104, 132);
        c.lineTo(x + 154, 124);
        c.lineTo(x + 196, 276);
        c.lineTo(x + 66, 276);
      }
      c.fill();
      c.fillStyle = ink;
      c.textAlign = 'center';
      c.font = 'bold 30px Georgia, serif';
      c.fillText(title, x + 128, 328, 224);
      c.font = '15px Arial';
      c.fillText('C O M I N G   S O O N', x + 128, 356, 200);
    });
  });
}
