import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { CONE, DRUM, TRIANGLE } from '../front-shapes';
import { pickFloat } from '../rng';
import { ARCH_SPAN, BRIDGE_DISTANCE, WATER_LEVEL } from '../serpentine';
import type { Painter } from '../street-atlas';
import { BULB, lit, type Point, type StreetKit, tinted } from '../street-kit';

const STONE = 0x8d86b8;
const SLATE = 0x4c4880;
const IRON = 0x1d1b22;
const BRASS = 0xb88a3c;
const FLAME = lit(0xffb659, 2.6);

export function fullMoon(group: THREE.Group, keep: <T extends THREE.Texture>(texture: T) => T) {
  const face = keep(
    paintTexture(256, 256, (ctx) => {
      ctx.fillStyle = '#f4eeda';
      ctx.fillRect(0, 0, 256, 256);
      for (const [x, y, r, a] of [
        [78, 76, 54, 0.5],
        [143, 54, 42, 0.46],
        [190, 104, 46, 0.42],
        [93, 158, 38, 0.4],
        [162, 172, 25, 0.32],
        [54, 128, 28, 0.36],
        [134, 220, 32, 0.22],
      ]) {
        const sea = ctx.createRadialGradient(x, y, 0, x, y, r);
        sea.addColorStop(0, `rgba(112,118,156,${a})`);
        sea.addColorStop(0.7, `rgba(112,118,156,${a * 0.7})`);
        sea.addColorStop(1, 'rgba(112,118,156,0)');
        ctx.fillStyle = sea;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    })
  );
  const halo = keep(
    paintTexture(256, 256, (ctx) => {
      const glow = ctx.createRadialGradient(128, 128, 44, 128, 128, 128);
      for (const [at, a] of [
        [0, 0.42],
        [0.2, 0.17],
        [0.5, 0.05],
        [1, 0],
      ])
        glow.addColorStop(at, `rgba(190,206,255,${a})`);
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 256, 256);
    })
  );
  const moon = new THREE.Mesh(
    new THREE.CircleGeometry(8.4, 48),
    new THREE.MeshBasicMaterial({ map: face, color: tinted(0xffffff, 1.25), fog: false })
  );
  const air = new THREE.Mesh(
    new THREE.PlaneGeometry(48, 48),
    new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, fog: false })
  );
  moon.name = 'full-moon';
  air.name = 'moon-halo';
  moon.position.set(17.5, 38, -108);
  air.position.set(17.5, 38, -108.5);
  group.add(moon, air);
}

const TOWERS = [
  [-32, 26, 1.7],
  [-28.5, 34, 2.4],
  [-24.6, 29, 1.5],
  [-20.5, 44, 2.7],
  [-17.2, 37, 1.4],
  [-12.5, 31, 2.2],
  [-8.6, 24.5, 1.5],
] as const;

export function schoolAcrossTheLake(kit: StreetKit, rng: () => number) {
  kit.at(0, 0, -98, 0, () => {
    kit.clump('solid', 0x2c2a44, [-20, 6, 0], [21, 12, 7], 0.4);
    kit.box('trim', STONE, [-20.5, 12, 0], [17, 11, 6], SLATE);
    kit.shape(TRIANGLE, 'trim', SLATE, [-20.5, 23, 3], [18, 4.4, 1]);
    kit.box('trim', tinted(STONE, 0.9), [-11, 12, 1], [9, 7.5, 5], SLATE);
    for (const [x, top, r] of TOWERS) {
      const stone = tinted(STONE, pickFloat(rng, 0.85, 1.1));
      const foot = top - r * 3.3;
      kit.shape(DRUM, 'trim', stone, [x, 8, 0], [r, foot - 8, r]);
      kit.shape(DRUM, 'trim', tinted(STONE, 1.2), [x, foot - 1.2, 0], [r * 1.17, 1.2, r * 1.17]);
      kit.shape(CONE, 'trim', SLATE, [x, foot, 0], [r * 1.36, r * 3.3, r * 1.36]);
      for (let i = 0; i < 6; i++) {
        const [turn, y, strength] = [pickFloat(rng, -0.8, 0.8), pickFloat(rng, 15, foot - 2), pickFloat(rng, 0.9, 2)];
        if (i > 3 && !kit.fine) continue;
        kit.at(x, y, 0, turn, () =>
          kit.sheet('glow', lit(0xffbe66, strength), [-0.24, 0, r * 1.04], [0.48, 0, 0], [0, 1.05, 0])
        );
      }
    }
    for (let i = 0; i < 9; i++)
      kit.sheet(
        'glow',
        lit(0xffb052, 1.5),
        [-27.4 + i * 1.62, 14.5, 3.06],
        [0.7, 0, 0],
        [0, 3.4, 0],
        lit(0xffd08a, 1.9)
      );
  });
}

export function bridgeLamps(kit: StreetKit) {
  for (let i = -3; i <= 2; i++) {
    const x = (i + 0.5) * ARCH_SPAN;
    kit.shape(BULB, 'glow', FLAME, [x, 7.56, 0.02 - BRIDGE_DISTANCE], [0.3, 0.42, 0.3]);
    if (Math.abs(x) < 20) kit.light({ colour: 0xffb566, intensity: 0.5, reach: 9 }, [x, 7.5, 0.6 - BRIDGE_DISTANCE]);
  }
}

export function hangingLantern(kit: StreetKit, [x, y, z]: Point, cord: number, size = 1) {
  kit.rod('trim', IRON, [x, y, z], [x, y + cord, z], 0.012);
  kit.shape(CONE, 'trim', IRON, [x, y - 0.17 * size, z], [0.17 * size, 0.17 * size, 0.17 * size]);
  kit.shape(DRUM, 'glow', FLAME, [x, y - 0.46 * size, z], [0.105 * size, 0.28 * size, 0.105 * size]);
  kit.shape(DRUM, 'trim', IRON, [x, y - 0.5 * size, z], [0.14 * size, 0.045 * size, 0.14 * size]);
  if (!kit.fine) return;
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + 0.7;
    const [dx, dz] = [Math.cos(angle) * 0.13 * size, Math.sin(angle) * 0.13 * size];
    kit.rod('trim', IRON, [x + dx, y - 0.48 * size, z + dz], [x + dx, y - 0.16 * size, z + dz], 0.011 * size);
  }
}

const IN_THE_WILLOWS: readonly (readonly [Point, number, boolean])[] = [
  [[-9.6, 4.9, -9.6], 1.6, true],
  [[-7.7, 6.4, -9.2], 1.2, false],
  [[-6.4, 4.4, -10.4], 1.9, true],
  [[-5.2, 6, -11.6], 1.3, false],
  [[-4.7, 4.1, -12.6], 1.7, false],
  [[9.4, 5, -10.4], 1.7, true],
  [[7.4, 6.5, -10.6], 1.2, false],
  [[6.6, 4.5, -11.4], 1.8, true],
  [[5.3, 5.7, -12.8], 1.4, false],
];

export function willowLanterns(kit: StreetKit) {
  for (const [[x, y, z], cord, shines] of IN_THE_WILLOWS) {
    hangingLantern(kit, [x, y, z], cord, 1.25);
    if (shines) kit.light({ colour: 0xffb566, intensity: 0.85, reach: 9 }, [x, y - 0.4, z]);
  }
}

export function moonLilies(kit: StreetKit, rng: () => number) {
  for (let i = 0; i < 9; i++) {
    const [x, z] = [(i % 2 ? 1 : -1) * pickFloat(rng, 2.5, 6), -pickFloat(rng, 7.8, 10.2)];
    const size = pickFloat(rng, 0.8, 1.35);
    const y = WATER_LEVEL + 0.05;
    for (const [ring, count] of [7, 5].entries()) {
      if (ring && !kit.fine) continue;
      for (let k = 0; k < count; k++) {
        const turn = ((k + ring * 0.5) / count) * Math.PI * 2;
        const [lean, out] = [ring ? 0.5 : 1.05, (ring ? 0.055 : 0.12) * size];
        kit.at(x + Math.sin(turn) * out, y + (ring ? 0.07 : 0.03) * size, z + Math.cos(turn) * out, turn, () =>
          kit.shape(
            BULB,
            'glow',
            lit(ring ? 0xcfe9ff : 0x86bdf2, 0.85),
            [0, 0, 0],
            [0.045 * size, 0.115 * size, 0.018 * size],
            [lean, 0, 0]
          )
        );
      }
    }
    kit.shape(BULB, 'glow', lit(0xffe2a0, 1.6), [x, y + 0.08 * size, z], [0.03 * size, 0.045 * size, 0.03 * size]);
  }
}

export const rulesOfTheLake: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#5a3b26';
  ctx.fillRect(0, 0, w, h);
  for (let i = 1; i < 5; i++) {
    ctx.fillStyle = 'rgba(28,14,8,.55)';
    ctx.fillRect(0, (i * h) / 5, w, 3);
    ctx.fillStyle = 'rgba(214,160,104,.14)';
    ctx.fillRect(0, (i * h) / 5 + 3, w, 2);
  }
  ctx.strokeStyle = '#c0913f';
  ctx.lineWidth = 7;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  for (const layer of [ctx, glow]) {
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.fillStyle = '#ffdf9c';
    layer.font = '700 78px Georgia, serif';
    layer.fillText('HYDE PARK', w / 2, h * 0.25, w * 0.86);
    layer.font = 'italic 600 40px Georgia, serif';
    layer.fillText('The Black Lake', w / 2, h * 0.47);
    layer.font = '600 31px Georgia, serif';
    layer.fillText('Do not feed the squid.', w / 2, h * 0.67);
    layer.fillText('He has had his toast.', w / 2, h * 0.82);
  }
};

export function noticeBoard(kit: StreetKit, board: Parameters<StreetKit['pane']>[0]) {
  const [x, z] = [5.5, -7];
  kit.at(x, 0.32, z, Math.atan2(-x, -z), () => {
    for (const side of [-1, 1]) {
      kit.post('solid', 0x4a3224, [side * 1.24, -0.5, -0.05], 0.075, 2.76);
      kit.shape(BULB, 'trim', BRASS, [side * 1.24, 2.34, -0.05], [0.09, 0.14, 0.09]);
    }
    kit.slab('solid', 0x4a3224, [0, 1.5, -0.04], [2.5, 1.3, 0.06]);
    kit.pane(board, 0, 0.89, 0, 2.4, 1.2);
    kit.rod('trim', IRON, [1.24, 2.16, -0.05], [1.62, 2.24, 0.12], 0.022);
    hangingLantern(kit, [1.62, 2.12, 0.12], 0.12, 1);
    kit.light({ colour: 0xffb566, intensity: 0.3, reach: 6 }, [1.1, 2.1, 1.5]);
  });
}
