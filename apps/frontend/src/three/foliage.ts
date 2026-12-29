import * as THREE from 'three';
import { bushColours, crownColours, inBloom, luckAt, seasonNow, withyColours } from './foliage-season';
import { barkMaps, foliageSheet, LEAF_CUTOFF, type Spray } from './foliage-sheet';
import { bowed, FLAKING, Growth, taper, v3 } from './growth';
import { patchMaterial } from './material-patch';
import { MeshBatch } from './mesh-batch';
import { driftTexture, holdTextures } from './relief-shader';
import { makeRng, pickFloat, pickFrom } from './rng';
import type { Point, StreetKit } from './street-kit';
import { type Cluster, crownClusters, type Outline, reachAt } from './tree-crown';

export type Species = 'plane' | 'lime' | 'cherry' | 'willow' | 'bare';
type Rng = () => number;

interface Habit {
  spray: Spray;
  fork: number;
  girth: number;
  crown: Outline;
  limbs: number;
  clusters: number;
  cards: number;
  card: number;
  inside: number;
}

const HABITS: Record<Species, Habit> = {
  plane: {
    spray: 'plane',
    fork: 0.32,
    girth: 0.027,
    crown: { foot: 0.36, wide: 0.37, widest: 0.38, above: 2, below: 2.4 },
    limbs: 6,
    clusters: 23,
    cards: 480,
    card: 0.132,
    inside: 0.5,
  },
  lime: {
    spray: 'broad',
    fork: 0.24,
    girth: 0.023,
    crown: { foot: 0.33, wide: 0.28, widest: 0.34, above: 1.7, below: 2.4 },
    limbs: 6,
    clusters: 23,
    cards: 480,
    card: 0.118,
    inside: 0.48,
  },
  cherry: {
    spray: 'blossom',
    fork: 0.27,
    girth: 0.03,
    crown: { foot: 0.4, wide: 0.46, widest: 0.5, above: 2.4, below: 2 },
    limbs: 7,
    clusters: 31,
    cards: 2050,
    card: 0.102,
    inside: 0.88,
  },
  willow: {
    spray: 'broad',
    fork: 0.34,
    girth: 0.038,
    crown: { foot: 0.42, wide: 0.42, widest: 0.42, above: 2.1, below: 2.4 },
    limbs: 6,
    clusters: 18,
    cards: 250,
    card: 0.12,
    inside: 0.55,
  },
  bare: {
    spray: 'twig',
    fork: 0.3,
    girth: 0.03,
    crown: { foot: 0.35, wide: 0.42, widest: 0.5, above: 2, below: 2 },
    limbs: 7,
    clusters: 0,
    cards: 0,
    card: 0.17,
    inside: 1,
  },
};

export interface TreeSpec {
  species: Species;
  height: number;
  colours: readonly number[];
  bark?: number;
  detail?: number;
}

export interface GrownTree {
  wood: THREE.BufferGeometry;
  leaves: THREE.BufferGeometry;
  trunk: { through: readonly THREE.Vector3[]; radius: number };
}

const THINS = 0.78;

export interface Trunk {
  top: number;
  at: (y: number) => { x: number; z: number; radius: number };
}

function trunkOf({ through, radius }: GrownTree['trunk'], planted: THREE.Matrix4): Trunk {
  const rings = through.map((point) => point.clone().applyMatrix4(planted));
  const thick = radius * planted.getMaxScaleOnAxis();
  const last = rings.length - 1;
  return {
    top: rings[last].y,
    at(y) {
      const above = rings.findIndex((ring) => ring.y >= y);
      const next = above < 0 ? last : Math.max(1, above);
      const [from, to] = [rings[next - 1], rings[next]];
      const share = THREE.MathUtils.clamp((y - from.y) / (to.y - from.y), 0, 1);
      const { x, z } = from.clone().lerp(to, share);
      return { x, z, radius: thick * (1 - (1 - THINS) * ((next - 1 + share) / last)) };
    },
  };
}

const UP = v3(0, 1, 0);

interface Lobe extends Cluster {
  tone: THREE.Color;
}

function leafTone(colour: number) {
  const tone = new THREE.Color(colour);
  const hsl = tone.getHSL({ h: 0, s: 0, l: 0 });
  return tone.setHSL(hsl.h, hsl.s * 0.78, hsl.l * 0.96);
}

function varied(rng: Rng, tone: THREE.Color, out: THREE.Color) {
  const pale = (tone.r + tone.g + tone.b) / 3;
  const warm = (rng() - 0.5) * 0.24 * (1 - pale * 0.9);
  const light = 0.84 + rng() * 0.32;
  return out.setRGB(tone.r * light * (1 + warm), tone.g * light, tone.b * light * (1 - warm));
}

function dress(
  growth: Growth,
  rng: Rng,
  lobes: readonly Lobe[],
  { spray, cards, size, inside, curl = 0 }: { spray: Spray; cards: number; size: number; inside: number; curl?: number }
) {
  const rects = foliageSheet().rects[spray];
  const middle = v3(0, 0, 0);
  for (const lobe of lobes) middle.addScaledVector(lobe.middle, 1 / lobes.length);
  const bulk = lobes.map(({ size: s }) => s.x * s.y + s.y * s.z + s.x * s.z);
  const total = bulk.reduce((sum, each) => sum + each, 0);
  let [low, high, wide] = [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, 0.01];
  for (const { middle: m, size: s } of lobes) {
    low = Math.min(low, m.y - s.y);
    high = Math.max(high, m.y + s.y);
    wide = Math.max(wide, Math.hypot(m.x - middle.x, m.z - middle.z) + Math.max(s.x, s.z));
  }
  const [at, out, across, up, tone] = [v3(0, 0, 0), v3(0, 0, 0), v3(0, 0, 0), v3(0, 0, 0), new THREE.Color()];
  const tilt = new THREE.Quaternion();
  const spin = new THREE.Quaternion();
  const depth = (lobe: Lobe, point: THREE.Vector3) =>
    Math.hypot(
      (point.x - lobe.middle.x) / lobe.size.x,
      (point.y - lobe.middle.y) / lobe.size.y,
      (point.z - lobe.middle.z) / lobe.size.z
    );
  lobes.forEach((lobe, k) => {
    const count = Math.max(3, Math.round((cards * bulk[k]) / total));
    for (let i = 0; i < count; i++) {
      const rise = 1 - (2 * (i + 0.5)) / count;
      const angle = i * 2.39996 + k + rng() * 0.8;
      const ring = Math.sqrt(1 - rise * rise);
      const reach = 1 - 0.42 * rng() ** 2;
      out.set(Math.cos(angle) * ring, rise, Math.sin(angle) * ring);
      at.copy(out).multiplyScalar(reach).multiply(lobe.size).add(lobe.middle);
      if (lobes.some((other) => other !== lobe && depth(other, at) < 0.62)) continue;
      tilt.setFromUnitVectors(v3(0, 0, 1), out);
      spin.setFromEuler(new THREE.Euler(pickFloat(rng, -0.95, 0.95), pickFloat(rng, -0.95, 0.95), rng() * Math.PI * 2));
      tilt.multiply(spin);
      const side = size * pickFloat(rng, 0.8, 1.25);
      across.set(side, 0, 0).applyQuaternion(tilt);
      up.set(0, side, 0).applyQuaternion(tilt);
      const light = (corner: THREE.Vector3, normal: THREE.Vector3) => {
        normal.copy(corner).sub(lobe.middle).divide(lobe.size);
        const under = 0.8 + 0.2 * Math.min(1, Math.max(0, normal.y + 0.7));
        const edge = Math.min(1, Math.hypot(corner.x - middle.x, corner.z - middle.z) / wide);
        const lift = (corner.y - low) / (high - low);
        normal.x += (corner.x - middle.x) / wide;
        normal.z += (corner.z - middle.z) / wide;
        normal.y += 0.35 + (corner.y - middle.y) / (high - low);
        const open = Math.min(1, Math.max(edge, lift) ** 1.6 * 1.12);
        return (inside + (1 - inside) * open) * under * (0.86 + 0.2 * lift);
      };
      const bow = curl && (i % 2 ? curl : -curl * 0.6);
      growth.card(at, across, up, pickFrom(rng, rects), varied(rng, lobe.tone, tone), light, bow);
    }
  });
}

function curtains(
  growth: Growth,
  rng: Rng,
  lobes: readonly Lobe[],
  { height, cards, wide, axis }: { height: number; cards: number; wide: number; axis: THREE.Vector3 }
) {
  const rects = foliageSheet().rects.willow;
  const shade = new THREE.Color();
  for (let i = 0; i < cards; i++) {
    const { middle, size, tone } = lobes[i % lobes.length];
    const outward = Math.atan2(middle.z - axis.z, middle.x - axis.x);
    const angle = outward + pickFloat(rng, -1.7, 1.7);
    const reach = pickFloat(rng, 0.3, 1.05);
    const top = v3(
      middle.x + Math.cos(angle) * reach * size.x,
      middle.y + size.y * (1.05 - 0.75 * reach * reach),
      middle.z + Math.sin(angle) * reach * size.z
    );
    const out = Math.min(1, Math.hypot(top.x - axis.x, top.z - axis.z) / wide);
    const foot = height * pickFloat(rng, 0.1, 0.26);
    const drop = Math.min(height * pickFloat(rng, 0.17, 0.26 + 0.2 * out), top.y - foot);
    const face = outward + Math.PI / 2 + pickFloat(rng, -0.8, 0.8);
    const width = height * pickFloat(rng, 0.09, 0.13);
    const flung = pickFloat(rng, 0, 0.04) * drop;
    growth.card(
      v3(top.x + (Math.cos(outward) * flung) / 2, top.y - drop / 2, top.z + (Math.sin(outward) * flung) / 2),
      v3(Math.cos(face) * width, 0, Math.sin(face) * width),
      v3(-Math.cos(outward) * flung, drop, -Math.sin(outward) * flung),
      pickFrom(rng, rects),
      varied(rng, tone, shade),
      (corner, normal) => {
        normal.set(corner.x - axis.x, wide * 0.55, corner.z - axis.z);
        return (0.45 + 0.55 * out) * (0.8 + 0.25 * Math.min(1, corner.y / height));
      }
    );
  }
}

function twigs(
  growth: Growth,
  rng: Rng,
  from: THREE.Vector3,
  heading: THREE.Vector3,
  size: number,
  tone: THREE.Color,
  crossed = true
) {
  const rects = foliageSheet().rects.twig;
  const up = heading.clone().multiplyScalar(size);
  const across = v3(rng() - 0.5, rng() - 0.5, rng() - 0.5)
    .cross(heading)
    .normalize();
  const second = across.clone().cross(heading);
  const middle = from.clone().addScaledVector(up, 0.48);
  for (const side of crossed ? [across, second] : [across])
    growth.card(middle, side.multiplyScalar(size), up, pickFrom(rng, rects), tone, (_, normal) => {
      normal.copy(side).addScaledVector(UP, size * 0.6);
      return 1;
    });
}

function branches(
  { wood, leaves }: { wood: Growth; leaves: Growth },
  rng: Rng,
  spec: { from: THREE.Vector3; heading: THREE.Vector3; length: number; radius: number; order: number },
  tones: { wood: THREE.Color; twig: THREE.Color },
  leaf?: (at: THREE.Vector3) => void
) {
  const { from, heading, length, radius, order } = spec;
  const to = from.clone().addScaledVector(heading, length);
  const steps = order > 2 ? 3 : 2;
  wood.limb(bowed(rng, from, to, length * 0.05, steps), taper(radius, radius * 0.66, steps), {
    sides: order > 2 ? 7 : order > 1 ? 5 : 4,
    tone: tones.wood,
  });
  if (order === 0) {
    twigs(leaves, rng, to, heading, length * 1.5, tones.twig);
    leaf?.(to);
    return;
  }
  const forks = order > 2 ? 3 : 2;
  const turn = rng() * Math.PI * 2;
  const side = v3(0, 0, 0);
  const over = v3(0, 0, 0);
  for (let i = 0; i < forks; i++) {
    const angle = turn + (i / forks) * Math.PI * 2;
    side.crossVectors(heading, Math.abs(heading.y) > 0.9 ? v3(1, 0, 0) : UP).normalize();
    over.crossVectors(heading, side);
    const next = heading
      .clone()
      .multiplyScalar(pickFloat(rng, 1.1, 1.9))
      .addScaledVector(side, Math.cos(angle))
      .addScaledVector(over, Math.sin(angle));
    next.y += 0.22;
    branches(
      { wood, leaves },
      rng,
      {
        from: to,
        heading: next.normalize(),
        length: length * pickFloat(rng, 0.62, 0.86),
        radius: radius * 0.66,
        order: order - 1,
      },
      tones,
      leaf
    );
    if (order > 1 && rng() < 0.5) twigs(leaves, rng, from.clone().lerp(to, 0.6), next, length * 0.6, tones.twig);
  }
}

function lastLeaves(growth: Growth, rng: Rng, at: THREE.Vector3, colours: readonly number[]) {
  if (rng() > 0.45) return;
  const rects = foliageSheet().rects.leaf;
  const tone = new THREE.Color();
  for (let i = 0; i < 7; i++) {
    const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(rng() * 6, rng() * 6, rng() * 6));
    const size = pickFloat(rng, 0.17, 0.28);
    growth.card(
      at.clone().add(v3(rng() - 0.5, rng() - 0.6, rng() - 0.5).multiplyScalar(0.8)),
      v3(size, 0, 0).applyQuaternion(turn),
      v3(0, size, 0).applyQuaternion(turn),
      pickFrom(rng, rects),
      varied(rng, leafTone(pickFrom(rng, colours)), tone),
      (_, normal) => {
        normal.set(0, 1, 0).applyQuaternion(turn);
        return 1;
      }
    );
  }
}

const BARK_TONE = 0x7d7264;
/** The bark picture averages mid grey, so its tint has to start brighter than the bark. */
const BARK_LIFT = 1.9;

interface Shoot {
  path: readonly THREE.Vector3[];
  cluster: Cluster;
  weight: number;
}

interface Stem {
  trunk: readonly THREE.Vector3[];
  radius: number;
  tone: THREE.Color;
  flaking: boolean;
  fine: boolean;
  twiggy: boolean;
  leafless: boolean;
}

function framework(
  wood: Growth,
  rng: Rng,
  { trunk, radius, tone, flaking, fine, twiggy, leafless: bare }: Stem,
  { outline, limbs, height, axis }: { outline: Outline; limbs: number; height: number; axis: THREE.Vector3 },
  clusters: readonly Cluster[]
): Shoot[] {
  const head = trunk[trunk.length - 1];
  const spots = [v3(axis.x, height * (outline.foot + (1 - outline.foot) * 0.66), axis.z)];
  for (let i = 1; i < limbs; i++) {
    const angle = i * 2.4 + rng() * 0.6;
    const level = 0.12 + ((i * 0.618 + 0.3) % 1) * 0.58;
    const reach = reachAt(outline, level) * height * pickFloat(rng, 0.42, 0.58);
    const y = height * (outline.foot + (1 - outline.foot) * level);
    spots.push(v3(axis.x + Math.cos(angle) * reach, y, axis.z + Math.sin(angle) * reach));
  }
  const steps = fine ? 4 : 2;
  const boughs = spots.map((spot, i) => {
    const from = i % 2 ? trunk[trunk.length - 2].clone().lerp(head, 0.55) : head.clone();
    const bow = i === 0 ? 0 : -height * 0.025;
    const thick = radius * (i === 0 ? 0.62 : 0.5);
    const path = bowed(rng, from, spot, bow, steps);
    const radii = taper(thick, radius * 0.2, steps);
    const tip = spot
      .clone()
      .sub(path[steps - 1])
      .setLength(height * 0.07)
      .add(spot);
    wood.limb(bare ? [...path, tip] : path, bare ? [...radii, radius * 0.03] : radii, {
      sides: fine ? 7 : 4,
      tone,
      flaking,
    });
    return [...path, tip];
  });
  const near = (spot: THREE.Vector3) =>
    clusters.reduce((best, one) => (one.middle.distanceTo(spot) < best.middle.distanceTo(spot) ? one : best));
  const ends = boughs.map((path): Shoot => ({ path: path.slice(-2), cluster: near(path[steps]), weight: 0 }));
  const shoots = clusters.map((cluster, i): Shoot => {
    const { middle, size } = cluster;
    const weight = size.x * size.y;
    const costs = spots.map((spot) => spot.distanceTo(middle) + Math.max(0, spot.y - middle.y) * 0.9);
    const from = boughs[costs.indexOf(Math.min(...costs))][steps - (i % 2)];
    const bends = fine ? 2 : 1;
    const path = bowed(rng, from.clone(), middle, height * 0.012, bends);
    wood.limb(path, taper(radius * 0.18, radius * 0.07, bends), { sides: fine ? 4 : 3, tone, flaking });
    if (!twiggy) return { path, cluster, weight };
    const angle = rng() * Math.PI * 2;
    const tip = middle
      .clone()
      .sub(from)
      .normalize()
      .add(v3(Math.cos(angle) * 0.5, 0.2 + rng() * 0.4, Math.sin(angle) * 0.5))
      .multiply(size)
      .multiplyScalar(0.62)
      .add(middle);
    const end = bowed(rng, middle.clone(), tip, size.y * 0.12, 2);
    wood.limb(end, taper(radius * 0.07, radius * 0.02, 2), { sides: 3, tone });
    return { path: [...path, ...end.slice(1)], cluster, weight };
  });
  return [...shoots, ...ends];
}

function wayOut({ middle, size }: Cluster, from: THREE.Vector3, heading: THREE.Vector3): number {
  const [start, way] = [from.clone().sub(middle).divide(size), heading.clone().divide(size)];
  const [square, half] = [way.dot(way), start.dot(way)];
  const root = half * half - square * (start.dot(start) - 1);
  return root > 0 ? Math.max(0, (Math.sqrt(root) - half) / square) : 0;
}

const TWIG_FILL = 0.78;
const MOST_TWIGS = 340;

function sprout(
  growth: Growth,
  rng: Rng,
  shoots: readonly Shoot[],
  {
    twigs: count,
    size,
    colours,
    crossed,
  }: { twigs: number; size: number; colours: readonly number[]; crossed: boolean }
) {
  const total = shoots.reduce((sum, { weight }) => sum + weight, 0);
  const [side, over, tone] = [v3(0, 0, 0), v3(0, 0, 0), new THREE.Color()];
  shoots.forEach(({ path, cluster, weight }, k) => {
    const base = leafTone(pickFrom(rng, colours));
    const many = Math.max(4, Math.round((count * weight) / total));
    for (let i = 0; i < many; i++) {
      const last = i === many - 1;
      const run = (last ? 1 : 0.32 + (0.68 * (i + rng() * 0.7)) / many) * (path.length - 1);
      const piece = Math.min(path.length - 2, Math.floor(run));
      const foot = path[piece].clone().lerp(path[piece + 1], run - piece);
      const heading = path[piece + 1].clone().sub(path[piece]).normalize();
      side.crossVectors(heading, Math.abs(heading.y) > 0.9 ? v3(1, 0, 0) : UP).normalize();
      over.crossVectors(heading, side);
      const [turn, splay] = [i * 2.39996 + k, last ? 0.15 : pickFloat(rng, 0.7, 1.6)];
      heading.addScaledVector(side, Math.cos(turn) * splay).addScaledVector(over, Math.sin(turn) * splay);
      heading.y += 0.3;
      heading.normalize();
      const reach = (wayOut(cluster, foot, heading) * pickFloat(rng, 0.85, 1.12)) / TWIG_FILL;
      const long = THREE.MathUtils.clamp(reach, size * 0.6, size * 1.7);
      twigs(growth, rng, foot, heading, long, varied(rng, base, tone), crossed || last);
    }
  });
}

const leafless = (species: Species) => species !== 'bare' && seasonNow()?.season === 'winter';

/** A spring tree in blossom costs four times the cards of a leafy one, so it gets fewer. */
const BLOSSOM_DETAIL = 0.45;

export function growTree(rng: Rng, spec: TreeSpec): GrownTree {
  const { species, height, colours, bark = BARK_TONE, detail = 1 } = spec;
  const { spray, fork, girth, crown, limbs, clusters, cards, card, inside } = HABITS[species];
  const wood = new Growth();
  const leaves = new Growth();
  const tone = new THREE.Color(bark).multiplyScalar(BARK_LIFT);
  const fine = detail > 0.6;
  const flaking = species === 'plane';
  const radius = height * girth;
  const lean = v3(pickFloat(rng, -0.04, 0.04) * height, height * fork, pickFloat(rng, -0.04, 0.04) * height);
  const roots = (fine ? [-0.012, 0.004, 0.025, 0.06] : [-0.012, 0.03]).map((y) => v3(0, y * height, 0));
  const trunk = [...roots, ...bowed(rng, v3(lean.x * 0.1, height * 0.12, lean.z * 0.1), lean, 0, fine ? 3 : 2)];
  // The trunk closes inside its leading bough, which a bare tree does not have.
  const crotch = lean.clone().setY(lean.y + radius * (species === 'bare' ? 0.7 : 2.6));
  wood.limb([...trunk, crotch], [...taper(radius, radius * THINS, trunk.length - 1), 0], {
    sides: fine ? 15 : 6,
    tone,
    flare: fine ? 0.75 : 0.4,
    flaking,
  });

  if (species === 'bare') {
    const twig = new THREE.Color(bark);
    for (let i = 0; i < limbs; i++) {
      const angle = i * 2.4 + rng() * 0.5;
      const spread = 0.35 + (i / limbs) * 0.95;
      branches(
        { wood, leaves },
        rng,
        {
          from: trunk[trunk.length - 1 - (i % 2)],
          heading: v3(Math.cos(angle) * spread, 1, Math.sin(angle) * spread).normalize(),
          length: height * pickFloat(rng, 0.17, 0.23) * (detail > 1 ? 0.88 : 1),
          radius: radius * 0.52,
          order: detail > 1 ? 4 : 3,
        },
        { wood: tone, twig },
        (at) => lastLeaves(leaves, rng, at, colours)
      );
    }
    return { wood: wood.geometry(), leaves: leaves.geometry(), trunk: { through: trunk, radius } };
  }

  const axis = v3(lean.x * 1.4, 0, lean.z * 1.4);
  const count = Math.max(7, Math.round(clusters * (0.3 + 0.7 * detail)));
  const lobes = crownClusters(rng, crown, height, count, axis).map((cluster) => ({
    ...cluster,
    tone: leafTone(pickFrom(rng, colours)),
  }));
  const shoots = framework(
    wood,
    rng,
    { trunk, radius, tone, flaking, fine, twiggy: fine && species !== 'cherry', leafless: leafless(species) },
    { outline: crown, limbs, height, axis },
    lobes
  );
  const size = height * card * (detail > 1 ? 1 / Math.sqrt(detail) : 1 + (1 - detail) * 0.75);
  if (leafless(species))
    sprout(leaves, rng, shoots, { twigs: Math.min(cards, MOST_TWIGS) * detail, size, colours, crossed: detail >= 0.5 });
  else
    dress(leaves, rng, lobes, {
      spray,
      cards: cards * detail,
      size,
      inside,
      curl: fine && spray !== 'blossom' ? 0.42 : 0,
    });
  if (species === 'willow')
    curtains(leaves, rng, lobes, { height, cards: 330 * detail, wide: height * crown.wide, axis });
  return { wood: wood.geometry(), leaves: leaves.geometry(), trunk: { through: trunk, radius } };
}

export interface BushSpec {
  /** Half extents. */
  size: Point;
  colours: readonly number[];
  spray?: Spray;
  cards?: number;
  leaf?: number;
}

/** Any darker, and painted-parts.ts takes it for polished iron. */
const DARKEST = 0.095;

export function underLeaves(colour: number): THREE.Color {
  const tone = new THREE.Color(colour);
  return tone.multiplyScalar(DARKEST / Math.max(tone.r, tone.g, tone.b));
}

/** Its middle is at the origin, not its foot. */
export function growBush(rng: Rng, { size, colours, spray = 'box', cards = 60, leaf }: BushSpec) {
  const leaves = new Growth();
  const [w, h, d] = size;
  const lobes = Array.from({ length: 3 }, (_, i) => {
    const angle = i * 2.1 + rng();
    return {
      middle: v3(Math.cos(angle) * w * 0.34, (rng() - 0.5) * h * 0.3, Math.sin(angle) * d * 0.34),
      size: v3(w * 0.68, h * 0.85, d * 0.68),
      tone: leafTone(pickFrom(rng, colours)),
    };
  });
  dress(leaves, rng, lobes, { spray, cards, size: leaf ?? Math.min(w, h, d) * 0.85, inside: 0.4 });
  return leaves.geometry();
}

export interface HedgeSpec {
  /** Full extents. */
  size: Point;
  colours: readonly number[];
}

/** Only the leafy skin: it needs something dark and solid inside. */
export function growHedge(rng: Rng, { size: [w, h, d], colours }: HedgeSpec) {
  const leaf = 0.34;
  const leaves = new Growth();
  const rects = foliageSheet().rects.box;
  const shade = new THREE.Color();
  const turn = new THREE.Quaternion();
  const tilt = new THREE.Euler();
  const faces = [
    { out: v3(0, 0, 1), along: v3(w, 0, 0), up: v3(0, h, 0), from: v3(-w / 2, 0, d / 2) },
    { out: v3(0, 0, -1), along: v3(-w, 0, 0), up: v3(0, h, 0), from: v3(w / 2, 0, -d / 2) },
    { out: v3(1, 0, 0), along: v3(0, 0, -d), up: v3(0, h, 0), from: v3(w / 2, 0, d / 2) },
    { out: v3(-1, 0, 0), along: v3(0, 0, d), up: v3(0, h, 0), from: v3(-w / 2, 0, -d / 2) },
    { out: v3(0, 1, 0), along: v3(w, 0, 0), up: v3(0, 0, -d), from: v3(-w / 2, h, d / 2) },
  ];
  for (const { out, along, up, from } of faces) {
    const count = Math.round((along.length() * up.length()) / (leaf * leaf * 0.42));
    for (let i = 0; i < count; i++) {
      const at = from
        .clone()
        .addScaledVector(along, (i + 0.5) / count)
        .addScaledVector(up, (i * 0.618034 + rng() * 0.06) % 1)
        .addScaledVector(out, (rng() - 0.6) * leaf * 0.3);
      tilt.set(pickFloat(rng, -0.5, 0.5), pickFloat(rng, -0.5, 0.5), rng() * Math.PI * 2);
      turn.setFromUnitVectors(v3(0, 0, 1), out).multiply(new THREE.Quaternion().setFromEuler(tilt));
      const side = leaf * pickFloat(rng, 0.8, 1.2);
      leaves.card(
        at,
        v3(side, 0, 0).applyQuaternion(turn),
        v3(0, side, 0).applyQuaternion(turn),
        pickFrom(rng, rects),
        varied(rng, leafTone(pickFrom(rng, colours)), shade),
        (corner, normal) => {
          normal
            .copy(out)
            .multiplyScalar(1.4)
            .add(v3(corner.x / w, corner.y / h - 0.4, corner.z / d));
          return 0.5 + 0.5 * Math.min(1, Math.max(0, corner.y / h) ** 0.7);
        }
      );
    }
  }
  return leaves.geometry();
}

export function growFir(
  rng: Rng,
  spec: { foot: number; height: number; radius: number; whorls: number; colours: readonly number[]; frost?: number }
) {
  const { foot, height, radius, whorls, colours } = spec;
  const frost = seasonNow()?.season === 'winter' ? Math.max(spec.frost ?? 0, 0.6) : (spec.frost ?? 0);
  const leaves = new Growth();
  const rects = foliageSheet().rects.fir;
  const shade = new THREE.Color();
  const snow = new THREE.Color(0xdfe8f6);
  for (let whorl = 0; whorl < whorls; whorl++) {
    const t = whorl / whorls;
    const reach = radius * (1 - t) ** 0.92 + radius * 0.05;
    const count = Math.max(5, Math.round(6 + 15 * (1 - t)));
    const y = foot + (height - foot) * t;
    for (let i = 0; i < count; i++) {
      const angle = ((i + rng() * 0.7) / count) * Math.PI * 2 + whorl;
      const length = reach * pickFloat(rng, 0.95, 1.25);
      const droop = pickFloat(rng, -0.95, -0.35) + t * 0.4;
      const out = v3(Math.cos(angle), droop, Math.sin(angle)).normalize();
      const side = v3(-Math.sin(angle), pickFloat(rng, -0.25, 0.25), Math.cos(angle)).normalize();
      const width = length * 0.7 + 0.35;
      const middle = v3(0, y + length * 0.22, 0).addScaledVector(out, length * 0.55);
      const tone = varied(rng, leafTone(pickFrom(rng, colours)), shade);
      const bend = (corner: THREE.Vector3, normal: THREE.Vector3) => {
        const from = Math.hypot(corner.x, corner.z) / (reach + 0.01);
        normal.set(corner.x, reach * 0.75, corner.z);
        return 0.2 + 0.86 * Math.min(1, from) ** 1.4;
      };
      leaves.card(
        middle,
        side.clone().multiplyScalar(width),
        out.clone().multiplyScalar(length),
        pickFrom(rng, rects),
        tone,
        bend
      );
      if (rng() < frost) {
        const drift = middle.clone().addScaledVector(out, length * 0.14);
        drift.y += 0.05;
        leaves.card(
          drift,
          side.multiplyScalar(width * 0.8),
          out.multiplyScalar(length * 0.72),
          pickFrom(rng, rects),
          snow,
          bend
        );
      }
    }
  }
  return leaves.geometry();
}

const SWAY = `
  vec3 rooted = position;
  #ifdef USE_INSTANCING
    rooted += instanceMatrix[3].xyz;
  #endif
  float gust = .6 + .4 * sin(breeze * .37 + rooted.x * .05);
  transformed += gust * vec3(
    .034 * sin(breeze * 1.1 + rooted.x * .45 + rooted.y * .3) + .014 * sin(breeze * 3.7 + rooted.z * 2.9 + uv.x * 9.),
    .016 * sin(breeze * 2.3 + rooted.z * 1.7 + uv.y * 7.),
    .028 * sin(breeze * .9 + rooted.z * .5 + rooted.y * .4)
  );`;

/** The shader tells folded leaves by the first row of the sheet: their pictures have to stay there. */
export function leafMaterial(breeze: { value: number }): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({
    map: foliageSheet().texture,
    vertexColors: true,
    alphaTest: LEAF_CUTOFF,
    alphaToCoverage: true,
    side: THREE.DoubleSide,
    roughness: 0.82,
  });
  return patchMaterial(material, 'leaf', (shader) => {
    shader.uniforms.breeze = breeze;
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'uniform float breeze;\nvoid main() {')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${SWAY}`);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec3 leafPlane = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
        float leafFolds = step(vMapUv.y, .25);
        diffuseColor.a *= smoothstep(.12 - .1 * leafFolds, .38 - .23 * leafFolds, abs(dot(leafPlane, normalize(vViewPosition))));`
      )
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal *= faceDirection;')
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        reflectedLight.directDiffuse *= .7;
        reflectedLight.indirectDiffuse *= 1.4;
        reflectedLight.directSpecular *= .2;
        reflectedLight.indirectSpecular *= .45;
        #if NUM_DIR_LIGHTS > 0
          vec3 sunward = directionalLights[0].direction;
          float behind = pow(saturate(dot(-geometryViewDir, sunward)), 4.) + .3 * saturate(dot(-normal, sunward));
          float leafPeak = max(.02, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)));
          vec3 leafThrough = diffuseColor.rgb * (.55 + .45 * diffuseColor.rgb / leafPeak);
          reflectedLight.directDiffuse += .36 * behind * directionalLights[0].color * leafThrough;
        #endif`
      );
  });
}

export function barkMaterial(): THREE.MeshStandardMaterial {
  const { colour, relief } = barkMaps();
  const material = new THREE.MeshStandardMaterial({
    map: colour,
    normalMap: relief,
    vertexColors: true,
    roughness: 0.94,
  });
  const barkDrift = driftTexture();
  holdTextures(material, { barkDrift });
  return patchMaterial(material, 'bark', (shader) => {
    shader.uniforms.barkDrift = { value: barkDrift };
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform sampler2D barkDrift;\nvoid main() {')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float barkFlaking = step(${(FLAKING / 2).toFixed(1)}, vMapUv.y);
        vec4 barkPatch = texture2D(barkDrift, vMapUv * vec2(1., 1.3));
        vec4 barkFlake = texture2D(barkDrift, vMapUv * vec2(3., 2.9) + .31);
        float barkOld = smoothstep(.47, .5, barkPatch.r * .72 + barkFlake.g * .28);
        float barkFresh = smoothstep(.55, .575, barkPatch.g * .7 + barkFlake.r * .3);
        vec3 barkSkin = mix(vec3(.34, .32, .25), vec3(.18, .16, .13), barkOld);
        barkSkin = mix(barkSkin, vec3(.55, .52, .41), barkFresh);
        diffuseColor.rgb = mix(diffuseColor.rgb, barkSkin * (.72 + sampledDiffuseColor.g), barkFlaking);`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `vec3 barkSmooth = normal;
        #include <normal_fragment_maps>
        normal = normalize(mix(normal, barkSmooth, barkFlaking * .72));`
      );
  });
}

export function fallenLeaf(variant: 0 | 1): THREE.BufferGeometry {
  const [u0, v0, u1, v1] = foliageSheet().rects.leaf[variant];
  const geometry = new THREE.PlaneGeometry(2, 2, 1, 2).rotateX(-Math.PI / 2);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i));
    if (position.getZ(i) !== 0) position.setY(i, 0.35);
  }
  return geometry;
}

export const LEAF_CUTOUT = { alphaTest: LEAF_CUTOFF, side: THREE.DoubleSide } as const;

const PLAIN = new THREE.Color(0xffffff);
const NEUTRAL = [0xffffff, 0xffffff, 0xf2f4e8, 0xe2e6d6];

const SUMMER_LEAVES = [0x6f9a45, 0x5f8a3c, 0x82a951];

/** The tree that stands here at this time of year. */
export function treeThisSeason(spec: TreeSpec, luck: number): TreeSpec {
  const season = seasonNow()?.season;
  const { species, detail = 1 } = spec;
  if (!season || (species === 'cherry' && season === 'spring')) return spec;
  if (species === 'cherry') return { ...spec, colours: crownColours(SUMMER_LEAVES, luck), species: 'lime' };
  if (species === 'willow' && season === 'winter') return { ...spec, colours: withyColours(), detail: detail * 0.6 };
  if (species === 'bare') {
    const colours = crownColours(SUMMER_LEAVES, 1);
    return season === 'spring' || season === 'summer' ? { ...spec, colours, species: 'lime' } : spec;
  }
  if (species === 'willow') return { ...spec, colours: crownColours(spec.colours, 1) };
  const colours = crownColours(spec.colours, luck);
  return inBloom(luck)
    ? { ...spec, colours, species: 'cherry', detail: detail * BLOSSOM_DETAIL }
    : { ...spec, colours };
}

export function treeInStreet(kit: StreetKit, rng: Rng, spec: TreeSpec, [x, y, z]: Point) {
  const foot = kit.world(x, y, z);
  const { wood, leaves } = growTree(rng, treeThisSeason(spec, luckAt(foot.x, foot.z)));
  kit.shape(wood, 'bark', PLAIN, [x, y, z], [1, 1, 1]);
  kit.shape(leaves, 'leaf', PLAIN, [x, y, z], [1, 1, 1]);
  wood.dispose();
  leaves.dispose();
}

export function bushInStreet(kit: StreetKit, rng: Rng, spec: BushSpec, [x, y, z]: Point) {
  const leaves = growBush(rng, { ...spec, colours: bushColours(spec.colours) });
  kit.shape(leaves, 'leaf', PLAIN, [x, y, z], [1, 1, 1]);
  leaves.dispose();
}

type Clothing = Pick<BushSpec, 'spray' | 'cards' | 'leaf'>;

interface Planted {
  matrix: THREE.Matrix4;
  tint: THREE.Color;
}

export class Grove {
  private readonly breeze = { value: 0 };
  private readonly stock = new Map<string, { shape: Partial<GrownTree>; planted: Planted[]; casts: boolean }>();
  private readonly placer = new THREE.Object3D();
  private readonly loose = new MeshBatch();
  private readonly woodwork = new MeshBatch();

  constructor(
    private readonly rng: Rng,
    private readonly variants = 3,
    private readonly luckOf = luckAt
  ) {}

  private set(name: string, grow: (rng: Rng) => Partial<GrownTree>, tint: THREE.Color, casts: boolean) {
    const known = this.stock.get(name) ?? {
      shape: grow(makeRng(name.length * 7717 + this.stock.size * 101)),
      planted: [],
      casts,
    };
    this.stock.set(name, known);
    this.placer.updateMatrix();
    known.planted.push({ matrix: this.placer.matrix.clone(), tint });
    return known.shape;
  }

  tree(kept: Species, [x, y, z]: Point, height: number, usual: number, full = 1, bark?: number) {
    const variant = Math.floor(this.rng() * this.variants);
    const luck = this.luckOf(x, z);
    const here = treeThisSeason({ species: kept, height, colours: [usual], detail: full }, luck);
    const { species, colours, detail = 1 } = here;
    const colour = colours[Math.floor(luck * 97) % colours.length];
    // Every shape is a draw or two of its own, and the season's come on top of the usual ones.
    const kind = species === kept ? variant : 0;
    this.placer.position.set(x, y, z);
    this.placer.rotation.set(0, this.rng() * Math.PI * 2, 0);
    this.placer.scale.setScalar(height / 10);
    const { trunk } = this.set(
      `${species}-${detail}-${kind}`,
      (rng) => growTree(rng, { species, height: 10, colours: NEUTRAL, detail, bark }),
      leafTone(colour),
      detail > 0.5
    );
    return trunk && trunkOf(trunk, this.placer.matrix);
  }

  /** `leaf` is a share of the half extents `w`, `h` and `d`. */
  bush([x, y, z]: Point, [w, h, d]: Point, colour: number, { spray = 'box', cards = 45, leaf = 0.85 }: Clothing = {}) {
    const kind = Math.floor(this.rng() * this.variants);
    this.placer.position.set(x, y, z);
    this.placer.rotation.set(0, this.rng() * Math.PI * 2, 0);
    this.placer.scale.set(w, h, d);
    this.set(
      `${spray}-bush-${cards}-${kind}`,
      (rng) => ({
        leaves: growBush(rng, { size: [1, 1, 1], colours: NEUTRAL, spray, cards, leaf }),
      }),
      leafTone(bushColours([colour])[0]),
      false
    );
  }

  /** Hedges of one size share their shape, so lay a long one out in equal lengths. */
  hedge([x, y, z]: Point, size: Point, colour: number, yaw = 0) {
    this.placer.position.set(x, y, z);
    this.placer.rotation.set(0, yaw, 0);
    this.placer.scale.setScalar(1);
    const kind = Math.floor(this.rng() * 2);
    this.set(
      `hedge-${size.join('-')}-${kind}`,
      (rng) => ({ leaves: growHedge(rng, { size, colours: NEUTRAL }) }),
      leafTone(bushColours([colour])[0]),
      false
    );
  }

  specimen({ wood, leaves }: Partial<GrownTree>, matrix: THREE.Matrix4) {
    for (const [batch, shape] of [
      [this.woodwork, wood],
      [this.loose, leaves],
    ] as const) {
      if (!shape) continue;
      batch.add(shape, matrix, PLAIN);
      shape.dispose();
    }
  }

  addTo(group: THREE.Group, castShadow = true) {
    const leaf = leafMaterial(this.breeze);
    const bark = barkMaterial();
    const add = (mesh: THREE.Mesh, name: string, casts = true) => {
      mesh.name = name;
      mesh.castShadow = castShadow && casts;
      mesh.receiveShadow = true;
      group.add(mesh);
    };
    for (const { shape, planted, casts } of this.stock.values()) {
      for (const [geometry, material, name] of [
        [shape.wood, bark, 'grove-wood'],
        [shape.leaves, leaf, 'grove-leaves'],
      ] as const) {
        if (!geometry) continue;
        const mesh = new THREE.InstancedMesh(geometry, material, planted.length);
        planted.forEach(({ matrix, tint }, i) => {
          mesh.setMatrixAt(i, matrix);
          mesh.setColorAt(i, material === leaf ? tint : PLAIN);
        });
        add(mesh, name, casts);
      }
    }
    if (!this.woodwork.empty) add(new THREE.Mesh(this.woodwork.geometry(), bark), 'grove-wood');
    if (!this.loose.empty) add(new THREE.Mesh(this.loose.geometry(), leaf), 'grove-leaves');
    return (time: number) => {
      this.breeze.value = time;
    };
  }
}
