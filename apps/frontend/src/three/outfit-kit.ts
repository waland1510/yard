import * as THREE from 'three';
import { combed, woven } from './figure-cloth';
import { crop } from './figure-heads';
import type { Grain } from './figure-sculpt';
import {
  earGeometry,
  eyeGeometry,
  faceGeometry,
  facePicture,
  HEAD_DROP,
  HEAD_SIZE,
  maskGeometry,
  neckGeometry,
} from './fugitive-face';
import {
  foreSleeve,
  handGeometry,
  KNEE,
  shinTube,
  shoeSole,
  shoeUpper,
  thighTube,
  UPPER_ARM,
  upperSleeve,
} from './fugitive-limbs';
import { easeSeam } from './fugitive-seams';
import { mergeStatic } from './merge-static';

export type At = readonly [number, number, number];

export interface Place {
  at?: At;
  turn?: At;
  size?: At;
}

export interface PaintOptions {
  roughness?: number;
  metalness?: number;
  glow?: number;
  glowColor?: number;
  picture?: THREE.Texture;
  bothSides?: boolean;
  weave?: 'cloth' | 'hair' | 'smooth';
}

export interface ArmOptions {
  sleeve: THREE.Material;
  hand: THREE.Material;
  grip?: number;
  radius?: number;
  /** How far the elbow is bent forward, in radians. */
  bend?: number;
  /** How far the arm stands off the body, in radians. */
  splay?: number;
}

export interface LegOptions {
  thigh: THREE.Material;
  shin?: THREE.Material;
  shoe: THREE.MeshStandardMaterial;
  radius?: number;
  /** Radius at the ankle, for bell-bottoms. */
  flare?: number;
}

export interface Gait {
  stride: number;
  /** Swing of each arm. */
  swing: readonly [number, number];
  bounce: number;
}

export interface Wearer {
  grain: Grain;
  group: THREE.Group;
  /** Everything above the legs. */
  torso: THREE.Group;
  head: THREE.Group;
  hat: THREE.Group;
  legs: THREE.Group[];
  knees: THREE.Group[];
  arms: THREE.Group[];
  elbows: THREE.Group[];
  gait: Gait;
  skin: THREE.MeshStandardMaterial;
  paint: (color: number, options?: PaintOptions) => THREE.MeshStandardMaterial;
  put: (parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, place?: Place) => THREE.Mesh;
  /** A part that moves on its own, so it stays out of the merge. */
  part: (parent: THREE.Object3D, at?: At) => THREE.Group;
  dressLegs: (options: LegOptions) => void;
  dressArms: (left: ArmOptions, right?: ArmOptions) => void;
  finish: () => void;
  dispose: () => void;
}

/** What he does when he stops and looks at you, from 0 to 1. */
export type Gesture = (amount: number) => void;

export const HIP = 0.72;
const SHOULDER = 1.39;
const SHOULDER_X = 0.212;
export const SLIM = 0.85;
export const HEAD_Y = 1.69;
const FOREARM = 0.27;
const ELBOW_OUT = new THREE.Vector3(-1, -0.12, 0.05);
export const SKIN = { roughness: 0.52, weave: 'smooth' } as const;
/** The edge of his hat, seen from the shoulders. */
export const BRIM: At = [-0.17, 1.76, 0.16];

export function createWearer(grain: Grain): Wearer {
  const group = new THREE.Group();
  const materials = new Set<THREE.MeshStandardMaterial>();
  const parts: THREE.Group[] = [];
  const sleeves: THREE.Mesh[] = [];
  const joints: [THREE.Mesh, THREE.Mesh][] = [];

  const part: Wearer['part'] = (parent, at = [0, 0, 0]) => {
    const made = new THREE.Group();
    made.position.set(...at);
    parent.add(made);
    parts.push(made);
    return made;
  };
  const paint: Wearer['paint'] = (color, options = {}) => {
    const { roughness = 0.8, metalness = 0, glow = 0, glowColor = color, picture, bothSides } = options;
    const { weave = roughness < 0.5 || metalness > 0 ? 'smooth' : 'cloth' } = options;
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      map: picture ?? null,
      side: bothSides ? THREE.DoubleSide : THREE.FrontSide,
    });
    if (glow > 0) {
      material.emissive.setHex(glowColor);
      material.emissiveMap = picture ?? null;
      material.emissiveIntensity = glow;
    }
    materials.add(material);
    if (grain === 'near' && weave === 'cloth') woven(material);
    if (grain === 'near' && weave === 'hair') combed(material);
    return material;
  };
  const put: Wearer['put'] = (parent, geometry, material, { at, turn, size } = {}) => {
    const mesh = new THREE.Mesh(geometry, material);
    if (at) mesh.position.set(...at);
    if (turn) mesh.rotation.set(...turn);
    if (size) mesh.scale.set(...size);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const torso = part(group);
  const head = part(torso, [0, HEAD_Y, 0]);
  const hat = part(head);
  hat.scale.set(0.94, 1, 1);
  const legs = [-1, 1].map((side) => part(group, [side * 0.105, HIP, 0]));
  const knees = legs.map((leg) => part(leg, [0, -KNEE, 0]));
  const arms = [-1, 1].map((side) => part(torso, [side * SHOULDER_X, SHOULDER, 0]));
  const elbows = arms.map((arm) => part(arm, [0, -UPPER_ARM, 0]));

  const dressLegs: Wearer['dressLegs'] = ({ thigh, shin = thigh, shoe, radius = 0.068, flare = radius * 0.86 }) => {
    const sole = grain === 'near' ? paint(shoe.color.clone().multiplyScalar(0.3).getHex(), { roughness: 0.85 }) : shoe;
    const bare = flare < radius * 0.8;
    legs.forEach((leg, i) => {
      const upper = put(leg, thighTube(radius, thigh === shin, grain), thigh);
      const lower = put(knees[i], shinTube(radius, flare, bare, grain), shin);
      if (thigh === shin) joints.push([upper, lower]);
      put(knees[i], shoeUpper(grain), shoe, { at: [0, KNEE - HIP, 0] });
      put(knees[i], shoeSole(grain), sole, { at: [0, KNEE - HIP, 0] });
    });
  };
  const dressArms: Wearer['dressArms'] = (left, right = left) => {
    [left, right].forEach(({ sleeve, hand, radius = 0.062, bend = 0, splay = 0.09, grip = 1 }, i) => {
      const [arm, elbow] = [arms[i], elbows[i]];
      const side = i === 0 ? -1 : 1;
      const upper = put(arm, upperSleeve(side, radius, sleeve === hand, grain), sleeve);
      const lower = put(elbow, foreSleeve(radius, sleeve === hand, grain), sleeve);
      sleeves.push(upper);
      joints.push([upper, lower]);
      put(elbow, handGeometry(side, grip, grain), hand, { at: [0, -FOREARM + 0.038, 0] });
      elbow.rotation.x = -bend;
      arm.rotation.z = side * splay;
    });
  };

  return {
    grain,
    group,
    torso,
    head,
    hat,
    legs,
    knees,
    arms,
    elbows,
    gait: { stride: 0.5, swing: [0.34, 0.16], bounce: 0.03 },
    skin: paint(0xb98c72, SKIN),
    paint,
    put,
    part,
    dressLegs,
    dressArms,
    finish: () => {
      const moving = new Set<THREE.Object3D>(parts);
      for (const child of torso.children) {
        if (!(child instanceof THREE.Mesh) || !child.geometry.userData.garment) continue;
        for (const sleeve of sleeves) easeSeam(sleeve, child, 0.07);
      }
      for (const [upper, lower] of joints) easeSeam(upper, lower, 0.03);
      for (const root of [group, ...parts]) mergeStatic(root, (object) => object !== root && moving.has(object));
    },
    dispose: () => {
      group.traverse((object) => (object as THREE.Mesh).geometry?.dispose());
      for (const material of materials) {
        material.map?.dispose();
        material.dispose();
      }
    },
  };
}

const ON_HEAD: Place = { at: [0, HEAD_DROP, 0], size: [HEAD_SIZE, HEAD_SIZE, HEAD_SIZE] };

export function wear(
  { put }: Wearer,
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material
) {
  return put(parent, geometry, material, ON_HEAD);
}

export function addHair(wearer: Wearer, color: number) {
  const { grain, head, paint, put } = wearer;
  put(head, crop(grain), paint(color, { roughness: 0.55, weave: 'hair' }), {
    at: [0, HEAD_DROP + 0.004, 0],
    size: [HEAD_SIZE * 0.985, HEAD_SIZE * 0.9, HEAD_SIZE * 0.985],
  });
}

/** A head with the one thing he never takes off: the burglar’s mask. */
export function addFace(wearer: Wearer, skin: THREE.MeshStandardMaterial, mask = true) {
  const { grain, head, paint, put } = wearer;
  const face = paint(skin.color.getHex(), { ...SKIN, picture: facePicture(grain) });
  wear(wearer, head, faceGeometry(grain), face);
  wear(wearer, head, earGeometry(grain), skin);
  put(head, neckGeometry(grain), skin);
  const black = paint(0x0d0b0c, { roughness: 0.25 });
  if (mask) wear(wearer, head, maskGeometry(grain), paint(0x0c0c10, { roughness: 0.7 }));
  wear(wearer, head, eyeGeometry('white', grain), paint(0xd9d3c8, { roughness: 0.18 }));
  wear(wearer, head, eyeGeometry('iris', grain), paint(0x4a3524, { roughness: 0.15 }));
  for (const part of ['pupil', 'lid'] as const) wear(wearer, head, eyeGeometry(part, grain), black);
}

/** Brings the first hand to a point, elbow out to the side so his face stays in view. */
export function raiseHand({ arms, elbows }: Wearer, to: At = BRIM): Gesture {
  const reach = new THREE.Vector3(...to).sub(new THREE.Vector3(-SHOULDER_X, SHOULDER, 0));
  const lean = Math.acos(Math.min(1, reach.length() / (UPPER_ARM * 2)));
  const along = reach.normalize();
  const side = ELBOW_OUT.clone().addScaledVector(along, -ELBOW_OUT.dot(along)).normalize();
  const upper = along.clone().multiplyScalar(Math.cos(lean)).addScaledVector(side, Math.sin(lean));
  const fold = along.clone().multiplyScalar(Math.sin(lean)).addScaledVector(side, -Math.cos(lean));
  const down = upper.clone().negate();
  const raised = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(down.clone().cross(fold), down, fold)
  );
  const rest = arms[0].quaternion.clone();
  const bend = elbows[0].rotation.x;
  return (amount) => {
    arms[0].quaternion.copy(rest).slerp(raised, amount);
    elbows[0].rotation.x = THREE.MathUtils.lerp(bend, -2 * lean, amount);
  };
}
