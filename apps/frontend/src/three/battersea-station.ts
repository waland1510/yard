import * as THREE from 'three';
import { chimneyLight, FRONT, type PowerClock, projection, STACK_X, spotlights } from './battersea-lights';
import { paintTexture } from './canvas-textures';
import { landmarkDetails } from './landmark-details';
import { makeRng } from './rng';

function masonry() {
  const rng = makeRng(1933);
  return paintTexture(512, 512, (ctx) => {
    ctx.fillStyle = '#50202b';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 64; i++) {
      for (let j = -1; j < 24; j++) {
        ctx.fillStyle = `rgb(${164 + rng() * 65},${55 + rng() * 48},${36 + rng() * 32})`;
        ctx.fillRect(j * 22 + (i % 2) * 11, i * 8, 21, 7);
      }
    }
    const wash = ctx.createLinearGradient(0, 0, 0, 512);
    wash.addColorStop(0, '#230929aa');
    wash.addColorStop(0.73, '#fc522729');
    wash.addColorStop(1, '#fb88287a');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 512, 512);
  });
}

function lettering() {
  return paintTexture(1536, 128, (ctx) => {
    ctx.fillStyle = '#211328';
    ctx.fillRect(0, 0, 1536, 128);
    ctx.fillStyle = '#ffb442';
    ctx.fillRect(0, 0, 1536, 6);
    ctx.fillRect(0, 122, 1536, 6);
    ctx.font = 'bold 92px Arial,sans-serif';
    ctx.fillStyle = '#fff6d8';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#ff812f';
    ctx.shadowBlur = 13;
    ctx.fillText('B A T T E R S E A   P O W E R   S T A T I O N', 768, 98, 1470);
  });
}

export function powerStation(clock: PowerClock, textures: THREE.Texture[]) {
  const station = new THREE.Group();
  station.name = 'battersea-power-station';
  station.position.z = -FRONT;
  const { block, round, addTo } = landmarkDetails();
  const bricks = masonry();
  const title = lettering();
  textures.push(bricks, title);
  const wall = new THREE.MeshBasicMaterial({ map: bricks, color: 0xbc817e });
  const pier = new THREE.MeshBasicMaterial({ map: bricks, color: 0xffd494 });
  const cornice = new THREE.MeshBasicMaterial({ color: 0x491f30 });
  const stone = new THREE.MeshBasicMaterial({ color: 0xcc896a });
  const shadow = new THREE.MeshBasicMaterial({ color: 0x15122c });
  const gold = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.46, 0.91, 0.19) });
  const cream = new THREE.MeshBasicMaterial({ color: 0xffead8 });
  const glass = new THREE.MeshBasicMaterial({ color: 0x5d3d56 });
  const plane = new THREE.PlaneGeometry();
  const shaft = new THREE.CylinderGeometry(0.746, 1.064, 12.7, 48);
  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.7, 0.016, 0.021) });
  const amber = new THREE.MeshBasicMaterial({ color: 0xf57a32 });
  const rng = makeRng(192);

  block(wall, 0, 7.32, -10.1, 24, 14.64, 20);
  for (const y of [1.13, 3.63, 13.97, 14.57]) {
    block(cornice, 0, y, 0, 24.6, 0.21, 0.48);
    block(amber, 0, y + 0.104, 0.26, 24.6, 0.041, 0.06);
  }
  // Vertical steel glazing and the stepped parapet of the boiler house.
  for (let i = -8; i <= 8; i++) {
    const x = i * 1.35;
    const top = 13.36 - 0.135 * Math.abs(i);
    block(shadow, x, 8.52, 0.01, 0.93, top - 4.21, 0.26);
    for (let j = 0; j < 13; j++) {
      const y = 4.49 + j * 0.665;
      if (y > top) break;
      block(rng() < 0.26 ? amber : glass, x, y, 0.156, 0.76, 0.542, 0.037);
    }
    block(shadow, x, 8.72, 0.197, 0.071, 8.47, 0.057);
    block(pier, x + 0.652, 8.76, 0.116, 0.288, 9.95, 0.38);
    block(gold, x + 0.655, 9.12, 0.32, 0.054, 8.297, 0.06);
    block(gold, x, 2.128, 0.114, 0.817, 1.54, 0.129);
    block(shadow, x, 2.128, 0.201, 0.077, 1.54, 0.067);
  }
  const show = new THREE.Mesh(new THREE.PlaneGeometry(23, 10.6), projection(clock));
  show.name = 'turbine-projection';
  show.position.set(0, 8.261, 0.38);
  station.add(show);
  block(new THREE.MeshBasicMaterial({ map: title }), 0, 3.644, 0.518, 19.4, 1.61, 1, 0, plane);
  for (const s of [-1, 1]) {
    const x = s * STACK_X;
    // The far pair remains full height. Perspective separates the four crowns.
    for (const back of [false, true]) {
      const z = back ? -20 : 0;
      block(wall, x, 7.94, z - 1.09, 4.38, 15.88, 4.08);
      for (const offset of [-1.796, -1.142, 1.142, 1.796]) {
        block(pier, x + offset, 7.97, z + 1.04, 0.47, 15.94, 0.45);
        block(amber, x + offset, 7.858, z + 1.28, 0.097, 14.81, 0.067);
      }
      block(shadow, x, 8.297, z + 1, 1.67, 12.78, 0.214);
      for (let j = 0; j < 17; j++) {
        block(j % 4 === 1 ? cream : gold, x, 2.759 + j * 0.676, z + 1.14, 1.372, 0.47, 0.119);
      }
      for (const dx of [-0.34, 0.34]) block(cornice, x + dx, 8.091, z + 1.255, 0.104, 12.46, 0.121);
      for (let j = 0; j < 5; j++) {
        const w = 4.493 - j * 0.37;
        block(j % 2 ? cornice : pier, x, 15.671 + j * 0.391, z, w, 0.406, w);
        block(j === 0 ? gold : stone, x, 15.841 + j * 0.391, z, w + 0.073, 0.078, w + 0.073);
      }
      const stack = new THREE.Mesh(shaft, chimneyLight(clock, s === -1 ? (back ? 1 : 0) : back ? 2 : 3));
      stack.name = 'fluted-chimney';
      stack.position.set(x, 23.54, z);
      station.add(stack);
      for (const y of [17.366, 17.617, 29.444, 29.695, 29.952]) {
        const r = y < 20 ? 1.242 : 0.862;
        block(cream, x, y, z, r, 0.178, r, 0, round);
      }
      block(lamp, x, 30.153, z, 0.102, 0.259, 0.102, 0, round);
    }
    block(wall, s * 19.16, 5.641, -9, 6.53, 11.21, 20);
    for (let j = 0; j < 7; j++) {
      const u = s * (16.613 + j * 0.89);
      block(pier, u, 5.545, 1.087, 0.197, 10.987, 0.35);
      for (let k = 0; k < 12; k++)
        block(rng() < 0.41 ? gold : glass, u + s * 0.41, 1.96 + k * 0.718, 1.064, 0.497, 0.56, 0.12);
    }
    for (const y of [1.386, 10.875, 11.247]) block(stone, s * 19.16, y, 1.117, 6.6, 0.124, 0.46);
  }
  addTo(station);
  const beams = spotlights(clock);
  beams.position.z += FRONT;
  station.add(beams);
  return station;
}
