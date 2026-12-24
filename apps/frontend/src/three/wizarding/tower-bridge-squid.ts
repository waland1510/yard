import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { DISC, DRUM } from '../front-shapes';
import { coat, craft } from '../stagecraft/tower-bridge-craft';
import type { StreetKit } from '../street-kit';
import { RIVER_LEVEL } from '../tower-bridge-ships';
import { Serpent } from './tower-hill-serpent';

const [BACK, BELLY] = [new THREE.Color(0x6a2f52), new THREE.Color(0xc48d92)];
const RINGS = 40;

const skin = (along: number, around: number) => {
  const under = Math.max(0, 0.25 - Math.cos(around * Math.PI * 2)) / 1.25;
  return BACK.clone()
    .lerp(BELLY, under ** 1.2)
    .multiplyScalar(0.78 + along * 0.3);
};

/** Around the arm runs left to right, along it bottom to top. */
const suckers = () =>
  paintTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#d6d0d6';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(60, 20, 50, 0.2)' : 'rgba(255, 240, 246, 0.24)';
      ctx.beginPath();
      ctx.arc((i * 97.3) % 256, (i * 41.7) % 256, 2 + ((i * 7) % 6), 0, Math.PI * 2);
      ctx.fill();
    }
    for (const x of [92, 164])
      for (let i = 0; i < 4; i++) {
        const y = 32 + i * 64;
        for (const [r, tone] of [
          [27, 'rgba(50, 14, 40, 0.55)'],
          [23, '#fff4f0'],
          [13, '#8c5866'],
        ] as const) {
          ctx.fillStyle = tone;
          ctx.beginPath();
          ctx.ellipse(x, y, r * 0.72, r, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
  });

const topHat = (kit: StreetKit) => {
  kit.shape(DRUM, 'solid', 0x1c1822, [0, 0, 0], [0.42, 0.8, 0.42]);
  kit.shape(DRUM, 'solid', 0x7a2436, [0, 0.03, 0], [0.435, 0.17, 0.435]);
  kit.shape(DISC, 'solid', 0x241f2c, [0, 0.8, 0], [0.42, 0.42, 1], [-Math.PI / 2, 0, 0]);
  kit.shape(DISC, 'solid', 0x1c1822, [0, 0, 0], [0.74, 0.74, 1], [-Math.PI / 2, 0, 0]);
};

interface Arm {
  at: readonly [x: number, z: number];
  high: number;
  thick: number;
  /** The way it curls, in turns about the upright. */
  way: number;
  from: number;
}

/** One arm out of the river for each entry. The first one lifts its hat to passers-by. */
export function squid(
  group: THREE.Group,
  fine: boolean,
  arms: readonly Arm[],
  keep: (texture: THREE.CanvasTexture) => THREE.CanvasTexture
) {
  const map = keep(suckers());
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const material = coat(0.14, { roughness: 0.38, map });
  const hat = craft('squid-hat', fine, 0.12, topHat);
  group.add(hat);
  const bent = arms.map((arm) => {
    const serpent = new Serpent('squid-arm', {
      rings: fine ? RINGS : 24,
      sides: fine ? 10 : 7,
      tone: skin,
      tile: [5, 1],
      material,
    });
    group.add(serpent.mesh);
    return { ...arm, serpent };
  });
  const [tip, before] = [new THREE.Vector3(), new THREE.Vector3()];
  return (t: number) => {
    bent.forEach(({ at: [x, z], high, thick, way, from, serpent }, i) => {
      const beat = t * 0.9 + from;
      const greet = i === 0 ? THREE.MathUtils.smoothstep(Math.sin(t * 0.45 + 0.9), 0.2, 0.8) : 0;
      const spot = (along: number, out: THREE.Vector3) => {
        const curl = along ** 2.2 * (2.9 - greet * 1.7) + Math.sin(beat - along * 3.4) * along * 0.34;
        const reach = high * 0.42 * (1 - Math.cos(curl)) + along * high * 0.14;
        const rise = along < 0.02 ? 0 : (Math.sin(curl) / Math.max(0.35, curl * 0.62)) * along * high;
        out.set(
          x + Math.cos(way) * reach,
          RIVER_LEVEL - 1 + rise * 1.1 + along * high * 0.3,
          z + Math.sin(way) * reach
        );
        return thick * (1 - along) ** 0.7 + 0.04;
      };
      serpent.bend(spot);
      if (i > 0) return;
      spot(0.99, tip);
      spot(0.9, before);
      hat.position.copy(tip);
      hat.rotation.z = Math.atan2(before.x - tip.x, tip.y - before.y) * 0.4;
    });
  };
}
