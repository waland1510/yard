import * as THREE from 'three';
import { ARCHIVOLT, CONE, pierced, RING, reveal } from './front-shapes';
import { DRESSED, PORTLAND } from './giant-order';
import { makeRng } from './rng';
import { ironMaterial, turned } from './street-furniture';
import { type Point, StreetKit, tinted } from './street-kit';

const IRON = 0x15161b;
const GOLD = 0xd6a040;
const PAINT = 0x2b2f36;
const MOULDED = 0x474c55;

const SPEAR = new THREE.OctahedronGeometry(1);
const ROOF = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0);
const HOOP = new THREE.TorusGeometry(1, 0.09, 4, 10, Math.PI);

function spiral(): THREE.BufferGeometry {
  const points = Array.from({ length: 15 }, (_, i) => {
    const angle = i * 0.62;
    const reach = 0.5 * (1 - i / 19);
    return new THREE.Vector3(Math.cos(angle) * reach, Math.sin(angle) * reach, 0);
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 20, 0.045, 4);
}
const SCROLL = spiral();

function lampGlass(): THREE.BufferGeometry {
  const made = new THREE.CylinderGeometry(1, 0.66, 1, 8, 4, true).translate(0, 0.5, 0);
  const { position } = made.attributes;
  const glow = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const near = Math.exp(-(((position.getY(i) - 0.42) / 0.34) ** 2));
    glow.set([0.4 + near, 0.32 + near * 0.98, 0.2 + near * 0.86], i * 3);
  }
  made.setAttribute('color', new THREE.BufferAttribute(glow, 3));
  return made;
}
const GLASS = lampGlass();

export interface MetalFinishes {
  iron: THREE.Material;
  gilt: THREE.Material;
  lit: THREE.Material;
}

export function metalFinishes(): MetalFinishes {
  const gilt = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.58, roughness: 0.38 });
  const finishes = { iron: ironMaterial(), gilt, lit: new THREE.MeshBasicMaterial({ vertexColors: true }) };
  for (const material of Object.values(finishes)) material.userData.surface = 'none';
  return finishes;
}

export function raiseMetal(kit: StreetKit, { iron, gilt, lit }: MetalFinishes, group: THREE.Group): void {
  for (const [layer, batch] of kit.layers) {
    const mesh = new THREE.Mesh(batch.geometry(), layer === 'iron' ? iron : layer === 'glow' ? lit : gilt);
    mesh.castShadow = layer === 'iron';
    mesh.receiveShadow = layer !== 'glow';
    group.add(mesh);
  }
}

export function palaceLantern(kit: StreetKit, [x, y, z]: Point, scale: number): void {
  const foot = turned(
    'palace lamp foot',
    [
      [0.16, 0],
      [0.16, 0.04],
      [0.07, 0.1],
      [0.05, 0.2],
      [0.1, 0.24],
      [0.17, 0.27],
    ],
    8
  );
  const at = (up: number): Point => [x, y + up * scale, z];
  const size = (r: number, h = r): Point => [r * scale, h * scale, r * scale];
  kit.shape(foot, 'iron', IRON, at(0), size(1));
  kit.shape(GLASS, 'glow', tinted(0xffcf86, 1.25), at(0.28), size(0.265, 0.52));
  for (let i = 0; i < 8; i++) {
    const angle = ((i + 0.5) / 8) * Math.PI * 2;
    const [dx, dz] = [Math.sin(angle) * scale, Math.cos(angle) * scale];
    const [low, high] = [at(0.27), at(0.82)];
    kit.rod(
      'iron',
      IRON,
      [x + dx * 0.178, low[1], z + dz * 0.178],
      [x + dx * 0.27, high[1], z + dz * 0.27],
      0.013 * scale
    );
    kit.shape(SPEAR, 'solid', GOLD, [x + dx * 0.29, y + 0.9 * scale, z + dz * 0.29], size(0.026, 0.07));
  }
  kit.shape(RING, 'solid', GOLD, at(0.82), size(0.28), [Math.PI / 2, 0, 0]);
  kit.shape(CONE, 'iron', IRON, at(0.83), size(0.31, 0.2));
  for (let i = 0; i < 2; i++) kit.shape(HOOP, 'solid', GOLD, at(1.02), size(0.13, 0.16), [0, (i * Math.PI) / 2, 0]);
  kit.shape(RING, 'solid', GOLD, at(1.02), size(0.13), [Math.PI / 2, 0, 0]);
  kit.shape(SPEAR, 'solid', GOLD, at(1.24), size(0.04, 0.07));
}

function crownedWreath(metal: StreetKit, face: number) {
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2;
    const spot: Point = [Math.sin(angle) * 0.27, Math.cos(angle) * 0.27, face];
    metal.shape(SPEAR, 'solid', GOLD, spot, [0.05, 0.1, 0.035], [0, 0, -angle - Math.PI / 2 - 0.4]);
  }
  metal.slab('solid', GOLD, [0, -0.09, face], [0.24, 0.05, 0.05]);
  for (const [dx, tall] of [
    [-0.09, 0.09],
    [0, 0.13],
    [0.09, 0.09],
  ])
    metal.shape(SPEAR, 'solid', GOLD, [dx, tall * 0.7 - 0.05, face], [0.045, tall, 0.03]);
}

export function palacePier(stone: StreetKit, metal: StreetKit, [x, z]: readonly [number, number], height: number) {
  const wide = 1.36;
  stone.box('solid', tinted(PORTLAND, 0.86), [x, 0, z], [wide + 0.5, 0.42, wide + 0.5], DRESSED);
  stone.box('solid', DRESSED, [x, 0.42, z], [wide + 0.26, 0.2, wide + 0.26]);
  stone.box('solid', PORTLAND, [x, 0.62, z], [wide, height - 1.2, wide], DRESSED);
  stone.at(x, 0, z, 0, () => {
    for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      stone.at(0, 0, 0, yaw, () => {
        const [low, high, half] = [0.84, height - 1, wide / 2];
        for (const side of [-1, 1])
          stone.box('solid', DRESSED, [side * (half - 0.13), low, half + 0.02], [0.2, high - low, 0.09]);
        for (const y of [low, high - 0.2]) stone.box('solid', DRESSED, [0, y, half + 0.02], [wide - 0.06, 0.2, 0.09]);
      });
    }
  });
  const beds = Math.round((height - 1.9) / 0.44);
  for (let i = 1; i < beds; i++)
    stone.box('solid', 0x8d8474, [x, 0.86 + (i * (height - 1.9)) / beds, z], [wide + 0.012, 0.022, wide + 0.012]);
  for (const yaw of [0, Math.PI]) metal.at(x, height * 0.53, z, yaw, () => crownedWreath(metal, wide / 2 + 0.04));
  for (const [y, wider, thick] of [
    [height - 0.58, 0.16, 0.12],
    [height - 0.46, 0.34, 0.14],
    [height - 0.32, 0.56, 0.16],
    [height - 0.16, 0.2, 0.16],
  ])
    stone.slab('solid', DRESSED, [x, y + thick / 2, z], [wide + wider, thick, wide + wider]);
}

export function palaceRailings(stone: StreetKit, metal: StreetKit, from: number, to: number, z: number) {
  const [middle, run] = [(from + to) / 2, Math.abs(to - from)];
  stone.box('solid', tinted(PORTLAND, 0.85), [middle, 0, z], [run, 0.36, 0.52], DRESSED);
  stone.box('solid', DRESSED, [middle, 0.36, z], [run, 0.1, 0.62]);
  for (const [y, thick] of [
    [0.62, 0.05],
    [2.72, 0.06],
    [3.02, 0.06],
  ]) {
    metal.slab('iron', IRON, [middle, y, z], [run, thick, 0.06]);
    metal.slab('solid', GOLD, [middle, y, z], [run, 0.014, 0.066]);
  }
  const count = Math.round(run / 0.165);
  for (let i = 0; i < count; i++) {
    const x = Math.min(from, to) + ((i + 0.5) / count) * run;
    const tall = i % 8 === 0;
    const top = tall ? 3.42 : 3.2;
    metal.slab('iron', IRON, [x, (0.46 + top) / 2, z], [tall ? 0.045 : 0.026, top - 0.46, tall ? 0.045 : 0.026]);
    metal.shape(SPEAR, 'solid', GOLD, [x, top + 0.11, z], tall ? [0.055, 0.17, 0.055] : [0.034, 0.12, 0.034]);
    if (i % 2 === 0) metal.shape(RING, 'solid', GOLD, [x + 0.08, 2.87, z], [0.075, 0.105, 0.075]);
  }
}

const RAIL_TOP = 3.62;

export function gateLeaf(span: number, way: number): StreetKit {
  const kit = new StreetKit(true, makeRng(77));
  const at = (t: number) => way * (0.06 + t * (span - 0.12));
  const crest = (t: number) => 3.95 + 1.05 * t * t;
  const middle = at(0.5);
  for (const t of [0, 1]) {
    kit.slab('iron', IRON, [at(t), crest(t) / 2 + 0.04, 0], [0.11, crest(t) - 0.08, 0.11]);
    kit.shape(SPEAR, 'solid', GOLD, [at(t), crest(t) + 0.32, 0], [0.09, 0.3, 0.09]);
  }
  for (const y of [0.16, 1.06, 3.16, RAIL_TOP]) {
    kit.slab('iron', IRON, [middle, y, 0], [span - 0.12, 0.075, 0.07]);
    kit.slab('solid', GOLD, [middle, y, 0], [span - 0.12, 0.02, 0.078]);
  }
  const bars = 27;
  for (let i = 1; i < bars; i++) {
    const t = i / bars;
    const [x, top] = [at(t), crest(t)];
    kit.slab('iron', IRON, [x, (0.16 + top) / 2, 0], [0.028, top - 0.16, 0.028]);
    kit.shape(SPEAR, 'solid', GOLD, [x, top + 0.14, 0], [0.042, 0.17, 0.042]);
    const between = at(t - 0.5 / bars);
    kit.slab('iron', IRON, [between, 0.62, 0], [0.02, 0.9, 0.02]);
    kit.shape(SPEAR, 'solid', GOLD, [between, 1.2, 0], [0.026, 0.09, 0.026]);
    if (i % 2) kit.shape(RING, 'solid', GOLD, [x, 3.39, 0], [0.15, 0.17, 0.2]);
    else for (const s of [-1, 1]) kit.shape(SCROLL, 'solid', GOLD, [x + s * 0.02, 0.61, 0], [s * 0.3, 0.62, 0.5]);
    const next = Math.min(1, t + 1 / bars);
    kit.rod('iron', IRON, [x, top - 0.02, 0], [at(next), crest(next) - 0.02, 0], 0.03);
  }
  for (const [t, size] of [
    [0.3, 0.44],
    [0.62, 0.6],
    [0.88, 0.8],
  ])
    for (const s of [-1, 1]) {
      const room = crest(t) - RAIL_TOP;
      kit.shape(
        SCROLL,
        'solid',
        GOLD,
        [at(t) + s * size * 0.34, RAIL_TOP + room * 0.5, 0],
        [s * size * 0.62, room * 0.8, 0.7]
      );
    }
  return kit;
}

export function sentryBox(kit: StreetKit, x: number, z: number): void {
  const [w, h, d] = [1.2, 2.42, 1.16];
  const door = { x: 0, y: 0.06, w: 0.78, h: 2.02, arched: true };
  kit.at(x, 0, z, 0, () => {
    kit.box('solid', 0x6f6a62, [0, 0, 0], [w + 0.2, 0.09, d + 0.2]);
    kit.at(0, 0.09, d / 2, 0, () => {
      pierced(w, h, [door], (x0, y0, x1, y1) =>
        kit.sheet('solid', PAINT, [x0, y0, 0], [x1 - x0, 0, 0], [0, y1 - y0, 0], tinted(PAINT, 1.25))
      );
      reveal(kit, door, d - 0.1, 0x57524a, 0x6d675d, 'solid');
      kit.sheet('solid', 0x37312a, [-0.4, 0, -d + 0.1], [0.8, 0, 0], [0, 2.1, 0], 0x1d1a16);
      kit.shape(ARCHIVOLT, 'solid', MOULDED, [0, door.y + door.h - door.w / 2, 0], [0.92, 0.92, 0.035]);
      for (const side of [-1, 1]) {
        kit.box('solid', MOULDED, [side * (w / 2 - 0.05), 0, 0], [0.1, h, 0.07]);
        kit.box('solid', MOULDED, [side * (door.w / 2 + 0.035), 0, 0.01], [0.07, door.h - door.w / 2, 0.05]);
      }
      kit.box('solid', MOULDED, [0, h - 0.13, 0], [w, 0.13, 0.08]);
    });
    for (const side of [-1, 1]) {
      kit.box('solid', PAINT, [side * (w / 2 - 0.02), 0.09, 0], [0.04, h, d], tinted(PAINT, 1.25));
      for (const [y, tall] of [
        [0.3, 0.86],
        [1.32, 0.98],
      ])
        for (const edge of [-1, 1]) {
          kit.box('solid', MOULDED, [side * (w / 2 + 0.01), y, edge * 0.42], [0.03, tall, 0.05]);
          kit.slab('solid', MOULDED, [side * (w / 2 + 0.01), y + (edge > 0 ? tall : 0), 0], [0.03, 0.05, 0.88]);
        }
    }
    kit.box('solid', MOULDED, [0, h + 0.03, 0], [w + 0.22, 0.07, d + 0.22]);
    kit.box('solid', PAINT, [0, h + 0.1, 0], [w + 0.3, 0.05, d + 0.3]);
    kit.shape(ROOF, 'solid', 0x33373d, [0, h + 0.15, 0], [w + 0.22, 0.46, d + 0.22]);
    kit.ball('solid', MOULDED, [0, h + 0.64, 0], [0.06, 0.08, 0.06]);
  });
}
