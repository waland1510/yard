import type { Vec } from './figure-maths';
import { mix, type Sculpt, type Tone } from './figure-sculpt';

interface Tuft {
  root: Vec;
  reach: Vec;
  wide: number;
  tone: Tone;
  droop?: number;
}

const shade = (tone: Tone, light: number): Tone =>
  typeof tone === 'number' ? tone * light : [tone[0] * light, tone[1] * light, tone[2] * light];

export function tuft(sculpt: Sculpt, near: boolean, { root, reach, wide, tone, droop = 0 }: Tuft) {
  const [rows, sides] = near ? [4, 4] : [3, 3];
  const long = Math.hypot(...reach) || 1;
  const flat = Math.hypot(reach[0], reach[2]) || 1e-3;
  const [sx, sz] = [reach[2] / flat, -reach[0] / flat];
  const [nx, ny, nz] = [(sz * reach[1]) / long, (sx * reach[2] - sz * reach[0]) / -long, (-sx * reach[1]) / long];
  return sculpt.sheet(rows, sides, (r, c) => {
    const up = r / (rows - 1);
    const angle = (c / sides) * Math.PI * 2;
    const out = wide * (r === 0 ? 0.55 : (1 - up) ** 0.6);
    const [u, v] = [Math.sin(angle) * out, Math.cos(angle) * out * 0.5];
    return {
      x: root[0] + reach[0] * up + sx * u + nx * v,
      y: root[1] + reach[1] * up - droop * up * up + ny * v,
      z: root[2] + reach[2] * up + sz * u + nz * v,
      tone: shade(tone, mix(0.62, 1.06, up)),
    };
  });
}
