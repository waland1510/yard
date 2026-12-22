import * as THREE from 'three';
import type { Direction } from './directions';
import { pickInt } from './rng';
import { StreetKit } from './street-kit';
import { rotYForDirection } from './street-plan';
import { newMoment, type Outing } from './street-walks';

const SPAN = 27;
const LANES = { out: 47, back: 51.1 } as const;

function cab(kit: StreetKit) {
  const paint = 0x15171c;
  kit.box('solid', paint, [0, 0.34, 0], [1.8, 0.62, 4.5]);
  kit.box('solid', paint, [0, 0.94, -0.25], [1.62, 0.72, 2.7]);
  kit.slab('solid', 0x93a9b8, [0, 1.27, 1.12], [1.5, 0.56, 0.06], [-0.42, 0, 0]);
  for (const side of [-1, 1]) {
    kit.box('solid', 0x4d5d6b, [side * 0.8, 1.02, -0.25], [0.06, 0.5, 2.3]);
    for (const z of [-1.4, 1.4]) kit.slab('solid', 0x0a0a0c, [side * 0.86, 0.36, z], [0.2, 0.7, 0.7]);
    kit.box('glow', 0xfff3cf, [side * 0.62, 0.62, 2.24], [0.26, 0.2, 0.06]);
    kit.box('glow', 0xff2a20, [side * 0.7, 0.66, -2.25], [0.18, 0.2, 0.05]);
  }
  kit.box('glow', 0xffb02e, [0, 1.68, 0.5], [0.62, 0.17, 0.2]);
}

function bus(kit: StreetKit) {
  const paint = 0xc4161f;
  kit.box('solid', paint, [0, 0.4, 0], [2.4, 3.9, 9]);
  kit.box('solid', 0xf2e6cd, [0, 2.28, 0], [2.44, 0.16, 9.04]);
  for (const side of [-1, 1]) {
    for (const y of [1.3, 2.75]) kit.box('glow', 0xffdf9e, [side * 1.205, y, -0.2], [0.03, 0.75, 7.9]);
    for (let z = -3.8; z < 4; z += 1.3) kit.box('solid', paint, [side * 1.215, 1.2, z], [0.04, 2.4, 0.14]);
    for (const z of [-2.9, 2.9]) kit.slab('solid', 0x0a0a0c, [side * 1.14, 0.48, z], [0.24, 0.94, 0.94]);
    kit.box('glow', 0xfff3cf, [side * 0.85, 0.75, 4.5], [0.28, 0.24, 0.06]);
  }
  kit.box('solid', 0x2b3946, [0, 1.3, 4.49], [2, 1, 0.05]);
  kit.box('solid', 0x2b3946, [0, 2.8, 4.49], [2.1, 0.8, 0.05]);
}

function van(kit: StreetKit) {
  kit.box('solid', 0xe9e2d0, [0, 0.4, -0.5], [1.95, 1.9, 3.7]);
  kit.box('solid', 0x2f7f86, [0, 0.4, 1.85], [1.9, 1, 1.2]);
  kit.slab('solid', 0x93a9b8, [0, 1.62, 1.5], [1.7, 0.7, 0.1], [-0.45, 0, 0]);
  kit.box('solid', 0x2f7f86, [0, 1, -0.5], [1.99, 0.34, 3.72]);
  for (const side of [-1, 1]) {
    for (const z of [-1.5, 1.6]) kit.slab('solid', 0x0a0a0c, [side * 0.92, 0.36, z], [0.2, 0.7, 0.7]);
    kit.box('glow', 0xfff3cf, [side * 0.65, 0.72, 2.46], [0.26, 0.2, 0.05]);
  }
}

interface Run {
  arm: Direction;
  sin: number;
  cos: number;
  back: boolean;
  speed: number;
  period: number;
  offset: number;
}

export class Traffic {
  readonly group = new THREE.Group();
  private readonly fleets: { runs: Run[]; meshes: THREE.InstancedMesh[] }[] = [];
  private readonly materials = [
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }),
    new THREE.MeshBasicMaterial({ vertexColors: true }),
  ] as const;
  private readonly place = new THREE.Matrix4();

  constructor(rng: () => number, arms: readonly Direction[], bicycles: readonly Outing[]) {
    [cab, bus, van].forEach((draw, kind) => {
      const runs = arms.flatMap((arm, i) =>
        kind === 0 || (i + kind) % 2 === 0 ? [this.schedule(rng, arm, kind, bicycles)] : []
      );
      if (runs.length === 0) return;
      const kit = new StreetKit();
      draw(kit);
      const meshes = (['solid', 'glow'] as const).map((layer, i) => {
        const mesh = new THREE.InstancedMesh(kit.layer(layer).geometry(), this.materials[i], runs.length);
        mesh.name = `traffic-${['cab', 'bus', 'van'][kind]}`;
        mesh.frustumCulled = false;
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.group.add(mesh);
        return mesh;
      });
      meshes[1].instanceMatrix = meshes[0].instanceMatrix;
      this.fleets.push({ runs, meshes });
    });
  }

  private schedule(rng: () => number, arm: Direction, kind: number, bicycles: readonly Outing[]): Run {
    const yaw = rotYForDirection(arm);
    const run: Run = {
      arm,
      sin: Math.sin(yaw),
      cos: Math.cos(yaw),
      back: kind === 1 ? rng() < 0.5 : kind === 2,
      speed: [9, 6.5, 8][kind],
      period: [30, 60, 60][kind],
      offset: rng() * 60,
    };
    for (let attempt = 0; attempt < 12 && this.meets(run, bicycles); attempt++) run.offset = pickInt(rng, 0, 60);
    return run;
  }

  private meets(run: Run, bicycles: readonly Outing[]) {
    const m = newMoment();
    for (let t = 0; t < 120; t += 0.5) {
      const along = this.along(run, t);
      if (Math.abs(along) > SPAN) continue;
      const { x, z } = this.spot(run, along);
      if (bicycles.some((outing) => outing.at(t, m).size > 0 && Math.hypot(m.x - x, m.z - z) < 7)) return true;
    }
    return false;
  }

  private along({ speed, period, offset }: Run, t: number) {
    return ((t + offset) % period) * speed - SPAN;
  }

  private spot({ sin, cos, back }: Run, along: number) {
    const [x, z] = back ? [-along, LANES.back] : [along, LANES.out];
    return { x: x * cos + z * sin, z: z * cos - x * sin };
  }

  tick(t: number) {
    for (const { runs, meshes } of this.fleets) {
      runs.forEach((run, i) => {
        const along = this.along(run, t);
        if (along > SPAN) this.place.makeScale(0, 0, 0);
        else {
          const { x, z } = this.spot(run, along);
          this.place
            .makeRotationY(rotYForDirection(run.arm) + (run.back ? -Math.PI / 2 : Math.PI / 2))
            .setPosition(x, 0.01, z);
        }
        meshes[0].setMatrixAt(i, this.place);
      });
      meshes[0].instanceMatrix.needsUpdate = true;
    }
  }

  dispose() {
    for (const { meshes } of this.fleets) {
      for (const mesh of meshes) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
    }
    for (const material of this.materials) material.dispose();
  }
}
