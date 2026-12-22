import * as THREE from 'three';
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
}

export interface ArmOptions {
  sleeve: THREE.Material;
  forearm?: THREE.Material;
  hand: THREE.Material;
  radius?: number;
  /** How far the elbow is bent forward, in radians. */
  bend?: number;
  /** How far the arm stands off the body, in radians. */
  splay?: number;
}

export interface LegOptions {
  thigh: THREE.Material;
  shin?: THREE.Material;
  shoe: THREE.Material;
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
  group: THREE.Group;
  /** Everything above the legs. */
  torso: THREE.Group;
  head: THREE.Group;
  hat: THREE.Group;
  legs: THREE.Group[];
  arms: THREE.Group[];
  elbows: THREE.Group[];
  gait: Gait;
  skin: THREE.Material;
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
export const SHOULDER = 1.39;
const SHOULDER_X = 0.258;
export const HEAD_Y = 1.69;
const UPPER_ARM = 0.28;
const FOREARM = 0.27;
const ELBOW_OUT = new THREE.Vector3(-1, -0.12, 0.05);
/** The edge of his hat, seen from the shoulders. */
export const BRIM: At = [-0.17, 1.76, 0.16];

export function lathe(profile: readonly (readonly [number, number])[], segments = 24): THREE.LatheGeometry {
  return new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    segments
  );
}

export function createWearer(): Wearer {
  const group = new THREE.Group();
  const materials = new Set<THREE.MeshStandardMaterial>();
  const parts: THREE.Group[] = [];

  const part: Wearer['part'] = (parent, at = [0, 0, 0]) => {
    const made = new THREE.Group();
    made.position.set(...at);
    parent.add(made);
    parts.push(made);
    return made;
  };
  const paint: Wearer['paint'] = (color, options = {}) => {
    const { roughness = 0.8, metalness = 0, glow = 0, glowColor = color, picture, bothSides } = options;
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
  const legs = [-1, 1].map((side) => part(group, [side * 0.105, HIP, 0]));
  const arms = [-1, 1].map((side) => part(torso, [side * SHOULDER_X, SHOULDER, 0]));
  const elbows = arms.map((arm) => part(arm, [0, -UPPER_ARM, 0]));

  const dressLegs: Wearer['dressLegs'] = ({ thigh, shin = thigh, shoe, radius = 0.068, flare = radius * 0.86 }) => {
    for (const leg of legs) {
      put(leg, new THREE.CapsuleGeometry(radius, 0.26, 4, 12), thigh, { at: [0, -0.15, 0] });
      put(leg, new THREE.CylinderGeometry(radius * 0.99, flare, 0.4, 14), shin, { at: [0, -0.46, 0] });
      put(leg, new THREE.SphereGeometry(0.075, 14, 10), shoe, { at: [0, -0.675, 0.045], size: [0.82, 0.58, 1.6] });
    }
  };
  const dressArms: Wearer['dressArms'] = (left, right = left) => {
    [left, right].forEach(({ sleeve, forearm = sleeve, hand, radius = 0.062, bend = 0, splay = 0.09 }, i) => {
      const [arm, elbow] = [arms[i], elbows[i]];
      put(arm, new THREE.CapsuleGeometry(radius, UPPER_ARM - 0.02, 4, 12), sleeve, { at: [0, -UPPER_ARM / 2, 0] });
      put(elbow, new THREE.CapsuleGeometry(radius * 0.99, FOREARM - 0.06, 4, 12), forearm, { at: [0, -0.115, 0] });
      put(elbow, new THREE.SphereGeometry(0.056, 14, 10), hand, { at: [0, -FOREARM - 0.01, 0] });
      elbow.rotation.x = -bend;
      arm.rotation.z = (i === 0 ? -1 : 1) * splay;
    });
  };

  return {
    group,
    torso,
    head,
    hat,
    legs,
    arms,
    elbows,
    gait: { stride: 0.5, swing: [0.34, 0.16], bounce: 0.03 },
    skin: paint(0xb98c72),
    paint,
    put,
    part,
    dressLegs,
    dressArms,
    finish: () => {
      const moving = new Set<THREE.Object3D>(parts);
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

/** A head with the one thing he never takes off: the burglar’s mask. */
export function addFace({ head, paint, put }: Wearer, skin: THREE.Material, mask = true) {
  put(head, new THREE.SphereGeometry(0.115, 24, 18), skin);
  put(head, new THREE.SphereGeometry(0.021, 10, 8), skin, { at: [0, -0.018, 0.118], size: [0.9, 1, 1.1] });
  if (!mask) return;
  const cloth = paint(0x0c0c10, { roughness: 0.6 });
  put(head, new THREE.SphereGeometry(0.119, 24, 6, 0, Math.PI * 2, 1.33, 0.38), cloth);
  const white = paint(0xf6f2e8, { roughness: 0.4 });
  for (const side of [-1, 1]) {
    put(head, new THREE.SphereGeometry(0.019, 10, 8), white, {
      at: [side * 0.041, 0.007, 0.108],
      size: [1, 0.78, 0.6],
    });
    put(head, new THREE.SphereGeometry(0.0085, 8, 6), cloth, { at: [side * 0.041, 0.006, 0.12] });
  }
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
