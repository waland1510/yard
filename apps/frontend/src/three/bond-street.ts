import * as THREE from 'three';
import { bondPavement, fascia } from './bond-art';
import { bondFinish } from './bond-finish';
import { type Boutique, bondFronts } from './bond-front';
import { plainFronts } from './bond-plain';
import { makePavingTexture, paintTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { smooth } from './figure-sculpt';
import { atOnce } from './in-turns';
import { markLamp } from './lamp-light';
import { landmarkDetails } from './landmark-details';
import type { QualityTier } from './post-processing';
import { PAVEMENT_ROOM, streetCrowd } from './street-crowd';

export const BOND_YAW = -Math.PI / 4;
const FRONT = 17.65;
const HALF = 5.9;
/** Between the bulbs of the chains, so that 383 of them reach from wall to wall. */
const CHAIN = 0.1306;

const NAMES = [
  { name: 'MONTROSE', colour: '#101724', paint: 0x24425f },
  { name: 'AURELLE', colour: '#07332f', paint: 0x125a48 },
  { name: 'VALENNE', colour: '#110f19', paint: 0x2c3359 },
  { name: 'BELMONT', colour: '#470a1c', paint: 0x6a1a2e },
  { name: 'HART & CO', colour: '#101724', paint: 0x2b5540 },
] as const;

function boutiques(): Boutique[] {
  return NAMES.map(({ paint }, i) => {
    const index = i - 2;
    const side = Math.sign(index);
    const along = index ? ((Math.abs(index) * 2 - 1) * HALF) / Math.SQRT2 : 0;
    return {
      x: side * (HALF + along),
      z: -FRONT - along,
      yaw: (side * Math.PI) / 4,
      index,
      height: [12.21, 11.53, 14.92][Math.abs(index)],
      paint,
    };
  });
}

export const buildBondStreet = (quality?: QualityTier) => atOnce(raiseBondStreet(quality));

export function* raiseBondStreet(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'bond-street';
  group.rotation.y = BOND_YAW;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = quality === 'high';
  const details = landmarkDetails();
  const { block, round, cube, addTo } = details;
  const textures: THREE.Texture[] = [];
  const finishes = bondFinish(textures);
  const { art, halo, plane, ball, jewel, petal, jet, brass, ruby, pearl, leafy, warm, flame, cool } = finishes;
  const houses = boutiques();
  const posts = [-1, 1].flatMap((side) => [0, 9].map((offset) => [(5.61 + offset) * side, -13.62 - offset] as const));
  yield;
  if (fine) bondFronts(group, houses, posts);
  else plainFronts(details, finishes, houses);
  yield;

  houses.forEach(({ x: originX, z: originZ, yaw, index }, i) => {
    const { name, colour } = NAMES[i];
    const side = Math.sign(index);
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    const out = fine ? 0.325 : 0.361;
    const sign = art(fascia(name, colour), fine ? 1.5 : 1.9);
    sign.name = 'boutique-name';
    block(sign, originX + out * s, fine ? 4.29 : 4.41, originZ + out * c, 8.06, fine ? 0.94 : 0.99, 1, yaw, plane);
    if (Math.abs(index) === 1) {
      const banner = art(
        paintTexture(256, 512, (ctx) => {
          ctx.fillStyle = colour;
          ctx.fillRect(0, 0, 256, 512);
          ctx.strokeStyle = '#e5ac50';
          ctx.lineWidth = 4;
          ctx.strokeRect(10, 10, 236, 492);
          ctx.font = '152px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ffdc89';
          ctx.fillText(name[0], 128, 314);
          ctx.translate(128, 258);
          ctx.scale(0.85, 1.49);
          ctx.rotate(Math.PI / 4);
          ctx.strokeRect(-84, -84, 168, 168);
        }),
        1.12
      );
      banner.name = 'boutique-banner';
      const x = originX + side * 1.73,
        z = originZ + 1.73;
      for (const turn of [0, Math.PI]) block(banner, x, 7.1, z + 0.01 * Math.cos(turn), 1.62, 3.35, 1, turn, plane);
      block(brass, originX + side * 1.18, 8.83, originZ + 1.18, 0.075, 0.075, 3.62, yaw);
      block(brass, x, 8.83, z, 1.86, 0.073, 0.073);
      block(brass, x, 5.43, z, 1.76, 0.07, 0.077);
      for (const dx of [-0.77, 0.77]) block(warm, x + dx, 5.29, z, 0.054, 0.153, 0.054, 0, jewel);
    }
  });

  const pavement = new THREE.Shape();
  pavement.moveTo(0, 10.61);
  pavement.lineTo(24, 34.61);
  pavement.lineTo(-24, 34.61);
  pavement.closePath();
  const flags = new THREE.ShapeGeometry(pavement);
  const uv = flags.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4);
  const paving = new THREE.Mesh(flags, new THREE.MeshStandardMaterial({ map: makePavingTexture(), roughness: 0.43 }));
  paving.rotation.x = -Math.PI / 2;
  paving.position.y = 0.064;
  group.add(paving, bondPavement(FRONT, HALF));

  for (const side of [-1, 1]) {
    markLamp(
      group,
      { colour: side === 1 ? 0xffac74 : 0xffc16e, intensity: 0.55, reach: 10, size: 1.5 },
      { x: 3.8 * side, y: 2.6, z: -15.6 }
    );
    if (fine)
      markLamp(group, { colour: 0xffd9a8, intensity: 0.5, reach: 9, size: 1.2 }, { x: 7.6 * side, y: 6.9, z: -13 });
  }
  if (fine) markLamp(group, { colour: 0xffdfb4, intensity: 0.7, reach: 11, size: 1.2 }, { x: 0, y: 6.6, z: -10.6 });
  for (const [x, z] of posts) {
    block(jet, x, 2.76, z, 0.077, 5.52, 0.077, 0, round);
    block(jet, x, 0.66, z, 0.173, 1.32, 0.173, 0, round);
    for (const y of [1.32, 4.18, 5.39]) block(brass, x, y, z, 0.156, 0.115, 0.156, 0, round);
    block(jet, x, 4.31, z, 0.34, 0.14, 0.34, 0, round);
    block(flame, x, 4.79, z, 0.27, 0.83, 0.27, 0, round);
    markLamp(group, { colour: 0xffc27e, intensity: 0.8, reach: 11 }, { x, y: 4.79, z });
    for (const dx of [-0.22, 0.22]) block(jet, x + dx, 4.79, z + 0.196, 0.043, 0.84, 0.057);
    block(jet, x, 5.24, z, 0.37, 0.157, 0.37, 0, round);
    block(halo, x, 4.78, z + 0.32, 3.3, 3.3, 1, 0, plane);
    if (fine) continue;
    block(jet, x, 0.37, z, 0.91, 0.74, 0.91);
    block(brass, x, 0.69, z, 0.96, 0.084, 0.96);
    block(leafy, x, 0.94, z, 0.54, 0.46, 0.54, 0, ball);
    for (let j = 0; j < 28; j++) {
      const a = j * 2.4;
      const r = 0.54 * Math.sqrt(j / 28);
      const [w, h, d] = [0.096, 0.086, 0.091];
      block(j % 4 ? ruby : pearl, x + r * Math.cos(a), 1.38 - r * r * 1.62, z + r * Math.sin(a), w, h, d, 0, petal);
    }
  }
  // Suspended crystal pendants, with fine chains of lights draped between them.
  const crystal = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 1.86, 0.72) });
  const sparkle = art(
    paintTexture(128, 128, (ctx) => {
      ctx.translate(64, 64);
      for (let i = 0; i < 4; i++) {
        const streak = ctx.createLinearGradient(0, 0, 0, 62);
        streak.addColorStop(0, '#fffce9');
        streak.addColorStop(1, 'rgba(255,208,151,0)');
        ctx.fillStyle = streak;
        ctx.beginPath();
        ctx.moveTo(-5, 0);
        ctx.lineTo(0, 62);
        ctx.lineTo(5, 0);
        ctx.fill();
        ctx.rotate(Math.PI / 2);
      }
    })
  );
  sparkle.blending = THREE.AdditiveBlending;
  sparkle.transparent = true;
  sparkle.depthWrite = false;
  const sparks = new THREE.InstancedMesh(plane, sparkle, 13);
  sparks.name = 'crystal-glints';
  sparks.frustumCulled = false;
  group.add(sparks);
  const glints: THREE.Vector3[] = [];
  function wireHeight(x: number) {
    return 8.42 + 1.01 * (1 - Math.cos(x * 0.55)) * 0.5;
  }
  for (let n = -6; n <= 6; n++) {
    const x = n * 1.47;
    const depth = 10.42 + Math.abs(x) * 0.33;
    const size = n === 0 ? 1.46 : n % 2 === 0 ? 0.86 : 0.54;
    const y = 6.9 + Math.abs(n) * 0.145 + (n % 2 === 0 ? 0 : 0.32);
    glints.push(new THREE.Vector3(x, y - 0.72 * size, -depth + 0.07));
    const top = y + size * 0.68;
    const wire = wireHeight(x);
    block(brass, x, (wire + top) / 2, -depth, 0.019, wire - top, 0.019);
    for (const side of [-1, 1]) {
      for (const up of [-1, 1]) {
        block(
          crystal,
          x + side * 0.23 * size,
          y + up * 0.343 * size,
          -depth,
          0.033,
          0.837 * size,
          0.033,
          0,
          cube,
          side * up * 0.59
        );
      }
    }
    block(cool, x, y, -depth, 0.164 * size, 0.346 * size, 0.18 * size, 0, jewel);
    block(halo, x, y, -depth + 0.15, size * 1.39, size * 1.39, 1, 0, plane);
    for (let k = -3; k <= 3; k++) {
      const drop = 0.89 - Math.abs(k) * 0.168;
      block(warm, x + k * 0.097 * size, y - drop * 0.5 * size, -depth, 0.013, drop * size, 0.015);
      block(flame, x + k * 0.097 * size, y - drop * size, -depth, 0.034, 0.091, 0.034, 0, jewel);
    }
  }
  const chain = (x: number, row: number) =>
    new THREE.Vector3(x, wireHeight(x) + row * 0.48, -10.42 - Math.min(Math.abs(x), 9) * 0.33 - row * 0.28);
  for (let row = 0; row < 3; row++) {
    for (let i = -191; i <= 191; i++) {
      const x = i * CHAIN;
      const { y, z } = chain(x, row);
      block(i % 5 === 0 ? flame : warm, x, y, z, 0.034, 0.039, 0.034, 0, jewel);
      if (i % 6 === 0) block(halo, x, y, z + 0.09, 0.36, 0.36, 1, 0, plane);
    }
  }
  addTo(group);
  for (const part of group.children) {
    if (part instanceof THREE.Mesh && part.material instanceof THREE.Material) part.name ||= part.material.name;
  }
  const shoppers = streetCrowd(group, {
    quality,
    seed: 185,
    count: 26,
    reach: 18.4,
    stray: 0.1,
    room: PAVEMENT_ROOM,
    shopping: true,
    path(x, lane) {
      // Follow the kerb beyond the rounded corner, leaving the lamp planters clear.
      const span = 3.9;
      const bend = Math.abs(x) > span ? Math.abs(x) : ((x * x) / span + span) / 2;
      return 9.3 + lane * 0.66 + bend - 0.85 * smooth(15.2, 19, Math.abs(x));
    },
  });
  const flash = new THREE.Matrix4();
  function glimmer(t: number) {
    glints.forEach((p, i) => {
      const size = 0.24 + 1.02 * Math.max(0, Math.cos(t * 1.45 + i * 2.4)) ** 12;
      sparks.setMatrixAt(i, flash.makeScale(size, size, 1).setPosition(p));
    });
    sparks.instanceMatrix.needsUpdate = true;
  }
  glimmer(0);
  return {
    group,
    tick(t: number) {
      if (reduced) return;
      shoppers(t);
      glimmer(t);
    },
    dispose() {
      disposeLandmark(group, textures);
    },
  };
}
