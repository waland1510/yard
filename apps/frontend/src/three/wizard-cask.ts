import * as THREE from 'three';

const STAVES = 16;
const HEIGHT = 0.9;
const HEAD = 0.85;
const LEVELS = [0, 0.15, 0.45, 0.75, HEIGHT];

const belly = (y: number) => 0.355 + 0.105 * (1 - ((y - HEIGHT / 2) / (HEIGHT / 2)) ** 2);
const wear = (i: number) => 0.78 + ((Math.abs(Math.sin(i * 12.9898)) * 43.7) % 0.3);

class Coop {
  private readonly at: number[] = [];
  private readonly tones: number[] = [];
  private readonly index: number[] = [];

  strip(points: readonly (readonly [number, number, number, number])[], wide: number) {
    const base = this.at.length / 3;
    for (const [x, y, z, tone] of points) {
      this.at.push(x, y, z);
      this.tones.push(tone, tone * 0.98, tone * 0.95);
    }
    for (let i = 0; i + wide + 1 < points.length; i += wide) {
      for (let k = 0; k < wide - 1; k++) {
        const a = base + i + k;
        this.index.push(a, a + 1, a + wide, a + 1, a + wide + 1, a + wide);
      }
    }
  }

  made() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.tones, 3));
    geometry.setIndex(this.index);
    geometry.computeVertexNormals();
    return geometry;
  }
}

function staves() {
  const coop = new Coop();
  for (let i = 0; i < STAVES; i++) {
    const tone = wear(i);
    const rows = LEVELS.flatMap((y) =>
      [0, 0.1, 0.9, 1].map((edge, k) => {
        const turn = ((i + edge) / STAVES) * Math.PI * 2;
        const groove = k === 0 || k === 3;
        const r = belly(y) - (groove ? 0.012 : 0);
        const damp = y < 0.1 ? 0.7 : 1;
        return [Math.sin(turn) * r, y, Math.cos(turn) * r, tone * damp * (groove ? 0.45 : 1)] as const;
      })
    );
    coop.strip(rows, 4);
    const rim = [i, i + 1].flatMap((edge) => {
      const turn = (edge / STAVES) * Math.PI * 2;
      const [x, z] = [Math.sin(turn), Math.cos(turn)];
      const [out, back] = [belly(HEIGHT), belly(HEIGHT) - 0.03];
      return [
        [x * out, HEIGHT, z * out, tone * 1.1],
        [x * back, HEIGHT, z * back, tone * 1.1],
        [x * back, HEAD, z * back, tone * 0.5],
      ] as const;
    });
    coop.strip(rim, 3);
  }
  const reach = belly(HEIGHT) - 0.03;
  for (let plank = 0; plank < 5; plank++) {
    const tone = wear(plank + 31) * 0.85;
    const [from, to] = [plank, plank + 1].map((edge) => (edge / 5) * 2 * reach - reach);
    const across = Array.from({ length: 7 }, (_, k) => {
      const x = Math.max(-reach, Math.min(reach, from + 0.004 + ((to - from - 0.008) * k) / 6));
      const half = Math.sqrt(Math.max(0, reach * reach - x * x));
      return [
        [x, HEAD, -half, tone],
        [x, HEAD, half, tone],
      ] as const;
    }).flat();
    coop.strip(across, 2);
  }
  return coop.made();
}

function hoops() {
  const coop = new Coop();
  for (const low of [0.03, 0.17, 0.67, 0.8]) {
    const high = low + 0.055;
    const rows = Array.from({ length: STAVES + 1 }, (_, i) => {
      const turn = (i / STAVES) * Math.PI * 2;
      const [x, z] = [Math.sin(turn), Math.cos(turn)];
      return [
        [belly(low) - 0.005, low],
        [belly(low) + 0.009, low],
        [belly(high) + 0.009, high],
        [belly(high) - 0.005, high],
      ].map(([r, y]) => [x * r, y, z * r, 1] as const);
    }).flat();
    coop.strip(rows, 4);
  }
  return coop.made();
}

export const CASK_BOARDS = staves();
export const CASK_HOOPS = hoops();
