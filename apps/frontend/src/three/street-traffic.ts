import * as THREE from 'three';
import type { Direction } from './directions';
import { patchMaterial, type ShaderPatch } from './material-patch';
import { MeshBatch } from './mesh-batch';
import { pickInt } from './rng';
import { StreetKit } from './street-kit';
import { rotYForDirection } from './street-plan';
import { FLEETS, LONDON_FLEET } from './street-traffic-fleets';
import { TrafficWorks } from './street-traffic-works';
import { newMoment, type Outing } from './street-walks';

const SPAN = 27;
const LANES = { out: 47, back: 51.1 } as const;

const KINDS = ['cab', 'bus', 'van'] as const;

interface Run {
  arm: Direction;
  sin: number;
  cos: number;
  back: boolean;
  speed: number;
  period: number;
  offset: number;
}

const glowing: ShaderPatch = (shader) => {
  shader.vertexShader = `attribute float lit;\nvarying float glows;\n${shader.vertexShader}`.replace(
    '#include <begin_vertex>',
    '#include <begin_vertex>\nglows = lit;'
  );
  shader.fragmentShader = `varying float glows;\n${shader.fragmentShader}`.replace(
    '#include <emissivemap_fragment>',
    '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * glows;\ndiffuseColor.rgb *= 1.0 - glows;'
  );
};

/** Lamps and lit panes as part of the paintwork: a phone draws each kind of vehicle in one call, not in two. */
function inOne(kit: StreetKit): THREE.BufferGeometry {
  const whole = new MeshBatch();
  whole.join(kit.layer('solid'));
  const paint = whole.geometry();
  whole.join(kit.layer('glow'));
  const geometry = whole.geometry();
  const lit = new Float32Array(geometry.attributes.position.count).fill(1, paint.attributes.position.count);
  paint.dispose();
  return geometry.setAttribute('lit', new THREE.BufferAttribute(lit, 1));
}

export class Traffic {
  readonly group = new THREE.Group();
  private readonly fleets: { runs: Run[]; meshes: THREE.InstancedMesh[] }[] = [];
  private readonly materials = [
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }),
    new THREE.MeshBasicMaterial({ vertexColors: true }),
  ] as const;
  private readonly place = new THREE.Matrix4();

  constructor(
    rng: () => number,
    arms: readonly Direction[],
    bicycles: readonly Outing[],
    { fine, scene }: { fine: boolean; scene: string }
  ) {
    const fleet = FLEETS[scene] ?? LONDON_FLEET;
    if (!fine) patchMaterial(this.materials[0], 'traffic-glow', glowing);
    KINDS.forEach((name, kind) => {
      const runs = arms.flatMap((arm, i) =>
        kind === 0 || (i + kind) % 2 === 0 ? [this.schedule(rng, arm, kind, bicycles)] : []
      );
      if (runs.length === 0) return;
      const kit = new StreetKit();
      fleet[name](new TrafficWorks(kit, fine));
      const layers = fine ? [kit.layer('solid').geometry(), kit.layer('glow').geometry()] : [inOne(kit)];
      const meshes = layers.map((geometry, i) => {
        const mesh = new THREE.InstancedMesh(geometry, this.materials[i], runs.length);
        mesh.name = `traffic-${name}`;
        mesh.frustumCulled = false;
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.group.add(mesh);
        return mesh;
      });
      for (const mesh of meshes) mesh.instanceMatrix = meshes[0].instanceMatrix;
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
