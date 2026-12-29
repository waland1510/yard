import * as THREE from 'three';

const once = (make: () => THREE.BufferGeometry) => {
  let made: THREE.BufferGeometry | undefined;
  return () => {
    made ??= make();
    return made;
  };
};

interface Leafage {
  points: number[];
  tones: number[];
  faces: number[];
}

const leafage = (): Leafage => ({ points: [], tones: [], faces: [] });

function grown({ points, tones, faces }: Leafage): THREE.BufferGeometry {
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  made.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((points.length / 3) * 2).fill(0.5), 2));
  made.setIndex(faces);
  made.computeVertexNormals();
  return made;
}

function weave(faces: number[], from: number, along: number, across: number) {
  for (let i = 0; i < along; i++)
    for (let k = 0; k < across; k++) {
      const a = from + i * (across + 1) + k;
      const b = a + across + 1;
      faces.push(a, a + 1, b, a + 1, b + 1, b);
    }
}

function bunch(leaves: number, along: number, across: number): THREE.BufferGeometry {
  const grow = leafage();
  for (let leaf = 0; leaf < leaves; leaf++) {
    const turn = leaf * 2.4;
    const flat = 1 - (leaf / leaves) * 0.72;
    const from = grow.points.length / 3;
    for (let i = 0; i <= along; i++) {
      const t = i / along;
      const [out, up] = [0.06 + t * 0.94 * flat, 0.1 + Math.sin(t * (1.5 + flat * 0.75)) * (1.3 - flat * 0.6)];
      const wide = 0.4 * Math.sin(Math.PI * (0.07 + t * 0.84)) ** 0.7;
      for (let k = 0; k <= across; k++) {
        const u = (k / across) * 2 - 1;
        const edge = Math.abs(u) ** 1.6;
        const frill = Math.sin(t * 17 + u * 2.6 + leaf * 2.1);
        const side = u * wide * (1 + 0.16 * edge * Math.cos(t * 23 + leaf));
        const [c, s] = [Math.cos(turn), Math.sin(turn)];
        const [reach, lift] = [out + 0.05 * edge * frill, up + edge * (0.12 * frill + 0.1)];
        grow.points.push(c * reach - s * side, lift, s * reach + c * side);
        const tone = 1.24 - 0.5 * Math.min(1, Math.abs(u) * 2.4) + 0.16 * edge * frill + 0.1 * t;
        grow.tones.push(tone, tone, tone * 0.94);
      }
    }
    weave(grow.faces, from, along, across);
  }
  return grown(grow);
}

export const kaleBunch = once(() => bunch(9, 7, 4));
export const plainBunch = once(() => bunch(7, 4, 2));

const [RIB, DEEP] = [new THREE.Color(0xe6f3c4), new THREE.Color(0x7fb65a)];

interface Wrap {
  turn: number;
  up: number;
  size: number;
  over: number;
  flare: number;
}

function wrapped(grow: Leafage, { turn, up, size, over, flare }: Wrap, grid: number) {
  const from = grow.points.length / 3;
  const spot = new THREE.Vector3();
  const lie = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-up, turn, 0, 'YXZ'));
  const tone = new THREE.Color();
  for (let i = 0; i <= grid; i++)
    for (let k = 0; k <= grid; k++) {
      const [u, v] = [(k / grid) * 2 - 1, (i / grid) * 2 - 1];
      const round = u * Math.sqrt(1 - (v * v) / 2.6);
      const [a, b] = [round * size, v * size * 1.05];
      const edge = Math.max(0, Math.hypot(u, v * 0.9) - 0.45);
      const frill = Math.sin(Math.atan2(v, u) * 11 + turn) * edge * edge;
      const open = flare * Math.max(0, v) ** 2.4;
      const out = 1 + over + frill * 0.09 + open - Math.max(0, -v - 0.6) * 0.12;
      spot
        .set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b))
        .multiplyScalar(out)
        .applyMatrix4(lie);
      grow.points.push(spot.x, spot.y, spot.z);
      const vein = Math.min(Math.abs(u) * 3.2, Math.abs(((v * 3.4 - Math.abs(u) * 2 + 40) % 1) - 0.5) * 3.4 + 0.25);
      tone.copy(RIB).lerp(DEEP, Math.min(1, 0.2 + vein * 0.75 + edge * 0.4));
      grow.tones.push(tone.r, tone.g, tone.b);
    }
  for (let i = 0; i < grid; i++)
    for (let k = 0; k < grid; k++) {
      const a = from + i * (grid + 1) + k;
      const b = a + grid + 1;
      grow.faces.push(a, a + 1, b, a + 1, b + 1, b);
    }
}

export const cabbageHead = once(() => {
  const grow = leafage();
  for (let i = 0; i < 4; i++) wrapped(grow, { turn: i * 1.7 + 0.4, up: 0.95, size: 0.95, over: 0, flare: 0 }, 12);
  for (let i = 0; i < 5; i++)
    wrapped(grow, { turn: i * 1.257, up: 0.4, size: 0.92, over: 0.045 + (i % 2) * 0.02, flare: 0.05 }, 12);
  for (let i = 0; i < 6; i++)
    wrapped(grow, { turn: i * 1.047 + 0.5, up: -0.32, size: 0.86, over: 0.1 + (i % 2) * 0.03, flare: 0.55 }, 12);
  return grown(grow);
});
