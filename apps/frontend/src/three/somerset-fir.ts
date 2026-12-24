import * as THREE from 'three';
import { foliageSheet } from './foliage-sheet';
import { Growth, v3 } from './growth';
import { makeRng, pickFloat, pickFrom } from './rng';

export interface Fir {
  x: number;
  z: number;
  height: number;
  radius: number;
  seed: number;
}

export interface Bough {
  root: THREE.Vector3;
  /** Level: how far it hangs is in `drop`. */
  out: THREE.Vector3;
  drop: number;
  width: number;
  strung: boolean;
  /** The bough before it on its helix is missing, being at the back. */
  parted: boolean;
  tone: THREE.Color;
}

export const NEEDLES = [0x31583d, 0x3c6442, 0x2a4d38, 0x486f4c];
/** Whiter than white, or the dusk that is baked over it would turn it violet. */
const SNOW = new THREE.Color(1.5, 1.55, 1.02);
const LAMPLIGHT = [7, 3.4, 0.3] as const;
const STRING = 0.86;

export function along({ root, out, drop }: Bough, share: number): THREE.Vector3 {
  const at = root.clone().addScaledVector(out, share);
  at.y -= drop * share * (1.6 - 0.6 * share * share);
  return at;
}

/** `room` is what there is in front of the trunk. Nothing grows at the back, which no player ever sees. */
export function boughsOf({ x, z, height, radius, seed }: Fir, room: number): Bough[] {
  const rng = makeRng(seed);
  const turns = Math.round(4 + height * 0.7);
  const flat = Math.min(1, room / (radius * 1.42));
  return [0, 0.5].flatMap((strand) => {
    const boughs: Bough[] = [];
    let turn = 0;
    let parted = true;
    while (turn < turns) {
      const share = 1 - (1 - turn / turns) ** 1.3;
      const reach = radius * ((1 - share) ** 0.94 + 0.08);
      const around = 5 + 3.8 * reach;
      const angle = (turn + strand + (rng() - 0.5) * (0.5 / around)) * Math.PI * 2;
      const length = reach * pickFloat(rng, 0.88, 1.12);
      const drop = length * (0.52 - 0.22 * share + 0.16 * (rng() - 0.5));
      const width = ((Math.PI * 2 * reach) / around) * pickFloat(rng, 0.62, 0.85);
      const tone = new THREE.Color(pickFrom(rng, NEEDLES)).multiplyScalar(pickFloat(rng, 0.8, 1.15));
      turn += 1 / around;
      const depth = Math.sin(angle) * length;
      if (depth < -0.35 * length) {
        parted = true;
        continue;
      }
      boughs.push({
        root: v3(x, height * (0.05 + 0.92 * share) + drop, z),
        out: v3(Math.cos(angle) * length, 0, depth > 0 ? depth * flat : depth),
        drop,
        width,
        strung: strand === 0,
        parted,
        tone,
      });
      parted = false;
    }
    return boughs;
  });
}

const beside = ({ out }: Bough) => v3(-out.z, 0, out.x).normalize();

export function facetedBoughs(boughs: readonly Bough[], rng: () => number): THREE.BufferGeometry {
  const [position, paint]: [number[], number[]] = [[], []];
  const corner = ({ x, y, z }: THREE.Vector3, tone: THREE.Color, shade: number, warmth: number) => {
    position.push(x, y, z);
    paint.push(...tone.toArray().map((value, i) => value * shade * (1 + warmth * LAMPLIGHT[i])));
  };
  for (const bough of boughs) {
    const side = beside(bough);
    const length = bough.out.length();
    const warmth = (share: number) => {
      const away = ((share - STRING) * length) / 0.45;
      return (bough.strung ? 1 : 0.3) * Math.exp(-away * away);
    };
    const shade = (share: number) => 0.3 + 0.95 * share ** 1.5;
    const twigs = Math.min(8, Math.max(3, Math.round(length * 2.2)));
    const share = (i: number) => 0.32 + (0.68 * i) / twigs;
    const snowy = rng() < 0.55;
    for (let i = 0; i < twigs; i++) {
      const [from, to] = [share(i), share(i + 1)];
      const [a, b] = [along(bough, from), along(bough, to)];
      const wide = bough.width * Math.min(1, (1.1 - from) * 2);
      const white = snowy && rng() < 0.8;
      for (const hand of [-1, 1]) {
        const reach = wide * pickFloat(rng, 0.8, 1.15);
        const end = Math.min(1, from + (to - from) * 0.8 + 0.09);
        const tip = along(bough, end).addScaledVector(side, hand * reach);
        tip.y -= reach * 0.6;
        const ends = [
          [a, from],
          [tip, end],
          [b, to],
        ] as const;
        const turned = hand > 0 ? ends : [ends[2], ends[1], ends[0]];
        for (const [at, s] of turned) corner(at, bough.tone, shade(s) * (at === tip ? 1.25 : 0.8), warmth(s));
        if (!white) continue;
        const drift = tip.clone().lerp(a, 0.6);
        for (const [at, s] of turned) {
          const lying = (at === tip ? drift : at).clone();
          lying.y += 0.035;
          corner(lying, SNOW, 0.35 + 0.5 * s, warmth(s) * 0.5);
        }
      }
    }
    const fringe = Math.max(3, Math.round(bough.width * 7));
    for (let i = 0; i < fringe; i++) {
      const across = ((i + 0.5) / fringe) * 2 - 1;
      const s = 0.97 - 0.3 * Math.abs(across);
      const top = along(bough, s).addScaledVector(side, across * bough.width);
      top.y -= Math.abs(across) * bough.width * 0.6;
      const half = (bough.width / fringe) * 1.3;
      const hang = (tone: THREE.Color, shade: number, long: number, out: number, warm: number) => {
        const from = top.clone().addScaledVector(bough.out, out);
        corner(from.clone().addScaledVector(side, -half), tone, shade, warm);
        corner(from.clone().addScaledVector(side, half), tone, shade, warm);
        from.y -= long;
        corner(from, tone, shade * 0.5, 0);
      };
      const fall = (0.22 + 0.3 * rng()) * Math.min(1, length);
      hang(bough.tone, 0.95, fall, 0.05, warmth(s));
      if (snowy && rng() < 0.35) hang(SNOW, 0.62, fall * 0.45, 0.06, 0.06);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function needledBoughs(boughs: readonly Bough[], rng: () => number): THREE.BufferGeometry {
  const leaves = new Growth();
  const rects = foliageSheet().rects.fir;
  for (const bough of boughs) {
    const [from, to] = [along(bough, 0.2), along(bough, 1.08)];
    const run = to.clone().sub(from);
    const side = beside(bough);
    const hang = side.clone().cross(run).normalize();
    for (const [across, width] of [
      [side, bough.width * 2.2],
      [hang, bough.width * 1.5],
    ] as const)
      leaves.card(
        from.clone().lerp(to, 0.5),
        across.clone().multiplyScalar(width),
        run,
        pickFrom(rng, rects),
        bough.tone,
        (at, normal) => {
          const out = Math.hypot(at.x - bough.root.x, at.z - bough.root.z) / bough.out.length();
          normal.set(at.x - bough.root.x, bough.out.length() * 0.75, at.z - bough.root.z);
          return 0.2 + 0.86 * Math.min(1, out) ** 1.4;
        }
      );
  }
  return leaves.geometry();
}

export function stringOfLights(boughs: readonly Bough[], spacing: number): THREE.Vector3[] {
  const ties = boughs.filter(({ strung }) => strung);
  return ties.slice(1).flatMap((tie, i) => {
    if (tie.parted) return [];
    const [from, to] = [along(ties[i], STRING), along(tie, STRING)];
    const run = from.distanceTo(to);
    const count = Math.max(1, Math.round(run / spacing));
    return Array.from({ length: count }, (_, k) => {
      const share = k / count;
      const at = from.clone().lerp(to, share);
      at.y += 0.05 - run * 0.5 * share * (1 - share);
      return at;
    });
  });
}
