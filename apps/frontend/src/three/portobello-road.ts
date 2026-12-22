import * as THREE from 'three';
import { bookWindow } from './baker-textures';
import { paintTexture } from './canvas-textures';
import { landmarkDetails } from './landmark-details';
import { patisserie } from './marylebone-art';
import { gildedSign } from './piazza-art';
import { makeRng } from './rng';

function enamelSign() {
  return paintTexture(1280, 256, (ctx) => {
    ctx.fillStyle = '#fff9e6';
    ctx.fillRect(0, 0, 1280, 256);
    ctx.lineWidth = 9;
    ctx.strokeStyle = ctx.fillStyle = '#222335';
    ctx.strokeRect(9, 9, 1262, 238);
    ctx.font = 'bold 99px Arial,sans-serif';
    ctx.fillText('PORTOBELLO ROAD', 52, 132, 941);
    ctx.fillStyle = '#b9162d';
    ctx.fillText('W11', 1021, 132);
    ctx.font = 'bold 49px Arial,sans-serif';
    ctx.fillText('ROYAL BOROUGH OF KENSINGTON AND CHELSEA', 49, 212, 1147);
  });
}

function recordWindow() {
  return paintTexture(512, 512, (ctx) => {
    const sleeves = ['#e65b49', '#4fb9ad', '#f2aa4e', '#ce6691', '#f0dfbb'];
    ctx.fillStyle = '#201932';
    ctx.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 3; row++) {
      const y = 86 + row * 161;
      const glow = ctx.createLinearGradient(0, y - 80, 0, y + 80);
      glow.addColorStop(0, '#ffe597');
      glow.addColorStop(1, '#863d43');
      ctx.fillStyle = glow;
      ctx.fillRect(0, y - 80, 512, 148);
      for (let col = 0; col < 3; col++) {
        const x = 70 + col * 166;
        const i = row * 3 + col;
        ctx.fillStyle = sleeves[i % 5];
        ctx.fillRect(x - 53, y - 52, 114, 115);
        ctx.fillStyle = '#ffeacc';
        ctx.fillRect(x - 45, y - 44, 11, 100);
        ctx.fillStyle = '#211932';
        ctx.strokeStyle = '#665563';
        for (const r of [57, 48, 40, 32, 20]) {
          ctx.beginPath();
          ctx.arc(x + 32, y + 2, r, 0, 2 * Math.PI);
          if (r === 20) ctx.fillStyle = sleeves[(i + 2) % 5];
          ctx.fill();
          ctx.stroke();
        }
      }
    }
  });
}

function windowGlass() {
  return paintTexture(256, 392, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 109, 392);
    sky.addColorStop(0, '#9dcadd');
    sky.addColorStop(0.36, '#7294ac');
    sky.addColorStop(0.67, '#443a57');
    sky.addColorStop(1, '#e59770');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 256, 392);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,251,209,.52)' : 'rgba(255,240,215,.27)';
      ctx.fillRect(i * 9 - 8, 0, 9, 392);
      ctx.fillRect(256 - i * 9, 0, 9, 392);
    }
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    ctx.beginPath();
    ctx.moveTo(0, 73);
    ctx.lineTo(256, 17);
    ctx.lineTo(256, 43);
    ctx.lineTo(0, 121);
    ctx.fill();
  });
}

export function portobelloRoad(group: THREE.Group, textures: THREE.Texture[]) {
  const { block, round, addTo } = landmarkDetails();
  const rng = makeRng(59);
  const paint = (color: number) =>
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.097, roughness: 0.814 });
  const facades = [0x8bcce2, 0xc1a8ea, 0xffcc67, 0x65cebd, 0xff8c9d, 0xffdc85, 0x86bcf0, 0xf19d79, 0x90d9c7].map(paint);
  const trim = paint(0xfff1d6);
  const iron = paint(0x172336);
  const gold = paint(0xedaa34);
  const forest = paint(0x064740);
  const plum = paint(0x722642);
  const leaf = paint(0x1e6346);
  const flowers = [0xfd2461, 0xfaabba, 0xffefac].map(paint);
  const tile = paint(0x40425b);
  const bloom = new THREE.IcosahedronGeometry(1, 0);
  const sphere = new THREE.SphereGeometry(1, 10, 7);
  const chimney = paint(0xad5631);
  const rail = new THREE.TorusGeometry(1, 0.108, 5, 14);
  const mapped = (map: THREE.Texture, gain = 1) => {
    textures.push(map);
    return new THREE.MeshBasicMaterial({ map, color: new THREE.Color(gain, gain, gain) });
  };
  const glass = mapped(windowGlass());
  const books = bookWindow();
  books.repeat.x = 0.5;
  books.offset.x = 0.25;
  const bookshop = mapped(books, 1.37);
  const records = mapped(recordWindow(), 1.21);
  const recordTitle = mapped(gildedSign('W11 RECORDS'), 1.32);
  const bakery = mapped(patisserie(), 1.29);
  const bakeryTitle = mapped(gildedSign('THE BAKERY'), 1.22);
  const shopTitle = mapped(gildedSign('PORTOBELLO BOOKS'), 1.49);
  const street = mapped(enamelSign());
  const fan = new THREE.CircleGeometry(1, 28, 0, Math.PI);
  const arch = new THREE.TorusGeometry(1, 0.089, 7, 32, Math.PI);

  function sash(x: number, y: number, z: number) {
    block(trim, x, y, z, 1.58, 2.138, 0.219);
    block(iron, x, y, z + 0.115, 1.347, 1.974, 0.064);
    block(glass, x, y, z + 0.156, 1.258, 1.876, 0.039);
    block(trim, x, y, z + 0.208, 0.053, 1.887, 0.049);
    for (const dy of [-0.493, 0, 0.493]) block(trim, x, y + dy, z + 0.204, 1.312, dy === 0 ? 0.086 : 0.039, 0.043);
    block(trim, x, y - 1.055, z + 0.067, 1.829, 0.142, 0.479);
    block(trim, x, y + 1.136, z + 0.064, 1.804, 0.135, 0.391);
    block(trim, x, y + 1.245, z + 0.059, 1.937, 0.083, 0.477);
  }
  function balcony(x: number, z: number) {
    block(trim, x, 4.109, z + 0.368, 6.75, 0.198, 1.014);
    for (const y of [4.347, 5.054]) block(iron, x, y, z + 0.824, 6.453, 0.062, 0.067);
    for (let j = -11; j <= 11; j++) {
      block(iron, x + j * 0.286, 4.639, z + 0.821, 0.03, 0.876, 0.031);
      if (j < 11) block(iron, x + (j + 0.5) * 0.286, 4.714, z + 0.825, 0.117, 0.215, 0.098, 0, rail);
    }
    for (const s of [-1, 1]) {
      block(iron, x + s * 3.144, 5.054, z + 0.471, 0.061, 0.067, 0.792);
      block(forest, x + s * 2.282, 4.621, z + 0.899, 1.59, 0.239, 0.261);
      for (let k = 0; k < 28; k++) {
        const dx = x + s * 2.282 + (rng() - 0.5) * 1.521;
        block(leaf, dx, 4.766, z + 0.933, 0.14, 0.137, 0.147, 0, bloom);
        block(flowers[k % 3], dx, 4.827 + 0.185 * rng(), z + 1.014, 0.097, 0.113, 0.102, 0, bloom);
      }
    }
  }

  for (let i = -4; i <= 4; i++) {
    const x = i * 7.431;
    const z = -19.64;
    const top = 10.64 + (Math.abs(i) % 2) * 0.51;
    block(facades[i + 4], x, top / 2, z - 3.5, 7.431, top, 7);
    for (const y of [3.997, 7.124, top - 0.367, top]) {
      block(trim, x, y, z - 0.041, 7.458, 0.168, 0.451);
    }
    block(tile, x, top + 0.174, z - 2.967, 7.549, 0.253, 6.886);
    block(trim, x, top + 0.324, z - 0.045, 7.533, 0.14, 0.741);
    block(facades[i + 4], x - 2.698, top + 0.697, z - 1.463, 1.307, 1.42, 1.242);
    block(trim, x - 2.698, top + 1.458, z - 1.463, 1.484, 0.176, 1.433);
    for (const dx of [-0.447, 0, 0.447]) {
      block(chimney, x - 2.698 + dx, top + 1.827, z - 1.403, 0.167, 0.62, 0.167, 0, round);
      block(chimney, x - 2.698 + dx, top + 2.142, z - 1.403, 0.202, 0.096, 0.202, 0, round);
    }
    for (const dx of [-2.261, 0, 2.261]) {
      sash(x + dx, 5.588, z);
      sash(x + dx, 8.634, z);
    }
    balcony(x, z);
    if (i === 0 || Math.abs(i) === 2) {
      // Recessed, brass-handled doors between illuminated display bays.
      const wood = i === 0 ? forest : i === 2 ? iron : plum;
      const title = i === 0 ? shopTitle : i === 2 ? recordTitle : bakeryTitle;
      const display = i === 0 ? bookshop : i === 2 ? records : bakery;
      block(wood, x, 2.033, z + 0.22, 7.218, 4.011, 0.443);
      block(title, x, 3.589, z + 0.461, 6.935, 0.837, 0.097);
      block(gold, x, 3.105, z + 0.433, 7.219, 0.056, 0.166);
      block(iron, x, 1.552, z + 0.459, 1.576, 2.952, 0.067);
      block(wood, x, 1.53, z + 0.514, 1.461, 2.792, 0.091);
      block(glass, x, 2.016, z + 0.582, 1.154, 1.463, 0.043);
      block(gold, x, 1.099, z + 0.617, 0.609, 0.101, 0.084);
      block(gold, x + 0.526, 1.398, z + 0.647, 0.069, 0.069, 0.07, 0, sphere);
      for (const side of [-1, 1]) {
        const bay = x + side * 2.139;
        block(display, bay, 1.728, z + 0.473, 2.321, 2.387, 0.073);
        for (const dx of [-1.23, 1.23]) block(wood, bay + dx, 1.591, z + 0.502, 0.133, 3.023, 0.306);
        block(gold, bay, 0.493, z + 0.514, 2.409, 0.077, 0.235);
        block(wood, bay, 2.435, z + 0.552, 2.432, 0.073, 0.116);
      }
      if (i === 0) block(street, x, 4.617, z + 0.934, 2.962, 0.599, 0.095);
    } else {
      for (const y of [0.26, 0.659, 1.107, 1.551, 2.004, 2.474, 2.935, 3.398])
        block(trim, x, y, z, 7.431, 0.039, 0.149);
      const side = i < 0 ? -1 : 1;
      const door = x + 2.167 * side;
      const wood = i % 2 ? plum : forest;
      block(trim, door, 1.459, z + 0.123, 2.061, 2.924, 0.39);
      block(wood, door, 1.456, z + 0.359, 1.689, 2.87, 0.142);
      block(glass, door, 2.86, z + 0.37, 0.906, 0.906, 1, 0, fan);
      block(trim, door, 2.86, z + 0.387, 0.991, 0.991, 0.984, 0, arch);
      for (const s of [-1, 1])
        for (const y of [0.81, 2.167]) block(iron, door + s * 0.389, y, z + 0.435, 0.571, 0.966, 0.046);
      block(gold, door, 1.447, z + 0.467, 0.601, 0.094, 0.082);
      block(gold, door + 0.621, 1.318, z + 0.516, 0.083, 0.083, 0.083, 0, sphere);
      for (const dx of [0, -2.267]) sash(x + dx * side, 1.867, z);
    }
  }
  addTo(group);
}
