import * as THREE from 'three';
import type { Point } from '../street-kit';

type Facet = readonly [a: Point, b: Point, c: Point, tone: number];

function folded(facets: readonly Facet[]) {
  const paper = new THREE.BufferGeometry();
  const corners = facets.flatMap(([a, b, c]) => [...a, ...b, ...c]);
  const tones = facets.flatMap(([, , , tone]) => Array.from({ length: 9 }, () => tone));
  paper.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
  paper.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  return paper;
}

const BREAST: Point = [0, -0.13, 0.05];
const BACK: Point = [0, 0.06, 0];

const body = () =>
  folded([
    [[0.05, 0.02, 0.18], BREAST, [0, 0.34, 0.62], 0.95],
    [[-0.05, 0.02, 0.18], BREAST, [0, 0.34, 0.62], 0.7],
    [[0, 0.34, 0.62], [0, 0.27, 0.5], [0, 0.2, 0.74], 0.6],
    [[0.09, 0.02, 0.2], [0.09, 0.02, -0.2], BREAST, 0.62],
    [[-0.09, 0.02, 0.2], [-0.09, 0.02, -0.2], BREAST, 0.55],
    [[0.05, 0.02, -0.18], BREAST, [0, 0.36, -0.68], 0.8],
    [[-0.05, 0.02, -0.18], BREAST, [0, 0.36, -0.68], 0.62],
  ]);

const wing = () =>
  folded([
    [BACK, [0.06, 0.02, 0.24], [0.5, 0.05, 0.06], 1],
    [BACK, [0.5, 0.05, 0.06], [0.06, 0.02, -0.24], 0.78],
    [[0.06, 0.02, 0.24], [0.5, 0.05, 0.06], [0.92, -0.05, -0.14], 0.92],
    [[0.06, 0.02, -0.24], [0.92, -0.05, -0.14], [0.5, 0.05, 0.06], 0.7],
  ]);

const PAPERS = [0xfff4dc, 0xe9dcff, 0xfff4dc, 0xcfb8ff, 0xffe9c4];
const SAMPLES = 480;

interface Stream {
  /** From the letter box to the pigeonhole, with the size of a memo there. */
  way: readonly (readonly [x: number, y: number, z: number, size: number])[];
  count: number;
  /** Seconds from end to end. */
  lasts: number;
}

/** Letters folded into birds that fly themselves to their readers. Two drawing calls. */
export function memos(group: THREE.Group, rng: () => number, { way, count, lasts }: Stream) {
  const line = new THREE.CatmullRomCurve3(way.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const stops = line.getSpacedPoints(SAMPLES);
  const sizes = stops.map((_, i) => {
    const at = line.getUtoTmapping(i / SAMPLES, 0) * (way.length - 1);
    const from = Math.min(way.length - 2, Math.floor(at));
    return THREE.MathUtils.lerp(way[from][3], way[from + 1][3], at - from);
  });
  const paper = () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const bodies = new THREE.InstancedMesh(body(), paper(), count);
  const wings = new THREE.InstancedMesh(wing(), bodies.material, count * 2);
  const birds = Array.from({ length: count }, (_, i) => ({
    from: (i + rng() * 0.8) / count,
    drift: [rng() - 0.5, rng() - 0.5, rng() - 0.5] as const,
    beat: 7 + rng() * 5,
    phase: rng() * 6.28,
    colour: new THREE.Color(PAPERS[Math.floor(rng() * PAPERS.length)]).multiplyScalar(0.92 + rng() * 0.3),
  }));
  for (const flock of [bodies, wings]) {
    flock.name = 'memos';
    flock.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    flock.frustumCulled = false;
    group.add(flock);
  }
  birds.forEach(({ colour }, i) => {
    bodies.setColorAt(i, colour);
    wings.setColorAt(i * 2, colour);
    wings.setColorAt(i * 2 + 1, colour);
  });
  const bird = new THREE.Object3D();
  const sail = new THREE.Object3D();
  bird.add(sail);
  const ahead = new THREE.Vector3();
  return (t: number) => {
    birds.forEach(({ from, drift, beat, phase }, i) => {
      const time = (from + t / lasts) % 1;
      const share = time * (0.42 + 0.58 * time);
      const at = share * (SAMPLES - 2);
      const [k, rest] = [Math.floor(at), at % 1];
      const size = sizes[k] * Math.min(1, time * 24, (1 - time) * 30);
      const reach = 0.5 + sizes[k] * 1.5;
      bird.position.lerpVectors(stops[k], stops[k + 1], rest);
      ahead.copy(stops[Math.min(SAMPLES, k + 5)]).sub(stops[k]);
      bird.position.x += drift[0] * reach + Math.sin(t * 1.3 + phase) * 0.2 * sizes[k];
      bird.position.y += drift[1] * reach + Math.sin(t * 1.9 + phase) * 0.3 * sizes[k];
      bird.position.z += drift[2] * reach;
      const level = Math.hypot(ahead.x, ahead.z);
      bird.rotation.set(-Math.atan2(ahead.y, level) * 0.7, Math.atan2(ahead.x, ahead.z), drift[0] * 0.6, 'YXZ');
      bird.scale.setScalar(Math.max(0.001, size));
      bird.updateMatrixWorld();
      bodies.setMatrixAt(i, bird.matrixWorld);
      const flap = 0.28 + Math.sin(t * beat + phase) * 0.6;
      for (const side of [0, 1]) {
        sail.rotation.set(0, 0, flap);
        sail.scale.set(1, 1, 1);
        if (side) {
          sail.rotation.z = -flap;
          sail.scale.x = -1;
        }
        sail.updateMatrixWorld(true);
        wings.setMatrixAt(i * 2 + side, sail.matrixWorld);
      }
    });
    bodies.instanceMatrix.needsUpdate = true;
    wings.instanceMatrix.needsUpdate = true;
  };
}
