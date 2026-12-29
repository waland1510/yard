import * as THREE from 'three';
import { type Cut, figureBody } from './figure-bodies';
import { RESTS, RIGHT, THIGH } from './figure-bones';
import { type Bearing, bearing, carried, type Vec } from './figure-maths';
import { type Physique, Rig } from './figure-rig';
import type { Grain } from './figure-sculpt';
import { type Body, Figures } from './street-figures';
import type { Hairstyle } from './street-mannequin';
import { type Hat, hairUnder, SHAPES, type Shape } from './street-puppet-shapes';

export interface StillLook {
  skin: number;
  hair: number;
  hairstyle: Hairstyle;
  wig?: (grain: Grain) => THREE.BufferGeometry;
  hat?: { kind: Hat; colour: number };
  beard?: boolean;
  scarf?: number;
  cut: Cut;
  coat: number;
  legs: number;
  shoes: number;
  shirt: number;
  trim?: number;
  physique?: Physique;
}

export interface StillPose {
  hips: number;
  /** Leaning forward, in radians, and turned to the figure's left. */
  lean?: number;
  turn?: number;
  nod?: number;
  glance?: number;
  /** Ankles and wrists, left then right. */
  feet: readonly [Vec, Vec];
  hands: readonly [Vec, Vec];
  curl?: number;
  holds?: readonly [Hold?, Hold?];
}

export interface Hold {
  round?: number;
  curl?: number;
  elbow?: Vec;
  twist?: number;
}

const suited = ([, y, z]: Vec, [, shoulder]: Vec) => (y > shoulder ? 0.15 : z < 0.16 ? 0.35 : 1.4);

const PLAIN: Physique = { girth: 1, shoulders: 1, hips: 1, legs: 1, head: 1 };

class StillBones extends Figures {
  readonly placed: THREE.Matrix4[] = [];

  override bone(_: Body, bone: number, [x, y, z]: Vec, [left, up, front]: Bearing, rest: Vec = RESTS[bone]) {
    const row = (i: 0 | 1 | 2, to: number) =>
      [left[i], up[i], front[i], to - left[i] * rest[0] - up[i] * rest[1] - front[i] * rest[2]] as const;
    this.placed[bone] = new THREE.Matrix4().set(...row(0, x), ...row(1, y), ...row(2, z), 0, 0, 0, 1);
  }
}

function dressed(body: THREE.BufferGeometry, bones: readonly THREE.Matrix4[], dyes: readonly THREE.Color[]) {
  const { position, normal, color, dye, bones: which, pulls, core } = body.attributes;
  const [marrow, round, facing] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const [middle, off, way, part] = [0, 1, 2, 3].map(() => new THREE.Vector3());
  const turn = new THREE.Matrix3();
  for (let i = 0; i < position.count; i++) {
    marrow.set(core.getX(i), position.getY(i), core.getY(i));
    round.fromBufferAttribute(position, i).sub(marrow);
    facing.fromBufferAttribute(normal, i);
    for (const sum of [middle, off, way]) sum.set(0, 0, 0);
    let [strongest, thick] = [0, 0];
    for (let k = 0; k < 4; k++) {
      const pull = pulls.getComponent(i, k);
      if (pull === 0) continue;
      const bone = bones[which.getComponent(i, k)];
      middle.addScaledVector(part.copy(marrow).applyMatrix4(bone), pull);
      off.addScaledVector(part.copy(round).applyMatrix3(turn.setFromMatrix4(bone)), pull);
      thick += part.length() * pull;
      way.addScaledVector(part.copy(facing).transformDirection(bone), pull);
      strongest += pull;
    }
    middle.addScaledVector(off, thick / Math.max(off.length(), thick * 0.2, 1e-6)).divideScalar(strongest);
    position.setXYZ(i, middle.x, middle.y, middle.z);
    way.normalize();
    normal.setXYZ(i, way.x, way.y, way.z);
    const { r, g, b } = dyes[dye.getX(i)];
    color.setXYZ(i, color.getX(i) * r, color.getY(i) * g, color.getZ(i) * b);
  }
  for (const spent of ['dye', 'bones', 'pulls', 'core']) body.deleteAttribute(spent);
  return body;
}

const closed = (round: number) => 2.25 - 30 * round;

function raise(rig: Rig, hands: StillPose['hands'], curl?: number, holds: StillPose['holds'] = []) {
  hands.forEach((hand, i) => {
    const { round, elbow, twist, curl: own = round === undefined ? curl : closed(round) } = holds[i] ?? {};
    rig.arm(i, hand, own ?? suited(hand, rig.shoulder(i)), elbow, twist);
  });
}

function armed({ hips, lean = 0, turn = 0, hands, curl, holds }: StillPose) {
  const bones = new StillBones();
  const rig = new Rig(bones, bones.body('coat', []), PLAIN);
  rig.trunk([0, hips, 0], bearing(lean * 0.4, turn * 0.3), bearing(lean, turn));
  raise(rig, hands, curl, holds);
  return rig;
}

export function grip(pose: StillPose, i: number): Vec {
  const { at, way } = armed(pose).hands[i];
  const { round } = pose.holds?.[i] ?? {};
  const [away, back] = round === undefined ? [0.014, 0] : [round, 0.046];
  return carried(way, at, (i ? 1 : -1) * away, back, -0.005);
}

export function reaching(pose: StillPose, spots: readonly [Vec?, Vec?]): StillPose {
  let reached = pose;
  for (let step = 0; step < 8; step++) {
    const [left, right] = reached.hands.map((hand, i): Vec => {
      const [spot, now] = [spots[i], grip(reached, i)];
      return spot ? [hand[0] + spot[0] - now[0], hand[1] + spot[1] - now[1], hand[2] + spot[2] - now[2]] : hand;
    });
    reached = { ...reached, hands: [left, right] };
  }
  return reached;
}

export function palm(pose: StillPose, i: number, ahead = 0): Vec {
  const { at, way } = armed(pose).hands[i];
  return carried(way, at, 0, -ahead, 0);
}

export interface Wheel {
  at: Vec;
  radius: number;
  thick: number;
  tilt: number;
}

/** `at` is the place of the wheel seen from the feet of whoever turns it, `up` how far above its middle they hold it. */
export function atTheWheel(pose: StillPose, { at: [x, y, z], radius, thick, tilt }: Wheel, up: number): StillPose {
  const rise = Math.sin(up) * radius;
  const rim = (side: number): Vec => [
    x + side * Math.cos(up) * radius,
    y + rise * Math.cos(tilt),
    z + rise * Math.sin(tilt),
  ];
  const hold = { round: thick, twist: -up };
  return reaching({ ...pose, holds: [hold, hold] }, [rim(1), rim(-1)]);
}

interface Paper {
  wide: number;
  high: number;
  out: number;
  lean: number;
}

export function holdingAPaper(pose: StillPose, { wide, high, out, lean }: Paper): StillPose {
  const below = 0.05;
  const edge = (side: number): Vec => [(side * wide) / 2, high - below * Math.cos(lean), out - below * Math.sin(lean)];
  const hold = (side: number): Hold => ({ curl: 0.65, elbow: [side * 0.9, -0.5, -0.2] });
  const edges = [edge(1), edge(-1)] as const;
  return reaching({ ...pose, hands: edges, holds: [hold(1), hold(-1)] }, edges);
}

interface StillFigure {
  body: THREE.BufferGeometry;
  head: THREE.BufferGeometry[];
  dye: THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
}

/** Stands on y = 0 facing +z. The material needs `vertexColors`. */
export function stillFigure(look: StillLook, pose: StillPose, grain: Grain): StillFigure {
  const { skin, coat, legs, shoes, shirt, trim = coat, physique = PLAIN } = look;
  const bones = new StillBones();
  const rig = new Rig(bones, bones.body(look.cut, []), physique);
  const { hips, lean = 0, turn = 0, nod = 0, glance = 0, feet, hands, curl } = pose;
  rig.trunk([0, hips, 0], bearing(lean * 0.4, turn * 0.3), bearing(lean, turn));
  feet.forEach((foot, i) => {
    rig.leg(i, foot, 0, 0.12);
  });
  raise(rig, hands, curl, pose.holds);
  const dyes = [skin, coat, legs, shoes, shirt, skin, trim].map((colour) => new THREE.Color(colour));
  const bent = [THIGH, THIGH + RIGHT].every((bone) => bones.placed[bone].elements[5] < 0.6 * physique.legs);
  const cloth = figureBody(look.cut, grain, bent);
  const { dye } = cloth.attributes;
  const body = dressed(cloth, bones.placed, dyes);

  const head: THREE.BufferGeometry[] = [];
  const wear = (thing: Shape | THREE.BufferGeometry, colour: number, at: Vec, way: Bearing, size: Vec) => {
    const [left, up, front] = way;
    const [w, h, d] = size;
    const matrix = new THREE.Matrix4().set(
      ...([left[0] * w, up[0] * h, front[0] * d, at[0]] as const),
      ...([left[1] * w, up[1] * h, front[1] * d, at[1]] as const),
      ...([left[2] * w, up[2] * h, front[2] * d, at[2]] as const),
      ...([0, 0, 0, 1] as const)
    );
    const made = (typeof thing === 'string' ? SHAPES[thing](grain) : thing).applyMatrix4(matrix);
    const tint = new THREE.Color(colour);
    const { color } = made.attributes;
    for (let i = 0; i < color.count; i++) {
      color.setXYZ(i, color.getX(i) * tint.r, color.getY(i) * tint.g, color.getZ(i) * tint.b);
    }
    head.push(made);
  };
  const way = bearing(nod + lean * 0.2, turn + glance);
  const size = physique.head;
  wear('head', skin, rig.neck, way, [size, size, size]);
  wear('eyes', 0xffffff, rig.neck, way, [size, size, size]);
  if (look.wig) wear(look.wig(grain), look.hair, rig.neck, way, [size, size, size]);
  else if (look.hairstyle !== 'none') {
    const hair = look.hat ? hairUnder(look.hat.kind, look.hairstyle).model(grain) : look.hairstyle;
    wear(hair, look.hair, rig.neck, way, [size, size, size]);
  }
  if (look.beard) wear('beard', look.hair, rig.neck, way, [size, size, size]);
  if (look.hat) wear(look.hat.kind, look.hat.colour, rig.neck, way, [size * 1.06, size * 1.06, size * 1.06]);
  if (look.scarf !== undefined) wear('scarf', look.scarf, rig.back.at, rig.back.way, [1, 1, 1]);
  return { body, head, dye };
}

export function seated(seat: number, changes: Partial<StillPose> = {}): StillPose {
  const hips = seat + 0.13;
  return {
    hips,
    lean: -0.06,
    curl: changes.hands ? undefined : 0.3,
    feet: [
      [0.11, 0.08, 0.46],
      [-0.1, 0.08, 0.42],
    ],
    hands: [
      [0.09, seat + 0.24, 0.27],
      [-0.08, seat + 0.25, 0.28],
    ],
    ...changes,
  };
}
