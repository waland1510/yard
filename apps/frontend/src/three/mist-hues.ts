import * as THREE from 'three';

export const WALLS = 5;
export const ACCENTS = 4;

export interface StreetHues {
  walls: THREE.Color[];
  accents: THREE.Color[];
  trim: THREE.Color;
  leaf: THREE.Color;
  road: THREE.Color;
}

interface Found {
  hue: THREE.Color;
  count: number;
}

const TARMAC = 0x5a5a5f;
const PLAIN = {
  walls: [0xe0c4a6, 0x8a5a48, 0xcdb79c, 0x9a6a54, 0xb9a48c],
  accents: [0x2f4a3c, 0x7a2430, 0x24405e, 0xc9a45a],
  trim: 0xe8dcc4,
  leaf: 0x5f7d4a,
};
const STRIDE = 17;
const SHADES = 24;
const APART = 0.05;
const DARKEST = 0.03;
const PALE = 0.25;

const brightness = ({ r, g, b }: THREE.Color) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const richness = ({ r, g, b }: THREE.Color) => 1 - Math.min(r, g, b) / Math.max(r, g, b, 1e-3);
const between = (a: THREE.Color, b: THREE.Color) => Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);

function tally(street: THREE.Object3D, layers: string, low: number, high: number): Found[] {
  const names = new RegExp(`^(street|set)-(${layers})$`);
  const found = new Map<number, Found>();
  street.traverse((part) => {
    if (!(part instanceof THREE.Mesh) || !names.test(part.name)) return;
    const { position, color } = (part.geometry as THREE.BufferGeometry).attributes;
    if (!color) return;
    for (let i = 0; i < position.count; i += STRIDE) {
      const y = position.getY(i);
      if (y < low || y > high) continue;
      const [r, g, b] = [color.getX(i), color.getY(i), color.getZ(i)];
      const key = ((Math.sqrt(r) * SHADES) << 12) | ((Math.sqrt(g) * SHADES) << 6) | (Math.sqrt(b) * SHADES);
      const known = found.get(key);
      if (known) known.count++;
      else found.set(key, { hue: new THREE.Color(r, g, b), count: 1 });
    }
  });
  return [...found.values()];
}

function best(found: readonly Found[], most: number, worth: (hue: THREE.Color) => number): THREE.Color[] {
  const picked: THREE.Color[] = [];
  const ranked = found
    .map(({ hue, count }) => ({ hue, score: count * worth(hue) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);
  for (const { hue } of ranked)
    if (picked.length < most && picked.every((other) => between(other, hue) > APART)) picked.push(hue);
  return picked;
}

const filled = (picked: readonly THREE.Color[], plain: readonly number[]) =>
  plain.map((hex, i) => (picked.length > 0 ? picked[i % picked.length].clone() : new THREE.Color(hex)));

/** The colours of the houses that stand in a street now, so that those in the mist belong to the same world. */
export function huesOf(street: THREE.Object3D | null): StreetHues {
  const walls = street ? best(tally(street, 'wall', 2, 12), WALLS, (hue) => (brightness(hue) < DARKEST ? 0 : 1)) : [];
  const parts = street ? tally(street, 'trim|solid', 1, 9) : [];
  const accents = filled(
    best(parts, ACCENTS, (hue) => (brightness(hue) < DARKEST ? 0 : richness(hue) ** 2)),
    PLAIN.accents
  );
  const [trim = new THREE.Color(PLAIN.trim)] = best(parts, 1, (hue) =>
    brightness(hue) < PALE ? 0 : (1 - richness(hue)) ** 2
  );
  const [blossom] = [...accents].sort((a, b) => b.r + b.b - 2 * b.g - (a.r + a.b - 2 * a.g));
  const leaves = street ? tally(street, 'leaf', 1, 9) : [];
  const green = best(leaves, 1, (hue) => (brightness(hue) > 0.6 ? 0 : richness(hue)));
  const leaf = green[0] ?? (leaves.length > 0 ? blossom : new THREE.Color(PLAIN.leaf));
  const road = new THREE.Color(TARMAC).multiply(trim.clone().lerp(new THREE.Color(1, 1, 1), 0.6));
  return { walls: filled(walls, PLAIN.walls), accents, trim: trim.clone(), leaf: leaf.clone(), road };
}

export function easeHues(from: StreetHues, to: StreetHues, share: number): void {
  for (const key of ['walls', 'accents'] as const)
    for (const [i, hue] of from[key].entries()) hue.lerp(to[key][i], share);
  for (const key of ['trim', 'leaf', 'road'] as const) from[key].lerp(to[key], share);
}
