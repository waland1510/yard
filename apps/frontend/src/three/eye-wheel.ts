import * as THREE from 'three';
import { MeshBatch } from './mesh-batch';
import { paintedParts } from './painted-parts';
import { makeRng, pickFloat, pickFrom } from './rng';
import { type Point, StreetKit, tinted } from './street-kit';

const TAU = Math.PI * 2;
const STEEL = 0xd9dce4;
const CABLE = 0x6a6275;
const GLOW_PINK = new THREE.Color(1.9, 0.2, 0.72);
const COATS = [0x1b2030, 0x3a2430, 0x2a3140, 0x4a3a34, 0x1d2a2a] as const;

interface Wheel {
  radius: number;
  capsules: number;
}

const onRim = (angle: number, reach: number, z: number): Point => [Math.cos(angle) * reach, Math.sin(angle) * reach, z];

function rimTruss({ radius, capsules }: Wheel): StreetKit {
  const kit = new StreetKit(true);
  const nodes = capsules * 4;
  const step = TAU / nodes;
  const inner = radius - 0.86;
  for (const [reach, z, tube] of [
    [radius, -0.56, 0.085],
    [radius, 0.56, 0.085],
    [inner, 0, 0.075],
  ])
    kit.shape(new THREE.TorusGeometry(reach, tube, 6, nodes), 'solid', STEEL, [0, 0, z], [1, 1, 1]);
  kit.shape(new THREE.TorusGeometry(radius - 0.1, 0.034, 4, nodes), 'glow', GLOW_PINK, [0, 0, 0.6], [1, 1, 1]);
  for (let i = 0; i < nodes; i++) {
    const angle = i * step;
    const tie = onRim(angle, inner, 0);
    for (const side of [-1, 1]) {
      const chord = onRim(angle + step / 2, radius, 0.56 * side);
      kit.rod('solid', STEEL, tie, chord, 0.034);
      kit.rod('solid', STEEL, chord, onRim(angle + step, inner, 0), 0.034);
      if (i % 2 === 0) kit.rod('iron', CABLE, tie, onRim(angle + side * 0.55, 0.95, side * 1.25), 0.017);
    }
    kit.rod('solid', STEEL, onRim(angle + step / 2, radius, -0.56), onRim(angle + step / 2, radius, 0.56), 0.03);
    if (i % 4) continue;
    for (const z of [-0.3, 0.3])
      kit.rod('solid', STEEL, onRim(angle, radius - 0.1, z), onRim(angle, radius + 0.34, z), 0.06);
  }
  const drum = new THREE.CylinderGeometry(1, 1, 1, 28).rotateX(Math.PI / 2);
  for (const side of [-1, 1]) {
    kit.shape(drum, 'solid', STEEL, [0, 0, side * 1.25], [1.12, 1.12, 0.2]);
    kit.shape(drum, 'solid', tinted(STEEL, 0.7), [0, 0, side * 1.42], [0.62, 0.62, 0.2]);
  }
  kit.shape(drum, 'solid', tinted(STEEL, 0.85), [0, 0, 0], [0.5, 0.5, 2.6]);
  kit.shape(new THREE.TorusGeometry(0.88, 0.04, 4, 28), 'glow', GLOW_PINK, [0, 0, 1.5], [1, 1, 1]);
  return kit;
}

function support(ground: number): StreetKit {
  const kit = new StreetKit(true);
  const leg = new THREE.CylinderGeometry(0.3, 0.62, 1, 16);
  const [top, foot] = [new THREE.Vector3(0, 0, -2.2), new THREE.Vector3(0, ground, -8.4)];
  for (const side of [-1, 1]) {
    foot.x = side * 6.6;
    const run = top.clone().sub(foot);
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), run.clone().normalize());
    const middle = top.clone().add(foot).multiplyScalar(0.5);
    kit.within(new THREE.Matrix4().compose(middle, turn, new THREE.Vector3(1, run.length(), 1)), () =>
      kit.shape(leg, 'solid', tinted(STEEL, 0.92), [0, 0, 0], [1, 1, 1])
    );
    kit.box('solid', 0x7d7a78, [foot.x, ground - 0.1, foot.z], [2.2, 0.9, 2.2]);
    kit.rod('solid', STEEL, [side * 2.1, ground * 0.32, -4.2], [0, ground * 0.32, -4.2], 0.16);
    for (const spread of [1.6, 3.4]) kit.rod('iron', CABLE, [0, 0.2, -2.6], [side * spread, ground, -17], 0.045);
  }
  const axle = new THREE.CylinderGeometry(0.62, 0.78, 3.4, 20).rotateX(Math.PI / 2);
  kit.shape(axle, 'solid', tinted(STEEL, 0.88), [0, 0, -1.2], [1, 1, 1]);
  return kit;
}

function raise(kit: StreetKit, holder: THREE.Object3D) {
  const steel = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.5,
    emissive: 0xb03a78,
    emissiveIntensity: 0.16,
  });
  for (const [layer, batch] of kit.layers) {
    const material =
      layer === 'glow'
        ? new THREE.MeshBasicMaterial({ vertexColors: true })
        : layer === 'solid'
          ? steel
          : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
    material.userData.surface = 'none';
    holder.add(new THREE.Mesh(batch.geometry(), material));
  }
}

const batched = (draw: (kit: StreetKit) => void) => {
  const kit = new StreetKit(true);
  draw(kit);
  return (kit.layers.get('solid') ?? new MeshBatch()).geometry();
};

function cradle([w, h, d]: Point): THREE.BufferGeometry {
  const hoop = new THREE.TorusGeometry(1, 0.035, 4, 20);
  const belly = new THREE.SphereGeometry(1, 16, 5, 0, TAU, Math.PI * 0.7, Math.PI * 0.3);
  return batched((kit) => {
    kit.shape(belly, 'solid', STEEL, [0, 0, 0], [w * 1.01, h * 1.02, d * 1.01]);
    for (const x of [-0.55, -0.2, 0.2, 0.55]) {
      const at = Math.sqrt(1 - x * x);
      kit.shape(hoop, 'solid', tinted(STEEL, 0.8), [x * w, 0, 0], [d * at, h * at, 1], [0, Math.PI / 2, 0]);
    }
    kit.shape(hoop, 'solid', STEEL, [0, -h * 0.5, 0], [w * 0.88, d * 0.88, 1.4], [Math.PI / 2, 0, 0]);
    for (const side of [-1, 1]) kit.slab('solid', STEEL, [side * w * 0.3, 0, -d * 0.9], [0.1, h * 1.5, 0.12]);
  });
}

function visitors([w, h, d]: Point): THREE.BufferGeometry {
  const rng = makeRng(2000);
  const coat = new THREE.CylinderGeometry(0.55, 1, 1, 6).translate(0, 0.5, 0);
  return batched((kit) => {
    for (let i = 0; i < 9; i++) {
      const [x, z] = [((i + 0.5) / 9 - 0.5) * w * 1.3, pickFloat(rng, -0.4, 0.5) * d];
      const tall = h * pickFloat(rng, 0.66, 0.8);
      const foot = -h * 0.56;
      kit.shape(coat, 'solid', pickFrom(rng, COATS), [x, foot, z], [tall * 0.15, tall * 0.82, tall * 0.12]);
      kit.ball('solid', 0x6b4a3c, [x, foot + tall * 0.92, z], [tall * 0.08, tall * 0.1, tall * 0.08]);
    }
  });
}

interface Part {
  name: string;
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  scale: Point;
  lift: number;
}

export function capsuleParts(): Part[] {
  const size: Point = [1.06, 0.64, 0.68];
  const whole: Point = [1, 1, 1];
  const steel = paintedParts(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
  const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x8fa6c4,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    metalness: 0.2,
    roughness: 0.07,
  });
  const lamps = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.35, 0.92, 0.55) });
  for (const material of [steel, cloth, glass]) material.userData.surface = 'none';
  return [
    { name: 'capsules', geometry: new THREE.SphereGeometry(1, 20, 12), material: glass, scale: size, lift: 0 },
    { name: 'cradles', geometry: cradle(size), material: steel, scale: whole, lift: 0 },
    { name: 'visitors', geometry: visitors(size), material: cloth, scale: whole, lift: 0 },
    {
      name: 'ceilings',
      geometry: new THREE.SphereGeometry(1, 12, 6),
      material: lamps,
      scale: [0.62, 0.05, 0.3],
      lift: 0.44,
    },
  ];
}

export function wheelFrame(wheel: Wheel, ground: number, frame: THREE.Group, rotor: THREE.Group): void {
  raise(rimTruss(wheel), rotor);
  raise(support(ground), frame);
}
