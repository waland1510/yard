import * as THREE from 'three';
import type { Direction } from './directions';
import { pickInt } from './rng';
import { type Layer, StreetKit, shade } from './street-kit';
import { rotYForDirection } from './street-plan';
import { newMoment, type Outing } from './street-walks';
import { streetcar } from './toronto/pieces';
import { BUS_BODY, BUS_FLANK_PANES } from './vehicle-bus';
import { every, rectangle, Shell, wheelCuts, wheelHem } from './vehicle-shell';
import { TAXI_BODY, TAXI_CABIN } from './vehicle-taxi';

const SPAN = 27;
const LANES = { out: 47, back: 51.1 } as const;

interface Livery {
  cab: number;
  bus: number;
  busBand: number;
  van: number;
  vanBand: number;
}

const LONDON: Livery = { cab: 0x15171c, bus: 0xc4161f, busBand: 0xf2e6cd, van: 0xe9e2d0, vanBand: 0x2f7f86 };

const LIVERIES: Partial<Record<string, Livery>> = {
  'harry-potter': { cab: 0x1c3a33, bus: 0x4d2a86, busBand: 0xd8b35c, van: 0x5b3a26, vanBand: 0xc08a34 },
  barbie: { cab: 0xff5fa8, bus: 0xb48be4, busBand: 0xfff1dc, van: 0xa4e4cb, vanBand: 0xff8fbf },
  'hunger-games': { cab: 0x3a2450, bus: 0x12807a, busBand: 0xe0a63c, van: 0xf2e8d2, vanBand: 0xd6502f },
  toronto: { cab: 0xe3932c, bus: 0xb3262a, busBand: 0xf2e6c8, van: 0xf4f2ec, vanBand: 0x2f7d46 },
};

function cab(kit: StreetKit, { cab: paint }: Livery) {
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

function bus(kit: StreetKit, { bus: paint, busBand }: Livery) {
  kit.box('solid', paint, [0, 0.4, 0], [2.4, 3.9, 9]);
  kit.box('solid', busBand, [0, 2.28, 0], [2.44, 0.16, 9.04]);
  for (const side of [-1, 1]) {
    for (const y of [1.3, 2.75]) kit.box('glow', 0xffdf9e, [side * 1.205, y, -0.2], [0.03, 0.75, 7.9]);
    for (let z = -3.8; z < 4; z += 1.3) kit.box('solid', paint, [side * 1.215, 1.2, z], [0.04, 2.4, 0.14]);
    for (const z of [-2.9, 2.9]) kit.slab('solid', 0x0a0a0c, [side * 1.14, 0.48, z], [0.24, 0.94, 0.94]);
    kit.box('glow', 0xfff3cf, [side * 0.85, 0.75, 4.5], [0.28, 0.24, 0.06]);
  }
  kit.box('solid', 0x2b3946, [0, 1.3, 4.49], [2, 1, 0.05]);
  kit.box('solid', 0x2b3946, [0, 2.8, 4.49], [2.1, 0.8, 0.05]);
}

function van(kit: StreetKit, { van: paint, vanBand }: Livery) {
  kit.box('solid', paint, [0, 0.4, -0.5], [1.95, 1.9, 3.7]);
  kit.box('solid', vanBand, [0, 0.4, 1.85], [1.9, 1, 1.2]);
  kit.slab('solid', 0x93a9b8, [0, 1.62, 1.5], [1.7, 0.7, 0.1], [-0.45, 0, 0]);
  kit.box('solid', vanBand, [0, 1, -0.5], [1.99, 0.34, 3.72]);
  for (const side of [-1, 1]) {
    for (const z of [-1.5, 1.6]) kit.slab('solid', 0x0a0a0c, [side * 0.92, 0.36, z], [0.2, 0.7, 0.7]);
    kit.box('glow', 0xfff3cf, [side * 0.65, 0.72, 2.46], [0.26, 0.2, 0.05]);
  }
}

const HERE = new THREE.Matrix4();
const TYRE = new THREE.CylinderGeometry(1, 1, 1, 14).rotateZ(Math.PI / 2);
const RUBBER = 0x111113;
const STEEL = 0x8f9399;
const GLASS = 0x2c3641;
const LIT = 0xffdf9e;
const FLANKS = ['left', 'right'] as const;

const VAN = new Shell({
  width: 1.95,
  bottom: 0.3,
  top: 2.3,
  rear: -2.4,
  front: 2.45,
  round: [0.1, 0.12, 0.14],
  shape: (p) => {
    const nose = Math.max(0, (p.z - 1.1) / 1.35);
    p.z -= 1.15 * nose * Math.max(0, (p.y - 1.15) / 1.15);
    p.x *= 1 - 0.05 * Math.max(0, (p.y - 1.1) / 1.2) ** 2;
  },
});

function lay(kit: StreetKit, layer: Layer, colour: number, geometry: THREE.BufferGeometry) {
  kit.layer(layer).add(geometry, HERE, shade(colour));
  geometry.dispose();
}

function shape(kit: StreetKit, body: Shell, colour: number, axles: readonly number[], radius: number, sill: number) {
  const arches = axles.map((z) => ({ z, y: radius, radius: radius * 1.18 }));
  const skin = body.skin({
    x: [0],
    y: [1.15],
    z: axles.length > 0 ? wheelCuts(arches, 6) : [0],
    curve: 2,
    hem: axles.length > 0 ? wheelHem(arches, sill) : undefined,
    hemTop: 1.15,
  });
  lay(kit, 'solid', colour, skin);
  const track = body.spec.width / 2 - 0.13;
  for (const z of axles) {
    kit.slab('solid', 0x08080a, [0, radius + 0.12, z], [track * 2, radius * 2, radius * 2.3]);
    for (const side of [-1, 1]) {
      const at = (x: number, r: number) => new THREE.Matrix4().makeScale(0.22, r, r).setPosition(side * x, radius, z);
      kit.layer('solid').add(TYRE, at(track, radius), shade(RUBBER));
      kit.layer('solid').add(TYRE, at(track + 0.01, radius * 0.6), shade(STEEL));
    }
  }
}

function lamps(kit: StreetKit, body: Shell, x: number, y: number, size: number) {
  for (const side of [-1, 1]) {
    for (const [face, colour] of [
      ['front', 0xfff3cf],
      ['rear', 0xff2a20],
    ] as const) {
      const lens = new THREE.CircleGeometry(face === 'front' ? size : size * 0.7, 10);
      lay(kit, 'glow', colour, lens.applyMatrix4(body.seat(face, side * x, y, 0.02)));
    }
  }
}

function fineCab(kit: StreetKit, { cab: paint }: Livery) {
  shape(kit, TAXI_BODY, paint, [-1.45, 1.4], 0.34, 0.25);
  shape(kit, TAXI_CABIN, paint, [], 0, 0);
  for (const face of FLANKS) {
    for (const [from, to] of [
      [-1.72, -1.06],
      [-0.96, -0.06],
      [0.04, 0.72],
    ]) {
      lay(kit, 'solid', GLASS, TAXI_CABIN.patch(face, rectangle(from, 1.08, to, 1.56), 0.01, 1));
    }
  }
  lay(kit, 'solid', GLASS, TAXI_CABIN.patch('front', rectangle(-0.62, 1.1, 0.62, 1.54), 0.01, 1));
  lay(kit, 'solid', GLASS, TAXI_CABIN.patch('rear', rectangle(-0.5, 1.12, 0.5, 1.5), 0.01, 1));
  lamps(kit, TAXI_BODY, 0.62, 0.68, 0.13);
  kit.box('glow', 0xffb02e, [0, 1.8, -0.2], [0.62, 0.15, 0.2]);
}

function fineBus(kit: StreetKit, { bus: paint, busBand }: Livery) {
  shape(kit, BUS_BODY, paint, [-2.08, 2.62], 0.5, 0.36);
  for (const face of FLANKS) {
    for (const pane of BUS_FLANK_PANES) lay(kit, 'glow', LIT, BUS_BODY.patch(face, pane, 0.01, 1));
    for (const y of [1.28, 2.24]) {
      const line = every(-3.7, 3.7, 3.7).map((z): [number, number] => [z, y]);
      lay(kit, 'solid', busBand, BUS_BODY.bead(face, line, 0.035, { sides: 3 }));
    }
  }
  for (const face of ['front', 'rear'] as const) {
    for (const y of [1.45, 3.0]) {
      for (const [from, to] of [
        [-0.92, -0.04],
        [0.04, 0.92],
      ]) {
        lay(kit, 'solid', GLASS, BUS_BODY.patch(face, rectangle(from, y, to, y + 0.62), 0.01, 1));
      }
    }
    lay(kit, 'solid', 0x0f1013, BUS_BODY.patch(face, rectangle(-0.84, 2.42, 0.84, 2.76), 0.01, 1));
    lay(kit, 'glow', 0xf6efd8, BUS_BODY.patch(face, rectangle(-0.6, 2.5, 0.6, 2.68), 0.02, 1));
  }
  lamps(kit, BUS_BODY, 0.75, 0.86, 0.14);
}

function fineVan(kit: StreetKit, { van: paint, vanBand }: Livery) {
  shape(kit, VAN, paint, [-1.5, 1.6], 0.36, 0.3);
  for (const face of FLANKS) {
    lay(kit, 'solid', vanBand, VAN.patch(face, rectangle(-2.2, 0.85, 1.05, 1.2), 0.008, 2));
    lay(kit, 'solid', GLASS, VAN.patch(face, rectangle(0.55, 1.35, 1.35, 1.95), 0.01, 1));
  }
  lay(kit, 'solid', GLASS, VAN.patch('front', rectangle(-0.78, 1.3, 0.78, 2.05), 0.01, 1));
  for (const x of [-0.42, 0.42]) {
    lay(kit, 'solid', GLASS, VAN.patch('rear', rectangle(x - 0.32, 1.35, x + 0.32, 1.95), 0.01, 1));
  }
  lamps(kit, VAN, 0.7, 0.75, 0.12);
}

const onRails = (kit: StreetKit) => streetcar(kit, [0, 0, 0], 0, undefined, 11);

const DRAWN = { fine: [fineCab, fineBus, fineVan], plain: [cab, bus, van] } as const;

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

  constructor(
    rng: () => number,
    arms: readonly Direction[],
    bicycles: readonly Outing[],
    { fine, scene }: { fine: boolean; scene: string }
  ) {
    const livery = LIVERIES[scene] ?? LONDON;
    const drawn = DRAWN[fine ? 'fine' : 'plain'];
    const [car, , truck] = drawn;
    (scene === 'toronto' ? [car, onRails, truck] : drawn).forEach((draw, kind) => {
      const runs = arms.flatMap((arm, i) =>
        kind === 0 || (i + kind) % 2 === 0 ? [this.schedule(rng, arm, kind, bicycles)] : []
      );
      if (runs.length === 0) return;
      const kit = new StreetKit();
      draw(kit, livery);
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
