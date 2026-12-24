import * as THREE from 'three';
import { dress, hitBox } from './vehicle-assembly';
import { cell, lampsMat, partsMat, type Swatch } from './vehicle-atlas';
import { type CoachKit, chamfered, coachwork } from './vehicle-coach';
import { eveningLamp, makeHandle, mat, paintMat, type VehicleHandle } from './vehicle-kit';
import { every, rectangle, rounded, Shell, type ShellFace, surface } from './vehicle-shell';
import { type CabinPlan, cabinGlass, Glazier } from './vehicle-windows';

interface FerryPaint {
  hull?: number;
  keel?: Swatch;
  roof?: number;
  hover?: number;
}

const { clamp } = THREE.MathUtils;
const SIDES = [1, -1] as const;
const flank = (side: 1 | -1): ShellFace => (side === 1 ? 'left' : 'right');

interface HullLines {
  width: number;
  top: number;
  stern: number;
  bow: number;
  sheer: number;
}

export function hullShell({ width, top, stern, bow, sheer }: HullLines): Shell {
  const bottom = -0.35;
  const turn = stern + (bow - stern) * 0.52;
  return new Shell({
    width,
    bottom,
    top,
    rear: stern,
    front: bow,
    round: [0.2, 0.07, 0.3],
    shape: (p) => {
      const up = clamp((p.y - bottom) / (top - bottom), 0, 1.2);
      const fore = clamp((p.z - turn) / (bow - turn), 0, 1);
      const aft = clamp((turn - p.z) / (turn - stern), 0, 1);
      p.x *= (0.8 + 0.2 * up ** 0.7) * (1 - 0.985 * fore ** (1.7 + up * 0.9)) * (1 - 0.13 * aft ** 2);
      p.z -= 0.75 * (1 - up) ** 1.3 * fore ** 2;
      p.y += up * (sheer * fore ** 2 + 0.06 * aft ** 2);
    },
  });
}

export function layHull(kit: CoachKit, shell: Shell, strake: Swatch) {
  const { fine } = kit;
  const { width, top, rear, front } = shell.spec;
  const cuts = {
    x: fine ? [-0.8, -0.4, 0, 0.4, 0.8] : [0],
    z: every(rear + 0.6, front - 0.5, fine ? 0.35 : 1.1),
  };
  kit.add(
    'paint',
    shell.skin({
      ...cuts,
      y: fine ? [-0.1, 0.15, 0.4, 0.65] : [0.3],
      curve: fine ? 3 : 1,
      hole: (face) => face === 'top',
    })
  );
  const planks = shell.skin({
    ...cuts,
    y: [],
    curve: 1,
    hole: (face) => face !== 'top',
    sheet: (_, x, z) => [(x + width / 2) / width, (z - rear) / (front - rear)],
  });
  kit.add('parts', cell(planks, 'planks'), new THREE.Matrix4().makeTranslation(0, -0.05, 0));
  const belt = { sides: fine ? 6 : 4, curve: fine ? 4 : 1 };
  kit.trim(strake, shell.belt(top - 0.06, 0.055, belt));
  kit.trim('white', shell.belt(0.12, 0.03, { ...belt, sides: 4 }));
}

export function deckRail(kit: CoachKit, shell: Shell, name: Swatch, from: number, height: number) {
  const { top } = shell.spec;
  const posts = every(from, 3, kit.fine ? 0.62 : 1.5);
  for (const side of SIDES) {
    const spots = posts.map((z) => shell.at(flank(side), z, top - 0.08).add(new THREE.Vector3(-side * 0.1, 0.05, 0)));
    spots.forEach((foot, i) => {
      const head = foot.clone().add(new THREE.Vector3(0, height, 0));
      kit.rod(name, foot, head, 0.018);
      if (i === 0) return;
      const last = spots[i - 1];
      for (const share of kit.fine ? [1, 0.5] : [1]) {
        const lift = new THREE.Vector3(0, height * share, 0);
        kit.rod(name, last.clone().add(lift), foot.clone().add(lift), share === 1 ? 0.024 : 0.012);
      }
    });
  }
}

function ring(kit: CoachKit, name: Swatch, radius: number, tube: number, at: THREE.Vector3) {
  const torus = new THREE.TorusGeometry(radius, tube, kit.fine ? 8 : 5, kit.fine ? 18 : 10).rotateY(Math.PI / 2);
  kit.trim(name, torus.translate(at.x, at.y, at.z));
}

function pennant(kit: CoachKit, name: Swatch, at: THREE.Vector3, w: number, h: number) {
  const steps = kit.fine ? 8 : 2;
  const position: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const sway = Math.sin(t * 5) * 0.07 * t;
    position.push(at.x + sway, at.y - t * 0.05, at.z - t * w, at.x + sway, at.y + h - t * 0.05, at.z - t * w);
    if (i === steps) break;
    const k = i * 2;
    index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
  }
  const flat = new Array((position.length / 3) * 2).fill(0);
  for (const turned of [index, [...index].reverse()]) {
    const cloth = surface(position, flat, [...turned]);
    cloth.computeVertexNormals();
    kit.trim(name, cloth);
  }
}

export const FERRY_HULL = hullShell({ width: 3.2, top: 0.96, stern: -3.9, bow: 4.6, sheer: 0.5 });
const DECK = 0.9;
const SALOON = new Shell({
  width: 2.35,
  bottom: DECK - 0.05,
  top: 2.1,
  rear: -2.55,
  front: 1.0,
  round: [0.12, 0.1, 0.16],
  shape: (p) => {
    p.x *= 1 - 0.04 * clamp(p.y - 1, 0, 1);
  },
});
const WHEELHOUSE = new Shell({
  width: 1.7,
  bottom: DECK - 0.05,
  top: 2.75,
  rear: 0.7,
  front: 2.15,
  round: [0.12, 0.1, 0.16],
  shape: (p) => {
    p.z -= 0.22 * clamp((p.y - 1.6) / 1.1, 0, 1) * clamp((p.z - 1) / 1.1, 0, 1);
  },
});
const CABIN: CabinPlan = {
  key: 'ferry',
  halfWidth: 1.05,
  rear: -2.5,
  front: 2.1,
  decks: [[0.92, 2.6]],
  aisle: 0.6,
  rows: [1.7, 0.85],
  lining: 0xc9a06a,
  ceiling: 0xefe0bf,
  upholstery: '#2c4a5e',
  lit: true,
  riders: 0.4,
};

function superstructure(kit: CoachKit) {
  const { fine } = kit;
  const cuts = { x: fine ? [-0.4, 0, 0.4] : [], y: fine ? [1.3, 1.7] : [], z: [], curve: fine ? 3 : 1 };
  kit.trim('cream', SALOON.skin(cuts));
  kit.trim('cream', WHEELHOUSE.skin(cuts));
  const roof = (w: number, d: number, y: number, z: number) => {
    const slab = fine ? chamfered(w, 0.09, d, 0.035) : new THREE.BoxGeometry(w, 0.09, d);
    kit.add('accent', slab, new THREE.Matrix4().makeTranslation(0, y, z));
  };
  roof(2.55, 3.75, 2.14, -0.85);
  roof(1.9, 1.75, 2.79, 1.35);
  const glazier = new Glazier(kit, CABIN);
  const cut = (a0: number, b0: number, a1: number, b1: number) =>
    rounded(rectangle(a0, b0, a1, b1), 0.07, fine ? 3 : 1, 0.6);
  for (const side of SIDES) {
    for (const z of every(-2.32, -0.1, 0.74)) glazier.pane(SALOON, flank(side), cut(z, 1.36, z + 0.62, 1.88), 0.018, 1);
    glazier.pane(WHEELHOUSE, flank(side), cut(1.12, 1.86, 1.86, 2.5), 0.018, 1);
  }
  glazier.pane(WHEELHOUSE, 'front', cut(-0.66, 1.84, -0.03, 2.5), 0.018, 1);
  glazier.pane(WHEELHOUSE, 'front', cut(0.03, 1.84, 0.66, 2.5), 0.018, 1);
  glazier.pane(SALOON, 'rear', cut(-0.9, 1.36, -0.34, 1.88), 0.018, 1);
  kit.trim('wood', SALOON.patch('rear', rectangle(-0.22, 0.95, 0.42, 1.95), 0.012, 1));
}

function fittings(kit: CoachKit) {
  const { fine } = kit;
  deckRail(kit, FERRY_HULL, 'steel', -3.6, 0.62);
  for (const side of SIDES) {
    const hook = SALOON.at(flank(side), 0.86, 1.6, 0.05);
    ring(kit, 'orange', 0.21, 0.05, hook);
    kit.box('wood', [0.34, 0.05, 0.9], [side * 0.85, 1.3, -3.05], { round: 0.02 });
    kit.box('gunmetal', [0.05, 0.36, 0.7], [side * 0.85, 1.1, -3.05]);
    if (!fine) continue;
    for (const z of every(-2.8, 1.6, 1.1)) ring(kit, 'rubber', 0.2, 0.075, FERRY_HULL.at(flank(side), z, 0.42, 0.06));
  }
  kit.trim('gloss', new THREE.CylinderGeometry(0.17, 0.2, 0.85, fine ? 14 : 7).translate(0, 2.6, -1.7));
  kit.trim('red', new THREE.CylinderGeometry(0.182, 0.186, 0.2, fine ? 14 : 7).translate(0, 2.72, -1.7));
  kit.rod('white', new THREE.Vector3(0, 2.8, 1.0), new THREE.Vector3(0, 3.95, 0.9), 0.03);
  kit.rod('white', new THREE.Vector3(-0.4, 3.45, 0.94), new THREE.Vector3(0.4, 3.45, 0.94), 0.018);
  pennant(kit, 'red', new THREE.Vector3(0, 3.5, 0.9), 0.75, 0.34);
  const lamp = (x: number, y: number, z: number, radius: number) =>
    kit.lamp(
      { layer: 'lamps', lens: 'headlamp', bezel: 'chrome', radius },
      new THREE.Matrix4().makeTranslation(x, y, z)
    );
  lamp(0, 2.98, 2.0, 0.12);
  kit.lamp({ layer: 'lamps', lens: 'headlamp', bezel: 'brass', radius: 0.055 }, SALOON.seat('rear', 0.62, 1.8, 0.02));
  kit.lamp(
    { layer: 'lamps', lens: 'tail', bezel: 'gloss', radius: 0.06 },
    new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(0.93, 2.6, 1.6)
  );
}

export function createFerry(
  targetNodeId: number,
  { hull = 0x1f3550, keel = 'red', roof = 0xb02a2a, hover = 0x7fd0ff }: FerryPaint = {},
  fine = true
): VehicleHandle {
  const group = new THREE.Group();
  group.name = `ferry-${targetNodeId}`;
  const paint = paintMat(hull, 0.05);
  const lamps = lampsMat(fine, 1.7, 0.4);
  const glass = cabinGlass(CABIN, fine);
  dress(
    group,
    coachwork(`ferry-${keel}`, fine, (kit) => {
      layHull(kit, FERRY_HULL, keel);
      superstructure(kit);
      fittings(kit);
    }),
    { paint, accent: mat(roof, 0.55), parts: partsMat(fine), lamps, glass }
  );
  eveningLamp(group, { colour: 0xffc27a, intensity: 0.08, reach: 5, size: 0.6 }, { x: 0, y: 2, z: -2.9 });
  return makeHandle(
    group,
    hitBox(group, [3.6, 3.6, 8.4], 1.4),
    'river',
    targetNodeId,
    { tint: [paint], tintColor: hover, glow: [lamps, glass] },
    { rideOffsetY: 1.8, rideForwardLocal: new THREE.Vector3(0, 0, 1) }
  );
}
