import * as THREE from 'three';
import type { AerialPlan, Road, Sight, SightName } from './aerial-plan';
import type { CityLook, CityPaint } from './city-look';
import { MeshBatch } from './mesh-batch';

type Triple = readonly [number, number, number];

const STONE = 0xd8bd92;
const PORTLAND = 0xe6dcc6;
const LEAD = 0x8fa3ad;
const SLATE = 0x31343d;
const BRICK = 0xa5694a;

export const BOX = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
export const DRUM = new THREE.CylinderGeometry(1, 1, 1, 14).translate(0, 0.5, 0);
export const POLE = new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0);
export const SPIRE = new THREE.ConeGeometry(1, 1, 8).translate(0, 0.5, 0);
export const PYRAMID = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0);
export const BOWL = new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2);
export const GABLE = new THREE.CylinderGeometry(1 / Math.sqrt(3), 1 / Math.sqrt(3), 1, 3)
  .rotateX(Math.PI / 2)
  .rotateZ(Math.PI)
  .rotateY(Math.PI / 2)
  .translate(0, 0.289, 0);

export class Masonry {
  readonly lit = new MeshBatch();
  readonly bright = new MeshBatch();
  private readonly frame = new THREE.Matrix4();
  private readonly place = new THREE.Object3D();

  stand({ x, z, turn }: Pick<Sight, 'x' | 'z' | 'turn'>) {
    this.frame.makeRotationY(turn).setPosition(x, 0, z);
  }

  put(
    shape: THREE.BufferGeometry,
    colour: number,
    at: Triple,
    size: Triple,
    tilt: Triple = [0, 0, 0],
    batch = this.lit
  ) {
    this.place.position.set(...at);
    this.place.rotation.set(...tilt);
    this.place.scale.set(...size);
    this.place.updateMatrix();
    batch.add(shape, this.place.matrix.premultiply(this.frame), new THREE.Color(colour));
  }

  box = (colour: number, at: Triple, size: Triple) => this.put(BOX, colour, at, size);

  glow(at: Triple, size: Triple, colour = 0xffc27a) {
    this.put(BOX, colour, at, size, [0, 0, 0], this.bright);
  }
}

export function floodlit(geometry: THREE.BufferGeometry) {
  const { position, normal, color } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const up = normal.getY(i);
    const wash = 0.2 + 0.95 * Math.exp(-position.getY(i) * 0.75);
    const face = 0.72 + 0.28 * Math.abs(normal.getZ(i));
    const power = up > 0.75 ? 0.1 : THREE.MathUtils.lerp(wash * face, 0.16, Math.max(0, up));
    const cool = up > 0.4 ? 1.35 : 0.78;
    color.setXYZ(i, color.getX(i) * power, color.getY(i) * power * 0.92, color.getZ(i) * power * cool);
  }
  return geometry;
}

function stPauls(m: Masonry) {
  m.box(PORTLAND, [0, 0, 0], [2.2, 0.4, 0.5]);
  m.box(PORTLAND, [0.2, 0, 0], [0.5, 0.4, 1.2]);
  m.put(GABLE, LEAD, [0, 0.4, 0], [2.2, 0.16, 0.46]);
  m.put(GABLE, LEAD, [0.2, 0.4, 0], [1.2, 0.16, 0.46], [0, Math.PI / 2, 0]);
  for (let x = -0.98; x <= 1.08; x += 0.145) {
    if (Math.abs(x - 0.2) < 0.28) continue;
    for (const side of [-1, 1]) {
      m.box(STONE, [x, 0, side * 0.255], [0.035, 0.4, 0.03]);
      m.glow([x + 0.07, 0.07, side * 0.252], [0.04, 0.11, 0.01], 0x7a4f26);
    }
  }
  m.put(DRUM, PORTLAND, [0.2, 0.42, 0], [0.31, 0.4, 0.31]);
  for (let i = 0; i < 20; i++) {
    const turn = (i / 20) * Math.PI * 2;
    m.put(POLE, STONE, [0.2 + Math.cos(turn) * 0.37, 0.48, Math.sin(turn) * 0.37], [0.018, 0.26, 0.018]);
  }
  m.put(DRUM, STONE, [0.2, 0.44, 0], [0.4, 0.04, 0.4]);
  m.put(DRUM, STONE, [0.2, 0.74, 0], [0.4, 0.035, 0.4]);
  m.put(BOWL, 0xb9c8cd, [0.2, 0.82, 0], [0.31, 0.4, 0.31]);
  m.put(DRUM, PORTLAND, [0.2, 1.2, 0], [0.065, 0.14, 0.065]);
  m.put(SPIRE, 0xd9b35c, [0.2, 1.34, 0], [0.05, 0.16, 0.05]);
  for (const side of [-1, 1]) {
    m.box(PORTLAND, [-1.02, 0, side * 0.24], [0.21, 0.62, 0.21]);
    m.put(DRUM, STONE, [-1.02, 0.62, side * 0.24], [0.075, 0.16, 0.075]);
    m.put(SPIRE, LEAD, [-1.02, 0.78, side * 0.24], [0.085, 0.17, 0.085]);
  }
  for (let i = 0; i < 6; i++) m.put(POLE, PORTLAND, [-1.17, 0, -0.13 + i * 0.052], [0.014, 0.32, 0.014]);
  m.put(GABLE, PORTLAND, [-1.14, 0.33, 0], [0.12, 0.13, 0.34]);
}

function tower(m: Masonry) {
  for (const [half, tall, wall] of [
    [1.12, 0.2, 0.07],
    [0.82, 0.27, 0.07],
  ]) {
    const deep = half * 0.92;
    for (const side of [-1, 1]) {
      m.box(STONE, [0, 0, side * deep], [half * 2, tall, wall]);
      m.box(STONE, [side * half, 0, 0], [wall, tall, deep * 2]);
      for (const other of [-1, 0, 1]) {
        m.put(DRUM, STONE, [side * half, 0, other * deep], [0.11, tall + 0.09, 0.11]);
        if (!other) m.put(DRUM, STONE, [0, 0, side * deep], [0.1, tall + 0.07, 0.1]);
      }
    }
  }
  m.box(PORTLAND, [0, 0, 0], [0.7, 0.6, 0.62]);
  for (const x of [-0.35, 0.35]) {
    for (const z of [-0.31, 0.31]) {
      m.put(DRUM, PORTLAND, [x, 0, z], [0.075, 0.74, 0.075]);
      m.put(BOWL, LEAD, [x, 0.74, z], [0.08, 0.1, 0.08]);
      m.put(POLE, 0xd9b35c, [x, 0.82, z], [0.008, 0.12, 0.008]);
    }
  }
  for (const y of [0.16, 0.38]) {
    for (let i = -2; i <= 2; i++) {
      for (const side of [-1, 1]) {
        m.glow([i * 0.12, y, side * 0.312], [0.03, 0.085, 0.01], 0x5a3516);
        m.glow([side * 0.352, y, i * 0.11], [0.01, 0.085, 0.03], 0x5a3516);
      }
    }
  }
  m.box(BRICK, [-0.1, 0, -0.56], [0.8, 0.22, 0.16]);
  m.put(GABLE, SLATE, [-0.1, 0.22, -0.56], [0.8, 0.12, 0.18]);
}

function parliament(m: Masonry) {
  m.box(STONE, [0, 0, 0], [3, 0.34, 0.44]);
  m.put(GABLE, SLATE, [0, 0.34, 0], [2.7, 0.12, 0.36]);
  for (let i = 0; i <= 22; i++) {
    const x = -1.36 + i * 0.124;
    for (const side of [-1, 1]) {
      m.box(PORTLAND, [x, 0, side * 0.228], [0.026, 0.4, 0.03]);
      m.put(SPIRE, PORTLAND, [x, 0.4, side * 0.228], [0.018, 0.08, 0.018]);
      if (i === 22) continue;
      for (const y of [0.05, 0.19]) {
        m.glow([x + 0.062, y, side * 0.224], [0.05, 0.095, 0.008], (i * 7 + y * 100) % 5 < 2 ? 0xffb765 : 0x54331a);
      }
    }
  }
  m.box(STONE, [-1.42, 0, 0], [0.3, 1.02, 0.3]);
  m.put(PYRAMID, SLATE, [-1.42, 1.02, 0], [0.26, 0.12, 0.26]);
  for (const x of [-1.56, -1.28])
    for (const z of [-0.14, 0.14]) {
      m.box(PORTLAND, [x, 0, z], [0.06, 1.12, 0.06]);
      m.put(SPIRE, PORTLAND, [x, 1.12, z], [0.04, 0.13, 0.04]);
    }
  m.put(DRUM, STONE, [0.1, 0.34, 0], [0.1, 0.26, 0.1]);
  m.put(SPIRE, STONE, [0.1, 0.6, 0], [0.1, 0.46, 0.1]);
  m.box(STONE, [1.46, 0, 0], [0.17, 1.12, 0.17]);
  for (const x of [-0.05, 0, 0.05])
    for (const z of [-0.087, 0.087]) m.box(PORTLAND, [1.46 + x, 0, z], [0.018, 1.1, 0.01]);
  m.box(PORTLAND, [1.46, 1.12, 0], [0.22, 0.23, 0.22]);
  for (const [x, z] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    m.put(
      DRUM,
      0xfff3cf,
      [1.46 + x * 0.108, 1.235, z * 0.108],
      [0.085, 0.012, 0.085],
      [z ? Math.PI / 2 : 0, 0, x ? Math.PI / 2 : 0],
      m.bright
    );
  }
  m.box(0xd9b35c, [1.46, 1.35, 0], [0.18, 0.08, 0.18]);
  m.glow([1.46, 1.36, 0], [0.184, 0.05, 0.13], 0xffd489);
  m.put(PYRAMID, 0x5b6a63, [1.46, 1.43, 0], [0.22, 0.34, 0.22]);
}

function palace(m: Masonry) {
  m.box(PORTLAND, [0, 0, 0.3], [2.1, 0.42, 0.3]);
  m.box(PORTLAND, [0, 0, -0.36], [2, 0.34, 0.22]);
  for (const side of [-1, 1]) m.box(PORTLAND, [side * 0.9, 0, 0], [0.24, 0.36, 0.7]);
  for (const x of [-0.9, 0, 0.9]) {
    m.box(PORTLAND, [x, 0, 0.42], [0.34, 0.45, 0.12]);
    m.put(GABLE, PORTLAND, [x, 0.45, 0.42], [0.14, 0.1, 0.36], [0, Math.PI / 2, 0]);
  }
  for (let i = -9; i <= 9; i++) {
    m.box(STONE, [i * 0.108, 0.12, 0.455], [0.014, 0.28, 0.012]);
    for (const y of [0.04, 0.17, 0.31])
      m.glow(
        [i * 0.108 + 0.054, y, 0.482],
        [0.03, y === 0.17 ? 0.09 : 0.05, 0.006],
        (i * i + y * 100) % 3 < 1 ? 0xffc27a : 0x4a3018
      );
  }
  m.box(SLATE, [0, 0.42, 0.3], [1.9, 0.04, 0.2]);
  m.put(POLE, 0xffffff, [0, 0.46, 0.3], [0.008, 0.26, 0.008]);
}

function powerStation(m: Masonry) {
  m.box(BRICK, [0, 0, 0], [1.3, 0.62, 0.72]);
  m.box(BRICK, [0, 0.62, 0], [1.1, 0.08, 0.5]);
  for (const x of [-0.72, 0.72])
    for (const z of [-0.44, 0.44]) {
      m.box(BRICK, [x, 0, z], [0.32, 0.74, 0.32]);
      m.box(BRICK, [x, 0.74, z], [0.25, 0.07, 0.25]);
      m.put(DRUM, 0xf3eee2, [x, 0.8, z], [0.088, 0.72, 0.088]);
      m.put(DRUM, 0xf3eee2, [x, 1.5, z], [0.098, 0.035, 0.098]);
      m.glow([x, 1.54, z], [0.03, 0.03, 0.03], 0xff2a1c);
    }
  for (let i = -5; i <= 5; i++)
    for (const side of [-1, 1]) m.glow([i * 0.1, 0.18, side * 0.362], [0.03, 0.34, 0.006], 0x6e4a2a);
}

function towerBridge(m: Masonry) {
  for (const z of [-0.92, 0.92]) {
    for (const x of [-0.31, 0.31]) {
      m.box(STONE, [x, 0, z], [0.14, 0.5, 0.36]);
      for (const end of [-0.17, 0.17]) {
        m.put(POLE, PORTLAND, [x, 0, z + end], [0.05, 1.14, 0.05]);
        m.put(SPIRE, SLATE, [x, 1.14, z + end], [0.055, 0.2, 0.055]);
      }
    }
    m.box(STONE, [0, 0.5, z], [0.7, 0.58, 0.34]);
    m.put(PYRAMID, SLATE, [0, 1.08, z], [0.62, 0.42, 0.34]);
    m.box(0x9a8f7c, [0, -0.02, z], [0.95, 0.14, 0.56]);
    for (const y of [0.6, 0.82])
      for (const x of [-0.17, 0, 0.17])
        for (const side of [-1, 1]) m.glow([x, y, z + side * 0.172], [0.06, 0.13, 0.006], 0xffb765);
  }
  for (const x of [-0.17, 0.17]) {
    m.box(0x9fc4dd, [x, 0.88, 0], [0.07, 0.05, 1.5]);
    m.box(0x9fc4dd, [x, 1, 0], [0.07, 0.035, 1.5]);
    for (let z = -0.7; z <= 0.7; z += 0.175) m.box(0x9fc4dd, [x, 0.88, z], [0.06, 0.13, 0.014]);
  }
  for (const side of [-1, 1]) {
    for (const x of [-0.24, 0.24]) {
      const steps = 9;
      for (let i = 0; i < steps; i++) {
        const t = (i + 0.5) / steps;
        const y = 0.2 + 0.56 * (1 - t) ** 2;
        const slope = Math.atan2(1.12 * (1 - t), 1.25);
        m.put(BOX, 0x9fc4dd, [x, y, side * (1.09 + t * 1.25)], [0.03, 0.045, 1.42 / steps], [side * slope, 0, 0]);
        m.box(0x9fc4dd, [x, 0.14, side * (1.09 + t * 1.25)], [0.01, Math.max(0.02, y - 0.14), 0.01]);
      }
    }
  }
}

function deck(m: Masonry, { a, b, length, turn, bridge }: Road, { deck, rail, pier }: CityPaint['bridges']) {
  if (!bridge) return;
  const [from, to] = bridge;
  const middle = a.clone().lerp(b, (from + to) / 2 / length);
  m.stand({ x: middle.x, z: middle.z, turn });
  const span = to - from;
  m.box(deck, [0, 0.075, 0], [0.5, 0.075, span]);
  for (const x of [-0.24, 0.24]) m.box(rail, [x, 0.15, 0], [0.028, 0.055, span]);
  for (let z = -span / 2 + 0.7; z < span / 2 - 0.3; z += 0.78) {
    m.box(pier, [0, 0, z], [0.56, 0.09, 0.13]);
    m.put(DRUM, pier, [-0.28, 0, z], [0.065, 0.09, 0.065]);
    m.put(DRUM, pier, [0.28, 0, z], [0.065, 0.09, 0.065]);
  }
}

const WHEEL_RADIUS = 1.62;

function buildWheel({ x, z }: Sight, masonry: Masonry) {
  const spun = new Masonry();
  spun.stand({ x: 0, z: 0, turn: 0 });
  const rim = new THREE.TorusGeometry(WHEEL_RADIUS, 0.022, 5, 72);
  spun.put(rim, 0x8fc4ff, [0, 0, 0], [1, 1, 1]);
  spun.put(rim, 0x8fc4ff, [0, 0, 0.09], [0.965, 0.965, 1]);
  rim.dispose();
  for (let i = 0; i < 32; i++) {
    const turn = (i / 32) * Math.PI * 2;
    spun.put(POLE, 0x2f4a6e, [0, 0, 0.045], [0.005, WHEEL_RADIUS, 0.005], [0, 0, turn]);
    spun.put(DRUM, 0xdff0ff, [-Math.sin(turn) * 1.72, Math.cos(turn) * 1.72 - 0.035, 0.02], [0.036, 0.07, 0.036]);
  }
  spun.put(DRUM, 0xcfe4ff, [0, 0, -0.06], [0.07, 0.22, 0.07], [Math.PI / 2, 0, 0]);
  const wheel = new THREE.Mesh(spun.lit.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true }));
  wheel.name = 'eye';
  wheel.position.set(x, WHEEL_RADIUS + 0.22, z);
  masonry.stand({ x, z, turn: 0 });
  for (const side of [-1, 1]) {
    const leg = Math.hypot(0.62, 0.75, WHEEL_RADIUS + 0.22);
    masonry.put(
      POLE,
      0xe8eef2,
      [side * 0.62, 0, -0.75],
      [0.03, leg, 0.03],
      [Math.atan2(0.75, WHEEL_RADIUS + 0.22), 0, Math.atan2(side * 0.62, WHEEL_RADIUS + 0.22)]
    );
  }
  return wheel;
}

const SIGHTS: Record<Exclude<SightName, 'wheel'>, (m: Masonry) => void> = {
  stPauls,
  tower,
  palace,
  parliament,
  powerStation,
  bridge: towerBridge,
};

export function buildSights({ sights, roads }: Pick<AerialPlan, 'sights' | 'roads'>, { without, paint }: CityLook) {
  const group = new THREE.Group();
  const masonry = new Masonry();
  for (const sight of sights) {
    if (without.includes(sight.name)) continue;
    if (sight.name === 'wheel') {
      group.add(buildWheel(sight, masonry));
      continue;
    }
    masonry.stand(sight);
    SIGHTS[sight.name](masonry);
  }
  for (const road of roads) deck(masonry, road, paint.bridges);
  group.add(
    new THREE.Mesh(floodlit(masonry.lit.geometry()), new THREE.MeshBasicMaterial({ vertexColors: true })),
    new THREE.Mesh(
      masonry.bright.geometry(),
      new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.3, 1.3, 1.3) })
    )
  );
  return group;
}
