import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { landmarkDetails } from './landmark-details';
import { makeRng } from './rng';

// Stained glass, carved stone and tracery share one atlas-sized repeated bay.
function palaceBay() {
  const rng = makeRng(115);
  return paintTexture(384, 1024, (ctx) => {
    const light = ctx.createLinearGradient(0, 0, 0, 1024);
    light.addColorStop(0, '#ffd16b');
    light.addColorStop(0.25, '#94401b');
    light.addColorStop(0.62, '#e19439');
    light.addColorStop(0.94, '#713522');
    light.addColorStop(1, '#ffba48');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 384, 1024);
    for (let i = 0; i < 3800; i++) {
      ctx.fillStyle = rng() > 0.5 ? '#3a171222' : '#ffdc7622';
      ctx.fillRect(rng() * 384, rng() * 1024, 8 + rng() * 36, 3);
    }
    for (const y of [10, 360, 691]) {
      for (let j = 0; j < 3; j++) {
        const x = 46 + 98 * j;
        ctx.fillStyle = '#311523';
        ctx.strokeStyle = '#ffcf76';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(x, y + 299);
        ctx.lineTo(x, y + 90);
        ctx.quadraticCurveTo(x, y + 40, x + 46, y + 12);
        ctx.quadraticCurveTo(x + 92, y + 40, x + 92, y + 90);
        ctx.lineTo(x + 92, y + 299);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x + 46, y + 73, 19, 0, Math.PI * 2);
        ctx.stroke();
        for (const offset of [13, 50]) {
          for (let row = 0; row < 3; row++) {
            ctx.fillStyle = rng() < 0.34 ? '#482322' : rng() < 0.47 ? '#ffe698' : '#ff9823';
            ctx.fillRect(x + offset, y + 111 + row * 61, 28, 54);
          }
        }
      }
      ctx.fillStyle = '#502321';
      ctx.fillRect(0, y + 318, 384, 15);
      ctx.fillStyle = '#ffd271';
      ctx.fillRect(0, y + 311, 384, 9);
    }
  });
}

export function parliament() {
  const palace = new THREE.Group();
  const rng = makeRng(115);
  const { block, round, addTo } = landmarkDetails();
  const bay = palaceBay();
  const window = new THREE.MeshBasicMaterial({ map: bay, color: new THREE.Color(1.1, 0.84, 0.64) });
  const finish = (color: number) => new THREE.MeshBasicMaterial({ color });
  const copper = finish(0x542620);
  const sand = finish(0x88431f);
  const gilded = finish(0xffae43);
  const slate = finish(0x101728);
  const teal = finish(0x1d3f49);
  const light = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.3, 1.54, 0.36) });
  const face = new THREE.PlaneGeometry();
  const peak = new THREE.ConeGeometry(1, 1, 8);
  const ridge = new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4);
  const stonework = new THREE.CylinderGeometry(1, 1, 1, 8);
  function pinnacle(x: number, y: number, z: number, r: number) {
    block(sand, x, y, z, r, 2.9 * r, r, 0, stonework);
    block(gilded, x, y + 1.25 * r, z, r * 1.14, 0.35 * r, r * 1.14, 0, stonework);
    block(teal, x, y + 3.6 * r, z, r, 4.6 * r, r, 0, peak);
    block(gilded, x, y + 6 * r, z, 0.06, 1.65 * r, 0.06);
  }
  // Riverside façade, deep buttresses and a sawtooth line of dormers.
  block(copper, -15, 6, -50, 60, 12, 7);
  block(slate, -15, 12.73, -50, 60, 1.69, 6.97);
  for (let i = 0; i < 20; i++) {
    const x = -43.5 + 3 * i;
    block(window, x, 6.69, -46.46, 2.82, 9.57, 1, 0, face);
    block(sand, x - 1.5, 7, -46.33, 0.39, 11.73, 0.74);
    block(gilded, x - 1.56, 6.47, -45.93, 0.147, 11.6, 0.08);
    block(gilded, x, 12.5, -46.35, 3, 0.22, 0.56);
    for (let j = -2; j <= 2; j++) block(sand, x + j * 0.58, 12.16, -46.39, 0.29, 0.64, 0.29);
    block(sand, x, 13, -47.13, 1.3, 1.2, 0.97);
    block(light, x, 13, -46.62, 0.56, 0.83, 0.05);
    block(slate, x, 14.22, -47.14, 1.27, 1.6, 1.3, 0, ridge);
    pinnacle(x - 1.5, 13, -46.34, i % 3 === 0 ? 0.42 : 0.233);
    if (i % 4 === 1) {
      block(sand, x, 15, -49, 0.63, 3.86, 0.68);
      block(gilded, x, 16.83, -49, 0.83, 0.3, 0.85);
    }
  }

  // Projecting river towers, crowned by the taller Victoria Tower to the west.
  for (const [x, h, w] of [
    [-34, 24.6, 7.7],
    [-23, 15.5, 4.1],
    [-7.7, 15.5, 4.1],
    [13.4, 13.9, 4.3],
  ]) {
    block(copper, x, h / 2, -46.3, w, h, 5.13);
    block(window, x + w * 0.5 + 0.025, h / 2, -46.3, 4.55, h - 3.5, 1, Math.PI / 2, face);
    for (const z of [-48.78, -47.2, -45.5, -43.85]) {
      block(sand, x + w * 0.5 + 0.074, h / 2, z, 0.16, h, 0.22);
    }
    block(slate, x, h + 0.38, -46.3, w * 0.94, 0.78, 4.81);
    const across = w > 5 ? 2 : 1;
    for (let col = 0; col < across; col++) {
      const wx = x + w * ((col + 0.5) / across - 0.5);
      block(window, wx, h * 0.5, -43.69, w / across - 0.62, h - 3.5, 1, 0, face);
    }
    for (const edge of [-1, 1]) {
      block(gilded, x + edge * w * 0.459, h * 0.5, -43.63, 0.34, h + 0.3, 0.69);
      block(copper, x + edge * w * 0.405, h * 0.5, -43.26, 0.097, h, 0.06);
      for (const z of [-43.7, -48.5]) pinnacle(x + edge * w * 0.46, h + 0.43, z, w * 0.091);
    }
    for (const y of [h * 0.46, h * 0.8, h - 0.57, h]) block(gilded, x, y, -43.66, w + 0.36, 0.13, 0.44);
    for (let i = -3; i <= 3; i++) block(sand, x + (w * i) / 8, h + 0.33, -43.68, w * 0.075, 0.71, 0.39);
  }
  block(copper, -34, 24.8, -46.3, 6.87, 0.82, 4.1);
  block(gilded, -34, 27.5, -46, 0.07, 6, 0.07);
  // The slender central spire sits a court back from the river.
  block(sand, -14, 15, -53, 2.44, 5, 2.44, 0, stonework);
  for (let i = -2; i <= 2; i++) block(light, -14 + 0.64 * i, 15.8, -50.66, 0.28, 2.19, 0.45);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    pinnacle(-14 + 2.2 * Math.cos(a), 17.25, -53 + 2.2 * Math.sin(a), 0.39);
  }
  block(teal, -14, 22.1, -53, 2.24, 10.5, 2.24, 0, peak);
  for (let i = 0; i < 5; i++)
    block(gilded, -14, 17.6 + i * 1.8, -53, 2.16 - i * 0.39, 0.15, 2.16 - i * 0.39, 0, stonework);
  block(light, -14, 27.41, -53, 0.087, 0.86, 0.087);

  // The lower embankment and distant roofs extend past the player's peripheral view.
  block(slate, 0, 0.77, -43.5, 144, 1.59, 5.3);
  for (let i = -24; i <= 24; i++) {
    block(sand, i * 2.8, 1.2, -40.77, 2.78, 0.23, 0.69);
    block(light, i * 2.8, 1.84, -40.7, 0.097, 0.31, 0.097, 0, round);
    if (i >= -16 && i <= 5) continue;
    const h = rng() * 8 + 3;
    block(slate, i * 2.8, h / 2, -58, 2.8, h, 6);
    for (let y = 1; y < h; y += 1.15) block(rng() < 0.65 ? sand : gilded, i * 2.8, y, -54.93, 0.57, 0.58, 0.08);
  }
  addTo(palace);
  return { palace, bay };
}
