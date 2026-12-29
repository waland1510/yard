import * as THREE from 'three';
import { lathed, type Profile } from './lathe';

export function spun(profile: Profile, sides: number): THREE.BufferGeometry {
  const made = lathed(profile, sides);
  const { index } = made;
  const { position } = made.attributes;
  if (!index) return made;
  const same = (a: number, b: number) =>
    position.getX(a) === position.getX(b) &&
    position.getY(a) === position.getY(b) &&
    position.getZ(a) === position.getZ(b);
  const kept: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    if (!same(a, b) && !same(b, c) && !same(a, c)) kept.push(a, b, c);
  }
  made.setIndex(kept);
  return made;
}

export function glazed(
  profile: Profile,
  sides: number,
  tone: (up: number, turn: number) => THREE.Color
): THREE.BufferGeometry {
  const made = spun(profile, sides);
  const { position } = made.attributes;
  const tones = new Float32Array(position.count * 3);
  const each = profile.length;
  const tall = Math.max(...profile.map(([, y]) => y));
  for (let i = 0; i < position.count; i++)
    tone(position.getY(i) / tall, (Math.floor(i / each) / sides) * Math.PI * 2).toArray(tones, i * 3);
  made.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  return made;
}

export type Inlay = readonly [radius: number, y: number, colour: THREE.ColorRepresentation];

export function inlaid(profile: readonly Inlay[], sides: number): THREE.BufferGeometry {
  const made = spun(
    profile.map(([radius, y]) => [radius, y] as const),
    sides
  );
  const { count } = made.attributes.position;
  const hues = profile.map(([, , colour]) => new THREE.Color(colour));
  const tones = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) hues[i % profile.length].toArray(tones, i * 3);
  made.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  return made;
}

export function ringed(
  joints: readonly (readonly [x: number, y: number, z: number, r: number])[],
  colours: readonly number[],
  { rings, sides, flat = 1 }: { rings: number; sides: number; flat?: number }
): THREE.BufferGeometry {
  const line = new THREE.CatmullRomCurve3(joints.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const frames = line.computeFrenetFrames(rings);
  const [spots, tones, faces]: number[][] = [[], [], []];
  const hue = new THREE.Color();
  const ring = (i: number) => {
    const along = (i / rings) * (joints.length - 1);
    const from = Math.min(joints.length - 2, Math.floor(along));
    const r = THREE.MathUtils.lerp(joints[from][3], joints[from + 1][3], along - from);
    const middle = line.getPoint(i / rings);
    return Array.from({ length: sides + 1 }, (_, k) => {
      const turn = (k / sides) * Math.PI * 2;
      return middle
        .clone()
        .addScaledVector(frames.normals[i], Math.cos(turn) * r)
        .addScaledVector(frames.binormals[i], Math.sin(turn) * r * flat);
    });
  };
  let last = ring(0);
  for (let i = 0; i < rings; i++) {
    const next = ring(i + 1);
    const first = spots.length / 3;
    hue.set(colours[i % colours.length]);
    for (const spot of [...last, ...next]) {
      spots.push(...spot.toArray());
      tones.push(hue.r, hue.g, hue.b);
    }
    for (let k = 0; k < sides; k++) {
      const [a, b] = [first + k, first + k + sides + 1];
      faces.push(a, a + 1, b, b, a + 1, b + 1);
    }
    last = next;
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  made.setIndex(faces);
  made.computeVertexNormals();
  return made;
}
