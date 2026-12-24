import * as THREE from 'three';
import { type Cut, figureBody } from './figure-bodies';
import { RESTS } from './figure-bones';
import { type Bearing, bearing, type Vec } from './figure-maths';
import { type Physique, Rig } from './figure-rig';
import type { Grain } from './figure-sculpt';
import { type Body, Figures } from './street-figures';
import { FLAT, type Hairstyle, type Hat } from './street-mannequin';
import { SHAPES, type Shape } from './street-puppet-shapes';

export interface StillLook {
  skin: number;
  hair: number;
  hairstyle: Hairstyle;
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
}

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
  const { position, normal, color, dye, bones: which, pulls } = body.attributes;
  const [place, facing, sum] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const part = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    place.fromBufferAttribute(position, i);
    facing.fromBufferAttribute(normal, i);
    sum.set(0, 0, 0);
    let strongest = 0;
    for (let k = 0; k < 4; k++) {
      const pull = pulls.getComponent(i, k);
      if (pull === 0) continue;
      sum.addScaledVector(part.copy(place).applyMatrix4(bones[which.getComponent(i, k)]), pull);
      strongest += pull;
    }
    sum.divideScalar(strongest);
    position.setXYZ(i, sum.x, sum.y, sum.z);
    facing.transformDirection(bones[which.getX(i)]);
    normal.setXYZ(i, facing.x, facing.y, facing.z);
    const { r, g, b } = dyes[dye.getX(i)];
    color.setXYZ(i, color.getX(i) * r, color.getY(i) * g, color.getZ(i) * b);
  }
  for (const spent of ['dye', 'bones', 'pulls']) body.deleteAttribute(spent);
  return body;
}

interface StillFigure {
  body: THREE.BufferGeometry;
  head: THREE.BufferGeometry[];
}

/** Stands on y = 0 facing +z. The material needs `vertexColors`. */
export function stillFigure(look: StillLook, pose: StillPose, grain: Grain): StillFigure {
  const { skin, coat, legs, shoes, shirt, trim = coat, physique = PLAIN } = look;
  const bones = new StillBones();
  const rig = new Rig(bones, bones.body(look.cut, []), physique);
  const { hips, lean = 0, turn = 0, nod = 0, glance = 0, feet, hands, curl = 1.4 } = pose;
  rig.trunk([0, hips, 0], bearing(lean * 0.4, turn * 0.3), bearing(lean, turn));
  feet.forEach((foot, i) => {
    rig.leg(i, foot, 0, 0.12);
  });
  hands.forEach((hand, i) => {
    rig.arm(i, hand, curl);
  });
  const dyes = [skin, coat, legs, shoes, shirt, skin, trim].map((colour) => new THREE.Color(colour));
  const body = dressed(figureBody(look.cut, grain), bones.placed, dyes);

  const head: THREE.BufferGeometry[] = [];
  const wear = (shape: Shape, colour: number, at: Vec, way: Bearing, size: Vec) => {
    const [left, up, front] = way;
    const [w, h, d] = size;
    const matrix = new THREE.Matrix4().set(
      ...([left[0] * w, up[0] * h, front[0] * d, at[0]] as const),
      ...([left[1] * w, up[1] * h, front[1] * d, at[1]] as const),
      ...([left[2] * w, up[2] * h, front[2] * d, at[2]] as const),
      ...([0, 0, 0, 1] as const)
    );
    const made = SHAPES[shape](grain).applyMatrix4(matrix);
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
  if (look.hairstyle !== 'none') {
    const flat = look.hat ? FLAT : ([1, 1, 1] as const);
    wear(look.hairstyle, look.hair, rig.neck, way, [size * flat[0], size * flat[1], size * flat[2]]);
  }
  if (look.beard) wear('beard', look.hair, rig.neck, way, [size, size, size]);
  if (look.hat) wear(look.hat.kind, look.hat.colour, rig.neck, way, [size * 1.06, size * 1.06, size * 1.06]);
  if (look.scarf !== undefined) wear('scarf', look.scarf, rig.back.at, rig.back.way, [1, 1, 1]);
  return { body, head };
}

export function seated(seat: number, changes: Partial<StillPose> = {}): StillPose {
  const hips = seat + 0.13;
  return {
    hips,
    lean: -0.06,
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
