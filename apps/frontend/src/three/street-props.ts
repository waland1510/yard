import * as THREE from 'three';
import { bushInStreet, type Species, treeInStreet, treeThisSeason } from './foliage';
import { bushColours, luckAt, seasonNow } from './foliage-season';
import { ledge, part } from './front-shapes';
import type { UvRect } from './mesh-batch';
import { phoneBoxWithin } from './phone-box';
import { royalPillarBox } from './pillar-box';
import { makeRng, pickFloat, pickFrom } from './rng';
import type { Painter } from './street-atlas';
import { cafeTable } from './street-cafe';
import {
  castBin,
  castBollard,
  castLantern,
  clipped,
  plainCastLantern,
  signBracket,
  slattedBench,
  treePit,
  windowBox,
} from './street-furniture';
import { BULB, lit, type Shade, type StreetKit, shade, tinted } from './street-kit';

type Rng = () => number;

const IRON = 0x17191d;

export const railPicture: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#15171b';
  ctx.fillRect(0, h * 0.13, w, h * 0.06);
  ctx.fillRect(0, h * 0.88, w, h * 0.06);
  const gap = w / 16;
  for (let i = 0; i < 16; i++) {
    const x = (i + 0.5) * gap;
    ctx.fillRect(x - 3.4, h * 0.06, 6.8, h * 0.94);
    ctx.beginPath();
    ctx.moveTo(x - 7, h * 0.1);
    ctx.lineTo(x, 0);
    ctx.lineTo(x + 7, h * 0.1);
    ctx.fill();
  }
};

export const balconyPicture: Painter = (ctx, _, w, h) => {
  ctx.strokeStyle = '#1a1c21';
  ctx.fillStyle = '#1a1c21';
  ctx.fillRect(0, 2, w, h * 0.09);
  ctx.fillRect(0, h * 0.9, w, h * 0.1);
  ctx.lineWidth = 7;
  const gap = w / 9;
  for (let i = 0; i < 9; i++) {
    const x = (i + 0.5) * gap;
    ctx.fillRect(i * gap - 3.5, 0, 7, h);
    ctx.beginPath();
    ctx.ellipse(x, h * 0.5, gap * 0.3, h * 0.33, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, h * 0.5, gap * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
};

export function lantern(kit: StreetKit, iron: Shade, glass: Shade, near = true, height = 3.7, x = 0): void {
  if (x !== 0) {
    kit.at(x, 0, 0, 0, () => lantern(kit, iron, glass, near, height));
    return;
  }
  if (kit.fine) {
    (near ? castLantern : plainCastLantern)(kit, iron, glass, height);
    return;
  }
  if (!near) {
    kit.box('trim', iron, [0, 0, 0], [0.16, height, 0.16]);
    kit.box('glow', glass, [0, height, 0], [0.3, 0.45, 0.3]);
    return;
  }
  kit.post('solid', iron, [0, 0, 0], 0.15, 0.5);
  kit.post('solid', iron, [0, 0.5, 0], 0.075, height - 0.5);
  kit.post('solid', iron, [0, 1.1, 0], 0.11, 0.09);
  kit.rod('solid', iron, [-0.36, height - 0.42, 0], [0.36, height - 0.42, 0], 0.03);
  kit.box('solid', iron, [0, height, 0], [0.24, 0.07, 0.24]);
  kit.slab('glow', glass, [0, height + 0.27, 0], [0.27, 0.4, 0.27]);
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    kit.rod('solid', iron, [x * 0.12, height + 0.05, z * 0.12], [x * 0.17, height + 0.5, z * 0.17], 0.018);
  }
  kit.slab('solid', iron, [0, height + 0.51, 0], [0.46, 0.06, 0.46]);
  kit.box('solid', iron, [0, height + 0.54, 0], [0.24, 0.12, 0.24]);
  kit.ball('solid', iron, [0, height + 0.72, 0], [0.05, 0.08, 0.05]);
}

export function pillarBox(kit: StreetKit, x: number, z: number) {
  if (kit.fine) {
    royalPillarBox(kit, x, z);
    return;
  }
  const red = 0xc01f22;
  kit.post('solid', IRON, [x, 0, z], 0.3, 0.13);
  kit.post('solid', red, [x, 0.13, z], 0.26, 1.2);
  kit.post('solid', 0xa3181b, [x, 1.33, z], 0.31, 0.09);
  kit.ball('solid', red, [x, 1.42, z], [0.29, 0.12, 0.29]);
  kit.slab('solid', IRON, [x, 1.13, z + 0.25], [0.27, 0.05, 0.05]);
  kit.slab('solid', 0xf6efdc, [x, 0.92, z + 0.255], [0.17, 0.2, 0.02]);
}

export function phoneBox(kit: StreetKit, x: number, z: number, shine: number) {
  if (kit.fine) {
    phoneBoxWithin(kit, x, z, shine);
    return;
  }
  const red = 0xc4201f;
  kit.box('solid', red, [x, 0, z], [0.94, 0.42, 0.94]);
  kit.box('solid', red, [x, 2.08, z], [0.98, 0.34, 0.98]);
  kit.ball('solid', red, [x, 2.42, z], [0.45, 0.16, 0.45]);
  kit.slab(shine > 1 ? 'glow' : 'solid', shine > 1 ? lit(0xffeab4, shine) : 0xc9dde0, [x, 1.25, z], [0.8, 1.7, 0.8]);
  for (const dx of [-0.43, 0.43])
    for (const dz of [-0.43, 0.43]) kit.box('solid', red, [x + dx, 0.4, z + dz], [0.1, 1.7, 0.1]);
  for (let i = 1; i < 7; i++) kit.slab('solid', red, [x, 0.42 + i * 0.235, z], [0.88, 0.035, 0.88]);
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    kit.at(x, 0, z, yaw, () => {
      kit.slab(
        shine > 1 ? 'glow' : 'solid',
        shine > 1 ? lit(0xfff4d6, 1.1) : 0xfff4d6,
        [0, 2.25, 0.5],
        [0.66, 0.13, 0.02]
      );
      for (const dx of [-0.14, 0.14]) kit.slab('solid', red, [dx, 1.25, 0.42], [0.03, 1.7, 0.02]);
    });
  }
}

export function bench(kit: StreetKit, x: number, z: number, wood: Shade = 0x7a4f2e) {
  if (kit.fine) {
    slattedBench(kit, x, z, wood);
    return;
  }
  for (const [y, dz] of [
    [0.44, 0.2],
    [0.44, 0.04],
    [0.44, -0.12],
  ]) {
    kit.slab('solid', wood, [x, y, z + dz], [1.7, 0.05, 0.13]);
  }
  for (const y of [0.66, 0.84]) kit.slab('solid', wood, [x, y, z - 0.23], [1.7, 0.12, 0.04], [-0.14, 0, 0]);
  for (const dx of [-0.76, 0.76]) {
    kit.box('solid', IRON, [x + dx, 0, z + 0.2], [0.06, 0.62, 0.06]);
    kit.box('solid', IRON, [x + dx, 0, z - 0.2], [0.06, 0.92, 0.06]);
    kit.slab('solid', IRON, [x + dx, 0.62, z], [0.06, 0.04, 0.5]);
  }
}

export function bin(kit: StreetKit, x: number, z: number) {
  if (kit.fine) {
    castBin(kit, x, z);
    return;
  }
  kit.post('solid', IRON, [x, 0, z], 0.25, 0.92);
  kit.post('solid', 0xc59a45, [x, 0.72, z], 0.258, 0.045);
  kit.ball('solid', IRON, [x, 0.92, z], [0.25, 0.13, 0.25]);
}

export function bollard(kit: StreetKit, x: number, z: number, band: Shade = 0xe8e2d2) {
  if (kit.fine) {
    castBollard(kit, x, z, band);
    return;
  }
  kit.post('solid', IRON, [x, 0, z], 0.095, 0.86);
  kit.post('solid', band, [x, 0.66, z], 0.101, 0.07);
  kit.ball('solid', IRON, [x, 0.88, z], [0.115, 0.09, 0.115]);
}

type LeafShape = 'leaf' | 'maple' | 'blossom';

const isWinter = () => seasonNow()?.season === 'winter';

function paintLeaves(ctx: CanvasRenderingContext2D, shape: LeafShape, w: number, h: number) {
  const rng = makeRng(shape.length * 77);
  for (let i = 0; i < 74; i++) {
    const angle = rng() * Math.PI * 2;
    const reach = Math.sqrt(rng()) * w * 0.4;
    const tone = 150 + Math.floor(rng() * 105);
    ctx.save();
    ctx.translate(w / 2 + Math.cos(angle) * reach, h / 2 + Math.sin(angle) * reach);
    ctx.rotate(angle + rng() * 2 - 1);
    ctx.fillStyle = `rgb(${tone}, ${tone}, ${tone - 14})`;
    const size = w * (0.05 + rng() * 0.035);
    ctx.beginPath();
    if (shape === 'maple') {
      for (let k = 0; k < 10; k++) {
        const r = size * (k % 2 ? 0.62 : 1.35);
        ctx.lineTo(Math.cos((k * Math.PI) / 5) * r, Math.sin((k * Math.PI) / 5) * r);
      }
    } else if (shape === 'blossom') {
      for (let k = 0; k < 5; k++)
        ctx.ellipse(
          Math.cos(k * 1.257) * size * 0.5,
          Math.sin(k * 1.257) * size * 0.5,
          size * 0.55,
          size * 0.55,
          0,
          0,
          7
        );
    } else ctx.ellipse(0, 0, size * 1.35, size * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function paintTwigs(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const rng = makeRng(419);
  ctx.lineCap = 'round';
  const fork = (x: number, y: number, angle: number, length: number, order: number) => {
    const bend = angle + (rng() - 0.5) * 0.35;
    const [toX, toY] = [x + Math.cos(bend) * length, y - Math.sin(bend) * length];
    const tone = 150 + Math.floor(rng() * 55);
    ctx.strokeStyle = `rgb(${tone}, ${tone - 6}, ${tone - 14})`;
    ctx.lineWidth = w * (0.008 + order * 0.0065);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(toX, toY);
    ctx.stroke();
    if (order === 0) return;
    const shoots = order > 2 ? 3 : 2;
    for (let i = 0; i < shoots; i++)
      fork(toX, toY, bend + (i - (shoots - 1) / 2) * pickFloat(rng, 0.55, 0.95), length * 0.74, order - 1);
  };
  fork(w / 2, h, Math.PI / 2, h * 0.25, 4);
}

export function leafPicture(shape: LeafShape): Painter {
  return (ctx, _, w, h) => {
    if (!isWinter()) return paintLeaves(ctx, shape, w, h);
    ctx.save();
    ctx.scale(0.5, 1);
    paintLeaves(ctx, shape, w, h);
    ctx.translate(w, 0);
    paintTwigs(ctx, w, h);
    ctx.restore();
  };
}

/** One draw from the street's rng on either tier, or the layouts drift apart. */
const ownRng = (rng: Rng) => makeRng(rng() * 2 ** 32);

const facing = new THREE.Euler();
const EYE = new THREE.Vector3(0, 1.7, 0);

function eyeIn(kit: StreetKit) {
  const foot = kit.world(0, 0, 0);
  const sight = EYE.clone().sub(foot);
  const along = (x: number, y: number, z: number) => kit.world(x, y, z).sub(foot).dot(sight);
  return new THREE.Vector3(along(1, 0, 0), along(0, 1, 0), along(0, 0, 1));
}

export function crown(
  kit: StreetKit,
  rng: Rng,
  leaf: UvRect,
  [x, y, z]: readonly [number, number, number],
  [w, h, d]: readonly [number, number, number],
  count: number,
  size: number,
  colours: readonly number[]
) {
  const own = ownRng(rng);
  if (kit.fine) {
    const bushes = Math.max(1, Math.round(w / (Math.max(h, d) * 1.6)));
    for (let i = 0; i < bushes; i++) {
      const half = [(w / bushes) * 1.2, h * pickFloat(own, 0.85, 1.2), d] as const;
      const spot = [x + ((i + 0.5) / bushes - 0.5) * 2 * w, y, z] as const;
      bushInStreet(kit, own, { size: half, colours, spray: 'broad', cards: 70 }, spot);
    }
    return;
  }
  const leaves = isWinter() ? part(leaf, 0, 0, 0.5, 1) : leaf;
  leafCards(kit, own, leaves, [x, y, z], [w, h, d], count, size, bushColours(colours));
}

function leafCards(
  kit: StreetKit,
  rng: Rng,
  leaf: UvRect,
  [x, y, z]: readonly [number, number, number],
  [w, h, d]: readonly [number, number, number],
  count: number,
  size: number,
  colours: readonly number[]
) {
  const eye = eyeIn(kit);
  for (let i = 0; i < count; i++) {
    const rise = 1 - (2 * (i + 0.5)) / count;
    const angle = i * 2.399 + rng();
    const ring = Math.sqrt(1 - rise * rise);
    const normal = new THREE.Vector3(Math.cos(angle) * ring, rise, Math.sin(angle) * ring);
    const reach = pickFloat(rng, 0.55, 0.9);
    const centre = new THREE.Vector3(x + normal.x * w * reach, y + normal.y * h * reach, z + normal.z * d * reach);
    const turn = new THREE.Quaternion().setFromEuler(
      facing.set(-rise * 0.9 + pickFloat(rng, -0.4, 0.4), Math.PI / 2 - angle + pickFloat(rng, -0.5, 0.5), rng() * 6)
    );
    // The player never leaves the crossing: a card that shows its edge from there is a stick for good.
    const face = new THREE.Vector3(0, 0, 1).applyQuaternion(turn);
    const sight = eye.clone().sub(centre).normalize();
    const open = face.dot(sight);
    const narrow = Math.abs(open) < 0.5;
    if (narrow) {
      const opened = face.clone().addScaledVector(sight, open < 0 ? -0.7 : 0.7);
      turn.premultiply(new THREE.Quaternion().setFromUnitVectors(face, opened.normalize()));
    }
    normal.y += 0.45;
    const tone = tinted(pickFrom(rng, colours), 0.72 + 0.2 * reach + 0.24 * rise);
    const width = size * pickFloat(rng, 0.85, 1.2) * (narrow ? 0.75 : 1);
    kit.card(tone, centre, normal.normalize(), turn, width, leaf);
  }
}

type Spot = readonly [x: number, y: number, z: number];

function twigCards(
  kit: StreetKit,
  rng: Rng,
  twig: UvRect,
  limbs: readonly (readonly [Spot, Spot])[],
  each: number,
  size: number,
  colours: readonly number[]
) {
  const eye = eyeIn(kit);
  const [foot, heading, across, face] = Array.from({ length: 4 }, () => new THREE.Vector3());
  limbs.forEach(([from, to], limb) => {
    const [start, end] = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
    for (let i = 0; i < each; i++) {
      const last = i === each - 1;
      foot.lerpVectors(start, end, last ? 1 : 0.4 + (0.6 * i) / (each - 1));
      const turn = i * 2.399 + limb;
      const splay = last ? 0.2 : pickFloat(rng, 0.7, 1.2);
      heading.subVectors(end, start).normalize();
      heading.x += Math.cos(turn) * splay;
      heading.z += Math.sin(turn) * splay;
      heading.y += pickFloat(rng, 0, 0.5);
      heading.normalize();
      across.crossVectors(heading, face.subVectors(eye, foot)).normalize();
      across.applyAxisAngle(heading, pickFloat(rng, -0.7, 0.7));
      face.crossVectors(across, heading);
      const long = size * pickFloat(rng, 0.8, 1.2);
      const basis = new THREE.Matrix4().makeBasis(across, heading, face);
      const normal = new THREE.Vector3(heading.x, heading.y + 0.45, heading.z).normalize();
      const tone = tinted(pickFrom(rng, colours), 0.78 + 0.24 * rng());
      const middle = foot.clone().addScaledVector(heading, long * 0.49);
      kit.card(tone, middle, normal, new THREE.Quaternion().setFromRotationMatrix(basis), long, twig);
    }
  });
}

export function tree(
  kit: StreetKit,
  rng: Rng,
  leaf: UvRect,
  x: number,
  z: number,
  scale: number,
  colours: readonly number[],
  bark = 0x6d5c4c,
  species: Species = 'plane'
) {
  const own = ownRng(rng);
  if (kit.fine) {
    if (Math.abs(z) < 0.2) treePit(kit, x, z);
    treeInStreet(kit, own, { species, height: 6.6 * scale, colours, bark }, [x, 0, z]);
    return;
  }
  const lean = pickFloat(own, -0.25, 0.25);
  const fork = 2.6 * scale;
  kit.rod('solid', bark, [x, 0, z], [x + lean, fork, z], 0.15 * scale);
  const limbs = Array.from({ length: 4 }, (_, i): readonly [Spot, Spot] => {
    const angle = (i / 4) * Math.PI * 2 + own();
    const reach = pickFloat(own, 0.75, 1.2) * scale;
    const top = fork + pickFloat(own, 1.1, 1.9) * scale;
    return [
      [x + lean, fork - 0.1, z],
      [x + lean + Math.cos(angle) * reach, top, z + Math.sin(angle) * reach],
    ];
  });
  for (const [from, to] of limbs) kit.rod('solid', bark, from, to, 0.06 * scale);
  const foot = kit.world(x, 0, z);
  const { colours: worn } = treeThisSeason({ species, height: 6.6 * scale, colours }, luckAt(foot.x, foot.z));
  if (isWinter()) {
    twigCards(kit, own, part(leaf, 0.5, 0, 1, 1), limbs, 8, 1.7 * scale, worn);
    return;
  }
  const [wide, high] = [1.75 * scale, 1.5 * scale];
  leafCards(kit, own, leaf, [x + lean, fork + 1.7 * scale, z], [wide, high, wide], 34, wide, worn);
}

export function topiary(kit: StreetKit, x: number, y: number, z: number, planter: Shade, spiral = false) {
  if (kit.fine) {
    clipped(kit, x, y, z, planter, spiral);
    return;
  }
  kit.box('solid', planter, [x, y, z], [0.46, 0.42, 0.46]);
  if (spiral) for (let i = 0; i < 4; i++) kit.bud('trim', 0x2f5c34, [x, y + 0.6 + i * 0.27, z], 0.32 - i * 0.06, i);
  else kit.ball('trim', 0x356638, [x, y + 0.72, z], [0.34, 0.34, 0.34]);
}

export function flowerBox(
  kit: StreetKit,
  rng: Rng,
  x: number,
  y: number,
  z: number,
  width: number,
  blooms: readonly number[]
) {
  const own = ownRng(rng);
  if (kit.fine) {
    windowBox(kit, own, [x, y, z], width, blooms);
    return;
  }
  kit.box('trim', 0x2b2a2c, [x, y, z], [width, 0.2, 0.24]);
  const plants = Math.max(3, Math.round(width / 0.2));
  for (let i = 0; i < plants; i++) {
    const px = x + ((i + 0.5) / plants - 0.5) * width;
    kit.shape(BULB, 'trim', i % 2 ? 0x3c6e35 : 0x55883f, [px, y + 0.24, z], [0.15, 0.16, 0.15], [0, own() * 6, 0]);
    kit.bud('trim', pickFrom(own, blooms), [px, y + 0.33, z + pickFloat(own, -0.05, 0.12)], 0.085, own() * 6);
  }
}

export function festoon(
  half: number,
  height: number,
  sag: number,
  count: number,
  hang: (x: number, y: number, i: number, slope: number) => void,
  line?: (a: readonly [number, number, number], b: readonly [number, number, number]) => void,
  z = 0,
  segments = 14
) {
  const y = (x: number) => height - sag * (1 - (x / half) ** 2);
  for (let i = 0; line && i < segments; i++) {
    const [a, b] = [i, i + 1].map((k) => -half + (k / segments) * half * 2);
    line([a, y(a), z], [b, y(b), z]);
  }
  for (let i = 0; i < count; i++) {
    const x = -half + ((i + 0.5) / count) * half * 2;
    hang(x, y(x), i, (2 * sag * x) / half ** 2);
  }
}

export function table(kit: StreetKit, x: number, z: number, cloth: Shade, chair: Shade) {
  if (kit.fine) {
    cafeTable(kit, x, z, cloth, chair);
    return;
  }
  kit.post('solid', IRON, [x, 0, z], 0.035, 0.72);
  kit.post('solid', cloth, [x, 0.72, z], 0.36, 0.035);
  kit.post('solid', 0xf8f4ea, [x + 0.1, 0.755, z + 0.05], 0.045, 0.08);
  for (const side of [-1, 1]) {
    const cx = x + side * 0.68;
    kit.slab('trim', chair, [cx, 0.44, z], [0.36, 0.04, 0.36]);
    kit.slab('trim', chair, [cx + side * 0.17, 0.68, z], [0.03, 0.44, 0.34], [0, 0, -side * 0.12]);
    for (const dx of [-0.15, 0.15])
      for (const dz of [-0.15, 0.15]) kit.rod('trim', IRON, [cx + dx, 0, z + dz], [cx + dx, 0.44, z + dz], 0.014);
  }
}

const SIGNS_IN_FULL = 24;

export function hangingSign(
  kit: StreetKit,
  picture: UvRect,
  x: number,
  y: number,
  w: number,
  h: number,
  frame: Shade = IRON
) {
  const hold = (own: StreetKit) => {
    if (own.fine) signBracket(own, 0, y, w, h, frame);
    else {
      own.rod('solid', frame, [0, y + h + 0.12, 0], [0, y + h + 0.12, w + 0.35], 0.025);
      own.slab('solid', frame, [0, y + h / 2, 0.25 + w / 2], [0.07, h + 0.08, w + 0.08]);
    }
  };
  kit.at(x, 0, 0, 0, () => {
    if (kit.seenFrom() < SIGNS_IN_FULL) hold(kit);
    else kit.stall(hold, { plain: true });
  });
  kit.sheet('pane', 0xffffff, [x + 0.045, y, 0.25 + w], [0, 0, -w], [0, h, 0], 0xffffff, picture);
  kit.sheet('pane', 0xffffff, [x - 0.045, y, 0.25], [0, 0, w], [0, h, 0], 0xffffff, picture);
}

export function columns(
  kit: StreetKit,
  colour: Shade,
  xs: readonly number[],
  z: number,
  height: number,
  radius: number
) {
  for (const x of xs) {
    kit.box('solid', colour, [x, 0, z], [radius * 2.7, 0.16, radius * 2.7]);
    kit.post('solid', colour, [x, 0.16, z], radius, height - 0.36);
    kit.box('solid', colour, [x, height - 0.2, z], [radius * 2.8, 0.2, radius * 2.8]);
  }
}

export function steps(kit: StreetKit, colour: Shade, x: number, width: number, z: number, count: number) {
  for (let i = 0; i < count; i++) {
    kit.box(
      'solid',
      tinted(0xffffff, 0.86 + i * 0.05).multiply(shade(colour)),
      [x, 0, z - i * 0.13],
      [width, 0.14 * (i + 1), 0.3 + i * 0.26]
    );
  }
}

export { ledge };
