import * as THREE from 'three';
import { ring, vault } from './arch-work';
import { DISC } from './front-shapes';
import { INDOORS } from './set-kit';
import { lit, type StreetKit } from './street-kit';

const BAY = 5;
export const HAZE = new THREE.Color(0.1, 0.085, 0.085);

export const seen = (r: number, g: number, b: number, far: number) =>
  new THREE.Color(r, g, b).lerp(HAZE, Math.min(1, far * 0.8));

interface ShedRoof {
  x: number;
  spring: number;
  radius: number;
  length: number;
  from: number;
  dim?: number;
}

export function shedRoof(kit: StreetKit, { x, spring, radius, length, from, dim = 1 }: ShedRoof) {
  const bays = Math.round(length / BAY);
  const share = radius / 6.5;
  const iron = (r: number, g: number, b: number, far: number) => seen(r * dim, g * dim, b * dim, far);
  vault(kit, {
    at: [x, spring, from],
    radius,
    length,
    bays,
    steps: kit.fine ? 20 : 10,
    tone: (round, along) => {
      if (Math.abs(round - 0.5) < 0.2) return iron(0.06, 0.075, 0.12, along * 0.6);
      const low = Math.abs(round - 0.5) * 2;
      return iron(0.12 + low * 0.5, 0.075 + low * 0.3, 0.045 + low * 0.15, along);
    },
  });
  for (let i = 1; i <= bays; i++) {
    const z = from - i * BAY + 0.6;
    const deep = i / bays;
    ring(kit, INDOORS, iron(0.62, 0.46, 0.27, deep), [x, spring, z], [radius - 0.42 * share, radius], {
      steps: kit.fine ? 20 : 10,
      soffit: 0.4,
      under: iron(0.2, 0.13, 0.08, deep),
    });
    for (const dx of [-3.4 * share, 0, 3.4 * share]) {
      const y = spring + (3.9 - Math.abs(dx) * 0.16) * share;
      kit.shape(DISC, INDOORS, lit(0xffd49a, 5.5 - deep * 2.5), [x + dx, y, z], [0.2 * share, 0.15 * share, 1]);
      kit.sheet(INDOORS, iron(0.05, 0.05, 0.05, deep), [x + dx - 0.02, y + 0.2, z], [0.04, 0, 0], [0, 2.4 * share, 0]);
    }
  }
  for (const angle of [0.32, 0.6, 0.88, 1.16]) {
    for (const turn of [angle, Math.PI - angle]) {
      const [px, py] = [x + Math.cos(turn) * (radius - 0.15), spring + Math.sin(turn) * (radius - 0.15)];
      kit.rod(INDOORS, iron(0.17, 0.14, 0.1, 0.3), [px, py, from - 0.05], [px, py, from - length], 0.05 * share);
    }
  }
}
